/**
 * Canvas 渲染骨架
 * 逻辑分辨率固定 720×1280，按画布物理像素等比缩放并居中（FR-033 安全区按其换算）。
 */

export const LOGICAL_W = 720;
export const LOGICAL_H = 1280;

export class Renderer {
  /**
   * @param {{ width:number, height:number, getContext:Function }} canvas
   * @param {import('../platform/adapter.js').SystemInfo} systemInfo
   */
  constructor(canvas, systemInfo) {
    this.canvas = canvas;
    // 抖音环境新建画布不会自动套用屏幕尺寸，这里统一按物理像素设置
    const dpr = systemInfo.pixelRatio || 1;
    canvas.width = Math.round((systemInfo.screenWidth || canvas.width) * dpr);
    canvas.height = Math.round((systemInfo.screenHeight || canvas.height) * dpr);
    this.ctx = canvas.getContext('2d');
    this.applySystemInfo(systemInfo);
  }

  applySystemInfo(systemInfo) {
    this.info = systemInfo;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    this.scale = Math.min(cw / LOGICAL_W, ch / LOGICAL_H);
    this.ox = (cw - LOGICAL_W * this.scale) / 2;
    this.oy = (ch - LOGICAL_H * this.scale) / 2;

    // 安全区（CSS 像素）换算为逻辑像素
    const h = systemInfo.screenHeight || ch;
    const s = systemInfo.safeArea;
    this.safeTop = s ? (s.top / h) * LOGICAL_H : 0;
    this.safeBottom = s ? ((h - s.bottom) / h) * LOGICAL_H : 0;
  }

  /** 开始一帧：清屏并把坐标系变换到 720×1280 逻辑坐标 */
  begin(clearColor = '#120c1f') {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = clearColor;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    ctx.imageSmoothingEnabled = false;
  }

  end() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /**
   * 触点坐标（CSS 像素）→ 720×1280 逻辑坐标。
   * 抖音画布没有 DOM rect，用 systemInfo 的屏幕尺寸换算。
   */
  toLogical(clientX, clientY) {
    const rect =
      typeof this.canvas.getBoundingClientRect === 'function'
        ? this.canvas.getBoundingClientRect()
        : null;
    const cssW = rect && rect.width ? rect.width : this.info.screenWidth || this.canvas.width;
    const cssH = rect && rect.height ? rect.height : this.info.screenHeight || this.canvas.height;
    const px = (clientX - (rect ? rect.left : 0)) * (this.canvas.width / cssW);
    const py = (clientY - (rect ? rect.top : 0)) * (this.canvas.height / cssH);
    return { x: (px - this.ox) / this.scale, y: (py - this.oy) / this.scale };
  }

  rect(x, y, w, h, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  circle(x, y, r, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  text(str, x, y, { size = 32, color = '#FFF4DC', align = 'left', baseline = 'alphabetic', weight = 'bold' } = {}) {
    const ctx = this.ctx;
    ctx.font = `${weight} ${size}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(str, x, y);
  }
}
