# Data Model: 《跳跳大冒险》v0.0.1

**日期**: 2026-11-26
**输入**: `specs/001-runner-core/spec.md`、`research.md`

本文件定义 v0.0.1 的核心实体、字段、关系与状态迁移。所有实体均为内存中的纯数据对象，不依赖平台 API。

---

## 1. 玩家角色（Player）

| 字段 | 类型 | 说明 |
|---|---|---|
| `x` | number | 水平位置（设计像素，世界坐标） |
| `y` | number | 垂直位置（设计像素，世界坐标） |
| `vy` | number | 垂直速度（设计像素/秒，负值向上） |
| `onGround` | boolean | 是否着地 |
| `state` | string | 状态：`idle` / `run` / `jump` / `fall` / `hurt` / `dead` |
| `width` | number | 视觉宽度（默认 64） |
| `height` | number | 视觉高度（默认 96） |
| `coyoteTimer` | number | 土狼时间剩余（秒） |
| `jumpBufferTimer` | number | 跳跃缓冲剩余（秒） |

**约束**:
- 碰撞盒 = 视觉盒缩小 15%（`width * 0.85`, `height * 0.85`）。
- `onGround` 为 `true` 时才能起跳；空中按下无效。
- 离开着力点后 `coyoteTimer` 从 0.08s 开始递减，期间仍可起跳。
- 落地前 `jumpBufferTimer` 内按下，落地瞬间自动起跳。

---

## 2. 障碍（Obstacle）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 唯一标识 |
| `type` | string | `wall` / `gap` / `fireball` / `turtle` |
| `x` | number | 水平位置（世界坐标） |
| `y` | number | 垂直位置（世界坐标） |
| `width` | number | 宽度 |
| `height` | number | 高度 |
| `vx` | number | 水平速度（仅移动障碍） |
| `phase` | number | 动画相位（火球浮动用） |
| `dead` | boolean | 是否已被踩杀（仅乌龟） |

**类型特定约束**:
- `wall`：高度 64–128（1–2 个身位，身位基准 64px），静态。
- `gap`：宽度 ≤ 当前速度下最大跳距的 70%，静态。
- `fireball`：速度低于当前跑速，任何接触即失败。
- `turtle`：朝玩家方向移动；顶面接触为踩杀（`dead=true`，角色小反弹），侧面/正面接触失败。

---

## 3. 金币（Coin）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 唯一标识 |
| `x` | number | 水平位置（世界坐标） |
| `y` | number | 垂直位置（世界坐标） |
| `taken` | boolean | 是否已被收集 |

**约束**:
- 接触后 `taken=true`，立即加 10 分。
- 金币不参与碰撞失败判定。

---

## 4. 障碍图案（Pattern）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 模板标识 |
| `difficulty` | number | 难度标签（1–3） |
| `obstacles` | Obstacle[] | 模板内的障碍列表（相对坐标） |
| `minGap` | number | 与前一个图案的最小安全间距 |
| `coins` | Coin[] | 模板内的金币列表（相对坐标） |

**约束**:
- 模板内障碍组合必须满足可解性：所需跳高 ≤ 最大跳高 80%，所需跨度 ≤ 最大跳距 70%。
- 生成器按当前距离选择难度池：0–150m 用 difficulty=1，150–400m 用 difficulty=2，400m+ 用 difficulty=3。

---

## 5. 单局记录（RunRecord）

| 字段 | 类型 | 说明 |
|---|---|---|
| `distance` | number | 已奔跑距离（设计像素） |
| `score` | number | 当前总分 |
| `coins` | number | 金币数 |
| `stomps` | number | 踩杀数 |
| `startTime` | number | 本局开始时间戳 |
| `endReason` | string | 结束原因：`collision` / `fall` / null |

**计分规则**:
- 距离分：每 10 设计像素 = 1 分（显示为 1 米）。
- 金币：每个 10 分。
- 踩杀：每次 50 分。

---

## 6. 个人最佳（BestRecord）

| 字段 | 类型 | 说明 |
|---|---|---|
| `score` | number | 历史最高分 |
| `updatedAt` | number | 达成时间戳 |

**持久化**:
- 存储键：`best_score`。
- 读取失败时按 `{ score: 0, updatedAt: 0 }` 处理，不阻断游戏。

---

## 7. 调参配置（TuningConfig）

| 字段 | 类型 | 说明 |
|---|---|---|
| `runSpeedStart` | number | 初速（默认 300 px/s） |
| `runSpeedMax` | number | 封顶速度（默认 600 px/s） |
| `runSpeedRampDistance` | number | 加速距离（默认 5000 px ≈ 500m） |
| `gravityUp` | number | 上升重力（默认 2400） |
| `gravityDown` | number | 下落重力（默认 2600） |
| `jumpVelocity` | number | 跳跃初速（默认 900） |
| `jumpCutVelocity` | number | 截断速度（默认 480） |
| `coyoteTime` | number | 土狼时间（默认 0.08s） |
| `jumpBufferTime` | number | 跳跃缓冲（默认 0.10s） |
| `playerWidth` | number | 角色宽度（默认 64） |
| `playerHeight` | number | 角色高度（默认 96） |
| `collisionScale` | number | 碰撞盒缩放（默认 0.85） |
| `maxJumpHeight` | number | 最大跳高（由 jumpVelocity/gravityUp 推导） |
| `maxJumpDistance` | number | 最大跳距（由 runSpeedMax * airTime 推导） |
| `obstacleHeightRatio` | number | 障碍高度上限比（默认 0.8） |
| `obstacleGapRatio` | number | 障碍跨度上限比（默认 0.7） |

**约束**:
- 所有数值集中在 `src/config/tuning.js`，改动数值不需要改动物理或渲染代码。
- `maxJumpHeight` 与 `maxJumpDistance` 为推导值，由基础参数计算得出，供生成器校验用。

---

## 8. 游戏状态（GameState）

| 字段 | 类型 | 说明 |
|---|---|---|
| `mode` | string | 当前模式：`splash` / `tutorial` / `playing` / `paused` / `gameover` |
| `player` | Player | 玩家角色 |
| `obstacles` | Obstacle[] | 当前活跃障碍 |
| `coins` | Coin[] | 当前活跃金币 |
| `runRecord` | RunRecord | 本局记录 |
| `bestRecord` | BestRecord | 历史最佳 |
| `tuning` | TuningConfig | 调参配置 |
| `worldX` | number | 相机/世界偏移 |
| `speed` | number | 当前跑速 |
| `particles` | Particle[] | 粒子效果 |

**状态迁移**:

```
splash ──点击开始──→ tutorial（仅首次）──3s/点击──→ playing
splash ──点击开始──→ playing（非首次）
playing ──碰撞/坠落──→ gameover
playing ──tt.onHide──→ paused
paused ──点击继续──→ playing
gameover ──点击再来一局──→ playing（≤1s 可操作）
gameover ──点击返回首页──→ splash
```

---

## 9. 粒子（Particle）

| 字段 | 类型 | 说明 |
|---|---|---|
| `x` | number | 水平位置 |
| `y` | number | 垂直位置 |
| `vx` | number | 水平速度 |
| `vy` | number | 垂直速度 |
| `life` | number | 剩余生命（秒） |
| `maxLife` | number | 总生命（秒） |
| `size` | number | 尺寸 |

**约束**:
- 对象池复用，零每帧分配。
- 用于起跳/落地尘土、踩杀效果。

---

## 10. 平台适配接口（PlatformAdapter）

| 方法 | 说明 |
|---|---|
| `getSystemInfo()` | 获取屏幕尺寸、pixelRatio、safeArea |
| `createCanvas()` | 创建画布 |
| `onTouchStart(cb)` | 触摸开始 |
| `onTouchEnd(cb)` | 触摸结束 |
| `onTouchCancel(cb)` | 触摸取消 |
| `getStorage(key)` | 读取本地存储 |
| `setStorage(key, value)` | 写入本地存储 |
| `playSound(name)` | 播放音效 |
| `playMusic(name)` | 播放背景音乐 |
| `stopMusic()` | 停止背景音乐 |
| `setMute(muted)` | 设置静音 |
| `vibrateShort()` | 短震动 |
| `shareAppMessage(options)` | 调起分享 |
| `onShow(cb)` | 前台回调 |
| `onHide(cb)` | 后台回调 |

**约束**:
- 核心逻辑不直接调用 `tt`，全部通过此适配层。
- Web 调试环境提供 stub 实现，接口签名一致。
