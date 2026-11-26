/**
 * 计分与最高分（Contract: contracts/core-modules.md §4，T040/T042）
 *
 * 纯函数，不依赖平台 API；最高分通过适配层读写，异常时回退 0。
 */

import { tuning as defaultTuning } from '../config/tuning.js';

export const BEST_SCORE_KEY = 'best_score';

/**
 * 距离分 + 金币分 + 踩杀分（FR-020）。
 * @param {{ distance?:number, coins?:number, stomps?:number }} run
 * @param {typeof defaultTuning} [t]
 * @returns {{ distanceScore:number, coinScore:number, stompScore:number, total:number }}
 */
export function calculateScore({ distance = 0, coins = 0, stomps = 0 }, t = defaultTuning) {
  const distanceScore = Math.floor(Math.max(0, distance) / t.pixelsPerMeter);
  const coinScore = Math.max(0, coins) * t.coinScore;
  const stompScore = Math.max(0, stomps) * t.stompScore;
  return {
    distanceScore,
    coinScore,
    stompScore,
    total: distanceScore + coinScore + stompScore,
  };
}

/**
 * 读取历史最高分；存储损坏或读取抛错时按 0 处理（FR-023）。
 * @param {{ getStorage: (key:string) => string|null }} adapter
 */
export function readBestScore(adapter) {
  try {
    const raw = adapter.getStorage(BEST_SCORE_KEY);
    const n = parseInt(raw ?? '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch (err) {
    return 0;
  }
}

/**
 * 写入历史最高分；写入失败不阻断游戏。
 * @returns {number} 实际写入的分数
 */
export function saveBestScore(adapter, score) {
  const value = Math.max(0, Math.floor(Number(score) || 0));
  try {
    adapter.setStorage(BEST_SCORE_KEY, value);
  } catch (err) {
    // 存储失败不阻断游戏
  }
  return value;
}
