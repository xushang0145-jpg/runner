import { describe, it, expect } from 'vitest';
import { tuning } from '../src/config/tuning.js';
import { PATTERNS } from '../src/config/patterns.js';
import {
  difficultyFor,
  validatePattern,
  validateSpawned,
  createSpawner,
} from '../src/systems/spawner.js';

const GROUND = 1000;

/** 线性同余随机源，保证可复现 */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 模拟一段 60 秒的关卡生成，返回全部障碍（不含金币） */
function runSegment(seed, seconds = 60) {
  const random = seeded(seed);
  const spawner = createSpawner({ tuning, groundY: GROUND });
  const all = [];
  const totalPx = tuning.runSpeedMax * seconds;
  for (let x = 0; x <= totalPx; x += 600) {
    const r = spawner.fill(x, random);
    all.push(...r.obstacles);
  }
  return all;
}

describe('US2 难度分段', () => {
  it('0–150m 为单障碍难度', () => {
    expect(difficultyFor(0)).toBe(1);
    expect(difficultyFor(1499)).toBe(1);
  });

  it('150–400m 为双障碍难度', () => {
    expect(difficultyFor(1500)).toBe(2);
    expect(difficultyFor(3999)).toBe(2);
  });

  it('400m 后为混合难度', () => {
    expect(difficultyFor(4000)).toBe(3);
  });
});

describe('US2 图案可解性', () => {
  it('全部图案满足跳高 ≤ 80% 与跨度 ≤ 70%', () => {
    for (const p of PATTERNS) {
      const r = validatePattern(p, tuning);
      expect(r.ok, `${p.id}: ${r.problems.join('; ')}`).toBe(true);
    }
  });

  it('墙体高度不超过最大跳高的 80%', () => {
    const maxH = tuning.maxJumpHeight * tuning.obstacleHeightRatio;
    for (const p of PATTERNS) {
      for (const o of p.obstacles) {
        if (o.type === 'wall') expect(o.h).toBeLessThanOrEqual(maxH);
      }
    }
  });
});

describe('US2 批量可解性校验', () => {
  it('1000 段各 60 秒的关卡，不可通过障碍组合为 0', () => {
    let total = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const obstacles = runSegment(seed);
      total += obstacles.length;
      const problems = validateSpawned(obstacles, tuning);
      expect(problems, `seed ${seed}: ${JSON.stringify(problems.slice(0, 3))}`).toHaveLength(0);
    }
    expect(total).toBeGreaterThan(1000);
  });

  it('生成结果不出现水平重叠', () => {
    const obstacles = runSegment(42);
    expect(validateSpawned(obstacles, tuning)).toHaveLength(0);
  });
});

describe('US2 可复现性', () => {
  it('相同随机源产出相同序列', () => {
    const a = runSegment(7);
    const b = runSegment(7);
    expect(a.map((o) => `${o.type}:${Math.round(o.x)}`)).toEqual(
      b.map((o) => `${o.type}:${Math.round(o.x)}`),
    );
  });

  it('不同随机源产出不同序列', () => {
    const a = runSegment(7);
    const b = runSegment(8);
    const sa = a.map((o) => `${o.type}:${Math.round(o.x)}`).join('|');
    const sb = b.map((o) => `${o.type}:${Math.round(o.x)}`).join('|');
    expect(sa).not.toBe(sb);
  });
});
