# Contracts: 《跳跳大冒险》v0.0.1

**日期**: 2026-11-26
**输入**: `specs/001-runner-core/spec.md`、`data-model.md`、`research.md`

本目录定义 v0.0.1 的接口契约。由于本项目是单一代码库的抖音小游戏，无外部 HTTP API，契约主要体现为**模块间接口**、**平台适配层接口**与**状态探针接口**。

---

## 契约清单

| 契约 | 文件 | 说明 |
|---|---|---|
| 平台适配层接口 | `contracts/platform-adapter.md` | `tt` 能力封装，核心逻辑与平台解耦 |
| 核心模块接口 | `contracts/core-modules.md` | 物理、碰撞、生成器、计分等模块的输入输出 |
| 状态探针接口 | `contracts/state-probe.md` | 只读运行时状态暴露，供自动化验证 |
| 调参配置接口 | `contracts/tuning-config.md` | 手感参数集中配置的结构与约束 |
| 页面状态机接口 | `contracts/game-state.md` | 页面流与状态迁移规则 |
