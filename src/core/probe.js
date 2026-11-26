/**
 * 只读运行时状态探针（Contract: contracts/state-probe.md，Constitution V）
 * 返回冻结的纯对象，调用方无法修改内部状态。
 */

/**
 * @param {() => { score:number, onGround:boolean, vy:number, fps:number, mode:string, worldX:number, speed:number, coins:number, stomps:number, bestScore:number }} read
 */
export function createProbe(read) {
  return function getProbe() {
    const s = read();
    return Object.freeze({
      score: s.score,
      onGround: s.onGround,
      vy: s.vy,
      fps: Math.round(s.fps * 10) / 10,
      mode: s.mode,
      worldX: Math.round(s.worldX),
      speed: Math.round(s.speed),
      coins: s.coins,
      stomps: s.stomps,
      bestScore: s.bestScore,
    });
  };
}
