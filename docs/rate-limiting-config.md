# Orange.ai 速率限制配置说明

## 📊 当前速率限制策略

### 应用层限制（FastAPI中间件）

#### 认证相关API
- **登录API** (`/api/v1/auth/login`)
  - 限制：20次/5分钟
  - 目的：防止暴力破解，但允许正常重试

- **注册API** (`/api/v1/auth/register`)
  - 限制：10次/5分钟
  - 目的：防止批量注册，减少垃圾账户

#### 核心业务API
- **视频生成API** (`/api/v1/videos/generate`)
  - 限制：50次/小时
  - 目的：控制资源消耗，防止滥用

#### 其他业务API
- **支付相关API** (`/api/v1/payments/`)
  - 限制：30次/5分钟
  - 目的：防止支付接口滥用

- **用户信息API** (`/api/v1/users/`)
  - 限制：200次/5分钟
  - 目的：允许频繁的用户信息查询

- **默认API限制**
  - 限制：1000次/小时
  - 目的：全局保护，防止异常流量

### Nginx层限制

#### 全局限制
- **全局请求限制**：500请求/秒，突发200个
- **API请求限制**：50请求/秒，突发100个
- **登录请求限制**：20请求/分钟，突发10个
- **视频生成限制**：10请求/分钟，突发5个

## 🔧 根据用户量调整策略

### 小规模用户（< 1000 DAU）
当前配置已足够，建议保持现有设置。

### 中等规模用户（1000-10000 DAU）
建议调整以下参数：

```python
# backend/app/middleware/security.py
self.rate_limits = {
    "/api/v1/auth/login": {"requests": 50, "window": 300},      # 50次/5分钟
    "/api/v1/auth/register": {"requests": 20, "window": 300},   # 20次/5分钟
    "/api/v1/videos/generate": {"requests": 100, "window": 3600}, # 100次/小时
    "/api/v1/payments/": {"requests": 60, "window": 300},       # 60次/5分钟
    "/api/v1/users/": {"requests": 500, "window": 300},         # 500次/5分钟
    "default": {"requests": 2000, "window": 3600},              # 2000次/小时
}
```

```nginx
# config/nginx_production.conf
limit_req_zone $binary_remote_addr zone=api:10m rate=100r/s;
limit_req_zone $binary_remote_addr zone=login:10m rate=50r/m;
limit_req_zone $binary_remote_addr zone=video:10m rate=20r/m;
limit_req_zone $binary_remote_addr zone=global:10m rate=1000r/s;
```

### 大规模用户（> 10000 DAU）
建议实施以下策略：

#### 1. 分层限制策略
```python
# 基于用户等级的差异化限制
def get_user_rate_limit(user_tier):
    if user_tier == "premium":
        return {"requests": 200, "window": 3600}  # 高级用户更高限制
    elif user_tier == "standard":
        return {"requests": 100, "window": 3600}
    else:
        return {"requests": 50, "window": 3600}   # 免费用户基础限制
```

#### 2. 动态限制调整
```python
# 基于系统负载动态调整
def get_dynamic_rate_limit():
    system_load = get_system_load()
    if system_load > 0.8:
        return {"requests": 50, "window": 3600}   # 高负载时降低限制
    else:
        return {"requests": 100, "window": 3600}  # 正常负载
```

#### 3. 地理位置限制
```nginx
# 基于地理位置的差异化限制
geo $rate_limit_zone {
    default api_normal;
    # 高风险地区使用更严格的限制
    ~^192\.168\. api_strict;
}

limit_req_zone $binary_remote_addr zone=api_normal:10m rate=100r/s;
limit_req_zone $binary_remote_addr zone=api_strict:10m rate=20r/s;
```

## 🚀 高并发优化建议

### 1. 使用Redis集群
```python
# 分布式速率限制
REDIS_CLUSTER_NODES = [
    {"host": "redis-1", "port": 6379},
    {"host": "redis-2", "port": 6379},
    {"host": "redis-3", "port": 6379},
]
```

### 2. 实施令牌桶算法
```python
class TokenBucketRateLimit:
    def __init__(self, capacity, refill_rate):
        self.capacity = capacity
        self.tokens = capacity
        self.refill_rate = refill_rate
        self.last_refill = time.time()
    
    def consume(self, tokens=1):
        self._refill()
        if self.tokens >= tokens:
            self.tokens -= tokens
            return True
        return False
```

### 3. 缓存预热和CDN
```python
# API响应缓存
@cache_result(ttl=300)  # 5分钟缓存
async def get_user_info(user_id):
    return await database.get_user(user_id)
```

## 📈 监控和调优

### 1. 速率限制监控
```bash
# 查看速率限制触发情况
grep "速率限制触发" /var/www/OrangeAI/logs/app.log | tail -20

# 统计被限制的IP
grep "Too Many Requests" /var/www/OrangeAI/logs/nginx_access.log | awk '{print $1}' | sort | uniq -c
```

### 2. 性能指标监控
```python
# 添加到监控脚本
def check_rate_limit_stats():
    # 检查Redis中的速率限制键数量
    keys_count = redis_client.dbsize()
    
    # 检查平均响应时间
    avg_response_time = get_avg_response_time()
    
    return {
        "rate_limit_keys": keys_count,
        "avg_response_time": avg_response_time
    }
```

### 3. 自动调整机制
```python
# 基于系统指标自动调整限制
def auto_adjust_rate_limits():
    cpu_usage = psutil.cpu_percent()
    memory_usage = psutil.virtual_memory().percent
    
    if cpu_usage > 80 or memory_usage > 80:
        # 系统负载高时降低限制
        return reduce_rate_limits()
    elif cpu_usage < 50 and memory_usage < 50:
        # 系统负载低时可以放宽限制
        return increase_rate_limits()
```

## 🔧 配置文件位置

- **应用层限制**：`backend/app/middleware/security.py`
- **Nginx限制**：`config/nginx_production.conf`
- **Redis配置**：`backend/app/config.py`

## 📞 紧急调整

如果遇到突发流量需要紧急调整：

```bash
# 临时提高限制（重启后失效）
# 修改配置文件后重启服务
systemctl restart orangeai-backend
systemctl reload nginx

# 或者临时禁用某些限制
# 在代码中设置 skip_cache=True
```

---
*建议根据实际用户增长情况和系统性能表现，定期评估和调整速率限制策略。*
