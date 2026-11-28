# 技术选型（Treasury Knowledge Center）

## 1. 目标与约束

| 维度 | 要求 |
| --- | --- |
| 业务 | 交付式学习 + 即时练习 + 内部认证考试 + 徽章 + 组织统计 |
| 内容 | Business Knowledge（专家视频摘要 + 链接）、Technology、流程规范、认证题库 |
| 非功能 | 漏洞面小、易维护、升级路径清晰、UX 前卫且易用、支持版本化认证 |
| 交付 | 单仓库、可本地一键启动、可切 PostgreSQL 生产库、可打包为单进程部署 |

## 2. 最终选型

| 层 | 选型 | 版本 | 关键理由 |
| --- | --- | --- | --- |
| 语言/运行时 | Java（LTS 之后最新稳定版） | 25 | 强类型、成熟的企业安全生态、长期可维护 |
| 后端框架 | Spring Boot | 3.5.16 | Spring Security / Data JPA / Validation / Actuator 一体，默认安全配置完善 |
| 认证授权 | Spring Security + OAuth2 Resource Server（HS256 JWT） | 随 Boot | 无状态、易替换为企业 IdP（OIDC/SAML），权限点集中 |
| 持久化 | Spring Data JPA + Hibernate | 随 Boot | 领域模型清晰；`ddl-auto=validate` 让 schema 由迁移脚本负责 |
| 数据库迁移 | Flyway | 随 Boot | SQL 版本化、跨 H2/PostgreSQL、审计友好 |
| 数据库 | PostgreSQL（生产）/ H2 PostgreSQL 兼容模式（本地） | 16 / 2.3 | 生产用成熟开源库；本地零依赖启动 |
| 前端框架 | React + TypeScript | 19.3 / 7.0 | 组件化、类型安全、生态稳定、人才可得 |
| 构建 | Vite | 8.4 | 启动/构建快，依赖少，产物为纯静态文件 |
| 样式 | Tailwind CSS（v4 Vite 插件） | 4.3 | 设计令牌集中、无运行时 CSS-in-JS、产物可裁剪 |
| 数据请求 | TanStack Query | 5.x | 缓存、失效、重试策略统一，减少手写状态 |
| 路由 | React Router | 7.x | 嵌套路由 + 路由守卫，SPA 结构清晰 |
| 图标/排版 | lucide-react、Manrope + Instrument Serif（自托管） | — | 视觉一致、无第三方字体 CDN 依赖 |
| 文档渲染 | react-markdown + remark-gfm | — | 课时内容用 Markdown 维护，表格/清单开箱即用 |

## 3. 为什么这样选

### 3.1 安全与漏洞面

- **后端只暴露一个 JSON API**：Spring Security 统一做认证、角色校验（`/api/admin/**` 仅 ADMIN）、CORS 白名单、无状态会话；关闭 CSRF 的前提是无 Cookie 会话（JWT 放 Authorization 头）。
- **口令存储**：BCrypt（cost 12），不落明文；登录错误不区分“用户不存在/密码错误”。
- **输入校验**：Bean Validation 在 DTO 层拦截；全局异常处理统一输出，不泄露堆栈（`server.error.include-message: never`）。
- **SQL 注入**：全部通过 JPA/参数化查询，迁移脚本不含动态 SQL。
- **前端依赖精简**：没有 UI 组件库全家桶、没有运行时 CSS 引擎；`npm audit` 与锁文件可审计。
- **生产开关**：`APP_JWT_SECRET` 必须注入；`APP_SEED_ENABLED=false` 关闭演示数据；Actuator 仅暴露 health/info。

### 3.2 易维护

- **单仓库、三块清晰边界**：`backend/`（领域 + API）、`frontend/`（SPA）、`docs/` + 根 README。
- **内容与代码分离**：课程/题库/认证配置放在 `backend/src/main/resources/seed/*.yaml`，业务同学可改内容而不改 Java。
- **数据库变更可追溯**：Flyway `V1__schema.sql` 起，后续只增不改；JPA 只做校验，避免隐式 DDL。
- **版本化认证是一等公民**：`certifications(code, version)` 唯一；状态 ACTIVE/DRAFT/RETIRED；徽章状态由服务层动态计算（ACTIVE / SUPERSEDED / EXPIRED），不依赖定时任务。
- **前端类型即契约**：`src/lib/types.ts` 与后端 DTO 一一对应，`tsc --noEmit` 在构建前强制检查。
- **单一部署形态**：前端构建产物直接输出到后端 `static/`，由 Spring Boot 同时提供 SPA 与 API，减少运维组件。

### 3.3 UX

- **设计语言**：暖纸色背景 + 深海军蓝侧边栏 + 电蓝/金/薄荷强调色；Manrope 正文 + Instrument Serif 展示字体；渐变 hero、玻璃质感卡片、克制的动效。
- **学习闭环即界面主线**：课时内嵌练习 → 即时判分与解析 → 全部答对才能完成课时 → 模块完成解锁考试。
- **考试体验**：倒计时、题目调色板、已答/未答统计、提交前确认、草稿本地保存、到时自动交卷。
- **结果页**：分数、通过线、逐题对比（你的选择 vs 正确答案）、解析、徽章即时展示。
- **可访问性基础**：语义化按钮/表单、可见焦点、颜色不作为唯一信息载体（同时有文字标签）。

## 4. 备选方案与取舍

| 备选 | 未采用原因 |
| --- | --- |
| Node/NestJS 全栈 | 单语言开发快，但企业级认证/审计/合规生态与 Java 相比仍需更多自建；本场景对权限与长期维护要求更高 |
| Next.js（SSR） | 内部系统无需 SEO/SSR；SSR 增加部署与缓存复杂度，SPA + 静态托管更简单 |
| Django | 开发效率高，但团队既有 Java/Spring 运维与安全基线更成熟 |
| 组件库（MUI/AntD） | 体积与主题定制成本高，难以做出差异化视觉；Tailwind + 原生组件更轻 |
| 纯前端本地存储 | 无法满足组织统计、版本治理与审计要求，必须服务端持久化 |

## 5. 运行与部署

| 场景 | 方式 |
| --- | --- |
| 本地演示 | 默认 profile：H2 文件库（`backend/data/tkc`），自动迁移 + 幂等 seed |
| 生产 | `SPRING_PROFILES_ACTIVE=postgres` + `DB_URL/DB_USERNAME/DB_PASSWORD`；关闭 seed |
| 前端开发 | `npm run dev`（5173，代理 `/api` 到 18080） |
| 单进程部署 | `npm run build` 输出到 `backend/src/main/resources/static`，启动 Boot 后访问同一端口 |

## 6. 已知边界与后续演进

- 登录目前为邮箱口令 + JWT；接入公司 SSO 时只需替换 `AuthService` 的凭证校验并保留 JWT 签发（Resource Server 配置不变）。
- 视频为外链 + 摘要，不做站内转码/DRM；如需防盗链可在链接层加签名。
- 统计为实时聚合查询，数据量大后可加物化视图或离线汇总表。
- 建议在 CI 中加入 `npm audit`、`mvn -Psecurity dependency-check` 与 `tsc --noEmit`。
