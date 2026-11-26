/**
 * 障碍图案模板（T033）
 *
 * 关卡由「图案」组合而成，而非纯随机散落（FR-016）。
 * 每个图案必须满足可解性：所需跳高 ≤ 最大跳高 80%，所需跨度 ≤ 最大跳距 70%（FR-017）。
 *
 * 字段：
 * - dx     相对图案起点的水平偏移
 * - w/h    尺寸（缺省取实体默认值）
 * - vx     移动障碍自身向左速度
 * - span   图案自身跨度（最后一个障碍右边缘）
 * - gapAfter 与下一个图案的最小间距
 * - coins  { dx, dy }，dy 为距地面的高度
 */

export const PATTERNS = [
  // ── 难度 1：单障碍，0–150 米 ──
  {
    id: 'd1-wall-low',
    difficulty: 1,
    span: 64,
    gapAfter: 260,
    obstacles: [{ type: 'wall', dx: 0, w: 64, h: 64 }],
    coins: [{ dx: -70, dy: 150 }],
  },
  {
    id: 'd1-wall-mid',
    difficulty: 1,
    span: 64,
    gapAfter: 280,
    obstacles: [{ type: 'wall', dx: 0, w: 64, h: 96 }],
    coins: [],
  },
  {
    id: 'd1-gap-small',
    difficulty: 1,
    span: 110,
    gapAfter: 300,
    obstacles: [{ type: 'gap', dx: 0, w: 110 }],
    coins: [{ dx: 55, dy: 175 }],
  },
  {
    id: 'd1-fireball',
    difficulty: 1,
    span: 52,
    gapAfter: 300,
    obstacles: [{ type: 'fireball', dx: 0, w: 52, h: 52, vx: 70 }],
    coins: [],
  },

  // ── 难度 2：双障碍，150–400 米 ──
  {
    id: 'd2-wall-wall',
    difficulty: 2,
    span: 314,
    gapAfter: 320,
    obstacles: [
      { type: 'wall', dx: 0, w: 64, h: 64 },
      { type: 'wall', dx: 250, w: 64, h: 64 },
    ],
    coins: [{ dx: 157, dy: 180 }],
  },
  {
    id: 'd2-gap-wall',
    difficulty: 2,
    span: 294,
    gapAfter: 320,
    obstacles: [
      { type: 'gap', dx: 0, w: 110 },
      { type: 'wall', dx: 230, w: 64, h: 64 },
    ],
    coins: [{ dx: 60, dy: 185 }],
  },
  {
    id: 'd2-fireball-gap',
    difficulty: 2,
    span: 272,
    gapAfter: 340,
    obstacles: [
      { type: 'fireball', dx: 0, w: 52, h: 52, vx: 70 },
      { type: 'gap', dx: 220, w: 110 },
    ],
    coins: [{ dx: 265, dy: 190 }],
  },

  // ── 难度 3：固定 + 移动混合，400 米后 ──
  {
    id: 'd3-turtle',
    difficulty: 3,
    span: 64,
    gapAfter: 320,
    obstacles: [{ type: 'turtle', dx: 0, w: 64, h: 48, vx: 55 }],
    coins: [],
  },
  {
    id: 'd3-turtle-wall',
    difficulty: 3,
    span: 294,
    gapAfter: 340,
    obstacles: [
      { type: 'turtle', dx: 0, w: 64, h: 48, vx: 55 },
      { type: 'wall', dx: 230, w: 64, h: 96 },
    ],
    coins: [{ dx: 150, dy: 170 }],
  },
  {
    id: 'd3-fireball-turtle',
    difficulty: 3,
    span: 292,
    gapAfter: 360,
    obstacles: [
      { type: 'fireball', dx: 0, w: 52, h: 52, vx: 70 },
      { type: 'turtle', dx: 240, w: 64, h: 48, vx: 55 },
    ],
    coins: [{ dx: 150, dy: 200 }],
  },
];
