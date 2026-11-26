/**
 * 碰撞系统（Contract: contracts/core-modules.md §2）
 *
 * 纯函数，不依赖渲染或平台 API。
 * 玩家碰撞盒为视觉盒缩小 collisionScale（默认 15%），见 FR-014。
 */

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * 玩家碰撞盒：以脚底 y 为基准向上取高，水平居中收缩。
 * @param {{ x:number, y:number, width:number, height:number }} player
 * @param {{ collisionScale:number }} tuning
 */
export function playerBox(player, tuning) {
  const w = player.width * tuning.collisionScale;
  const h = player.height * tuning.collisionScale;
  return {
    x: player.x + (player.width - w) / 2,
    y: player.y - h,
    w,
    h,
  };
}

/** 写入已有对象，供每帧复用，避免持续分配 */
export function playerBoxInto(out, player, tuning) {
  const w = player.width * tuning.collisionScale;
  const h = player.height * tuning.collisionScale;
  out.x = player.x + (player.width - w) / 2;
  out.y = player.y - h;
  out.w = w;
  out.h = h;
  return out;
}

/**
 * 用已算好的玩家碰撞盒判定单个障碍，offsetX 把障碍换算到屏幕坐标。
 * @returns {'none'|'death'|'stomp'}
 */
export function checkObstacleWithBox(pb, vy, o, offsetX = 0) {
  if (o.type === 'gap' || o.dead) return 'none';
  const ox = o.x - offsetX;
  const hit =
    pb.x < ox + o.w && pb.x + pb.w > ox && pb.y < o.y + o.h && pb.y + pb.h > o.y;
  if (!hit) return 'none';

  // 乌龟踩杀：正在下落，且脚底落在其顶面附近
  if (o.type === 'turtle' && vy > 0) {
    const feet = pb.y + pb.h;
    if (feet - o.y <= o.h * 0.45) return 'stomp';
  }
  return 'death';
}

/**
 * 判定玩家与单个实体的接触结果。
 * @returns {'none'|'death'|'stomp'}
 */
export function checkObstacle(player, o, tuning, offsetX = 0) {
  return checkObstacleWithBox(playerBox(player, tuning), player.vy, o, offsetX);
}

/**
 * 扫描全部障碍，返回本帧结论。
 * @returns {{ death:boolean, stomps:object[] }}
 */
export function checkObstacles(player, obstacles, tuning) {
  const stomps = [];
  let death = false;
  for (const o of obstacles) {
    const r = checkObstacle(player, o, tuning);
    if (r === 'death') death = true;
    else if (r === 'stomp') stomps.push(o);
  }
  return { death, stomps };
}

/** 金币接触判定（不分配临时对象），offsetX 把金币换算到屏幕坐标 */
export function coinTouches(pb, c, offsetX = 0) {
  if (c.taken) return false;
  const cx = c.x - offsetX;
  return pb.x < cx + 28 && pb.x + pb.w > cx && pb.y < c.y + 28 && pb.y + pb.h > c.y;
}

/** 金币接触判定：返回被吃到的金币 */
export function collectCoins(pb, coins, offsetX = 0) {
  const got = [];
  for (const c of coins) {
    if (coinTouches(pb, c, offsetX)) got.push(c);
  }
  return got;
}
