# 🚀 Orange.ai 部署检查清单

## 📋 **部署前检查**

### ✅ **高优先级 (必须完成)**
- [x] **统一Python版本**: 已统一为Python 3.11+
- [x] **Nginx配置**: 已创建IP访问版本 (无SSL)
- [x] **备份脚本**: 已创建自动备份和恢复脚本
- [x] **PayPal配置**: 保持沙箱模式 (按用户要求)
- [ ] **环境变量配置**: 检查 `/var/www/OrangeAI/.env` 文件

### ✅ **中优先级 (强烈建议)**
- [x] **监控配置**: 已创建Prometheus配置文件
- [x] **错误处理**: 已创建全局错误处理中间件
- [x] **法律文档**: 已创建隐私政策
- [x] **部署脚本**: 已创建一键部署脚本
- [x] **日志管理**: 已创建日志轮转配置

## 🔧 **部署步骤**

### 1. 环境准备
```bash
# 给脚本执行权限
chmod +x scripts/deploy.sh
chmod +x scripts/backup.sh
chmod +x scripts/restore.sh

# 运行一键部署
./scripts/deploy.sh
```

### 2. 环境变量配置
编辑 `/var/www/OrangeAI/.env` 文件，确保以下配置正确：

```bash
# 关键配置项 (必须修改)
SECRET_KEY=your_secure_secret_key_here  # 生成32位随机字符串
MINIMAX_API_KEY=your_minimax_api_key
MINIMAX_GROUP_ID=your_minimax_group_id
PAYPAL_CLIENT_ID=your_sandbox_paypal_client_id
PAYPAL_CLIENT_SECRET=your_sandbox_paypal_client_secret
ALIYUN_OSS_ACCESS_KEY_ID=your_oss_key
ALIYUN_OSS_ACCESS_KEY_SECRET=your_oss_secret

# 邮件配置 (可选)
SMTP_USER=your_email@example.com
SMTP_PASSWORD=your_email_password

# 数据库配置 (默认已设置)
DATABASE_URL=postgresql://orangeai:orangeai123@localhost:5432/orangeai
```

### 3. 安全配置
```bash
# 生成安全密钥
python -c "import secrets; print(secrets.token_urlsafe(32))"

# 设置文件权限
chmod 600 /var/www/OrangeAI/.env
chown root:root /var/www/OrangeAI/.env
```

### 4. 服务管理
```bash
# 启动所有服务
systemctl start orangeai-backend
systemctl start orangeai-frontend
systemctl start orangeai-celery

# 检查服务状态
systemctl status orangeai-backend
systemctl status orangeai-frontend
systemctl status orangeai-celery

# 查看服务日志
journalctl -u orangeai-backend -f
```

### 5. 健康检查
```bash
# 检查API健康状态
curl http://47.250.188.111:8000/health

# 检查前端访问
curl http://47.250.188.111

# 检查API文档
curl http://47.250.188.111:8000/docs
```

## 🔍 **部署后验证**

### 功能测试清单
- [ ] **用户注册**: 能否正常注册新用户
- [ ] **用户登录**: 能否正常登录
- [ ] **邮箱验证**: 邮件发送是否正常 (如已配置)
- [ ] **语言切换**: 中英文切换是否正常
- [ ] **套餐展示**: 4个套餐是否正确显示
- [ ] **PayPal支付**: 沙箱支付是否正常
- [ ] **文件上传**: 图片上传功能是否正常
- [ ] **视频生成**: MiniMax API是否正常调用
- [ ] **任务状态**: 任务状态更新是否正常
- [ ] **文件下载**: 视频下载是否正常

### 性能测试
- [ ] **API响应**: 大部分接口响应时间 < 500ms
- [ ] **页面加载**: 首页加载时间 < 3秒
- [ ] **并发测试**: 支持10+并发用户访问
- [ ] **数据库性能**: 查询响应正常
- [ ] **Redis缓存**: 缓存功能正常

#### 🧪 自动化性能测试
```bash
# 运行并发负载测试
cd backend/tests/performance
python test_load_performance.py

# 运行数据库性能测试  
python test_database_optimization.py

# 运行完整pytest性能测试套件
pytest -m performance backend/tests/performance/

# 查看性能测试报告
ls -la *_report_*.md
ls -la *_results_*.json
```

#### 📊 性能基准要求
- **并发测试成功率**: ≥ 80%
- **平均响应时间**: ≤ 5秒
- **数据库查询时间**: ≤ 2秒
- **缓存命中率**: ≥ 95%
- **任务处理能力**: > 1任务/秒

### 安全检查
- [ ] **HTTPS重定向**: 暂时跳过 (使用IP访问)
- [ ] **API限流**: 速率限制是否生效
- [ ] **文件权限**: 敏感文件权限设置正确
- [ ] **错误处理**: 错误信息不泄露敏感数据
- [ ] **SQL注入**: 数据库查询安全

## 📊 **监控配置**

### 系统监控
```bash
# 安装监控组件 (可选)
# Prometheus
wget https://github.com/prometheus/prometheus/releases/download/v2.47.0/prometheus-2.47.0.linux-amd64.tar.gz

# Node Exporter
wget https://github.com/prometheus/node_exporter/releases/download/v1.6.1/node_exporter-1.6.1.linux-amd64.tar.gz

# Redis Exporter
wget https://github.com/oliver006/redis_exporter/releases/download/v1.55.0/redis_exporter-v1.55.0.linux-amd64.tar.gz
```

### 日志配置
```bash
# 复制日志轮转配置
cp config/logrotate.conf /etc/logrotate.d/orangeai

# 测试日志轮转
logrotate -d /etc/logrotate.d/orangeai
```

## 🚨 **故障排除**

### 常见问题
1. **服务启动失败**
   ```bash
   # 检查日志
   journalctl -u orangeai-backend -f
   
   # 检查端口占用
   netstat -tlnp | grep :8000
   ```

2. **数据库连接失败**
   ```bash
   # 检查PostgreSQL状态
   systemctl status postgresql
   
   # 测试数据库连接
   psql -h localhost -U orangeai -d orangeai
   ```

3. **前端构建失败**
   ```bash
   # 检查Node.js版本
   node --version
   npm --version
   
   # 重新安装依赖
   cd frontend && npm install
   ```

4. **Nginx配置错误**
   ```bash
   # 测试Nginx配置
   nginx -t
   
   # 重新加载配置
   systemctl reload nginx
   ```

## 📝 **维护任务**

### 日常维护
- **每日**: 检查服务状态和错误日志
- **每周**: 检查系统资源使用情况
- **每月**: 检查备份文件和安全更新

### 定期任务
- **备份**: 已设置每日凌晨2点自动备份
- **日志轮转**: 已配置自动日志轮转
- **系统更新**: 建议每月更新系统包

## 🎯 **下一步规划**

### 短期优化 (1-2周)
- [ ] 配置真实域名和SSL证书
- [ ] 切换PayPal到生产模式
- [ ] 完善监控告警机制
- [ ] 优化数据库性能

### 中期规划 (1个月)
- [ ] 实施CDN加速
- [ ] 添加负载均衡
- [ ] 完善用户数据分析
- [ ] 增加API文档

### 长期规划 (3个月)
- [ ] 多地区部署
- [ ] 高可用架构
- [ ] 自动扩缩容
- [ ] 完整的DevOps流水线

---

**部署完成后，访问地址：**
- **前端**: http://47.250.188.111
- **API**: http://47.250.188.111:8000  
- **文档**: http://47.250.188.111:8000/docs

**�� Orange.ai 已准备就绪！** 