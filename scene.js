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
   * 创建树木
   * @param {number} x - X 坐标
   * @param {number} z - Z 坐标
   * @param {number} trunkHeight - 树干高度
   * @param {number} trunkRadius - 树干半径
   * @param {number} foliageHeight - 树冠高度
   * @param {number} foliageRadius - 树冠半径
   * @returns {THREE.Group} - 树木组
   */
  createTree(x, z, trunkHeight = 4, trunkRadius = 0.4, foliageHeight = 6, foliageRadius = 2.5) {
    const treeGroup = new THREE.Group();

    // 树干材质（棕色）
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.9,
      metalness: 0.1
    });

    // 树冠材质（深绿色）
    const foliageMaterial = new THREE.MeshStandardMaterial({
      color: 0x228B22,
      roughness: 0.8,
      metalness: 0.0
    });

    // 创建树干（圆柱体）
    const trunkGeometry = new THREE.CylinderGeometry(trunkRadius, trunkRadius * 1.2, trunkHeight, 8);
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    // 创建树冠（使用多层圆锥体模拟松树）
    const layers = 3;
    for (let i = 0; i < layers; i++) {
      const layerHeight = foliageHeight / layers * 1.2;
      const layerRadius = foliageRadius * (1 - i * 0.25);
      const coneGeometry = new THREE.ConeGeometry(layerRadius, layerHeight, 8);
      const cone = new THREE.Mesh(coneGeometry, foliageMaterial);
      cone.position.y = trunkHeight + i * (foliageHeight / layers * 0.6);
      cone.castShadow = true;
      cone.receiveShadow = true;
      treeGroup.add(cone);
    }

    // 设置树木位置
    treeGroup.position.set(x, 0, z);

    return treeGroup;
  }

  /**
   * 创建障碍物/掩体（仅树木）
   */
  createObstacles() {
    // 创建树木森林
    const treeCount = 30;

    for (let i = 0; i < treeCount; i++) {
      // 随机树木大小
      const trunkHeight = 3 + Math.random() * 3;
      const trunkRadius = 0.3 + Math.random() * 0.3;
      const foliageHeight = 5 + Math.random() * 4;
      const foliageRadius = 2 + Math.random() * 1.5;

      // 随机位置（避开出生点）
      let x, z;
      do {
        x = (Math.random() - 0.5) * 160;
        z = (Math.random() - 0.5) * 160;
      } while (Math.abs(x) < 8 && Math.abs(z) < 8); // 避开出生点

      // 创建树木
      const tree = this.createTree(x, z, trunkHeight, trunkRadius, foliageHeight, foliageRadius);
      this.scene.add(tree);

      // 创建树干碰撞体（不可见，用于碰撞检测）
      // 树干碰撞体：标记为墙壁，无法穿透也无法站上去
      const collisionGeometry = new THREE.CylinderGeometry(trunkRadius * 1.5, trunkRadius * 1.8, trunkHeight + 0.5, 8);
      const collisionMaterial = new THREE.MeshBasicMaterial({
        visible: false
      });
      const collisionMesh = new THREE.Mesh(collisionGeometry, collisionMaterial);
      collisionMesh.position.set(x, (trunkHeight + 0.5) / 2, z);
      collisionMesh.userData = { isWall: true, isTree: true }; // 标记为墙壁，无法穿透
      this.scene.add(collisionMesh);
      this.obstacles.push(collisionMesh);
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
