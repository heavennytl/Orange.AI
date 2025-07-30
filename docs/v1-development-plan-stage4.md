# Orange.ai V1.0 Stage 4 开发计划
## 🚀 性能优化与正式上线阶段

**阶段目标**: 完成系统性能优化、用户文档编写、法律文档准备，确保系统高性能稳定上线运营

**预计时间**: 2周
**开始时间**: 2025年1月6日
**目标上线**: 2025年1月20日

---

## 📋 任务清单总览

### ⚡ 1. 系统性能评估与优化 (优先级: P1)
- [ ] **当前性能基准测试**
- [ ] **数据库查询分析** (按需优化)
- [x] **宝塔监控配置** (免费版) ✅

### 📚 2. 文档完善 (优先级: P0)
- [ ] **服务条款编写** (中英文)
- [ ] **用户协议编写** (中英文)
- [ ] **API文档整理**

### 🧪 3. 核心测试验证 (优先级: P0)
- [x] **基础性能测试** ✅
- [x] **安全检查** ✅
- [ ] **网站访问统计系统设计**

### 🌐 4. 正式上线准备 (优先级: P0)
- [ ] **生产环境最终检查**
- [ ] **宝塔监控告警配置**
- [ ] **备份恢复验证**

---

## ⚡ 1. 系统性能评估与优化

### 1.1 当前性能基准测试

#### 性能现状分析
```bash
# 当前测试结果显示性能良好:
# API响应时间: ~48ms (优秀)
# 页面加载时间: ~23ms (优秀)
# 结论: 当前性能已经很好，无需大规模优化
```

#### 基础性能监控
```python
# 简单的性能日志记录
import time
from app.utils.logger import get_logger

logger = get_logger(__name__)

def log_api_performance(func):
    @wraps(func)
    async def wrapper(*args, **kwargs):
        start_time = time.time()
        result = await func(*args, **kwargs)
        duration = time.time() - start_time
        if duration > 1.0:  # 只记录超过1秒的请求
            logger.warning(f"慢请求: {func.__name__} 耗时 {duration:.3f}s")
        return result
    return wrapper
```

### 1.2 数据库查询分析 (按需优化)

#### 慢查询检查
```sql
-- 检查是否有慢查询
SELECT query, mean_time, calls, total_time
FROM pg_stat_statements
WHERE mean_time > 100  -- 超过100ms的查询
ORDER BY mean_time DESC
LIMIT 10;

-- 如果发现慢查询，再考虑添加索引
-- 当前已有基础索引，暂时够用
```

### 1.3 宝塔面板监控配置 (免费版)

#### 宝塔面板监控配置
```bash
# 宝塔面板提供免费监控，包含:
# - CPU使用率实时监控
# - 内存使用率实时监控
# - 磁盘使用率监控
# - 网络流量监控
# - 进程监控和管理

# 配置告警规则 (在宝塔面板):
# 1. CPU使用率 > 80% 持续5分钟
# 2. 内存使用率 > 85% 持续5分钟
# 3. 磁盘使用率 > 90%
# 4. 服务异常停止告警
```

#### 应用层监控
```python
# 简单的健康检查端点
@app.get("/health")
async def health_check():
    """系统健康检查"""
    try:
        # 检查数据库连接
        db = SessionLocal()
        db.execute("SELECT 1")
        db.close()

        # 检查Redis连接
        redis_client.ping()

        return {
            "status": "healthy",
            "timestamp": datetime.utcnow(),
            "services": {
                "database": "ok",
                "redis": "ok"
            }
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }
```

---

## 📚 2. 法律文档完善

### 2.1 服务条款编写

#### 服务条款要点 (中英文版本)
```
核心条款内容:
□ 服务描述和使用范围
□ 用户权利和义务
□ 付费服务条款
□ 知识产权声明
□ 内容使用规范
□ 服务变更和终止
□ 争议解决机制
□ 适用法律和管辖权
```

#### 文件位置
```
/var/www/OrangeAI/legal/
├── privacy-policy-zh.md (已完成) ✅
├── privacy-policy-en.md (已完成) ✅
├── terms-of-service-zh.md (已完成) ✅
├── terms-of-service-en.md (已完成) ✅
├── user-agreement-zh.md (已完成) ✅
└── user-agreement-en.md (已完成) ✅
```

### 2.2 用户协议编写

#### 用户协议要点
```
核心内容:
□ 账户注册和使用
□ 内容生成规范
□ 积分和订阅规则
□ 禁止行为条款
□ 账户安全责任
□ 服务可用性说明
□ 技术支持范围
□ 协议变更通知
```

### 2.3 API文档整理

#### API文档位置建议
```
/var/www/OrangeAI/docs/api/
├── README.md (API概览) ✅
├── authentication.md (认证说明) ✅
├── video-generation.md (视频生成API) ✅
├── user-management.md (用户管理API) ✅
├── subscriptions.md (订阅管理API) ✅
├── payments.md (支付相关API) ✅
├── websocket.md (WebSocket API) ✅
└── error-codes.md (错误码说明) ✅
```

---

## 🧪 3. 核心测试验证

### 3.1 基础性能测试

#### 简单负载测试
```bash
# 使用Apache Bench进行基础测试
# 安装测试工具
apt install apache2-utils

# 测试主页加载
ab -n 100 -c 10 https://orangeai.me/

# 测试API健康检查
ab -n 100 -c 10 https://orangeai.me/api/v1/health

# 测试认证API (需要准备测试数据)
ab -n 50 -c 5 -H "Content-Type: application/json" \
   -p test-login.json https://orangeai.me/api/v1/auth/login
```

#### 性能基准记录
```bash
# 记录当前性能基准
echo "性能测试报告 - $(date)" > performance-baseline.txt
echo "API响应时间: ~48ms" >> performance-baseline.txt
echo "页面加载时间: ~23ms" >> performance-baseline.txt
echo "并发测试: 10用户正常" >> performance-baseline.txt
```

### 3.2 安全检查

#### 基础安全验证
```bash
# 检查HTTPS配置
curl -I https://orangeai.me | grep -i "strict-transport-security"

# 检查安全头
curl -I https://orangeai.me | grep -E "(X-Frame-Options|X-Content-Type-Options|X-XSS-Protection)"

# 检查SSL证书
openssl s_client -connect orangeai.me:443 -servername orangeai.me < /dev/null 2>/dev/null | openssl x509 -noout -dates
```

#### 应用安全检查
```
基础安全检查清单:
□ HTTPS强制重定向正常
□ 安全头配置完整
□ 文件上传类型限制
□ API认证机制有效
□ 敏感信息不在前端暴露
□ 数据库连接安全
□ 环境变量保护
□ 日志不包含敏感信息
```

#### 手动安全测试
```bash
# 测试文件上传安全
# 尝试上传非图片文件，应该被拒绝

# 测试API认证
# 无token访问受保护API，应该返回401

# 测试输入验证
# 提交超长字符串，应该被验证拦截
```

---

## 🌐 4. 正式上线准备

### 4.1 生产环境最终检查

#### 系统检查清单
```bash
# 服务状态检查
systemctl status orangeai-backend
systemctl status orangeai-frontend
systemctl status orangeai-celery
systemctl status redis
systemctl status postgresql
systemctl status nginx

# 配置文件检查
□ .env 生产环境配置
□ nginx 配置文件
□ SSL证书有效性 (自动续期)
□ 防火墙规则
□ 日志轮转配置
```

#### 功能完整性检查
```bash
# 核心功能验证
□ 用户注册登录正常
□ 视频生成功能正常
□ PayPal支付流程正常
□ 邮件发送功能正常
□ 文件上传下载正常
□ 多语言切换正常
□ WebSocket连接正常
```

### 4.2 宝塔面板监控告警配置

#### 宝塔面板监控设置 (免费版)
```bash
# 在宝塔面板配置以下告警:

# 1. 系统资源告警
□ CPU使用率 > 80% 持续5分钟
□ 内存使用率 > 85% 持续5分钟
□ 磁盘使用率 > 90%
□ 负载过高告警

# 2. 服务监控 (免费)
□ Nginx服务状态监控
□ PostgreSQL服务状态监控
□ Redis服务状态监控
□ 网站可用性监控

# 3. 应用服务告警
□ Nginx进程异常
□ Python应用进程异常
□ PostgreSQL服务异常
□ Redis服务异常

# 4. 业务指标告警 (通过健康检查)
□ 应用健康检查失败
□ 数据库连接失败
□ 外部API调用失败
```

### 4.3 网站访问统计系统设计

#### 系统概述
```
目标: 开发内置的网站访问统计系统
方案: 应用内实时统计 + 管理员监控页面
优势: 完全免费、实时数据、可定制化
```

#### 功能设计
```
核心统计指标:
□ PV (页面访问量) - 总访问次数
□ UV (独立访客) - 基于IP去重
□ 页面访问排行 - 热门页面统计
□ 访问时间分布 - 24小时访问趋势
□ 用户设备统计 - 桌面端/移动端占比
□ 地域分布 - 基于IP地址解析

数据存储:
□ 使用Redis存储统计数据
□ 数据保留90天历史记录
□ 定时清理过期数据

权限控制:
□ 仅管理员用户可访问
□ 独立的管理员页面
□ 独立的认证系统，账号密码唯一，我会配置在/var/www/OrangeAI/.env中
□ API接口权限验证
```

#### 技术架构
```
后端组件:
□ 访问统计中间件 (自动记录访问)
□ 统计数据API (提供数据接口)
□ 数据清理任务 (定期清理过期数据)
□ 管理员权限验证

前端组件:
□ 管理员监控页面 (/admin/analytics)
□ 数据可视化图表 (使用Chart.js)
□ 实时数据刷新
□ 响应式设计

数据流程:
用户访问 → 中间件记录 → Redis存储 → API查询 → 页面展示
```

#### 页面设计
```
监控页面功能:
□ 实时数据概览 (今日PV/UV)
□ 7天趋势图表
□ 热门页面排行榜 (TOP5)
□ 访问时间分布图
□ 设备类型统计饼图
□ 简单的数据导出功能

页面布局:
□ 顶部: 今日数据卡片
□ 中部: 趋势图表和排行榜
□ 底部: 详细统计表格
□ 侧边: 实时在线用户数
```

### 4.4 备份恢复验证

#### 备份策略验证
```bash
# 数据库备份测试
pg_dump -h localhost -U orangeai orangeai > backup_test.sql
echo "数据库备份大小: $(du -h backup_test.sql)"

# 验证备份文件完整性
pg_restore --list backup_test.sql > /dev/null && echo "备份文件完整"

# 文件备份测试 (如果有上传文件)
if [ -d "/var/www/OrangeAI/uploads" ]; then
    tar -czf files_backup_test.tar.gz /var/www/OrangeAI/uploads/
    echo "文件备份大小: $(du -h files_backup_test.tar.gz)"
fi
```

#### 自动备份脚本
```bash
# 创建自动备份脚本 /root/backup_orangeai.sh
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/orangeai"
mkdir -p $BACKUP_DIR

# 数据库备份
pg_dump -h localhost -U orangeai orangeai > "$BACKUP_DIR/db_backup_$DATE.sql"

# 保留最近7天的备份
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete

# 添加到crontab: 0 2 * * * /root/backup_orangeai.sh
```

---

---

## 🎯 关键里程碑

### Week 1: 法律文档与监控设计
- **Day 1-2**: 服务条款和用户协议编写 (中英文)
- **Day 3-4**: 宝塔监控配置
- **Day 5-7**: 基础性能测试和安全检查

### Week 2: 访问统计系统开发与完整产品正式上线
- **Day 8-9**: 访问统计系统设计与开发 (后端+前端)
- **Day 10-11**: 功能完整性测试和备份验证
- **Day 12-14**: 最终检查和正式上线

---

## ✅ 验收标准

### 文档验收
- [x] 中英文服务条款完成 ✅
- [x] 中英文用户协议完成 ✅
- [x] API文档整理完整 ✅
- [x] 隐私政策已完成 ✅

### 监控验收
- [ ] 宝塔面板监控告警配置完成
- [ ] 应用健康检查正常
- [ ] 系统资源监控正常
- [ ] 网站访问统计系统设计完成
- [ ] 访问统计功能开发完成

### 测试验收
- [x] 基础性能测试通过 (当前已优秀) ✅
- [x] 安全检查通过 ✅
- [ ] 功能完整性验证

### 上线验收
- [ ] 生产环境稳定运行
- [ ] 备份恢复机制验证
- [ ] 所有服务正常运行

---

## 🚀 上线后监控重点

### 监控体系
- **宝塔面板监控**: 系统资源、服务状态、网站监控
- **应用健康检查**: 数据库连接、服务状态
- **网站访问统计**: PV/UV、页面排行、用户分析

### 简化告警机制
- **系统告警**: 资源使用率过高、服务异常
- **应用告警**: 健康检查失败、数据库连接异常
- **业务告警**: 支付失败、关键功能异常

---

## 📋 Stage 4 总结

**核心调整**:
- ✅ **性能现状**: 当前性能已经很好 (API ~48ms, 页面 ~23ms)，无需大规模优化
- ✅ **监控方案**: 使用宝塔面板免费监控，中文界面，操作简单
- ✅ **文档重点**: 专注法律文档，已有隐私政策，补充服务条款和用户协议
- ✅ **测试简化**: 基础性能和安全测试即可，无需复杂压力测试
- ✅ **去除冗余**: 移除用户指南、客服支持、复杂兼容性测试

**Stage 4 目标**: 完善法律文档，配置基础监控，进行必要测试，确保系统合规稳定上线。