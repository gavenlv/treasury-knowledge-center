# Session：ClickHouse 生产级建模实战（Lab 驱动工作坊）

> 附：Helm/GKE 多环境交付为**可选模块**（见 §2），可按需单独开课。
> 一份 **Lab 驱动**的内部工作坊手册：讲师照着带，学员跟着做。
> 主线：**先跑起来看现象，再解释为什么，最后沉淀成规范。**
> 不设考试；每个 Lab 的交付物就是验收标准。

---

## 0. 课程信息

| 项目 | 内容 |
| --- | --- |
| 课程名称 | ClickHouse 生产级建模实战（Lab 驱动工作坊） |
| 可选模块 | Helm/GKE 多环境交付（+65 min，见 §1.2 与 §2） |
| 形式 | Lab 驱动工作坊：**70% 动手 / 30% 讲解**，无考试 |
| 时长 | 1 天（约 8.5 小时，8 个 Lab；可拆成两个半天） |
| 受众 | 数据平台工程师、后端工程师、SRE/DevOps、数据建模同学 |
| 前置知识 | 会写 SQL；了解 Docker/K8s 基本概念；用过 Helm 更佳 |
| 交付物 | 每个 Lab 的可执行产出（SQL、渲染结果、观测数据、评审表） |
| 环境 | Helm Lab：本地 `helm lint/template/diff`；ClickHouse Lab：本地集群 `treasurycluster`（1 shard × 2 replicas + Keeper `keeper3`） |
| Lab 账号 | `lab_student` / `Lab@2026`，实验库 `lab_treasury` |

### 0.1 教学法：先做，再看，再讲

这门课不靠"听讲 + 考试"，靠"动手 + 观察 + 讲解"。每个模块都是同一个循环：

| 环节 | 谁主导 | 产出 |
| --- | --- | --- |
| 概念卡（≤1 屏） | 讲师 | 只讲"是什么、为什么"，不展开操作 |
| Lab 六段 | 学员 | 可执行的结果与证据 |
| 讲解卡（≤3 点） | 讲师 | 把刚看到的现象翻译成原理 |
| 参考卡 | 讲师 | 可带走的规范、模板与检查表 |

**每个 Lab 固定六段，顺序不变：**

1. **业务场景**：为什么做这件事，做错了会怎样。
2. **动手任务**：按编号执行，命令可直接复制。
3. **观察**：看哪些 `system.*` 表、哪些数字、哪些报错。
4. **讲师讲解卡**：最多 3 个要点，只解释刚看到的现象。
5. **挑战变式**：改一个条件，先预测、再验证。
6. **验收与预期结果**：可执行 SQL + 明确数字，做完即验收。

**验收规则**：不考试、不打分。每个 Lab 的"验收"全部通过即视为完成；第 10 章是交付清单。

### 0.2 学习目标（完成全部 Lab 后应能做到）

1. 在 **分片 + 副本** 集群上完成全部实验，理解 Keeper、副本、quorum 与分布式 DDL；所有建表/变更走 `ON CLUSTER`。
2. 按 `stg → dwd → dws → ads` 完成资金流水域建模，能解释每层粒度、引擎、分区键、排序键的选择。
3. 熟练使用 `前缀=分层`、`后缀=对象类型/引擎` 的命名规范，并能评审别人建的表。
4. 说清"清洗、关联、反范式化在 ETL 做"的原因，能画出正确数据流。
5. 识别并现场复现 10 类以上反模式（FINAL、小批量写、频繁更新/删除等）。
6. （可选）用一套应用 Helm chart + 四份 values 完成 dev/sit/uat/prod 差异化部署。

### 0.3 Lab 环境（已就绪，开箱即用）

所有 ClickHouse 实验都在**本地真实集群**上完成，不是伪代码。

| 项目 | 值 |
| --- | --- |
| 集群名 | `treasurycluster` |
| 拓扑 | 1 shard × 2 replicas（`clickhouse1` / `clickhouse2`），Keeper `keeper3` |
| HTTP 入口 | `http://127.0.0.1:8123` |
| Native 入口 | `127.0.0.1:9000`（DBeaver / JDBC） |
| 实验库 | `lab_treasury`（只允许在此库建表） |
| 实验账号 | `lab_student` / `Lab@2026` |
| 初始化脚本 | 见 §0.6（完整内联）；仓库副本 [00-setup-lab.sql](file:///d:/workspace/github/treasury-knowledge-center/docs/sessions/labs/00-setup-lab.sql) |

**资源限制（已通过 `lab_profile` 预置，学员无法绕过）：**

| 限制项 | 值 | 触顶时的表现 |
| --- | --- | --- |
| 单查询内存 | 1 GiB（上限 2 GiB） | `MEMORY_LIMIT_EXCEEDED` |
| 用户总内存 | 1.5 GiB（4 个并发查询共享） | 同上 |
| 单查询最长执行 | 60 s（可调到 120 s 上限） | `TIMEOUT_EXCEEDED` |
| 并发查询 | 4（`CONST`，不可修改） | `TOO_MANY_SIMULTANEOUS_QUERIES` |
| 单次结果集 | 100 万行（上限 500 万，超出截断） | 结果被截断 |
| 单次扫描行数 | 20 亿（上限 50 亿） | `TOO_MANY_ROWS` |
| 查询速率 | 300 次/分钟，错误 20 次/分钟 | 配额超限拒绝 |
| 大聚合/排序落盘阈值 | 256 MiB | 自动 spill 到磁盘，变慢但不 OOM |

### 0.4 执行方式（Windows / macOS / Linux）

| 方式 | 适用 | 说明 |
| --- | --- | --- |
| DBeaver / DataGrip | 多语句脚本 | 连 `127.0.0.1:9000`，用户 `lab_student`，库 `lab_treasury`，可整段执行 |
| `clickhouse-client` | 多语句脚本 | `--multiquery < lab.sql`，最适合跑完整 Lab |
| HTTP（`curl.exe`） | 单条语句、快速验证 | 一次只发一条 SQL；Windows 用 `curl.exe`，不要用 PowerShell 的 `curl` 别名 |

```bash
# HTTP 单条执行（Windows PowerShell 同样可用）
curl.exe -s "http://127.0.0.1:8123/?user=lab_student&password=Lab%402026" \
  --data-binary "SELECT version(), currentUser(), hostName()"

# 多语句脚本
clickhouse-client --host 127.0.0.1 --port 9000 \
  --user lab_student --password 'Lab@2026' --database lab_treasury --multiquery < lab.sql
```

> **Windows 执行提示：**
> - 文中的 `for i in $(seq 1 200)` 是 bash 写法，用 **Git Bash / WSL** 执行；PowerShell 等价写法是 `1..200 | ForEach-Object { ... }`。
> - 多行 SQL 建议存成 `.sql` 文件用 `clickhouse-client --multiquery` 执行，避免 PowerShell 引号转义问题。
> - 每个 Lab 开始前先 `USE lab_treasury;`，或连接时带 `--database lab_treasury`。
> - 重置实验数据：`DROP DATABASE lab_treasury ON CLUSTER 'treasurycluster'` 后重跑初始化脚本。
> - 课程正文的生产示例用 `dw_treasury`，实验统一用 `lab_treasury`；表名、引擎、命名规范完全一致。

### 0.5 Lab 总览

| Lab | 所属模块 | 产出 | 时长 |
| --- | --- | --- | --- |
| Lab 1（可选） | M1 Helm | 四份渲染文件 + 差异说明 | 20 min |
| Lab 2 | M2 架构 | 拓扑 + 双副本 + quorum + 漂移证据 | 30 min |
| Lab 3 | M3 建模 | 5 万行 dwd + 版本去重 + 分区裁剪 | 45 min |
| Lab 4 | M3 建模 | 2100 行 dws + 280 行 ads + 幂等重跑 | 30 min |
| Lab 5 | M4 命名 | 命名评审表 + 一张合规表 | 10 min |
| Lab 6 | M5 实践 | join / dict / 宽表三组读数 | 20 min |
| Lab 7 | M6 反模式 | part / FINAL / mutation / 限流证据 | 40 min |
| Lab 8 | 综合 | 资金流水全链路 + 3 条验收查询 | 30 min |

> **课程主线**：ClickHouse 建模与实战（M2–M6 + Lab 2–8），每个概念都配一个可执行实验。
> M1 Helm/GKE 是独立的交付模块，可按需单独开课，不占用 ClickHouse Lab 时间。
> 学员用纯实验手册（Labs 2–8，不含 setup 与 Helm）：[clickhouse-labs.md](file:///d:/workspace/github/treasury-knowledge-center/docs/sessions/clickhouse-labs.md)

### 0.6 Lab 初始化脚本（完整内联）

把下面整段保存为 `00-setup-lab.sql`，用 `clickhouse-client --multiquery < 00-setup-lab.sql` 执行；脚本幂等，可重复执行。

```sql
-- ============================================================
-- ClickHouse 培训 Lab 环境（可重复执行，幂等）
-- 目标集群：treasurycluster（1 shard × 2 replicas，Keeper: keeper3）
-- 执行方式：
--   clickhouse-client --multiquery < 00-setup-lab.sql
-- 或按分号拆分，逐条通过 HTTP POST 执行。
-- ============================================================

-- 1. 实验库：所有 Lab 只允许在这个库里建表
CREATE DATABASE IF NOT EXISTS lab_treasury ON CLUSTER 'treasurycluster';

-- 2. 资源限制（对 lab_student 生效）
--    max_execution_time     60s（可调到 120s 上限）
--    max_memory_usage       1 GiB（单查询，上限 2 GiB）
--    max_threads            4（上限 8）
--    并发查询                4（CONST，不可改）
--    单次结果集              100 万行（上限 500 万）
--    单次读取                20 亿行（超限直接报错）
--    大聚合/排序自动落盘     256 MiB 后 spill
CREATE SETTINGS PROFILE IF NOT EXISTS lab_profile ON CLUSTER 'treasurycluster'
SETTINGS
    max_memory_usage = 1073741824 MAX 2147483648,
    max_memory_usage_for_user = 1610612736,
    max_execution_time = 60 MAX 120,
    max_threads = 4 MAX 8,
    max_concurrent_queries_for_user = 4 CONST,
    max_result_rows = 1000000 MAX 5000000,
    result_overflow_mode = 'break',
    max_bytes_before_external_group_by = 268435456,
    max_bytes_before_external_sort = 268435456,
    max_query_size = 1048576,
    max_rows_to_read = 2000000000 MAX 5000000000,
    read_overflow_mode = 'throw',
    log_queries = 1,
    join_use_nulls = 1;

-- 3. 实验账号：lab_student / Lab@2026
CREATE USER IF NOT EXISTS lab_student ON CLUSTER 'treasurycluster'
IDENTIFIED WITH sha256_password BY 'Lab@2026'
DEFAULT DATABASE lab_treasury
SETTINGS PROFILE 'lab_profile';

-- 4. 查询速率配额：每分钟最多 300 次查询、20 个错误、500 万结果行
CREATE QUOTA IF NOT EXISTS lab_quota ON CLUSTER 'treasurycluster'
FOR INTERVAL 1 minute
    MAX queries = 300,
        errors = 20,
        result_rows = 5000000,
        read_rows = 500000000
TO lab_student;

-- 5. 最小权限
GRANT SELECT, INSERT, ALTER, CREATE, DROP, TRUNCATE, OPTIMIZE, SHOW
    ON lab_treasury.* TO lab_student ON CLUSTER 'treasurycluster';

GRANT dictGet ON lab_treasury.* TO lab_student ON CLUSTER 'treasurycluster';

GRANT SELECT ON system.* TO lab_student ON CLUSTER 'treasurycluster';

-- clusterAllReplicas() 需要 REMOTE 权限
GRANT REMOTE ON *.* TO lab_student ON CLUSTER 'treasurycluster';

-- ON CLUSTER DDL 需要 CLUSTER 权限
GRANT CLUSTER ON *.* TO lab_student ON CLUSTER 'treasurycluster';

-- Lab 里会用到临时表
GRANT CREATE TEMPORARY TABLE ON *.* TO lab_student ON CLUSTER 'treasurycluster';

-- ============================================================
-- 6. 自检
-- ============================================================
SELECT 'cluster' AS item, cluster, shard_num, replica_num, host_name
FROM system.clusters WHERE cluster = 'treasurycluster'
ORDER BY shard_num, replica_num;

SELECT 'limits' AS item, name, value
FROM system.settings
WHERE name IN ('max_memory_usage', 'max_execution_time', 'max_threads',
               'max_concurrent_queries_for_user', 'max_result_rows');

SELECT 'tables' AS item, hostName(), name, engine
FROM clusterAllReplicas('treasurycluster', system.tables)
WHERE database = 'lab_treasury';

-- ============================================================
-- 7. 重置实验数据（保留账号与限额）
-- ============================================================
-- DROP DATABASE IF EXISTS lab_treasury ON CLUSTER 'treasurycluster';
-- CREATE DATABASE lab_treasury ON CLUSTER 'treasurycluster';

-- 彻底清理（仅讲师使用）：
-- DROP USER IF EXISTS lab_student ON CLUSTER 'treasurycluster';
-- DROP QUOTA IF EXISTS lab_quota ON CLUSTER 'treasurycluster';
-- DROP SETTINGS PROFILE IF EXISTS lab_profile ON CLUSTER 'treasurycluster';
-- DROP DATABASE IF EXISTS lab_treasury ON CLUSTER 'treasurycluster';
```

---

## 1. 议程

### 1.1 ClickHouse 主线（不含 Helm/GKE，1 天）

| 时间 | 模块 | 形式与产出 |
| --- | --- | --- |
| 09:00–09:15 | 开场：一个真实的翻车案例 | 讲述 |
| 09:15–10:45 | M2 生产架构 + **Lab 2** | 概念卡 + 副本 / quorum / 漂移实验 |
| 10:45–11:00 | 茶歇 | |
| 11:00–12:15 | M3 分层建模 + **Lab 3** | 概念卡 + stg/dim/dwd + 版本去重 |
| 12:15–13:15 | 午餐 | |
| 13:15–14:00 | M3 汇总 + **Lab 4** | dws/ads + 分区幂等重跑 |
| 14:00–14:30 | M4 命名 + **Lab 5** | 评审 + 合规检查 |
| 14:30–14:45 | 茶歇 | |
| 14:45–15:45 | M5 良好实践 + **Lab 6** | join / dict / 宽表三组对比 |
| 15:45–16:45 | M6 反模式 + **Lab 7** | part / FINAL / mutation / 限流 |
| 16:45–17:30 | **Lab 8** 综合实战 + 答疑 | 资金流水全链路 |

### 1.2 可选：Helm/GKE 模块（+65 min）

| 时间 | 模块 | 形式与产出 |
| --- | --- | --- |
| 09:15–10:20 | M1 Helm + **Lab 1** | 四环境渲染与差异评审 |

> 单独开 Helm 课时，把 M1 插在开场之后，其余 ClickHouse 模块顺延；不排 M1 时，从 09:15 直接进入 M2。
> 讲师提示：ClickHouse 主线里每个模块"讲 1 屏、做 1 个 Lab"，实验优先于讲述。

---

## 2. M1（可选）· Helm 应用多环境交付（GKE）

> 边界先划清：**Helm 只部署无状态应用**。ClickHouse 由数据平台独立交付（托管服务 / Operator / 独立节点池），应用 chart 只注入连接信息，不安装数据库。

### 2.1 概念卡：一套 chart，四份 values

- 四个环境回答四个问题：dev 求快、sit 求集成、uat 求验收、prod 求稳。
- **镜像只有一个，配置按环境注入**：同一份 digest 从 dev 一路晋级到 prod。
- values 只允许三类内容：**规模与资源**、**环境标识**、**开关**；密码/证书一律走 External Secrets。
- 判断标准：这个值在 dev 和 prod 是否应该一样？一样就放 base，不一样才放环境文件。

| 环境 | 副本 | 镜像 | ClickHouse 库 | 额外资源 |
| --- | --- | --- | --- | --- |
| dev | 1 | `latest` | `dw_treasury_dev` | 无 |
| sit | 2 | digest | `dw_treasury_sit` | 无 |
| uat | 3 | digest | `dw_treasury_uat` | 无 |
| prod | 4+ | digest | `dw_treasury` | PDB、HPA、拓扑打散 |

### 2.2 参考卡：chart 结构与四个坑

```text
charts/treasury-app/
├── Chart.yaml
├── values.yaml                 # 公共默认值（不含任何密钥）
├── values-dev.yaml             # 差量覆盖
├── values-sit.yaml
├── values-uat.yaml
├── values-prod.yaml
├── templates/
│   ├── _helpers.tpl            # 命名、label、镜像地址统一出口
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── hpa.yaml                # prod 启用
│   ├── pdb.yaml                # prod 启用
│   └── externalsecret.yaml     # Secret 由 External Secrets 注入
└── README.md
```

注意：**没有 `charts/clickhouse` 子 chart**。数据层的部署与升级属于数据平台团队，不随应用发布。

`values.yaml` 只放公共事实，环境文件只写差异：

```yaml
# values.yaml（公共默认）
global: { env: "", imageRegistry: asia-east1-docker.pkg.dev/my-proj/treasury }
image:  { repository: treasury-app, tag: "", digest: "" }   # 必须由 CI 传入
replicaCount: 2
config:
  logLevel: info
  clickhouse:
    host: clickhouse.data.svc.cluster.local
    httpPort: 8123
    database: dw_treasury
    cluster: treasury
secretRefs:
  clickhouse: clickhouse-credentials
```

```yaml
# values-prod.yaml（只写差异）
global: { env: prod }
replicaCount: 4
image: { digest: sha256:9f2c... }          # 生产锁 digest
resources:
  requests: { cpu: 500m, memory: 1Gi }
  limits:   { cpu: 2,    memory: 2Gi }
autoscaling: { enabled: true, maxReplicas: 12 }
podDisruptionBudget: { enabled: true, minAvailable: 3 }
topologySpread: { enabled: true }
```

**四个必踩的坑：**

| 坑 | 现象 | 修正 |
| --- | --- | --- |
| 镜像 tag 为空 | 默默部署成 `:latest`，无法回滚 | `required` 强制 tag/digest，渲染失败 |
| 多环境命名冲突 | 资源互相覆盖 | `fullname` 带 env + 每环境独立 namespace |
| 数据层塞进 chart | 应用发布触发数据库重启 | ClickHouse 独立交付，只注入连接信息 |
| Secret 写进 values | 密码进 Git | ExternalSecret + Workload Identity，values 零明文 |

### 2.3 Lab 1：四环境渲染与差异评审（20 min）

**① 业务场景**
明天要用同一份 chart 发 prod。没人确认过 dev/sit/uat/prod 四份 values 是否真的只差"该差的部分"，也怕 prod 误用 `latest` 或把密码写进 values。你需要拿出可复核的证据。

**② 动手任务**

> 材料：完整 chart 文件已内联在 §11.F；也可以直接使用仓库里的 `docs/sessions/labs/helm/treasury-app`。

```bash
# 在仓库根目录执行
cd docs/sessions/labs/helm/treasury-app

# 1) 静态检查
helm lint .

# 2) 四环境渲染（bash / Git Bash / WSL）
for env in dev sit uat prod; do
  helm template treasury . -n treasury-$env -f values-$env.yaml > render-$env.yaml
  echo "== $env =="; grep -E "replicas:|image:|CLICKHOUSE_HOST|host:" render-$env.yaml | head -8
done

# 3) 危险动作演示：不传 tag/digest，应该渲染失败
helm template treasury . -n treasury-dev 2>&1 | tail -2

# 4) 明文密钥扫描（期望无输出）
grep -riE "password:\s*['\"]?[A-Za-z0-9@#$%^&*]{6,}" render-*.yaml || echo "OK: no plaintext secret"
```

PowerShell 等价写法：

```powershell
Set-Location docs/sessions/labs/helm/treasury-app
helm lint .
foreach ($env in 'dev','sit','uat','prod') {
  helm template treasury . -n "treasury-$env" -f "values-$env.yaml" | Out-File -Encoding utf8 "render-$env.yaml"
}
Select-String -Path render-prod.yaml -Pattern 'replicas:|image:|CLICKHOUSE_HOST|host:'
```

**③ 观察**

- 每个环境渲染出的资源数量：dev/sit/uat 各 **5** 个，prod **8** 个（多 PDB、HPA、ExternalSecret）。
- `render-prod.yaml` 的 `image:` 是 `...@sha256:...`，`render-dev.yaml` 是 `...:latest`。
- 四个环境的 `CLICKHOUSE_HOST` 不同，`database` 不同。
- 第 3 步必须报错：`image.tag 或 image.digest 必须至少提供一个`。
- 第 4 步没有任何命中。

**④ 讲师讲解卡（≤3 点）**

1. `helm lint` 只校验模板语法与 values 结构，**不校验跨环境语义**；语义要靠渲染结果对比。
2. `required` 把"漏传配置"从运行时故障提前到渲染时失败，这是 Helm 最值钱的一道闸。
3. 环境差异应该只有"数字和地址"；一旦出现"模板分支"，说明抽象错了。

**⑤ 挑战变式**

- 把 `values-prod.yaml` 的 `replicaCount` 改成 1，保持 `minAvailable: 3`。渲染会成功吗？这说明 Helm 不校验什么？
- 把 `_helpers.tpl` 里 `fullname` 的 `-{{ .Values.global.env }}` 去掉，在 `treasury-prod` 与 `treasury-dev` 各渲染一次，观察资源名是否还唯一。

**⑥ 验收与预期结果**

| 检查 | 命令 | 预期 |
| --- | --- | --- |
| lint | `helm lint .` | `0 chart(s) failed`，仅有 base values 的 1 条 required WARN |
| 四环境渲染 | 任务 2 的循环 | 4 个 `render-*.yaml` 均生成，无报错 |
| 资源数 | `grep -c '^kind:' render-prod.yaml` | **8**；dev/sit/uat 各 **5** |
| 镜像策略 | `grep 'image:' render-prod.yaml render-dev.yaml` | prod 为 `@sha256:`，dev 为 `:latest` |
| 明文密钥 | 任务 4 | 输出 `OK: no plaintext secret` |
| 漏传防护 | 任务 3 | 渲染失败并给出 required 提示 |

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Error: found in Chart.yaml, but missing in charts/ directory` | 目录不在 chart 根 | `cd docs/sessions/labs/helm/treasury-app` 后再执行 |
| `required ... image.tag 或 image.digest` | 只用了 base values | 用 `-f values-<env>.yaml`，或 `--set image.tag=...` |
| `values-prod.yaml: yaml: line N` | YAML 缩进错 | 用 `helm lint` 先定位 |
| PowerShell 下 `curl` 行为异常 | `curl` 是 `Invoke-WebRequest` 别名 | 统一写 `curl.exe` |

> M1 一句话：**Chart 是应用，values 是配置，digest 是通行证，namespace 是边界；数据库不归它管。**

---

## 3. M2 · ClickHouse 生产架构：分片、副本、Keeper、ON CLUSTER

### 3.1 概念卡：从单机到生产版

单机 `MergeTree` 在生产上有三个致命问题：**没有冗余、没有水平扩展、没有一致性 DDL**。
生产版三件套：**ReplicatedMergeTree（副本）+ Distributed（分片）+ Keeper（元数据协调）**。

```text
                        ┌─────────────────────────────┐
                        │   ClickHouse Keeper × 3     │  quorum = 2
                        └──────────────┬──────────────┘
                                       │ 元数据/复制日志
        ┌──────────────────────────────┼──────────────────────────────┐
┌───────▼────────┐            ┌────────▼───────┐            ┌─────────▼──────┐
│  shard 1       │            │  shard 2       │            │  shard 3       │
│  replica 1 / 2 │            │  replica 1 / 2 │            │  replica 1 / 2 │
└───────┬────────┘            └────────┬───────┘            └─────────┬──────┘
        └──────────────────────────────┼──────────────────────────────┘
                        ┌──────────────▼──────────────┐
                        │  Distributed 表（查询入口）  │
                        └─────────────────────────────┘
```

- **Shard**：数据水平切分，决定**存储容量和写入吞吐**。
- **Replica**：同一分片的完整拷贝，决定**可用性和读吞吐**。
- **Keeper**：存复制日志、DDL 队列、分布式锁；**节点数必须是奇数**。

**三条硬纪律（后面每个 Lab 都会复验）：**

1. 所有 `CREATE / ALTER / DROP / RENAME` 必须带 `ON CLUSTER '{cluster}'`，否则制造配置漂移。
2. Keeper 路径必须是 `/clickhouse/tables/{shard}/{db}/{table}`，漏 `{shard}` 会让分片共用复制日志。
3. `{replica}` 必须全局唯一（通常用 Pod 名或 `shard-replica` 编号）。

**标准双表模式**：本地表存数据（`_rmt` / `_rrmt` / `_ramt`），Distributed 表只做查询与写入入口（`_dmt`）。

```text
写入：应用 → _dmt（5k~100k 行/批）→ 按分片键哈希 → 各分片本地表 → 副本异步复制
查询：SELECT ... FROM _dmt → 各分片本地聚合 → 入口节点归并返回
```

### 3.2 Lab 2：副本、quorum 与漂移检测（30 min）

**① 业务场景**
线上要新建一张交易流水表。有人主张"登录哪台就在哪台建表"，结果半年后两台机器的表结构不一致，报表时而报"缺列"。你要亲手验证四件事：DDL 是否广播、副本是否各存一份、强一致写入的边界、以及"只在一台建表"如何被发现。

**② 动手任务**

**实验 A：拓扑与 Distributed DDL**

```sql
-- A1 看拓扑：应为 1 shard × 2 replicas
SELECT cluster, shard_num, replica_num, host_name, is_local
FROM system.clusters
WHERE cluster = 'treasurycluster'
ORDER BY shard_num, replica_num;

-- A2 确认 Keeper 会话正常（至少 1 行）
SELECT count() AS keeper_connections FROM system.zookeeper_connection;

-- A3 建本地复制表 + 查询入口
CREATE TABLE lab_treasury.tmp_cluster_check_rmt ON CLUSTER '{cluster}'
(
    id UInt64,
    ts DateTime64(3)
)
ENGINE = ReplicatedMergeTree('/clickhouse/tables/{shard}/lab_treasury/tmp_cluster_check_rmt', '{replica}')
ORDER BY id;

CREATE TABLE lab_treasury.tmp_cluster_check_dmt ON CLUSTER '{cluster}'
AS lab_treasury.tmp_cluster_check_rmt
ENGINE = Distributed('{cluster}', 'lab_treasury', 'tmp_cluster_check_rmt', id);

-- A4 一次写入 10,000 行，要求至少 2 个副本落盘
INSERT INTO lab_treasury.tmp_cluster_check_dmt
SELECT number, now64(3) FROM numbers(10000)
SETTINGS insert_quorum = 2;

SELECT hostName(), count()
FROM clusterAllReplicas('{cluster}', lab_treasury.tmp_cluster_check_rmt)
GROUP BY hostName() ORDER BY hostName();
```

**实验 B：副本可见性与复制队列**

```sql
-- B1 再写 20,000 行（不带 quorum），写入总数为 30,000
INSERT INTO lab_treasury.tmp_cluster_check_dmt
SELECT number + 10000, now64(3) FROM numbers(20000);

-- B2 等 1 秒，在两个副本上分别数
SELECT hostName(), count()
FROM clusterAllReplicas('{cluster}', lab_treasury.tmp_cluster_check_rmt)
GROUP BY hostName() ORDER BY hostName();

-- B3 副本状态与复制队列
SELECT table, is_leader, is_readonly, queue_size, absolute_delay
FROM system.replicas
WHERE database = 'lab_treasury' AND table = 'tmp_cluster_check_rmt';

SELECT count() AS queue_entries
FROM system.replication_queue
WHERE table = 'tmp_cluster_check_rmt';
```

**实验 C：quorum 的边界**

```sql
-- 集群只有 2 个副本，quorum=3 必然失败
INSERT INTO lab_treasury.tmp_cluster_check_dmt
SELECT number + 30000, now64(3) FROM numbers(10)
SETTINGS insert_quorum = 3, insert_quorum_timeout = 3000;
```

**实验 D：制造并发现一次配置漂移**

```sql
-- D1 故意不带 ON CLUSTER：只会在当前节点建表
CREATE TABLE lab_treasury.tmp_drift_rmt
(
    id UInt64
)
ENGINE = MergeTree
ORDER BY id;

-- D2 数一数几个 host 有这张表（预期 1 个）
SELECT hostName(), count() AS hosts
FROM clusterAllReplicas('{cluster}', system.tables)
WHERE database = 'lab_treasury' AND name = 'tmp_drift_rmt'
GROUP BY hostName();

-- D3 清理（IF EXISTS 保证没有表的节点也不报错）
DROP TABLE IF EXISTS lab_treasury.tmp_drift_rmt ON CLUSTER '{cluster}';
```

**③ 观察**

- A1 返回 **2 行**：`(1,1,clickhouse1)`、`(1,2,clickhouse2)`；只有当前节点 `is_local=1`。
- A2 返回 `keeper_connections = 1`；A4 后两个副本各 **10000** 行。
- B2 等 1 秒后，两个副本各 **30000** 行；B3 的 `queue_size=0`、`absolute_delay=0`、`queue_entries=0`。
- C 报 `Code: 285 ... TOO_FEW_LIVE_REPLICAS`（2 个存活副本 < 请求的 3）。
- D2 只返回 **1 个 host**——这就是配置漂移；D3 之后为 0。
- Keeper 路径可见 `/clickhouse/tables/1/lab_treasury/tmp_cluster_check_rmt`（`1` 来自 `{shard}` 宏）。

**④ 讲师讲解卡（≤3 点）**

1. `ON CLUSTER` 是"入口节点把 DDL 写进 Keeper，各节点领取执行"，不是客户端挨个连；失败会重试并记录在 `system.distributed_ddl_queue`。
2. 默认写入是**异步复制**：写成功不等于所有副本都有；`insert_quorum` 是强一致旋钮，超过存活副本数会直接报 285。
3. 漂移不会自己暴露，只有 `clusterAllReplicas` 对比才看得见；所以 DDL 必须统一走 `ON CLUSTER`，并把它做成 CI 检查。

**⑤ 挑战变式**

- 把 A3 的 Keeper 路径去掉 `{shard}`，再建一张 `tmp_no_shard_rmt`。单分片下它照样能跑——请说明：3 分片环境为什么会"数据串片"？
- 在 B3 中查询 `log_max_index` 与 `log_pointer`，解释两者差值的含义；差值持续变大说明什么？

**⑥ 验收与预期结果**

```sql
-- 拓扑：2 行
SELECT count() AS rows FROM system.clusters WHERE cluster = 'treasurycluster';

-- 每副本：30000
SELECT hostName(), count()
FROM clusterAllReplicas('{cluster}', lab_treasury.tmp_cluster_check_rmt)
GROUP BY hostName() ORDER BY hostName();

-- 副本健康：两项都为 0
SELECT table, is_readonly, queue_size, absolute_delay
FROM system.replicas
WHERE database = 'lab_treasury' AND table = 'tmp_cluster_check_rmt';
```

| 检查 | 预期 |
| --- | --- |
| A1 拓扑行数 | `2` |
| A4 每副本 | `10000` |
| B2 每副本 | `30000` |
| B3 副本状态 | `is_readonly=0`、`queue_size=0`、`absolute_delay=0` |
| C quorum=3 | `Code: 285 TOO_FEW_LIVE_REPLICAS` |
| D2 漂移检测 | 只有 `1` 个 host 有表；清理后 `0` |
| Keeper 路径 | 含 `/1/`（来自 `{shard}` 宏） |

**⚠ 常见错误**

| 报错 / 现象 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 60. Table ... doesn't exist` | DDL 没带 `ON CLUSTER`，只在当前节点建了 | 补 `ON CLUSTER '{cluster}'` |
| `Code: 242. TABLE_IS_READ_ONLY` | Keeper 会话异常或副本名冲突 | 查 `system.replicas` 与 `system.zookeeper_connection` |
| `Code: 285. TOO_FEW_LIVE_REPLICAS` | `quorum` 大于存活副本数 | 这是实验预期；生产按副本数设置 quorum |
| `Code: 159. TIMEOUT_EXCEEDED` | quorum 等不到足够副本 | 确认副本在线，或调大 `insert_quorum_timeout` |
| `Code: 516. AUTHENTICATION_FAILED` | 密码 URL 未编码 | HTTP 用 `Lab%402026` |
| `Code: 62. Syntax error` | 一次 HTTP 发了多条 SQL | 用 `clickhouse-client --multiquery` 或 DBeaver |
| 两个副本行数短暂不一致 | 异步复制尚未完成 | 等 1 秒再查；持续不一致查 `system.replication_queue` |
| 行数不是 10000 / 30000 | 上次实验未清理，重复写入 | 先 `DROP TABLE IF EXISTS ... ON CLUSTER '{cluster}'` 再重跑 |

### 3.3 参考卡：运维必看与备份

```sql
-- 1) 副本健康（is_readonly=1 说明 Keeper 会话异常或磁盘满）
SELECT database, table, is_leader, is_readonly, queue_size, absolute_delay
FROM system.replicas WHERE database = 'lab_treasury';

-- 2) 卡住的 mutation
SELECT database, table, mutation_id, command, parts_to_do, is_done, latest_fail_reason
FROM system.mutations WHERE is_done = 0;

-- 3) 分区/part 数量（单分区活跃 part > 100 要警惕，> 300 拒绝写入）
SELECT database, table, partition, count() AS parts, sum(rows) AS rows,
       formatReadableSize(sum(bytes_on_disk)) AS size
FROM system.parts WHERE active AND database = 'lab_treasury'
GROUP BY database, table, partition ORDER BY parts DESC LIMIT 20;
```

- 备份不要 `cp` 数据目录；用 `clickhouse-backup` 或原生 `BACKUP DATABASE ... TO S3(...)`。
- 策略：全量每周 + 增量每日，保留 30 天；**每季度做一次真实恢复演练**。
- 恢复顺序：先确认 Keeper 拓扑一致，再按 `stg → dwd → dws → ads` 恢复。

---

## 4. M3 · 分层建模：stg / dim / dwd / dws / ads

### 4.1 概念卡：每层只回答一个问题

| 层 | 回答的问题 | 粒度 | 数据特征 | 典型引擎 |
| --- | --- | --- | --- | --- |
| `stg` 贴源层 | "源系统当时给了什么？" | 与源表一致 | 只追加、不加工、短保留 | ReplicatedMergeTree |
| `dim` 维度层 | "编码对应什么名称/属性？" | 维度主键唯一 | 缓慢变化维、可字典化 | ReplicatedReplacingMergeTree |
| `dwd` 明细层 | "一笔业务发生了什么？" | 业务事件（一订单一行） | 清洗、去重、补维、**宽表** | ReplicatedReplacingMergeTree |
| `dws` 汇总层 | "按主题、按天，指标是多少？" | 主题 + 周期 + 维度组合 | 预聚合、存聚合中间态 | ReplicatedAggregatingMergeTree |
| `ads` 应用层 | "看板/接口要展示什么？" | 直接面向页面/API | 窄表、指标已算好 | ReplicatedReplacingMergeTree |

**口诀：stg 不动脑，dim 做地基，dwd 做干净，dws 做聚合，ads 做面子。**

```text
源系统 → CDC/文件/API → Kafka
   → Flink / Spark / dbt（清洗、去重、join、反范式、编码映射都在这里）
   → ClickHouse stg（贴源落地，保留可追溯性）
   → ClickHouse dwd（宽表，一笔一行）
   → 物化视图 / 调度 → dws（预聚合中间态）
   → 调度整分区替换 → ads（看板直出）
```

为什么清洗/join 不放在 ClickHouse：CH 的强项是**列式扫描 + 向量化 + 高压缩**；它不擅长多表大 join（hash 表吃内存）、逐行更新、事务、复杂正则清洗。**把最重的加工留给 ETL，把最擅长的扫描聚合留给 CH。**

### 4.2 Lab 3：stg → dim → dwd 建模（45 min）

**① 业务场景**
业务问："这笔订单是谁家的、走哪个渠道、最后成功没有？"目前贴源表只有 `merchant_id`、`channel_code` 两个编码，看板每次都要 join 5 张表，慢且容易 OOM。你要在 ClickHouse 里建出"一笔订单一行、自带上下文"的宽表。

**② 动手任务**

```sql
-- 1) 贴源表（只追加）
CREATE TABLE lab_treasury.stg_payment_order_rmt ON CLUSTER '{cluster}'
(
    order_id      String,
    merchant_id   String,
    channel_code  LowCardinality(String),
    currency      LowCardinality(FixedString(3)),
    amount_minor  Int64,
    fee_minor     Int64,
    order_status  LowCardinality(String),
    biz_date      Date,
    created_at    DateTime64(3, 'Asia/Shanghai'),
    updated_at    DateTime64(3, 'Asia/Shanghai'),
    etl_batch_id  String,
    etl_loaded_at DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedMergeTree('/clickhouse/tables/{shard}/lab_treasury/stg_payment_order_rmt', '{replica}')
PARTITION BY toYYYYMM(biz_date)
ORDER BY (biz_date, merchant_id, order_id);

-- 2) 造 50,000 行数据
INSERT INTO lab_treasury.stg_payment_order_rmt
SELECT
    concat('O', toString(number))                                   AS order_id,
    concat('M', leftPad(toString(number % 50), 3, '0'))             AS merchant_id,
    ['ALIPAY', 'WECHAT', 'UNIONPAY'][(number % 3) + 1]              AS channel_code,
    'CNY'                                                           AS currency,
    toInt64((number % 100000) + 1000)                               AS amount_minor,
    toInt64(number % 100)                                           AS fee_minor,
    ['SUCCESS', 'FAILED', 'PENDING'][(number % 3) + 1]              AS order_status,
    toDate('2026-11-01') + (number % 28)                            AS biz_date,
    now64(3)                                                        AS created_at,
    now64(3)                                                        AS updated_at,
    'lab-batch-001'                                                 AS etl_batch_id,
    now64(3)                                                        AS etl_loaded_at
FROM numbers(50000);

-- 3) 维度表
CREATE TABLE lab_treasury.dim_merchant_rmt ON CLUSTER '{cluster}'
(
    merchant_id   String,
    merchant_name String,
    merchant_type LowCardinality(String),
    industry_code LowCardinality(String),
    region_code   LowCardinality(String),
    is_active     UInt8,
    version       UInt64,
    updated_at    DateTime64(3, 'Asia/Shanghai'),
    is_deleted    UInt8 DEFAULT 0
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/lab_treasury/dim_merchant_rmt', '{replica}', version)
ORDER BY merchant_id;

CREATE TABLE lab_treasury.dim_channel_rmt ON CLUSTER '{cluster}'
(
    channel_code LowCardinality(String),
    channel_name String,
    channel_type LowCardinality(String),
    is_active    UInt8,
    version      UInt64,
    updated_at   DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/lab_treasury/dim_channel_rmt', '{replica}', version)
ORDER BY channel_code;

INSERT INTO lab_treasury.dim_merchant_rmt
SELECT
    concat('M', leftPad(toString(number), 3, '0')),
    concat('商户', toString(number)),
    ['RETAIL', 'ECOMMERCE', 'SERVICES'][(number % 3) + 1],
    concat('IND_', toString(number % 10)),
    'CN-11',
    1,
    toUInt64(1),
    now64(3),
    0
FROM numbers(50);

INSERT INTO lab_treasury.dim_channel_rmt VALUES
('ALIPAY',   '支付宝',   'WALLET', 1, 1, now64(3)),
('WECHAT',   '微信支付', 'WALLET', 1, 1, now64(3)),
('UNIONPAY', '银联',     'CARD',   1, 1, now64(3));

-- 4) 小维度字典：查询时用 dictGet，避免 join
CREATE DICTIONARY lab_treasury.dim_merchant_dict ON CLUSTER '{cluster}'
(
    merchant_id   String,
    merchant_name String,
    merchant_type String
)
PRIMARY KEY merchant_id
SOURCE(CLICKHOUSE(DB 'lab_treasury' TABLE 'dim_merchant_rmt' USER 'default' PASSWORD ''))
LIFETIME(MIN 300 MAX 600)
LAYOUT(HASHED());

CREATE DICTIONARY lab_treasury.dim_channel_dict ON CLUSTER '{cluster}'
(
    channel_code String,
    channel_name String
)
PRIMARY KEY channel_code
SOURCE(CLICKHOUSE(DB 'lab_treasury' TABLE 'dim_channel_rmt' USER 'default' PASSWORD ''))
LIFETIME(MIN 300 MAX 600)
LAYOUT(HASHED());

-- 5) dwd 宽表：补维 + 派生列
CREATE TABLE lab_treasury.dwd_payment_order_rrmt ON CLUSTER '{cluster}'
(
    order_id         String,
    merchant_id      String,
    merchant_name    String,
    merchant_type    LowCardinality(String),
    channel_code     LowCardinality(String),
    channel_name     String,
    currency         LowCardinality(FixedString(3)),
    amount_minor     Int64,
    fee_minor        Int64,
    net_amount_minor Int64,
    amount_cny_minor Int64,
    order_status     LowCardinality(String),
    is_success       UInt8,
    biz_date         Date,
    created_at       DateTime64(3, 'Asia/Shanghai'),
    paid_at          DateTime64(3, 'Asia/Shanghai'),
    updated_at       DateTime64(3, 'Asia/Shanghai'),
    etl_batch_id     String,
    etl_loaded_at    DateTime64(3, 'Asia/Shanghai'),
    is_deleted       UInt8 DEFAULT 0
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/lab_treasury/dwd_payment_order_rrmt', '{replica}', updated_at)
PARTITION BY toYYYYMM(biz_date)
ORDER BY (biz_date, merchant_id, order_id);

CREATE TABLE lab_treasury.dwd_payment_order_dmt ON CLUSTER '{cluster}'
AS lab_treasury.dwd_payment_order_rrmt
ENGINE = Distributed('{cluster}', 'lab_treasury', 'dwd_payment_order_rrmt', cityHash64(order_id));

-- 6) ETL 已算好宽表，这里只做落表（不 join 大表）
INSERT INTO lab_treasury.dwd_payment_order_dmt
SELECT
    s.order_id,
    s.merchant_id,
    dictGet('lab_treasury.dim_merchant_dict', 'merchant_name', s.merchant_id) AS merchant_name,
    dictGet('lab_treasury.dim_merchant_dict', 'merchant_type', s.merchant_id) AS merchant_type,
    s.channel_code,
    dictGet('lab_treasury.dim_channel_dict', 'channel_name', s.channel_code)  AS channel_name,
    s.currency,
    s.amount_minor,
    s.fee_minor,
    s.amount_minor - s.fee_minor AS net_amount_minor,
    s.amount_minor               AS amount_cny_minor,
    s.order_status,
    if(s.order_status IN ('SUCCESS', 'SETTLED'), 1, 0) AS is_success,
    s.biz_date,
    s.created_at,
    s.created_at AS paid_at,
    s.updated_at,
    s.etl_batch_id,
    s.etl_loaded_at,
    0
FROM lab_treasury.stg_payment_order_rmt s;
```

**实验 7：维度版本与去重（SCD）**

```sql
-- 7.1 给 M000 写入一个新版本（version=2，名称变化）
INSERT INTO lab_treasury.dim_merchant_rmt VALUES
('M000', '商户0-新名', 'RETAIL', 'IND_0', 'CN-11', 1, 2, now64(3), 0);

-- 7.2 merge 前：可能看到两条（若后台已合并，则已是 50）
SELECT count() FROM lab_treasury.dim_merchant_rmt;          -- 51 或 50
SELECT count() FROM lab_treasury.dim_merchant_rmt FINAL;    -- 50

-- 7.3 查询侧取最新版本
SELECT merchant_id, argMax(merchant_name, version) AS merchant_name
FROM lab_treasury.dim_merchant_rmt
WHERE merchant_id = 'M000'
GROUP BY merchant_id;

-- 7.4 强制合并后再数
OPTIMIZE TABLE lab_treasury.dim_merchant_rmt ON CLUSTER '{cluster}' FINAL;
SELECT count() FROM lab_treasury.dim_merchant_rmt;          -- 50
```

**实验 8：分区裁剪与读取行数**

```sql
-- 8.1 带分区过滤：只读一个 granule（8192 行）
SELECT sum(amount_minor) FROM lab_treasury.dwd_payment_order_rrmt
WHERE biz_date = '2026-11-01' FORMAT JSON;

-- 8.2 不带过滤：读满 50000 行
SELECT sum(amount_minor) FROM lab_treasury.dwd_payment_order_rrmt FORMAT JSON;

-- 8.3 看优化器如何裁分区
EXPLAIN indexes = 1
SELECT sum(amount_minor) FROM lab_treasury.dwd_payment_order_rrmt
WHERE biz_date = '2026-11-01';
```

**③ 观察**

- `stg` 每个副本 **50000** 行；`dwd` 每个副本 **50000** 行。
- `dwd` 的 `merchant_name`、`channel_name` 已填充，空字符串数量为 0。
- 实验 7：`FINAL` 后始终是 **50** 行；`M000` 的名称变为 `商户0-新名`；`OPTIMIZE ... FINAL` 后不加 `FINAL` 也是 50。
- 实验 8：过滤查询 `rows_read=8192`，全表 `rows_read=50000`；`EXPLAIN` 出现 `Partition ... toYYYYMM(biz_date) in [202611, 202611]`。
- `SELECT * FROM lab_treasury.dim_merchant_dict LIMIT 3` 能直接读出名称。
- 宽表聚合查询（按商户）在 **1 秒内**返回，没有 join。

**④ 讲师讲解卡（≤3 点）**

1. `stg` 不做去重、不补维，只加 ETL 元数据；它的价值是"出问题时能回答源系统当时给了什么"。
2. `ReplicatedReplacingMergeTree(updated_at)` 保证同一 `order_id` 新版本覆盖旧版本，但**merge 前可能看到多条**，查询侧要用 `argMax` 兜底（Lab 7 验证）。
3. `dictGet` 把维表放内存做点查，比 `LEFT JOIN` 少一次 hash 构建；小维度（< 100 万行）优先字典。

**⑤ 挑战变式**

- 把 `dim_merchant_rmt` 的 `ORDER BY` 改成 `(merchant_id, version)`，再写两个版本，观察 `FINAL` 是否还能去重（提示：去重键是排序键前缀）。
- 把 `Distributed` 的分片键从 `cityHash64(order_id)` 改成 `merchant_id`。当前 1 分片看不出差异；请说明：如果 90% 查询按 `merchant_id` 聚合，多分片下哪种分片键更合适？

**⑥ 验收与预期结果**

```sql
-- 每副本 stg / dwd 行数：均为 50000
SELECT hostName(), count()
FROM clusterAllReplicas('{cluster}', lab_treasury.stg_payment_order_rmt)
GROUP BY hostName();

SELECT count() AS dwd_rows FROM lab_treasury.dwd_payment_order_dmt;

-- 补维是否成功：空名称应为 0
SELECT countIf(merchant_name = '') AS empty_merchant,
       countIf(channel_name = '')  AS empty_channel
FROM lab_treasury.dwd_payment_order_rrmt;

-- 字典可用
SELECT count() FROM lab_treasury.dim_merchant_dict;   -- 50
SELECT count() FROM lab_treasury.dim_channel_dict;    -- 3

-- 版本去重：FINAL 后 50 行；M000 为最新名称
SELECT count() FROM lab_treasury.dim_merchant_rmt FINAL;
SELECT merchant_id, argMax(merchant_name, version) AS merchant_name
FROM lab_treasury.dim_merchant_rmt
WHERE merchant_id = 'M000' GROUP BY merchant_id;

-- 分区裁剪：过滤查询的 rows_read 应远小于 50000
SELECT sum(amount_minor) FROM lab_treasury.dwd_payment_order_rrmt
WHERE biz_date = '2026-11-01' FORMAT JSON;
```

| 检查 | 预期 |
| --- | --- |
| `stg` 每副本 | 50000 |
| `dwd` 总数 | 50000 |
| 空维度名 | 0 / 0 |
| 商户字典 / 渠道字典 | 50 / 3 |
| 版本去重 | `FINAL` 后 50 行；M000 名称为 `商户0-新名` |
| 分区裁剪 | 过滤 `rows_read=8192`，全表 `50000` |
| 宽表按商户聚合 | < 1 s |

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 60. Table dim_merchant_dict doesn't exist` | 字典没建成或库名写错 | 先查 `system.dictionaries` |
| `Code: 47. Unknown identifier: merchant_name` | 字典未加载完成 | 等 `LIFETIME` 首次加载，或 `SYSTEM RELOAD DICTIONARY` |
| `Code: 62. Syntax error` 在 `CREATE DICTIONARY` | `SOURCE(...)` 参数格式错 | 对照本 Lab 的写法，注意 `USER 'default' PASSWORD ''` |
| `Code: 241. MEMORY_LIMIT_EXCEEDED` | 一次性聚合过多列 | 先按日期过滤，再聚合 |

### 4.3 Lab 4：dws 预聚合 + ads 直出（30 min）

**① 业务场景**
看板首页每天被打开几千次，每次都直接扫 5 万行 `dwd` 做聚合，越用越慢。你要把"算"变成"取"：用 `dws` 存聚合中间态，用 `ads` 直接给页面一行数据，并保证重跑幂等。

**② 动手任务**

```sql
-- 1) 汇总表：存聚合中间态
CREATE TABLE lab_treasury.dws_payment_daily_ramt ON CLUSTER '{cluster}'
(
    stat_date         Date,
    merchant_id       String,
    merchant_name     String,
    channel_code      LowCardinality(String),
    currency          LowCardinality(FixedString(3)),
    order_cnt_state   AggregateFunction(count),
    success_cnt_state AggregateFunction(countIf, UInt8),
    amount_state      AggregateFunction(sum, Int64),
    fee_state         AggregateFunction(sum, Int64),
    amount_cny_state  AggregateFunction(sum, Int64),
    max_updated_at    DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedAggregatingMergeTree('/clickhouse/tables/{shard}/lab_treasury/dws_payment_daily_ramt', '{replica}')
PARTITION BY toYYYYMM(stat_date)
ORDER BY (stat_date, merchant_id, channel_code, currency);

-- 2) 物化视图：只处理之后写入 dwd 的数据
CREATE MATERIALIZED VIEW lab_treasury.dws_payment_daily_mv ON CLUSTER '{cluster}'
TO lab_treasury.dws_payment_daily_ramt
AS
SELECT
    biz_date                      AS stat_date,
    merchant_id,
    any(merchant_name)            AS merchant_name,
    channel_code,
    currency,
    countState()                  AS order_cnt_state,
    countIfState(is_success = 1)  AS success_cnt_state,
    sumState(amount_minor)        AS amount_state,
    sumState(fee_minor)           AS fee_state,
    sumState(amount_cny_minor)    AS amount_cny_state,
    max(updated_at)               AS max_updated_at
FROM lab_treasury.dwd_payment_order_rrmt
GROUP BY biz_date, merchant_id, channel_code, currency;

-- 3) 回灌历史（物化视图不覆盖已有数据）
INSERT INTO lab_treasury.dws_payment_daily_ramt
SELECT
    biz_date,
    merchant_id,
    any(merchant_name),
    channel_code,
    currency,
    countState(),
    countIfState(is_success = 1),
    sumState(amount_minor),
    sumState(fee_minor),
    sumState(amount_cny_minor),
    max(updated_at)
FROM lab_treasury.dwd_payment_order_rrmt
GROUP BY biz_date, merchant_id, channel_code, currency;

-- 4) 查询必须用 -Merge
SELECT
    stat_date,
    merchant_name,
    channel_code,
    sumMerge(amount_cny_state)    AS amount_cny_minor,
    countMerge(order_cnt_state)   AS order_cnt,
    round(countMerge(success_cnt_state) / countMerge(order_cnt_state), 4) AS success_rate
FROM lab_treasury.dws_payment_daily_ramt
WHERE stat_date BETWEEN '2026-11-01' AND '2026-11-28'
GROUP BY stat_date, merchant_name, channel_code
ORDER BY amount_cny_minor DESC
LIMIT 20;

-- 5) ads：榜单页直接可查，含排名
CREATE TABLE lab_treasury.ads_merchant_rank_daily_rrmt ON CLUSTER '{cluster}'
(
    stat_date        Date,
    rank_no          UInt32,
    merchant_id      String,
    merchant_name    String,
    amount_cny_minor Int64,
    order_cnt        UInt64,
    success_rate     Float64,
    updated_at       DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/lab_treasury/ads_merchant_rank_daily_rrmt', '{replica}', updated_at)
PARTITION BY toYYYYMM(stat_date)
ORDER BY (stat_date, rank_no);

INSERT INTO lab_treasury.ads_merchant_rank_daily_rrmt
SELECT stat_date, rank_no, merchant_id, merchant_name,
       amount_cny_minor, order_cnt, success_rate, now64(3)
FROM
(
    SELECT *, row_number() OVER (PARTITION BY stat_date ORDER BY amount_cny_minor DESC) AS rank_no
    FROM
    (
        SELECT
            stat_date,
            merchant_id,
            any(merchant_name)          AS merchant_name,
            sumMerge(amount_cny_state)  AS amount_cny_minor,
            countMerge(order_cnt_state) AS order_cnt,
            countMerge(success_cnt_state) / countMerge(order_cnt_state) AS success_rate
        FROM lab_treasury.dws_payment_daily_ramt
        GROUP BY stat_date, merchant_id
    )
)
WHERE rank_no <= 10;
```

**实验 6：ads 整分区幂等重跑**

```sql
-- 6.1 记录当前行数（280）
SELECT count() FROM lab_treasury.ads_merchant_rank_daily_rrmt;

-- 6.2 删掉 2026-11 整个分区
ALTER TABLE lab_treasury.ads_merchant_rank_daily_rrmt ON CLUSTER '{cluster}'
DROP PARTITION '202611';

SELECT count() FROM lab_treasury.ads_merchant_rank_daily_rrmt;   -- 0

-- 6.3 回到第 5 步，把整段 INSERT INTO ads_merchant_rank_daily_rrmt 原样再执行一次
--     然后运行下面的查询，验证结果仍是 280，而不是 560
SELECT count() FROM lab_treasury.ads_merchant_rank_daily_rrmt;   -- 280

-- 6.4 确认只存在一个分区
SELECT DISTINCT partition
FROM system.parts
WHERE active AND database = 'lab_treasury' AND table = 'ads_merchant_rank_daily_rrmt';
```

**③ 观察**

- `dws_payment_daily_ramt` 共 **2100** 行（28 天 × 50 商户 × 3 渠道的组合数）。
- `dws` 的 `sumMerge(amount_state)` 合计等于 `dwd` 的 `sum(amount_minor)` 合计。
- `ads_merchant_rank_daily_rrmt` 共 **280** 行（28 天 × 每天 10 名），**每天恰好 10 行**，`rank_no` 从 1 到 10。
- 实验 6：`DROP PARTITION` 后为 **0**，重跑后回到 **280**；`system.parts` 只有分区 `202611`。
- 看板查询只读 `ads`，没有 join。

**④ 讲师讲解卡（≤3 点）**

1. `AggregateFunction` 存的是**中间态**，不能直接 `SELECT`；必须 `countMerge / sumMerge` 才能得到业务值。
2. 物化视图是**插入触发器**：只对创建之后写入 `dwd` 的数据生效，历史数据必须单独回灌（第 3 步）。
3. `ads` 只做"搬运 + 四则运算"；口径变化改 `dws`，不直接改 `ads`。

**⑤ 挑战变式**

- 向 `dwd_payment_order_dmt` 插入 100 条 `biz_date='2026-11-29'` 的数据。先预测 `dws` 行数变化，再查询验证物化视图是否自动生效。
- 把实验 6 改成"只重算最近 7 天"：只删 `202611` 里那 7 天的数据做不到（分区是按月），请说明为什么"按月分区 + 只重算 7 天"需要换成按天分区，或改用 `ReplacingMergeTree` 覆盖。

**⑥ 验收与预期结果**

```sql
-- dws 行数：2100
SELECT count() AS dws_rows FROM lab_treasury.dws_payment_daily_ramt;

-- dws 与 dwd 总额一致（两个值应相等）
SELECT
  (SELECT sum(sumMerge(amount_state)) FROM lab_treasury.dws_payment_daily_ramt) AS dws_sum,
  (SELECT sum(amount_minor) FROM lab_treasury.dwd_payment_order_rrmt)           AS dwd_sum;

-- ads 每天 10 行
SELECT stat_date, count() AS cnt
FROM lab_treasury.ads_merchant_rank_daily_rrmt
GROUP BY stat_date ORDER BY stat_date LIMIT 5;

-- 看板查询：20 行，1 秒内
SELECT stat_date, merchant_name, channel_code,
       sumMerge(amount_cny_state) AS amount_cny_minor,
       countMerge(order_cnt_state) AS order_cnt
FROM lab_treasury.dws_payment_daily_ramt
WHERE stat_date = '2026-11-28'
GROUP BY stat_date, merchant_name, channel_code
ORDER BY amount_cny_minor DESC LIMIT 20;

-- 幂等重跑：仍是 280，分区只有 202611
SELECT count() FROM lab_treasury.ads_merchant_rank_daily_rrmt;
SELECT DISTINCT partition FROM system.parts
WHERE active AND database = 'lab_treasury' AND table = 'ads_merchant_rank_daily_rrmt';
```

| 检查 | 预期 |
| --- | --- |
| `dws` 行数 | `2100` |
| `dws_sum` vs `dwd_sum` | 完全相等 |
| `ads` 每日行数 | `10`（首行 `2026-11-01, 10`） |
| 整分区重跑 | `DROP` 后 0，重跑后 `280` |
| 分区 | 只有 `202611` |
| 看板查询 | 20 行，< 1 s |

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 43. Illegal type AggregateFunction(...)` | 直接 `SELECT amount_state` | 改用 `sumMerge(...)` |
| `dws` 行数为 0 | 先建 MV 后没回灌，或先回灌后建 MV 但没新数据 | 执行第 3 步回灌 |
| `Code: 241. MEMORY_LIMIT_EXCEEDED` | 一次聚合过多维度 | 加日期过滤，分批回灌 |
| `ads` 每天超过 10 行 | 重复执行插入 | 重跑前按分区替换或 `TRUNCATE` |

### 4.4 参考卡：分层建模评审要点

| 层 | 必须回答 | 常见错误 |
| --- | --- | --- |
| `stg` | 是否只追加、保留源貌、有 ETL 元数据、TTL 30 天 | 在 stg 做去重/补维 |
| `dim` | 主键是否唯一、是否有版本列、软删而非硬删 | 维度表频繁 mutation |
| `dwd` | 粒度是否"一笔业务一行"、是否已补维、金额是否整数分 | 下游仍需 join |
| `dws` | 聚合是否 `State`、查询是否 `-Merge`、主题是否单一 | 用普通表存聚合值 |
| `ads` | 是否窄表、能否整分区替换、是否零 join | 在 ads 里做业务口径计算 |

> 建表模板见第 11 章；评审时逐条对照，不要凭记忆。

---

## 5. M4 · 命名规范：前缀=分层，后缀=对象类型

### 5.1 概念卡：一个好名字能省掉一次事故

```text
<layer>_<domain/business>_<object>[_<qualifier>]_<suffix>

stg_payment_order_rmt
 │      │       │     └── 引擎/对象类型后缀
 │      │       └──────── 业务实体
 │      └──────────────── 业务域
 └─────────────────────── 分层前缀
```

三条硬规则：

1. **全小写 + 下划线**，不用驼峰、不用中文、不用拼音缩写（行业通用缩写如 `amt`、`cnt` 除外）。
2. **前缀只能取** `stg` / `dwd` / `dws` / `ads` / `dim` / `tmp`。
3. **后缀必须一眼看出引擎或对象类型**，不允许"无后缀"的物理表。

| 后缀 | 引擎 / 对象 | 用于 |
| --- | --- | --- |
| `_rmt` | ReplicatedMergeTree | 只追加、不去重（stg、日志、事件流）；`dim_*_rmt` 为维度表固定约定 |
| `_rrmt` | ReplicatedReplacingMergeTree | 会更新、需去重（dwd、ads 快照） |
| `_ramt` | ReplicatedAggregatingMergeTree | 存聚合中间态（dws） |
| `_dmt` | Distributed | 查询入口，不存数据 |
| `_mv` | MaterializedView | 增量预聚合 |
| `_v` | View | 对外统一口径 |
| `_dict` | Dictionary | 小维度、编码映射 |

> **约定**：`dim_*_rmt` 是团队固定后缀——名字用 `_rmt`，引擎用 `ReplicatedReplacingMergeTree`，靠 `version` 列覆盖旧值。不要写成 `dim_*_rrmt`，也不要混用两种写法。

数据库命名：`dw_<domain>`（如 `dw_treasury`）；实验库固定 `lab_treasury`。不按层拆库。

### 5.2 Lab 5：命名评审与合规检查（10 min）

**① 业务场景**
你接手一套历史表：`payment_order`、`stg_order_all`、`dwd_payment_ReplacingMergeTree`……没人说得清哪张是贴源、哪张是宽表。上线前必须给出可执行的修正方案，并留一条能持续发现"不合规表"的检查 SQL。

**② 动手任务**

1. 先独立完成下表（左列 → 你的命名 + 理由），再与同事互评。

| 现有表名 | 你的命名 | 问题 |
| --- | --- | --- |
| `order_detail` |  | 无分层、无引擎 |
| `stg_order_all` |  | `_all` 不是合法后缀 |
| `dwd_payment_ReplacingMergeTree` |  | 引擎全名冗长 |
| `tmp_order_new` |  | 无日期、无清理策略 |
| `dws_payment_daily` |  | 缺聚合引擎后缀 |
| `ads_report` |  | 未体现页面/周期与引擎 |
| `dim_channel` |  | 缺引擎后缀 |
| `default.payment` |  | 业务表不应放 default 库 |

2. 用合规命名建一张账户维表，验证它确实落在两个副本上。

```sql
CREATE TABLE lab_treasury.dim_account_rmt ON CLUSTER '{cluster}'
(
    account_id   String,
    account_name String,
    account_type LowCardinality(String),
    currency     LowCardinality(FixedString(3)),
    is_active    UInt8,
    version      UInt64,
    updated_at   DateTime64(3, 'Asia/Shanghai'),
    is_deleted   UInt8 DEFAULT 0
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/lab_treasury/dim_account_rmt', '{replica}', version)
ORDER BY account_id;

INSERT INTO lab_treasury.dim_account_rmt
VALUES ('A001', '结算户', 'SETTLEMENT', 'CNY', 1, 1, now64(3), 0);
```

3. 建一张"故意不合规"的表，用检查 SQL 抓到它，再删掉。

```sql
CREATE TABLE lab_treasury.payment_order ON CLUSTER '{cluster}'
(
    id UInt64
)
ENGINE = MergeTree
ORDER BY id;

-- 找出命名不合规的 MergeTree 表（应返回 payment_order）
SELECT name, engine
FROM system.tables
WHERE database = 'lab_treasury'
  AND engine LIKE '%MergeTree%'
  AND NOT match(name, '^(stg|dwd|dws|ads|dim)_[a-z0-9_]+_(rmt|rrmt|ramt)$')
  AND name NOT LIKE 'tmp_%';

DROP TABLE lab_treasury.payment_order ON CLUSTER '{cluster}';
```

**③ 观察**

- `dim_account_rmt` 在 `clusterAllReplicas` 里出现 **2 次**（两个副本），引擎为 `ReplicatedReplacingMergeTree`。
- 检查 SQL 只返回 `payment_order`，其他表（`stg_*`、`dwd_*`、`dws_*`、`ads_*`、`dim_*`）都不命中。
- `tmp_*` 被显式排除：临时表允许短名，但必须带日期与 TTL。

**④ 讲师讲解卡（≤3 点）**

1. 命名不是审美问题：前缀决定**权限与生命周期策略**，后缀决定**读代码时对引擎语义的预期**。
2. `dim_` 用 `_rmt` 还是 `_rrmt`？维度会更新 → `_rrmt` + 版本列；这是"名字即契约"。
3. 检查 SQL 比口头规范有效：能进 CI 的规则才会被遵守。

**⑤ 挑战变式**

- 给 `tmp_order_new` 设计一个符合规范的替代名，要求带日期且能用 TTL 自动清理。
- 把检查 SQL 扩展为"同时检查是否带 `ON CLUSTER`"（提示：看 `system.tables.create_table_query` 或 `system.distributed_ddl_queue`）。

**⑥ 验收与预期结果**

```sql
-- 两个副本都有这张表
SELECT hostName(), name, engine
FROM clusterAllReplicas('{cluster}', system.tables)
WHERE database = 'lab_treasury' AND name = 'dim_account_rmt'
ORDER BY hostName();

-- 命名检查：0 行（payment_order 已删除）
SELECT name FROM system.tables
WHERE database = 'lab_treasury'
  AND engine LIKE '%MergeTree%'
  AND NOT match(name, '^(stg|dwd|dws|ads|dim)_[a-z0-9_]+_(rmt|rrmt|ramt)$')
  AND name NOT LIKE 'tmp_%';
```

| 检查 | 预期 |
| --- | --- |
| `dim_account_rmt` 副本数 | 2 行，引擎 `ReplicatedReplacingMergeTree` |
| 命名检查 | 0 行 |
| 评审表 | 8 项全部给出合规命名与理由 |

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 57. Table already exists` | 重复建表 | `DROP ... ON CLUSTER` 后重来 |
| 检查 SQL 命中合法表 | 正则写错（大小写/后缀） | 表名全小写；正则用 `^...$` |
| `dim_account_rmt` 只出现 1 次 | 没带 `ON CLUSTER` | 删表后重建，补 `ON CLUSTER '{cluster}'` |

### 5.3 参考卡：字段与常见反例

| 类型 | 规则 | 示例 |
| --- | --- | --- |
| 主键/外键 | `_id` | `order_id`, `merchant_id` |
| 时间点 | `_at`，`DateTime64(3, 'Asia/Shanghai')` | `created_at`, `paid_at` |
| 日期 | `_date`，`Date` | `biz_date`, `stat_date` |
| 金额 | `_minor`（整数分）或 `_amt`（Decimal） | `amount_minor`, `fee_minor` |
| 币种 | `currency`，`LowCardinality(FixedString(3))` | `CNY`, `USD` |
| 布尔 | `is_` 前缀，`UInt8` | `is_success`, `is_deleted` |
| 计数 | `_cnt` | `order_cnt` |
| 比率 | `_rate`，`Float64` | `success_rate` |
| 编码 | `_code` | `channel_code` |
| ETL 元数据 | `etl_` 前缀 | `etl_batch_id`, `etl_loaded_at` |

| 反例 | 问题 | 修正 |
| --- | --- | --- |
| `payment_order` | 无分层、无引擎 | `dwd_payment_order_rrmt` |
| `stg_order_all` | 后缀不合法 | `stg_payment_order_rmt` |
| `tmp_order_new` | 无法治理 | `tmp_payment_order_20261129` + TTL |
| `test` / `abc` | 无法识别 | 删除 |
| 数据库 `default` 堆业务表 | 权限/备份/迁移全乱 | 按域分库 `dw_*` |

---

## 6. M5 · 良好实践：把复杂度留在 ETL 之前

### 6.1 概念卡：先认清能力边界

| ClickHouse 擅长 | ClickHouse 不擅长 |
| --- | --- |
| 大宽表全列扫描 + 聚合 | 大表之间多对多 join |
| 高压缩（列存 + 编码 + ZSTD） | 单行更新（UPSERT 语义） |
| 向量化执行、实时写入 | 跨表事务 |
| 物化视图增量预聚合 | 复杂字符串清洗、正则替换 |
| 近似去重（`uniq`） | 超大规模精确去重（`uniqExact` 吃内存） |
| 分片水平扩展 | 高频点查（OLTP） |

**七条实践，一条结论：清洗、join、反范式化放在 ETL；CH 只做宽表、聚合、列扫描。**

| # | 实践 | 一句话 |
| --- | --- | --- |
| 1 | ETL 前置清洗与关联 | 跨 3 张以上大表 join / 多层正则 → ETL 的活 |
| 2 | 反范式化宽表优先 | dwd 冗余维度名，下游零 join |
| 3 | 能字典就不 join | 小维度 `dictGet`，O(1) 点查 |
| 4 | 批量 + 幂等 | ≥1k 行/批；`ReplacingMergeTree` 或整分区替换 |
| 5 | 分区/排序/编码 | 按月分区、过滤列在前、低基数 `LowCardinality` |
| 6 | 物化视图只做增量 | 历史数据单独回灌 |
| 7 | 查询三条纪律 | 带时间过滤、只选需要的列、去重优先 `argMax` |

### 6.2 Lab 6：ETL 边界——join、字典还是宽表（20 min）

**① 业务场景**
有人提议："别在 Flink 里做清洗了，直接把这 5 张源表同步进 ClickHouse，用 SQL join 出来更灵活。"你需要用读数证明：同样的结果，join 方案在 CH 里要付多少代价。

**② 动手任务**

```sql
-- A) 查询时 join：读 stg + dim 两张表
SELECT s.merchant_id, m.merchant_name, count(), sum(s.amount_minor)
FROM lab_treasury.stg_payment_order_rmt s
LEFT JOIN lab_treasury.dim_merchant_rmt m ON s.merchant_id = m.merchant_id
GROUP BY s.merchant_id, m.merchant_name
FORMAT JSON;

-- B) 查宽表：只读 dwd 一张表
SELECT merchant_id, merchant_name, count(), sum(amount_minor)
FROM lab_treasury.dwd_payment_order_rrmt
GROUP BY merchant_id, merchant_name
FORMAT JSON;

-- C) 三表 join：再叠加渠道维
SELECT s.channel_code, c.channel_name, count(), sum(s.amount_minor)
FROM lab_treasury.stg_payment_order_rmt s
LEFT JOIN lab_treasury.dim_channel_rmt c ON s.channel_code = c.channel_code
LEFT JOIN lab_treasury.dim_merchant_rmt m ON s.merchant_id = m.merchant_id
GROUP BY s.channel_code, c.channel_name
FORMAT JSON;

-- D) 字典：不 join，直接点查维表
SELECT s.merchant_id,
       dictGet('lab_treasury.dim_merchant_dict', 'merchant_name', s.merchant_id) AS merchant_name,
       count(), sum(s.amount_minor)
FROM lab_treasury.stg_payment_order_rmt s
GROUP BY s.merchant_id, merchant_name
FORMAT JSON;
```

记录每条 SQL 返回 JSON 末尾 `statistics` 里的 `rows_read`、`bytes_read`、`elapsed`，填入下表：

| 方案 | rows_read | bytes_read | elapsed |
| --- | --- | --- | --- |
| A 两表 join |  |  |  |
| B 宽表 |  |  |  |
| C 三表 join |  |  |  |
| D 字典 |  |  |  |

**③ 观察**

- A 的 `rows_read` ≈ **50,050**（stg 50,000 + dim 50）；B 为 **50,000**。
- C 的 `rows_read` ≈ **50,053**，但 `bytes_read` 与 `elapsed` 比 B 明显更大。
- D 的 `rows_read` 回到 **50,000**，且没有 hash 表构建；与 A 的 `elapsed` 对比即可看出差异。
- `rows_read` 只是入口指标；想量化内存，需要看 `system.query_log.memory_usage`（日志有 flush 延迟，等 10 秒再查）：

```sql
SELECT query, memory_usage, read_rows, query_duration_ms
FROM system.query_log
WHERE event_date = today() AND type = 'QueryFinish'
  AND query ILIKE '%dim_merchant%'
ORDER BY event_time_microseconds DESC
LIMIT 10;
```

**④ 讲师讲解卡（≤3 点）**

1. join 的代价不在"行数"，在**右表构建 hash 表的内存**与**逐行匹配的 CPU**；`rows_read` 只是冰山一角。
2. 字典/宽表把 join 前移到加载或 ETL 阶段，查询侧只剩列扫描。
3. 判断标准：**跨 3 张以上大表 join，或要正则/多层 case when，就该回 ETL。**

**⑤ 挑战变式**

- 把 C 的 join 顺序换一下（先 dim 后 stg），观察 `memory_usage` 是否变化，并解释原因。
- 用 `EXPLAIN` 对比 A 与 D 的执行计划，指出 hash join 与字典点查的差异。

**⑥ 验收与预期结果**

| 检查 | 预期 |
| --- | --- |
| A 的 `rows_read` | ≈ 50,050 |
| B 的 `rows_read` | 50,000 |
| C 的 `elapsed` | 大于 B（通常 2 倍以上） |
| D 的 `rows_read` | 50,000，且 `elapsed` 不大于 B |
| 结论 | 能说出"清洗/关联应在 Flink/Spark/dbt"的三条理由 |

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 241. MEMORY_LIMIT_EXCEEDED` | join 右表过大 | 改用字典/宽表，或先过滤再 join |
| `Code: 159. TIMEOUT_EXCEEDED` | 三表 join 超 60 s | 缩小时间范围，分批执行 |
| `FORMAT JSON` 输出被截断 | HTTP 客户端缓冲 | 用 `clickhouse-client` 或 DBeaver |

### 6.3 参考卡：分区、排序键与编码

```sql
PARTITION BY toYYYYMM(biz_date)          -- 大表按月；分区总数 ≤ 1000
ORDER BY (biz_date, merchant_id, order_id)  -- 过滤列在前，高基数在后
```

- 不按天分区（除非 > 100 GB/天）；不按 `user_id`/`order_id` 等高基数列分区。
- 排序键不超过 4–5 列；不要把 UUID / `trace_id` 放第一位。
- 低基数（< 1 万）用 `LowCardinality(String)`；时间戳用 `CODEC(Delta, ZSTD(1))`。
- 默认 `ZSTD(1)` 足够；不要给 `LowCardinality` 列再加复杂 codec。

---

## 7. M6 · 反模式清单（本课重点）

### 7.1 概念卡：20 条反模式总表

| # | 反模式 | 现象 | 修正 |
| --- | --- | --- | --- |
| 1 | 凡事都加 `FINAL` | 查询越来越慢 | `argMax` / 预聚合 / 小结果集才用 |
| 2 | 小批量高频 INSERT | `Too many parts` | 攒批 ≥ 1k 行；`async_insert` 兜底 |
| 3 | 频繁 UPDATE / DELETE | mutation 堆积 | `ReplacingMergeTree` + 版本列 |
| 4 | 单行删除 | 每次触发 mutation | 软删 + 定期整分区替换 |
| 5 | 大表多表 join | 内存爆、超时 | 宽表 / 字典 / ETL 侧 join |
| 6 | 在 CH 里做复杂清洗 | SQL 巨长、跑得慢 | 清洗放 Flink/Spark/dbt |
| 7 | 分区键选高基数列 | 分区爆炸 | 按月/按天，分区 ≤ 1000 |
| 8 | `ORDER BY` 首位放 UUID | 索引失效 | 过滤列在前，高基数在后 |
| 9 | 用 `Float64` 存金额 | 金额对不上 | `Int64` 分或 `Decimal` |
| 10 | 所有字符串都用 `String` | 存储大、扫描慢 | 低基数用 `LowCardinality` |
| 11 | `Nullable` 满天飞 | 查询慢 | 默认值/哨兵值代替 |
| 12 | 无 TTL | 磁盘爆 | 每层定义保留期 |
| 13 | 建表不带 `ON CLUSTER` | 表结构不一致 | 全部 DDL 走 `ON CLUSTER` |
| 14 | Keeper 路径漏 `{shard}` | 分片数据串 | 路径带 `{shard}` |
| 15 | 把 CH 当 OLTP | QPS 上不去 | 点查走 Redis/MySQL |
| 16 | 每次都全表 `count(*)` | 看板几十秒 | 预聚合到 dws/ads |
| 17 | 大表 `SELECT *` | 网络/内存放大 | 显式列名 |
| 18 | `uniqExact` 超大去重 | 内存 OOM | `uniq` 或预聚合 |
| 19 | 物化视图套物化视图 | 链路难排查 | 最多一层 MV |
| 20 | 建了 Distributed 却从不查 | 概念混淆 | 明确"本地表存、Distributed 查" |

### 7.2 Lab 7：反模式实测（40 min）

> 前置：Lab 3、Lab 4 已完成（`dwd` 5 万行、`dws` 已回灌）。

**① 业务场景**
线上三个告警同时来：写入报 `Too many parts`、报表查询越来越慢、`system.mutations` 堆积。你需要逐个复现，拿到"现象 → 根因 → 修正"的证据，而不是背结论。

**② 动手任务**

**7.2.1 小批量写入 → part 爆炸**

```sql
CREATE TABLE lab_treasury.tmp_parts_demo_rmt ON CLUSTER '{cluster}'
(
    id UInt64,
    payload String
)
ENGINE = ReplicatedMergeTree('/clickhouse/tables/{shard}/lab_treasury/tmp_parts_demo_rmt', '{replica}')
ORDER BY id;
```

用 200 次小批量写入（每批 100 行）：

```bash
for i in $(seq 1 200); do
  curl.exe -s "http://127.0.0.1:8123/?user=lab_student&password=Lab%402026" \
    --data-binary "INSERT INTO lab_treasury.tmp_parts_demo_rmt SELECT number + $((i*100)), repeat('x', 100) FROM numbers(100)" > /dev/null
done
```

PowerShell 等价写法：

```powershell
1..200 | ForEach-Object {
  $sql = "INSERT INTO lab_treasury.tmp_parts_demo_rmt SELECT number + $($_*100), repeat('x', 100) FROM numbers(100)"
  curl.exe -s "http://127.0.0.1:8123/?user=lab_student&password=Lab%402026" --data-binary $sql | Out-Null
}
```

再一次性写入 20,000 行：

```sql
INSERT INTO lab_treasury.tmp_parts_demo_rmt
SELECT number, repeat('x', 100) FROM numbers(20000);
```

**7.2.2 `FINAL` 的代价**

```sql
-- 制造 1,000 条重复版本（同 order_id，更新 updated_at）
INSERT INTO lab_treasury.dwd_payment_order_dmt
SELECT order_id, merchant_id, merchant_name, merchant_type, channel_code, channel_name,
       currency, amount_minor, fee_minor, net_amount_minor, amount_cny_minor,
       'SETTLED', 1, biz_date, created_at, paid_at, now64(3), 'lab-dedup', now64(3), 0
FROM lab_treasury.dwd_payment_order_rrmt
WHERE merchant_id = 'M000'
LIMIT 1000;

-- 方式 A：FINAL
SELECT count() FROM lab_treasury.dwd_payment_order_rrmt FINAL FORMAT JSON;

-- 方式 B：argMax
SELECT count() FROM
(
    SELECT order_id, argMax(order_status, updated_at) AS order_status
    FROM lab_treasury.dwd_payment_order_rrmt
    GROUP BY order_id
) FORMAT JSON;
```

**7.2.3 UPDATE / DELETE 的真实成本**

```sql
ALTER TABLE lab_treasury.dwd_payment_order_rrmt ON CLUSTER '{cluster}'
UPDATE fee_minor = fee_minor + 1
WHERE merchant_id = 'M001';

SELECT table, mutation_id, command, parts_to_do, is_done, latest_fail_reason
FROM system.mutations
WHERE table = 'dwd_payment_order_rrmt'
ORDER BY create_time DESC
LIMIT 3;
```

**7.2.4 触顶保护（资源限制）**

```sql
-- 单次扫描 25 亿行 > 20 亿上限
SELECT sum(number) FROM numbers(2500000000);

-- 把执行时间压到 1 秒，触发超时
SELECT sleep(3) SETTINGS max_execution_time = 1;
```

**7.2.5 并发上限（4）**

```bash
for i in $(seq 1 5); do
  curl.exe -s "http://127.0.0.1:8123/?user=lab_student&password=Lab%402026" \
    --data-binary "SELECT sleep(3)" &
done
wait
```

**7.2.6 `SELECT *` 的列放大**

```sql
-- A) 读所有列
SELECT * FROM lab_treasury.dwd_payment_order_rrmt LIMIT 1 FORMAT JSON;

-- B) 只读需要的列
SELECT order_id, amount_minor FROM lab_treasury.dwd_payment_order_rrmt
LIMIT 1 FORMAT JSON;
```

**7.2.7 `OPTIMIZE` 能救急，但不是方案**

```sql
-- 合并前
SELECT count() AS parts
FROM system.parts
WHERE active AND database = 'lab_treasury' AND table = 'tmp_parts_demo_rmt';

-- 强制合并（生产上代价很高，只用于实验）
OPTIMIZE TABLE lab_treasury.tmp_parts_demo_rmt ON CLUSTER '{cluster}' FINAL;

-- 合并后
SELECT count() AS parts
FROM system.parts
WHERE active AND database = 'lab_treasury' AND table = 'tmp_parts_demo_rmt';
```

**③ 观察**

- 7.2.1：`tmp_parts_demo_rmt` 总行数 **40000**，但 `system.parts` 的 part 数**远大于 1**（通常几十到上百，取决于后台 merge 进度）。
- 7.2.2：两种 `count()` **都是 50000**；但 `FINAL` 的 `elapsed` 与 `rows_read` 明显更高。
- 7.2.3：刚执行时 `parts_to_do=1`，稍后变 0、`is_done=1`；一次 update 重写了整个 part。
- 7.2.4：分别报 `TOO_MANY_ROWS`（Code 158）与 `TIMEOUT_EXCEEDED`（Code 159）。
- 7.2.5：5 个并发中至少 1 个返回 `TOO_MANY_SIMULTANEOUS_QUERIES`（Code 202）。
- 7.2.6：A 的 `bytes_read` 明显大于 B（列存只读选中的列）。
- 7.2.7：`OPTIMIZE ... FINAL` 后 part 数变为 **1**，但要记录它花了多久。

**④ 讲师讲解卡（≤3 点）**

1. 每次 INSERT 至少生成一个 part；`parts_to_delay_insert=150`、`parts_to_throw_insert=300` 是保护阈值，不是目标值。
2. `FINAL` 是 merge-on-read，单线程合并；`argMax` 可以并行、可下推，是去重的默认选择。
3. mutation 会**异步重写整个 part**，代价与数据量成正比且不可回滚；能用"追加新版本 + 查询取最新"就不要用 mutation。

**⑤ 挑战变式**

- 把 200 次小批量写入改成开启 `async_insert=1, wait_for_async_insert=1` 后再执行，观察 part 数与耗时变化。
- 用 `ALTER TABLE ... DELETE WHERE id < 100` 删除 100 行，观察 mutation 进度与 part 数，说明为什么生产不逐行删。

**⑥ 验收与预期结果**

```sql
-- 7.2.1 part 数与行数
SELECT table, count() AS parts, sum(rows) AS rows
FROM system.parts
WHERE active AND database = 'lab_treasury' AND table = 'tmp_parts_demo_rmt'
GROUP BY table;

-- 7.2.3 mutation 状态
SELECT mutation_id, command, parts_to_do, is_done
FROM system.mutations
WHERE table = 'dwd_payment_order_rrmt'
ORDER BY create_time DESC LIMIT 1;

-- 7.2.7 OPTIMIZE 后 part 数应为 1
SELECT count() AS parts
FROM system.parts
WHERE active AND database = 'lab_treasury' AND table = 'tmp_parts_demo_rmt';
```

| 检查 | 预期 |
| --- | --- |
| 7.2.1 行数 | 40000 |
| 7.2.1 part 数 | > 1（记录实际值，通常几十~上百） |
| 7.2.2 两种 count | 都是 50000；`FINAL` 更慢 |
| 7.2.3 mutation | `parts_to_do` 由 1 → 0，`is_done=1` |
| 7.2.4 两个报错 | `TOO_MANY_ROWS`、`TIMEOUT_EXCEEDED` |
| 7.2.5 并发 | 至少 1 个 `TOO_MANY_SIMULTANEOUS_QUERIES` |
| 7.2.6 列裁剪 | A 的 `bytes_read` > B |
| 7.2.7 OPTIMIZE | part 数变为 `1` |

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 252. Too many parts` | 小批量写入超过阈值 | 攒批；开启 `async_insert` |
| `Code: 241. MEMORY_LIMIT_EXCEEDED` | 大聚合/排序超 1 GiB | 加过滤、分批、依赖 spill |
| `Code: 202. TOO_MANY_SIMULTANEOUS_QUERIES` | 并发超过 4 | 这是实验预期；生产用连接池 + 队列 |
| `Code: 341. ... mutation` 卡住 | 大 part 重写慢 | 减小 mutation 范围，错峰执行 |
| PowerShell 循环写入全部失败 | 用了 `curl` 别名或引号转义 | 用 `curl.exe`，SQL 存入变量 |

### 7.3 参考卡：反模式自检脚本

```sql
-- 1) 哪些查询在用 FINAL
SELECT query, count() AS cnt, avg(query_duration_ms) AS avg_ms
FROM system.query_log
WHERE type = 'QueryFinish' AND query ILIKE '%FINAL%' AND event_date = today()
GROUP BY query ORDER BY cnt DESC LIMIT 20;

-- 2) 哪些表 part 过多
SELECT database, table, partition, count() AS parts
FROM system.parts WHERE active AND database LIKE 'lab_%'
GROUP BY database, table, partition HAVING parts > 100 ORDER BY parts DESC;

-- 3) 哪些表没有 TTL
SELECT database, name FROM system.tables
WHERE database LIKE 'dw_%' AND engine LIKE '%MergeTree%'
  AND create_table_query NOT ILIKE '%TTL%';

-- 4) 哪些表在 default 库
SELECT name FROM system.tables WHERE database = 'default';
```

> 生产上把库名换成 `dw_%`，并接入告警：part 数、mutation 堆积、`is_readonly`、`TOO_MANY_ROWS` 都应有阈值。

---

## 8. Lab 8 · 综合实战：资金流水全链路（30 min）

**① 业务场景**
资金看板明天上线，但现在只有"支付订单"链路，缺少"资金流水"：无法回答今日流入、流出、净额。你要在 30 分钟内补齐 `stg → dwd → dws → ads`，并让三条看板查询在 1 秒内返回。

**② 动手任务**

1. 新建 `stg_fund_flow_rmt`（贴源、只追加、30 天 TTL）。
2. 新建 `dwd_fund_flow_rrmt`（宽表：一笔流水一行，含方向、折算人民币金额）及 `dwd_fund_flow_dmt`。
3. 新建 `dws_fund_flow_daily_ramt`（天 × 账户 × 方向）及对应物化视图。
4. 新建 `ads_fund_overview_daily_rrmt`，每天一行：流入、流出、净额、笔数。
5. 造 2 万行流水（`IN` / `OUT` 交替），再回灌 / 生成 ads。

贴源表与造数（可直接执行）：

```sql
CREATE TABLE lab_treasury.stg_fund_flow_rmt ON CLUSTER '{cluster}'
(
    flow_id       String,
    order_id      String,
    account_id    String,
    direction     LowCardinality(String),   -- IN / OUT
    currency      LowCardinality(FixedString(3)),
    amount_minor  Int64,
    biz_date      Date,
    occurred_at   DateTime64(3, 'Asia/Shanghai'),
    etl_batch_id  String,
    etl_loaded_at DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedMergeTree('/clickhouse/tables/{shard}/lab_treasury/stg_fund_flow_rmt', '{replica}')
PARTITION BY toYYYYMM(biz_date)
ORDER BY (biz_date, account_id, flow_id)
TTL toDateTime(biz_date) + INTERVAL 30 DAY;

INSERT INTO lab_treasury.stg_fund_flow_rmt
SELECT
    concat('F', toString(number))                                  AS flow_id,
    concat('O', toString(number % 5000))                           AS order_id,
    concat('A', leftPad(toString(number % 200), 4, '0'))           AS account_id,
    if(intDiv(number, 200) % 2 = 0, 'IN', 'OUT')                   AS direction,
    'CNY'                                                          AS currency,
    toInt64((number % 50000) + 100)                                AS amount_minor,
    toDate('2026-11-01') + (number % 28)                           AS biz_date,
    now64(3)                                                       AS occurred_at,
    'lab-batch-flow-001'                                           AS etl_batch_id,
    now64(3)                                                       AS etl_loaded_at
FROM numbers(20000);
```

其余三层的表结构从第 11 章模板派生，要求：

| 层 | 表名 | 要求 |
| --- | --- | --- |
| dwd | `dwd_fund_flow_rrmt` + `dwd_fund_flow_dmt` | 宽表、一笔流水一行；`amount_cny_minor` 派生；`ReplacingMergeTree(updated_at)`；分片键 `cityHash64(flow_id)` |
| dws | `dws_fund_flow_daily_ramt` + `dws_fund_flow_daily_mv` | 按天 × 账户 × 方向；`countState / sumState`；查询用 `-Merge` |
| ads | `ads_fund_overview_daily_rrmt` | 每天一行：`total_in_cny_minor`、`total_out_cny_minor`、`net_cny_minor`、`total_flow_cnt` |

ads 生成方式（先删分区，再整批写入，保证重跑幂等）：

```sql
INSERT INTO lab_treasury.ads_fund_overview_daily_rrmt
SELECT
    stat_date,
    sumIf(sumMerge(amount_state), direction = 'IN')  AS total_in_cny_minor,
    sumIf(sumMerge(amount_state), direction = 'OUT') AS total_out_cny_minor,
    total_in_cny_minor - total_out_cny_minor         AS net_cny_minor,
    sum(sumMerge(flow_cnt_state))                    AS total_flow_cnt,
    now64(3)                                         AS updated_at
FROM lab_treasury.dws_fund_flow_daily_ramt
GROUP BY stat_date;
```

**③ 观察**

- `stg_fund_flow_rmt` 每个副本 **20000** 行；`dwd_fund_flow_rrmt` 总数 **20000**。
- `dws_fund_flow_daily_ramt` 行数 = 天 × 账户 × 方向的有效组合数（> 0）。
- `ads_fund_overview_daily_rrmt` 共 **28 行**（2026-11-01 至 2026-11-28），`net = in - out`。
- 三条看板查询都 < 1 s，且不出现 `dwd` 的 join。

**④ 讲师讲解卡（≤3 点）**

1. 新链路的顺序永远是 `stg → dwd → dws → ads`，每层只做自己那件事；不要跳层。
2. ads 用"删分区 + 整批写"最稳：重跑幂等，口径变化只改 dws。
3. 交付前用 `system.tables` / `system.replicas` 自证：表在两副本、引擎正确、命名合规。

**⑤ 挑战变式**

- 给 `ads_fund_overview_daily_rrmt` 增加"成功率"列（需要从 `dws_payment_daily_ramt` 取数），保持每天一行。
- 把 ads 的生成改成"只重算最近 7 天"，其余分区不动；写出对应的 `DROP PARTITION` 与 `INSERT`。

**⑥ 验收与预期结果**

```sql
-- Q1 最近 7 天资金净流入：7 行
SELECT stat_date, net_cny_minor
FROM lab_treasury.ads_fund_overview_daily_rrmt
WHERE stat_date >= toDate('2026-11-22')
ORDER BY stat_date;

-- Q2 单日 TOP 10 商户：10 行
SELECT rank_no, merchant_name, amount_cny_minor
FROM lab_treasury.ads_merchant_rank_daily_rrmt
WHERE stat_date = '2026-11-28'
ORDER BY rank_no;

-- Q3 渠道成功率：3 行
SELECT channel_code,
       countMerge(order_cnt_state) AS orders,
       round(countMerge(success_cnt_state) / countMerge(order_cnt_state), 4) AS success_rate
FROM lab_treasury.dws_payment_daily_ramt
GROUP BY channel_code
ORDER BY channel_code;
```

| 检查 | 预期 |
| --- | --- |
| `stg_fund_flow_rmt` 每副本 | 20000 |
| `dwd_fund_flow_rrmt` | 20000 |
| `ads_fund_overview_daily_rrmt` | 28 行，`net = in - out` |
| Q1 / Q2 / Q3 | 7 行 / 10 行 / 3 行 |
| 三条查询耗时 | 均 < 1 s |
| 命名与引擎 | 全部符合第 4/5 章规则，DDL 带 `ON CLUSTER` |

**交付物**：一个 `lab8_fund_flow.sql`（建表 + 造数 + ads 生成）+ 三条验收查询的输出。助教按第 10 章清单逐项验收，不打分。

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 43` 出现在 ads 生成 | 忘了 `-Merge` | `sumMerge(amount_state)` / `countMerge(flow_cnt_state)` |
| ads 行数 > 28 | 重复执行导致多版本 | 先 `DROP PARTITION` 再写，或查询用 `FINAL`/`argMax` |
| `net_cny_minor` 对不上 | `IN/OUT` 写反或金额未折算 | 检查 `direction` 取值与 `amount_cny_minor` |
| `stg` 每副本不是 20000 | 只写了一个副本或重复写入 | 用 `clusterAllReplicas` 核对；重跑前先清表 |

---

## 9. 讲师答疑卡

> 用法：学员做完 Lab 后按卡片提问，讲师只讲对应的一张卡；不设笔试、不背答案。

| # | 问题 | 讲解卡 |
| --- | --- | --- |
| 1 | ETL 都做完了，为什么还要 stg？ | 可追溯与责任边界：能回答"源系统当时给了什么"。stg 保留 30 天、只追加。 |
| 2 | ReplacingMergeTree 会丢数据吗？ | 不丢，会合并；merge 前可能看到多条，查询用 `argMax` 兜底。强一致去重在 ETL 做 upsert。 |
| 3 | 为什么不用 SummingMergeTree？ | 只对非排序键数值列求和，维度列取值不确定；生产更推荐 `AggregatingMergeTree` + `State/Merge`。 |
| 4 | 分片数怎么定？ | 按未来 18 个月数据量 ÷ 单分片容量；分片数一旦确定很难改。副本数按可用性要求。 |
| 5 | 为什么 DDL 都要 `ON CLUSTER`？ | 避免配置漂移；失败可重试，记录在 `system.distributed_ddl_queue`。 |
| 6 | 物化视图和定时任务怎么选？ | 实时、单表聚合 → MV；多表关联、复杂口径、可回刷 → 调度任务。不要 MV 套 MV。 |
| 7 | ClickHouse 能当主库吗？ | 不能：无事务、无行锁、更新代价高；只做分析副本，主数据在 MySQL/PG。 |
| 8 | dev 环境要不要副本？ | 不需要；1 shard × 1 replica 即可，但建表 SQL 必须与生产一致（都用 `ON CLUSTER` 与宏）。 |

---

## 10. Lab 交付验收清单

> 验收方式：按 Lab 交付物逐项勾选，**不考试、不打分**。全部勾选即完成课程。

### Lab 1（可选）· Helm 四环境

- [ ] `helm lint` 0 error（base values 允许 1 条 required WARN）
- [ ] dev/sit/uat 各渲染 5 个资源，prod 8 个
- [ ] prod 镜像用 digest，dev 允许 `latest`
- [ ] 渲染结果无明文密码
- [ ] 漏传 tag/digest 时渲染失败

### Lab 2 · 集群与副本

- [ ] `system.clusters` 返回 2 行（1 shard × 2 replicas）
- [ ] 实验 A 后两个副本各 10000 行，实验 B 后各 30000 行
- [ ] `system.replicas` 中 `queue_size=0`、`absolute_delay=0`
- [ ] `insert_quorum=3` 复现 `Code: 285 TOO_FEW_LIVE_REPLICAS`
- [ ] 不带 `ON CLUSTER` 建表后，`clusterAllReplicas` 只看到 1 个 host
- [ ] 能指出 Keeper 路径里的 `{shard}` 作用

### Lab 3 · stg / dim / dwd

- [ ] `stg` 每副本 50000 行，`dwd` 50000 行
- [ ] `merchant_name` / `channel_name` 无空值
- [ ] 两个字典可查（50 / 3）
- [ ] 维度写新版本后，`FINAL` 仍为 50 行，`argMax` 取到新名称
- [ ] 分区裁剪：过滤查询 `rows_read=8192`，全表 `50000`
- [ ] 宽表聚合 < 1 s

### Lab 4 · dws / ads

- [ ] `dws` 2100 行，与 `dwd` 聚合结果一致
- [ ] `ads` 每天 10 行，`rank_no` 从 1 开始
- [ ] `DROP PARTITION '202611'` 后为 0，重跑后回到 280
- [ ] 看板查询只读 `ads`，无 join

### Lab 5 · 命名

- [ ] 8 个反例全部给出合规命名与理由
- [ ] `dim_account_rmt` 落在两个副本
- [ ] 命名检查 SQL 能抓到不合规表

### Lab 6 · ETL 边界

- [ ] 记录 A/B/C/D 四组 `rows_read`、`bytes_read`、`elapsed`
- [ ] 能说出三条"清洗/关联放 ETL"的理由
- [ ] 能解释字典方案为什么比 join 少一次 hash 构建

### Lab 7 · 反模式

- [ ] 复现小批量写入的 part 膨胀，并记录 part 数
- [ ] `FINAL` 与 `argMax` 结果一致，但 `FINAL` 更慢
- [ ] 观察到 mutation `parts_to_do` 由 1 → 0
- [ ] 复现 `TOO_MANY_ROWS`、`TIMEOUT_EXCEEDED`、`TOO_MANY_SIMULTANEOUS_QUERIES`
- [ ] `SELECT *` 与显式列的 `bytes_read` 有量级差异
- [ ] `OPTIMIZE ... FINAL` 后 part 数变为 1

### Lab 8 · 综合实战

- [ ] `stg_fund_flow_rmt` 每副本 20000 行
- [ ] `dwd_fund_flow_rrmt` 20000 行
- [ ] `ads_fund_overview_daily_rrmt` 28 行，`net = in - out`
- [ ] Q1 / Q2 / Q3 分别 7 / 10 / 3 行，均 < 1 s

### 通用规范（所有 Lab 共同要求）

- [ ] 所有 DDL 带 `ON CLUSTER '{cluster}'`（Lab 2 的漂移演示除外）
- [ ] Keeper 路径带 `{shard}`，副本名唯一
- [ ] 金额用整数分或 `Decimal`，不用 `Float`
- [ ] 低基数字段用 `LowCardinality`
- [ ] 分区 ≤ 1000，排序键覆盖主要过滤列
- [ ] 每层有明确 TTL
- [ ] `dwd` 已宽表化，下游不再大 join
- [ ] `dws` 用 `AggregatingMergeTree` + `State/Merge`
- [ ] 没有全表 `FINAL`、小批量高频写、逐行 UPDATE/DELETE
- [ ] 没有把 ClickHouse 当 OLTP

---

## 11. 附录：建表模板与 Lab 资产

### A. stg 模板

```sql
CREATE TABLE IF NOT EXISTS {db}.stg_{entity}_rmt ON CLUSTER '{cluster}'
(
    -- 业务字段（与源表一一对应）
    etl_batch_id    String,
    etl_loaded_at   DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedMergeTree('/clickhouse/tables/{shard}/{db}/stg_{entity}_rmt', '{replica}')
PARTITION BY toYYYYMM({date_col})
ORDER BY ({date_col}, {business_key})
TTL toDateTime({date_col}) + INTERVAL 30 DAY
SETTINGS index_granularity = 8192;
```

### B. dwd 模板

```sql
CREATE TABLE IF NOT EXISTS {db}.dwd_{entity}_rrmt ON CLUSTER '{cluster}'
(
    -- 业务键 + 维度外键 + 冗余维度名称 + 度量 + 派生列
    updated_at      DateTime64(3, 'Asia/Shanghai'),
    etl_batch_id    String,
    etl_loaded_at   DateTime64(3, 'Asia/Shanghai'),
    is_deleted      UInt8 DEFAULT 0
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/{db}/dwd_{entity}_rrmt', '{replica}', updated_at)
PARTITION BY toYYYYMM({date_col})
ORDER BY ({date_col}, {dim_key}, {business_key})
TTL toDateTime({date_col}) + INTERVAL 365 DAY;
```

### C. dws 模板

```sql
CREATE TABLE IF NOT EXISTS {db}.dws_{topic}_ramt ON CLUSTER '{cluster}'
(
    stat_date       Date,
    {dim_cols},
    {metric}_state  AggregateFunction({func}, {type}),
    max_updated_at  DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedAggregatingMergeTree('/clickhouse/tables/{shard}/{db}/dws_{topic}_ramt', '{replica}')
PARTITION BY toYYYYMM(stat_date)
ORDER BY (stat_date, {dim_cols});
```

### D. ads 模板

```sql
CREATE TABLE IF NOT EXISTS {db}.ads_{page}_{period}_rrmt ON CLUSTER '{cluster}'
(
    stat_date       Date,
    -- 页面直接可用的指标列
    updated_at      DateTime64(3, 'Asia/Shanghai')
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/{db}/ads_{page}_{period}_rrmt', '{replica}', updated_at)
PARTITION BY toYYYYMM(stat_date)
ORDER BY (stat_date, {rank_or_dim});
```

### E. dim 模板

```sql
-- 约定：维度表沿用 dim_{entity}_rmt 后缀（引擎用 Replacing，版本列覆盖）
CREATE TABLE IF NOT EXISTS {db}.dim_{entity}_rmt ON CLUSTER '{cluster}'
(
    {entity}_id     String,
    {entity}_name   String,
    version         UInt64,
    updated_at      DateTime64(3, 'Asia/Shanghai'),
    is_deleted      UInt8 DEFAULT 0
)
ENGINE = ReplicatedReplacingMergeTree('/clickhouse/tables/{shard}/{db}/dim_{entity}_rmt', '{replica}', version)
ORDER BY {entity}_id;
```

### F. Lab 1 Helm chart 完整文件（可选模块）

按以下目录保存，即可直接执行 Lab 1；仓库副本在 [labs/helm/treasury-app](file:///d:/workspace/github/treasury-knowledge-center/docs/sessions/labs/helm/treasury-app)。

```text
treasury-app/
├── Chart.yaml
├── values.yaml
├── values-dev.yaml
├── values-sit.yaml
├── values-uat.yaml
├── values-prod.yaml
└── templates/
    ├── _helpers.tpl
    └── app.yaml
```

**Chart.yaml**

```yaml
apiVersion: v2
name: treasury-app
description: Lab chart - 无状态应用在 dev / sit / uat / prod 的差异化交付
type: application
version: 1.0.0
appVersion: "2026.11.29"
```

**values.yaml**

```yaml
global:
  env: ""                                   # dev / sit / uat / prod，由环境文件覆盖
  imageRegistry: asia-east1-docker.pkg.dev/my-proj/treasury
  imagePullPolicy: IfNotPresent

image:
  repository: treasury-app
  tag: ""            # 必须由 CI 传入 --set image.tag=<git-sha>
  digest: ""         # 生产用 digest 锁定，优先于 tag

replicaCount: 2

resources:
  requests: { cpu: 200m, memory: 512Mi }
  limits:   { cpu: 1,    memory: 1Gi }

autoscaling:
  enabled: false
  minReplicas: 2
  maxReplicas: 6
  targetCPUUtilizationPercentage: 70

# 应用配置（非密钥）。ClickHouse 是外部依赖，本 chart 不创建它。
config:
  logLevel: info
  clickhouse:
    host: clickhouse.data.svc.cluster.local
    httpPort: 8123
    database: dw_treasury
    cluster: treasury

# 密钥只引用，不落值
secretRefs:
  clickhouse: clickhouse-credentials

externalSecret:
  enabled: false
  secretStore: gcp-secret-manager

podDisruptionBudget:
  enabled: false
  minAvailable: 2

topologySpread:
  enabled: false
  topologyKey: topology.kubernetes.io/zone
  whenUnsatisfiable: DoNotSchedule

ingress:
  enabled: false
  className: gce-internal
  host: ""
```

**values-dev.yaml**

```yaml
global:
  env: dev
replicaCount: 1
image:
  tag: latest            # 仅 dev 允许浮动 tag
config:
  logLevel: debug
  clickhouse:
    host: clickhouse.dev.data.svc.cluster.local
    database: dw_treasury_dev
ingress:
  enabled: true
  host: treasury.dev.internal.example.com
resources:
  requests: { cpu: 100m, memory: 256Mi }
  limits:   { cpu: 500m, memory: 512Mi }
```

**values-sit.yaml**

```yaml
global:
  env: sit
replicaCount: 2
image:
  tag: sit-20261129
config:
  clickhouse:
    host: clickhouse.sit.data.svc.cluster.local
    database: dw_treasury_sit
ingress:
  enabled: true
  host: treasury.sit.internal.example.com
```

**values-uat.yaml**

```yaml
global:
  env: uat
replicaCount: 3
image:
  tag: uat-20261129
config:
  clickhouse:
    host: clickhouse.uat.data.svc.cluster.local
    database: dw_treasury_uat
ingress:
  enabled: true
  host: treasury.uat.internal.example.com
resources:
  requests: { cpu: 300m, memory: 768Mi }
  limits:   { cpu: 1,    memory: 1536Mi }
```

**values-prod.yaml**

```yaml
global:
  env: prod
replicaCount: 4
image:
  digest: sha256:9f2c0d7e4a1b6c8d2e5f7a9b0c1d3e5f7a9b1c3d5e7f9a0b2c4d6e8f0a1b3c5d   # 必须锁 digest
config:
  clickhouse:
    host: clickhouse.prod.data.svc.cluster.local
    database: dw_treasury
resources:
  requests: { cpu: 500m, memory: 1Gi }
  limits:   { cpu: 2,    memory: 2Gi }
autoscaling:
  enabled: true
  maxReplicas: 12
externalSecret:
  enabled: true
podDisruptionBudget:
  enabled: true
  minAvailable: 3
topologySpread:
  enabled: true
ingress:
  enabled: true
  host: treasury.internal.example.com
```

**templates/_helpers.tpl**

```text
{{- define "treasury-app.fullname" -}}
{{- printf "%s-%s" .Release.Name .Values.global.env | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "treasury-app.labels" -}}
app.kubernetes.io/name: treasury-app
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
env: {{ .Values.global.env }}
{{- end -}}
```

**templates/app.yaml**

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: {{ include "treasury-app.fullname" . }}
  labels:
    {{- include "treasury-app.labels" . | nindent 4 }}
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "treasury-app.fullname" . }}
  labels:
    {{- include "treasury-app.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  selector:
    matchLabels:
      app.kubernetes.io/name: treasury-app
      app.kubernetes.io/instance: {{ .Release.Name }}
  strategy:
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
  template:
    metadata:
      labels:
        app.kubernetes.io/name: treasury-app
        app.kubernetes.io/instance: {{ .Release.Name }}
        env: {{ .Values.global.env }}
    spec:
      serviceAccountName: {{ include "treasury-app.fullname" . }}
      {{- with .Values.topologySpread }}
      {{- if .enabled }}
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: {{ .topologyKey }}
          whenUnsatisfiable: {{ .whenUnsatisfiable }}
          labelSelector:
            matchLabels:
              app.kubernetes.io/name: treasury-app
              app.kubernetes.io/instance: {{ $.Release.Name }}
      {{- end }}
      {{- end }}
      containers:
        - name: app
          {{- if .Values.image.digest }}
          image: "{{ .Values.global.imageRegistry }}/{{ .Values.image.repository }}@{{ .Values.image.digest }}"
          {{- else }}
          image: "{{ .Values.global.imageRegistry }}/{{ .Values.image.repository }}:{{ required "image.tag 或 image.digest 必须至少提供一个" .Values.image.tag }}"
          {{- end }}
          imagePullPolicy: {{ .Values.global.imagePullPolicy }}
          ports:
            - name: http
              containerPort: 8080
          env:
            - name: LOG_LEVEL
              value: {{ .Values.config.logLevel | quote }}
            - name: CLICKHOUSE_HOST
              value: {{ .Values.config.clickhouse.host | quote }}
            - name: CLICKHOUSE_PORT
              value: {{ .Values.config.clickhouse.httpPort | quote }}
            - name: CLICKHOUSE_DB
              value: {{ .Values.config.clickhouse.database | quote }}
            - name: CLICKHOUSE_CLUSTER
              value: {{ .Values.config.clickhouse.cluster | quote }}
            - name: CLICKHOUSE_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: {{ .Values.secretRefs.clickhouse }}
                  key: password
          resources:
            {{- toYaml .Values.resources | nindent 12 }}
          readinessProbe:
            httpGet: { path: /actuator/health/readiness, port: http }
            initialDelaySeconds: 5
            periodSeconds: 10
          livenessProbe:
            httpGet: { path: /actuator/health/liveness, port: http }
            initialDelaySeconds: 20
            periodSeconds: 20
---
apiVersion: v1
kind: Service
metadata:
  name: {{ include "treasury-app.fullname" . }}
  labels:
    {{- include "treasury-app.labels" . | nindent 4 }}
spec:
  type: ClusterIP
  ports:
    - name: http
      port: 80
      targetPort: http
  selector:
    app.kubernetes.io/name: treasury-app
    app.kubernetes.io/instance: {{ .Release.Name }}
{{- if .Values.autoscaling.enabled }}
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: {{ include "treasury-app.fullname" . }}
  labels:
    {{- include "treasury-app.labels" . | nindent 4 }}
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: {{ include "treasury-app.fullname" . }}
  minReplicas: {{ .Values.autoscaling.minReplicas }}
  maxReplicas: {{ .Values.autoscaling.maxReplicas }}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: {{ .Values.autoscaling.targetCPUUtilizationPercentage }}
{{- end }}
{{- if .Values.podDisruptionBudget.enabled }}
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: {{ include "treasury-app.fullname" . }}
  labels:
    {{- include "treasury-app.labels" . | nindent 4 }}
spec:
  minAvailable: {{ .Values.podDisruptionBudget.minAvailable }}
  selector:
    matchLabels:
      app.kubernetes.io/name: treasury-app
      app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
{{- if .Values.ingress.enabled }}
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: {{ include "treasury-app.fullname" . }}
  labels:
    {{- include "treasury-app.labels" . | nindent 4 }}
spec:
  ingressClassName: {{ .Values.ingress.className }}
  rules:
    - host: {{ .Values.ingress.host }}
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: {{ include "treasury-app.fullname" . }}
                port:
                  name: http
{{- end }}
{{- if .Values.externalSecret.enabled }}
---
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: {{ .Values.secretRefs.clickhouse }}
  labels:
    {{- include "treasury-app.labels" . | nindent 4 }}
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: {{ .Values.externalSecret.secretStore }}
    kind: ClusterSecretStore
  target:
    name: {{ .Values.secretRefs.clickhouse }}
  data:
    - secretKey: password
      remoteRef:
        key: {{ .Values.global.env }}/clickhouse/app-password
{{- end }}
```

---

## 12. 一页纸总结

```text
形式：8 个 Lab，70% 动手 / 30% 讲解；按 Lab 交付物验收，不考试。
环境：一套应用 chart，四份 values，一个 digest，四个 namespace；数据库不在 chart 里。
架构：Keeper 三节点；分片存、副本保、Distributed 查；DDL 全走 ON CLUSTER。
建模：stg 贴源 → dim 地基 → dwd 宽表 → dws 预聚合 → ads 直出。
命名：前缀=分层（stg/dwd/dws/ads/dim），后缀=引擎（rmt/rrmt/ramt/dmt/mv/dict）。
习惯：清洗、join、反范式放 ETL；CH 只做宽表、聚合、列扫描。
禁区：FINAL 全表、小批量写、逐行更新删除、大 join、把 CH 当 OLTP。
实验：treasurycluster（1 shard × 2 replicas），账号 lab_student，库 lab_treasury。
```

> 最后一句送给团队：**ClickHouse 跑得快，是因为你提前把难的事情做完了；它跑得慢，通常是因为你把难的事情留给了它。**

