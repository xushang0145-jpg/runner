/**
 * 平台适配层接口契约（Contract: contracts/platform-adapter.md）
 *
 * 核心逻辑只依赖本接口，不直接引用 tt 或 DOM。
 */

/**
 * @typedef {Object} SafeArea
 * @property {number} top
 * @property {number} bottom
 * @property {number} left
 * @property {number} right
 * @property {number} width
 * @property {number} height
 */

/**
 * @typedef {Object} SystemInfo
 * @property {number} screenWidth   CSS 像素
 * @property {number} screenHeight  CSS 像素
 * @property {number} pixelRatio
 * @property {SafeArea} safeArea
 */

/**
 * @typedef {Object} ShareOptions
 * @property {string} title
 * @property {string} [imageUrl]
 * @property {string} [query]
 */

export class PlatformAdapter {
  /** @returns {SystemInfo} */
  getSystemInfo() {
    throw new Error('not implemented');
  }

  /** @returns {{ width: number, height: number, getContext: Function }} */
  createCanvas() {
    throw new Error('not implemented');
  }

  onTouchStart() {}
  onTouchEnd() {}
  onTouchCancel() {}
  onResize() {}

  /** @param {string} key @returns {string|null} */
  getStorage() {
    return null;
  }

  setStorage() {}

  playSound() {}
  playMusic() {}
  stopMusic() {}
  setMute() {}

  vibrateShort() {}

  /** @param {ShareOptions} options */
  shareAppMessage() {}

  onShow() {}
  onHide() {}
}
