# Orange.ai V1.0 Stage 3 开发计划
## 🎯 生产环境准备与上线阶段

**阶段目标**: 完成生产环境配置、核心功能测试验证、性能优化，确保系统可以稳定上线运营

**预计时间**: 2周  
**开始时间**: 2024年12月19日  
**目标上线**: 2025年1月3日  

---

## 📋 任务清单总览

### 🧪 1. 核心功能测试与验证 (优先级: P0)
- [ ] **视频生成模型基础测试** (简化)
- [ ] **支付流程端到端测试**
- [ ] **订阅升级/取消流程测试**
- [ ] **积分系统完整性测试**
- [ ] **用户认证流程测试**
- [ ] **国际化功能测试**

### 🌐 2. 生产环境基础设施 (优先级: P0)
- [ ] **域名配置与SSL证书**
- [ ] **真实PayPal生产环境对接**
- [ ] **阿里云OSS生产环境配置**
- [ ] **生产环境配置调整**

### 🚀 3. 现有服务器生产化配置 (优先级: P0)
- [ ] **环境变量生产化调整**
- [ ] **Nginx生产配置优化**
- [ ] **监控与日志配置**
- [ ] **数据备份策略**
- [ ] **安全配置加固**

### ⚡ 4. 性能优化与安全加固 (优先级: P1)
- [ ] **API性能优化**
- [ ] **数据库查询优化**
- [ ] **安全配置加固**
- [ ] **基础负载测试**

### 📚 5. 文档与合规 (优先级: P1)
- [ ] **用户实用指南文档**
- [ ] **服务条款与隐私政策** (中英文)

---

## 🧪 1. 核心功能测试与验证 (简化版)

### 1.1 视频生成模型基础测试

#### 文生视频测试
```
测试用例:
□ MiniMax-Hailuo-02: 文本转视频 + 6秒 + 768P (30积分)
□ T2V-01-Director: 文本转视频 + 6秒 + 720P (30积分)
□ 长提示词测试 (接近2000字符)
□ 中英文提示词测试
□ 敏感内容过滤测试
```

#### 图生视频测试
```
测试用例:
□ MiniMax-Hailuo-02: 图片转视频 + 6秒 + 768P (30积分)
□ I2V-01-Director: 图片转视频 + 6秒 + 720P (30积分)
□ 不同图片格式测试 (JPG/PNG)
□ 图片格式错误处理
□ 图片尺寸超限处理
```

#### 异常情况测试
```
测试场景:
□ 网络超时处理
□ API限流处理
□ 积分不足处理
□ 任务超时处理
□ 队列超限处理
```

### 1.2 支付流程端到端测试

#### PayPal生产环境测试
```
测试流程:
□ Free → Standard 升级 ($12.99)
□ Standard → Pro 升级 (差价$32)
□ Pro → Ultimate 升级 (差价$85)
□ 支付成功后积分立即更新
□ 支付失败处理
□ 支付取消处理
□ Webhook接收处理
```

#### 订阅管理测试
```
测试场景:
□ 自动续费成功
□ 自动续费失败
□ 手动取消订阅
□ 取消后到期降级
□ 积分重置机制
□ 订阅状态同步
```

### 1.3 积分系统完整性测试

#### 积分消费测试
```
测试场景:
□ 30积分任务扣费
□ 60积分任务扣费
□ 任务失败积分退还
□ 任务超时积分退还
□ 敏感内容积分退还
□ 积分余额实时更新
□ 积分消费历史记录
```

### 1.4 用户认证流程测试

#### 注册登录测试
```
测试流程:
□ 邮箱注册 + 邮件验证
□ 登录状态保持
□ Token刷新机制
□ 密码重置流程
□ 记住我功能
□ 登出清理状态
□ httpOnly Cookie安全性
```

#### WebSocket连接测试
```
测试场景:
□ 登录后自动连接
□ 任务状态实时推送
□ 连接断开重连
□ 多标签页同步
□ 认证失效处理
```

### 1.5 国际化功能测试

#### 语言切换测试
```
测试内容:
□ 英文（默认）界面完整性
□ 中文界面完整性
□ 语言切换实时生效
□ 用户设置保存
□ 错误信息国际化
□ 邮件模板国际化
□ 时区显示正确性
```

---

## 🌐 2. 生产环境基础设施

### 2.1 域名配置与SSL证书

#### 域名建议
```
主域名选择:
□ orangeai.video (推荐)
□ orange-ai.com
□ orangeai.app

DNS配置:
□ A记录: 域名 → 47.250.188.111
□ CNAME: www.域名 → 域名
```

#### SSL证书配置
```
证书选择:
□ Let's Encrypt (免费自动续期)
□ 阿里云SSL证书 (付费)

配置要求:
□ 自动HTTPS重定向
□ 证书自动续期
□ 安全头配置
```

### 2.2 真实PayPal生产环境对接

#### PayPal Business账户设置
```
配置清单:
□ 注册PayPal Business账户
□ 完成企业认证
□ 申请生产环境API凭据
□ 配置生产环境Webhook URL
□ 创建生产环境订阅计划
□ 小额实际支付测试
```

### 2.3 阿里云OSS生产环境配置

#### OSS Bucket配置
```
配置清单:
□ 创建生产环境专用Bucket
□ 配置访问权限和CORS
□ 配置生命周期规则
□ 更新后端OSS配置
```

---

## 🚀 3. 现有服务器生产化配置

### 3.1 关键注意事项

#### 🚨 开发环境转生产环境风险点

```
高风险项目:
□ 数据库数据丢失风险
□ 配置文件暴露风险
□ 开发调试信息泄露
□ 性能配置不当
□ 安全配置缺失
```

#### 📋 生产化检查清单

```
必须检查项:
□ 备份现有数据库
□ 备份现有文件
□ 更新环境变量为生产配置
□ 关闭调试模式
□ 更新日志级别
□ 检查敏感信息
□ 更新域名配置
□ 测试所有功能
```

### 3.2 环境变量生产化调整

#### 关键配置调整
```bash
# .env 文件调整
DEBUG=False                          # 关闭调试模式
ENVIRONMENT=production              # 设置为生产环境
SECRET_KEY=生产环境随机密钥          # 重新生成
DATABASE_URL=生产数据库连接         # 可能需要调整
PAYPAL_MODE=live                    # 切换到生产模式
PAYPAL_CLIENT_ID=生产环境ID         # 使用生产凭据
PAYPAL_CLIENT_SECRET=生产环境密钥   # 使用生产凭据
CORS_ORIGINS=https://yourdomain.com # 更新为实际域名
```

### 3.3 Nginx生产配置优化

#### SSL配置
```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL证书配置
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    
    # 安全头
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000";
    
    # 现有配置保持不变
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# HTTP重定向到HTTPS
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}
```

### 3.4 监控与日志配置

#### 日志级别调整
```python
# 后端日志配置
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'production': {
            'format': '{levelname} {asctime} {module} {process:d} {thread:d} {message}',
            'style': '{',
        },
    },
    'handlers': {
        'file': {
            'level': 'INFO',  # 生产环境不记录DEBUG
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': '/var/log/orangeai/backend.log',
            'maxBytes': 10*1024*1024,  # 10MB
            'backupCount': 5,
            'formatter': 'production',
        },
    },
    'loggers': {
        'app': {
            'handlers': ['file'],
            'level': 'INFO',
            'propagate': True,
        },
    },
}
```

### 3.5 数据备份策略

#### 自动备份配置
```bash
# 创建备份脚本
#!/bin/bash
# /root/backup_orangeai.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/orangeai"
mkdir -p $BACKUP_DIR

# 数据库备份
pg_dump -h localhost -U orangeai orangeai > "$BACKUP_DIR/db_backup_$DATE.sql"

# 文件备份
tar -czf "$BACKUP_DIR/files_backup_$DATE.tar.gz" /var/www/OrangeAI/uploads/

# 保留最近7天的备份
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

# 添加到crontab
# 0 2 * * * /root/backup_orangeai.sh
```

---

## ⚡ 4. 性能优化与安全加固

### 4.1 API性能优化

#### 查询优化
```python
# 数据库索引优化
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_video_tasks_user_id_created_at ON video_tasks(user_id, created_at DESC);
CREATE INDEX idx_video_tasks_status ON video_tasks(status);
```

#### 缓存策略
```python
# Redis缓存配置
REDIS_CONFIG = {
    'host': 'localhost',
    'port': 6379,
    'db': 0,
    'decode_responses': True,
    'max_connections': 20,
}

# 缓存用户信息
@cache_result(expire=3600)
def get_user_info(user_id):
    return user_service.get_user_by_id(user_id)
```

### 4.2 安全配置加固

#### 系统安全
```bash
# 防火墙配置
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw --force enable

# 文件权限
chmod 600 /var/www/OrangeAI/.env
chown root:root /var/www/OrangeAI/.env
```

#### 应用安全
```python
# 安全中间件配置
SECURITY_HEADERS = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
}
```

### 4.3 基础负载测试

#### 简单压力测试
```bash
# 使用ab测试工具
apt install apache2-utils

# 测试API端点
ab -n 100 -c 10 http://yourdomain.com/api/health

# 测试静态页面
ab -n 100 -c 10 http://yourdomain.com/
```

---

## 📚 5. 文档与合规

### 5.1 用户实用指南文档

#### 整合文档结构
```markdown
# Orange.ai 用户指南

## 1. 快速开始
- 账户注册与登录
- 首次生成视频

## 2. 功能使用
- 视频生成模型选择
- 运镜功能使用
- 文件上传要求

## 3. 订阅与计费
- 套餐对比说明
- 积分系统说明
- 支付方式

## 4. 账户管理
- 个人信息设置
- 语言切换
- 密码重置

## 5. 常见问题
- 生成失败处理
- 积分相关问题
- 技术支持联系
```

### 5.2 服务条款与隐私政策

#### 文档要求
```
法律文档清单:
□ 服务条款 (中文版)
□ 服务条款 (英文版)
□ 隐私政策 (中文版)
□ 隐私政策 (英文版)
```

---

## 🎯 关键里程碑

### Week 1: 基础设施与核心测试
- **Day 1-2**: 域名配置、SSL证书、PayPal生产环境
- **Day 3-4**: 生产环境配置调整、安全加固
- **Day 5-7**: 核心功能测试、性能优化

### Week 2: 文档与上线
- **Day 8-10**: 用户指南编写、法律文档准备
- **Day 11-12**: 最终测试验证
- **Day 13-14**: 正式上线与监控

---

## ✅ 验收标准

### 功能验收
- [ ] 文生视频和图生视频功能正常
- [ ] PayPal生产环境支付流程无误
- [ ] 积分系统计算准确
- [ ] 用户认证安全可靠
- [ ] 国际化功能完整

### 性能验收
- [ ] API响应时间 < 1秒
- [ ] 页面加载时间 < 3秒
- [ ] 支持20+并发用户
- [ ] 系统可用性 > 99%

### 安全验收
- [ ] HTTPS配置正确
- [ ] 安全头配置完整
- [ ] 敏感信息保护
- [ ] 访问控制有效

---

## 🚀 上线前最终检查清单

### 技术检查
- [ ] 备份数据库和文件
- [ ] 环境变量生产化
- [ ] 域名和SSL配置
- [ ] 所有服务正常运行
- [ ] 监控告警配置

### 业务检查
- [ ] PayPal生产环境测试
- [ ] 核心功能验证
- [ ] 用户指南完成
- [ ] 法律文档发布
- [ ] 客服支持准备

---

## 📞 技术支持

### 紧急联系
- 系统问题：立即检查服务状态
- 支付问题：联系PayPal技术支持
- 安全问题：立即隔离并排查

### 常用命令
```bash
# 检查服务状态
systemctl status orangeai-backend
systemctl status orangeai-frontend

# 查看日志
journalctl -u orangeai-backend -f
tail -f /var/log/orangeai/backend.log

# 重启服务
systemctl restart orangeai-backend
systemctl restart nginx
```

---
