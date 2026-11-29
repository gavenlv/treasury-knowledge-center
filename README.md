# Treasury Knowledge Center

交付式学习与内部认证平台：覆盖 **Business Knowledge**、**Technology**、**流程与规范** 三条学习路径，边学边练、即时判分，完成后参加限时多选题认证考试，通过即获得版本化徽章；管理端按部门/小组统计认证覆盖、通过率与临期徽章。

技术选型与取舍见 [docs/tech-selection.md](docs/tech-selection.md)。

## 功能

- **学习路径**：3 条 track / 14 个模块 / 37 个课时，支持顺序学习与进度追踪。
- **ClickHouse 三级培训**：14 课（基础 4 / 进阶 5 / 高级 5），约 7 小时，图文并茂——parts 磁盘布局、后台合并、分区裁剪、副本拓扑、分片执行、摄入管道、物化视图、mutation 重写与 TLS 握手均配有 Mermaid 图；覆盖 MergeTree 家族、完整 DDL、多副本 Keeper 集群、分片、摄入工程、查询与物化视图、无 mutation 建模、RBAC/TLS、可观测性与生产反模式。配套三个级别认证：基础（15 题库抽 10）、进阶（18 题库抽 12）、高级（60 题库抽 20）。
- **交互式学习**：每个知识点配练习题，多选即时判分并给出正确选项与解析；练习全部答对才能完成课时。
- **视频型内容**：Business Knowledge 课时以专家视频摘要 + 原视频链接为主，按模块组织。
- **认证考试**：限时、闭卷、全多选题；每次从题库按固定数量抽题，并按 attempt 稳定地打乱选项顺序；倒计时、题目调色板、草稿本地保存、到时自动交卷。
- **边考边学**：每道考试题可一键跳回对应课时/模块；右侧学习面板可折叠，链接在新标签页打开，计时不中断。
- **双语内容**：界面默认英文，可切换中文；业务知识支持中英对照阅读（课时正文、要点、选项逐步展示双语）。
- **成绩与复盘**：分数、通过线、逐题对比（你的选择 vs 正确答案）、解析。
- **徽章与版本治理**：认证 `code + version` 唯一；新版本 ACTIVE 后旧徽章自动 `SUPERSEDED`，超过有效期 `EXPIRED`，可重考续期。
- **组织洞察**：按部门/小组的认证覆盖、通过率、徽章数、临期名单、最近考试。
- **三种角色**：学习者（学习与考试）、发布者（后台编辑/发布/管理学习路径、模块、课时、认证与题库，不可查看组织洞察）、管理员（学习者 + 发布者 + 组织洞察的超集）。
- **发布后台**：`/studio` 可视化编辑课程内容，支持草稿、发布、下架；草稿与下架内容仅发布者可见，学习者只看到已发布链路。
- **演示数据**：18 个用户、137 道考试题、11 个认证版本（含已退役旧版本），启动时幂等写入。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 后端 | Java 25、Spring Boot 3.5.16、Spring Security（JWT）、Spring Data JPA、Bean Validation、Flyway、Actuator |
| 数据库 | Cloud SQL for PostgreSQL（GKE）/ PostgreSQL（`postgres` profile）/ H2 PostgreSQL 兼容模式（本地默认） |
| 存储 | Google Cloud Storage（Workload Identity）/ 本地文件系统 |
| 前端 | React 19.3、TypeScript 7.0、Vite 8.4、Tailwind CSS 4.3、TanStack Query 5、React Router 7、lucide-react、react-markdown |
| 测试 | JUnit 5 + MockMvc 验收测试、Vitest + Testing Library |
| 部署 | Docker 多阶段构建、Helm（GKE）、Secret Manager CSI、Cloud SQL Auth Proxy |

## 目录结构

```
backend/    Spring Boot API、Flyway 迁移、YAML 种子内容
frontend/   React SPA（构建产物输出到 backend/src/main/resources/static）
docs/       技术选型等文档
```

## 快速开始

前置：JDK 25、Maven 3.9+、Node.js 22+。

### 1. 启动后端（含 H2 + 演示数据）

```bash
cd backend
mvn spring-boot:run
```

- API 与已构建的前端：<http://localhost:18080>
- 数据库文件：`backend/data/tkc.mv.db`（删除即可重置演示数据）
- 健康检查：`GET /actuator/health`

### 2. 前端开发模式（可选）

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173，/api 代理到 18080
```

### 3. 单进程部署

```bash
cd frontend
npm run build      # 输出到 backend/src/main/resources/static
cd ../backend
mvn package && java -jar target/knowledge-center-0.1.0.jar
```

Spring Boot 同时提供 SPA（含前端路由回退）与 `/api`。

### 4. 使用 PostgreSQL

```bash
export SPRING_PROFILES_ACTIVE=postgres
export DB_URL=jdbc:postgresql://localhost:5432/tkc
export DB_USERNAME=tkc
export DB_PASSWORD=tkc
export APP_JWT_SECRET=<至少 32 字节随机串>
export APP_SEED_ENABLED=false
```

Flyway 会在启动时创建 schema。

## 演示账号

| 角色 | 邮箱 | 密码 |
| --- | --- | --- |
| 管理员 | `admin@treasury.example` | `Admin#2026` |
| 发布者 | `publisher@treasury.example` | `Publisher#2026` |
| 学习者 | `jordan.lee@treasury.example` | `Learner#2026` |

其他演示用户见 `DemoDataSeeder`，统一口令 `Learner#2026`。

## 认证版本规则

1. 认证按 `code + version` 存储，状态为 `ACTIVE` / `DRAFT` / `RETIRED`。
2. 考试开始时锁定版本；成绩与徽章都指向该版本。
3. 同 `code` 出现更新的 `ACTIVE` 版本时，旧徽章显示为 `SUPERSEDED`。
4. 徽章超过 `expiresAt`（通过日期 + `validMonths`）后显示 `EXPIRED`，可重考当前版本。
5. 重考通过会重新签发/续期徽章，历史 attempts 全部保留。

## 内容维护

- 日常发布：登录发布者/管理员账号进入 `/studio`，可视化编辑学习路径、模块、课时、认证与题库，并切换草稿/发布/下架。
- 初始内容：`backend/src/main/resources/seed/tracks-*.yaml`、`certifications.yaml` 仅作为首次启动的种子。
- 种子写入是幂等的：已存在的内容不会被启动覆盖，后台修改在重启后保留；中文覆盖层只填空值。
- 结构变更：新增 Flyway 迁移（`backend/src/main/resources/db/migration/V6__*.sql`），不要修改已发布的 `V1`–`V5`。

## 主要 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/login` | 登录，返回 JWT |
| GET | `/api/auth/me` | 当前用户 |
| GET | `/api/tracks`、`/api/tracks/{code}` | 学习路径与模块 |
| GET | `/api/modules/{id}` | 模块详情（课时、视频、认证入口） |
| GET | `/api/lessons/{id}` | 课时内容与练习题 |
| POST | `/api/lessons/{id}/practice/check` | 练习判分 |
| POST | `/api/lessons/{id}/complete` | 完成课时（需练习全对） |
| GET | `/api/me/overview`、`/api/me/badges` | 学习概览、我的徽章 |
| GET | `/api/certifications`、`/api/certifications/{id}` | 认证目录与详情 |
| POST | `/api/certifications/{id}/attempts` | 开始考试 |
| GET | `/api/attempts/{id}` | 考试运行数据（抽样题目、选项顺序、来源课时、截止时间、通过线） |
| POST | `/api/attempts/{id}/submit` | 交卷并判分 |
| GET | `/api/attempts/{id}/result` | 成绩、逐题复盘、徽章 |
| GET | `/api/admin/stats?department=` | 管理端统计（仅 ADMIN） |
| GET | `/api/studio/content` | 发布后台内容树（仅 PUBLISHER/ADMIN） |
| POST/PATCH | `/api/studio/tracks`、`/modules`、`/lessons`、`/certifications` | 新建/编辑内容 |
| PATCH | `/api/studio/{resource}/{id}/status` | 发布（ACTIVE）/草稿（DRAFT）/下架（RETIRED） |
| GET/POST | `/api/studio/lessons/{id}/questions`、`/api/studio/certifications/{id}/questions` | 练习题与题库维护 |

## 安全与运维

- JWT 使用 HS256；生产必须通过 `APP_JWT_SECRET` 注入独立密钥，令牌默认 8 小时。
- 口令 BCrypt（cost 12）；登录错误统一提示；全局异常不返回堆栈。
- `/api/admin/**` 仅 `ROLE_ADMIN`；`/api/studio/**` 仅 `ROLE_PUBLISHER` / `ROLE_ADMIN`；其余 `/api/**` 需认证；静态资源仅允许 GET。
- CORS 白名单在 `application.yml` 的 `app.allowed-origins`。
- 接入公司 SSO：替换 `AuthService` 的凭证校验，保留 JWT 签发与 Resource Server 配置。
- 建议 CI 执行：`npm audit`、`npm run build`、`mvn test`、依赖漏洞扫描。

## 自动化测试

```bash
# 后端：58 个单元 + 验收测试（H2 + Flyway，MockMvc 全链路）
cd backend && mvn test

# 前端：Vitest + Testing Library（i18n、工具函数、全局搜索、发布后台、顶部导航与个人菜单、角色守卫）
cd frontend && npm test
```

后端验收覆盖：登录与权限、三角色隔离（学习者/发布者/管理员）、双语课时、练习判分、课时完成门槛、考试抽题（IRRBB 15 抽 10；ClickHouse 基础 15 抽 10、进阶 18 抽 12、高级 60 抽 20）、
选项顺序稳定、交卷判分、徽章签发、越权访问、发布后台内容维护与发布校验、草稿/下架可见性、种子幂等不覆盖、全局搜索（中英文关键词、短查询与无匹配）、管理员统计（部门筛选、最近考试、临期徽章）。

## 题库与双语内容维护

- 认证配置在 `backend/src/main/resources/seed/certifications.yaml`：
  - `questionCount` 控制每场考试从题库抽取的题数（小于 `questions` 数量时即抽样）；
  - 每道题可写 `lessonOrder: N`，指向该模块第 N 个课时，考试页据此显示“学习材料”链接。
- 中英文覆盖层在 `backend/src/main/resources/seed/i18n-zh-*.yaml`，按 `code/version/sortOrder` 幂等匹配。
- IRRBB（题库 15 题、抽 10 题）与 ClickHouse 三级认证——基础 `CLICKHOUSE-FOUNDATION`（题库 15、抽 10）、进阶 `CLICKHOUSE-INTERMEDIATE`（题库 18、抽 12）、高级 `CLICKHOUSE` `2.0`（题库 60、抽 20）——均含完整课时、练习与认证题。ClickHouse 方向共 14 课，每课中英文正文都内嵌 Mermaid 图；课时带 `level`（Foundation / Intermediate / Advanced），考试按级别只要求完成对应级别及以下的课时。高级方向覆盖 MergeTree 家族、全量 DDL、多副本与 Keeper、分片与 GLOBAL join、批量/异步/Kafka 摄入、查询与物化视图、mutation 规避、RBAC 与 TLS（含本地自签名证书）、系统表运维与生产反模式。

## 部署到 GKE

```bash
# 1) 构建并推送镜像（前端产物会打进 Spring Boot jar）
docker build -t REGION-docker.pkg.dev/PROJECT/treasury/knowledge-center:0.1.0 .
docker push REGION-docker.pkg.dev/PROJECT/treasury/knowledge-center:0.1.0

# 2) 安装/升级（Cloud SQL Auth Proxy sidecar + Secret Manager CSI + GCS）
helm upgrade --install tkc deploy/helm/treasury-knowledge-center -n tkc --create-namespace \
  --set image.repository=REGION-docker.pkg.dev/PROJECT/treasury/knowledge-center \
  --set image.tag=0.1.0 \
  --set cloudsql.instanceConnectionName=PROJECT:REGION:INSTANCE \
  --set app.storageBucket=PROJECT-tkc-content \
  --set secretManager.secrets.dbPassword=projects/PROJECT/secrets/tkc-db-password/versions/latest \
  --set secretManager.secrets.jwtSecret=projects/PROJECT/secrets/tkc-jwt-secret/versions/latest
```

- 集群需启用 Secret Manager CSI 驱动（GKE 插件），并为 KSA 绑定 Workload Identity：
  GSA 需要 `roles/cloudsql.client`、`roles/secretmanager.secretAccessor`、`roles/storage.objectAdmin`。
- 数据库连接由 Cloud SQL Auth Proxy 提供（`127.0.0.1:5432`），Flyway 启动时自动迁移。
- 明文 Secret 仅用于本地/非 GCP 集群：`--set secretManager.enabled=false`。
- 健康检查：`/actuator/health/liveness`、`/actuator/health/readiness`；HPA 默认 2–6 副本。
