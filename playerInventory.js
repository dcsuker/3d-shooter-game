/**
 * Player Inventory System - 玩家物品栏系统
 * 管理玩家的武器和弹药库存
 */

class PlayerInventory {
  constructor() {
    // 当前装备的武器
    this.currentWeapon = null;
    this.currentWeaponType = null;

    // 武器栏（最多携带2把武器）
    this.weapons = [null, null];

    // 弹药库存
    this.ammo = {
      bullet_762: 0,
      bullet_556: 0,
      bullet_57: 0,
      bullet_9mm: 0,
      bullet_500: 0
    };

    // 弹药上限
    this.maxAmmo = 180;

    // 武器轮盘状态
    this.wheelOpen = false;
    this.wheelSelectedIndex = -1;

    // 创建UI
    this.createInventoryUI();
    this.createWeaponWheel();
  }

  /**
   * 创建武器轮盘UI
   */
  createWeaponWheel() {
    const wheel = document.createElement('div');
    wheel.id = 'weapon-wheel';
    wheel.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 300px;
      height: 300px;
      background: rgba(0, 0, 0, 0.85);
      border: 3px solid #fff;
      border-radius: 50%;
      display: none;
      z-index: 200;
      pointer-events: none;
    `;
    wheel.innerHTML = `
      <div id="wheel-center" style="
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 80px;
        height: 80px;
        background: rgba(68, 136, 255, 0.3);
        border: 2px solid #4488ff;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: 14px;
        font-weight: bold;
      ">选择武器</div>
      <div id="wheel-slot-0" style="
        position: absolute;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        width: 100px;
        height: 80px;
        background: rgba(100, 100, 100, 0.5);
        border: 2px solid #666;
        border-radius: 10px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-family: 'Segoe UI', sans-serif;
        transition: all 0.15s ease;
      ">
        <div class="wheel-icon" style="font-size: 28px;">-</div>
        <div class="wheel-name" style="font-size: 12px; margin-top: 5px;">空</div>
      </div>
      <div id="wheel-slot-1" style="
        position: absolute;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        width: 100px;
        height: 80px;
        background: rgba(100, 100, 100, 0.5);
        border: 2px solid #666;
        border-radius: 10px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-family: 'Segoe UI', sans-serif;
        transition: all 0.15s ease;
      ">
        <div class="wheel-icon" style="font-size: 28px;">-</div>
        <div class="wheel-name" style="font-size: 12px; margin-top: 5px;">空</div>
      </div>
    `;
    document.getElementById('ui-overlay').appendChild(wheel);

    this.weaponWheel = wheel;
    this.wheelSlots = [
      document.getElementById('wheel-slot-0'),
      document.getElementById('wheel-slot-1')
    ];
    this.wheelCenter = document.getElementById('wheel-center');
  }

  /**
   * 打开武器轮盘
   */
  openWheel() {
    if (this.weaponWheel) {
      this.weaponWheel.style.display = 'block';
      this.wheelOpen = true;
      this.wheelSelectedIndex = -1;
      this.updateWheelUI();
    }
  }

  /**
   * 关闭武器轮盘
   */
  closeWheel() {
    if (this.weaponWheel) {
      this.weaponWheel.style.display = 'none';
      this.wheelOpen = false;

      // 如果选择了有效槽位，切换武器
      if (this.wheelSelectedIndex >= 0 && this.weapons[this.wheelSelectedIndex]) {
        this.switchToWeapon(this.wheelSelectedIndex);
      }

      this.wheelSelectedIndex = -1;
      this.resetWheelHighlight();
    }
  }

  /**
   * 更新轮盘UI
   */
  updateWheelUI() {
    for (let i = 0; i < 2; i++) {
      const slot = this.wheelSlots[i];
      if (!slot) continue;

      const weapon = this.weapons[i];
      const iconEl = slot.querySelector('.wheel-icon');
      const nameEl = slot.querySelector('.wheel-name');

      if (weapon) {
        iconEl.textContent = this.getWeaponIcon(weapon.type);
        nameEl.textContent = weapon.def.name;
      } else {
        iconEl.textContent = '-';
        nameEl.textContent = '空';
      }
    }
  }

  /**
   * 处理轮盘鼠标移动
   */
  handleWheelMouseMove(mouseX, mouseY) {
    if (!this.wheelOpen) return;

    // 计算鼠标相对于轮盘中心的角度
    const wheelRect = this.weaponWheel.getBoundingClientRect();
    const centerX = wheelRect.left + wheelRect.width / 2;
    const centerY = wheelRect.top + wheelRect.height / 2;

    // 判断鼠标在上半部分还是下半部分
    const relativeY = mouseY - centerY;

    this.resetWheelHighlight();

    if (relativeY < 0) {
      // 上半部分 - 槽位0
      this.wheelSelectedIndex = 0;
      this.highlightSlot(0);
    } else {
      // 下半部分 - 槽位1
      this.wheelSelectedIndex = 1;
      this.highlightSlot(1);
    }

    // 更新中心显示
    if (this.weapons[this.wheelSelectedIndex]) {
      this.wheelCenter.textContent = this.weapons[this.wheelSelectedIndex].def.name;
    } else {
      this.wheelCenter.textContent = '空槽位';
    }
  }

  /**
   * 高亮槽位
   */
  highlightSlot(index) {
    if (this.wheelSlots[index]) {
      this.wheelSlots[index].style.background = 'rgba(68, 136, 255, 0.5)';
      this.wheelSlots[index].style.borderColor = '#4488ff';
      this.wheelSlots[index].style.transform = 'translateX(-50%) scale(1.1)';
    }
  }

  /**
   * 重置槽位高亮
   */
  resetWheelHighlight() {
    for (let i = 0; i < 2; i++) {
      if (this.wheelSlots[i]) {
        this.wheelSlots[i].style.background = 'rgba(100, 100, 100, 0.5)';
        this.wheelSlots[i].style.borderColor = '#666';
        this.wheelSlots[i].style.transform = 'translateX(-50%) scale(1)';
      }
    }
  }

  /**
   * 创建物品栏UI
   */
  createInventoryUI() {
    // 武器栏UI
    const container = document.createElement('div');
    container.id = 'weapon-inventory-ui';
    container.style.cssText = `
      position: absolute;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 10px;
      color: #fff;
      font-family: 'Segoe UI', sans-serif;
      text-shadow: 1px 1px 2px #000;
    `;

    // 武器槽位（仅显示，用Tab切换）
    for (let i = 0; i < 2; i++) {
      const slot = document.createElement('div');
      slot.id = `weapon-slot-${i}`;
      slot.className = 'weapon-slot';
      slot.style.cssText = `
        width: 120px;
        height: 80px;
        background: rgba(0, 0, 0, 0.6);
        border: 2px solid #666;
        border-radius: 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
      `;
      slot.innerHTML = `
        <div class="weapon-icon" style="font-size: 32px;">-</div>
        <div class="weapon-name" style="font-size: 12px; margin-top: 5px;">空</div>
        <div class="weapon-ammo" style="font-size: 10px; color: #aaa;"></div>
        <div class="weapon-hint" style="font-size: 9px; color: #666; margin-top: 3px;">[Tab]</div>
      `;
      container.appendChild(slot);
    }

    document.getElementById('ui-overlay').appendChild(container);

    // 弹药库存UI
    const ammoContainer = document.createElement('div');
    ammoContainer.id = 'ammo-inventory-ui';
    ammoContainer.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 20px;
      background: rgba(0, 0, 0, 0.6);
      border: 2px solid #666;
      border-radius: 8px;
      padding: 10px;
      color: #fff;
      font-family: 'Segoe UI', sans-serif;
      font-size: 12px;
    `;
    ammoContainer.innerHTML = `
      <div style="font-weight: bold; margin-bottom: 8px; border-bottom: 1px solid #666; padding-bottom: 5px;">弹药库存</div>
      <div id="ammo-list" style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px;"></div>
    `;
    document.getElementById('ui-overlay').appendChild(ammoContainer);

    this.ammoListEl = document.getElementById('ammo-list');
    this.updateAmmoUI();

    // 保存槽位引用
    this.weaponSlots = [
      document.getElementById('weapon-slot-0'),
      document.getElementById('weapon-slot-1')
    ];
  }

  /**
   * 拾取武器
   */
  pickupWeapon(weaponType, weaponDef, ammoAmount) {
    // 检查是否已经有这种武器
    for (let i = 0; i < this.weapons.length; i++) {
      if (this.weapons[i] && this.weapons[i].type === weaponType) {
        // 已经有这种武器，只补充弹药
        this.addAmmo(weaponDef.bulletType, ammoAmount);
        this.showMessage('已补充弹药');
        return true;
      }
    }

    // 找空槽位
    let emptySlot = -1;
    for (let i = 0; i < this.weapons.length; i++) {
      if (!this.weapons[i]) {
        emptySlot = i;
        break;
      }
    }

    if (emptySlot >= 0) {
      // 有空槽位，直接放入
      this.weapons[emptySlot] = {
        type: weaponType,
        def: weaponDef,
        currentAmmo: ammoAmount
      };
      this.showMessage(`拾取了 ${weaponDef.nameCN}`);

      // 如果是第一把武器，自动装备
      if (!this.currentWeapon) {
        this.switchToWeapon(emptySlot);
      }
    } else {
      // 没有空槽位，需要替换当前武器
      if (this.currentWeapon) {
        // 丢弃当前武器
        this.dropWeapon(0);
        // 装备新武器
        this.weapons[0] = {
          type: weaponType,
          def: weaponDef,
          currentAmmo: ammoAmount
        };
        this.switchToWeapon(0);
        this.showMessage(`替换为 ${weaponDef.nameCN}`);
      }
    }

    this.updateWeaponUI();
    return true;
  }

  /**
   * 拾取弹药
   */
  pickupAmmo(bulletType, amount) {
    const added = this.addAmmo(bulletType, amount);
    if (added > 0) {
      this.showMessage(`+${added} ${BULLET_TYPES[bulletType].name}`);
      this.updateAmmoUI();
      return true;
    }
    this.showMessage('弹药已满');
    return false;
  }

  /**
   * 添加弹药
   */
  addAmmo(bulletType, amount) {
    const current = this.ammo[bulletType] || 0;
    const maxCanAdd = this.maxAmmo - current;
    const actualAdd = Math.min(amount, maxCanAdd);
    this.ammo[bulletType] = current + actualAdd;
    return actualAdd;
  }

  /**
   * 消耗弹药
   */
  useAmmo(bulletType, amount) {
    if (this.ammo[bulletType] >= amount) {
      this.ammo[bulletType] -= amount;
      this.updateAmmoUI();
      return true;
    }
    return false;
  }

  /**
   * 切换武器
   */
  switchToWeapon(slotIndex) {
    if (!this.weapons[slotIndex]) return false;

    this.currentWeapon = this.weapons[slotIndex];
    this.currentWeaponType = slotIndex;

    // 更新武器系统
    if (window.weapon) {
      window.weapon.equipWeapon(this.currentWeapon);
    }

    this.updateWeaponUI();
    return true;
  }

  /**
   * 丢弃武器
   */
  dropWeapon(slotIndex) {
    if (!this.weapons[slotIndex]) return null;

    const dropped = this.weapons[slotIndex];
    this.weapons[slotIndex] = null;

    // 如果丢弃的是当前武器
    if (this.currentWeaponType === slotIndex) {
      // 尝试切换到另一把武器
      const otherSlot = slotIndex === 0 ? 1 : 0;
      if (this.weapons[otherSlot]) {
        this.switchToWeapon(otherSlot);
      } else {
        this.currentWeapon = null;
        this.currentWeaponType = null;
      }
    }

    this.updateWeaponUI();
    return dropped;
  }

  /**
   * 装填弹药
   */
  reloadCurrentWeapon() {
    if (!this.currentWeapon) return false;

    const bulletType = this.currentWeapon.def.bulletType;
    const needed = this.currentWeapon.def.magazineSize - this.currentWeapon.currentAmmo;

    if (needed <= 0) return false;

    // 先从武器库存弹药中取
    const available = this.ammo[bulletType] || 0;
    const toLoad = Math.min(needed, available);

    if (toLoad > 0) {
      this.ammo[bulletType] -= toLoad;
      this.currentWeapon.currentAmmo += toLoad;
      this.updateAmmoUI();
      this.updateWeaponUI();
      return true;
    }

    return false;
  }

  /**
   * 获取当前武器弹药
   */
  getCurrentAmmo() {
    return this.currentWeapon ? this.currentWeapon.currentAmmo : 0;
  }

  /**
   * 获取当前武器弹匣容量
   */
  getCurrentMagazineSize() {
    return this.currentWeapon ? this.currentWeapon.def.magazineSize : 0;
  }

  /**
   * 消耗当前武器弹药
   */
  useCurrentAmmo() {
    if (this.currentWeapon && this.currentWeapon.currentAmmo > 0) {
      this.currentWeapon.currentAmmo--;
      this.updateWeaponUI();
      return true;
    }
    return false;
  }

  /**
   * 更新武器UI
   */
  updateWeaponUI() {
    for (let i = 0; i < 2; i++) {
      const slot = this.weaponSlots[i];
      if (!slot) continue;

      const weapon = this.weapons[i];
      const iconEl = slot.querySelector('.weapon-icon');
      const nameEl = slot.querySelector('.weapon-name');
      const ammoEl = slot.querySelector('.weapon-ammo');

      if (weapon) {
        iconEl.textContent = this.getWeaponIcon(weapon.type);
        nameEl.textContent = weapon.def.name;
        ammoEl.textContent = `${weapon.currentAmmo} / ${weapon.def.magazineSize}`;

        // 高亮当前武器
        if (i === this.currentWeaponType) {
          slot.style.borderColor = '#4488ff';
          slot.style.boxShadow = '0 0 10px rgba(68, 136, 255, 0.5)';
        } else {
          slot.style.borderColor = '#666';
          slot.style.boxShadow = 'none';
        }
      } else {
        iconEl.textContent = '-';
        nameEl.textContent = '空';
        ammoEl.textContent = '';
        slot.style.borderColor = '#666';
        slot.style.boxShadow = 'none';
      }
    }

    // 更新弹药显示
    if (window.weaponUI && this.currentWeapon) {
      window.weaponUI.updateAmmo(
        this.currentWeapon.currentAmmo,
        this.ammo[this.currentWeapon.def.bulletType] || 0
      );
      window.weaponUI.updateWeaponName(this.currentWeapon.def.name);
    }
  }

  /**
   * 更新弹药库存UI
   */
  updateAmmoUI() {
    if (!this.ammoListEl) return;

    let html = '';
    for (const [type, amount] of Object.entries(this.ammo)) {
      const def = BULLET_TYPES[type];
      if (def) {
        html += `
          <div style="display: flex; align-items: center; gap: 5px;">
            <span style="display: inline-block; width: 8px; height: 8px; background: #${def.color.toString(16).padStart(6, '0')}; border-radius: 50%;"></span>
            <span>${def.name}:</span>
            <span style="color: #88ff88;">${amount}/${this.maxAmmo}</span>
          </div>
        `;
      }
    }
    this.ammoListEl.innerHTML = html;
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
   * 显示消息
   */
  showMessage(text) {
    const uiOverlay = document.getElementById('ui-overlay');
    if (!uiOverlay) return;

    const message = document.createElement('div');
    message.style.cssText = `
      position: absolute;
      top: 35%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #44ff44;
      font-size: 18px;
      font-weight: bold;
      text-shadow: 0 0 5px #000;
      pointer-events: none;
      animation: pickupFade 1.5s ease-out forwards;
    `;
    message.textContent = text;
    uiOverlay.appendChild(message);

    setTimeout(() => {
      message.remove();
    }, 1500);
  }

  /**
   * 重置物品栏
   */
  reset() {
    this.currentWeapon = null;
    this.currentWeaponType = null;
    this.weapons = [null, null];
    this.ammo = {
      bullet_762: 0,
      bullet_556: 0,
      bullet_57: 0,
      bullet_9mm: 0,
      bullet_500: 0
    };
    this.updateWeaponUI();
    this.updateAmmoUI();
  }
}

// 导出全局变量
window.PlayerInventory = PlayerInventory;
window.playerInventory = null;