/**
 * Game Module - 主游戏逻辑
 * 负责游戏循环、状态管理、UI 更新
 */

class Game {
  constructor() {
    // 游戏状态
    this.isRunning = false;
    this.isGameOver = false;
    this.score = 0;
    this.kills = 0;

    // 时间管理
    this.lastTime = 0;
    this.deltaTime = 0;

    // 分数配置
    this.pointsPerKill = 100;
    this.bonusPoints = 50; // 连击奖励

    // 连击系统
    this.combo = 0;
    this.lastKillTime = 0;
    this.comboTimeout = 5000; // 连击超时时间（毫秒）

    // 鼠标状态
    this.isMouseDown = false;
    this.mouseDownTime = 0; // 鼠标按下的时间戳

    // 难度设置（默认普通）
    this.difficulty = 'normal';

    // 难度配置
    this.difficultySettings = {
      easy: {
        spawnInterval: 6000, // 敌人生成间隔（毫秒）
        enemySpeed: 2, // 敌人移动速度
        enemyHealth: 20, // 敌人生命值
        enemyDamage: 5, // 敌人伤害
        enemyShootCooldown: 3000, // 敌人射击间隔
        enemyBulletSpeed: 30, // 敌人子弹速度
        maxEnemies: 8 // 最大敌人数量
      },
      normal: {
        spawnInterval: 5000,
        enemySpeed: 3,
        enemyHealth: 30,
        enemyDamage: 10,
        enemyShootCooldown: 2000,
        enemyBulletSpeed: 40,
        maxEnemies: 10
      },
      hard: {
        spawnInterval: 3500,
        enemySpeed: 4.5,
        enemyHealth: 50,
        enemyDamage: 15,
        enemyShootCooldown: 1500,
        enemyBulletSpeed: 50,
        maxEnemies: 12
      }
    };

    // 初始化模块
    this.init();
  }

  /**
   * 设置游戏难度
   * @param {string} difficulty - 'easy', 'normal', 或 'hard'
   */
  setDifficulty(difficulty) {
    this.difficulty = difficulty;
    const settings = this.difficultySettings[difficulty];

    // 更新敌人系统参数
    if (window.enemySystem) {
      window.enemySystem.spawnInterval = settings.spawnInterval;
      window.enemySystem.enemySpeed = settings.enemySpeed;
      window.enemySystem.enemyHealth = settings.enemyHealth;
      window.enemySystem.enemyDamage = settings.enemyDamage;
      window.enemySystem.enemyShootCooldown = settings.enemyShootCooldown;
      window.enemySystem.enemyBulletSpeed = settings.enemyBulletSpeed;
      window.enemySystem.maxEnemies = settings.maxEnemies;
    }

    // 更新敌人生成间隔显示
    const startScreen = document.getElementById('start-screen');
    if (startScreen) {
      const difficultyText = document.getElementById('difficulty-text');
      if (difficultyText) {
        difficultyText.textContent = `当前难度: ${this.getDifficultyName(difficulty)}`;
      }
    }
  }

  /**
   * 获取难度名称
   * @param {string} difficulty - 难度代码
   * @returns {string} 难度名称
   */
  getDifficultyName(difficulty) {
    const names = {
      easy: '简单',
      normal: '普通',
      hard: '困难'
    };
    return names[difficulty] || '普通';
  }

  /**
   * 初始化游戏
   */
  init() {
    // 创建场景
    window.gameScene = new Scene();
    this.scene = window.gameScene.scene;
    this.camera = window.gameScene.camera;

    // 创建子弹系统
    window.bulletSystem = new BulletSystem(this.scene);

    // 创建敌人系统
    window.enemySystem = new EnemySystem(this.scene, this.camera);

    // 创建医疗包系统
    window.medicalSystem = new MedicalSystem(this.scene);

    // 创建肾上腺素系统
    window.adrenalineSystem = new AdrenalineSystem(this.scene);

    // 创建物品栏系统
    window.inventorySystem = new InventorySystem();
    window.inventoryUI = new InventoryUI();

    // 创建投掷物系统
    window.grenadeSystem = new GrenadeSystem(this.scene);
    window.grenadeUI = new GrenadeUI();

    // 创建投掷物拾取系统
    window.grenadePickupSystem = new GrenadePickupSystem(this.scene);

    // 创建玩家
    window.player = new Player(this.scene, this.camera);

    // 创建玩家物品栏（武器和弹药）
    window.playerInventory = new PlayerInventory();

    // 创建武器拾取系统
    window.weaponPickupSystem = new WeaponPickupSystem(this.scene);

    // 创建武器系统
    window.weapon = new Weapon(this.scene, this.camera, window.player.playerMesh);
    window.weaponUI = new WeaponUI();

    // 设置 UI 事件
    this.setupUI();
    // 设置难度选择监听
    this.setupDifficultySelection();

    // 设置武器拾取按键监听
    this.setupPickupInput();

    // 绑定 this
    this.animate = this.animate.bind(this);

    // 开始游戏循环
    this.lastTime = performance.now();
    requestAnimationFrame(this.animate);
  }

  /**
   * 设置拾取输入
   */
  setupPickupInput() {
    document.addEventListener('keydown', (event) => {
      if (event.code === 'KeyF' && window.game.isRunning) {
        // F键拾取物品
        if (window.weaponPickupSystem && window.weaponPickupSystem.nearbyPickup) {
          window.weaponPickupSystem.pickupItem();
        }
      }
    });
  }

  /**
   * 设置 UI 事件
   */
  setupUI() {
    const startButton = document.getElementById('start-button');
    const restartButton = document.getElementById('restart-button');

    // 在 mousedown 中锁定指针（浏览器要求用户手势直接触发）
    startButton.addEventListener('mousedown', (e) => {
      if (e.button === 0 && window.player && !window.player.pointerLocked) {
        window.player.requestPointerLock();
      }
    });

    // 在 click 中启动游戏
    startButton.addEventListener('click', (e) => {
      e.preventDefault();
      this.startGame();
    });

    restartButton.addEventListener('click', (e) => {
      e.preventDefault();
      this.restartGame();
    });

    // 鼠标按下/释放事件（用于自动射击）
    document.addEventListener('mousedown', (e) => {
      if (e.button === 0) { // 左键
        this.isMouseDown = true;
        this.mouseDownTime = Date.now();
      }
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) { // 左键
        this.isMouseDown = false;
      }
    });

    // 移除之前的 mousedown 事件处理（改用 click）
    // startButton.removeEventListener('mousedown', ...);
  }

  /**
   * 设置难度选择监听
   */
  setupDifficultySelection() {
    const difficultyButtons = document.querySelectorAll('.difficulty-btn');
    const startButton = document.getElementById('start-button');

    difficultyButtons.forEach(button => {
      button.addEventListener('click', () => {
        const difficulty = button.getAttribute('data-difficulty');
        this.setDifficulty(difficulty);

        // 更新按钮样式
        difficultyButtons.forEach(btn => btn.classList.remove('selected'));
        button.classList.add('selected');

        // 显示开始游戏按钮
        startButton.classList.remove('hidden');
      });
    });
  }

  /**
   * 开始游戏
   */
  startGame() {
    const startScreen = document.getElementById('start-screen');
    startScreen.style.display = 'none';

    this.isRunning = true;
    this.isGameOver = false;
    this.score = 0;
    this.kills = 0;
    this.combo = 0;

    // 给玩家一个初始武器（AK47）
    if (window.playerInventory && !window.playerInventory.currentWeapon) {
      const ak47Def = WEAPONS.ak47;
      window.playerInventory.pickupWeapon('ak47', ak47Def, ak47Def.magazineSize);
      // 给一些初始弹药
      window.playerInventory.addAmmo('bullet_762', 60);
    }

    // 确保指针处于锁定状态
    if (window.player && !window.player.pointerLocked) {
      window.player.requestPointerLock();
    }
    this.updateUI();
  }

  /**
   * 重新开始游戏
   */
  restartGame() {
    const gameOverScreen = document.getElementById('game-over-screen');
    gameOverScreen.classList.add('hidden');

    // 重置所有系统
    window.player.reset();
    window.bulletSystem.clearAll();
    window.enemySystem.clearAll();
    window.medicalSystem.clearAll();
    window.adrenalineSystem.clearAll();

    // 重置玩家物品栏
    if (window.playerInventory) {
      window.playerInventory.reset();
      // 给玩家一个初始武器（AK47）
      const ak47Def = WEAPONS.ak47;
      window.playerInventory.pickupWeapon('ak47', ak47Def, ak47Def.magazineSize);
      // 给一些初始弹药
      window.playerInventory.addAmmo('bullet_762', 60);
    }

    // 重置武器拾取系统
    if (window.weaponPickupSystem) {
      window.weaponPickupSystem.clearAll();
    }

    // 重置投掷物
    if (window.grenadeSystem) {
      window.grenadeSystem.clearAll();
    }
    if (window.grenadeUI) {
      window.grenadeUI.updateUI(window.grenadeSystem);
    }
    if (window.grenadePickupSystem) {
      window.grenadePickupSystem.clearAll();
    }

    // 重置物品栏
    if (window.inventorySystem) {
      window.inventorySystem.clearAll();
    }
    if (window.inventoryUI) {
      window.inventoryUI.updateUI(window.inventorySystem);
    }

    // 重置武器
    if (window.weapon) {
      window.weapon.currentAmmo = window.weapon.magazineSize;
      window.weapon.isReloading = false;
    }

    this.isRunning = true;
    this.isGameOver = false;
    this.score = 0;
    this.kills = 0;
    this.combo = 0;

    // 确保指针处于锁定状态
    if (window.player && !window.player.pointerLocked) {
      window.player.requestPointerLock();
    }
    this.updateUI();
  }

  /**
   * 游戏结束
   */
  gameOver() {
    this.isRunning = false;
    this.isGameOver = true;

    window.player.exitPointerLock();

    // 显示游戏结束画面
    const gameOverScreen = document.getElementById('game-over-screen');
    const finalScoreElement = document.getElementById('final-score');
    finalScoreElement.textContent = this.score;
    gameOverScreen.classList.remove('hidden');
  }

  /**
   * 游戏胜利
   */
  gameWin() {
    this.isRunning = false;

    window.player.exitPointerLock();

    // 显示游戏胜利画面
    const winScreen = document.createElement('div');
    winScreen.id = 'win-screen';
    winScreen.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 50, 0, 0.95);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      color: #fff;
      pointer-events: auto;
      z-index: 100;
    `;
    winScreen.innerHTML = `
      <h1 style="font-size: 64px; margin-bottom: 20px; color: #44ff44; text-shadow: 0 0 20px #44ff44;">VICTORY!</h1>
      <p style="font-size: 28px; margin-bottom: 40px;">最终得分: <span id="win-score">${this.score}</span></p>
      <button id="win-restart-button" style="padding: 15px 40px; font-size: 20px; background: linear-gradient(135deg, #44ff44, #4488ff); border: none; border-radius: 10px; color: #000; font-weight: bold; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;">PLAY AGAIN</button>
    `;
    document.body.appendChild(winScreen);

    // 重新开始按钮
    const restartBtn = document.getElementById('win-restart-button');
    restartBtn.addEventListener('click', () => {
      document.body.removeChild(winScreen);
      this.restartGame();
    });
  }

  /**
   * 更新 UI
   */
  updateUI() {
    // 更新生命值
    const healthFill = document.getElementById('health-fill');
    const healthText = document.getElementById('health-text');
    const healthPercent = (window.player.health / window.player.maxHealth) * 100;
    healthFill.style.width = `${healthPercent}%`;
    healthText.textContent = `Health: ${window.player.health}`;

    // 更新生命值颜色
    if (healthPercent > 50) {
      healthFill.style.background = 'linear-gradient(90deg, #44ff44, #88ff88)';
    } else if (healthPercent > 25) {
      healthFill.style.background = 'linear-gradient(90deg, #ffff44, #ffff88)';
    } else {
      healthFill.style.background = 'linear-gradient(90deg, #ff4444, #ff6666)';
    }

    // 更新体力值
    const staminaFill = document.getElementById('stamina-fill');
    const staminaText = document.getElementById('stamina-text');
    const staminaPercent = (window.player.stamina / window.player.maxStamina) * 100;
    staminaFill.style.width = `${staminaPercent}%`;
    staminaText.textContent = `Stamina: ${Math.floor(window.player.stamina)}`;

    // 更新体力条颜色（根据体力值）
    if (staminaPercent > 50) {
      staminaFill.style.background = 'linear-gradient(90deg, #44ff88, #88ff44)';
    } else if (staminaPercent > 20) {
      staminaFill.style.background = 'linear-gradient(90deg, #ffff44, #ffaa00)';
    } else {
      staminaFill.style.background = 'linear-gradient(90deg, #ff4444, #ff0000)';
    }

    // 更新分数
    const scoreValue = document.getElementById('score-value');
    scoreValue.textContent = this.score;

    // 更新射击模式显示
    const modeText = document.getElementById('fire-mode-text');
    if (modeText) {
      modeText.textContent = window.player.isSemiAuto ? '单发' : '连发';
    }

    // 更新蹲下状态显示
    const crouchStatus = document.getElementById('crouch-status');
    if (crouchStatus) {
      crouchStatus.style.display = window.player.isCrouching ? 'block' : 'none';
    }
  }

  /**
   * 显示击中特效
   */
  showHitMarker() {
    const uiOverlay = document.getElementById('ui-overlay');
    const hitMarker = document.createElement('div');
    hitMarker.className = 'hit-marker';
    uiOverlay.appendChild(hitMarker);

    setTimeout(() => {
      hitMarker.remove();
    }, 300);
  }

  /**
   * 处理射击
   */
  handleShooting() {
    const shootDirection = window.player.tryShoot();

    if (shootDirection) {
      const shootPosition = window.player.getShootPosition();
      window.bulletSystem.createBullet(shootPosition, shootDirection);
    }
  }

  /**
   * 处理子弹碰撞
   */
  handleCollisions() {
    const hits = window.enemySystem.checkBulletCollisions(window.bulletSystem);

    for (const hit of hits) {
      const { enemy, enemyIndex, bulletIndex } = hit;

      // 移除子弹
      window.bulletSystem.removeBullet(bulletIndex);

      // 对敌人造成伤害（使用武器伤害值）
      const damage = window.weapon && window.weapon.damage ? window.weapon.damage : 10;
      const isDead = window.enemySystem.damageEnemy(enemy, damage);

      // 显示击中特效
      this.showHitMarker();

      if (isDead) {
        // 计算分数（包括连击奖励）
        const currentTime = Date.now();
        if (currentTime - this.lastKillTime < this.comboTimeout) {
          this.combo++;
        } else {
          this.combo = 1;
        }
        this.lastKillTime = currentTime;

        const points = this.pointsPerKill + (this.combo - 1) * this.bonusPoints;
        this.score += points;
        this.kills++;

        // 检查获胜条件（击败50个敌人）
        if (this.kills >= 50) {
          this.gameWin();
          return;
        }

        // 移除敌人
        window.enemySystem.removeEnemy(enemyIndex);

        // 显示连击信息
        if (this.combo >= 3) {
          this.showComboMessage(`${this.combo}x COMBO!`);
        }
      }
    }
  }

  /**
   * 检查子弹与玩家的碰撞
   */
  checkPlayerCollision() {
    const player = window.player;
    const playerBox = new THREE.Box3();
    const playerHalfSize = 0.6;
    playerBox.setFromCenterAndSize(player.getPosition(), new THREE.Vector3(playerHalfSize, 2, playerHalfSize));

    const bullets = window.bulletSystem.getBullets();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i];
      const bulletBox = new THREE.Box3().setFromObject(bullet);

      if (playerBox.intersectsBox(bulletBox)) {
        // 子弹击中玩家
        window.bulletSystem.removeBullet(i);
        player.takeDamage(10);
        this.updateUI();

        if (player.health <= 0) {
          this.gameOver();
        }
        break;
      }
    }
  }

  /**
   * 显示连击信息
   */
  showComboMessage(message) {
    const uiOverlay = document.getElementById('ui-overlay');
    const comboText = document.createElement('div');
    comboText.style.cssText = `
      position: absolute;
      top: 30%;
      left: 50%;
      transform: translateX(-50%);
      color: #ffff00;
      font-size: 32px;
      font-weight: bold;
      text-shadow: 0 0 10px #ff0000;
      animation: fadeOut 1s ease-out forwards;
      pointer-events: none;
    `;
    comboText.textContent = message;
    uiOverlay.appendChild(comboText);

    setTimeout(() => {
      comboText.remove();
    }, 1000);
  }

  /**
   * 处理敌人攻击
   */
  handleEnemyAttacks() {
    const playerPosition = window.player.getPosition();

    for (const enemy of window.enemySystem.getEnemies()) {
      if (enemy.userData.readyToAttack) {
        enemy.userData.readyToAttack = false;

        // 对玩家造成伤害
        const damage = enemy.userData.damage;
        const isDead = window.player.takeDamage(damage);
        this.updateUI();

        if (isDead) {
          this.gameOver();
          break;
        }
      }
    }
  }

  /**
   * 游戏主循环
   */
  animate(currentTime = performance.now()) {
    // 计算时间增量
    this.deltaTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    // 限制 deltaTime 防止跳帧问题
    if (this.deltaTime > 0.1) {
      this.deltaTime = 0.1;
    }

    // 更新游戏状态
    if (this.isRunning && !this.isGameOver) {
      // 更新玩家
      window.player.update(this.deltaTime);

      // 更新武器
      if (window.weapon) {
        window.weapon.update(this.deltaTime);
      }

      // 获取玩家位置（多个系统需要使用）
      const playerPosition = window.player.getPosition();

      // 更新武器拾取系统
      if (window.weaponPickupSystem) {
        window.weaponPickupSystem.update(this.deltaTime, playerPosition);
      }

      // 更新子弹
      window.bulletSystem.update(this.deltaTime);

      // 更新敌人
      window.enemySystem.update(this.deltaTime, playerPosition);

      // 更新医疗包
      window.medicalSystem.update(this.deltaTime, playerPosition);

      // 更新肾上腺素
      window.adrenalineSystem.update(this.deltaTime, playerPosition);

      // 更新投掷物
      if (window.grenadeSystem) {
        window.grenadeSystem.update(this.deltaTime);
      }

      // 更新投掷物拾取
      if (window.grenadePickupSystem) {
        window.grenadePickupSystem.update(this.deltaTime, playerPosition);
      }

      // 更新物品栏（物品使用进度）
      if (window.inventorySystem) {
        window.inventorySystem.update(this.deltaTime);
      }

      // 自动射击（按住鼠标左键）
      const player = window.player;
      if (document.pointerLockElement === document.body && this.isMouseDown) {
        if (player.isSemiAuto) {
          // 单发模式：按下时只发射一发
          if (!player.lastFired || Date.now() - player.lastFired > 150) {
            const shootDirection = player.tryShoot();
            if (shootDirection) {
              const shootPosition = player.getShootPosition();
              window.bulletSystem.createBullet(shootPosition, shootDirection);
              player.lastFired = Date.now();
              // 单发模式下，松手才能再次射击
              this.isMouseDown = false;
            }
          }
        } else {
          // 连发模式：按住连续射击
          if (!player.lastFired || Date.now() - player.lastFired > 150) {
            const shootDirection = player.tryShoot();
            if (shootDirection) {
              const shootPosition = player.getShootPosition();
              window.bulletSystem.createBullet(shootPosition, shootDirection);
              player.lastFired = Date.now();
            }
          }
        }
      }

      // 处理碰撞
      this.handleCollisions();

      // 检查子弹与玩家的碰撞
      this.checkPlayerCollision();

      // 检查敌人子弹与玩家的碰撞
      this.checkEnemyBulletCollision();

      // 处理敌人攻击
      this.handleEnemyAttacks();

      // 更新 UI
      this.updateUI();
    }

    // 渲染场景
    window.gameScene.render();

    // 继续循环
    requestAnimationFrame(this.animate);
  }

  /**
   * 检查门触发器（已禁用 - 楼层系统已移除）
   */
  checkDoorTriggers() {
    // 楼层系统已移除，此功能已禁用
    return;

    const player = window.player;
    const playerPosition = player.getPosition();

    // 如果正在门冷却期间，跳过检查
    if (!player.canEnterDoor || player.inDoorCooldown) {
      return;
    }

    // 检查是否刚从某个门离开（防止立即再次触发）
    if (player.lastDoorPosition) {
      const distToLastDoor = playerPosition.distanceTo(new THREE.Vector3(player.lastDoorPosition.x, 0, player.lastDoorPosition.z));
      if (distToLastDoor < 5) {
        return; // 刚离开门，不触发
      }
    }

    // 检查玩家是否在门触发器内
    if (window.doorTriggers && Array.isArray(window.doorTriggers)) {
      for (const trigger of window.doorTriggers) {
        if (!trigger.userData || trigger.userData.type !== 'door') continue;

        const distance = playerPosition.distanceTo(trigger.position);

        if (distance < 4) {
          const doorData = trigger.userData;

          // 只允许进入比当前楼层高的门（防止反向传送或多次传送）
          if (doorData.sourceFloor === player.currentFloor) {
            // 简单的自动传送，不需要按 F 键
            this.enterDoor(doorData);
            break; // 只处理一个门
          }
        }
      }
    }
  }
}

// 添加连击动画样式
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeOut {
    0% {
      opacity: 1;
      transform: translateX(-50%) scale(1);
    }
    100% {
      opacity: 0;
      transform: translateX(-50%) scale(1.5);
    }
  }
`;
document.head.appendChild(style);

// 启动游戏
window.game = new Game();

// 添加敌人子弹与玩家的碰撞检测
Game.prototype.checkEnemyBulletCollision = function() {
  const player = window.player;
  const playerBox = new THREE.Box3();
  const playerHalfSize = 0.6;
  playerBox.setFromCenterAndSize(player.getPosition(), new THREE.Vector3(playerHalfSize, 2, playerHalfSize));

  // 检查敌人系统中的子弹
  for (let i = window.enemySystem.enemies.length - 1; i >= 0; i--) {
    const obj = window.enemySystem.enemies[i];

    // 检查是否是敌人子弹
    if (obj.userData && obj.userData.velocity && obj.userData.isEnemyBullet) {
      const bulletBox = new THREE.Box3().setFromObject(obj);

      if (playerBox.intersectsBox(bulletBox)) {
        // 子弹击中玩家
        window.enemySystem.enemies.splice(i, 1);
        window.gameScene.scene.remove(obj);
        player.takeDamage(10);
        this.updateUI();

        if (player.health <= 0) {
          this.gameOver();
        }
        break;
      }
    }
  };
};

/**
 * 检查位置是否在墙内
 * @param {THREE.Vector3} position - 检查的位置
 * @returns {boolean} - 是否在墙内
 */
Game.prototype.isPositionInWall = function(position) {
  const playerBox = new THREE.Box3();
  const playerHalfSize = 0.6;
  playerBox.setFromCenterAndSize(position, new THREE.Vector3(playerHalfSize, 2, playerHalfSize));

  if (window.gameScene && window.gameScene.obstacles) {
    for (const obstacle of window.gameScene.obstacles) {
      const obstacleBox = new THREE.Box3().setFromObject(obstacle);
      if (playerBox.intersectsBox(obstacleBox)) {
        return true;
      }
    }
  }
  return false;
};
