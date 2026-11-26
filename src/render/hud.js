/**
 * 游戏内 HUD（T041）：左上分数、右上金币，均按 safeArea 顶部偏移。
 */

import { LOGICAL_W } from './renderer.js';

/** 游戏内暂停按钮命中区域（右上角金币下方） */
export function getPauseButton(r) {
  return { x: LOGICAL_W - 84, y: r.safeTop + 96, w: 56, h: 56 };
}

/** 绘制暂停按钮 */
export function drawPauseButton(r) {
  const b = getPauseButton(r);
  r.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4, '#241A2E');
  r.rect(b.x, b.y, b.w, b.h, 'rgba(36,26,46,.82)');
  r.rect(b.x + 18, b.y + 16, 7, 24, '#FFF4DC');
  r.rect(b.x + 31, b.y + 16, 7, 24, '#FFF4DC');
}

/**
 * @param {import('./renderer.js').Renderer} r
 * @param {{ score:number, coins:number }} run
 */
export function drawHud(r, run) {
  const top = r.safeTop + 26;

  r.text('SCORE', 30, top + 18, {
    size: 20,
    color: '#FFF4DC',
    weight: 'bold',
  });
  r.text(String(run.score), 30, top + 70, {
    size: 48,
    color: '#FFF4DC',
    weight: 'bold',
  });

  // 右上金币：圆形图标 + 数量
  const cx = LOGICAL_W - 118;
  r.circle(cx, top + 34, 16, '#FFC940');
  r.circle(cx, top + 34, 8, '#FFF0A8');
  r.text(String(run.coins), LOGICAL_W - 34, top + 50, {
    size: 36,
    align: 'right',
    color: '#FFF4DC',
  });
}
