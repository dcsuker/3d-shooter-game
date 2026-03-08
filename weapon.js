/**
 * Weapon Module - 枪械模型系统
 * 负责创建和管理 3D 枪械模型、射击效果、换弹系统
 */

class Weapon {
  constructor(scene, camera, playerMesh) {
    this.scene = scene;
    this.camera = camera;
    this.playerMesh = playerMesh;

    // 武器属性
    this.magazineSize = 30;
    this.currentAmmo = 30;
    this.isReloading = false;
    this.reloadTime = 2000; // 换弹时间（毫秒）
    this.lastReloadTime = 0;
    this.canShoot = true;
    this.shootCooldown = 150; // 射击间隔（毫秒）
    this.lastShootTime = 0;

    // 武器组（附着在玩家身上）
    this.weaponGroup = new THREE.Group();
    this.playerMesh.add(this.weaponGroup);

    // 创建枪械模型
    this.createWeapon();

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
   * 播放射击声音
   */
  playShootSound() {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    // 枪声效果（噪波+快速衰减）
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime);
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

    // 弹匣掉落声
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

    // 新弹匣插入声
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
   * 播放玩家移动声音（脚步声）
   */
  playMoveSound() {
    if (!this.audioContext) return;
    if (this.moveSoundPlaying) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime);

    gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + 0.15);

    this.moveSoundPlaying = true;
    setTimeout(() => {
      this.moveSoundPlaying = false;
    }, 250);
  }

  /**
   * 播放脚步声（左右脚交替）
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
   * 创建枪械模型（更好的突击步枪样式）
   */
  createWeapon() {
    // 枪身主体
    const bodyGeometry = new THREE.BoxGeometry(0.15, 0.12, 0.7);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a2a2a,
      metalness: 0.7,
      roughness: 0.5
    });
    this.body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.body.position.set(0, 0, 0);
    this.weaponGroup.add(this.body);

    // 枪管（更长）
    const barrelGeometry = new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8);
    const barrelMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      metalness: 0.9,
      roughness: 0.3
    });
    this.barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    this.barrel.rotation.x = Math.PI / 2;
    this.barrel.position.set(0, 0.02, -0.5);
    this.weaponGroup.add(this.barrel);

    // 枪口扩展（消焰器样式）
    const muzzleGeometry = new THREE.CylinderGeometry(0.04, 0.03, 0.1, 8);
    const muzzle = new THREE.Mesh(muzzleGeometry, barrelMaterial);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.02, -0.8);
    this.weaponGroup.add(muzzle);

    // 枪托
    const stockGeometry = new THREE.BoxGeometry(0.1, 0.18, 0.35);
    const stockMaterial = new THREE.MeshStandardMaterial({
      color: 0x5d4037,
      roughness: 0.8,
      metalness: 0.2
    });
    this.stock = new THREE.Mesh(stockGeometry, stockMaterial);
    this.stock.position.set(0, -0.05, 0.4);
    this.weaponGroup.add(this.stock);

    // 枪托底部
    const stockBottomGeometry = new THREE.BoxGeometry(0.08, 0.05, 0.2);
    const stockBottom = new THREE.Mesh(stockBottomGeometry, stockMaterial);
    stockBottom.position.set(0, -0.12, 0.35);
    this.weaponGroup.add(stockBottom);

    // 弹匣（弧形）
    const magGeometry = new THREE.BoxGeometry(0.09, 0.25, 0.15);
    const magMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      metalness: 0.5,
      roughness: 0.6
    });
    this.magazine = new THREE.Mesh(magGeometry, magMaterial);
    this.magazine.position.set(0, -0.18, 0);
    this.weaponGroup.add(this.magazine);

    // 弹匣底部
    const magBottomGeometry = new THREE.BoxGeometry(0.08, 0.1, 0.14);
    const magBottom = new THREE.Mesh(magBottomGeometry, magMaterial);
    magBottom.position.set(0, -0.32, 0);
    this.weaponGroup.add(magBottom);

    // 前握把
    const foregripGeometry = new THREE.BoxGeometry(0.08, 0.15, 0.08);
    const foregripMaterial = new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.9,
      metalness: 0.1
    });
    this.foregrip = new THREE.Mesh(foregripGeometry, foregripMaterial);
    this.foregrip.position.set(0, -0.05, -0.25);
    this.weaponGroup.add(this.foregrip);

    // 瞄准器
    const sightGeometry = new THREE.BoxGeometry(0.02, 0.04, 0.02);
    const sightMaterial = new THREE.MeshStandardMaterial({
      color: 0x000000,
      metalness: 0.9,
      roughness: 0.1
    });

    // 前准星
    this.frontSight = new THREE.Mesh(sightGeometry, sightMaterial);
    this.frontSight.position.set(0, 0.1, -0.45);
    this.weaponGroup.add(this.frontSight);

    // 前准星护圈
    const frontSightGuardGeometry = new THREE.TorusGeometry(0.03, 0.005, 8, 16);
    const frontSightGuard = new THREE.Mesh(frontSightGuardGeometry, sightMaterial);
    frontSightGuard.rotation.y = Math.PI / 2;
    frontSightGuard.position.set(0, 0.1, -0.45);
    this.weaponGroup.add(frontSightGuard);

    // 后准星
    this.rearSight = new THREE.Mesh(sightGeometry, sightMaterial);
    this.rearSight.position.set(0, 0.1, 0.25);
    this.weaponGroup.add(this.rearSight);

    // 后准星护圈
    const rearSightGuardGeometry = new THREE.TorusGeometry(0.035, 0.005, 8, 16);
    const rearSightGuard = new THREE.Mesh(rearSightGuardGeometry, sightMaterial);
    rearSightGuard.rotation.y = Math.PI / 2;
    rearSightGuard.position.set(0, 0.1, 0.25);
    this.weaponGroup.add(rearSightGuard);

    // 枪口火光（隐藏，射击时显示）
    const flashGeometry = new THREE.SphereGeometry(0.12, 8, 8);
    const flashMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0
    });
    this.muzzleFlash = new THREE.Mesh(flashGeometry, flashMaterial);
    this.muzzleFlash.position.set(0, 0.02, -0.9);
    this.weaponGroup.add(this.muzzleFlash);

    // 添加点光源到枪口（用于射击时的火光）
    this.flashLight = new THREE.PointLight(0xffaa00, 0, 6);
    this.flashLight.position.set(0, 0.02, -0.85);
    this.weaponGroup.add(this.flashLight);

    // 设置武器位置（相对于玩家）
    // 将武器放在玩家右侧下方
    this.weaponGroup.position.set(0.35, -0.2, 0.2);
    // 将武器指向前方
    this.weaponGroup.rotation.x = -0.3;
    this.weaponGroup.rotation.y = -0.2;
  }

  /**
   * 射击
   * @returns {THREE.Vector3|null} - 射击方向，如果无法射击则返回 null
   */
  shoot() {
    const currentTime = Date.now();

    if (this.isReloading || this.currentAmmo <= 0 || currentTime - this.lastShootTime < this.shootCooldown) {
      return null;
    }

    this.currentAmmo--;
    this.lastShootTime = currentTime;
    this.recoilAmount = 0.15;
    this.shootAnimationProgress = 1;
    this.isShooting = true;

    // 播放射击声音
    this.playShootSound();

    // 显示枪口火光
    this.showMuzzleFlash();

    // 瞄准时显示瞄准镜闪光
    if (window.player && window.player.isAiming && window.player.showScopeFlash) {
      window.player.showScopeFlash();
    }

    // 抛出弹壳
    this.ejectShellCasing();

    // 获取射击方向
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);

    // 添加散布
    direction.x += (Math.random() - 0.5) * 0.05;
    direction.y += (Math.random() - 0.5) * 0.05;
    direction.z += (Math.random() - 0.5) * 0.05;
    direction.normalize();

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

    // 快速衰减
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
    casing.position.set(0.2, -0.1, 0);
    casing.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );

    // 相对于世界坐标的位置
    const worldPos = new THREE.Vector3();
    this.weaponGroup.getWorldPosition(worldPos);
    casing.position.copy(worldPos);
    casing.position.y += 0.2;

    // 弹壳物理属性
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

      // 应用重力
      casing.userData.velocity.add(gravity.clone().multiplyScalar(deltaTime));

      // 更新位置
      casing.position.add(casing.userData.velocity.clone().multiplyScalar(deltaTime));

      // 更新旋转
      casing.rotation.x += casing.userData.angularVelocity.x * deltaTime;
      casing.rotation.y += casing.userData.angularVelocity.y * deltaTime;
      casing.rotation.z += casing.userData.angularVelocity.z * deltaTime;

      // 地面碰撞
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
    if (this.isReloading || this.currentAmmo >= this.magazineSize) {
      return false;
    }

    this.isReloading = true;
    this.lastReloadTime = Date.now();

    // 播放换弹声音
    this.playReloadSound();

    // 换弹动画（简单下压弹匣）
    const reloadAnimation = () => {
      const elapsed = Date.now() - this.lastReloadTime;
      const progress = elapsed / this.reloadTime;

      if (progress < 1) {
        // 弹匣下移
        this.magazine.position.y = -0.15 - Math.sin(progress * Math.PI) * 0.1;
        requestAnimationFrame(reloadAnimation);
      } else {
        // 完成换弹
        this.currentAmmo = this.magazineSize;
        this.magazine.position.y = -0.15;
        this.isReloading = false;

        // 触发事件
        if (window.weaponUI) {
          window.weaponUI.updateAmmo(this.currentAmmo);
        }
      }
    };

    requestAnimationFrame(reloadAnimation);
    return true;
  }

  /**
   * 更新武器状态
   * @param {number} deltaTime - 时间增量（秒）
   */
  update(deltaTime) {
    // 更新后坐力恢复
    if (this.recoilAmount > 0) {
      this.recoilAmount -= this.recoilRecovery * deltaTime;
      if (this.recoilAmount < 0) {
        this.recoilAmount = 0;
      }
    }

    // 应用后坐力到武器位置
    const targetY = -0.25 - this.recoilAmount;
    this.weaponGroup.position.y += (targetY - this.weaponGroup.position.y) * 10 * deltaTime;

    // 射击动画
    if (this.shootAnimationProgress > 0) {
      this.shootAnimationProgress -= 5 * deltaTime;
      if (this.shootAnimationProgress < 0) {
        this.shootAnimationProgress = 0;
        this.isShooting = false;
      }

      // 武器后坐动画
      const recoilZ = this.shootAnimationProgress * 0.1;
      this.weaponGroup.position.z = -0.5 + recoilZ;
    }

    // 武器摆动（idle 动画）
    const time = Date.now() * 0.001;
    this.weaponGroup.position.x = 0.25 + Math.sin(time) * 0.005;
    this.weaponGroup.position.y += Math.cos(time * 2) * 0.003;

    // 更新弹壳
    this.updateShellCasings(deltaTime);

    // 更新 UI
    if (window.weaponUI) {
      window.weaponUI.updateAmmo(this.currentAmmo);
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
   * 添加弹药（用于调试）
   */
  addAmmo(amount) {
    this.currentAmmo = Math.min(this.magazineSize, this.currentAmmo + amount);
  }

  /**
   * 清理武器
   */
  dispose() {
    this.camera.remove(this.weaponGroup);

    // 释放几何体和材质
    this.body.geometry.dispose();
    this.body.material.dispose();
    this.barrel.geometry.dispose();
    this.barrel.material.dispose();
    this.stock.geometry.dispose();
    this.stock.material.dispose();
    this.magazine.geometry.dispose();
    this.magazine.material.dispose();

    // 清理弹壳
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

  /**
   * 创建 UI 元素
   */
  createUI() {
    // 弹药显示容器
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

    // 弹药数量
    const ammoDisplay = document.createElement('div');
    ammoDisplay.id = 'ammo-display';
    ammoDisplay.style.cssText = `
      font-size: 48px;
      font-weight: bold;
      line-height: 1;
    `;
    ammoDisplay.innerHTML = '<span id="current-ammo">30</span> / <span id="max-ammo">30</span>';

    // 弹药条背景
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

    // 弹药条填充
    const ammoBar = document.createElement('div');
    ammoBar.id = 'ammo-bar';
    ammoBar.style.cssText = `
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #4488ff, #44ff88);
      transition: width 0.2s ease, background 0.3s ease;
    `;
    ammoBarContainer.appendChild(ammoBar);

    // 换弹提示
    const reloadHint = document.createElement('div');
    reloadHint.id = 'reload-hint';
    reloadHint.style.cssText = `
      font-size: 14px;
      color: #ffaa00;
      margin-top: 5px;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;
    reloadHint.textContent = 'Press R to Reload';

    ammoContainer.appendChild(ammoDisplay);
    ammoContainer.appendChild(ammoBarContainer);
    ammoContainer.appendChild(reloadHint);

    document.getElementById('ui-overlay').appendChild(ammoContainer);

    // 保存引用
    this.currentAmmoElement = document.getElementById('current-ammo');
    this.ammoBar = document.getElementById('ammo-bar');
    this.reloadHint = document.getElementById('reload-hint');
  }

  /**
   * 更新弹药显示
   */
  updateAmmo(currentAmmo) {
    this.currentAmmoElement.textContent = currentAmmo;

    const percent = (currentAmmo / 30) * 100;
    this.ammoBar.style.width = `${percent}%`;

    // 根据弹药量改变颜色
    if (percent > 50) {
      this.ammoBar.style.background = 'linear-gradient(90deg, #4488ff, #44ff88)';
    } else if (percent > 25) {
      this.ammoBar.style.background = 'linear-gradient(90deg, #ffff44, #ffaa00)';
    } else {
      this.ammoBar.style.background = 'linear-gradient(90deg, #ff4444, #ff0000)';
    }
  }

  /**
   * 更新换弹状态
   */
  updateReloadState(isReloading) {
    if (isReloading) {
      this.reloadHint.style.opacity = 1;
      this.reloadHint.textContent = 'Reloading...';
    } else {
      this.reloadHint.style.opacity = 0;
      this.reloadHint.textContent = 'Press R to Reload';
    }
  }
}

// 导出全局变量
window.weapon = null;
window.weaponUI = null;
