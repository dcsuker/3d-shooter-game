/**
 * Adrenaline Pack System - 肾上腺素系统
 * 负责创建和管理随机刷新的肾上腺素包
 */

class AdrenalineSystem {
  constructor(scene) {
    this.scene = scene;
    this.adrenals = [];
    this.spawnInterval = 20000; // 肾上腺素生成间隔（毫秒）
    this.lastSpawnTime = 0;
    this.maxAdrenals = 3; // 最大肾上腺素数量
    this.lifetime = 45000; // 肾上腺素存活时间（毫秒）

    // 肾上腺素几何体和材质
    this.adrenalGeometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    this.adrenalMaterial = new THREE.MeshStandardMaterial({
      color: 0xff00ff,
      roughness: 0.3,
      metalness: 0.5,
      emissive: 0x440044,
      emissiveIntensity: 0.3
    });
  }

  /**
   * 创建肾上腺素包
   */
  spawnAdrenaline() {
    if (this.adrenals.length >= this.maxAdrenals) {
      return null;
    }

    const adrenaline = new THREE.Mesh(this.adrenalGeometry, this.adrenalMaterial);

    // 随机位置（在场地内）
    const x = (Math.random() - 0.5) * 140;
    const z = (Math.random() - 0.5) * 140;

    adrenaline.position.set(x, 0.3, z);
    adrenaline.castShadow = true;
    adrenaline.receiveShadow = true;

    // 肾上腺素属性
    adrenaline.userData = {
      type: 'adrenaline',
      value: 50, // 恢复50点体力
      createdAt: Date.now(),
      lifetime: this.lifetime
    };

    this.scene.add(adrenaline);
    this.adrenals.push(adrenaline);

    return adrenaline;
  }

  /**
   * 更新肾上腺素
   * @param {number} deltaTime - 时间增量（秒）
   * @param {THREE.Vector3} playerPosition - 玩家位置
   */
  update(deltaTime, playerPosition) {
    const currentTime = Date.now();

    // 尝试生成新肾上腺素
    if (currentTime - this.lastSpawnTime > this.spawnInterval) {
      this.spawnAdrenaline();
      this.lastSpawnTime = currentTime;
    }

    // 检查玩家与肾上腺素的碰撞
    for (let i = this.adrenals.length - 1; i >= 0; i--) {
      const adrenaline = this.adrenals[i];

      // 检查是否超时
      const age = currentTime - adrenaline.userData.createdAt;
      if (age > adrenaline.userData.lifetime) {
        // 移除肾上腺素
        this.scene.remove(adrenaline);
        this.adrenals.splice(i, 1);
        continue;
      }

      // 检查玩家碰撞
      const distance = adrenaline.position.distanceTo(playerPosition);
      if (distance < 1.2) {
        // 玩家拾取肾上腺素（存入物品栏）
        if (window.inventorySystem) {
          const pickedUp = window.inventorySystem.addAdrenaline();
          if (pickedUp && window.inventoryUI) {
            window.inventoryUI.updateUI(window.inventorySystem);
          }
        }

        // 移除肾上腺素
        this.scene.remove(adrenaline);
        this.adrenals.splice(i, 1);
        continue;
      }

      // 让肾上腺素漂浮动画
      adrenaline.rotation.y += deltaTime * 1.5;
      adrenaline.rotation.x += deltaTime * 0.5;
      adrenaline.position.y = 0.3 + Math.sin(currentTime * 0.002) * 0.2;
    }
  }

  /**
   * 移除所有肾上腺素包
   */
  clearAll() {
    for (const adrenaline of this.adrenals) {
      this.scene.remove(adrenaline);
    }
    this.adrenals = [];
    this.lastSpawnTime = 0;
  }
}

// 导出全局变量
window.adrenalineSystem = null;
