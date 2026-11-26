import { PlatformAdapter } from './adapter.js';

/**
 * 浏览器桩实现：供本地调试与自动化使用。
 * 接口签名与 TTAdapter 完全一致。
 */
export class WebStub extends PlatformAdapter {
  constructor() {
    super();
    this._muted = false;
    this._actx = null;
    this._resizeCbs = [];
    const canvas = document.getElementById('game') || document.querySelector('canvas');
    if (!canvas) throw new Error('浏览器环境缺少 <canvas id="game">');
    this.canvas = canvas;
    this._fit();
    window.addEventListener('resize', () => {
      this._fit();
      for (const cb of this._resizeCbs) cb();
    });
  }

  _fit() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  getSystemInfo() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
      screenWidth: w,
      screenHeight: h,
      pixelRatio: window.devicePixelRatio || 1,
      // 浏览器无安全区，给顶部状态条留出保守余量
      safeArea: { top: 0, bottom: h, left: 0, right: w, width: w, height: h },
    };
  }

  createCanvas() {
    return this.canvas;
  }

  onTouchStart(cb) {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cb({ x: e.clientX, y: e.clientY });
    });
  }

  onTouchEnd(cb) {
    this.canvas.addEventListener('pointerup', (e) => {
      e.preventDefault();
      cb();
    });
    this.canvas.addEventListener('pointercancel', () => cb());
    this.canvas.addEventListener('pointerleave', () => cb());
  }

  onTouchCancel(cb) {
    this.canvas.addEventListener('pointercancel', () => cb());
  }

  onResize(cb) {
    this._resizeCbs.push(cb);
  }

  getStorage(key) {
    try {
      const v = window.localStorage.getItem(key);
      return v === null ? null : v;
    } catch (err) {
      return null;
    }
  }

  setStorage(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (err) {
      // ignore
    }
  }

  _beep(freq, dur, type = 'square', vol = 0.05) {
    if (this._muted) return;
    try {
      if (!this._actx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this._actx = new Ctx();
      }
      const o = this._actx.createOscillator();
      const g = this._actx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = vol;
      o.connect(g);
      g.connect(this._actx.destination);
      const now = this._actx.currentTime;
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.start(now);
      o.stop(now + dur);
    } catch (err) {
      // 音频不可用时静默
    }
  }

  playSound(name) {
    const table = {
      jump: [520, 0.09],
      land: [300, 0.05],
      coin: [980, 0.07],
      stomp: [760, 0.1],
      fail: [140, 0.35, 'sawtooth', 0.07],
    };
    const cfg = table[name];
    if (cfg) this._beep(cfg[0], cfg[1], cfg[2], cfg[3]);
  }

  playMusic(name) {
    // v0.0.1 占位 BGM：用 WebAudio 循环合成音，不依赖外部素材
    if (this._muted || this._bgmTimer) return;
    const notes = [392, 523, 659, 523, 440, 587, 698, 587];
    let i = 0;
    const tick = () => {
      if (this._muted) return;
      this._beep(notes[i % notes.length], 0.18, 'triangle', 0.02);
      i += 1;
    };
    tick();
    this._bgmTimer = setInterval(tick, 260);
  }

  stopMusic() {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  setMute(muted) {
    this._muted = !!muted;
    if (this._muted) this.stopMusic();
  }

  vibrateShort() {
    try {
      if (navigator.vibrate) navigator.vibrate(20);
    } catch (err) {
      // ignore
    }
  }

  shareAppMessage(options) {
    // 浏览器无平台分享面板，输出到控制台供调试
    console.log('[share]', options.title);
  }

  onShow(cb) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) cb();
    });
  }

  onHide(cb) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cb();
    });
  }
}
