import { describe, it, expect } from 'vitest';
import { tuning } from '../src/config/tuning.js';
import { overlaps, playerBox, checkObstacle, checkObstacles, collectCoins } from '../src/systems/collision.js';
import { createObstacle } from '../src/entities/obstacle.js';
import { createPlayer } from '../src/entities/player.js';

const GROUND = 1000;

describe('US2 AABB 与宽容盒', () => {
  it('重叠判定基本正确', () => {
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 })).toBe(false);
  });

  it('玩家碰撞盒比视觉盒小约 15%', () => {
    const p = createPlayer(tuning, GROUND);
    const box = playerBox(p, tuning);
    expect(box.w).toBeCloseTo(p.width * 0.85, 5);
    expect(box.h).toBeCloseTo(p.height * 0.85, 5);
  });
});

describe('US2 接触判定', () => {
  it('地面撞墙判定为死亡', () => {
    const p = createPlayer(tuning, GROUND);
    const wall = createObstacle('wall', p.x, { w: 64, h: 96, groundY: GROUND });
    expect(checkObstacle(p, wall, tuning)).toBe('death');
  });

  it('火球任何接触判定为死亡', () => {
    const p = createPlayer(tuning, GROUND);
    const fb = createObstacle('fireball', p.x, { w: 52, h: 52, groundY: GROUND });
    fb.y = p.y - 40; // 与角色身体重叠
    expect(checkObstacle(p, fb, tuning)).toBe('death');
  });

  it('乌龟顶面接触为踩杀', () => {
    const p = createPlayer(tuning, GROUND - 40);
    p.vy = 300; // 正在下落
    const turtle = createObstacle('turtle', p.x, { w: 64, h: 48, groundY: GROUND });
    expect(checkObstacle(p, turtle, tuning)).toBe('stomp');
  });

  it('乌龟侧面接触为死亡', () => {
    const p = createPlayer(tuning, GROUND);
    p.vy = 0;
    const turtle = createObstacle('turtle', p.x, { w: 64, h: 48, groundY: GROUND });
    expect(checkObstacle(p, turtle, tuning)).toBe('death');
  });

  it('已踩杀的乌龟不再参与判定', () => {
    const p = createPlayer(tuning, GROUND);
    const turtle = createObstacle('turtle', p.x, { w: 64, h: 48, groundY: GROUND });
    turtle.dead = true;
    expect(checkObstacle(p, turtle, tuning)).toBe('none');
  });

  it('沟壑不作为实体碰撞', () => {
    const p = createPlayer(tuning, GROUND);
    const gap = createObstacle('gap', p.x, { w: 110, groundY: GROUND });
    expect(checkObstacle(p, gap, tuning)).toBe('none');
  });

  it('批量扫描返回死亡与踩杀列表', () => {
    const p = createPlayer(tuning, GROUND - 40);
    p.vy = 300;
    const turtle = createObstacle('turtle', p.x, { w: 64, h: 48, groundY: GROUND });
    const far = createObstacle('wall', p.x + 600, { w: 64, h: 96, groundY: GROUND });
    const r = checkObstacles(p, [turtle, far], tuning);
    expect(r.stomps).toHaveLength(1);
    expect(r.death).toBe(false);
  });
});

describe('US2 金币收集', () => {
  it('接触后返回该金币且不重复', () => {
    const p = createPlayer(tuning, GROUND);
    const box = playerBox(p, tuning);
    const coin = { id: 'c1', x: box.x, y: box.y, w: 28, h: 28, taken: false };
    const got = collectCoins(box, [coin]);
    expect(got).toHaveLength(1);
    coin.taken = true;
    expect(collectCoins(box, [coin])).toHaveLength(0);
  });
});
