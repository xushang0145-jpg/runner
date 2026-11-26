/**
 * 手感参数集中配置（Constitution I）
 *
 * 所有影响跳跃手感的数值都只在这里出现，物理与渲染代码不得硬编码。
 *
 * 关于「角色身高」口径：
 * spec FR-004 的「约 3.3 个身位」与 FR-005 的「约 0.8 个身位」，
 * 与本文件的数值推导对应：最高点约 208px、最短跳 48px、滞空约 0.82s。
 * 身位基准为 64px（角色宽度），即 208 / 64 ≈ 3.3、48 / 64 ≈ 0.75。
 *
 * 版本记录：M1 盲测后按真人手感把跳跃初速由 900 上调至 1000（用户决策），
 * 最高点与滞空随之变化，spec FR-004 已同步修正。
 */

const BASE = {
  // 跑速曲线：初速 → 封顶，按距离线性提升
  runSpeedStart: 300,
  runSpeedMax: 600,
  runSpeedRampDistance: 5000, // 500 米（1 米 = 10 设计像素）

  // 重力：下落略重，落地更利落
  gravityUp: 2400,
  gravityDown: 2600,

  // 跳跃：按住上升，松手截断
  jumpVelocity: 1000,
  jumpCutVelocity: 480,

  // 宽容窗口
  coyoteTime: 0.08,
  jumpBufferTime: 0.1,

  // 角色尺寸与碰撞盒
  playerWidth: 64,
  playerHeight: 96,
  collisionScale: 0.85,

  // 障碍可解性上限
  obstacleHeightRatio: 0.8,
  obstacleGapRatio: 0.7,

  // 计分
  pixelsPerMeter: 10,
  coinScore: 10,
  stompScore: 50,
};

/** 最大跳高：v² / (2g)，单位设计像素 */
export function deriveMaxJumpHeight(t) {
  return (t.jumpVelocity * t.jumpVelocity) / (2 * t.gravityUp);
}

/** 最短跳高：松手截断后的高度 */
export function deriveMinJumpHeight(t) {
  return (t.jumpCutVelocity * t.jumpCutVelocity) / (2 * t.gravityUp);
}

/** 最大滞空时间：上升 + 下落 */
export function deriveAirTime(t) {
  const rise = t.jumpVelocity / t.gravityUp;
  const fall = Math.sqrt((2 * deriveMaxJumpHeight(t)) / t.gravityDown);
  return rise + fall;
}

/** 最大跳跃水平距离：封顶速度 × 滞空 */
export function deriveMaxJumpDistance(t) {
  return t.runSpeedMax * deriveAirTime(t);
}

/**
 * 创建一份冻结的调参配置。
 * 开发版调参面板通过传入 overrides 生成新对象，不修改原对象。
 */
export function createTuning(overrides = {}) {
  const t = { ...BASE, ...overrides };
  t.maxJumpHeight = deriveMaxJumpHeight(t);
  t.minJumpHeight = deriveMinJumpHeight(t);
  t.airTime = deriveAirTime(t);
  t.maxJumpDistance = deriveMaxJumpDistance(t);
  return Object.freeze(t);
}

export const tuning = createTuning();

export default tuning;
