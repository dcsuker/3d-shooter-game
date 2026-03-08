/**
 * Scene Module - 3D 场景设置
 * 负责创建和管理 Three.js 场景、相机、渲染器、光照和环境
 */

class Scene {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.obstacles = [];
    this.ground = null;

    this.init();
  }

  /**
   * 初始化场景
   */
  init() {
    // 创建场景
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // 天空蓝
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 200);

    // 创建相机
    this.camera = new THREE.PerspectiveCamera(
      75, // FOV
      window.innerWidth / window.innerHeight, // Aspect ratio
      0.1, // Near plane
      1000 // Far plane
    );
    this.camera.position.set(0, 2, 0);

    // 创建渲染器
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 添加到 DOM
    const container = document.getElementById('game-container');
    container.appendChild(this.renderer.domElement);

    // 设置光照
    this.setupLighting();

    // 创建环境
    this.createEnvironment();

    // 处理窗口大小变化
    window.addEventListener('resize', () => this.onWindowResize(), false);
  }

  /**
   * 设置光照
   */
  setupLighting() {
    // 环境光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    // 平行光（太阳）
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 500;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    this.scene.add(directionalLight);

    // 半球光（天空和地面反射）
    const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x3a5f0b, 0.5);
    this.scene.add(hemisphereLight);
  }

  /**
   * 创建环境（地面、掩体等）
   */
  createEnvironment() {
    // 创建地面
    const groundGeometry = new THREE.PlaneGeometry(200, 200);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x3a5f0b,
      roughness: 0.8,
      metalness: 0.2
    });
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    // 创建随机掩体
    this.createObstacles();
  }

  /**
   * 创建房子（单层简化版本）
   */
  createHouse() {
    const houseGroup = new THREE.Group();
    const houseX = 25;
    const houseZ = 0;
    const houseWidth = 14;
    const houseDepth = 14;
    const wallHeight = 5;
    const wallThickness = 1;

    // 房子基础位置（会自动添加到 group）
    this.createSimpleHouse(houseGroup, houseX, houseZ, houseWidth, houseDepth, wallHeight, wallThickness);

    // 将房子放在场地右侧
    houseGroup.position.set(houseX, 0, houseZ);

    this.scene.add(houseGroup);
  }

  /**
   * 创建单层房子
   */
  createSimpleHouse(houseGroup, houseX, houseZ, width, depth, wallHeight, wallThickness) {
    const halfWidth = width / 2;
    const halfDepth = depth / 2;

    // 材质
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xd4c4a0 });
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
    const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x8b0000 });

    // 地板
    const floorGeometry = new THREE.BoxGeometry(width, 0.5, depth);
    const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
    floorMesh.position.set(0, 0.25, 0);
    floorMesh.receiveShadow = true;
    houseGroup.add(floorMesh);

    // 添加地板到障碍物
    this.obstacles.push(floorMesh);

    // 墙壁
    const wall1 = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, wallThickness), wallMaterial);
    wall1.position.set(0, wallHeight / 2, -halfDepth - wallThickness / 2);
    wall1.castShadow = true;
    wall1.receiveShadow = true;
    wall1.userData = { isWall: true };
    houseGroup.add(wall1);

    const wall2 = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, wallThickness), wallMaterial);
    wall2.position.set(0, wallHeight / 2, halfDepth + wallThickness / 2);
    wall2.castShadow = true;
    wall2.receiveShadow = true;
    wall2.userData = { isWall: true };
    houseGroup.add(wall2);

    const wall3 = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth), wallMaterial);
    wall3.position.set(-halfWidth - wallThickness / 2, wallHeight / 2, 0);
    wall3.castShadow = true;
    wall3.receiveShadow = true;
    wall3.userData = { isWall: true };
    houseGroup.add(wall3);

    const wall4 = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth), wallMaterial);
    wall4.position.set(halfWidth + wallThickness / 2, wallHeight / 2, 0);
    wall4.castShadow = true;
    wall4.receiveShadow = true;
    wall4.userData = { isWall: true };
    houseGroup.add(wall4);

    // 将墙壁添加到障碍物
    this.obstacles.push(wall1, wall2, wall3, wall4);

    // 窗户
    const windowSize = 3;
    const windowY = 2;

    const window1 = new THREE.Mesh(new THREE.BoxGeometry(windowSize, 1.5, 0.2), wallMaterial);
    window1.position.set(0, windowY, -halfDepth - wallThickness / 2 + 0.1);
    houseGroup.add(window1);

    const window2 = new THREE.Mesh(new THREE.BoxGeometry(windowSize, 1.5, 0.2), wallMaterial);
    window2.position.set(-halfWidth - wallThickness / 2 + 0.1, windowY, 0);
    window2.rotation.y = Math.PI / 2;
    houseGroup.add(window2);

    const window3 = new THREE.Mesh(new THREE.BoxGeometry(windowSize, 1.5, 0.2), wallMaterial);
    window3.position.set(halfWidth + wallThickness / 2 - 0.1, windowY, 0);
    window3.rotation.y = Math.PI / 2;
    houseGroup.add(window3);

    // 门
    const doorY = 2.75;
    const doorGeometry = new THREE.BoxGeometry(3, 4, 0.2);
    const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x5c4033 });
    const door = new THREE.Mesh(doorGeometry, doorMaterial);
    door.position.set(0, doorY, -halfDepth - wallThickness / 2 + 0.1);
    houseGroup.add(door);

    // 门框
    const doorFrame = new THREE.Group();
    const doorFramePart1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 0.2), wallMaterial);
    doorFramePart1.position.set(-1.5, doorY + 2, -halfDepth - wallThickness / 2 + 0.1);
    doorFrame.add(doorFramePart1);
    const doorFramePart2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 0.2), wallMaterial);
    doorFramePart2.position.set(1.5, doorY + 2, -halfDepth - wallThickness / 2 + 0.1);
    doorFrame.add(doorFramePart2);
    const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 0.2), wallMaterial);
    doorFrameTop.position.set(0, doorY + 4, -halfDepth - wallThickness / 2 + 0.1);
    doorFrame.add(doorFrameTop);
    houseGroup.add(doorFrame);

    // 屋顶
    const roofHeight = 3;
    const roofGeometry = new THREE.CylinderGeometry(0, width / 2 + 0.5, depth, 4);
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.rotation.z = Math.PI / 4;
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, wallHeight + roofHeight / 2, 0);
    roof.scale.y = roofHeight / (depth / 2);
    roof.scale.x = (width + 2) / depth;
    roof.castShadow = true;
    houseGroup.add(roof);

    // 烟囱
    const chimneyHeight = wallHeight + 2;
    const chimneyGeometry = new THREE.BoxGeometry(1.5, chimneyHeight, 1.5);
    const chimneyMaterial = new THREE.MeshStandardMaterial({ color: 0x8b0000 });
    const chimney = new THREE.Mesh(chimneyGeometry, chimneyMaterial);
    chimney.position.set(-halfWidth + 2, wallHeight + chimneyHeight / 2, halfDepth - 2);
    chimney.castShadow = true;
    houseGroup.add(chimney);

    // 前门走廊
    this.createSimplePorch(houseGroup, floorMaterial, wallMaterial, width, depth, wallHeight, houseX, houseZ);
  }

  /**
   * 简单前门走廊
   */
  createSimplePorch(houseGroup, floorMaterial, wallMaterial, width, depth, wallHeight, houseX, houseZ) {
    const porchWidth = 6;
    const porchDepth = 4;
    const porchHeight = 4;

    // 走廊地板
    const porchFloorGeometry = new THREE.BoxGeometry(porchWidth, 0.5, porchDepth);
    const porchFloor = new THREE.Mesh(porchFloorGeometry, floorMaterial);
    porchFloor.position.set(0, 0.25, -depth / 2 - 1.5);
    porchFloor.receiveShadow = true;
    houseGroup.add(porchFloor);

    // 走廊柱子
    const pillarGeometry = new THREE.BoxGeometry(0.5, porchHeight, 0.5);

    const pillar1 = new THREE.Mesh(pillarGeometry, wallMaterial);
    pillar1.position.set(-2, porchHeight / 2, -depth / 2 - 1.5);
    houseGroup.add(pillar1);

    const pillar2 = new THREE.Mesh(pillarGeometry, wallMaterial);
    pillar2.position.set(2, porchHeight / 2, -depth / 2 - 1.5);
    houseGroup.add(pillar2);

    // 走廊顶棚
    const porchCeilingGeometry = new THREE.BoxGeometry(porchWidth, 0.2, porchDepth);
    const porchCeiling = new THREE.Mesh(porchCeilingGeometry, wallMaterial);
    porchCeiling.position.set(0, porchHeight - 0.1, -depth / 2 - 1.5);
    houseGroup.add(porchCeiling);
  }

  /**
   * 创建障碍物/掩体
   */
  createObstacles() {
    // 创建房子
    this.createHouse();

    // 创建随机掩体
    const obstacleCount = 20;
    const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const boxMaterial = new THREE.MeshStandardMaterial({
      color: 0x666666,
      roughness: 0.7,
      metalness: 0.3
    });

    for (let i = 0; i < obstacleCount; i++) {
      // 随机大小
      const width = 2 + Math.random() * 4;
      const height = 2 + Math.random() * 6;
      const depth = 2 + Math.random() * 4;

      const obstacle = new THREE.Mesh(boxGeometry, boxMaterial);
      obstacle.scale.set(width, height, depth);

      // 随机位置（避开房子区域）
      let x, z;
      do {
        x = (Math.random() - 0.5) * 150;
        z = (Math.random() - 0.5) * 150;
      } while (Math.abs(x) < 10 && Math.abs(z) < 10 && (Math.abs(x - 25) > 20 || Math.abs(z) > 15)); // 避开出生点和房子

      obstacle.position.set(x, height / 2, z);
      obstacle.castShadow = true;
      obstacle.receiveShadow = true;

      this.scene.add(obstacle);
      this.obstacles.push(obstacle);
    }

    // 添加一些圆柱体掩体（不标记为墙，允许穿过）
    const cylinderCount = 10;
    for (let i = 0; i < cylinderCount; i++) {
      const radius = 1 + Math.random() * 2;
      const height = 3 + Math.random() * 5;
      const cylinderGeometry = new THREE.CylinderGeometry(radius, radius, height, 16);
      const cylinderMaterial = new THREE.MeshStandardMaterial({
        color: 0x888888,
        roughness: 0.6,
        metalness: 0.4
      });

      const cylinder = new THREE.Mesh(cylinderGeometry, cylinderMaterial);

      // 随机位置
      let x, z;
      do {
        x = (Math.random() - 0.5) * 150;
        z = (Math.random() - 0.5) * 150;
      } while (Math.abs(x) < 10 && Math.abs(z) < 10);

      cylinder.position.set(x, height / 2, z);
      cylinder.castShadow = true;
      cylinder.receiveShadow = true;

      this.scene.add(cylinder);
      this.obstacles.push(cylinder);
    }
  }

  /**
   * 渲染场景
   */
  render() {
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * 窗口大小变化处理
   */
  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /**
   * 清理场景
   */
  dispose() {
    // 移除渲染器
    const container = document.getElementById('game-container');
    if (container.contains(this.renderer.domElement)) {
      container.removeChild(this.renderer.domElement);
    }

    // 释放资源
    this.renderer.dispose();

    // 遍历场景中的所有物体
    this.scene.traverse((object) => {
      if (object.geometry) {
        object.geometry.dispose();
      }
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach((m) => m.dispose());
        } else {
          object.material.dispose();
        }
      }
    });
  }
}

// 导出全局变量供其他模块使用
window.gameScene = null;
