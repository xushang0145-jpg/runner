# AGENTS.md

本文件是编码代理的项目级执行入口。开始任何任务前必须阅读本文件，并遵守其中的阶段门禁、范围控制和验证要求。

## 项目定位

- 产品：抖音竖屏小游戏《跳跳大冒险》，内部代号 `mario-runner`。
- 核心玩法：角色自动向右奔跑，玩家仅通过按住屏幕控制跳跃高度；空中不能再次起跳。
- 项目目标：优先跑通策划、界面原型、美术、音效、开发、测试、上架的完整流程，不追求内容堆叠。
- 当前阶段：v0.0.1 的 spec、mockup、plan、tasks 已确认，代码与浏览器验收已完成；抖音模拟器与真机验证待补齐。

## 开工前必读顺序

1. `AGENTS.md`
2. `.specify/memory/constitution.md`
3. `.specify/feature.json`，确定当前特性目录
4. 当前特性的 `spec.md`
5. 当前特性的 `mockup.html`（涉及 UI/UE 时）
6. 当前特性的 `plan.md`、`research.md`、`data-model.md`、`contracts/`（如已存在）
7. 当前特性的 `tasks.md`（实施任务时）

文档冲突时，按以下优先级处理：用户最新明确指示 > 宪法 > 已澄清的 spec > 已确认的 mockup > plan > tasks。发现冲突必须指出并同步修正，不得自行选择一套继续实施。

## 阶段门禁

- 涉及页面、HUD、按钮、弹窗、引导、动效或交互状态时，必须先更新并确认 `mockup.html`，再进入 `/speckit-plan`。
- 纯逻辑或数值调整可不更新 mockup，但必须在 plan 中说明不涉及 UI/UE 的依据。
- plan 未完成、接口未冻结前，不写业务代码。
- 实施阶段只执行 `tasks.md` 中的任务；完成一个任务后立即更新其状态，不批量补记。
- 新需求、范围扩张或与 Out of Scope 冲突的内容，先写入澄清，不直接实现。
- 未经用户明确要求，不创建 Git 提交、不推送、不发布、不上传小游戏版本。

## 工程约束

- 使用原生 Canvas 2D 与极简自研框架，不引入 Cocos、Laya、Egret 等重型游戏引擎。
- 竖屏，逻辑分辨率 720×1280，等比适配并避让安全区。
- 玩家只有一种输入：按下、保持、松开；禁止方向控制、虚拟摇杆和额外界面操作键。
- 跳跃参数集中在单一可调配置中；不得以牺牲手感为代价增加内容。
- 物理、碰撞、障碍生成、难度曲线、计分等核心逻辑必须与渲染、音频、平台 API 解耦。
- 核心逻辑必须支持注入时间与随机源，能够脱离抖音运行环境自动测试。
- 平台能力统一通过适配层访问，不得在核心逻辑中直接调用 `tt` 或 DOM。
- 必须提供只读运行时状态探针，至少能读取分数、角色着地状态、垂直速度和帧率；具体接口以 plan/contracts 为准。
- 离线可完整游玩；最高分与设置仅存本地，读取失败时使用默认值且不阻断游戏。

## 版权与素材

- 对外名称只能是《跳跳大冒险》；`mario-runner` 仅用于内部代号、目录或包标识。
- 禁止使用任天堂或其他第三方的角色、形象、道具、字体、音频和识别性符号。
- 所有素材必须为原创、CC0 或已获授权，并逐项登记到 `assets/LICENSES.md`。
- 来源或许可无法确认的素材不得进入项目。

## 验证要求

- 核心规则必须有自动化测试；测试要能复现时间和随机结果，不能只依赖人工观察。
- 障碍生成必须验证可解性，不能用“试玩几次没遇到问题”替代批量校验。
- 修改 UI/UE 后，先检查 mockup 与 spec 一致，再检查实现；不得只改代码。
- 抖音小游戏模拟器只有 Canvas：交互验证必须形成“操作前截图与状态基线 → 坐标换算与操作 → 操作后截图与同类状态探针”的证据链。
- 不得仅凭截图、命令返回成功或编译通过宣称交互验证成功。
- 上架前必须完成真机验证，覆盖 iOS 与高、低端安卓，检查帧率、安全区、音频、震动和前后台切换。
- 未实际执行或结果不确定的检查必须如实标记，不得写成已通过。

## 文档地图

| 内容 | 位置 |
|---|---|
| 立项、范围与决策 | `idea.md` |
| 项目原则与阶段门禁 | `.specify/memory/constitution.md` |
| 当前特性指针 | `.specify/feature.json` |
| v0.0.1 需求 | `specs/001-runner-core/spec.md` |
| v0.0.1 界面原型 | `specs/001-runner-core/mockup.html` |
| 规格质量清单 | `specs/001-runner-core/checklists/requirements.md` |
| 技术方案与接口 | `specs/001-runner-core/plan.md`、`specs/001-runner-core/contracts/` |
| 实施任务 | `specs/001-runner-core/tasks.md` |
| 测试计划与验收记录 | `docs/test-plan.md`、`docs/evidence/` |
| Git 协作规范 | `docs/git-conventions.md` |
| 美术、音效、测试、上架规范 | `docs/`（按阶段生成） |

## 命令

| 用途 | 命令 | 说明 |
|---|---|---|
| 安装依赖 | `npm install` | 首次或依赖变更后执行 |
| 单元测试 | `npm test` | vitest 全量：物理、碰撞、生成、计分、状态机 |
| 构建 | `npm run build` | 打包 `src/game.js` → `dist/game.js`；主包超 1MB 构建失败 |
| 浏览器预览 | `npm run dev` | http://127.0.0.1:5173/index.html，支持 DEV 探针与调参面板 |
| 抖音预览 / 上传 | 抖音开发者工具 | 导入项目根目录（`project.config.json` 指向 `dist/`）；需已安装工具、有效登录与 App ID，当前环境未验证 |

开发版专属：`?showcase=wall,gap,fireball,turtle` 可固定摆出障碍用于截图取证，仅 `__DEV__` 为真时生效，不进入正式包。

## Git 规范

完整规则见 `docs/git-conventions.md`，关键要点：

- 主分支为 `main`，禁止直接推送与 force push；会话工作完成后通过合并进入 `main`。
- 会话分支名与会话名**完全一致**，如本会话为 `v0.0.1` 则分支名就是 `v0.0.1`；子分支用 `<会话名>/<短描述>`，仅允许小写字母、数字、`.`、`-`、`/`。
- 工作流：从最新 `main` 切出会话分支 → 在分支上提交 → 验收通过后 `git merge --no-ff` 回 `main` → 推送两个分支。
- Commit 格式 `type(scope): subject`，type 取值：`feat`、`fix`、`UI`、`refactor`、`perf`、`test`、`docs`、`build`、`chore`、`revert`；一个提交只做一件事，提交前 `npm test` 必须通过。
- 不提交生成产物（`dist/`、`node_modules/`、截图缓存等），见 `.gitignore`。
- 本机 Git 全局代理可能失效导致推送失败，单次命令可用 `git -c http.https://github.com.proxy= -c http.proxy= -c https.proxy= push origin <分支>` 绕过，不要擅自修改用户全局配置。

## 变更纪律

- 优先修改现有文件，避免无必要的抽象、兼容层和额外文档。
- 不实现未要求的功能，不顺带重构无关代码。
- 修改上游规则后，必须检查并同步受影响的 spec、mockup、plan、tasks 和模板。
- 文档中的命令、路径、状态和验收结论必须与实际一致。
