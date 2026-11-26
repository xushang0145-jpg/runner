/**
 * 障碍实体（Entity: data-model.md §2）
 * x 为世界坐标；屏幕坐标 = x - worldX。
 * gap 没有碰撞盒，它是「地面缺了一块」。
 */

export const ObstacleType = Object.freeze({
  WALL: 'wall',
  GAP: 'gap',
  FIREBALL: 'fireball',
  TURTLE: 'turtle',
});

const DEFAULT_SIZE = {
  wall: { w: 64, h: 96 },
  fireball: { w: 52, h: 52 },
  turtle: { w: 64, h: 48 },
};

let seq = 0;

/**
 * @param {'wall'|'gap'|'fireball'|'turtle'} type
 * @param {number} x 世界坐标
 * @param {{ w?:number, h?:number, vx?:number, groundY:number }} opts
 */
export function createObstacle(type, x, opts) {
  const groundY = opts.groundY;
  const size = DEFAULT_SIZE[type] || { w: 64, h: 64 };
  const w = opts.w ?? size.w;
  const h = opts.h ?? size.h;
  seq += 1;
  return {
    id: `${type}-${seq}`,
    type,
    x,
    y: type === 'gap' ? groundY : groundY - h,
    w,
    h,
    vx: opts.vx ?? 0,
    phase: 0,
    dead: false,
  };
}

/** 移动障碍向玩家方向移动（世界坐标减小） */
export function updateObstacle(o, dt) {
  if (o.dead) return;
  if (o.vx) o.x -= o.vx * dt;
  if (o.type === 'fireball') o.phase += dt * 9;
}

/**
 * 障碍的碰撞盒；gap 返回 null（不作为实体碰撞）。
 */
export function obstacleBox(o) {
  if (o.type === 'gap' || o.dead) return null;
  return { x: o.x, y: o.y, w: o.w, h: o.h };
}
