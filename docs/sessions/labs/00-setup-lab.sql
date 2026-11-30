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
