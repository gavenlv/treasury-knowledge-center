# ClickHouse 实战 Lab 手册（纯实验版）

> 从《ClickHouse 生产级建模实战（Lab 驱动工作坊）》中抽取的学员用 Lab 手册。
> 只包含 **ClickHouse 动手实验**；不含环境搭建（setup）、账号/配额创建，也不含 Helm/GKE。
> 环境由讲师提前准备：集群 `treasurycluster`、实验库 `lab_treasury`、账号 `lab_student`。

## 0. 使用说明

### 0.1 前置条件（本手册不包含搭建步骤）

| 项目 | 值 |
| --- | --- |
| 集群 | `treasurycluster`（1 shard × 2 replicas，Keeper `keeper3`） |
| 实验库 | `lab_treasury` |
| 账号 | `lab_student` / `Lab@2026` |
| HTTP 入口 | `http://127.0.0.1:8123` |
| Native 入口 | `127.0.0.1:9000`（DBeaver / JDBC） |

> 实验账号已设置资源上限：单查询内存 1 GiB、单查询 60 s、并发 4、单次读取 20 亿行。Lab 7 会主动触顶验证这些限制。

### 0.2 执行方式

| 方式 | 适用 | 说明 |
| --- | --- | --- |
| DBeaver / DataGrip | 多语句脚本 | 连 `127.0.0.1:9000`，用户 `lab_student`，库 `lab_treasury` |
| `clickhouse-client` | 多语句脚本 | `--multiquery < lab.sql`，最适合跑完整 Lab |
| HTTP（`curl.exe`） | 单条语句、快速验证 | 一次只发一条 SQL；Windows 用 `curl.exe`，不要用 PowerShell 的 `curl` 别名 |

```bash
# 单条执行（Windows PowerShell 同样可用）
curl.exe -s "http://127.0.0.1:8123/?user=lab_student&password=Lab%402026" \
  --data-binary "SELECT version(), currentUser(), hostName()"

# 多语句脚本
clickhouse-client --host 127.0.0.1 --port 9000 \
  --user lab_student --password 'Lab@2026' --database lab_treasury --multiquery < lab.sql
```

> **Windows 提示：**
> - `for i in $(seq 1 200)` 是 bash 写法，用 **Git Bash / WSL** 执行；PowerShell 等价写法是 `1..200 | ForEach-Object { ... }`。
> - 多行 SQL 建议存成 `.sql` 文件用 `clickhouse-client --multiquery` 执行，避免 PowerShell 引号转义问题。
> - 每个 Lab 开始前先 `USE lab_treasury;`，或连接时带 `--database lab_treasury`。

### 0.3 Lab 顺序与产出

| Lab | 前置 | 产出 | 时长 |
| --- | --- | --- | --- |
| Lab 2 | 无 | 拓扑 + 双副本 + quorum + 漂移证据 | 30 min |
| Lab 3 | 无 | 5 万行 dwd + 版本去重 + 分区裁剪 | 45 min |
| Lab 4 | Lab 3 | 2100 行 dws + 280 行 ads + 幂等重跑 | 30 min |
| Lab 5 | 无 | 命名评审表 + 一张合规表 | 10 min |
| Lab 6 | Lab 3 | join / dict / 宽表三组读数 | 20 min |
| Lab 7 | Lab 3、Lab 4 | part / FINAL / mutation / 限流证据 | 40 min |
| Lab 8 | Lab 3、Lab 4 | 资金流水全链路 + 3 条验收查询 | 30 min |

> 建议顺序：Lab 2 → Lab 3 → Lab 4 → Lab 5 → Lab 6 → Lab 7 → Lab 8；Lab 5 可在任意时间插入。

### 0.4 数据重置（不含环境搭建）

- 只删自己建的表：`DROP TABLE IF EXISTS <table> ON CLUSTER '{cluster}';`
- 需要整库重置时，请讲师执行；本手册不提供账号、配额、库的初始化脚本。
- 每个 Lab 的验收 SQL 都可重复执行；重跑前先清理同名表。

---

## Lab 2：副本、quorum 与漂移检测（30 min）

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


## Lab 3：stg → dim → dwd 建模（45 min）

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


## Lab 4：dws 预聚合 + ads 直出（30 min）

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


## Lab 5：命名评审与合规检查（10 min）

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


## Lab 6：ETL 边界——join、字典还是宽表（20 min）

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


## Lab 7：反模式实测（40 min）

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


## Lab 8 · 综合实战：资金流水全链路（30 min）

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

其余三层的表结构从附录 A–E 模板派生，要求：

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
| 命名与引擎 | 全部符合 Lab 5 的命名规则，DDL 带 `ON CLUSTER` |

**交付物**：一个 `lab8_fund_flow.sql`（建表 + 造数 + ads 生成）+ 三条验收查询的输出。助教按文末《Lab 交付验收清单》逐项验收，不打分。

**⚠ 常见错误**

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `Code: 43` 出现在 ads 生成 | 忘了 `-Merge` | `sumMerge(amount_state)` / `countMerge(flow_cnt_state)` |
| ads 行数 > 28 | 重复执行导致多版本 | 先 `DROP PARTITION` 再写，或查询用 `FINAL`/`argMax` |
| `net_cny_minor` 对不上 | `IN/OUT` 写反或金额未折算 | 检查 `direction` 取值与 `amount_cny_minor` |
| `stg` 每副本不是 20000 | 只写了一个副本或重复写入 | 用 `clusterAllReplicas` 核对；重跑前先清表 |

---

---

## Lab 交付验收清单

> 验收方式：按 Lab 交付物逐项勾选，**不考试、不打分**。全部勾选即完成。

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

## 附录：建表模板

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
