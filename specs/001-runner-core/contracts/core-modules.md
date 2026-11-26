# Core Modules Contract

**模块**: `src/systems/`、`src/config/`

**目的**: 定义核心游戏逻辑模块的输入输出接口，确保与渲染、平台 API 解耦，可独立测试。

---

## 1. 物理系统（Physics）

```javascript
/**
 * @typedef {Object} PhysicsInput
 * @property {number} dt 时间增量（秒）
 * @property {boolean} jumpHeld 是否按住跳跃
 * @property {boolean} jumpPressed 本帧是否刚按下
 * @property {boolean} jumpReleased 本帧是否刚松开
 * @property {boolean} onGround 是否着地
 * @property {number} coyoteTimer 土狼时间剩余
 * @property {number} jumpBufferTimer 跳跃缓冲剩余
 */

/**
 * @typedef {Object} PhysicsOutput
 * @property {number} vy 新的垂直速度
 * @property {boolean} onGround 新的着地状态
 * @property {boolean} jumped 本帧是否起跳
 * @property {number} coyoteTimer 新的土狼时间
 * @property {number} jumpBufferTimer 新的跳跃缓冲
 */

/**
 * @param {PhysicsInput} input
 * @param {TuningConfig} tuning
 * @returns {PhysicsOutput}
 */
function updatePhysics(input, tuning) {}
```

**约束**:
- 纯函数，无副作用。
- 跳跃参数全部来自 `tuning`，不硬编码。
- 支持土狼时间与跳跃缓冲。
- 松开时若 `vy < -tuning.jumpCutVelocity`，截断至 `-tuning.jumpCutVelocity`。

---

## 2. 碰撞系统（Collision）

```javascript
/**
 * @typedef {Object} AABB
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 */

/**
 * @param {AABB} a
 * @param {AABB} b
 * @returns {boolean}
 */
function overlaps(a, b) {}

/**
 * @param {Player} player
 * @param {Obstacle[]} obstacles
 * @param {TuningConfig} tuning
 * @returns {{ type: 'none'|'death'|'stomp'|'coin', obstacle?: Obstacle, coin?: Coin }}
 */
function checkCollisions(player, obstacles, tuning) {}
```

**约束**:
- 玩家碰撞盒 = 视觉盒 × `tuning.collisionScale`。
- 乌龟顶面接触判定：玩家下落（`vy > 0`）且玩家底部与乌龟顶部距离 < 阈值。
- 金币接触判定独立，不导致死亡。

---

## 3. 障碍生成器（Spawner）

```javascript
/**
 * @typedef {Object} SpawnContext
 * @property {number} worldX 当前世界偏移
 * @property {number} speed 当前跑速
 * @property {number} distance 已奔跑距离
 * @property {() => number} random 随机源（注入，默认 Math.random）
 */

/**
 * @param {SpawnContext} ctx
 * @param {Pattern[]} patterns
 * @param {TuningConfig} tuning
 * @returns {{ obstacles: Obstacle[], coins: Coin[], nextWorldX: number }}
 */
function spawnPatterns(ctx, patterns, tuning) {}

/**
 * @param {Obstacle[]} obstacles
 * @param {TuningConfig} tuning
 * @returns {boolean} 是否可解
 */
function validateSolvability(obstacles, tuning) {}
```

**约束**:
- 按距离选择难度池：0–150m difficulty=1，150–400m difficulty=2，400m+ difficulty=3。
- 生成结果必须满足 `validateSolvability`。
- 同一位置不生成重叠障碍。
- `random` 可注入，测试可复现。

---

## 4. 计分系统（Score）

```javascript
/**
 * @typedef {Object} ScoreInput
 * @property {number} distance 距离（设计像素）
 * @property {number} coins 金币数
 * @property {number} stomps 踩杀数
 */

/**
 * @param {ScoreInput} input
 * @returns {number} 总分
 */
function calculateScore(input) {}
```

**约束**:
- 距离分 = `Math.floor(distance / 10)`。
- 金币分 = `coins * 10`。
- 踩杀分 = `stomps * 50`。

---

## 5. 游戏循环（GameLoop）

```javascript
/**
 * @typedef {Object} LoopCallbacks
 * @property {(dt: number) => void} update
 * @property {(interpolation: number) => void} render
 */

class GameLoop {
  /** @param {LoopCallbacks} callbacks */
  constructor(callbacks) {}

  start() {}
  stop() {}
}
```

**约束**:
- 固定时间步长 `1/60` 秒，累加器模式。
- 渲染插值保证不同帧率下手感一致。
- 单帧最大时间增量限制为 0.05 秒，防止后台切换后跳跃。

---

## 6. 场景管理（SceneManager）

```javascript
/**
 * @typedef {Object} Scene
 * @property {string} name
 * @property {() => void} enter
 * @property {() => void} exit
 * @property {(dt: number) => void} update
 * @property {() => void} render
 */

class SceneManager {
  /** @param {Scene[]} scenes */
  constructor(scenes) {}

  /** @param {string} name */
  switchTo(name) {}

  /** @param {number} dt */
  update(dt) {}

  render() {}
}
```

**约束**:
- 场景切换时调用 `exit` / `enter`。
- 当前场景为 `playing` 时才更新物理与碰撞。
