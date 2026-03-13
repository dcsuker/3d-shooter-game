/**
 * Medical Pack System - 医疗包系统
 * 负责创建和管理随机刷新的医疗包
 */

class MedicalSystem {
  constructor(scene) {
    this.scene = scene;
    this.medicals = [];
    this.spawnInterval = 15000; // 医疗包生成间隔（毫秒）
    this.lastSpawnTime = 0;
    this.maxMedicals = 5; // 最大医疗包数量
    this.lifetime = 30000; // 医疗包存活时间（毫秒）

    // 医疗包几何体和材质
    this.medicalGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
    this.medicalMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0.3
    });

    // 红十字标记
    this.crossGeometry = new THREE.BoxGeometry(0.6, 0.1, 0.1);
    this.crossMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });

    // 创建红十字（十字形）
    this.createCrossMesh = () => {
      const crossGroup = new THREE.Group();

      // 垂直部分
      const vertical = new THREE.Mesh(this.crossGeometry, this.crossMaterial);
      vertical.position.y = 0;
      crossGroup.add(vertical);

      // 水平部分
      const horizontal = new THREE.Mesh(this.crossGeometry, this.crossMaterial);
      horizontal.rotation.z = Math.PI / 2;
      horizontal.position.y = 0;
      crossGroup.add(horizontal);

      return crossGroup;
    };
  }

  /**
   * 创建医疗包
   */
  spawnMedical() {
    if (this.medicals.length >= this.maxMedicals) {
      return null;
    }

    const medical = new THREE.Mesh(this.medicalGeometry, this.medicalMaterial);

    // 随机位置（在场地内）
    const x = (Math.random() - 0.5) * 140;
    const z = (Math.random() - 0.5) * 140;

    medical.position.set(x, 0.4, z);
    medical.castShadow = true;
    medical.receiveShadow = true;

    // 添加红十字标记
    const cross = this.createCrossMesh();
    medical.add(cross);

    // 医疗包属性
    medical.userData = {
      type: 'medical',
      value: 25, // 恢复25点生命
      createdAt: Date.now(),
      lifetime: this.lifetime,
      cross: cross
    };

    this.scene.add(medical);
    this.medicals.push(medical);

    return medical;
  }

  /**
   * 更新医疗包
   * @param {number} deltaTime - 时间增量（秒）
   * @param {THREE.Vector3} playerPosition - 玩家位置
   */
  update(deltaTime, playerPosition) {
    const currentTime = Date.now();

    // 尝试生成新医疗包
    if (currentTime - this.lastSpawnTime > this.spawnInterval) {
      this.spawnMedical();
      this.lastSpawnTime = currentTime;
    }

    // 检查玩家与医疗包的碰撞
    for (let i = this.medicals.length - 1; i >= 0; i--) {
      const medical = this.medicals[i];

      // 检查是否超时
      const age = currentTime - medical.userData.createdAt;
      if (age > medical.userData.lifetime) {
        // 移除医疗包
        this.scene.remove(medical);
        this.medicals.splice(i, 1);
        continue;
      }

      // 检查玩家碰撞
      const distance = medical.position.distanceTo(playerPosition);
      if (distance < 1.5) {
        // 玩家拾取医疗包（存入物品栏）
        if (window.inventorySystem) {
          const pickedUp = window.inventorySystem.addMedkit();
          if (pickedUp && window.inventoryUI) {
            window.inventoryUI.updateUI(window.inventorySystem);
          }
        }

        // 移除医疗包
        this.scene.remove(medical);
        this.medicals.splice(i, 1);
        continue;
      }

      // 让医疗包漂浮动画
      medical.rotation.y += deltaTime * 1;
      medical.position.y = 0.4 + Math.sin(currentTime * 0.003) * 0.2;
    }
  }

  /**
   * 移除所有医疗包
   */
  clearAll() {
    for (const medical of this.medicals) {
      this.scene.remove(medical);
    }
    this.medicals = [];
    this.lastSpawnTime = 0;
  }
}

// 导出全局变量
window.medicalSystem = null;
