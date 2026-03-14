/**
 * Bullet Module - 子弹系统
 * 负责创建、管理和移除子弹，包括视觉效果
 */

class BulletSystem {
  constructor(scene) {
    this.scene = scene;
    this.bullets = [];
    this.bulletSpeed = 50;
    this.bulletLifetime = 2000; // 子弹存活时间（毫秒）
    this.bulletRadius = 0.15;

    // 子弹几何体和材质（复用）
    this.bulletGeometry = new THREE.SphereGeometry(this.bulletRadius, 8, 8);
    this.bulletMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00
    });

    // 子弹轨迹粒子
    this.trailParticles = [];
    this.trailGeometry = new THREE.SphereGeometry(0.08, 4, 4);
    this.trailMaterial = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.6
    });
  }

  /**
   * 创建子弹
   * @param {THREE.Vector3} position - 子弹起始位置
   * @param {THREE.Vector3} direction - 子弹飞行方向
   */
  createBullet(position, direction) {
    const bullet = new THREE.Mesh(this.bulletGeometry, this.bulletMaterial);
    bullet.position.copy(position);
    bullet.castShadow = true;

    // 存储子弹速度和方向
    bullet.userData = {
      velocity: direction.clone().normalize().multiplyScalar(this.bulletSpeed),
      createdAt: Date.now(),
      active: true,
      direction: direction.clone().normalize(),
      startPosition: position.clone(), // 记录起始位置
      distanceTraveled: 0 // 已移动距离
    };

    this.scene.add(bullet);
    this.bullets.push(bullet);

    return bullet;
  }

  /**
   * 创建子弹轨迹粒子
   */
  createTrailParticle(position) {
    const particle = new THREE.Mesh(this.trailGeometry, this.trailMaterial);
    particle.position.copy(position);
    particle.userData = {
      createdAt: Date.now(),
      lifetime: 300
    };
    this.scene.add(particle);
    this.trailParticles.push(particle);
  }

  /**
   * 更新所有子弹
   * @param {number} deltaTime - 时间增量（秒）
   */
  update(deltaTime) {
    const currentTime = Date.now();

    // 更新子弹
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];

      if (!bullet.userData.active) {
        this.removeBullet(i);
        continue;
      }

      // 检查子弹是否过期
      const age = currentTime - bullet.userData.createdAt;
      if (age > this.bulletLifetime) {
        this.removeBullet(i);
        continue;
      }

      // 预测新位置
      const movement = bullet.userData.velocity.clone().multiplyScalar(deltaTime);
      const newPosition = bullet.position.clone().add(movement);

      // 更新已移动距离
      bullet.userData.distanceTraveled += movement.length();

      // 子弹必须移动超过3单位距离才开始碰撞检测（避免枪口碰撞）
      if (bullet.userData.distanceTraveled > 3) {
        // 创建轨迹粒子
        if (Math.random() > 0.5) {
          this.createTrailParticle(bullet.position.clone());
        }

        // 创建子弹边界盒
        const bulletBox = new THREE.Box3();
        const bulletHalfSize = 0.1;
        bulletBox.setFromCenterAndSize(newPosition, new THREE.Vector3(bulletHalfSize, bulletHalfSize, bulletHalfSize));

        // 检查与障碍物的碰撞
        let collided = false;
        if (window.gameScene && window.gameScene.obstacles) {
          for (const obstacle of window.gameScene.obstacles) {
            const obstacleBox = new THREE.Box3().setFromObject(obstacle);
            if (bulletBox.intersectsBox(obstacleBox)) {
              collided = true;
              break;
            }
          }
        }

        if (collided) {
          // 子弹击中障碍物，移除
          this.removeBullet(i);
          continue;
        }
      }

      // 更新子弹位置
      bullet.position.copy(newPosition);

      // 检查是否超出边界
      if (
        Math.abs(bullet.position.x) > 100 ||
        Math.abs(bullet.position.z) > 100 ||
        bullet.position.y < 0 ||
        bullet.position.y > 50
      ) {
        this.removeBullet(i);
      }
    }

    // 更新轨迹粒子
    for (let i = this.trailParticles.length - 1; i >= 0; i--) {
      const particle = this.trailParticles[i];
      const age = currentTime - particle.userData.createdAt;

      if (age > particle.userData.lifetime) {
        this.scene.remove(particle);
        this.trailParticles.splice(i, 1);
        continue;
      }

      // 渐隐效果
      const opacity = 1 - (age / particle.userData.lifetime);
      particle.material.opacity = opacity * 0.6;
      particle.scale.multiplyScalar(0.95);
    }
  }

  /**
   * 移除子弹
   * @param {number} index - 子弹数组索引
   */
  removeBullet(index) {
    if (index >= 0 && index < this.bullets.length) {
      const bullet = this.bullets[index];
      this.scene.remove(bullet);
      this.bullets.splice(index, 1);
    }
  }

  /**
   * 移除所有子弹
   */
  clearAll() {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      this.removeBullet(i);
    }
    for (let i = this.trailParticles.length - 1; i >= 0; i--) {
      this.scene.remove(this.trailParticles[i]);
    }
    this.trailParticles = [];
  }

  /**
   * 检查子弹与目标的碰撞
   * @param {THREE.Mesh} target - 目标网格
   * @returns {number|null} - 碰撞的子弹索引，如果没有碰撞则返回 null
   */
  checkCollision(target) {
    const bulletBox = new THREE.Box3();
    const targetBox = new THREE.Box3();

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      bulletBox.setFromObject(bullet);
      targetBox.setFromObject(target);

      if (bulletBox.intersectsBox(targetBox)) {
        return i;
      }
    }

    return null;
  }

  /**
   * 获取子弹数组
   */
  getBullets() {
    return this.bullets;
  }
}

// 导出全局变量
window.bulletSystem = null;
