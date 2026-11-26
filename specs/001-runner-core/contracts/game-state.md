# Game State Contract

**模块**: `src/core/state.js`

**目的**: 定义页面流与状态迁移规则，确保状态切换可预测、可测试。

---

## 状态枚举

```javascript
const GameMode = {
  SPLASH: 'splash',
  TUTORIAL: 'tutorial',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAMEOVER: 'gameover',
};
```

---

## 状态迁移表

| 当前状态 | 触发事件 | 下一状态 | 条件/动作 |
|---|---|---|---|
| `SPLASH` | 点击开始 | `TUTORIAL` | 首次安装（`seenTutorial === false`） |
| `SPLASH` | 点击开始 | `PLAYING` | 非首次安装 |
| `TUTORIAL` | 3 秒计时结束 | `PLAYING` | 自动进入 |
| `TUTORIAL` | 点击屏幕 | `PLAYING` | 跳过引导 |
| `PLAYING` | 碰撞/坠落 | `GAMEOVER` | 记录 `endReason` |
| `PLAYING` | `tt.onHide` | `PAUSED` | 自动暂停 |
| `PAUSED` | 点击继续 | `PLAYING` | 恢复游戏 |
| `GAMEOVER` | 点击再来一局 | `PLAYING` | 完整重置，≤1s 可操作 |
| `GAMEOVER` | 点击返回首页 | `SPLASH` | 重置世界 |

---

## 状态机接口

```javascript
/**
 * @typedef {Object} StateTransition
 * @property {string} from
 * @property {string} to
 * @property {string} event
 * @property {() => boolean} [guard]
 * @property {() => void} [action]
 */

class GameStateMachine {
  /** @param {StateTransition[]} transitions */
  constructor(transitions) {}

  /** @returns {string} 当前状态 */
  getState() {}

  /**
   * @param {string} event
   * @returns {boolean} 是否发生迁移
   */
  dispatch(event) {}

  /** @param {(from: string, to: string, event: string) => void} cb */
  onTransition(cb) {}
}
```

---

## 约束

- 状态迁移必须通过 `dispatch(event)` 触发，禁止直接修改 `mode`。
- 每次迁移触发 `onTransition` 回调，供日志与探针更新。
- `GAMEOVER → PLAYING` 必须完整重置：角色、分数、金币、障碍、场景、粒子。
- `PLAYING → PAUSED` 暂停所有音频与物理更新；`PAUSED → PLAYING` 恢复。
- 无效迁移（如 `SPLASH → GAMEOVER`）返回 `false`，不抛出异常。
