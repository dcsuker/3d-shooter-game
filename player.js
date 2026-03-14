/**
 * Player Module - 玩家控制系统
 * 负责玩家移动、视角控制和射击
 */

class Player {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // 玩家属性
    this.health = 100;
    this.maxHealth = 100;
    this.moveSpeed = 10;
    this.sprintMultiplier = 1.5;

    // 玩家网格（蓝色立方体，用于第三人称可见性）
    this.playerGeometry = new THREE.BoxGeometry(1, 2, 1);
    this.playerMaterial = new THREE.MeshStandardMaterial({
      color: 0x0066ff,
      roughness: 0.5,
      metalness: 0.7
    });
    this.playerMesh = new THREE.Mesh(this.playerGeometry, this.playerMaterial);
    this.playerMesh.position.set(0, 1, 0);
    this.playerMesh.castShadow = true;
    this.scene.add(this.playerMesh);

    // 移动状态
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
    this.isSprinting = false;
    this.isCrouching = false; // 蹲下状态

    // 蹲下属性
    this.normalHeight = 2; // 正常玩家高度
    this.crouchHeight = 1; // 蹲下时玩家高度
    this.crouchMultiplier = 0.5; // 蹲下时速度倍率
    this.cameraHeightOffset = 0; // 蹲下时相机高度偏移

    // 跳跃状态
    this.isJumping = false;
    this.canJump = true;
    this.jumpForce = 12;
    this.gravity = 25;
    this.verticalVelocity = 0;

    // 视角控制
    this.yaw = 0;
    this.pitch = 0;
    this.pointerLocked = false;

    // 第一人称相机设置（默认）
    this.thirdPersonCamera = false;

    // 射击状态
    this.canShoot = true;
    this.shootCooldown = 100; // 射击间隔（毫秒）- 由武器控制
    this.lastShootTime = 0;
    this.lastFired = 0; // 最后射击时间（毫秒）

    // 射击模式：false = 单发, true = 连发
    this.isSemiAuto = true;

    // 瞄准镜状态
    this.isAiming = false;
    this.aimFOV = 40; // 瞄准时的视野（FOV）
    this.normalFOV = 75; // 正常视野（FOV）

    // 受伤闪烁
    this.isHit = false;
    this.hitTimer = 0;
    this.originalMaterial = this.playerMaterial.clone();
    this.hitMaterial = new THREE.MeshBasicMaterial({
      color: 0xff0000
    });

    // 边界
    this.worldBounds = 95;

    // 移动声音相关
    this.moveSoundPlaying = false;
    this.leftFoot = true; // 交替脚步声
    this.lastFootstepTime = 0;

    // 体力系统
    this.stamina = 100;
    this.maxStamina = 200; // 增加最大体力
    this.staminaDrainRate = 12; // 急跑时体力消耗速率（每秒）- 更慢
    this.staminaRecoverRate = 15; // 休息时体力恢复速率（每秒）
    this.minStaminaForSprint = 10; // 最小急跑体力阈值

    // 肾上腺素系统：可快速恢复体力
    this.adrenaline = 0;
    this.maxAdrenaline = 100;
    this.adrenalineRecoverRate = 5; // 肾上腺素恢复速率（每秒）
    this.adrenalineUseRate = 30; // 肾上腺素使用速率（每秒）

    // 初始化输入监听
    this.setupInputs();

    // 初始化瞄准镜
    this.setupScope();

    // 门触发相关（移除）
    this.canEnterDoor = true;
    this.inDoorCooldown = false; // 移除
    this.currentFloor = 1; // 移除
    this.lastDoorPosition = null; // 移除
  }

  /**
   * 设置输入监听
   */
  setupInputs() {
    // 键盘按下
    document.addEventListener('keydown', (event) => {
      console.log('Key down:', event.code);
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.moveForward = true;
          console.log('moveForward set to true');
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.moveBackward = true;
          console.log('moveBackward set to true');
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.moveLeft = true;
          console.log('moveLeft set to true');
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.moveRight = true;
          console.log('moveRight set to true');
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          // 只有在有足够体力时才允许急跑
          if (this.stamina > this.minStaminaForSprint) {
            this.isSprinting = true;
          }
          break;
        case 'Space':
          if (!this.isCrouching) {
            this.jump();
          }
          break;
        case 'KeyC':
          this.toggleCrouch();
          break;
        case 'Tab':
          // 打开武器轮盘
          event.preventDefault();
          if (window.playerInventory) {
            window.playerInventory.openWheel();
          }
          break;
        case 'KeyQ':
          // 开始使用医疗包
          if (window.inventorySystem) {
            window.inventorySystem.startUseMedkit();
          }
          break;
        case 'KeyE':
          // 开始使用肾上腺素
          if (window.inventorySystem) {
            window.inventorySystem.startUseAdrenaline();
          }
          break;
      }
    }, false);

    document.addEventListener('keyup', (event) => {
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.moveForward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.moveBackward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.moveLeft = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.moveRight = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.isSprinting = false;
          break;
        case 'KeyR':
          if (window.weapon) {
            window.weapon.reload();
          }
          break;
        case 'Tab':
          // 关闭武器轮盘
          event.preventDefault();
          if (window.playerInventory) {
            window.playerInventory.closeWheel();
          }
          break;
        case 'Digit1':
        case 'Numpad1':
          this.isSemiAuto = true;
          console.log('射击模式: 单发');
          break;
        case 'Digit2':
        case 'Numpad2':
          this.isSemiAuto = false;
          console.log('射击模式: 连发');
          break;
        case 'KeyG':
          // 投掷手榴弹
          this.throwGrenade('frag');
          break;
        case 'KeyH':
          // 投掷闪光弹（改为H键）
          this.throwGrenade('flash');
          break;
        case 'KeyV':
          // 投掷烟雾弹
          this.throwGrenade('smoke');
          break;
        case 'Digit1':
          // 切换到武器槽1
          if (window.playerInventory) {
            window.playerInventory.switchToWeapon(0);
          }
          break;
        case 'Digit2':
          // 切换到武器槽2
          if (window.playerInventory) {
            window.playerInventory.switchToWeapon(1);
          }
          break;
        case 'KeyQ':
        case 'KeyE':
          // 松开Q或E时取消使用物品
          if (window.inventorySystem) {
            window.inventorySystem.cancelUse();
          }
          break;
      }
    }, false);

    // 鼠标移动（视角控制）
    document.addEventListener('mousemove', (event) => {
      // 如果武器轮盘打开，处理轮盘选择
      if (window.playerInventory && window.playerInventory.wheelOpen) {
        window.playerInventory.handleWheelMouseMove(event.clientX, event.clientY);
        return;
      }

      if (!this.pointerLocked) {
        return;
      }

      const sensitivity = 0.002;
      this.yaw -= event.movementX * sensitivity;
      this.pitch -= event.movementY * sensitivity;

      // 限制垂直视角（防止翻转）
      this.pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, this.pitch));

      // 更新相机方向
      this.updateCameraDirection();
    }, false);

    // 鼠标点击（射击）
    document.addEventListener('mousedown', (event) => {
      console.log('Mouse down, pointerLocked:', this.pointerLocked, 'button:', event.button);
      if (!this.pointerLocked || event.button !== 0) {
        // 右键切换瞄准镜
        if (event.button === 2) {
          this.toggleAim();
        }
        return;
      }
      console.log('Trying to shoot');
      this.tryShoot();
    }, false);

    // 指针锁定状态变化
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === document.body;
      console.log('Pointer lock changed, locked:', this.pointerLocked);
    }, false);

    // 处理锁定错误
    document.addEventListener('pointerlockerror', () => {
      console.error('Pointer lock error');
      this.pointerLocked = false;
    }, false);
  }

  /**
   * 更新相机方向
   */
  updateCameraDirection() {
    // 使用欧拉角更新相机方向
    const quaternion = new THREE.Quaternion();
    quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    this.camera.quaternion.copy(quaternion);
  }

  /**
   * 尝试射击（委托给武器系统）
   * @returns {THREE.Vector3|null} - 射击方向，如果无法射击则返回 null
   */
  tryShoot() {
    // 如果武器系统存在，使用武器射击（带有冷却和弹药检查）
    if (window.weapon) {
      return window.weapon.shoot();
    }

    // 简单射击（无冷却和弹药限制）
    const currentTime = Date.now();
    if (currentTime - this.lastShootTime < this.shootCooldown) {
      return null;
    }

    this.lastShootTime = currentTime;

    // 获取射击方向（相机前方）
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);

    return direction;
  }

  /**
   * 获取射击位置
   * @returns {THREE.Vector3} - 射击起始位置
   */
  getShootPosition() {
    // 从相机位置向前偏移，确保子弹不会与玩家碰撞
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);
    // 向前偏移1.5单位，避免与玩家模型碰撞
    return this.camera.position.clone().add(direction.multiplyScalar(1.5));
  }

  /**
   * 更新玩家状态
   * @param {number} deltaTime - 时间增量（秒）
   */
  update(deltaTime) {
    // 处理受伤闪烁
    if (this.isHit) {
      this.hitTimer -= deltaTime * 1000;
      if (this.hitTimer <= 0) {
        this.isHit = false;
        this.playerMesh.material = this.originalMaterial;
      }
    }

    // 更新体力系统
    this.updateStamina(deltaTime);

    // 计算移动速度
    let currentSpeed = this.moveSpeed;
    if (this.isCrouching) {
      currentSpeed *= this.crouchMultiplier;
    } else if (this.isSprinting) {
      currentSpeed *= this.sprintMultiplier;
    }

    // 计算移动方向
    const moveDirection = new THREE.Vector3();

    // 获取相机前方和右方方向（忽略 Y 轴）
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0));

    if (this.moveForward) {
      moveDirection.add(forward);
    }
    if (this.moveBackward) {
      moveDirection.sub(forward);
    }
    if (this.moveLeft) {
      moveDirection.sub(right);
    }
    if (this.moveRight) {
      moveDirection.add(right);
    }

    // 归一化移动方向
    if (moveDirection.length() > 0) {
      // 移动时取消物品使用
      if (window.inventorySystem && window.inventorySystem.isUsing) {
        window.inventorySystem.cancelUse();
      }

      moveDirection.normalize();

      // 应用移动
      const movement = moveDirection.multiplyScalar(currentSpeed * deltaTime);

      // 预测新位置
      const newPosition = this.playerMesh.position.clone().add(movement);

      // 玩家边界盒（约1x2x1）
      const playerBox = new THREE.Box3();
      const halfSize = 0.6; // 玩家碰撞半径
      playerBox.setFromCenterAndSize(newPosition, new THREE.Vector3(halfSize, 2, halfSize));

      // 检查与障碍物的碰撞
      let collided = false;
      let landedOnObstacle = false;
      let obstacleHeight = 0;
      let isWall = false; // 是否是墙壁（不允许穿过）

      if (window.gameScene && window.gameScene.obstacles) {
        for (const obstacle of window.gameScene.obstacles) {
          const obstacleBox = new THREE.Box3().setFromObject(obstacle);

          // 检查是否在障碍物上方（可以站立）
          // 使用预测位置检查水平范围
          const isAboveObstacle = (
            newPosition.x >= obstacleBox.min.x - halfSize &&
            newPosition.x <= obstacleBox.max.x + halfSize &&
            newPosition.z >= obstacleBox.min.z - halfSize &&
            newPosition.z <= obstacleBox.max.z + halfSize &&
            this.playerMesh.position.y <= obstacleBox.max.y + 0.5 && // 当前位置在障碍物顶部附近
            this.playerMesh.position.y >= obstacleBox.max.y - 1.0 // 不能太高
          );

          if (isAboveObstacle) {
            landedOnObstacle = true;
            obstacleHeight = obstacleBox.max.y;
          }

          // 检查是否侧面碰撞（不能穿墙）
          // 检查预测位置是否与障碍物在水平面上重叠，且玩家在障碍物上方
          const size = new THREE.Vector3();
          obstacleBox.getSize(size);
          const centerX = obstacleBox.getCenter(new THREE.Vector3()).x;
          const centerZ = obstacleBox.getCenter(new THREE.Vector3()).z;
          const isSideCollision = (
            Math.abs(newPosition.x - centerX) < (size.x / 2 + halfSize) &&
            Math.abs(newPosition.z - centerZ) < (size.z / 2 + halfSize) &&
            newPosition.y > obstacleBox.max.y
          );

          if (isSideCollision) {
            // 判断是否为墙壁（有 wall userData 标记的）
            isWall = obstacle.userData && obstacle.userData.isWall;
            if (isWall) {
              collided = true;
              break;
            }
          }

          // 完全包含碰撞（防止穿墙）
          if (playerBox.intersectsBox(obstacleBox) && !isAboveObstacle) {
            // 判断是否为墙壁
            isWall = obstacle.userData && obstacle.userData.isWall;
            if (isWall) {
              collided = true;
              break;
            }
            // 掩体：允许穿过，只检查是否站在上面
          }
        }
      }

      // 只有在没有碰撞时才应用移动
      if (!collided) {
        this.playerMesh.position.copy(newPosition);

        // 如果站在障碍物上，自动调整高度到障碍物顶部
        if (landedOnObstacle) {
          this.playerMesh.position.y = obstacleHeight + 1;
        }
      }

      // 限制在世界边界内
      this.playerMesh.position.x = Math.max(
        -this.worldBounds,
        Math.min(this.worldBounds, this.playerMesh.position.x)
      );
      this.playerMesh.position.z = Math.max(
        -this.worldBounds,
        Math.min(this.worldBounds, this.playerMesh.position.z)
      );
    }

    // 更新相机位置（跟随玩家）- 始终执行
    this.camera.position.x = this.playerMesh.position.x;
    this.camera.position.z = this.playerMesh.position.z;
    this.camera.position.y = this.playerMesh.position.y + 0.8 + this.cameraHeightOffset;

    // 处理跳跃
    this.updateJump(deltaTime);

    // 限制在世界边界内
    this.playerMesh.position.x = Math.max(
      -this.worldBounds,
      Math.min(this.worldBounds, this.playerMesh.position.x)
    );
    this.playerMesh.position.z = Math.max(
      -this.worldBounds,
      Math.min(this.worldBounds, this.playerMesh.position.z)
    );

    // 更新玩家网格面向方向
    if (moveDirection.length() > 0) {
      const targetRotation = Math.atan2(moveDirection.x, moveDirection.z);
      this.playerMesh.rotation.y = targetRotation;

      // 播放脚步声（左右脚交替）
      const now = Date.now();
      // 跑步时脚步声更频繁（200ms），走路时300ms
      const stepInterval = this.isSprinting ? 200 : 300;
      if (now - this.lastFootstepTime > stepInterval) {
        if (window.weapon && window.weapon.playFootstep) {
          window.weapon.playFootstep(this.leftFoot);
        }
        this.leftFoot = !this.leftFoot; // 切换脚
        this.lastFootstepTime = now;
      }
    } else {
      // 停止移动时重置脚步声计时
      this.lastFootstepTime = 0;
    }
  }

  /**
   * 更新体力系统
   * @param {number} deltaTime - 时间增量（秒）
   */
  updateStamina(deltaTime) {
    // 检查是否正在移动
    const isMoving = this.moveForward || this.moveBackward || this.moveLeft || this.moveRight;
    // 只有按住 Shift 且在移动时才算急跑
    const isSprinting = isMoving && this.isSprinting && this.stamina > this.minStaminaForSprint;

    // 如果正在急跑，消耗体力
    if (isSprinting) {
      this.stamina -= this.staminaDrainRate * deltaTime;

      // 急跑时肾上腺素恢复
      this.adrenaline += this.adrenalineRecoverRate * deltaTime;
      if (this.adrenaline > this.maxAdrenaline) {
        this.adrenaline = this.maxAdrenaline;
      }

      if (this.stamina < 0) {
        this.stamina = 0;
        // 体力耗尽，自动取消急跑
        this.isSprinting = false;
      }
    } else {
      // 静止不动时中速恢复
      if (!isMoving) {
        // 恢复体力（中速）
        if (this.stamina < this.maxStamina) {
          this.stamina += this.staminaRecoverRate * 1.5 * deltaTime;
          if (this.stamina > this.maxStamina) {
            this.stamina = this.maxStamina;
          }
        }

        // 恢复肾上腺素
        if (this.adrenaline < this.maxAdrenaline) {
          this.adrenaline += this.adrenalineRecoverRate * deltaTime;
          if (this.adrenaline > this.maxAdrenaline) {
            this.adrenaline = this.maxAdrenaline;
          }
        }
      }
      // 行走时缓慢恢复
      else if (this.stamina < this.maxStamina) {
        this.stamina += this.staminaRecoverRate * 0.3 * deltaTime;
        if (this.stamina > this.maxStamina) {
          this.stamina = this.maxStamina;
        }
      }
    }

    // 更新 UI
    if (window.game && window.game.updateUI) {
      window.game.updateUI();
    }
  }

  /**
   * 跳跃
   */
  jump() {
    if (this.canJump && !this.isCrouching) {
      this.verticalVelocity = this.jumpForce;
      this.canJump = false;
      this.isJumping = true;
      console.log('Jump!');
    }
  }

  /**
   * 切换蹲下状态
   */
  toggleCrouch() {
    this.isCrouching = !this.isCrouching;

    if (this.isCrouching) {
      // 蹲下时缩小玩家网格
      this.playerMesh.scale.y = 0.5;
      this.cameraHeightOffset = -0.5; // 相机高度下降
      // 取消急跑
      this.isSprinting = false;
      console.log('Crouching ON');
    } else {
      // 站起时恢复正常大小
      this.playerMesh.scale.y = 1;
      this.cameraHeightOffset = 0; // 恢复相机高度
      console.log('Crouching OFF');
    }

    // 更新 UI 显示蹲下状态
    if (window.game && window.game.updateUI) {
      window.game.updateUI();
    }
  }

  /**
   * 更新跳跃物理
   * @param {number} deltaTime - 时间增量（秒）
   */
  updateJump(deltaTime) {
    // 应用重力
    this.playerMesh.position.y += this.verticalVelocity * deltaTime;

    // 应用重力加速度
    this.verticalVelocity -= this.gravity * deltaTime;

    // 地面碰撞检测（包括掩体）
    let landed = false;
    let landingObstacleHeight = 0;
    let foundObstacle = false;

    // 检查是否站在障碍物上
    if (window.gameScene && window.gameScene.obstacles) {
      for (const obstacle of window.gameScene.obstacles) {
        const obstacleBox = new THREE.Box3().setFromObject(obstacle);

        // 检查玩家是否在障碍物的水平范围内
        const playerFootY = this.playerMesh.position.y - 1;

        // 只有当玩家脚下附近有一个障碍物顶面时才着陆
        const isHorizontallyOver = (
          this.playerMesh.position.x >= obstacleBox.min.x - 0.05 &&
          this.playerMesh.position.x <= obstacleBox.max.x + 0.05 &&
          this.playerMesh.position.z >= obstacleBox.min.z - 0.05 &&
          this.playerMesh.position.z <= obstacleBox.max.z + 0.05
        );

        if (isHorizontallyOver) {
          foundObstacle = true;
          // 检查脚是否接近障碍物顶部
          const distToTop = Math.abs(playerFootY - obstacleBox.max.y);

          if (distToTop < 0.5) {
            // 只有当障碍物更高时才更新（选择最高的障碍物）
            if (obstacleBox.max.y > landingObstacleHeight) {
              landingObstacleHeight = obstacleBox.max.y;
              landed = true;
              this.canJump = true;
              this.isJumping = false;
            }
          }
        }
      }
    }

    // 应用着陆
    if (landed) {
      this.playerMesh.position.y = landingObstacleHeight + 1;
      this.verticalVelocity = 0;
    } else if (!foundObstacle) {
      // 只有当下面没有障碍物时才应用默认地面碰撞
      if (this.playerMesh.position.y <= 1) {
        this.playerMesh.position.y = 1;
        this.verticalVelocity = 0;
        this.canJump = true;
        this.isJumping = false;
      }
    }
  }

  /**
   * 对玩家造成伤害
   * @param {number} damage - 伤害值
   */
  takeDamage(damage) {
    this.health -= damage;
    this.isHit = true;
    this.hitTimer = 300; // 闪烁 300ms
    this.playerMesh.material = this.hitMaterial;

    if (this.health <= 0) {
      this.health = 0;
      return true; // 玩家死亡
    }
    return false;
  }

  /**
   * 治疗玩家
   * @param {number} amount - 治疗量
   */
  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  /**
   * 获取玩家位置
   * @returns {THREE.Vector3} - 玩家位置
   */
  getPosition() {
    return this.playerMesh.position.clone();
  }

  /**
   * 请求指针锁定
   */
  requestPointerLock() {
    if (document.pointerLockElement === document.body) {
      this.pointerLocked = true;
      return;
    }

    document.body.requestPointerLock()
      .then(() => {
        this.pointerLocked = true;
        console.log('Pointer lock acquired');
      })
      .catch(err => {
        console.error('Pointer lock failed:', err);
        this.pointerLocked = false;
      });
  }

  /**
   * 退出指针锁定
   */
  exitPointerLock() {
    document.exitPointerLock();
  }

  /**
   * 重置玩家状态
   */
  reset() {
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.adrenaline = 0;
    this.playerMesh.position.set(0, 1, 0);
    this.playerMesh.scale.y = 1; // 重置玩家高度
    this.cameraHeightOffset = 0; // 重置相机高度偏移
    this.camera.position.set(0, 1.8, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.isHit = false;
    this.isSemiAuto = true; // 恢复单发模式
    this.isJumping = false;
    this.canJump = true;
    this.verticalVelocity = 0;
    this.isCrouching = false; // 重置蹲下状态
    this.canEnterDoor = true; // 移除
    this.inDoorCooldown = false; // 移除
    this.currentFloor = 1; // 移除
    this.lastDoorPosition = null; // 移除
    this.playerMesh.material = this.originalMaterial;
    this.updateCameraDirection();
  }

  /**
   * 清理玩家
   */
  dispose() {
    this.scene.remove(this.playerMesh);
    this.playerGeometry.dispose();
    this.playerMaterial.dispose();
    this.hitMaterial.dispose();
  }

  /**
   * 初始化瞄准镜 UI
   */
  setupScope() {
    this.scopeOverlay = document.getElementById('scope-overlay');
    this.crosshair = document.getElementById('crosshair');
    this.scopeFlash = this.scopeOverlay ? this.scopeOverlay.querySelector('.scope-flash') : null;
  }

  /**
   * 切换瞄准状态
   */
  toggleAim() {
    this.isAiming = !this.isAiming;

    if (this.scopeOverlay) {
      const aimHint = document.getElementById('aim-hint');
      if (this.isAiming) {
        document.body.classList.add('aiming');
        if (aimHint) aimHint.style.opacity = '0';
        // 放大视野
        this.oldFOV = this.camera.fov;
        this.camera.fov = this.aimFOV;
        this.camera.updateProjectionMatrix();
      } else {
        document.body.classList.remove('aiming');
        if (aimHint) aimHint.style.opacity = '1';
        // 恢复视野
        if (this.oldFOV) {
          this.camera.fov = this.oldFOV;
          this.camera.updateProjectionMatrix();
        }
      }
    }
  }

  /**
   * 射击时显示瞄准镜闪光
   */
  showScopeFlash() {
    if (this.scopeFlash) {
      // 重置动画：移除并重新添加 flash 元素
      const parent = this.scopeFlash.parentNode;
      if (parent) {
        const newFlash = this.scopeFlash.cloneNode(true);
        parent.replaceChild(newFlash, this.scopeFlash);
        this.scopeFlash = newFlash;
      }
    }
  }

  /**
   * 拾取肾上腺素包
   */
  pickupAdrenaline() {
    // 直接恢复 50 点体力
    this.stamina += 50;
    if (this.stamina > this.maxStamina) {
      this.stamina = this.maxStamina;
    }
    return true;
  }

  /**
   * 投掷手榴弹/闪光弹/烟雾弹
   * @param {string} type - 'frag', 'flash', 或 'smoke'
   */
  throwGrenade(type) {
    if (!window.grenadeSystem) return;

    const position = this.camera.position.clone();
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);

    let success = false;
    switch (type) {
      case 'frag':
        success = window.grenadeSystem.throwFrag(position, direction);
        break;
      case 'flash':
        success = window.grenadeSystem.throwFlash(position, direction);
        break;
      case 'smoke':
        success = window.grenadeSystem.throwSmoke(position, direction);
        break;
    }

    if (success && window.grenadeUI) {
      window.grenadeUI.updateUI(window.grenadeSystem);
    }
  }
}

// 导出全局变量
window.player = null;
