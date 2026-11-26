import { describe, it, expect } from 'vitest';
import { tuning } from '../src/config/tuning.js';
import { updatePhysics } from '../src/systems/physics.js';

const GROUND = 1000;
const DT = 1 / 60;

function makePlayer(over = {}) {
  return { y: GROUND, vy: 0, onGround: true, coyoteTimer: 0, jumpBufferTimer: 0, ...over };
}

/**
 * 逐固定步长模拟。
 * @param {{ player?: object, groundY?: number|null, frames: number, dt?: number, plan: (i:number)=>({jumpPressed?:boolean, jumpReleased?:boolean, jumpHeld?:boolean}) }} opts
 */
function sim({ player = makePlayer(), groundY = GROUND, frames, dt = DT, plan }) {
  let p = { ...player };
  const startY = p.y;
  let minY = p.y;
  const jumpedFrames = [];
  const landedFrames = [];
  for (let i = 0; i < frames; i++) {
    const extra = plan(i) || {};
    const out = updatePhysics(
      p,
      { dt, jumpPressed: false, jumpReleased: false, jumpHeld: false, ...extra },
      tuning,
      groundY,
    );
    p = {
      y: out.y,
      vy: out.vy,
      onGround: out.onGround,
      coyoteTimer: out.coyoteTimer,
      jumpBufferTimer: out.jumpBufferTimer,
    };
    if (out.jumped) jumpedFrames.push(i);
    if (out.landed) landedFrames.push(i);
    minY = Math.min(minY, p.y);
  }
  return { player: p, height: startY - minY, jumpedFrames, landedFrames };
}

describe('US1 跳跃曲线', () => {
  it('持续按住到最高点约 3.3 个身位（身位基准 64px，对应约 208px）', () => {
    const r = sim({
      frames: 120,
      plan: (i) => (i === 0 ? { jumpPressed: true, jumpHeld: true } : { jumpHeld: true }),
    });
    expect(r.height).toBeGreaterThan(tuning.maxJumpHeight * 0.9);
    expect(r.height).toBeLessThan(tuning.maxJumpHeight * 1.1);
    // 3.3 个身位 = 211.2px
    expect(r.height / 64).toBeGreaterThan(3.0);
    expect(r.height / 64).toBeLessThan(3.5);
  });

  it('长按滞空时间约 0.82 秒', () => {
    const r = sim({
      frames: 140,
      plan: (i) => (i === 0 ? { jumpPressed: true, jumpHeld: true } : { jumpHeld: true }),
    });
    expect(r.landedFrames.length).toBeGreaterThan(0);
    const airTime = r.landedFrames[0] * DT;
    expect(airTime).toBeGreaterThan(0.74);
    expect(airTime).toBeLessThan(0.9);
  });

  it('瞬时松开产生最低跳跃，约 0.8 个身位', () => {
    const r = sim({
      frames: 120,
      plan: (i) => (i === 0 ? { jumpPressed: true, jumpReleased: true } : {}),
    });
    expect(r.height).toBeGreaterThan(tuning.minJumpHeight * 0.85);
    expect(r.height).toBeLessThan(tuning.minJumpHeight * 1.25);
  });

  it('按住越久跳得越高，且连续变化无跳档', () => {
    const holds = [0, 3, 6, 12, 24, 60];
    const heights = holds.map((holdFrames) =>
      sim({
        frames: 160,
        plan: (i) => {
          if (i === 0) {
            return {
              jumpPressed: true,
              jumpReleased: holdFrames === 0,
              jumpHeld: holdFrames > 0,
            };
          }
          if (holdFrames > 0 && i === holdFrames) return { jumpHeld: true, jumpReleased: true };
          return { jumpHeld: i < holdFrames };
        },
      }).height,
    );
    for (let i = 1; i < heights.length; i++) {
      expect(heights[i]).toBeGreaterThanOrEqual(heights[i - 1] - 0.5);
    }
    expect(heights[heights.length - 1]).toBeGreaterThan(heights[0] * 2);
  });
});

describe('US1 空中禁跳与宽容窗口', () => {
  it('空中按下不产生任何跳跃或速度重置', () => {
    const r = sim({
      player: makePlayer({ onGround: false, y: GROUND - 80, vy: -300 }),
      frames: 40,
      plan: (i) => (i === 2 ? { jumpPressed: true, jumpHeld: true } : {}),
    });
    // 只有起跳初速为 -900 才算跳跃；本场景不应出现
    expect(r.jumpedFrames).toHaveLength(0);
    expect(r.player.vy).not.toBeLessThan(-tuning.jumpVelocity + 1);
  });

  it('离开着力点 80ms 内按下仍可起跳', () => {
    const r = sim({
      player: makePlayer({ onGround: true, y: GROUND }),
      groundY: null, // 脚下悬空 → 触发土狼计时
      frames: 20,
      plan: (i) => (i === 2 ? { jumpPressed: true, jumpHeld: true } : {}),
    });
    expect(r.jumpedFrames).toContain(2);
  });

  it('离开着力点超过宽容窗口后按下不可起跳', () => {
    const r = sim({
      player: makePlayer({ onGround: true, y: GROUND }),
      groundY: null,
      frames: 30,
      plan: (i) => (i === 12 ? { jumpPressed: true, jumpHeld: true } : {}),
    });
    expect(r.jumpedFrames).toHaveLength(0);
  });

  it('落地前按下，落地瞬间自动起跳（跳跃缓冲）', () => {
    const r = sim({
      player: makePlayer({ onGround: false, y: GROUND - 20, vy: 500 }),
      frames: 20,
      plan: (i) => (i === 0 ? { jumpPressed: true } : {}),
    });
    expect(r.landedFrames.length).toBeGreaterThan(0);
    const landFrame = r.landedFrames[0];
    expect(r.jumpedFrames).toContain(landFrame);
  });
});

describe('US1 帧率无关性', () => {
  it('不同固定步长下最大跳高差异不超过 5%', () => {
    const base = sim({
      frames: 240,
      dt: 1 / 60,
      plan: (i) => (i === 0 ? { jumpPressed: true, jumpHeld: true } : { jumpHeld: true }),
    });
    const fine = sim({
      frames: 480,
      dt: 1 / 120,
      plan: (i) => (i === 0 ? { jumpPressed: true, jumpHeld: true } : { jumpHeld: true }),
    });
    const diff = Math.abs(base.height - fine.height) / base.height;
    expect(diff).toBeLessThan(0.05);
  });
});
