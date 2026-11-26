import { PlatformAdapter } from './adapter.js';

/**
 * 抖音小游戏平台实现。
 * 仅在存在全局 tt 时使用；核心逻辑不直接引用本文件以外的 tt。
 */
export class TTAdapter extends PlatformAdapter {
  constructor() {
    super();
    this.tt = globalThis.tt;
    if (!this.tt) throw new Error('tt 全局对象不存在，非抖音环境');
    this._audio = new Map();
    this._muted = false;
  }

  getSystemInfo() {
    const info = this.tt.getSystemInfoSync();
    const safe = info.safeArea || {
      top: 0,
      bottom: info.screenHeight,
      left: 0,
      right: info.screenWidth,
      width: info.screenWidth,
      height: info.screenHeight,
    };
    return {
      screenWidth: info.screenWidth,
      screenHeight: info.screenHeight,
      pixelRatio: info.pixelRatio || 1,
      safeArea: {
        top: safe.top,
        bottom: safe.bottom,
        left: safe.left,
        right: safe.right,
        width: safe.width ?? safe.right - safe.left,
        height: safe.height ?? safe.bottom - safe.top,
      },
    };
  }

  createCanvas() {
    return this.tt.createCanvas();
  }

  onTouchStart(cb) {
    this.tt.onTouchStart((e) => cb(this._point(e)));
  }

  onTouchEnd(cb) {
    this.tt.onTouchEnd(() => cb());
  }

  onTouchCancel(cb) {
    const fn = this.tt.onTouchCancel;
    if (typeof fn === 'function') this.tt.onTouchCancel(() => cb());
  }

  onResize() {
    // 抖音小游戏竖屏锁定，无需响应窗口变化
  }

  _point(e) {
    const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
    return t ? { x: t.clientX ?? t.pageX ?? 0, y: t.clientY ?? t.pageY ?? 0 } : { x: 0, y: 0 };
  }

  getStorage(key) {
    try {
      const v = this.tt.getStorageSync(key);
      return v === undefined || v === '' ? null : String(v);
    } catch (err) {
      return null;
    }
  }

  setStorage(key, value) {
    try {
      this.tt.setStorageSync(key, String(value));
    } catch (err) {
      // 存储失败不阻断游戏
    }
  }

  playSound(name) {
    if (this._muted) return;
    // v0.0.1 无外部音频素材：占位实现，v0.1 接入 assets/audio 后替换
    const path = `assets/audio/${name}.mp3`;
    let ctx = this._audio.get(name);
    if (!ctx) {
      try {
        ctx = this.tt.createInnerAudioContext();
        ctx.src = path;
        this._audio.set(name, ctx);
      } catch (err) {
        return;
      }
    }
    try {
      ctx.stop();
      ctx.play();
    } catch (err) {
      // 素材缺失时静默
    }
  }

  playMusic(name) {
    if (this._muted) return;
    let ctx = this._audio.get('__bgm__');
    if (!ctx) {
      try {
        ctx = this.tt.createInnerAudioContext();
        ctx.src = `assets/audio/${name}.mp3`;
        ctx.loop = true;
        this._audio.set('__bgm__', ctx);
      } catch (err) {
        return;
      }
    }
    try {
      ctx.play();
    } catch (err) {
      // 素材缺失时静默
    }
  }

  stopMusic() {
    const ctx = this._audio.get('__bgm__');
    if (ctx) {
      try {
        ctx.pause();
      } catch (err) {
        // ignore
      }
    }
  }

  setMute(muted) {
    this._muted = !!muted;
    if (this._muted) this.stopMusic();
  }

  vibrateShort() {
    try {
      this.tt.vibrateShort({ type: 'light' });
    } catch (err) {
      // 设备不支持时静默
    }
  }

  shareAppMessage(options) {
    try {
      this.tt.shareAppMessage({ title: options.title, query: options.query });
    } catch (err) {
      // 分享失败不影响游戏状态
    }
  }

  onShow(cb) {
    this.tt.onShow(() => cb());
  }

  onHide(cb) {
    this.tt.onHide(() => cb());
  }
}
