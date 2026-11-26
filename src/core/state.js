/**
 * 游戏状态机（Contract: contracts/game-state.md）
 * 所有页面迁移必须经 dispatch(event) 触发，禁止直接改 mode。
 */

export const GameMode = Object.freeze({
  SPLASH: 'splash',
  TUTORIAL: 'tutorial',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAMEOVER: 'gameover',
});

export class GameStateMachine {
  constructor(initial = GameMode.SPLASH) {
    this.state = initial;
    this.transitions = [];
    this.listeners = [];
  }

  /**
   * @param {{ from: string|string[], to: string, event: string, guard?: (ctx: any) => boolean, action?: (ctx: any) => void }} t
   */
  add(t) {
    this.transitions.push(t);
    return this;
  }

  /** 注册 v0.0.1 的全部合法迁移 */
  defineDefault() {
    this.add({
      from: GameMode.SPLASH,
      to: GameMode.TUTORIAL,
      event: 'start',
      guard: (ctx) => ctx && ctx.seenTutorial === false,
    });
    this.add({ from: GameMode.SPLASH, to: GameMode.PLAYING, event: 'start' });
    this.add({ from: GameMode.TUTORIAL, to: GameMode.PLAYING, event: 'tutorialEnd' });
    this.add({ from: GameMode.TUTORIAL, to: GameMode.PLAYING, event: 'skipTutorial' });
    this.add({ from: GameMode.PLAYING, to: GameMode.GAMEOVER, event: 'die' });
    this.add({ from: GameMode.PLAYING, to: GameMode.PAUSED, event: 'hide' });
    this.add({ from: GameMode.PLAYING, to: GameMode.PAUSED, event: 'pause' });
    this.add({ from: GameMode.PAUSED, to: GameMode.PLAYING, event: 'resume' });
    this.add({ from: GameMode.GAMEOVER, to: GameMode.PLAYING, event: 'restart' });
    this.add({ from: GameMode.GAMEOVER, to: GameMode.SPLASH, event: 'home' });
    return this;
  }

  /**
   * @param {string} event
   * @param {any} [ctx]
   * @returns {boolean} 是否发生迁移
   */
  dispatch(event, ctx) {
    for (const t of this.transitions) {
      const froms = Array.isArray(t.from) ? t.from : [t.from];
      if (!froms.includes(this.state)) continue;
      if (t.event !== event) continue;
      if (t.guard && !t.guard(ctx)) continue;
      const prev = this.state;
      this.state = t.to;
      if (t.action) t.action(ctx);
      for (const cb of this.listeners) cb(prev, this.state, event);
      return true;
    }
    return false;
  }

  onTransition(cb) {
    this.listeners.push(cb);
  }
}
