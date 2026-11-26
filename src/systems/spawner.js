/**
 * 障碍生成器（Contract: contracts/core-modules.md §3，T034）
 *
 * 按距离选择难度池抽取图案，拼接成无限关卡。
 * 随机源可注入，测试可复现。
 */

import { PATTERNS } from '../config/patterns.js';
import { createObstacle } from '../entities/obstacle.js';

/** 难度分段（FR-018）：0–150m 单障碍，150–400m 双障碍，400m+ 混合 */
export function difficultyFor(distancePx) {
  const meters = distancePx / 10;
  if (meters < 150) return 1;
  if (meters < 400) return 2;
  return 3;
}

/**
 * 校验单个图案是否满足可解性约束（FR-017）。
 * @returns {{ ok: boolean, problems: string[] }}
 */
export function validatePattern(pattern, tuning) {
  const maxHeight = tuning.maxJumpHeight * tuning.obstacleHeightRatio;
  const maxSpan = tuning.maxJumpDistance * tuning.obstacleGapRatio;
  const problems = [];

  for (const o of pattern.obstacles) {
    if (o.type === 'wall' && (o.h ?? 96) > maxHeight) {
      problems.push(`${pattern.id}: 墙体高 ${o.h} 超过上限 ${maxHeight.toFixed(1)}`);
    }
    if (o.type === 'gap' && (o.w ?? 0) > maxSpan) {
      problems.push(`${pattern.id}: 沟壑宽 ${o.w} 超过上限 ${maxSpan.toFixed(1)}`);
    }
  }

  // 图案内部不得水平重叠
  const solid = pattern.obstacles.filter((o) => o.type !== 'gap').sort((a, b) => a.dx - b.dx);
  for (let i = 1; i < solid.length; i++) {
    const prev = solid[i - 1];
    const prevRight = prev.dx + (prev.w ?? 64);
    if (prevRight > solid[i].dx) {
      problems.push(`${pattern.id}: 障碍水平重叠（${prev.type} 与 ${solid[i].type}）`);
    }
  }

  return { ok: problems.length === 0, problems };
}

/**
 * 校验已生成的一批障碍（T029）：
 * 无水平重叠、沟壑不超上限。
 */
export function validateSpawned(list, tuning) {
  const problems = [];
  const maxSpan = tuning.maxJumpDistance * tuning.obstacleGapRatio;

  for (const o of list) {
    if (o.type === 'gap' && o.w > maxSpan) {
      problems.push({ reason: 'gap-too-wide', id: o.id, w: o.w });
    }
  }

  const solid = list.filter((o) => o.type !== 'gap').sort((a, b) => a.x - b.x);
  for (let i = 1; i < solid.length; i++) {
    const prev = solid[i - 1];
    if (prev.x + prev.w > solid[i].x + 0.001) {
      problems.push({ reason: 'overlap', a: prev.id, b: solid[i].id });
    }
  }

  return problems;
}

let coinSeq = 0;

/**
 * @param {{ tuning: any, patterns?: any[], groundY: number }} opts
 */
export function createSpawner({ tuning, patterns = PATTERNS, groundY }) {
  const LEAD = 1400;
  let cursor = 900;

  return {
    reset(startX = 900) {
      cursor = startX;
    },
    get cursor() {
      return cursor;
    },
    /**
     * 生成本帧需要补充的障碍与金币。
     * @param {number} worldX 当前相机世界偏移
     * @param {() => number} random 随机源（0–1）
     * @returns {{ obstacles: any[], coins: any[] }}
     */
    fill(worldX, random = Math.random) {
      const obstacles = [];
      const coins = [];

      let guard = 0;
      while (cursor < worldX + LEAD && guard < 64) {
        guard += 1;
        const difficulty = difficultyFor(cursor);
        const pool = patterns.filter(
          (p) => p.difficulty === difficulty && validatePattern(p, tuning).ok,
        );
        // 兜底：难度池为空时退回单障碍，避免生成中断
        const usable = pool.length > 0 ? pool : patterns.filter((p) => p.difficulty === 1);
        const pick = usable[Math.min(usable.length - 1, Math.floor(random() * usable.length))];

        for (const o of pick.obstacles) {
          obstacles.push(
            createObstacle(o.type, cursor + o.dx, {
              w: o.w,
              h: o.h,
              vx: o.vx,
              groundY,
            }),
          );
        }
        for (const c of pick.coins || []) {
          coinSeq += 1;
          coins.push({
            id: `coin-${coinSeq}`,
            type: 'coin',
            x: cursor + c.dx,
            y: groundY - c.dy,
            taken: false,
          });
        }

        cursor += pick.span + pick.gapAfter;
      }

      return { obstacles, coins };
    },
  };
}
