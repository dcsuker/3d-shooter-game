/**
 * Grenade Module - 投掷物系统
 * 包含手榴弹、闪光弹、烟雾弹
 */

class GrenadeSystem {
  constructor(scene) {
    this.scene = scene;

    // 投掷物库存
    this.grenades = {
      frag: 0,      // 手榴弹
      flash: 0,     // 闪光弹
      smoke: 0      // 烟雾弹
    };
    this.maxGrenades = 5; // 每种投掷物最大数量

    // 活跃的投掷物
    this.activeGrenades = [];

    // 倒计时显示
    this.countdownSprites = [];

    // 烟雾效果
    this.smokeEffects = [];

    // 闪光效果状态
    this.flashEffectActive = false;
    this.flashEffectOpacity = 0;

    // 物理参数
    this.gravity = -20;
    this.throwForce = 25;

    // 音频
    this.audioContext = null;
    this.initAudio();

    // 倒计时文本画布缓存
    this.countdownCanvas = document.createElement('canvas');
    this.countdownCanvas.width = 128;
    this.countdownCanvas.height = 64;
    this.countdownContext = this.countdownCanvas.getContext('2d');
  }

  /**
   * 创建倒计时文本纹理
   */
  createCountdownTexture(seconds, isWarning) {
    const ctx = this.countdownContext;
    ctx.clearRect(0, 0, 128, 64);

    // 背景
    ctx.fillStyle = isWarning ? 'rgba(255, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, 128, 64);

    // 边框
    ctx.strokeStyle = isWarning ? '#ff0000' : '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 124, 60);

    // 文本
    ctx.fillStyle = isWarning ? '#ff0000' : '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(seconds.toFixed(1) + 's', 64, 32);

    const texture = new THREE.CanvasTexture(this.countdownCanvas);
    texture.needsUpdate = true;
    return texture;
  }

  /**
   * 创建倒计时精灵
   */
  createCountdownSprite(grenade, fuseTime) {
    const texture = this.createCountdownTexture(fuseTime / 1000, false);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(1.5, 0.75, 1);
    sprite.position.copy(grenade.position);
    sprite.position.y += 0.8;

    sprite.userData = {
      grenade: grenade,
      fuseTime: fuseTime
    };

    this.scene.add(sprite);
    this.countdownSprites.push(sprite);
    return sprite;
  }

  /**
   * 更新倒计时显示
   */
  updateCountdownSprites(currentTime) {
    for (let i = this.countdownSprites.length - 1; i >= 0; i--) {
      const sprite = this.countdownSprites[i];
      const grenade = sprite.userData.grenade;

      // 如果投掷物已爆炸，移除倒计时
      if (!grenade || grenade.userData.exploded || !this.activeGrenades.includes(grenade)) {
        this.scene.remove(sprite);
        sprite.material.map.dispose();
        sprite.material.dispose();
        this.countdownSprites.splice(i, 1);
        continue;
      }

      // 更新位置（跟随投掷物）
      sprite.position.copy(grenade.position);
      sprite.position.y += 0.8;

      // 计算剩余时间
      const elapsed = currentTime - grenade.userData.createdAt;
      const remaining = Math.max(0, (grenade.userData.fuseTime - elapsed) / 1000);
      const isWarning = remaining <= 2;

      // 更新纹理
      sprite.material.map.dispose();
      sprite.material.map = this.createCountdownTexture(remaining, isWarning);
    }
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
   * 播放爆炸声音
   */
  playExplosionSound() {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(100, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(20, this.audioContext.currentTime + 0.3);

    gainNode.gain.setValueAtTime(0.8, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + 0.5);
  }

  /**
   * 播放闪光弹声音
   */
  playFlashSound() {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(2000, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.2);

    gainNode.gain.setValueAtTime(0.5, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + 0.3);
  }

  /**
   * 播放烟雾弹声音
   */
  playSmokeSound() {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
    oscillator.frequency.linearRampToValueAtTime(50, this.audioContext.currentTime + 0.5);

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + 0.5);
  }

  /**
   * 投掷手榴弹
   */
  throwFrag(position, direction) {
    if (this.grenades.frag <= 0) return false;

    this.grenades.frag--;
    this.createGrenade(position, direction, 'frag');
    return true;
  }

  /**
   * 投掷闪光弹
   */
  throwFlash(position, direction) {
    if (this.grenades.flash <= 0) return false;

    this.grenades.flash--;
    this.createGrenade(position, direction, 'flash');
    return true;
  }

  /**
   * 投掷烟雾弹
   */
  throwSmoke(position, direction) {
    if (this.grenades.smoke <= 0) return false;

    this.grenades.smoke--;
    this.createGrenade(position, direction, 'smoke');
    return true;
  }

  /**
   * 创建投掷物
   */
  createGrenade(position, direction, type) {
    let geometry, material, fuseTime;

    switch (type) {
      case 'frag':
        // 手榴弹 - 深绿色球体
        geometry = new THREE.SphereGeometry(0.12, 16, 16);
        material = new THREE.MeshStandardMaterial({
          color: 0x2d4a2d,
          roughness: 0.6,
          metalness: 0.3
        });
        fuseTime = 7000; // 7秒引信
        break;

      case 'flash':
        // 闪光弹 - 银白色圆柱
        geometry = new THREE.CylinderGeometry(0.06, 0.06, 0.2, 12);
        material = new THREE.MeshStandardMaterial({
          color: 0xcccccc,
          roughness: 0.3,
          metalness: 0.8
        });
        fuseTime = 5000; // 5秒引信
        break;

      case 'smoke':
        // 烟雾弹 - 灰色圆柱
        geometry = new THREE.CylinderGeometry(0.08, 0.08, 0.25, 12);
        material = new THREE.MeshStandardMaterial({
          color: 0x666666,
          roughness: 0.7,
          metalness: 0.2
        });
        fuseTime = 5000; // 5秒引信
        break;
    }

    const grenade = new THREE.Mesh(geometry, material);
    grenade.position.copy(position);
    grenade.castShadow = true;

    // 投掷速度
    const velocity = direction.clone().multiplyScalar(this.throwForce);
    velocity.y += 8; // 向上抛物线

    grenade.userData = {
      type: type,
      velocity: velocity,
      angularVelocity: new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        Math.random() * 5,
        (Math.random() - 0.5) * 10
      ),
      fuseTime: fuseTime,
      createdAt: Date.now(),
      exploded: false
    };

    this.scene.add(grenade);
    this.activeGrenades.push(grenade);

    // 创建倒计时显示
    this.createCountdownSprite(grenade, fuseTime);
  }

  /**
   * 更新投掷物
   */
  update(deltaTime) {
    const currentTime = Date.now();

    // 更新倒计时显示
    this.updateCountdownSprites(currentTime);

    // 更新活跃的投掷物
    for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
      const grenade = this.activeGrenades[i];
      const age = currentTime - grenade.userData.createdAt;

      // 检查是否应该爆炸
      if (age >= grenade.userData.fuseTime && !grenade.userData.exploded) {
        this.explode(grenade);
        continue;
      }

      // 应用重力
      grenade.userData.velocity.y += this.gravity * deltaTime;

      // 更新位置
      grenade.position.add(grenade.userData.velocity.clone().multiplyScalar(deltaTime));

      // 更新旋转
      grenade.rotation.x += grenade.userData.angularVelocity.x * deltaTime;
      grenade.rotation.y += grenade.userData.angularVelocity.y * deltaTime;
      grenade.rotation.z += grenade.userData.angularVelocity.z * deltaTime;

      // 地面碰撞
      if (grenade.position.y < 0.12) {
        grenade.position.y = 0.12;
        grenade.userData.velocity.y *= -0.3; // 弹跳
        grenade.userData.velocity.x *= 0.8;
        grenade.userData.velocity.z *= 0.8;
        grenade.userData.angularVelocity.multiplyScalar(0.5);
      }
    }

    // 更新烟雾效果
    this.updateSmokeEffects(deltaTime);

    // 更新闪光效果
    this.updateFlashEffect();
  }

  /**
   * 投掷物爆炸
   */
  explode(grenade) {
    grenade.userData.exploded = true;

    switch (grenade.userData.type) {
      case 'frag':
        this.explodeFrag(grenade.position);
        break;
      case 'flash':
        this.explodeFlash(grenade.position);
        break;
      case 'smoke':
        this.explodeSmoke(grenade.position);
        break;
    }

    // 移除投掷物
    this.scene.remove(grenade);
    const index = this.activeGrenades.indexOf(grenade);
    if (index > -1) {
      this.activeGrenades.splice(index, 1);
    }
    grenade.geometry.dispose();
    grenade.material.dispose();
  }

  /**
   * 手榴弹爆炸
   */
  explodeFrag(position) {
    this.playExplosionSound();

    // 创建爆炸效果
    this.createExplosionEffect(position, 0xff6600, 5);

    // 对范围内的敌人造成伤害
    const explosionRadius = 8;
    const maxDamage = 80;

    if (window.enemySystem) {
      for (const enemy of window.enemySystem.getEnemies()) {
        const distance = enemy.position.distanceTo(position);
        if (distance < explosionRadius) {
          // 伤害随距离衰减
          const damage = maxDamage * (1 - distance / explosionRadius);
          window.enemySystem.damageEnemy(enemy, damage);
        }
      }
    }

    // 对玩家造成伤害（如果距离太近）
    if (window.player) {
      const playerDistance = window.player.getPosition().distanceTo(position);
      if (playerDistance < explosionRadius) {
        const damage = maxDamage * 0.5 * (1 - playerDistance / explosionRadius);
        window.player.takeDamage(damage);
      }
    }
  }

  /**
   * 闪光弹爆炸
   */
  explodeFlash(position) {
    this.playFlashSound();

    // 创建闪光效果
    this.createExplosionEffect(position, 0xffffff, 3);

    // 闪光范围
    const flashRadius = 15;

    // 对范围内的敌人造成致盲效果
    if (window.enemySystem) {
      for (const enemy of window.enemySystem.getEnemies()) {
        const distance = enemy.position.distanceTo(position);
        if (distance < flashRadius) {
          // 检查是否有视线阻挡
          const direction = enemy.position.clone().sub(position).normalize();
          const raycaster = new THREE.Raycaster(position, direction, 0, distance);
          const obstacles = window.gameScene ? window.gameScene.obstacles : [];
          const intersects = raycaster.intersectObjects(obstacles, true);

          if (intersects.length === 0) {
            // 致盲敌人
            enemy.userData.blinded = true;
            enemy.userData.blindTime = Date.now();
            enemy.userData.blindDuration = 5000; // 5秒
          }
        }
      }
    }

    // 对玩家造成致盲效果
    if (window.player) {
      const playerPos = window.player.getPosition();
      const playerDistance = playerPos.distanceTo(position);

      if (playerDistance < flashRadius) {
        // 检查玩家是否面向闪光弹
        const toFlash = position.clone().sub(playerPos).normalize();
        const playerDir = new THREE.Vector3();
        window.player.camera.getWorldDirection(playerDir);
        const dot = toFlash.dot(playerDir);

        if (dot > -0.3) { // 玩家面向或侧向闪光弹
          this.flashEffectActive = true;
          this.flashEffectOpacity = 1;
        }
      }
    }
  }

  /**
   * 烟雾弹爆炸
   */
  explodeSmoke(position) {
    this.playSmokeSound();

    // 创建烟雾效果
    const smokeEffect = {
      position: position.clone(),
      particles: [],
      createdAt: Date.now(),
      duration: 15000 // 15秒
    };

    // 创建烟雾粒子
    const particleCount = 50;
    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.SphereGeometry(0.5 + Math.random() * 1.5, 8, 8);
      const material = new THREE.MeshBasicMaterial({
        color: 0x888888,
        transparent: true,
        opacity: 0.6,
        fog: true
      });
      const particle = new THREE.Mesh(geometry, material);

      // 随机位置
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 5;
      particle.position.set(
        position.x + Math.cos(angle) * radius,
        position.y + Math.random() * 3,
        position.z + Math.sin(angle) * radius
      );

      particle.userData = {
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          Math.random() * 1,
          (Math.random() - 0.5) * 2
        ),
        originalOpacity: 0.6
      };

      this.scene.add(particle);
      smokeEffect.particles.push(particle);
    }

    this.smokeEffects.push(smokeEffect);
  }

  /**
   * 创建爆炸效果
   */
  createExplosionEffect(position, color, radius) {
    // 爆炸球体
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 1
    });
    const explosion = new THREE.Mesh(geometry, material);
    explosion.position.copy(position);
    explosion.userData = {
      startTime: Date.now(),
      duration: 500,
      maxRadius: radius
    };
    this.scene.add(explosion);

    // 动画
    const animateExplosion = () => {
      const elapsed = Date.now() - explosion.userData.startTime;
      const progress = elapsed / explosion.userData.duration;

      if (progress < 1) {
        const scale = 1 + (explosion.userData.maxRadius - 1) * progress;
        explosion.scale.set(scale, scale, scale);
        explosion.material.opacity = 1 - progress;
        requestAnimationFrame(animateExplosion);
      } else {
        this.scene.remove(explosion);
        explosion.geometry.dispose();
        explosion.material.dispose();
      }
    };
    animateExplosion();

    // 点光源
    const light = new THREE.PointLight(color, 3, 15);
    light.position.copy(position);
    this.scene.add(light);

    setTimeout(() => {
      this.scene.remove(light);
    }, 300);
  }

  /**
   * 更新烟雾效果
   */
  updateSmokeEffects(deltaTime) {
    const currentTime = Date.now();

    for (let i = this.smokeEffects.length - 1; i >= 0; i--) {
      const smoke = this.smokeEffects[i];
      const age = currentTime - smoke.createdAt;

      if (age > smoke.duration) {
        // 移除烟雾
        for (const particle of smoke.particles) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
        }
        this.smokeEffects.splice(i, 1);
        continue;
      }

      // 更新粒子
      for (const particle of smoke.particles) {
        // 缓慢移动
        particle.position.add(particle.userData.velocity.clone().multiplyScalar(deltaTime));

        // 淡出
        const fadeProgress = age / smoke.duration;
        if (fadeProgress > 0.7) {
          particle.material.opacity = particle.userData.originalOpacity * (1 - (fadeProgress - 0.7) / 0.3);
        }
      }
    }
  }

  /**
   * 更新闪光效果
   */
  updateFlashEffect() {
    if (!this.flashEffectActive) return;

    // 更新闪光遮罩
    let overlay = document.getElementById('flash-overlay');
    if (!overlay && this.flashEffectOpacity > 0) {
      overlay = document.createElement('div');
      overlay.id = 'flash-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: white;
        pointer-events: none;
        z-index: 1000;
      `;
      document.body.appendChild(overlay);
    }

    if (overlay) {
      overlay.style.opacity = this.flashEffectOpacity;

      // 逐渐恢复
      this.flashEffectOpacity -= 0.02;

      if (this.flashEffectOpacity <= 0) {
        this.flashEffectActive = false;
        document.body.removeChild(overlay);
      }
    }
  }

  /**
   * 补充弹药
   */
  addGrenade(type, amount) {
    if (this.grenades[type] !== undefined) {
      this.grenades[type] = Math.min(this.maxGrenades, this.grenades[type] + amount);
    }
  }

  /**
   * 获取投掷物数量
   */
  getGrenadeCount(type) {
    return this.grenades[type] || 0;
  }

  /**
   * 清除所有投掷物
   */
  clearAll() {
    // 清除活跃投掷物
    for (const grenade of this.activeGrenades) {
      this.scene.remove(grenade);
      grenade.geometry.dispose();
      grenade.material.dispose();
    }
    this.activeGrenades = [];

    // 清除倒计时显示
    for (const sprite of this.countdownSprites) {
      this.scene.remove(sprite);
      if (sprite.material.map) sprite.material.map.dispose();
      sprite.material.dispose();
    }
    this.countdownSprites = [];

    // 清除烟雾
    for (const smoke of this.smokeEffects) {
      for (const particle of smoke.particles) {
        this.scene.remove(particle);
        particle.geometry.dispose();
        particle.material.dispose();
      }
    }
    this.smokeEffects = [];

    // 重置库存
    this.grenades = {
      frag: 0,
      flash: 0,
      smoke: 0
    };

    // 清除闪光效果
    const overlay = document.getElementById('flash-overlay');
    if (overlay) {
      document.body.removeChild(overlay);
    }
    this.flashEffectActive = false;
  }
}

// 创建 UI
class GrenadeUI {
  constructor() {
    this.createUI();
  }

  createUI() {
    const container = document.createElement('div');
    container.id = 'grenade-container';
    container.style.cssText = `
      position: absolute;
      bottom: 80px;
      right: 20px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      color: #fff;
      font-family: 'Segoe UI', sans-serif;
      text-shadow: 1px 1px 2px #000;
    `;

    // 手榴弹
    const fragDiv = document.createElement('div');
    fragDiv.id = 'grenade-frag';
    fragDiv.style.cssText = `
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.5);
      padding: 5px 10px;
      border-radius: 5px;
    `;
    fragDiv.innerHTML = `
      <span style="font-size: 18px;">💣</span>
      <span id="frag-count">0/5</span>
      <span style="font-size: 12px; opacity: 0.7;">[G]</span>
    `;

    // 闪光弹
    const flashDiv = document.createElement('div');
    flashDiv.id = 'grenade-flash';
    flashDiv.style.cssText = `
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.5);
      padding: 5px 10px;
      border-radius: 5px;
    `;
    flashDiv.innerHTML = `
      <span style="font-size: 18px;">💡</span>
      <span id="flash-count">0/5</span>
      <span style="font-size: 12px; opacity: 0.7;">[F]</span>
    `;

    // 烟雾弹
    const smokeDiv = document.createElement('div');
    smokeDiv.id = 'grenade-smoke';
    smokeDiv.style.cssText = `
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.5);
      padding: 5px 10px;
      border-radius: 5px;
    `;
    smokeDiv.innerHTML = `
      <span style="font-size: 18px;">💨</span>
      <span id="smoke-count">0/5</span>
      <span style="font-size: 12px; opacity: 0.7;">[V]</span>
    `;

    container.appendChild(fragDiv);
    container.appendChild(flashDiv);
    container.appendChild(smokeDiv);

    document.getElementById('ui-overlay').appendChild(container);
  }

  updateUI(grenadeSystem) {
    const fragCount = document.getElementById('frag-count');
    const flashCount = document.getElementById('flash-count');
    const smokeCount = document.getElementById('smoke-count');

    if (fragCount) fragCount.textContent = `${grenadeSystem.getGrenadeCount('frag')}/5`;
    if (flashCount) flashCount.textContent = `${grenadeSystem.getGrenadeCount('flash')}/5`;
    if (smokeCount) smokeCount.textContent = `${grenadeSystem.getGrenadeCount('smoke')}/5`;
  }
}

// 导出全局变量
window.grenadeSystem = null;
window.grenadeUI = null;