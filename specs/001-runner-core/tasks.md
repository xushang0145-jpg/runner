# Tasks: 《跳跳大冒险》v0.0.1 核心跑酷循环

**Input**: Design documents from `specs/001-runner-core/`

**Prerequisites**: [plan.md](file:///Users/apple/Documents/AICoding/Self/Merliao/specs/001-runner-core/plan.md)、[spec.md](file:///Users/apple/Documents/AICoding/Self/Merliao/specs/001-runner-core/spec.md)、[research.md](file:///Users/apple/Documents/AICoding/Self/Merliao/specs/001-runner-core/research.md)、[data-model.md](file:///Users/apple/Documents/AICoding/Self/Merliao/specs/001-runner-core/data-model.md)、[contracts/](file:///Users/apple/Documents/AICoding/Self/Merliao/specs/001-runner-core/contracts/README.md)

**UI/UE Gate**: ✅ 已通过。`specs/001-runner-core/mockup.html` 已覆盖启动页、首次引导、HUD、暂停态、结束页（普通/新纪录），并经用户确认（Constitution III）。

**Tests**: 本项目**必须**包含自动化测试。依据 Constitution V「可验证内核」与 AGENTS.md「核心规则必须有自动化测试」，物理、碰撞、障碍生成、计分、状态机均需测试覆盖，且测试可利用注入的时间与随机源复现结果。

**Organization**: 任务按用户故事分组，每个故事可独立实现与测试。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（US1–US5）
- 每个任务包含确切文件路径

## Path Conventions

单一代码库：`src/`、`tests/`、`assets/`、`tools/` 均在仓库根目录。

---

## Phase 0: UI/UE Mockup Gate

**Purpose**: 锁定界面契约（Constitution III，已完成）

- [x] T001 创建 `specs/001-runner-core/mockup.html`，覆盖启动页、首次引导、HUD、暂停态、结束页（普通 / 新纪录）及全部状态迁移
- [x] T002 用户确认 mockup 通过，标注可点击区域与状态迁移

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 项目初始化与基础结构

- [x] T003 创建目录结构 `src/{core,systems,entities,render,platform,config,dev}`、`tests/`、`assets/`、`tools/`
- [x] T004 [P] 初始化 `package.json`，设置 `"type": "module"`，定义脚本 `dev` / `build` / `test`
- [x] T005 [P] 安装开发依赖 `vitest`、`esbuild`，写入 `package.json` 并生成 `package-lock.json`
- [x] T006 [P] 创建 `game.json`（抖音小游戏配置：竖屏、入口 `game.js`）
- [x] T007 [P] 创建 `project.config.json`（开发者工具项目配置，指向 `dist/`）
- [x] T008 [P] 创建 `assets/LICENSES.md` 骨架（列名、来源、许可、获取日期四列），声明 v0.0.1 无外部素材
- [x] T009 创建 `tools/build.js`，使用 esbuild 将 `src/game.js` 打包为 `dist/game.js`，并拷贝 `game.json` 与 `assets/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 所有用户故事共同依赖的核心骨架

**⚠️ CRITICAL**: 本阶段完成前，任何用户故事不得开始

- [x] T010 创建 `src/config/tuning.js`，定义全部手感参数（跑速曲线、重力、跳跃初速、截断速度、宽容窗口、角色尺寸、碰撞缩放、难度比率），并实现推导函数 `deriveMaxJumpHeight` / `deriveMaxJumpDistance`
- [x] T011 [P] 创建 `src/platform/adapter.js`，定义平台适配层接口契约（见 `contracts/platform-adapter.md`）
- [x] T012 [P] 实现 `src/platform/tt-adapter.js`，封装 `tt.createCanvas`、`tt.getSystemInfoSync`、`tt.onTouchStart/End/Cancel`、`tt.get/setStorageSync`、`tt.createInnerAudioContext`、`tt.vibrateShort`、`tt.shareAppMessage`、`tt.onShow/onHide`
- [x] T013 [P] 实现 `src/platform/web-stub.js`，使用 `localStorage`、`AudioContext`、`navigator.vibrate` 模拟同一接口，供浏览器调试与 vitest 使用
- [x] T014 实现 `src/core/loop.js`，固定步长 1/60 秒累加器 + 渲染插值，单帧增量上限 0.05 秒
- [x] T015 [P] 实现 `src/core/state.js`，定义 `GameMode` 枚举与 `GameStateMachine`（依据 `contracts/game-state.md`）
- [x] T016 [P] 实现 `src/core/probe.js`，暴露只读 `getProbe()`，字段含 `score` / `onGround` / `vy` / `fps` / `mode` / `worldX` / `speed` / `coins` / `stomps` / `bestScore`
- [x] T017 实现 `src/render/renderer.js`，完成画布创建、`pixelRatio` 缩放、720×1280 逻辑坐标系与 `safeArea` 偏移
- [x] T018 实现 `src/core/input.js`，统一处理 `touchstart` / `touchend` / `touchcancel`，输出 `jumpPressed` / `jumpHeld` / `jumpReleased` 三个消费口径
- [x] T019 创建 `src/game.js` 入口，装配平台适配层、游戏循环、状态机与探针，输出可运行空场景

**Checkpoint**: 基础设施就绪，用户故事可开始并行开发

---

## Phase 3: User Story 1 - 单键可变跳跃跑酷 (Priority: P1) 🎯 MVP

**Goal**: 角色自动向右奔跑，玩家按住屏幕跳跃，按得越久跳得越高，空中不能再次起跳

**Independent Test**: 在只有地面与单一墙体的场景中，仅通过按/放即可起跳、控制高度、跨越墙体；空中按下无任何效果

### Tests for User Story 1

- [x] T020 [P] [US1] 编写跳跃曲线测试 `tests/physics.test.js`：长按最高点约 2.6 个身位（约 169px）、滞空约 0.75 秒；瞬时松开约 0.8 个身位（约 48px）；高度随按住时长单调连续变化
- [x] T021 [P] [US1] 编写空中禁跳与宽容窗口测试 `tests/physics.test.js`：空中按下不改变垂直速度；离开着力点 80ms 内可起跳，超过不可；落地前 100ms 内按下落地即起跳

### Implementation for User Story 1

- [x] T022 [US1] 实现 `src/systems/physics.js`，纯函数 `updatePhysics(input, tuning)`，含上升/下落重力、松开截断至 `jumpCutVelocity`、土狼时间与跳跃缓冲（依据 `contracts/core-modules.md`）
- [x] T023 [US1] 创建 `src/entities/player.js`，定义角色状态机字段（`idle`/`run`/`jump`/`fall`/`hurt`/`dead`）、碰撞盒（视觉盒 × `collisionScale`）
- [x] T024 [US1] 在 `src/game.js` 中连接输入与物理：仅 `onGround` 或土狼窗口内可起跳，空中输入只写入缓冲计时
- [x] T025 [US1] 在 `src/render/renderer.js` 中实现角色占位绘制（纯色块）与地面绘制，支持相机随 `worldX` 滚动
- [x] T026 [US1] 搭建 M1 手感切片场景：地面 + 单一墙体，可在浏览器与抖音模拟器直接试玩
- [x] T027 [US1] 在 `src/core/loop.js` 中接入状态探针每帧更新，验证 `onGround` / `vy` 随跳跃实时变化

**Checkpoint**: 手感切片可玩，`npm test` 中 physics 用例全绿

> **M1 门禁（Constitution I）**: 进入 US2 前必须完成真人盲测，确认"跳得爽、无按了不跳"，盲测结论记录到 `docs/test-plan.md`。未通过则回退调参，不得推进内容。

---

## Phase 4: User Story 2 - 面对固定与移动障碍存活 (Priority: P1)

**Goal**: 墙体、沟壑、火球、乌龟四类障碍可正确生成、碰撞与通过，一次失误结束本局

**Independent Test**: 在包含四类障碍的固定关卡中，可分别跳过墙体、跨越沟壑、避开火球、踩杀或绕过乌龟；任何失败接触立即结束

### Tests for User Story 2

- [x] T028 [P] [US2] 编写碰撞测试 `tests/collision.test.js`：AABB 重叠判定、碰撞盒比视觉盒小 15%、乌龟顶面踩杀判定、侧面/正面接触判定为失败
- [x] T029 [P] [US2] 编写生成器可解性测试 `tests/spawner.test.js`：批量生成 1000 段 60 秒关卡，断言不可通过组合为 0；注入固定随机源可复现同一结果
- [x] T030 [P] [US2] 编写难度分段测试 `tests/spawner.test.js`：0–150m 单障碍、150–400m 双障碍、400m+ 混合；障碍不重叠、间距不小于最小安全间距

### Implementation for User Story 2

- [x] T031 [P] [US2] 实现 `src/systems/collision.js`，提供 `overlaps(a, b)` 与 `checkCollisions(player, obstacles, tuning)`，返回 `none` / `death` / `stomp` / `coin`
- [x] T032 [P] [US2] 创建 `src/entities/obstacle.js`，定义 `wall` / `gap` / `fireball` / `turtle` 四类型字段与移动逻辑
- [x] T033 [P] [US2] 创建 `src/config/patterns.js`，编写分难度（1–3）的障碍图案模板，每个模板含障碍、金币、`minGap` 与难度标签
- [x] T034 [US2] 实现 `src/systems/spawner.js`，按距离选择难度池抽取图案，拼接无限关卡，并调用可解性校验（所需跳高 ≤ 最大跳高 80%、跨度 ≤ 最大跳距 70%）
- [x] T035 [US2] 实现踩杀效果：乌龟置 `dead`、角色获得小反弹（`vy = -300` 量级）、本局继续
- [x] T036 [US2] 在 `src/game.js` 中接入碰撞与生成器，失败接触后 0.3 秒内进入结束状态，角色停止前进且不再响应输入
- [x] T037 [US2] 在 `src/render/renderer.js` 中实现四类障碍与金币的占位绘制

**Checkpoint**: 四类障碍可分别验证，`npm test` 中 collision / spawner 用例全绿

---

## Phase 5: User Story 3 - 分数与最高分 (Priority: P2)

**Goal**: 实时显示本局分数，结束时展示本局成绩与历史最高分，最高分跨启动保留

**Independent Test**: 完成一局后结束页正确显示距离分、金币分、踩杀分与总分；杀掉应用重开，最高分不变

### Tests for User Story 3

- [x] T038 [P] [US3] 编写计分测试 `tests/score.test.js`：每 10 设计像素 1 分、金币 10 分、踩杀 50 分；距离分 + 金币分 + 踩杀分 = 总分
- [x] T039 [P] [US3] 编写最高分持久化测试 `tests/score.test.js`：写入后读回一致；存储读取异常时按 0 处理且不抛错

### Implementation for User Story 3

- [x] T040 [US3] 实现 `src/systems/score.js`，纯函数 `calculateScore({ distance, coins, stomps })`
- [x] T041 [US3] 实现 `src/render/hud.js`，绘制左上分数与右上金币，按 `safeArea` 偏移
- [x] T042 [US3] 实现最高分读写：通过平台适配层存取 `best_score`，读取失败回退为 0，不阻断游戏
- [x] T043 [US3] 在 `src/game.js` 中每帧更新分数与金币计数，金币接触后置 `taken` 并加分
- [x] T044 [US3] 在结束态渲染本局分数、金币数、踩杀数、历史最高分与结束原因（碰撞 / 坠落）

**Checkpoint**: 计分与最高分可独立验证，重开应用后最高分保持

---

## Phase 6: User Story 4 - 页面流与快速重开 (Priority: P2)

**Goal**: 启动页 → 游戏 → 结束页 → 再来一局整条路径可用，结束后 1 秒内可再次操作

**Independent Test**: 从冷启动开始完成整条路径；连续重开 20 局，分数、金币、障碍状态无残留

### Tests for User Story 4

- [x] T045 [P] [US4] 编写状态机测试 `tests/state.test.js`：五态全部合法迁移触发、非法迁移返回 `false` 不抛错
- [x] T046 [P] [US4] 编写重置测试 `tests/state.test.js`：`gameover → playing` 后 `score` / `coins` / `worldX` / 障碍列表全部归零

### Implementation for User Story 4

- [x] T047 [US4] 实现 `src/render/screens.js` 启动页：游戏名《跳跳大冒险》、最高分、开始入口、音效开关
- [x] T048 [US4] 实现首次引导：仅首次安装展示，≤3 秒自动进入，可点击跳过；`seen_tutorial` 写入本地存储
- [x] T049 [US4] 实现暂停态：`tt.onHide` 自动暂停，`tt.onShow` 后停留暂停态，点击继续才恢复
- [x] T050 [US4] 实现结束页：本局分数、金币、最高分、结束原因、"再来一局"与"分享"入口、返回首页
- [x] T051 [US4] 实现每局完整重置：角色、分数、金币、障碍、粒子、相机状态全部归零，确保 1 秒内可操作
- [x] T052 [US4] 在 `src/game.js` 中完成页面切换装配，所有迁移经 `GameStateMachine.dispatch(event)` 触发

**Checkpoint**: 全流程可走通，连续重开 20 局无状态残留

---

## Phase 7: User Story 5 - 即时反馈与分享 (Priority: P3)

**Goal**: 跳跃、落地、金币、踩杀、失败均有声音与震动反馈；成绩可分享

**Independent Test**: 开关音效后重启应用状态保留；设备不支持震动时不报错；分享返回后不丢进度

### Implementation for User Story 5

- [x] T053 [US5] 实现 `src/audio/audio-manager.js`，统一管理 SFX 与 BGM，支持静音、前后台暂停恢复、音效池复用
- [x] T054 [US5] 接入五类音效（起跳 / 落地 / 金币 / 踩杀 / 失败）与一首循环 BGM，v0.0.1 允许使用合成音作为占位
- [x] T055 [US5] 实现音效开关：启动页可切换，状态持久化到 `mute`，重启后保留
- [x] T056 [US5] 接入震动反馈：起跳、落地、踩杀、失败调用 `vibrateShort`，设备不支持时静默跳过
- [x] T057 [US5] 实现分享：结束页点击调起 `shareAppMessage`，文案含本局分数或最高分；取消或失败不影响游戏状态

**Checkpoint**: 五类反馈可感知，静音状态跨启动保留

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: 跨故事的质量与预算收尾

- [x] T058 [P] 实现对象池 `src/entities/particle.js` 与障碍/金币复用，消除每帧分配
- [x] T059 [P] 实现开发版调参面板 `src/dev/tuning-panel.js`，实时改值并热重载，仅开发模式加载（已提前至 M1 门禁前完成）
- [x] T060 [P] 补充 `docs/test-plan.md`，记录 M1 盲测结论、测试用例映射与真机矩阵结果
- [x] T061 执行 `npm test` 全量回归，确认物理、碰撞、生成器、计分、状态机用例全部通过（42/42）
- [ ] T062 执行 `npm run build`，校验 `dist/` 主包体积 ≤ 1MB，首屏到可点击开始 ≤ 3 秒（体积 31.2KB 已验证；首屏计时未接入打点，未验证）
- [ ] T063 按 `quickstart.md` 完成模拟器证据链验证：操作前截图与探针基线 → 坐标换算操作 → 操作后截图与探针对比（浏览器证据链已完成并归档至 `docs/evidence/`；抖音模拟器因未安装开发者工具 BLOCKED）
- [ ] T064 真机验证：iOS 1 台 + 高端/低端安卓各 1 台，检查帧率、安全区、音频、震动、前后台切换（需用户提供设备与开发者工具登录）— **未执行：无设备、无 IDE、无 App ID**
- [x] T065 更新 `AGENTS.md` 命令章节，补充已确认的 `npm run dev` / `npm run build` / `npm test` 与预览上传前提

---

## Phase 9: 追加需求（2026-11-26）

- [x] T066 [US4] 游戏内 HUD 增加暂停按键：点击进入暂停态，暂停页点击继续恢复；同步 mockup、spec FR-028 与状态机 `pause` 迁移

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 0（Mockup）**: ✅ 已完成
- **Phase 1（Setup）**: 无依赖，可立即开始
- **Phase 2（Foundational）**: 依赖 Phase 1，**阻塞所有用户故事**
- **Phase 3–7（用户故事）**: 依赖 Phase 2 完成
- **Phase 8（Polish）**: 依赖所需用户故事完成

### User Story Dependencies

| 故事 | 依赖 | 说明 |
|---|---|---|
| US1（P1） | Phase 2 | 无故事间依赖，直接可做 |
| US2（P1） | Phase 2 | 复用 US1 的 player 与物理，但碰撞/生成可独立测试 |
| US3（P2） | Phase 2 | 计分为纯函数，可独立测试；HUD 依赖渲染骨架 |
| US4（P2） | Phase 2 + US3 的结束态数据 | 页面流需要结束页字段，可先以 mock 数据开发 |
| US5（P3） | Phase 2 + US4 的页面流 | 反馈挂在起跳/落地/踩杀/失败与结束页分享按钮上 |

### 关键顺序约束

- **Constitution I 门禁**: T027 之后必须完成 M1 盲测（见 Phase 3 Checkpoint），未通过不得开始 Phase 4。
- 测试任务先于实现任务：先写失败测试，再实现使其通过。
- Foundational 未完成前，不得编写任何业务逻辑。

### Parallel Opportunities

- Phase 1 中 T004–T008 可并行
- Phase 2 中 T011–T013、T015–T016 可并行
- US1 的 T020 / T021 可并行
- US2 的 T028–T030 可并行，T031–T033 可并行
- US3 的 T038 / T039 可并行
- US4 的 T045 / T046 可并行
- Phase 8 中 T058–T060 可并行

---

## Parallel Example: User Story 2

```bash
# 并行编写三组测试
Task: "编写碰撞测试 tests/collision.test.js"
Task: "编写生成器可解性测试 tests/spawner.test.js"
Task: "编写难度分段测试 tests/spawner.test.js"

# 并行实现三个独立模块
Task: "实现 src/systems/collision.js"
Task: "创建 src/entities/obstacle.js"
Task: "创建 src/config/patterns.js"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. 完成 Phase 1 Setup
2. 完成 Phase 2 Foundational（阻塞项）
3. 完成 Phase 3 US1
4. **M1 盲测门禁**：真人试玩确认手感，通过后才继续
5. 此时已是可玩的手感切片

### Incremental Delivery

1. Setup + Foundational → 骨架可运行
2. US1 → 手感切片 + 盲测（MVP）
3. US2 → 四类障碍与生成器 → 可玩
4. US3 → 计分与最高分 → 有目标感
5. US4 → 完整页面流与快速重开 → 闭环
6. US5 → 音效、震动、分享 → 完成度
7. Polish → 性能、体积、验证、文档

### 风险提示

- **M1 盲测是硬门禁**：手感不达标时回退调 `tuning.js`，不得用增加内容掩盖手感问题。
- **抖音开发者工具未安装**：T064 真机验证与模拟器证据链需用户提供设备、登录状态与 App ID，当前不可自行完成。
- **v0.0.1 不使用外部素材**：音效以合成音占位，`assets/LICENSES.md` 保持空表，v0.1 接入正式素材时逐项登记。

---

## Notes

- `[P]` 任务为不同文件、无未完成依赖，可并行
- `[Story]` 标签用于追溯任务所属用户故事
- 每个用户故事应可独立完成与验证
- 每完成一个任务立即更新其 `[ ]` 状态，不批量补记
- 未经用户明确要求，不创建 Git 提交、不推送、不上传小游戏版本
