/**
 * Inventory System - 物品栏系统
 * 管理玩家拾取的医疗包和肾上腺素
 */

class InventorySystem {
  constructor() {
    // 物品栏
    this.items = {
      medkit: 0,      // 医疗包
      adrenaline: 0   // 肾上腺素
    };

    // 物品上限
    this.maxItems = 5;

    // 使用时间（毫秒）
    this.useTime = 5000; // 医疗包 5秒
    this.adrenalineUseTime = 2500; // 肾上腺素 2.5秒（减少50%）

    // 当前使用状态
    this.isUsing = false;
    this.currentItemType = null;
    this.useStartTime = 0;
    this.useProgress = 0;

    // 创建进度条UI
    this.createProgressBar();
  }

  /**
   * 创建进度条UI
   */
  createProgressBar() {
    const progressBar = document.createElement('div');
    progressBar.id = 'item-progress-container';
    progressBar.style.cssText = `
      position: absolute;
      top: 60%;
      left: 50%;
      transform: translateX(-50%);
      width: 200px;
      height: 20px;
      background: rgba(0, 0, 0, 0.7);
      border: 2px solid #fff;
      border-radius: 10px;
      overflow: hidden;
      display: none;
      z-index: 100;
    `;
    progressBar.innerHTML = `
      <div id="item-progress-bar" style="width: 0%; height: 100%; background: linear-gradient(90deg, #44ff44, #88ff88); transition: width 0.1s linear;"></div>
      <div id="item-progress-text" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: #fff; font-size: 12px; font-weight: bold; text-shadow: 0 0 3px #000;">使用中...</div>
    `;
    document.getElementById('ui-overlay').appendChild(progressBar);

    this.progressBarContainer = progressBar;
    this.progressBar = document.getElementById('item-progress-bar');
    this.progressText = document.getElementById('item-progress-text');
  }

  /**
   * 添加医疗包
   */
  addMedkit() {
    if (this.items.medkit < this.maxItems) {
      this.items.medkit++;
      this.showPickupMessage('医疗包');
      this.playPickupSound();
      return true;
    }
    return false;
  }

  /**
   * 添加肾上腺素
   */
  addAdrenaline() {
    if (this.items.adrenaline < this.maxItems) {
      this.items.adrenaline++;
      this.showPickupMessage('肾上腺素');
      this.playPickupSound();
      return true;
    }
    return false;
  }

  /**
   * 开始使用医疗包
   */
  startUseMedkit() {
    // 如果正在使用其他物品，先取消
    if (this.isUsing && this.currentItemType !== 'medkit') {
      this.cancelUse();
    }

    // 检查条件
    if (this.items.medkit <= 0) return false;
    if (!window.player) return false;
    if (window.player.health >= window.player.maxHealth) {
      this.showMessage('生命值已满');
      return false;
    }

    // 如果已经在使用医疗包，继续
    if (this.isUsing && this.currentItemType === 'medkit') {
      return true;
    }

    // 开始使用
    this.isUsing = true;
    this.currentItemType = 'medkit';
    this.useStartTime = Date.now();
    this.useProgress = 0;

    this.showProgressBar('使用医疗包...');
    return true;
  }

  /**
   * 开始使用肾上腺素
   */
  startUseAdrenaline() {
    // 如果正在使用其他物品，先取消
    if (this.isUsing && this.currentItemType !== 'adrenaline') {
      this.cancelUse();
    }

    // 检查条件
    if (this.items.adrenaline <= 0) return false;
    if (!window.player) return false;
    // 肾上腺素可以恢复体力和血量，只要有一项未满就可以使用
    if (window.player.stamina >= window.player.maxStamina && window.player.health >= window.player.maxHealth) {
      this.showMessage('体力和生命值已满');
      return false;
    }

    // 如果已经在使用肾上腺素，继续
    if (this.isUsing && this.currentItemType === 'adrenaline') {
      return true;
    }

    // 开始使用
    this.isUsing = true;
    this.currentItemType = 'adrenaline';
    this.useStartTime = Date.now();
    this.useProgress = 0;

    this.showProgressBar('使用肾上腺素...');
    return true;
  }

  /**
   * 显示进度条
   */
  showProgressBar(text) {
    if (this.progressBarContainer) {
      this.progressBarContainer.style.display = 'block';
      this.progressText.textContent = text;
      this.progressBar.style.width = '0%';
    }
  }

  /**
   * 隐藏进度条
   */
  hideProgressBar() {
    if (this.progressBarContainer) {
      this.progressBarContainer.style.display = 'none';
    }
  }

  /**
   * 更新使用进度
   */
  update(deltaTime) {
    if (!this.isUsing) return;

    // 根据物品类型选择使用时间
    const currentUseTime = this.currentItemType === 'adrenaline' ? this.adrenalineUseTime : this.useTime;

    const elapsed = Date.now() - this.useStartTime;
    this.useProgress = elapsed / currentUseTime;

    // 更新进度条
    if (this.progressBar) {
      const percent = Math.min(100, this.useProgress * 100);
      this.progressBar.style.width = `${percent}%`;
    }

    // 检查是否完成
    if (this.useProgress >= 1) {
      this.completeUse();
    }
  }

  /**
   * 完成使用
   */
  completeUse() {
    if (!this.isUsing || !this.currentItemType) return;

    // 消耗物品并应用效果
    if (this.currentItemType === 'medkit') {
      this.items.medkit--;
      window.player.heal(25);
      this.showUseMessage('医疗包', '+25 HP');
    } else if (this.currentItemType === 'adrenaline') {
      this.items.adrenaline--;
      // 恢复体力
      window.player.stamina += 50;
      if (window.player.stamina > window.player.maxStamina) {
        window.player.stamina = window.player.maxStamina;
      }
      // 恢复血量（比医疗包少）
      window.player.heal(15);
      this.showUseMessage('肾上腺素', '+50 体力, +15 HP');
    }

    // 播放使用音效
    this.playUseSound();

    // 重置状态
    this.isUsing = false;
    this.currentItemType = null;
    this.useProgress = 0;

    // 隐藏进度条
    this.hideProgressBar();

    // 更新UI
    if (window.inventoryUI) {
      window.inventoryUI.updateUI(this);
    }
    if (window.game) {
      window.game.updateUI();
    }
  }

  /**
   * 取消使用
   */
  cancelUse() {
    if (!this.isUsing) return;

    this.isUsing = false;
    this.currentItemType = null;
    this.useProgress = 0;

    this.hideProgressBar();
    this.showMessage('使用已取消');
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
    oscillator.frequency.setValueAtTime(500, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(700, audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.15);
  }

  /**
   * 播放使用音效
   */
  playUseSound() {
    if (!window.weapon || !window.weapon.audioContext) return;

    const audioContext = window.weapon.audioContext;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.15);

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2);
  }

  /**
   * 显示拾取提示
   */
  showPickupMessage(itemName) {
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
    message.textContent = `+1 ${itemName}`;
    uiOverlay.appendChild(message);

    setTimeout(() => {
      message.remove();
    }, 1000);
  }

  /**
   * 显示使用提示
   */
  showUseMessage(itemName, effect) {
    const uiOverlay = document.getElementById('ui-overlay');
    if (!uiOverlay) return;

    const message = document.createElement('div');
    message.style.cssText = `
      position: absolute;
      top: 40%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #88ff88;
      font-size: 24px;
      font-weight: bold;
      text-shadow: 0 0 5px #000;
      pointer-events: none;
      animation: useFade 1.5s ease-out forwards;
    `;
    message.textContent = `使用 ${itemName} - ${effect}`;
    uiOverlay.appendChild(message);

    setTimeout(() => {
      message.remove();
    }, 1500);
  }

  /**
   * 显示消息
   */
  showMessage(text) {
    const uiOverlay = document.getElementById('ui-overlay');
    if (!uiOverlay) return;

    const message = document.createElement('div');
    message.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #ffaa00;
      font-size: 18px;
      font-weight: bold;
      text-shadow: 0 0 5px #000;
      pointer-events: none;
      animation: useFade 1s ease-out forwards;
    `;
    message.textContent = text;
    uiOverlay.appendChild(message);

    setTimeout(() => {
      message.remove();
    }, 1000);
  }

  /**
   * 获取物品数量
   */
  getItemCount(type) {
    return this.items[type] || 0;
  }

  /**
   * 清除所有物品
   */
  clearAll() {
    this.items = {
      medkit: 0,
      adrenaline: 0
    };
    this.isUsing = false;
    this.currentItemType = null;
    this.useProgress = 0;
    this.hideProgressBar();
  }
}

/**
 * 物品栏 UI
 */
class InventoryUI {
  constructor() {
    this.createUI();
  }

  createUI() {
    const container = document.createElement('div');
    container.id = 'inventory-container';
    container.style.cssText = `
      position: absolute;
      bottom: 150px;
      left: 20px;
      display: flex;
      gap: 10px;
      color: #fff;
      font-family: 'Segoe UI', sans-serif;
      text-shadow: 1px 1px 2px #000;
    `;

    // 医疗包
    const medkitDiv = document.createElement('div');
    medkitDiv.id = 'inventory-medkit';
    medkitDiv.style.cssText = `
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.5);
      padding: 8px 12px;
      border-radius: 8px;
      border: 2px solid #ff4444;
    `;
    medkitDiv.innerHTML = `
      <span style="font-size: 24px;">🩹</span>
      <div>
        <div id="medkit-count" style="font-size: 16px; font-weight: bold;">0/5</div>
        <div style="font-size: 12px; opacity: 0.7;">[Q]</div>
      </div>
    `;

    // 肾上腺素
    const adrenalineDiv = document.createElement('div');
    adrenalineDiv.id = 'inventory-adrenaline';
    adrenalineDiv.style.cssText = `
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.5);
      padding: 8px 12px;
      border-radius: 8px;
      border: 2px solid #ff00ff;
    `;
    adrenalineDiv.innerHTML = `
      <span style="font-size: 24px;">💉</span>
      <div>
        <div id="adrenaline-count" style="font-size: 16px; font-weight: bold;">0/5</div>
        <div style="font-size: 12px; opacity: 0.7;">[E]</div>
      </div>
    `;

    container.appendChild(medkitDiv);
    container.appendChild(adrenalineDiv);

    document.getElementById('ui-overlay').appendChild(container);
  }

  updateUI(inventorySystem) {
    const medkitCount = document.getElementById('medkit-count');
    const adrenalineCount = document.getElementById('adrenaline-count');

    if (medkitCount) {
      const count = inventorySystem.getItemCount('medkit');
      medkitCount.textContent = `${count}/5`;
    }
    if (adrenalineCount) {
      const count = inventorySystem.getItemCount('adrenaline');
      adrenalineCount.textContent = `${count}/5`;
    }
  }
}

// 添加动画样式
const inventoryStyle = document.createElement('style');
inventoryStyle.textContent = `
  @keyframes useFade {
    0% {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -80%) scale(1.1);
    }
  }
`;
document.head.appendChild(inventoryStyle);

// 导出全局变量
window.inventorySystem = null;
window.inventoryUI = null;