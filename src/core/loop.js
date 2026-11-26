/**
 * 固定步长游戏循环（Contract: contracts/core-modules.md §5）
 * 逻辑以 1/60 秒固定步长推进，渲染带插值，保证帧率无关的手感一致（FR-034）。
 */
export class GameLoop {
  /**
   * @param {{ update: (dt: number) => void, render: (alpha: number) => void, fixedStep?: number, maxFrame?: number }} opts
   */
  constructor({ update, render, fixedStep = 1 / 60, maxFrame = 0.05 }) {
    this.update = update;
    this.render = render;
    this.fixedStep = fixedStep;
    this.maxFrame = maxFrame;
    this.acc = 0;
    this.last = 0;
    this.running = false;
    this.fps = 60;
    this._raf = null;
    this._fpsFrames = 0;
    this._fpsTime = 0;
    this._frame = this._frame.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.acc = 0;
    this.last = now();
    this._raf = raf(this._frame);
  }

  stop() {
    this.running = false;
    if (this._raf !== null) caf(this._raf);
    this._raf = null;
  }

  _frame() {
    if (!this.running) return;
    const t = now();
    let dt = (t - this.last) / 1000;
    this.last = t;
    // 单帧上限防止切后台回来后一次性补算
    if (dt > this.maxFrame) dt = this.maxFrame;
    if (dt < 0) dt = 0;

    this.acc += dt;
    let guard = 0;
    while (this.acc >= this.fixedStep && guard < 5) {
      this.update(this.fixedStep);
      this.acc -= this.fixedStep;
      guard += 1;
    }

    this.render(this.acc / this.fixedStep);

    this._fpsFrames += 1;
    this._fpsTime += dt;
    if (this._fpsTime >= 0.5) {
      this.fps = this._fpsFrames / this._fpsTime;
      this._fpsFrames = 0;
      this._fpsTime = 0;
    }

    this._raf = raf(this._frame);
  }
}

function now() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

function raf(cb) {
  if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(cb);
  return setTimeout(() => cb(now()), 16);
}

function caf(id) {
  if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
  else clearTimeout(id);
}
