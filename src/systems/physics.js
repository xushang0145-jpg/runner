/**
 * 物理系统（Contract: contracts/core-modules.md §1）
 *
 * 纯函数：给定玩家状态、输入、调参与地面高度，返回下一帧状态。
 * 不引用渲染、音频或平台 API，可在 Node 中直接测试。
 *
 * 坐标约定：player.y 为脚底位置（世界坐标，向下为正）。
 * groundY 为当前水平位置的地面高度；null 表示悬空（沟壑上方）。
 */

/**
 * @typedef {Object} PhysicsInput
 * @property {number} dt            固定步长（秒）
 * @property {boolean} jumpPressed  本帧是否刚按下
 * @property {boolean} jumpReleased 本帧是否刚松开
 * @property {boolean} jumpHeld     本帧是否保持按住
 */

/**
 * @param {{ y:number, vy:number, onGround:boolean, coyoteTimer:number, jumpBufferTimer:number }} player
 * @param {PhysicsInput} input
 * @param {import('../config/tuning.js').TuningConfig} tuning
 * @param {number|null} groundY
 */
export function updatePhysics(player, input, tuning, groundY) {
  const dt = input.dt;
  let y = player.y;
  let vy = player.vy;
  let onGround = player.onGround;
  let coyote = player.coyoteTimer;
  let buffer = player.jumpBufferTimer;
  let jumped = false;
  let landed = false;

  // 0. 脚下突然失去着力点 → 开启土狼时间
  if (onGround && groundY === null) {
    onGround = false;
    coyote = tuning.coyoteTime;
  }

  // 1. 起跳判定：仅着地或土狼窗口内有效
  if (input.jumpPressed) {
    if (onGround || coyote > 0) {
      vy = -tuning.jumpVelocity;
      onGround = false;
      coyote = 0;
      buffer = 0;
      jumped = true;
    } else {
      // 空中按下：只写入跳跃缓冲，绝不叠加跳跃（FR-007）
      buffer = tuning.jumpBufferTime;
    }
  }

  // 2. 松手截断：仍在上升时把速度截到 cut 值，形成小跳
  if (input.jumpReleased && vy < -tuning.jumpCutVelocity) {
    vy = -tuning.jumpCutVelocity;
  }

  // 3. 积分
  if (!onGround) {
    const g = vy < 0 ? tuning.gravityUp : tuning.gravityDown;
    vy += g * dt;
    y += vy * dt;

    if (coyote > 0) coyote = Math.max(0, coyote - dt);
    if (buffer > 0) buffer = Math.max(0, buffer - dt);

    // 4. 落地判定
    if (groundY !== null && vy >= 0 && y >= groundY) {
      y = groundY;
      vy = 0;
      onGround = true;
      landed = true;

      // 跳跃缓冲：落地瞬间自动起跳，不丢失落地前的输入
      if (buffer > 0) {
        vy = -tuning.jumpVelocity;
        onGround = false;
        jumped = true;
        buffer = 0;
      }
    }

    // 坠落出屏幕由调用方依据场景判定，physics 不关心屏幕尺寸
  } else if (groundY !== null) {
    y = groundY;
    vy = 0;
  }

  return {
    y,
    vy,
    onGround,
    coyoteTimer: coyote,
    jumpBufferTimer: buffer,
    jumped,
    landed,
  };
}
