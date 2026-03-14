/**
 * Weapon Definitions - 武器定义
 * 定义所有武器的属性和配置
 */

const WEAPONS = {
  ak47: {
    name: 'AK47',
    nameCN: 'AK47 突击步枪',
    bulletType: 'bullet_762',
    bulletName: '7.62mm',
    magazineSize: 30,
    fireRate: 100, // 射击间隔（毫秒）
    damage: 15,
    reloadTime: 2500,
    recoil: 0.18,
    spread: 0.06, // 散布
    color: 0x8B4513, // 木质枪托颜色
    bodyColor: 0x2a2a2a,
    fireMode: 'auto', // 自动
    description: '经典突击步枪，威力大，后坐力大'
  },
  m416: {
    name: 'M416',
    nameCN: 'M416 突击步枪',
    bulletType: 'bullet_556',
    bulletName: '5.56mm',
    magazineSize: 30,
    fireRate: 80,
    damage: 12,
    reloadTime: 2000,
    recoil: 0.12,
    spread: 0.04,
    color: 0x1a1a1a,
    bodyColor: 0x333333,
    fireMode: 'auto',
    description: '稳定性好，射速快'
  },
  p90: {
    name: 'P90',
    nameCN: 'P90 冲锋枪',
    bulletType: 'bullet_57',
    bulletName: '5.7mm',
    magazineSize: 50,
    fireRate: 40, // 极快
    damage: 8,
    reloadTime: 2200,
    recoil: 0.08,
    spread: 0.05,
    color: 0x4a4a4a,
    bodyColor: 0x3a3a3a,
    fireMode: 'auto',
    description: '大弹匣，射速极快'
  },
  vector: {
    name: 'Vector',
    nameCN: 'Vector 冲锋枪',
    bulletType: 'bullet_9mm',
    bulletName: '9mm',
    magazineSize: 34,
    fireRate: 35, // 极快
    damage: 7,
    reloadTime: 1800,
    recoil: 0.05,
    spread: 0.03,
    color: 0x2a2a2a,
    bodyColor: 0x222222,
    fireMode: 'auto',
    description: '超高射速，低后坐力'
  },
  awm: {
    name: 'AWM',
    nameCN: 'AWM 狙击枪',
    bulletType: 'bullet_500',
    bulletName: '.500 马格南',
    magazineSize: 5,
    fireRate: 2000, // 每发间隔2秒
    damage: 100,
    reloadTime: 4000,
    recoil: 0.4,
    spread: 0.01,
    color: 0x2d4a2d,
    bodyColor: 0x1a1a1a,
    fireMode: 'single', // 单发
    description: '高伤害狙击枪，每发间隔2秒'
  }
};

// 子弹类型定义
const BULLET_TYPES = {
  bullet_762: { name: '7.62mm', color: 0xffd700, maxAmount: 180 },
  bullet_556: { name: '5.56mm', color: 0x90EE90, maxAmount: 180 },
  bullet_57: { name: '5.7mm', color: 0x87CEEB, maxAmount: 180 },
  bullet_9mm: { name: '9mm', color: 0xFFA500, maxAmount: 180 },
  bullet_500: { name: '.500 Magnum', color: 0xFF4444, maxAmount: 180 }
};

// 导出
window.WEAPONS = WEAPONS;
window.BULLET_TYPES = BULLET_TYPES;