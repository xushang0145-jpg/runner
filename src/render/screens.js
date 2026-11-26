/**
 * 页面层（T047–T050）：启动页、首次引导、暂停态、结束页。
 * 所有点击区域集中在本文件，绘制与命中检测共用同一份布局，避免错位。
 */

import { LOGICAL_W, LOGICAL_H } from './renderer.js';

const INK = '#241A2E';
const CREAM = '#FFF4DC';
const GOLD = '#FFC940';
const RED = '#E5484D';
const TEAL = '#2BB3A3';
const LAVENDER = '#C9B8E8';

/**
 * 各页面可点击区域（逻辑坐标 720×1280）。
 * @returns {Record<string, Record<string, {x:number,y:number,w:number,h:number,action:string}>>}
 */
export function getLayout() {
  return {
    splash: {
      start: { x: 170, y: 760, w: 380, h: 104, action: 'start' },
      mute: { x: 235, y: 900, w: 250, h: 64, action: 'toggleMute' },
    },
    tutorial: {
      skip: { x: 0, y: 0, w: LOGICAL_W, h: LOGICAL_H, action: 'skipTutorial' },
    },
    pause: {
      resume: { x: 210, y: 660, w: 300, h: 96, action: 'resume' },
    },
    gameover: {
      restart: { x: 195, y: 700, w: 330, h: 92, action: 'restart' },
      share: { x: 195, y: 812, w: 330, h: 80, action: 'share' },
      home: { x: 240, y: 920, w: 240, h: 52, action: 'home' },
    },
  };
}

/**
 * @param {Record<string, {x:number,y:number,w:number,h:number,action:string}>} buttons
 * @param {number} x 逻辑坐标
 * @param {number} y 逻辑坐标
 * @returns {string|null} 命中按钮的 action
 */
export function hitTest(buttons, x, y) {
  for (const key of Object.keys(buttons)) {
    const b = buttons[key];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.action;
  }
  return null;
}

function button(r, b, label, { ghost = false, size = 32 } = {}) {
  r.rect(b.x - 3, b.y - 3, b.w + 6, b.h + 6, INK);
  r.rect(b.x, b.y + 8, b.w, b.h, 'rgba(18,12,31,.45)');
  r.rect(b.x, b.y, b.w, b.h, ghost ? '#2C2044' : GOLD);
  r.text(label, b.x + b.w / 2, b.y + b.h / 2 + size * 0.36, {
    size,
    align: 'center',
    color: ghost ? CREAM : INK,
    weight: 'bold',
  });
}

function card(r, x, y, w, h) {
  r.rect(x + 8, y + 8, w, h, 'rgba(0,0,0,.35)');
  r.rect(x - 3, y - 3, w + 6, h + 6, INK);
  r.rect(x, y, w, h, CREAM);
}

/** 启动页（T047） */
export function drawSplash(r, { bestScore = 0, muted = false } = {}) {
  const top = r.safeTop;
  const layout = getLayout().splash;

  r.rect(0, 0, LOGICAL_W, LOGICAL_H, INK);
  r.circle(96, top + 180, 86, 'rgba(255,201,64,.10)');
  r.circle(LOGICAL_W - 70, top + 300, 120, 'rgba(43,179,163,.10)');
  r.rect(0, 1120, LOGICAL_W, 160, '#C86B2E');
  r.rect(0, 1120, LOGICAL_W, 12, '#52A447');

  r.text('跳跳', LOGICAL_W / 2, top + 300, {
    size: 92,
    align: 'center',
    color: GOLD,
  });
  r.text('大冒险', LOGICAL_W / 2, top + 412, {
    size: 92,
    align: 'center',
    color: RED,
  });
  r.text('单键跳跃 · 无限奔跑', LOGICAL_W / 2, top + 492, {
    size: 26,
    align: 'center',
    color: LAVENDER,
    weight: 'normal',
  });
  r.text(`最高分  ${bestScore}`, LOGICAL_W / 2, top + 590, {
    size: 34,
    align: 'center',
    color: CREAM,
  });

  button(r, layout.start, '开始冒险', { size: 36 });
  button(r, layout.mute, muted ? '音效 OFF' : '音效 ON', { ghost: true, size: 24 });
}

/** 首次引导（T048），remaining 单位秒 */
export function drawTutorial(r, { remaining = 3, total = 3 } = {}) {
  r.rect(0, 0, LOGICAL_W, LOGICAL_H, 'rgba(18,12,31,.82)');

  const x = 150;
  const y = 360;
  const w = 420;
  const h = 440;
  card(r, x, y, w, h);

  r.text('按住屏幕跳跃', x + 28, y + 66, { size: 36, color: INK });
  r.text('按得越久，跳得越高；', x + 28, y + 116, {
    size: 23,
    color: '#5A4A6B',
    weight: 'normal',
  });
  r.text('空中不能再次起跳。', x + 28, y + 154, {
    size: 23,
    color: '#5A4A6B',
    weight: 'normal',
  });

  // 短按/长按示意
  r.rect(x + 28, y + 270, 360, 4, INK);
  r.rect(x + 52, y + 246, 20, 24, TEAL);
  r.text('短按 · 小跳', x + 84, y + 226, { size: 20, color: TEAL, weight: 'normal' });
  r.rect(x + 246, y + 176, 20, 24, RED);
  r.text('长按 · 大跳', x + 272, y + 196, { size: 20, color: RED, weight: 'normal' });

  // 倒计时进度条
  const barW = 360;
  r.rect(x + 28, y + 316, barW, 12, '#E4D7C8');
  const ratio = Math.max(0, Math.min(1, remaining / total));
  r.rect(x + 28, y + 316, barW * ratio, 12, TEAL);

  r.text('3 秒后自动开始 · 点击跳过', x + w / 2, y + 376, {
    size: 20,
    align: 'center',
    color: '#7B6A8F',
    weight: 'normal',
  });
}

/** 暂停态（T049） */
export function drawPause(r) {
  const layout = getLayout().pause;
  r.rect(0, 0, LOGICAL_W, LOGICAL_H, 'rgba(18,12,31,.86)');
  r.text('已暂停', LOGICAL_W / 2, 500, { size: 56, align: 'center', color: CREAM });
  r.text('游戏已暂停，点击继续恢复', LOGICAL_W / 2, 552, {
    size: 24,
    align: 'center',
    color: LAVENDER,
    weight: 'normal',
  });
  button(r, layout.resume, '点击继续', { size: 34 });
}

/** 结束页（T050），含新纪录标记 */
export function drawGameOver(r, state) {
  const layout = getLayout().gameover;
  const { score, coins, stomps, bestScore, endReason, newRecord } = state;

  r.rect(0, 0, LOGICAL_W, LOGICAL_H, 'rgba(18,12,31,.9)');
  card(r, 150, 300, 420, 680);

  if (newRecord) {
    r.rect(430, 286, 140, 34, RED);
    r.text('NEW RECORD', 500, 311, {
      size: 19,
      align: 'center',
      color: '#FFFFFF',
    });
  }

  r.text(endReason === 'fall' ? '坠落沟壑' : '撞击障碍', LOGICAL_W / 2, 366, {
    size: 24,
    align: 'center',
    color: '#8A7599',
    weight: 'normal',
  });
  r.text(String(score), LOGICAL_W / 2, 464, {
    size: 92,
    align: 'center',
    color: INK,
  });
  r.text('本局得分', LOGICAL_W / 2, 500, {
    size: 20,
    align: 'center',
    color: '#8A7599',
    weight: 'normal',
  });

  r.rect(180, 534, 360, 2, '#D9C9B6');
  const cells = [
    { label: '金币', value: coins },
    { label: '踩杀', value: stomps },
    { label: '最高分', value: bestScore },
  ];
  cells.forEach((c, i) => {
    const cx = LOGICAL_W / 2 + (i - 1) * 120;
    r.text(c.label, cx, 576, {
      size: 18,
      align: 'center',
      color: '#8A7599',
      weight: 'normal',
    });
    r.text(String(c.value), cx, 620, {
      size: 32,
      align: 'center',
      color: INK,
    });
  });

  button(r, layout.restart, '再来一局', { size: 34 });
  button(r, layout.share, '分享成绩', { ghost: true, size: 26 });
  r.text('返回首页', LOGICAL_W / 2, layout.home.y + 36, {
    size: 22,
    align: 'center',
    color: '#6B5A7F',
    weight: 'normal',
  });
}
