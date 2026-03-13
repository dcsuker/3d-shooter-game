/**
 * Enemy Module - 敌人 AI 系统
 * 负责创建、管理和更新敌人，包括血量显示和射击
 */

class EnemySystem {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.enemies = [];
    this.enemySpeed = 3;
    this.enemyHealth = 30;
    this.enemyDamage = 10;
    this.spawnInterval = 5000; // 生成间隔（毫秒）
    this.lastSpawnTime = 0;
    this.maxEnemies = 10;

    // 敌人射速和子弹设置
    this.enemyShootCooldown = 2000; // 敌人射击间隔（毫秒）
    this.enemyBulletSpeed = 40; // 敌人子弹速度

    // 敌人几何体和材质（复用）
    this.enemyGeometry = new THREE.BoxGeometry(1, 2, 1);
    this.enemyMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0000,
      roughness: 0.5,
      metalness: 0.5
    });

    // 受伤闪烁材质
    this.enemyHitMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff
    });

    // 敌人子弹几何体和材质
    this.enemyBulletGeometry = new THREE.SphereGeometry(0.2, 8, 8);
    this.enemyBulletMaterial = new THREE.MeshBasicMaterial({
      color: 0xff0000
    });

    // 血条容器
    this.healthBarGroup = new THREE.Group();
    this.scene.add(this.healthBarGroup);
  }

  /**
   * 创建血条精灵
   */
  createHealthBarSprite() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 8;
    const context = canvas.getContext('2d');

    // 背景
    context.fillStyle = '#333333';
    context.fillRect(0, 0, 64, 8);

    // 血量（满的）
    context.fillStyle = '#00ff00';
    context.fillRect(0, 0, 64, 8);

    // 边框
    context.strokeStyle = '#000000';
    context.lineWidth = 2;
    context.strokeRect(0, 0, 64, 8);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });

    const sprite = new THREE.Sprite(material);
    sprite.scale.set(3, 0.5, 1);

    return { sprite, canvas, context, texture, material };
  }

  /**
   * 创建敌人枪支模型（简单的红色方块）
   */
  createEnemyWeapon() {
    const weaponGroup = new THREE.Group();

    // 枪身
    const gunGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.8);
    const gunMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.7,
      metalness: 0.3
    });
    const gun = new THREE.Mesh(gunGeometry, gunMaterial);
    gun.position.set(0.3, 0, 0.2);
    weaponGroup.add(gun);

    // 枪管
    const barrelGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8);
    const barrel = new THREE.Mesh(barrelGeometry, gunMaterial);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.3, 0.1, -0.3);
    weaponGroup.add(barrel);

    return weaponGroup;
  }

  /**
   * 敌人射击
   * @param {THREE.Mesh} enemy - 敌人网格
   * @param {THREE.Vector3} playerPosition - 玩家位置
   */
  enemyShoot(enemy, playerPosition) {
    const currentTime = Date.now();

    if (currentTime - enemy.userData.lastShootTime < enemy.userData.shootCooldown) {
      return;
    }

    enemy.userData.lastShootTime = currentTime;

    // 创建敌人子弹
    const bullet = new THREE.Mesh(this.enemyBulletGeometry, this.enemyBulletMaterial);

    // 子弹起始位置（从敌人枪口位置）
    const shootPosition = enemy.position.clone();
    shootPosition.y += 1; // 枪口高度

    // 稍微偏向玩家方向
    const direction = new THREE.Vector3()
      .subVectors(playerPosition, shootPosition)
      .normalize();

    bullet.position.copy(shootPosition);
    bullet.castShadow = true;

    // 存储子弹信息
    bullet.userData = {
      velocity: direction.multiplyScalar(this.enemyBulletSpeed),
      createdAt: currentTime,
      active: true,
      isEnemyBullet: true // 标记为敌人子弹
    };

    this.scene.add(bullet);
    this.enemies.push(bullet); // 暂时存入 enemies 数组，稍后处理
  }

  /**
   * 生成敌人
   */
  spawnEnemy() {
    if (this.enemies.length >= this.maxEnemies) {
      return null;
    }

    const enemy = new THREE.Mesh(this.enemyGeometry, this.enemyMaterial);

    // 随机位置（在场地边缘）
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 20;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;

    enemy.position.set(x, 1, z);
    enemy.castShadow = true;
    enemy.receiveShadow = true;

    // 创建血条
    const healthBar = this.createHealthBarSprite();
    healthBar.sprite.position.set(0, 2.5, 0); // 在敌人头顶

    // 创建敌人枪支
    const weapon = this.createEnemyWeapon();

    // 敌人属性
    enemy.userData = {
      health: this.enemyHealth,
      maxHealth: this.enemyHealth,
      speed: this.enemySpeed + Math.random() * 2,
      damage: this.enemyDamage,
      lastAttackTime: 0,
      attackCooldown: 1000,
      lastShootTime: 0,
      shootCooldown: this.enemyShootCooldown,
      weapon: weapon,
      isHit: false,
      hitTimer: 0,
      healthBar: healthBar
    };

    this.scene.add(enemy);
    this.healthBarGroup.add(healthBar.sprite);
    this.enemies.push(enemy);

    return enemy;
  }

  /**
   * 更新所有敌人
   * @param {number} deltaTime - 时间增量（秒）
   * @param {THREE.Vector3} playerPosition - 玩家位置
   */
  update(deltaTime, playerPosition) {
    const currentTime = Date.now();

    // 尝试生成新敌人
    if (currentTime - this.lastSpawnTime > this.spawnInterval) {
      this.spawnEnemy();
      this.lastSpawnTime = currentTime;

      // 逐渐增加难度
      if (this.spawnInterval > 1000) {
        this.spawnInterval -= 100;
      }
    }

    // 更新每个敌人
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];

      // 跳过敌人子弹（没有 userData 或 healthBar）
      if (!enemy.userData || !enemy.userData.healthBar) {
        continue;
      }

      // 更新血条位置（跟随敌人）
      const screenPos = enemy.position.clone();
      screenPos.y += 2.5;
      if (enemy.userData.healthBar && enemy.userData.healthBar.sprite) {
        enemy.userData.healthBar.sprite.position.copy(screenPos);
        enemy.userData.healthBar.sprite.lookAt(this.camera.position);
      }

      // 处理受伤闪烁效果
      if (enemy.userData.isHit) {
        enemy.userData.hitTimer -= deltaTime * 1000;
        if (enemy.userData.hitTimer <= 0) {
          enemy.userData.isHit = false;
          enemy.material = this.enemyMaterial;
        }
      }

      // 处理致盲效果
      if (enemy.userData.blinded) {
        const blindElapsed = currentTime - enemy.userData.blindTime;
        if (blindElapsed < enemy.userData.blindDuration) {
          // 致盲中，不移动不射击
          // 改变颜色为白色表示致盲
          enemy.material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0x333333
          });
          continue;
        } else {
          // 恢复
          enemy.userData.blinded = false;
          enemy.material = this.enemyMaterial;
        }
      }

      // 向玩家移动
      const direction = new THREE.Vector3()
        .subVectors(playerPosition, enemy.position)
        .normalize();

      // 忽略 Y 轴，保持在地面上
      direction.y = 0;
      direction.normalize();

      // 预测新位置
      const moveDistance = enemy.userData.speed * deltaTime;
      const newPosition = enemy.position.clone().add(direction.multiplyScalar(moveDistance));

      // 创建敌人边界盒（约1x2x1）
      const enemyBox = new THREE.Box3();
      const halfSize = 0.6; // 敌人碰撞半径
      enemyBox.setFromCenterAndSize(newPosition, new THREE.Vector3(halfSize, 2, halfSize));

      // 检查与障碍物的碰撞
      let collided = false;
      if (window.gameScene && window.gameScene.obstacles) {
        for (const obstacle of window.gameScene.obstacles) {
          const obstacleBox = new THREE.Box3().setFromObject(obstacle);
          if (enemyBox.intersectsBox(obstacleBox)) {
            collided = true;
            break;
          }
        }
      }

      // 只有在没有碰撞时才移动
      if (!collided) {
        enemy.position.copy(newPosition);
      }

      // 面向玩家
      enemy.lookAt(playerPosition.x, enemy.position.y, playerPosition.z);

      // 检查是否到达攻击范围
      const distanceToPlayer = enemy.position.distanceTo(playerPosition);
      if (distanceToPlayer < 2) {
        // 可以攻击玩家
        if (currentTime - enemy.userData.lastAttackTime > enemy.userData.attackCooldown) {
          enemy.userData.lastAttackTime = currentTime;
          // 返回攻击事件
          enemy.userData.readyToAttack = true;
        }
      }

      // 射击逻辑（在一定距离外射击）
      if (distanceToPlayer > 8 && distanceToPlayer < 30) {
        this.enemyShoot(enemy, playerPosition);
      }

      // 更新敌人枪支位置和朝向
      if (enemy.userData.weapon) {
        enemy.userData.weapon.position.copy(enemy.position);
        enemy.userData.weapon.position.y += 1; // 枪口高度
        enemy.userData.weapon.lookAt(playerPosition.x, enemy.position.y + 1, playerPosition.z);
      }
    }

    // 更新敌人子弹
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const obj = this.enemies[i];

      // 检查是否是敌人子弹（有 userData.velocity 和 isEnemyBullet 标记）
      if (obj.userData && obj.userData.velocity && obj.userData.isEnemyBullet) {
        // 预测新位置
        const newPosition = obj.position.clone().add(obj.userData.velocity.clone().multiplyScalar(deltaTime));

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

        // 如果碰撞则移除子弹
        if (collided) {
          this.scene.remove(obj);
          this.enemies.splice(i, 1);
          continue;
        }

        // 更新子弹位置
        obj.position.copy(newPosition);

        // 检查子弹是否过期
        const age = Date.now() - obj.userData.createdAt;
        if (age > 2000) { // 子弹存活 2 秒
          this.scene.remove(obj);
          this.enemies.splice(i, 1);
          continue;
        }

        // 检查子弹是否超出边界
        if (
          Math.abs(obj.position.x) > 100 ||
          Math.abs(obj.position.z) > 100 ||
          obj.position.y < 0 ||
          obj.position.y > 50
        ) {
          this.scene.remove(obj);
          this.enemies.splice(i, 1);
        }
      }
    }
  }

  /**
   * 更新血条显示
   * @param {THREE.Mesh} enemy - 敌人网格
   */
  updateHealthBar(enemy) {
    // 安全检查：确保 enemy 有 healthBar
    if (!enemy.userData || !enemy.userData.healthBar || !enemy.userData.healthBar.context) {
      return;
    }

    const healthBar = enemy.userData.healthBar;
    const healthPercent = enemy.userData.health / enemy.userData.maxHealth;

    // 清除画布
    healthBar.context.clearRect(0, 0, 64, 8);

    // 背景
    healthBar.context.fillStyle = '#333333';
    healthBar.context.fillRect(0, 0, 64, 8);

    // 血量（根据百分比变化颜色）
    if (healthPercent > 0.5) {
      healthBar.context.fillStyle = '#00ff00';
    } else if (healthPercent > 0.25) {
      healthBar.context.fillStyle = '#ffff00';
    } else {
      healthBar.context.fillStyle = '#ff0000';
    }
    healthBar.context.fillRect(0, 0, 64 * healthPercent, 8);

    // 边框
    healthBar.context.strokeStyle = '#000000';
    healthBar.context.lineWidth = 2;
    healthBar.context.strokeRect(0, 0, 64, 8);

    // 更新纹理
    healthBar.texture.needsUpdate = true;
  }

  /**
   * 对敌人造成伤害
   * @param {THREE.Mesh} enemy - 敌人网格
   * @param {number} damage - 伤害值
   * @returns {boolean} - 敌人是否死亡
   */
  damageEnemy(enemy, damage) {
    // 安全检查：确保 enemy 有正确的 userData
    if (!enemy.userData || !enemy.userData.health) {
      return false;
    }

    enemy.userData.health -= damage;
    enemy.userData.isHit = true;
    enemy.userData.hitTimer = 200; // 闪烁 200ms
    enemy.material = this.enemyHitMaterial;

    // 更新血条
    this.updateHealthBar(enemy);

    if (enemy.userData.health <= 0) {
      return true; // 敌人死亡
    }
    return false;
  }

  /**
   * 移除敌人
   * @param {number} index - 敌人数组索引
   */
  removeEnemy(index) {
    if (index >= 0 && index < this.enemies.length) {
      const enemy = this.enemies[index];

      // 移除血条
      if (enemy.userData.healthBar) {
        this.healthBarGroup.remove(enemy.userData.healthBar.sprite);
        enemy.userData.healthBar.texture.dispose();
        enemy.userData.healthBar.material.dispose();
      }

      this.scene.remove(enemy);
      this.enemies.splice(index, 1);
    }
  }

  /**
   * 移除所有敌人和子弹
   */
  clearAll() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (enemy.userData && enemy.userData.healthBar) {
        this.healthBarGroup.remove(enemy.userData.healthBar.sprite);
        enemy.userData.healthBar.texture.dispose();
        enemy.userData.healthBar.material.dispose();
      }
      this.scene.remove(enemy);
    }
    this.enemies = [];
    this.spawnInterval = 5000;
    this.lastSpawnTime = 0;
  }

  /**
   * 检查子弹与敌人的碰撞
   * @param {BulletSystem} bulletSystem - 子弹系统
   * @returns {Array} - 被击中的敌人和子弹索引数组
   */
  checkBulletCollisions(bulletSystem) {
    const hits = [];

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      const bulletIndex = bulletSystem.checkCollision(enemy);

      if (bulletIndex !== null) {
        hits.push({
          enemy: enemy,
          enemyIndex: i,
          bulletIndex: bulletIndex
        });
      }
    }

    return hits;
  }

  /**
   * 获取敌人数组
   */
  getEnemies() {
    return this.enemies;
  }

  /**
   * 获取剩余敌人数量
   */
  getEnemyCount() {
    return this.enemies.length;
  }
}

// 导出全局变量
window.enemySystem = null;
