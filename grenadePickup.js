/**
 * GrenadePickup Module - 投掷物拾取系统
 * 在场景中生成可拾取的手榴弹、闪光弹、烟雾弹
 */

class GrenadePickupSystem {
  constructor(scene) {
    this.scene = scene;
    this.pickups = [];

    // 生成设置
    this.spawnInterval = 8000; // 生成间隔（毫秒）
    this.lastSpawnTime = 0;
    this.maxPickups = 6; // 场景中最大拾取物数量

    // 拾取范围
    this.pickupRange = 2;

    // 几何体和材质（复用）
    this.geometries = {
      frag: new THREE.SphereGeometry(0.15, 12, 12),
      flash: new THREE.CylinderGeometry(0.08, 0.08, 0.25, 12),
      smoke: new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12)
    };

    this.materials = {
      frag: new THREE.MeshStandardMaterial({
        color: 0x2d4a2d,
        roughness: 0.6,
        metalness: 0.3,
        emissive: 0x1a2a1a,
        emissiveIntensity: 0.3
      }),
      flash: new THREE.MeshStandardMaterial({
        color: 0xcccccc,
        roughness: 0.3,
        metalness: 0.8,
        emissive: 0x444444,
        emissiveIntensity: 0.5
      }),
      smoke: new THREE.MeshStandardMaterial({
        color: 0x666666,
        roughness: 0.7,
        metalness: 0.2,
        emissive: 0x333333,
        emissiveIntensity: 0.3
      })
    };
  }

  /**
   * 生成投掷物拾取
   */
  spawnPickup() {
    if (this.pickups.length >= this.maxPickups) {
      return;
    }

    // 随机选择类型
    const types = ['frag', 'flash', 'smoke'];
    const type = types[Math.floor(Math.random() * types.length)];

    // 随机位置
    let position;
    let attempts = 0;
    const maxAttempts = 20;

    while (attempts < maxAttempts) {
      position = new THREE.Vector3(
        (Math.random() - 0.5) * 180,
        0.3,
        (Math.random() - 0.5) * 180
      );

      // 检查是否与障碍物重叠
      let valid = true;
      if (window.gameScene && window.gameScene.obstacles) {
        for (const obstacle of window.gameScene.obstacles) {
          const obstacleBox = new THREE.Box3().setFromObject(obstacle);
          if (obstacleBox.containsPoint(position)) {
            valid = false;
            break;
          }
        }
      }

      // 检查是否与玩家太近
      if (valid && window.player) {
        const playerPos = window.player.getPosition();
        if (position.distanceTo(playerPos) < 10) {
          valid = false;
        }
      }

      if (valid) break;
      attempts++;
    }

    // 创建拾取物
    const geometry = this.geometries[type];
    const material = this.materials[type];
    const pickup = new THREE.Mesh(geometry, material);

    pickup.position.copy(position);
    pickup.castShadow = true;

    // 如果是圆柱体，调整旋转
    if (type === 'flash' || type === 'smoke') {
      pickup.rotation.z = Math.PI / 2;
    }

    pickup.userData = {
      type: 'grenadePickup',
      grenadeType: type,
      createdAt: Date.now()
    };

    // 创建发光环
    const ringGeometry = new THREE.RingGeometry(0.2, 0.3, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: type === 'frag' ? 0x44ff44 : (type === 'flash' ? 0xffff44 : 0x888888),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.25;
    pickup.add(ring);

    this.scene.add(pickup);
    this.pickups.push(pickup);
  }

  /**
   * 更新拾取物
   */
  update(deltaTime, playerPosition) {
    const currentTime = Date.now();

    // 尝试生成新的拾取物
    if (currentTime - this.lastSpawnTime > this.spawnInterval) {
      this.spawnPickup();
      this.lastSpawnTime = currentTime;
    }

    // 检查拾取
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];

      // 漂浮动画
      pickup.position.y = 0.3 + Math.sin(currentTime * 0.003 + i) * 0.1;
      pickup.rotation.y += deltaTime * 2;

      // 检查玩家距离
      const distance = playerPosition.distanceTo(pickup.position);
      if (distance < this.pickupRange) {
        this.pickup(pickup, i);
      }
    }
  }

  /**
   * 拾取投掷物
   */
  pickup(pickup, index) {
    const type = pickup.userData.grenadeType;

    if (window.grenadeSystem) {
      const currentCount = window.grenadeSystem.getGrenadeCount(type);
      const maxCount = 5;

      if (currentCount < maxCount) {
        window.grenadeSystem.addGrenade(type, 1);

        // 更新UI
        if (window.grenadeUI) {
          window.grenadeUI.updateUI(window.grenadeSystem);
        }

        // 播放拾取音效
        this.playPickupSound();

        // 显示拾取提示
        this.showPickupMessage(type);

        // 移除拾取物
        this.removePickup(index);
      }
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
    oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.15);
  }

  /**
   * 显示拾取提示
   */
  showPickupMessage(type) {
    const names = {
      frag: '手榴弹',
      flash: '闪光弹',
      smoke: '烟雾弹'
    };

    const uiOverlay = document.getElementById('ui-overlay');
    if (!uiOverlay) return;

    const message = document.createElement('div');
    message.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #44ff44;
      font-size: 20px;
      font-weight: bold;
      text-shadow: 0 0 5px #000;
      pointer-events: none;
      animation: pickupFade 1s ease-out forwards;
    `;
    message.textContent = `+1 ${names[type]}`;
    uiOverlay.appendChild(message);

    setTimeout(() => {
      message.remove();
    }, 1000);
  }

  /**
   * 移除拾取物
   */
  removePickup(index) {
    const pickup = this.pickups[index];
    this.scene.remove(pickup);
    this.pickups.splice(index, 1);
  }

  /**
   * 清除所有拾取物
   */
  clearAll() {
    for (const pickup of this.pickups) {
      this.scene.remove(pickup);
    }
    this.pickups = [];
    this.lastSpawnTime = 0;
  }
}

// 添加拾取动画样式
const pickupStyle = document.createElement('style');
pickupStyle.textContent = `
  @keyframes pickupFade {
    0% {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -80%) scale(1.2);
    }
  }
`;
document.head.appendChild(pickupStyle);

// 导出全局变量
window.grenadePickupSystem = null;