/**
 * Weapon Module - 武器系统
 * 负责创建和管理 3D 枪械模型、射击效果、换弹系统
 */

class Weapon {
  constructor(scene, camera, playerMesh) {
    this.scene = scene;
    this.camera = camera;
    this.playerMesh = playerMesh;

    // 武器属性（默认值，会被装备的武器覆盖）
    this.currentWeaponType = null;
    this.weaponDef = null;
    this.magazineSize = 30;
    this.currentAmmo = 30;
    this.isReloading = false;
    this.reloadTime = 2000;
    this.lastReloadTime = 0;
    this.canShoot = true;
    this.shootCooldown = 150;
    this.lastShootTime = 0;
    this.damage = 10;

    // 武器组（附着在玩家身上）
    this.weaponGroup = new THREE.Group();
    this.playerMesh.add(this.weaponGroup);

    // 射击效果
    this.muzzleFlash = null;
    this.shellCasingGeometry = new THREE.BoxGeometry(0.08, 0.15, 0.08);
    this.shellCasingMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.9,
      roughness: 0.3
    });
    this.shellCasings = [];

    // 后坐力
    this.recoilAmount = 0;
    this.recoilRecovery = 10;

    // 射击动画
    this.shootAnimationProgress = 0;
    this.isShooting = false;

    // 音频上下文
    this.audioContext = null;
    this.initAudio();
  }

  /**
   * 初始化音频
   */
  initAudio() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported:', e);
    }
  }

  /**
   * 装备武器
   */
  equipWeapon(weaponData) {
    if (!weaponData) return;

    // 清除旧武器模型
    this.clearWeaponModel();

    this.currentWeaponType = weaponData.type;
    this.weaponDef = weaponData.def;
    this.magazineSize = weaponData.def.magazineSize;
    this.currentAmmo = weaponData.currentAmmo;
    this.reloadTime = weaponData.def.reloadTime;
    this.shootCooldown = weaponData.def.fireRate;
    this.damage = weaponData.def.damage;

    // 创建新武器模型
    this.createWeaponModel(weaponData.type, weaponData.def);

    // 更新UI
    if (window.weaponUI) {
      window.weaponUI.updateWeaponName(weaponData.def.name);
      window.weaponUI.updateAmmo(this.currentAmmo, window.playerInventory.ammo[weaponData.def.bulletType] || 0);
    }
  }

  /**
   * 清除武器模型
   */
  clearWeaponModel() {
    while (this.weaponGroup.children.length > 0) {
      const child = this.weaponGroup.children[0];
      this.weaponGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }
  }

  /**
   * 创建武器模型
   */
  createWeaponModel(weaponType, def) {
    const bodyColor = def.bodyColor || 0x2a2a2a;
    const stockColor = def.color || 0x5d4037;

    // 枪身主体
    const bodyGeometry = new THREE.BoxGeometry(0.15, 0.12, 0.7);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: bodyColor,
      metalness: 0.7,
      roughness: 0.5
    });
    this.body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.body.position.set(0, 0, 0);
    this.body.castShadow = true;
    this.weaponGroup.add(this.body);

    // 枪管长度根据武器类型调整
    let barrelLength = 0.6;
    if (weaponType === 'awm') barrelLength = 0.9;
    if (weaponType === 'p90' || weaponType === 'vector') barrelLength = 0.4;

    const barrelGeometry = new THREE.CylinderGeometry(0.035, 0.035, barrelLength, 8);
    const barrelMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      metalness: 0.9,
      roughness: 0.3
    });
    this.barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    this.barrel.rotation.x = Math.PI / 2;
    this.barrel.position.set(0, 0.02, -0.35 - barrelLength / 2 + 0.3);
    this.barrel.castShadow = true;
    this.weaponGroup.add(this.barrel);

    // 枪口
    const muzzleGeometry = new THREE.CylinderGeometry(0.04, 0.03, 0.1, 8);
    const muzzle = new THREE.Mesh(muzzleGeometry, barrelMaterial);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.02, -0.35 - barrelLength + 0.3 - 0.05);
    this.weaponGroup.add(muzzle);

    // 枪托
    const stockGeometry = new THREE.BoxGeometry(0.1, 0.18, 0.35);
    const stockMaterial = new THREE.MeshStandardMaterial({
      color: stockColor,
      roughness: 0.8,
      metalness: 0.2
    });
    this.stock = new THREE.Mesh(stockGeometry, stockMaterial);
    this.stock.position.set(0, -0.05, 0.4);
    this.stock.castShadow = true;
    this.weaponGroup.add(this.stock);

    // 弹匣（根据武器类型调整大小）
    let magHeight = 0.25;
    let magWidth = 0.09;
    if (weaponType === 'p90') {
      magHeight = 0.35;
      magWidth = 0.15;
    }
    if (weaponType === 'awm') {
      magHeight = 0.2;
      magWidth = 0.12;
    }

    const magGeometry = new THREE.BoxGeometry(magWidth, magHeight, 0.15);
    const magMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      metalness: 0.5,
      roughness: 0.6
    });
    this.magazine = new THREE.Mesh(magGeometry, magMaterial);
    this.magazine.position.set(0, -0.15 - magHeight / 2 + 0.1, 0);
    this.magazine.castShadow = true;
    this.weaponGroup.add(this.magazine);

    // 瞄准镜（狙击枪特殊处理）
    if (weaponType === 'awm') {
      const scopeGeometry = new THREE.CylinderGeometry(0.035, 0.04, 0.25, 12);
      const scopeMaterial = new THREE.MeshStandardMaterial({
        color: 0x111111,
        metalness: 0.8,
        roughness: 0.2
      });
      const scope = new THREE.Mesh(scopeGeometry, scopeMaterial);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.12, 0);
      this.weaponGroup.add(scope);

      // 瞄准镜镜片
      const lensGeometry = new THREE.CircleGeometry(0.03, 16);
      const lensMaterial = new THREE.MeshStandardMaterial({
        color: 0x4488ff,
        metalness: 0.9,
        roughness: 0.1,
        transparent: true,
        opacity: 0.5
      });
      const frontLens = new THREE.Mesh(lensGeometry, lensMaterial);
      frontLens.position.set(0, 0.12, -0.125);
      this.weaponGroup.add(frontLens);
    } else {
      // 普通准星
      const sightGeometry = new THREE.BoxGeometry(0.02, 0.04, 0.02);
      const sightMaterial = new THREE.MeshStandardMaterial({
        color: 0x000000,
        metalness: 0.9,
        roughness: 0.1
      });

      const frontSight = new THREE.Mesh(sightGeometry, sightMaterial);
      frontSight.position.set(0, 0.1, -0.45);
      this.weaponGroup.add(frontSight);

      const rearSight = new THREE.Mesh(sightGeometry, sightMaterial);
      rearSight.position.set(0, 0.1, 0.25);
      this.weaponGroup.add(rearSight);
    }

    // 枪口火光
    const flashGeometry = new THREE.SphereGeometry(0.12, 8, 8);
    const flashMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0
    });
    this.muzzleFlash = new THREE.Mesh(flashGeometry, flashMaterial);
    this.muzzleFlash.position.set(0, 0.02, -0.35 - barrelLength + 0.3 - 0.1);
    this.weaponGroup.add(this.muzzleFlash);

    // 点光源
    this.flashLight = new THREE.PointLight(0xffaa00, 0, 6);
    this.flashLight.position.copy(this.muzzleFlash.position);
    this.weaponGroup.add(this.flashLight);

    // 设置武器位置
    this.weaponGroup.position.set(0.35, -0.2, 0.2);
    this.weaponGroup.rotation.x = -0.3;
    this.weaponGroup.rotation.y = -0.2;
  }

  /**
   * 播放射击声音
   */
  playShootSound() {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    // 根据武器类型调整声音
    let baseFreq = 150;
    if (this.currentWeaponType === 'awm') baseFreq = 80;
    if (this.currentWeaponType === 'p90' || this.currentWeaponType === 'vector') baseFreq = 200;

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(baseFreq, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(40, this.audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.5, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + 0.2);
  }

  /**
   * 播放换弹声音
   */
  playReloadSound() {
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;

    const osc1 = this.audioContext.createOscillator();
    const gain1 = this.audioContext.createGain();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(100, now);
    osc1.frequency.linearRampToValueAtTime(50, now + 0.1);
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.linearRampToValueAtTime(0, now + 0.1);
    osc1.connect(gain1);
    gain1.connect(this.audioContext.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    const osc2 = this.audioContext.createOscillator();
    const gain2 = this.audioContext.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(300, now + 0.2);
    osc2.frequency.linearRampToValueAtTime(400, now + 0.25);
    gain2.gain.setValueAtTime(0.3, now + 0.2);
    gain2.gain.linearRampToValueAtTime(0, now + 0.3);
    osc2.connect(gain2);
    gain2.connect(this.audioContext.destination);
    osc2.start(now + 0.2);
    osc2.stop(now + 0.35);
  }

  /**
   * 播放脚步声
   */
  playFootstep(leftFoot) {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(100, this.audioContext.currentTime);

    gainNode.gain.setValueAtTime(0.15, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + 0.2);
  }

  /**
   * 射击
   * @returns {THREE.Vector3|null} - 射击方向，如果无法射击则返回 null
   */
  shoot() {
    // 检查是否有武器装备
    if (!this.weaponDef) {
      console.log('No weapon equipped');
      return null;
    }

    const currentTime = Date.now();

    // 检查射击条件
    if (this.isReloading) {
      return null;
    }
    if (this.currentAmmo <= 0) {
      return null;
    }
    if (currentTime - this.lastShootTime < this.shootCooldown) {
      return null;
    }

    // 所有检查通过，更新射击时间
    this.lastShootTime = currentTime;

    // 获取射击方向（先获取方向，再消耗弹药）
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);

    // 添加散布
    const spread = this.weaponDef.spread;
    direction.x += (Math.random() - 0.5) * spread;
    direction.y += (Math.random() - 0.5) * spread;
    direction.z += (Math.random() - 0.5) * spread;
    direction.normalize();

    // 消耗弹药
    this.currentAmmo--;
    this.recoilAmount = this.weaponDef.recoil;
    this.shootAnimationProgress = 1;
    this.isShooting = true;

    // 更新物品栏中的弹药
    if (window.playerInventory && window.playerInventory.currentWeapon) {
      window.playerInventory.currentWeapon.currentAmmo = this.currentAmmo;
    }

    // 播放效果
    this.playShootSound();
    this.showMuzzleFlash();
    this.ejectShellCasing();

    if (window.player && window.player.isAiming && window.player.showScopeFlash) {
      window.player.showScopeFlash();
    }

    return direction;
  }

  /**
   * 显示枪口火光
   */
  showMuzzleFlash() {
    if (this.muzzleFlash) {
      this.muzzleFlash.material.opacity = 1;
      this.muzzleFlash.scale.set(1, 1, 1);
    }
    if (this.flashLight) {
      this.flashLight.intensity = 2;
    }

    setTimeout(() => {
      if (this.muzzleFlash) {
        this.muzzleFlash.material.opacity = 0;
      }
      if (this.flashLight) {
        this.flashLight.intensity = 0;
      }
    }, 50);
  }

  /**
   * 抛出弹壳
   */
  ejectShellCasing() {
    const casing = new THREE.Mesh(this.shellCasingGeometry, this.shellCasingMaterial);
    casing.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );

    const worldPos = new THREE.Vector3();
    this.weaponGroup.getWorldPosition(worldPos);
    casing.position.copy(worldPos);
    casing.position.y += 0.2;

    casing.userData = {
      velocity: new THREE.Vector3(
        (Math.random() - 0.3) * 5,
        Math.random() * 3 + 2,
        Math.random() * 2
      ),
      angularVelocity: new THREE.Vector3(
        Math.random() * 10,
        Math.random() * 10,
        Math.random() * 10
      ),
      createdAt: Date.now(),
      lifetime: 2000
    };

    casing.castShadow = true;
    this.scene.add(casing);
    this.shellCasings.push(casing);
  }

  /**
   * 更新弹壳物理
   */
  updateShellCasings(deltaTime) {
    const gravity = new THREE.Vector3(0, -15, 0);
    const currentTime = Date.now();

    for (let i = this.shellCasings.length - 1; i >= 0; i--) {
      const casing = this.shellCasings[i];
      const age = currentTime - casing.userData.createdAt;

      if (age > casing.userData.lifetime) {
        this.scene.remove(casing);
        this.shellCasings.splice(i, 1);
        continue;
      }

      casing.userData.velocity.add(gravity.clone().multiplyScalar(deltaTime));
      casing.position.add(casing.userData.velocity.clone().multiplyScalar(deltaTime));
      casing.rotation.x += casing.userData.angularVelocity.x * deltaTime;
      casing.rotation.y += casing.userData.angularVelocity.y * deltaTime;
      casing.rotation.z += casing.userData.angularVelocity.z * deltaTime;

      if (casing.position.y < 0) {
        casing.position.y = 0;
        casing.userData.velocity.set(0, 0, 0);
        casing.userData.angularVelocity.multiplyScalar(0.8);
      }
    }
  }

  /**
   * 换弹
   */
  reload() {
    if (this.isReloading || !this.weaponDef) return false;
    if (this.currentAmmo >= this.magazineSize) return false;

    // 检查是否有弹药
    const bulletType = this.weaponDef.bulletType;
    const available = window.playerInventory ? (window.playerInventory.ammo[bulletType] || 0) : 0;

    if (available <= 0) {
      // 显示无弹药提示
      if (window.weaponUI) {
        window.weaponUI.showNoAmmoHint();
      }
      return false;
    }

    this.isReloading = true;
    this.lastReloadTime = Date.now();

    this.playReloadSound();

    const reloadAnimation = () => {
      const elapsed = Date.now() - this.lastReloadTime;
      const progress = elapsed / this.reloadTime;

      if (progress < 1) {
        this.magazine.position.y = -0.15 - Math.sin(progress * Math.PI) * 0.1;
        requestAnimationFrame(reloadAnimation);
      } else {
        // 从物品栏装填弹药
        if (window.playerInventory) {
          window.playerInventory.reloadCurrentWeapon();
          this.currentAmmo = window.playerInventory.getCurrentAmmo();
        } else {
          this.currentAmmo = this.magazineSize;
        }
        this.magazine.position.y = -0.15;
        this.isReloading = false;

        if (window.weaponUI) {
          const reserveAmmo = window.playerInventory ? (window.playerInventory.ammo[bulletType] || 0) : 0;
          window.weaponUI.updateAmmo(this.currentAmmo, reserveAmmo);
        }
      }
    };

    requestAnimationFrame(reloadAnimation);
    return true;
  }

  /**
   * 更新武器状态
   */
  update(deltaTime) {
    // 同步弹药数（从 playerInventory 获取最新值）
    if (window.playerInventory && window.playerInventory.currentWeapon) {
      this.currentAmmo = window.playerInventory.currentWeapon.currentAmmo;
    }

    // 更新后坐力恢复
    if (this.recoilAmount > 0) {
      this.recoilAmount -= this.recoilRecovery * deltaTime;
      if (this.recoilAmount < 0) {
        this.recoilAmount = 0;
      }
    }

    // 应用后坐力
    if (this.weaponGroup) {
      const targetY = -0.25 - (this.recoilAmount || 0);
      this.weaponGroup.position.y += (targetY - this.weaponGroup.position.y) * 10 * deltaTime;

      // 射击动画
      if (this.shootAnimationProgress > 0) {
        this.shootAnimationProgress -= 5 * deltaTime;
        if (this.shootAnimationProgress < 0) {
          this.shootAnimationProgress = 0;
          this.isShooting = false;
        }

        const recoilZ = this.shootAnimationProgress * 0.1;
        this.weaponGroup.position.z = -0.5 + recoilZ;
      }

      // idle 动画
      const time = Date.now() * 0.001;
      this.weaponGroup.position.x = 0.25 + Math.sin(time) * 0.005;
      this.weaponGroup.position.y += Math.cos(time * 2) * 0.003;
    }

    // 更新弹壳
    this.updateShellCasings(deltaTime);

    // 更新 UI
    if (window.weaponUI && this.weaponDef) {
      const bulletType = this.weaponDef.bulletType;
      const reserveAmmo = window.playerInventory ? (window.playerInventory.ammo[bulletType] || 0) : 0;
      window.weaponUI.updateAmmo(this.currentAmmo, reserveAmmo);
      window.weaponUI.updateReloadState(this.isReloading);
    }
  }

  /**
   * 获取当前弹药
   */
  getAmmo() {
    return this.currentAmmo;
  }

  /**
   * 获取弹匣容量
   */
  getMagazineSize() {
    return this.magazineSize;
  }

  /**
   * 是否正在换弹
   */
  getIsReloading() {
    return this.isReloading;
  }

  /**
   * 清理武器
   */
  dispose() {
    this.clearWeaponModel();

    for (const casing of this.shellCasings) {
      this.scene.remove(casing);
      casing.geometry.dispose();
      casing.material.dispose();
    }
  }
}

// 武器 UI 管理类
class WeaponUI {
  constructor() {
    this.createUI();
  }

  createUI() {
    const ammoContainer = document.createElement('div');
    ammoContainer.id = 'ammo-container';
    ammoContainer.style.cssText = `
      position: absolute;
      bottom: 20px;
      right: 20px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      color: #fff;
      font-family: 'Segoe UI', sans-serif;
      text-shadow: 2px 2px 4px #000;
    `;

    // 武器名称
    const weaponName = document.createElement('div');
    weaponName.id = 'weapon-name';
    weaponName.style.cssText = `
      font-size: 18px;
      font-weight: bold;
      margin-bottom: 5px;
      color: #88aaff;
    `;
    weaponName.textContent = '无武器';

    // 弹药数量
    const ammoDisplay = document.createElement('div');
    ammoDisplay.id = 'ammo-display';
    ammoDisplay.style.cssText = `
      font-size: 48px;
      font-weight: bold;
      line-height: 1;
    `;
    ammoDisplay.innerHTML = '<span id="current-ammo">0</span> / <span id="reserve-ammo">0</span>';

    // 弹药条
    const ammoBarContainer = document.createElement('div');
    ammoBarContainer.style.cssText = `
      width: 150px;
      height: 10px;
      background: rgba(0, 0, 0, 0.7);
      border: 2px solid #fff;
      border-radius: 3px;
      margin-top: 5px;
      overflow: hidden;
    `;

    const ammoBar = document.createElement('div');
    ammoBar.id = 'ammo-bar';
    ammoBar.style.cssText = `
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #4488ff, #44ff88);
      transition: width 0.2s ease, background 0.3s ease;
    `;
    ammoBarContainer.appendChild(ammoBar);

    // 提示
    const hint = document.createElement('div');
    hint.id = 'weapon-hint';
    hint.style.cssText = `
      font-size: 14px;
      color: #ffaa00;
      margin-top: 5px;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;
    hint.textContent = 'Press R to Reload';

    ammoContainer.appendChild(weaponName);
    ammoContainer.appendChild(ammoDisplay);
    ammoContainer.appendChild(ammoBarContainer);
    ammoContainer.appendChild(hint);

    document.getElementById('ui-overlay').appendChild(ammoContainer);

    this.weaponNameEl = document.getElementById('weapon-name');
    this.currentAmmoEl = document.getElementById('current-ammo');
    this.reserveAmmoEl = document.getElementById('reserve-ammo');
    this.ammoBar = document.getElementById('ammo-bar');
    this.hintEl = document.getElementById('weapon-hint');
  }

  updateWeaponName(name) {
    if (this.weaponNameEl) {
      this.weaponNameEl.textContent = name || '无武器';
    }
  }

  updateAmmo(current, reserve) {
    if (this.currentAmmoEl) {
      this.currentAmmoEl.textContent = current;
    }
    if (this.reserveAmmoEl) {
      this.reserveAmmoEl.textContent = reserve;
    }

    // 获取弹匣容量来计算百分比
    const maxAmmo = (window.playerInventory && window.playerInventory.currentWeapon)
      ? window.playerInventory.currentWeapon.def.magazineSize
      : 30;

    const percent = (current / maxAmmo) * 100;
    if (this.ammoBar) {
      this.ammoBar.style.width = `${percent}%`;

      if (percent > 50) {
        this.ammoBar.style.background = 'linear-gradient(90deg, #4488ff, #44ff88)';
      } else if (percent > 25) {
        this.ammoBar.style.background = 'linear-gradient(90deg, #ffff44, #ffaa00)';
      } else {
        this.ammoBar.style.background = 'linear-gradient(90deg, #ff4444, #ff0000)';
      }
    }
  }

  updateReloadState(isReloading) {
    if (this.hintEl) {
      if (isReloading) {
        this.hintEl.style.opacity = 1;
        this.hintEl.textContent = 'Reloading...';
        this.hintEl.style.color = '#ff4444';
      } else {
        this.hintEl.style.opacity = 0;
        this.hintEl.textContent = 'Press R to Reload';
        this.hintEl.style.color = '#ffaa00';
      }
    }
  }

  showNoAmmoHint() {
    if (this.hintEl) {
      this.hintEl.style.opacity = 1;
      this.hintEl.textContent = 'No Ammo!';
      this.hintEl.style.color = '#ff0000';
      setTimeout(() => {
        this.hintEl.style.opacity = 0;
      }, 1500);
    }
  }
}

// 导出全局变量
window.weapon = null;
window.weaponUI = null;