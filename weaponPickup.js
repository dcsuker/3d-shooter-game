/**
 * Weapon Pickup System - 武器拾取系统
 * 管理地面上的武器和弹药，靠近时显示信息供玩家选择拾取
 */

class WeaponPickupSystem {
  constructor(scene) {
    this.scene = scene;
    this.pickups = []; // 地面上的武器和弹药
    this.spawnInterval = 10000; // 生成间隔
    this.lastSpawnTime = 0;
    this.maxPickups = 15;
    this.lifetime = 60000; // 存活时间

    // 当前靠近的可拾取物品
    this.nearbyPickup = null;
    this.pickupUI = null;

    // 创建拾取UI
    this.createPickupUI();
  }

  /**
   * 创建拾取UI
   */
  createPickupUI() {
    const container = document.createElement('div');
    container.id = 'pickup-ui';
    container.style.cssText = `
      position: absolute;
      bottom: 250px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.85);
      border: 2px solid #fff;
      border-radius: 12px;
      padding: 15px 25px;
      color: #fff;
      font-family: 'Segoe UI', sans-serif;
      display: none;
      z-index: 100;
      min-width: 280px;
      text-align: center;
    `;
    container.innerHTML = `
      <div id="pickup-icon" style="font-size: 48px; margin-bottom: 10px;"></div>
      <div id="pickup-name" style="font-size: 20px; font-weight: bold; margin-bottom: 5px;"></div>
      <div id="pickup-desc" style="font-size: 14px; color: #aaa; margin-bottom: 10px;"></div>
      <div id="pickup-stats" style="font-size: 12px; color: #88ff88; margin-bottom: 15px;"></div>
      <div style="display: flex; gap: 10px; justify-content: center;">
        <button id="pickup-btn" style="
          padding: 10px 20px;
          font-size: 14px;
          background: linear-gradient(135deg, #44aa44, #228822);
          border: none;
          border-radius: 6px;
          color: #fff;
          font-weight: bold;
          cursor: pointer;
        ">[F] 拾取</button>
        <button id="ignore-btn" style="
          padding: 10px 20px;
          font-size: 14px;
          background: linear-gradient(135deg, #888888, #666666);
          border: none;
          border-radius: 6px;
          color: #fff;
          font-weight: bold;
          cursor: pointer;
        ">[ESC] 忽略</button>
      </div>
    `;
    document.getElementById('ui-overlay').appendChild(container);

    this.pickupUI = container;
    this.pickupIcon = document.getElementById('pickup-icon');
    this.pickupName = document.getElementById('pickup-name');
    this.pickupDesc = document.getElementById('pickup-desc');
    this.pickupStats = document.getElementById('pickup-stats');
    this.pickupBtn = document.getElementById('pickup-btn');
    this.ignoreBtn = document.getElementById('ignore-btn');

    // 按钮事件
    this.pickupBtn.addEventListener('click', () => this.pickupItem());
    this.ignoreBtn.addEventListener('click', () => this.hidePickupUI());
  }

  /**
   * 生成武器拾取
   */
  spawnWeaponPickup() {
    if (this.pickups.length >= this.maxPickups) return null;

    const weaponTypes = Object.keys(WEAPONS);
    const randomType = weaponTypes[Math.floor(Math.random() * weaponTypes.length)];
    const weaponDef = WEAPONS[randomType];

    // 随机位置
    let x, z;
    do {
      x = (Math.random() - 0.5) * 140;
      z = (Math.random() - 0.5) * 140;
    } while (Math.abs(x) < 10 && Math.abs(z) < 10);

    // 创建武器模型
    const weaponMesh = this.createWeaponMesh(randomType, weaponDef);
    weaponMesh.position.set(x, 0.5, z);

    // 设置用户数据
    weaponMesh.userData = {
      type: 'weapon',
      weaponType: randomType,
      weaponDef: weaponDef,
      ammoAmount: Math.floor(weaponDef.magazineSize * (0.5 + Math.random() * 0.5)), // 50%-100% 弹匣容量
      createdAt: Date.now(),
      lifetime: this.lifetime
    };

    this.scene.add(weaponMesh);
    this.pickups.push(weaponMesh);

    return weaponMesh;
  }

  /**
   * 生成弹药拾取
   */
  spawnAmmoPickup() {
    if (this.pickups.length >= this.maxPickups) return null;

    const bulletTypes = Object.keys(BULLET_TYPES);
    const randomType = bulletTypes[Math.floor(Math.random() * bulletTypes.length)];
    const bulletDef = BULLET_TYPES[randomType];

    // 随机位置
    let x, z;
    do {
      x = (Math.random() - 0.5) * 140;
      z = (Math.random() - 0.5) * 140;
    } while (Math.abs(x) < 10 && Math.abs(z) < 10);

    // 创建弹药盒模型
    const ammoMesh = this.createAmmoMesh(randomType, bulletDef);
    ammoMesh.position.set(x, 0.3, z);

    // 设置用户数据
    ammoMesh.userData = {
      type: 'ammo',
      bulletType: randomType,
      bulletDef: bulletDef,
      ammoAmount: 30 + Math.floor(Math.random() * 30), // 30-60发
      createdAt: Date.now(),
      lifetime: this.lifetime
    };

    this.scene.add(ammoMesh);
    this.pickups.push(ammoMesh);

    return ammoMesh;
  }

  /**
   * 创建武器模型（地面版本）
   */
  createWeaponMesh(weaponType, def) {
    const group = new THREE.Group();

    // 枪身主体
    const bodyGeometry = new THREE.BoxGeometry(0.12, 0.1, 0.6);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: def.bodyColor,
      metalness: 0.7,
      roughness: 0.5
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.castShadow = true;
    group.add(body);

    // 枪管
    const barrelGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8);
    const barrelMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      metalness: 0.9,
      roughness: 0.3
    });
    const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.45;
    barrel.castShadow = true;
    group.add(barrel);

    // 枪托
    const stockGeometry = new THREE.BoxGeometry(0.08, 0.15, 0.25);
    const stockMaterial = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.8,
      metalness: 0.2
    });
    const stock = new THREE.Mesh(stockGeometry, stockMaterial);
    stock.position.z = 0.35;
    stock.castShadow = true;
    group.add(stock);

    // 弹匣
    const magGeometry = new THREE.BoxGeometry(0.07, 0.2, 0.12);
    const magMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      metalness: 0.5,
      roughness: 0.6
    });
    const mag = new THREE.Mesh(magGeometry, magMaterial);
    mag.position.y = -0.12;
    mag.castShadow = true;
    group.add(mag);

    // 瞄准镜（如果是狙击枪）
    if (weaponType === 'awm') {
      const scopeGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8);
      const scopeMaterial = new THREE.MeshStandardMaterial({
        color: 0x111111,
        metalness: 0.8,
        roughness: 0.2
      });
      const scope = new THREE.Mesh(scopeGeometry, scopeMaterial);
      scope.rotation.x = Math.PI / 2;
      scope.position.y = 0.1;
      group.add(scope);
    }

    // 让武器斜放在地上
    group.rotation.z = Math.PI / 6;
    group.rotation.y = Math.random() * Math.PI * 2;

    return group;
  }

  /**
   * 创建弹药盒模型
   */
  createAmmoMesh(bulletType, def) {
    const group = new THREE.Group();

    // 弹药盒主体
    const boxGeometry = new THREE.BoxGeometry(0.25, 0.15, 0.35);
    const boxMaterial = new THREE.MeshStandardMaterial({
      color: def.color,
      metalness: 0.4,
      roughness: 0.6
    });
    const box = new THREE.Mesh(boxGeometry, boxMaterial);
    box.castShadow = true;
    group.add(box);

    // 弹药盒盖
    const lidGeometry = new THREE.BoxGeometry(0.26, 0.03, 0.36);
    const lidMaterial = new THREE.MeshStandardMaterial({
      color: 0x555555,
      metalness: 0.5,
      roughness: 0.5
    });
    const lid = new THREE.Mesh(lidGeometry, lidMaterial);
    lid.position.y = 0.08;
    group.add(lid);

    // 标签
    const labelGeometry = new THREE.BoxGeometry(0.2, 0.08, 0.01);
    const labelMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const label = new THREE.Mesh(labelGeometry, labelMaterial);
    label.position.set(0, 0, 0.18);
    group.add(label);

    return group;
  }

  /**
   * 更新系统
   */
  update(deltaTime, playerPosition) {
    const currentTime = Date.now();

    // 生成新物品
    if (currentTime - this.lastSpawnTime > this.spawnInterval) {
      // 50%概率生成武器，50%概率生成弹药
      if (Math.random() > 0.5) {
        this.spawnWeaponPickup();
      } else {
        this.spawnAmmoPickup();
      }
      this.lastSpawnTime = currentTime;
    }

    // 更新所有拾取物品
    this.nearbyPickup = null;
    let closestDistance = 3; // 拾取范围

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];

      // 检查是否过期
      const age = currentTime - pickup.userData.createdAt;
      if (age > pickup.userData.lifetime) {
        this.scene.remove(pickup);
        this.pickups.splice(i, 1);
        continue;
      }

      // 漂浮动画
      pickup.position.y = 0.5 + Math.sin(currentTime * 0.003 + i) * 0.1;
      pickup.rotation.y += deltaTime * 0.5;

      // 检查玩家距离
      const distance = pickup.position.distanceTo(playerPosition);
      if (distance < closestDistance) {
        closestDistance = distance;
        this.nearbyPickup = pickup;
      }
    }

    // 显示/隐藏拾取UI
    if (this.nearbyPickup) {
      this.showPickupUI(this.nearbyPickup);
    } else {
      this.hidePickupUI();
    }
  }

  /**
   * 显示拾取UI
   */
  showPickupUI(pickup) {
    if (!this.pickupUI) return;

    const data = pickup.userData;

    if (data.type === 'weapon') {
      this.pickupIcon.textContent = this.getWeaponIcon(data.weaponType);
      this.pickupName.textContent = data.weaponDef.nameCN;
      this.pickupDesc.textContent = data.weaponDef.description;
      this.pickupStats.innerHTML = `
        弹药: ${data.ammoAmount} / ${data.weaponDef.magazineSize}<br>
        伤害: ${data.weaponDef.damage} | 射速: ${Math.floor(60000 / data.weaponDef.fireRate)} RPM
      `;
    } else if (data.type === 'ammo') {
      this.pickupIcon.textContent = '📦';
      this.pickupName.textContent = data.bulletDef.name + ' 子弹';
      this.pickupDesc.textContent = '通用弹药';
      this.pickupStats.innerHTML = `数量: ${data.ammoAmount} 发`;
    }

    this.pickupUI.style.display = 'block';
  }

  /**
   * 获取武器图标
   */
  getWeaponIcon(weaponType) {
    const icons = {
      ak47: '🔫',
      m416: '🔫',
      p90: '🔫',
      vector: '🔫',
      awm: '🎯'
    };
    return icons[weaponType] || '🔫';
  }

  /**
   * 隐藏拾取UI
   */
  hidePickupUI() {
    if (this.pickupUI) {
      this.pickupUI.style.display = 'none';
    }
    this.nearbyPickup = null;
  }

  /**
   * 拾取物品
   */
  pickupItem() {
    if (!this.nearbyPickup) return false;

    const data = this.nearbyPickup.userData;

    if (data.type === 'weapon') {
      // 拾取武器
      const success = window.playerInventory.pickupWeapon(
        data.weaponType,
        data.weaponDef,
        data.ammoAmount
      );
      if (success) {
        this.removePickup(this.nearbyPickup);
        this.playPickupSound();
        this.hidePickupUI();
        return true;
      }
    } else if (data.type === 'ammo') {
      // 拾取弹药
      const success = window.playerInventory.pickupAmmo(
        data.bulletType,
        data.ammoAmount
      );
      if (success) {
        this.removePickup(this.nearbyPickup);
        this.playPickupSound();
        this.hidePickupUI();
        return true;
      }
    }

    return false;
  }

  /**
   * 移除拾取物品
   */
  removePickup(pickup) {
    const index = this.pickups.indexOf(pickup);
    if (index > -1) {
      this.scene.remove(pickup);
      this.pickups.splice(index, 1);
    }
  }

  /**
   * 播放拾取音效
   */
  playPickupSound() {
    if (!window.weapon || !window.weapon.audioContext) return;

    const audioContext = window.weapon.audioContext;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(900, audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.15);
  }

  /**
   * 清理所有拾取物品
   */
  clearAll() {
    for (const pickup of this.pickups) {
      this.scene.remove(pickup);
    }
    this.pickups = [];
    this.lastSpawnTime = 0;
    this.hidePickupUI();
  }
}

// 导出全局变量
window.WeaponPickupSystem = WeaponPickupSystem;
window.weaponPickupSystem = null;