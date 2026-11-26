/**
 * 玩家角色（Entity: data-model.md §1）
 * y 表示脚底位置（世界坐标，向下为正）。
 */

export const PlayerState = Object.freeze({
  IDLE: 'idle',
  RUN: 'run',
  JUMP: 'jump',
  FALL: 'fall',
  HURT: 'hurt',
  DEAD: 'dead',
});

export function createPlayer(tuning, groundY) {
  return {
    // 相对屏幕的固定横向位置；世界推进用 worldX 表现
    x: 220,
    y: groundY,
    vy: 0,
    onGround: true,
    state: PlayerState.RUN,
    width: tuning.playerWidth,
    height: tuning.playerHeight,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
  };
}

export function resetPlayer(p, groundY) {
  p.y = groundY;
  p.vy = 0;
  p.onGround = true;
  p.state = PlayerState.RUN;
  p.coyoteTimer = 0;
  p.jumpBufferTimer = 0;
}

/**
 * 碰撞盒：视觉盒缩小 collisionScale（默认 15%），避免「看着没碰到却死了」。
 * 以脚底 y 为基准向上取高。
 */
export function playerBox(p, tuning) {
  const w = p.width * tuning.collisionScale;
  const h = p.height * tuning.collisionScale;
  return {
    x: p.x + (p.width - w) / 2,
    y: p.y - h,
    w,
    h,
  };
}
