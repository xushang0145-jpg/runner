# Platform Adapter Contract

**模块**: `src/platform/`

**目的**: 封装抖音小游戏平台能力，使核心逻辑可在非抖音环境（Node/Web）中运行与测试。

---

## 接口定义

```javascript
/**
 * @typedef {Object} SafeArea
 * @property {number} top
 * @property {number} bottom
 * @property {number} left
 * @property {number} right
 */

/**
 * @typedef {Object} SystemInfo
 * @property {number} screenWidth
 * @property {number} screenHeight
 * @property {number} pixelRatio
 * @property {SafeArea} safeArea
 */

/**
 * @typedef {Object} ShareOptions
 * @property {string} title
 * @property {string} [imageUrl]
 * @property {string} [query]
 */

class PlatformAdapter {
  /** @returns {SystemInfo} */
  getSystemInfo() {}

  /** @returns {HTMLCanvasElement} */
  createCanvas() {}

  /** @param {(x: number, y: number) => void} cb */
  onTouchStart(cb) {}

  /** @param {() => void} cb */
  onTouchEnd(cb) {}

  /** @param {() => void} cb */
  onTouchCancel(cb) {}

  /** @param {string} key @returns {string|null} */
  getStorage(key) {}

  /** @param {string} key @param {string} value */
  setStorage(key, value) {}

  /** @param {string} name 音效名（jump/land/coin/stomp/fail） */
  playSound(name) {}

  /** @param {string} name BGM 名 */
  playMusic(name) {}

  stopMusic() {}

  /** @param {boolean} muted */
  setMute(muted) {}

  vibrateShort() {}

  /** @param {ShareOptions} options */
  shareAppMessage(options) {}

  /** @param {() => void} cb */
  onShow(cb) {}

  /** @param {() => void} cb */
  onHide(cb) {}
}
```

---

## 实现要求

- **抖音实现**: `src/platform/tt-adapter.js`，直接调用 `tt.*` API。
- **Web 桩实现**: `src/platform/web-stub.js`，使用 `localStorage`、`AudioContext`、`navigator.vibrate` 等 Web API 模拟，用于浏览器调试与 vitest 测试。
- **接口一致性**: 两个实现导出完全相同的类/函数签名，核心代码通过依赖注入选择实现。

---

## 约束

- 核心逻辑（`src/systems/`、`src/config/`）**禁止**直接 `import` 或引用 `tt`。
- 所有平台能力调用必须通过 `PlatformAdapter` 实例。
- 读取存储失败时返回 `null`，调用方按默认值处理，不抛出异常。
- `vibrateShort` 在设备不支持时静默跳过，不报错。
- `shareAppMessage` 失败或取消时，通过回调/Promise 通知调用方，不影响游戏状态。
