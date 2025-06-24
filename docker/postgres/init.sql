-- Orange.ai 数据库初始化脚本

-- 创建数据库
CREATE DATABASE orangeai;

-- 使用数据库
\c orangeai;

-- 用户表
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    avatar_url VARCHAR(500),
    language VARCHAR(10) DEFAULT 'en',  -- 'en', 'zh'
    timezone VARCHAR(50) DEFAULT 'UTC',
    is_active BOOLEAN DEFAULT TRUE,
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 订阅表
CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    tier VARCHAR(20) NOT NULL DEFAULT 'free',  -- 'free', 'standard', 'pro', 'ultimate'
    status VARCHAR(20) NOT NULL DEFAULT 'active',  -- 'active', 'cancelled', 'expired'
    paypal_subscription_id VARCHAR(255),
    current_period_start TIMESTAMP,
    current_period_end TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户配额表
CREATE TABLE user_quotas (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    quota_type VARCHAR(20) NOT NULL,  -- 'lifetime', 'monthly'
    quota_month VARCHAR(7),  -- YYYY-MM格式，仅月度配额
    used_count INTEGER DEFAULT 0,
    total_quota INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, quota_type, quota_month)
);

-- 视频任务表
CREATE TABLE video_tasks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    task_type VARCHAR(20) NOT NULL, -- 'text_to_video', 'image_to_video'
    prompt TEXT,
    image_url VARCHAR(500),
    model VARCHAR(50) NOT NULL,
    duration INTEGER DEFAULT 6,
    resolution VARCHAR(10) DEFAULT '720p',
    camera_movements TEXT, -- JSON格式存储运镜方式
    status VARCHAR(20) DEFAULT 'preparing',  -- 'preparing', 'queueing', 'processing', 'success', 'fail'
    priority INTEGER DEFAULT 0,
    minimax_task_id VARCHAR(255),
    video_url VARCHAR(500),
    thumbnail_url VARCHAR(500),
    oss_video_key VARCHAR(500),
    oss_thumbnail_key VARCHAR(500),
    credits_consumed INTEGER DEFAULT 30,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- 支付记录表
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    paypal_payment_id VARCHAR(255) UNIQUE,
    subscription_id INTEGER REFERENCES subscriptions(id),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(20) NOT NULL,  -- 'pending', 'completed', 'failed'
    payment_method VARCHAR(20) DEFAULT 'paypal',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 邮件验证令牌表
CREATE TABLE email_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    token_type VARCHAR(20) NOT NULL,  -- 'email_verify', 'password_reset'
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引优化查询性能
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_video_tasks_user_id ON video_tasks(user_id);
CREATE INDEX idx_video_tasks_status ON video_tasks(status);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_email_tokens_token ON email_tokens(token);

-- 插入Free套餐的默认配置
INSERT INTO user_quotas (user_id, quota_type, used_count, total_quota) VALUES 
(0, 'free_template', 0, 2) ON CONFLICT DO NOTHING;
