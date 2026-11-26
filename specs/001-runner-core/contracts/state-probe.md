# State Probe Contract

**模块**: `src/probe.js`（或集成于 `src/core/state.js`）

**目的**: 暴露只读运行时状态，供自动化测试、抖音模拟器验证与人工排查使用。

---

## 接口定义

```javascript
/**
 * @typedef {Object} GameProbe
 * @property {number} score 当前分数
 * @property {boolean} onGround 角色是否着地
 * @property {number} vy 垂直速度（设计像素/秒）
 * @property {number} fps 最近 60 帧平均帧率
 * @property {string} mode 当前模式（splash/tutorial/playing/paused/gameover）
 * @property {number} worldX 已奔跑距离（设计像素）
 * @property {number} speed 当前跑速（设计像素/秒）
 * @property {number} coins 本局金币数
 * @property {number} stomps 本局踩杀数
 * @property {number} bestScore 历史最高分
 */

/**
 * @returns {GameProbe}
 */
function getProbe() {}
```

---

## 暴露方式

- **开发/调试环境**: `window.__GAME_PROBE__ = getProbe`。
- **生产环境**: 可保留为只读，或构建时通过 `esbuild --define:PROBE=false` 移除。

---

## 约束

- **只读**: 返回值为新对象或冻结对象，调用方不得修改内部状态。
- **无副作用**: 调用 `getProbe()` 不改变游戏状态。
- **实时性**: 每帧更新，反映最新状态。
- **可序列化**: 返回值为纯 JSON 兼容对象，便于 `JSON.stringify` 与断言。

---

## 使用场景

1. **单元测试**: 断言特定输入后的状态变化。
2. **抖音模拟器验证**: 通过 `console.log(JSON.stringify(window.__GAME_PROBE__()))` 或自动化脚本读取，验证"点击后真的生效"。
3. **真机排查**: 开发版在页面角落显示探针数据，实时观察手感参数。
