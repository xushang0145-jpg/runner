# Research: 《跳跳大冒险》v0.0.1 技术方案调研

**日期**: 2026-11-26
**输入**: `specs/001-runner-core/spec.md`、`specs/001-runner-core/mockup.html`、`idea.md`、`.specify/memory/constitution.md`

本文件记录 Phase 0 对 Technical Context 中各项技术选择的调研与决策，所有 NEEDS CLARIFICATION 均已解决。

---

## 1. 语言与版本

**决策**: JavaScript (ES2020+)，以 ES Modules 组织源码。

**理由**:
- 抖音小游戏原生运行时支持 ES Modules；`game.js` 作为入口可直接被开发者工具识别。
- 项目约定不引入 TypeScript（见 `idea.md` 第 6.1 节"原生 Canvas 2D + 极简自研框架"），避免增加构建层与类型维护成本。
- ES2020 可选链、空值合并、类字段等特性足够支撑自研框架。

**替代方案**: TypeScript —— 被否决。本项目规模小、实体少，类型安全收益抵不过工具链与构建复杂度。

---

## 2. 主要依赖

**决策**:
- **运行时**: 抖音小游戏 API（`tt.*`）+ 原生 Canvas 2D。
- **开发期/测试**: `vitest`（单元测试）、`esbuild`（打包）。
- **不引入**: Cocos、Laya、Egret、Pixi.js、Three.js、React/Vue 等重型引擎或 UI 框架。

**理由**:
- 宪法与 `idea.md` 已冻结"原生 Canvas 2D + 极简自研框架"。
- 2D 跑酷实体少、逻辑简单，性能瓶颈不在引擎而在 GC 与状态管理；自研框架可精确控制。
- 主包体积目标 ≤ 1MB，任何重型引擎都会直接突破预算。

**替代方案**: Cocos Creator —— 可视化编辑好，但空包体大、场景 JSON 不易审阅，与"可被完整审阅与测试"的项目目标冲突。

---

## 3. 存储

**决策**: 本地键值存储，通过平台适配层封装。

**具体方案**:
- 抖音环境：`tt.getStorageSync` / `tt.setStorageSync`。
- Web 调试环境：`localStorage` 作为桩（stub），接口签名与抖音侧一致。
- 存储键：`best_score`（最高分）、`mute`（音效开关）、`seen_tutorial`（是否已看引导）。

**理由**:
- 宪法技术约束：无账号体系，最高分与设置仅存本地，读取失败按默认值处理且不阻断游戏。
- 键值存储足够，无需 IndexedDB 或文件系统。

---

## 4. 测试

**决策**: `vitest` + Node.js 环境。

**测试范围**:
- 跳跃曲线高度/滞空时间、截断逻辑。
- AABB 碰撞判定（含 15% 宽容盒）。
- 障碍图案生成器可解性（批量断言）。
- 难度曲线、计分规则。
- 状态探针输出。

**可测试性设计**:
- `src/systems/` 与 `src/config/` 不 import 任何 `tt` 或 canvas，可在 Node 中直接运行。
- 物理、碰撞、生成器、计分模块接受"时间增量"与"随机源"作为注入参数，测试可复现。
- 状态探针为纯函数/只读 getter，测试可断言。

**替代方案**: Jest —— 功能重叠；vitest 与 ES Modules 原生集成更好，启动更快。

---

## 5. 目标平台

**决策**: 抖音小游戏（iOS 13+ / Android 8+），竖屏。

**平台能力清单**（需在适配层封装）:
- `tt.createCanvas` / `tt.getSystemInfoSync`（含 `safeArea`、`pixelRatio`、`screenWidth/Height`）
- `tt.onTouchStart` / `tt.onTouchEnd` / `tt.onTouchCancel`
- `tt.createInnerAudioContext`
- `tt.getStorageSync` / `tt.setStorageSync`
- `tt.shareAppMessage`
- `tt.vibrateShort`
- `tt.onShow` / `tt.onHide`

**适配策略**:
- 逻辑分辨率固定 720×1280，按 `pixelRatio` 放大画布，UI 按 `safeArea` 偏移。
- 平台能力统一通过 `src/platform/` 适配层访问；核心逻辑不直接调用 `tt`。

---

## 6. 项目类型

**决策**: 单一代码库（single project）的抖音小游戏。

**结构**:
```
Merliao/
├── src/           # 游戏源码（ES Modules）
├── tests/         # vitest 单元测试
├── assets/        # 图片、音频、LICENSES.md
├── docs/          # 阶段文档
├── tools/         # 构建与资源处理脚本
├── game.json      # 抖音小游戏配置
├── project.config.json  # 开发者工具项目配置
└── dist/          # 打包输出（抖音开发者工具导入目录）
```

**理由**:
- 单人项目，无前后端分离需求。
- 抖音小游戏本身就是单包交付，无需 monorepo。

---

## 7. 性能目标

**决策**:
- 目标帧率 60fps；低端安卓稳定 ≥ 30fps 且无可感知卡顿。
- 主包体积 ≤ 1MB（平台上限 4MB，保留 75% 余量）。
- 首屏到可点击开始 ≤ 3 秒（目标 1.5 秒）。

**达标路径**:
- 固定时间步长（1/60s 累加器）+ 渲染插值，保证帧率无关的手感一致性。
- 对象池复用障碍、金币、粒子，零每帧分配，避免 GC 抖动。
- 图片使用精灵表 + 16×16 像素 3 倍放大，单张图集体积小。
- 音频：SFX ≤ 300ms，BGM ≤ 60s 循环，统一经 `AudioManager` 管理。

---

## 8. 约束

**决策**:
- 竖屏，逻辑分辨率 720×1280，等比适配并避让安全区。
- 玩家只有一种输入：按下 / 保持 / 松开。
- 离线可完整游玩；除分享外不依赖网络。
- 仅简体中文。
- 无账号体系、无云存档、无排行榜。

**理由**: 宪法技术约束与 `idea.md` 范围边界已冻结。

---

## 9. 规模与范围

**决策**: v0.0.1 仅包含核心跑酷循环（M1 手感切片 + M2 可玩版本）。

**包含**:
- 自动奔跑、单键可变跳跃、4 类障碍（墙体/沟壑/火球/乌龟）、程序化难度、计分、最高分、页面流、音效/震动、分享。

**不包含**:
- 像素美术资产（v0.1 接入）、正式音效授权（上架阶段）、多角色、皮肤、道具、关卡编辑、排行榜、广告、内购、多语言。

---

## 10. 构建与部署

**决策**: `esbuild` 将 `src/` 打包为单文件 `dist/game.js`，资源按抖音规范拷贝至 `dist/`。

**命令**（待 `plan.md` 确认后补充到 `AGENTS.md`）:
- `npm run dev`：开发模式，esbuild watch。
- `npm run build`：生产打包。
- `npm test`：vitest 运行单元测试。

**抖音预览/上传前提**: 本机安装抖音开发者工具、有效登录状态、App ID。当前环境未安装，后续需用户协助。

---

## 11. 手感调参方案

**决策**: 单一配置文件 `src/config/tuning.js`，导出冻结的数值对象。

**包含参数**:
- 跑速曲线（初速、封顶速度、加速距离）
- 重力（上升/下落）
- 跳跃初速、截断速度
- 宽容窗口（土狼时间、跳跃缓冲）
- 角色尺寸、碰撞盒缩放
- 障碍安全间距系数

**调参面板**: 开发版提供简易 DOM 面板（非游戏内 UI），实时修改 `tuning.js` 导出值并热重载，用于 M1 盲测调参。

---

## 12. 状态探针

**决策**: 只读运行时状态对象 `window.__GAME_PROBE__`（生产环境可移除或保留为只读）。

**暴露字段**:
- `score`：当前分数
- `onGround`：角色是否着地
- `vy`：垂直速度
- `fps`：最近 60 帧平均帧率
- `mode`：当前页面/状态（splash/tutorial/playing/paused/gameover）
- `worldX`：已奔跑距离（设计像素）

**理由**: 宪法第 V 条要求暴露只读状态探针，供自动化与人工排查使用。抖音模拟器只有 Canvas，没有 DOM 可定位元素，探针是验证"点击后真的生效"的唯一可靠手段。

---

## 13. 障碍生成与可解性校验

**决策**: 图案池（Pattern Pool）+ 可解性硬约束。

**方案**:
- `src/config/patterns.js` 定义手工设计的障碍图案模板，每个模板包含障碍列表、间距、难度标签、最小安全间距。
- 生成器按当前速度与难度权重抽取模板，拼接成无限关卡。
- 可解性校验：所需跳跃高度 ≤ 最大跳高的 80%，所需水平跨度 ≤ 最大跳距的 70%；校验函数本身被单元测试覆盖。
- 难度分段：0–150m 单障碍，150–400m 双障碍，400m+ 固定与移动混合。

**替代方案**: 纯随机生成 —— 被否决。无法保证节奏与可解性，容易生成"看着能过实际过不去"的组合。

---

## 14. 页面流与状态机

**决策**: 极简状态机驱动页面切换。

**状态**:
- `splash`：启动页
- `tutorial`：首次引导（仅首次安装，≤3s）
- `playing`：游戏中
- `paused`：暂停（切后台触发）
- `gameover`：结束页

**迁移**:
- `splash` → `tutorial`/`playing`：点击开始
- `tutorial` → `playing`：3 秒自动或点击跳过
- `playing` → `paused`：`tt.onHide`
- `paused` → `playing`：点击继续
- `playing` → `gameover`：碰撞/坠落
- `gameover` → `playing`：点击再来一局（≤1s 可操作）
- `gameover` → `splash`：点击返回首页

---

## 15. 音频与震动

**决策**: `AudioManager` 统一封装，支持静音开关与前后台切换。

**方案**:
- SFX：跳跃、落地、金币、踩杀、失败，各 ≤ 300ms。
- BGM：1 首循环 8-bit 风格，30–60s 循环段。
- 静音开关状态持久化到本地存储。
- `tt.onHide` 暂停所有音频，`tt.onShow` 恢复。
- 震动：起跳、落地、踩杀、失败时调用 `tt.vibrateShort`；设备不支持时静默跳过。

**素材来源**: 优先 Kenney（CC0）、OpenGameArt（CC0/CC-BY），逐项登记到 `assets/LICENSES.md`。

---

## 16. 分享

**决策**: 结束页点击分享调起 `tt.shareAppMessage`，文案包含本局分数或最高分。

**约束**:
- 分享失败或取消不得影响游戏状态。
- 分享是 v0.0.1 唯一依赖网络的功能；断网时其他功能正常。

---

## 17. 安全区与适配

**决策**: 逻辑分辨率 720×1280，按 `pixelRatio` 放大画布，UI 按 `safeArea` 偏移。

**方案**:
- `tt.getSystemInfoSync` 获取 `safeArea`、`pixelRatio`、`screenWidth/Height`。
- 画布物理像素 = 屏幕物理像素，逻辑坐标通过 `ctx.scale(pixelRatio, pixelRatio)` 映射。
- HUD、按钮等 UI 元素根据 `safeArea` 计算偏移，避免刘海、圆角、底部手势条遮挡。

---

## 18. 输入处理

**决策**: 全屏触摸监听，无虚拟按键。

**事件**:
- `touchstart`：着地时立即起跳；空中记录跳跃缓冲时间。
- `touchend` / `touchcancel`：若仍在上升，截断上升速度至 `vCut`。
- 极短连点（<50ms）：只产生一次跳跃，不叠加。

**理由**: 宪法第 II 条"单键极简"，禁止引入任何额外操作维度。
