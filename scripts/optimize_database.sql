-- Orange.ai 数据库性能优化脚本
-- ===================================

-- 用户表索引优化
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_created_at ON users(created_at DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_subscription_tier ON users(subscription_tier);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_is_active ON users(is_active) WHERE is_active = true;

-- 视频任务表索引优化
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_video_tasks_user_id_created_at ON video_tasks(user_id, created_at DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_video_tasks_status ON video_tasks(status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_video_tasks_created_at ON video_tasks(created_at DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_video_tasks_user_status ON video_tasks(user_id, status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_video_tasks_processing ON video_tasks(status, created_at) WHERE status IN ('pending', 'processing');

-- 支付记录表索引优化
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_user_id_created_at ON payments(user_id, created_at DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_paypal_order_id ON payments(paypal_order_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);

-- 订阅记录表索引优化
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subscriptions_expires_at ON subscriptions(expires_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subscriptions_active ON subscriptions(user_id, status, expires_at) WHERE status = 'active';

-- 积分使用记录表索引优化（如果存在）
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_credit_usage_user_id_created_at ON credit_usage(user_id, created_at DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_credit_usage_task_id ON credit_usage(task_id);

-- 会话表索引优化（如果存在）
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_sessions_active ON user_sessions(user_id, expires_at) WHERE expires_at > NOW();

-- 分析表统计信息
ANALYZE users;
ANALYZE video_tasks;
ANALYZE payments;
ANALYZE subscriptions;

-- 设置数据库参数优化
-- 注意：这些设置需要重启PostgreSQL才能生效，建议在维护窗口执行

-- 共享缓冲区设置（建议设置为系统内存的25%）
-- ALTER SYSTEM SET shared_buffers = '256MB';

-- 工作内存设置
-- ALTER SYSTEM SET work_mem = '4MB';

-- 维护工作内存设置
-- ALTER SYSTEM SET maintenance_work_mem = '64MB';

-- 有效缓存大小设置
-- ALTER SYSTEM SET effective_cache_size = '1GB';

-- 随机页面成本设置（SSD硬盘建议设置为1.1）
-- ALTER SYSTEM SET random_page_cost = 1.1;

-- 检查点完成目标
-- ALTER SYSTEM SET checkpoint_completion_target = 0.9;

-- WAL缓冲区设置
-- ALTER SYSTEM SET wal_buffers = '16MB';

-- 默认统计目标
-- ALTER SYSTEM SET default_statistics_target = 100;

-- 重新加载配置（不需要重启的参数）
SELECT pg_reload_conf();

-- 查看当前数据库大小
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- 查看索引使用情况
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- 查看表的统计信息
SELECT 
    schemaname,
    tablename,
    n_tup_ins,
    n_tup_upd,
    n_tup_del,
    n_live_tup,
    n_dead_tup,
    last_vacuum,
    last_autovacuum,
    last_analyze,
    last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_live_tup DESC;
