# Tuning Config Contract

**模块**: `src/config/tuning.js`

**目的**: 集中管理所有影响跳跃手感的数值，确保"改数值不改代码"。

---

## 接口定义

```javascript
/**
 * @typedef {Object} TuningConfig
 * @property {number} runSpeedStart 初速（设计像素/秒）
 * @property {number} runSpeedMax 封顶速度（设计像素/秒）
 * @property {number} runSpeedRampDistance 加速距离（设计像素）
 * @property {number} gravityUp 上升重力
 * @property {number} gravityDown 下落重力
 * @property {number} jumpVelocity 跳跃初速
 * @property {number} jumpCutVelocity 截断速度
 * @property {number} coyoteTime 土狼时间（秒）
 * @property {number} jumpBufferTime 跳跃缓冲（秒）
 * @property {number} playerWidth 角色宽度
 * @property {number} playerHeight 角色高度
 * @property {number} collisionScale 碰撞盒缩放（0-1）
 * @property {number} maxJumpHeight 最大跳高（推导值）
 * @property {number} maxJumpDistance 最大跳距（推导值）
 * @property {number} obstacleHeightRatio 障碍高度上限比
 * @property {number} obstacleGapRatio 障碍跨度上限比
 */

/** @type {TuningConfig} */
const tuning = {
  runSpeedStart: 300,
  runSpeedMax: 600,
  runSpeedRampDistance: 5000,
  gravityUp: 2400,
  gravityDown: 2600,
  jumpVelocity: 900,
  jumpCutVelocity: 480,
  coyoteTime: 0.08,
  jumpBufferTime: 0.10,
  playerWidth: 64,
  playerHeight: 96,
  collisionScale: 0.85,
  maxJumpHeight: 0, // 由 deriveMaxJumpHeight() 计算
  maxJumpDistance: 0, // 由 deriveMaxJumpDistance() 计算
  obstacleHeightRatio: 0.8,
  obstacleGapRatio: 0.7,
};

export default tuning;
```

---

## 推导函数

```javascript
/**
 * @param {TuningConfig} t
 * @returns {number}
 */
function deriveMaxJumpHeight(t) {
  return (t.jumpVelocity * t.jumpVelocity) / (2 * t.gravityUp);
}

/**
 * @param {TuningConfig} t
 * @returns {number}
 */
function deriveMaxJumpDistance(t) {
  const airTime = (2 * t.jumpVelocity) / t.gravityUp;
  return t.runSpeedMax * airTime;
}
```

---

## 约束

- 所有手感相关数值必须从此对象读取，禁止在物理、碰撞、生成器中硬编码。
- 修改数值后，推导值（`maxJumpHeight`、`maxJumpDistance`）自动更新。
- 导出对象冻结（`Object.freeze`），防止运行时被意外修改。
- 开发版调参面板通过 `Object.assign` 创建新配置对象，不直接修改原对象。

---

## 调参面板（开发版）

- 位置：`src/dev/tuning-panel.js`。
- 功能：实时修改 `tuning` 数值并热重载，用于 M1 盲测调参。
- 仅在开发模式（`process.env.NODE_ENV !== 'production'`）加载。
