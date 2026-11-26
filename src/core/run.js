/**
 * 单局运行状态（Data Model §5 RunRecord + §8 GameState）
 *
 * 与状态机解耦：状态机只管页面，本模块只管一局内的数值与实体列表。
 * 重置必须通过 resetRun，确保不残留上一局数据（FR-027）。
 */

import { resetPlayer } from '../entities/player.js';

export function createRun(tuning) {
  return {
    worldX: 0,
    speed: tuning.runSpeedStart,
    score: 0,
    coins: 0,
    stomps: 0,
    distanceScore: 0,
    coinScore: 0,
    stompScore: 0,
    bestScore: 0,
    newRecord: false,
    endReason: null,
    failTimer: 0,
    obstacles: [],
    coinList: [],
  };
}

/**
 * 清空一局状态并复位角色。
 * 不生成新障碍，也不改动 bestScore；新场景由调用方补充。
 * @param {ReturnType<typeof createRun>} run
 * @param {{ tuning:any, player:any, groundY:number }} ctx
 */
export function resetRun(run, { tuning, player, groundY }) {
  run.worldX = 0;
  run.speed = tuning.runSpeedStart;
  run.score = 0;
  run.coins = 0;
  run.stomps = 0;
  run.distanceScore = 0;
  run.coinScore = 0;
  run.stompScore = 0;
  run.newRecord = false;
  run.endReason = null;
  run.failTimer = 0;
  run.obstacles.length = 0;
  run.coinList.length = 0;
  resetPlayer(player, groundY);
  return run;
}

/** 原地压缩数组，避免每帧 filter 产生新数组 */
export function compactInPlace(list, keep) {
  let w = 0;
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (keep(item)) {
      list[w] = item;
      w += 1;
    }
  }
  list.length = w;
}
