# Orange.ai 监控和备份系统使用指南

## 📊 监控和日志系统

### 日志文件位置

所有日志统一存储在 `/var/www/OrangeAI/logs/` 目录下：

```bash
/var/www/OrangeAI/logs/
├── app.log              # 应用主日志
├── error.log            # 错误日志
├── nginx_access.log     # Nginx访问日志
├── nginx_error.log      # Nginx错误日志
├── backup.log           # 备份操作日志
├── monitor.log          # 系统监控日志
├── cron.log            # 定时任务日志
└── ssl_check.log       # SSL证书检查日志
```

### 日志查看命令

#### 实时日志监控
```bash
# 查看应用实时日志
tail -f /var/www/OrangeAI/logs/app.log

# 查看错误日志
tail -f /var/www/OrangeAI/logs/error.log

# 查看Nginx访问日志
tail -f /var/www/OrangeAI/logs/nginx_access.log

# 查看所有日志
tail -f /var/www/OrangeAI/logs/*.log
```

#### 日志搜索和分析
```bash
# 搜索错误信息
grep -i "error\|exception\|failed" /var/www/OrangeAI/logs/app.log

# 查看最近的API请求
grep "API请求" /var/www/OrangeAI/logs/app.log | tail -20

# 统计访问量
awk '{print $1}' /var/www/OrangeAI/logs/nginx_access.log | sort | uniq -c | sort -nr

# 查看特定时间段的日志
grep "2024-07-17 22:" /var/www/OrangeAI/logs/app.log
```

### 宝塔面板监控

#### 监控功能
- **实时监控**：CPU、内存、磁盘、网络使用率
- **服务状态**：Nginx、PostgreSQL、Redis服务监控
- **进程监控**：查看所有运行进程和资源占用
- **网站监控**：域名可用性和响应时间监控
- **告警通知**：邮件、微信、钉钉多种通知方式

#### 访问监控面板
```bash
# 查看宝塔面板地址和登录信息
bt default

# 重置面板密码
bt 5
```

#### 监控数据查看
- **系统状态**：实时CPU、内存、磁盘使用情况
- **历史数据**：资源使用趋势图表
- **服务管理**：一键启停各种服务
- **日志查看**：集成的日志查看功能

# 查看最新报告内容
cat /var/www/OrangeAI/logs/monitor_report_$(date +%Y%m%d)*.txt
```

### 日志轮转配置

日志自动轮转配置位于 `/etc/logrotate.d/orangeai`，采用统一的日志管理策略：

#### 日志保留策略
- **应用日志**：30天（app.log, error.log, backend.log, frontend.log, celery.log）
- **系统日志**：14天（nginx_*.log, ssl_check.log）
- **监控日志**：7天（monitor.log, cron.log）
- **备份日志**：90天（backup.log）

#### 报告文件保留策略
- **监控报告**：3天（monitor_report_*.txt）
- **备份报告**：30天（backup_report_*.txt）
- **性能/安全报告**：30天（performance_*.txt, security_*.txt）

#### 配置特性
- **轮转频率**：每天
- **压缩**：启用gzip压缩
- **自动重载**：轮转后自动重载相关服务
- **自动清理**：每天凌晨2点自动清理过期文件

## 💾 自动备份系统

### 备份策略

#### 定时备份计划
```bash
# 每天凌晨2点 - 完整备份
0 2 * * * /var/www/OrangeAI/scripts/backup_enhanced.sh backup

# 每6小时 - 数据库备份
0 */6 * * * /var/www/OrangeAI/scripts/backup_enhanced.sh database

# 每天凌晨3点 - 清理旧备份
0 3 * * * /var/www/OrangeAI/scripts/backup_enhanced.sh cleanup
```

#### 备份内容
1. **数据库备份**：PostgreSQL完整数据库
2. **配置文件**：.env、config/、scripts/ 目录
3. **上传文件**：uploads/ 目录（如果存在）
4. **Redis数据**：Redis数据库快照

### 备份文件位置

```bash
/var/www/OrangeAI/backups/
├── db_backup_YYYYMMDD_HHMMSS.sql.gz      # 数据库备份
├── config_backup_YYYYMMDD_HHMMSS.tar.gz  # 配置文件备份
├── uploads_backup_YYYYMMDD_HHMMSS.tar.gz # 上传文件备份
└── redis_backup_YYYYMMDD_HHMMSS.rdb.gz   # Redis备份
```

### 手动备份操作

#### 完整备份
```bash
# 执行完整备份
./scripts/backup_enhanced.sh backup

# 查看备份结果
ls -la /var/www/OrangeAI/backups/
```

#### 分项备份
```bash
# 仅备份数据库
./scripts/backup_enhanced.sh database

# 仅备份配置文件
./scripts/backup_enhanced.sh config

# 仅备份上传文件
./scripts/backup_enhanced.sh uploads

# 仅备份Redis数据
./scripts/backup_enhanced.sh redis
```

#### 备份管理
```bash
# 清理旧备份（保留7天）
./scripts/backup_enhanced.sh cleanup

# 生成备份报告
./scripts/backup_enhanced.sh report

# 查看备份日志
tail -f /var/www/OrangeAI/logs/backup.log
```

### 备份恢复操作

#### 数据库恢复
```bash
# 恢复数据库（替换FILENAME为实际文件名）
gunzip /var/www/OrangeAI/backups/db_backup_YYYYMMDD_HHMMSS.sql.gz
pg_restore -U orangeai -d orangeai /var/www/OrangeAI/backups/db_backup_YYYYMMDD_HHMMSS.sql
```

#### 配置文件恢复
```bash
# 恢复配置文件
cd /var/www/OrangeAI
tar -xzf backups/config_backup_YYYYMMDD_HHMMSS.tar.gz
```

#### Redis数据恢复
```bash
# 停止Redis服务
systemctl stop redis

# 恢复Redis数据
gunzip -c /var/www/OrangeAI/backups/redis_backup_YYYYMMDD_HHMMSS.rdb.gz > /var/lib/redis/dump.rdb

# 启动Redis服务
systemctl start redis
```

## 🚨 告警和通知

### 监控告警触发条件
- 磁盘使用率 > 80%
- 内存使用率 > 80%
- 服务停止运行
- SSL证书30天内过期
- 数据库连接失败
- Redis连接失败

### 查看告警信息
```bash
# 查看监控告警
grep -i "warning\|error" /var/www/OrangeAI/logs/monitor.log

# 查看SSL证书状态
cat /var/www/OrangeAI/logs/ssl_check.log
```

## 📈 性能监控

### 系统资源监控
```bash
# 查看系统负载
uptime

# 查看内存使用
free -h

# 查看磁盘使用
df -h

# 查看进程状态
ps aux | grep -E "(uvicorn|nginx|postgres|redis)"
```

### 应用性能监控
```bash
# 查看API响应时间
grep "耗时" /var/www/OrangeAI/logs/app.log | tail -20

# 查看数据库连接数
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity;"

# 查看Redis内存使用
redis-cli info memory
```

## 🔧 维护建议

### 日常检查（每天）
1. 查看监控日志：`./scripts/monitor.sh monitor`
2. 检查备份状态：`ls -la /var/www/OrangeAI/backups/`
3. 查看错误日志：`tail /var/www/OrangeAI/logs/error.log`

### 周期检查（每周）
1. 查看系统资源趋势
2. 检查SSL证书有效期
3. 清理不必要的日志文件
4. 测试备份恢复流程

### 紧急情况处理
1. **服务异常**：查看对应服务日志，重启服务
2. **磁盘空间不足**：清理日志和备份文件
3. **数据库问题**：检查连接和性能，必要时恢复备份
4. **SSL证书过期**：及时更新证书

## 📞 联系信息

如遇到问题，请查看相关日志文件，或联系系统管理员。

---
*最后更新：2024年7月17日*
