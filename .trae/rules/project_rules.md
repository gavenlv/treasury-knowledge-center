# 项目 Agent 规则

本仓库的完整工程协作指令位于根目录 [AGENTS.md](../../AGENTS.md)。

强制要求摘要：

- 所有变更先写 BDD 场景（Given / When / Then），再按 TDD 的 Red → Green → Refactor 推进。
- 禁止先实现后补测试；修 Bug 必须先写复现测试。
- 完成定义为相关测试、类型检查、构建全部通过。
- 详细原理、落地位置与检查清单见 `AGENTS.md`。
