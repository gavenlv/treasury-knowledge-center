# 发布者角色与后台内容发布

## Context

当前平台只有 LEARNER 与 ADMIN 两种角色，课程、认证和题库完全依赖启动时的 YAML 种子，业务人员无法在后台修改或发布内容。本次变更引入三种角色，并增加后台内容发布工作台：

- **LEARNER**：学习课程、参加认证考试。
- **PUBLISHER**：除学习/考试外，可进入发布后台，编辑、发布、下架全部内容（学习路径、模块、课时、认证、题库），不能查看组织学习/考试数据。
- **ADMIN**：权限超集——可以像学习者一样学习与参加考试，可以像发布者一样编辑与发布内容，还可以查看组织学习/考试数据。

内容发布改为数据库为准、YAML 只负责首次初始化，避免每次重启覆盖发布者的编辑。

## 角色与权限

| 能力 | LEARNER | PUBLISHER | ADMIN |
| --- | --- | --- | --- |
| 学习路径 / 课时 / 练习 | ✓ | ✓ | ✓ |
| 认证考试 / 徽章 | ✓ | ✓ | ✓ |
| `/studio` 编辑与发布 | ✗ | ✓ | ✓ |
| `/admin` 组织洞察 | ✗ | ✗ | ✓ |

ADMIN 是 LEARNER + PUBLISHER + 数据看板的超集：学习、考试、发布、洞察四类能力全部可用。
组织洞察的“学习者人数/通过率”仍只统计 `Role.LEARNER`，管理员与发布者不计入学习者指标，但其个人学习进度与考试记录正常保存。

新增演示账号：`publisher@treasury.example` / `Publisher#2026`（Treasury / ALM，PUBLISHER）。

## BDD 场景（先写）

新增 `docs/features/content-publishing.feature`：

- 发布者登录后进入发布工作台，看到所有状态的内容。
- 发布者编辑课时标题/正文并保存，学习者刷新后看到新内容。
- 发布者保存草稿，学习者目录与搜索不可见，后台仍可见。
- 发布者发布课时后，学习者目录与搜索可见。
- 发布者下架课时后，学习者目录与搜索不可见。
- 发布课时必须填写标题与正文；否则拒绝并提示字段。
- 发布认证要求题库数量不少于抽题数、通过分在 0–100。
- 题目必须至少两个选项，正确答案必须属于选项。
- 编辑后重新启动/重跑种子不会覆盖发布者内容。
- 学习者访问发布后台被拒绝；发布者访问组织洞察被拒绝。
- 管理员可以进入发布后台编辑并发布内容。
- 管理员可以像学习者一样浏览学习路径、打开课时并参加考试。

更新 `docs/features/authentication.feature`：补充 PUBLISHER 角色、`/studio` 允许 PUBLISHER/ADMIN、PUBLISHER 不能看 `/admin`。

## 数据与迁移

- `V5__lesson_status.sql`：`ALTER TABLE lessons ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'`。
  - 原因：Track / Module / Certification 已有 status，Lesson 没有，草稿课时需要。
- `Lesson` 实体增加 `@Enumerated(STRING) ContentStatus status = ACTIVE` 与 getter/setter；种子创建默认 ACTIVE。
- 状态语义复用 `ContentStatus`：`ACTIVE`=已发布、`DRAFT`=草稿、`RETIRED`=已下架。
- 不新增内容表；编辑直接更新现有实体。创建时用 `UUID.randomUUID()`。

## 后端 API（新 `studio` 包，`/api/studio/**`）

安全：`SecurityConfig` 在 `/api/**` 规则之前增加 `/api/studio/**` → `hasAnyRole("PUBLISHER","ADMIN")`；`/api/admin/**` 仍仅 ADMIN。

- `GET /api/studio/content`：全状态内容树
  - tracks：id/code/name/nameZh/tagline(+Zh)/description(+Zh)/accent/icon/sortOrder/status/modules
  - modules：id/code/title(+Zh)/summary(+Zh)/description(+Zh)/level/estimatedMinutes/sortOrder/status/lessons
  - lessons：id/title(+Zh)/subtitle(+Zh)/contentMd(+Zh)/level/estimatedMinutes/sortOrder/status/keyTakeaways(+Zh)/视频字段
  - certifications：id/code/version/title(+Zh)/description(+Zh)/moduleId/moduleTitle/passScore/questionCount/durationMinutes/validMonths/level/lifecycleStatus/sortOrder/questionBankSize
- 创建/编辑：
  - `POST /api/studio/tracks`、`PATCH /api/studio/tracks/{id}`
  - `POST /api/studio/tracks/{trackId}/modules`、`PATCH /api/studio/modules/{id}`
  - `POST /api/studio/modules/{moduleId}/lessons`、`PATCH /api/studio/lessons/{id}`
  - `POST /api/studio/certifications`、`PATCH /api/studio/certifications/{id}`
  - `GET|POST /api/studio/lessons/{id}/questions`（练习题）
  - `GET|POST /api/studio/certifications/{id}/questions`（考试题）
  - `PATCH /api/studio/questions/{id}`
- 状态切换：`PATCH /api/studio/{tracks|modules|lessons|certifications}/{id}/status`，body `{"status":"ACTIVE|DRAFT|RETIRED"}`。
- 状态只作用于自身，不级联；学习者侧通过父级链路过滤保证不可见。

校验规则（失败返回 400/409，沿用 `ApiException` 的 fields）：

- track/module 的 code 必填且唯一；certification 的 code+version 唯一（409 `duplicate_code`）。
- 父级 ID 必须存在（404）。
- 发布 module：标题非空。
- 发布 lesson：标题与 `contentMd` 非空。
- 发布 certification：题库数量 ≥ 1、`questionCount` ≤ 题库数量、`passScore` 在 0–100。
- 题目：`prompt` 非空、选项 ≥ 2、`correctOptions` 非空且都属于选项 id；PRACTICE 必须有 `lessonId`，EXAM 必须有 `certificationId`。
- 保存草稿允许内容不完整，只有发布时做完整性校验。

## 可见性与种子

- `CatalogService`：listTracks/getTrack/getModule 只使用 ACTIVE 的 track/module/lesson；`preferredCertification` 只返回 ACTIVE，移除“回退最近认证”的分支。
- `SearchService`：只索引 ACTIVE 的 track/module/lesson 与 ACTIVE 认证；草稿/下架不出现在学习者搜索结果。
- `LearningService`：课时详情/练习校验时，lesson、module、track 任一非 ACTIVE 返回 404。
- `ExamService`：开始考试与认证详情只接受 ACTIVE 认证（保留现有版本治理逻辑）。
- Studio 查询不过滤状态，发布者能看到草稿与下架内容。

种子改造（防止覆盖发布者编辑）：

- `DemoDataSeeder.seedUsers`：去掉 `users.count() > 0` 的提前返回，按 email 补缺插入（已有库重启后自动获得 publisher 账号，不覆盖已有用户）。
- `seedContent`：改为「缺失才创建」。track/module/certification 已存在时不再 set 字段；缺失的 module/lesson 仍按 code / sortOrder 补插。
- `TranslationOverlaySeeder`：仅当目标字段为 null/blank 时写入中文，保留发布者的中文编辑。
- 影响：YAML 后续修改不再自动同步到已有库（数据库成为唯一内容源），需在 README/交付说明注明。

## 前端

- `lib/types.ts`：Role 增加 `PUBLISHER`；新增 Studio DTO。
- `lib/api.ts`：新增 `api.studio` 命名空间（content / create / update / questions / setStatus）。
- `auth/guards.tsx`：新增 `StudioRoute`（PUBLISHER 或 ADMIN），否则跳 `/`；`AdminRoute` 保持仅 ADMIN。
- `App.tsx`：ProtectedRoute 下新增 `/studio`。
- `components/AppShell.tsx`：学习导航对所有角色可见（含 ADMIN）；新增「Studio / 发布工作台」入口（PUBLISHER+ADMIN），「Admin insights」仅 ADMIN；桌面与移动菜单共用 NavItems。
- `pages/LoginPage.tsx`：演示账号增加 Publisher，并为 PUBLISHER 默认跳转 `/studio`。
- 新增 `pages/StudioPage.tsx`：
  - Tab 1「学习内容」：左侧 tracks → modules → lessons 树（状态徽标），右侧编辑表单（英文/中文标题、摘要、正文 Markdown、级别、时长、排序）；支持新增 track/module/lesson、保存、发布、下架。
  - Tab 2「认证与题库」：认证列表与编辑表单（标题、描述、通过分、抽题数、时长、有效期、级别、状态）；题目列表与编辑弹窗（题干、选项、正确答案、解析、排序，中英双语）。
  - 复用 `components/Ui.tsx`、`Modal.tsx`、`cn`、现有 input/btn 样式；保存/发布后重新拉取 `studio/content`。
- 新增 `i18n/locales/studio.ts` 并合并进 `i18n/index.tsx` 的 zh 字典。

## 测试

后端（JUnit 5 + MockMvc + AssertJ，继承 AcceptanceTestSupport；fixture 增加 publisher 用户）：

- `StudioAccessAcceptanceTest`：learner 访问 studio 403；publisher 200；admin 200；publisher 访问 admin stats 403；publisher 登录 role 正确；admin 访问学习目录与开始考试均为 200。
- `StudioContentAcceptanceTest`：publisher 编辑已发布课时 → learner 看到新标题/正文；保存草稿 → learner 目录/搜索不可见、studio 可见；发布 → learner 可见；下架 → learner 不可见。
- `StudioValidationAcceptanceTest`：重复 track code 409；发布空正文课时 400；发布认证题量不足 400；非法题目选项 400。
- `SeedIdempotencyAcceptanceTest`：编辑课时后再次调用 `DemoDataSeeder.run`，内容不被覆盖；中文覆盖不覆盖已有中文。
- 现有 42 项测试保持全绿；必要时更新 SeedContentAcceptanceTest 以适应“缺失才插入”。

前端：

- `StudioPage.test.tsx`：按角色渲染/守卫；编辑课时后点击发布调用 `api.studio.setStatus`；草稿状态显示正确。
- 导航测试：PUBLISHER 看到 Studio 但看不到 Admin insights。
- `npm run typecheck`、`npm run build`；`npm test` 本机受 Application Control 限制（rollup 原生模块），在交付说明中显式报告，不静默跳过。

## 实施顺序

1. 写 BDD 场景（新 feature + 更新 authentication）。
2. Flyway V5 + Lesson.status。
3. Role/PUBLISHER、SecurityConfig、演示账号补缺。
4. Studio DTO/Service/Controller + 校验。
5. 学习者可见性过滤（Catalog/Search/Learning/Exam）。
6. 种子只补缺、中文只填空。
7. 后端验收测试（先红后绿）。
8. 前端类型/API/守卫/路由/导航/登录页。
9. StudioPage + i18n + 前端测试。
10. 全量验证、打包、重启服务、接口验收。

## 验证

- `cd backend && mvn test`（Java 25）全绿。
- `cd frontend && npm run typecheck && npm run build`。
- 重启 jar 后：
  - `publisher@treasury.example` 登录 → `GET /api/studio/content` 200。
  - learner 调 studio → 403；publisher 调 `/api/admin/stats` → 403。
  - 发布者修改并发布某课时 → 学习者 `/api/search?q=` 与课时接口能看到新内容。
  - 改为草稿/下架 → 学习者不可见，studio 仍可见。
  - 重启服务后编辑仍在（种子不覆盖）。

## 风险与取舍

- 旧 H2 文件需 Flyway V5 迁移；lesson 默认 ACTIVE 保证存量内容仍可见。
- 停止 YAML 覆盖后，YAML 改动不再同步到已有库；内容维护改走后台。
- 认证发布只校验题量/分数，不校验题目语义质量。
- 题目暂不支持删除（避免破坏历史答卷），先提供编辑与新增。
