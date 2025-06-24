# Orange.ai 系统架构设计 (V1.0)

## 🎯 架构目标

- **国际化SaaS**: 支持中英文双语界面的全球化服务
- **订阅制商业模式**: 支持4层订阅套餐和PayPal支付集成
- **高可用性**: 99.5%+的系统可用性保证
- **可扩展性**: 支持1000+付费用户的并发访问
- **安全合规**: GDPR合规的数据保护机制

## 🏗️ 系统架构图

```mermaid
graph TB
    subgraph "用户端"
        A[Web浏览器]
        A1[移动端浏览器]
    end
    
    subgraph "CDN层"
        B[Nginx/CloudFlare]
    end
    
    subgraph "Orange.ai平台"
        C[React前端]
        D[FastAPI网关]
        E[用户服务]
        F[订阅服务]
        G[视频服务]
        H[支付服务]
        I[PostgreSQL]
        J[Redis]
        K[Celery队列]
    end
    
    subgraph "第三方服务"
        L[MiniMax API]
        M[PayPal API]
        N[阿里云OSS]
        O[邮件服务]
    end
    
    A --> B
    A1 --> B
    B --> C
    C --> D
    D --> E
    D --> F
    D --> G
    D --> H
    E --> I
    F --> I
    G --> I
    H --> I
    D --> J
    K --> J
    K --> L
    H --> M
    K --> N
    K --> O
    
    style L fill:#ff9999
    style M fill:#0070ba
    style N fill:#99ccff
```

## 📦 核心模块设计

### 1. 前端架构 (React + TypeScript)

#### 1.1 技术栈
- **React 18**: 最新版本React框架
- **TypeScript**: 类型安全的JavaScript
- **Ant Design**: 定制橙黑主题UI库
- **Redux Toolkit**: 状态管理
- **React-i18next**: 中英文国际化支持
- **PayPal JavaScript SDK**: 支付集成

#### 1.2 目录结构
```
frontend/src/
├── components/          # 通用组件
│   ├── common/         # 基础组件
│   ├── layout/         # 布局组件
│   ├── forms/          # 表单组件
│   └── video/          # 视频相关组件
├── pages/              # 页面组件
│   ├── auth/          # 认证相关
│   ├── home/          # 首页
│   ├── dashboard/     # 工作台
│   ├── pricing/       # 订阅套餐
│   └── profile/       # 用户中心
├── hooks/              # 自定义Hook
├── services/           # API服务
├── store/              # Redux Store
├── utils/              # 工具函数
├── i18n/              # 国际化文件
│   ├── en.json        # 英文翻译
│   └── zh.json        # 中文翻译
└── styles/            # 样式文件
    ├── themes/        # 主题配置
    └── globals.css    # 全局样式
```

#### 1.3 主题配置
```typescript
// styles/themes/orange.ts
export const orangeTheme = {
  token: {
    colorPrimary: '#FF8C00',        // 橙色主题
    colorBgContainer: '#000000',    // 黑色背景
    colorBgBase: '#1a1a1a',        // 深灰辅助色
    colorText: '#ffffff',           // 白色文字
    colorTextSecondary: '#cccccc',  // 次要文字
    borderRadius: 8,
    fontSize: 14,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto'
  },
  components: {
    Button: {
      primaryColor: '#FF8C00',
      defaultBg: '#1a1a1a',
    },
    Card: {
      headerBg: '#1a1a1a',
      bodyBg: '#000000',
    }
  }
};
```

#### 1.4 国际化配置
```typescript
// i18n/index.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import zh from './locales/zh.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      zh: { translation: zh }
    },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
```

### 2. 后端架构 (FastAPI + Python)

#### 2.1 微服务架构
```python
# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import auth, users, subscriptions, videos, payments
from app.core.config import settings
from app.middleware import i18n, auth_middleware

app = FastAPI(
    title="Orange.ai API",
    version="1.0.0",
    description="AI视频生成平台API"
)

# 中间件配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_HOSTS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(i18n.I18nMiddleware)
app.add_middleware(auth_middleware.AuthMiddleware)

# API路由
app.include_router(auth.router, prefix="/api/v1/auth", tags=["认证"])
app.include_router(users.router, prefix="/api/v1/users", tags=["用户"])
app.include_router(subscriptions.router, prefix="/api/v1/subscriptions", tags=["订阅"])
app.include_router(videos.router, prefix="/api/v1/videos", tags=["视频"])
app.include_router(payments.router, prefix="/api/v1/payments", tags=["支付"])
```

#### 2.2 订阅服务架构
```python
# services/subscription_service.py
from enum import Enum
from typing import Dict, Any

class SubscriptionTier(Enum):
    FREE = "free"
    STANDARD = "standard"
    PRO = "pro"
    ULTIMATE = "ultimate"

class SubscriptionService:
    TIER_CONFIGS = {
        SubscriptionTier.FREE: {
            "price": 0,
            "lifetime_quota": 2,  # 生命周期2次
            "watermark": True,
            "max_queue": 1,
            "concurrent_tasks": 1,
            "priority": 0
        },
        SubscriptionTier.STANDARD: {
            "price": 12.99,
            "monthly_credits": 1000,  # 月度积分
            "watermark": False,
            "max_queue": 2,
            "concurrent_tasks": 2,
            "priority": 1
        },
        SubscriptionTier.PRO: {
            "price": 44.99,
            "monthly_credits": 4500,
            "watermark": False,
            "max_queue": 3,
            "concurrent_tasks": 2,
            "priority": 2,
            "most_popular": True
        },
        SubscriptionTier.ULTIMATE: {
            "price": 129.99,
            "monthly_credits": 15000,
            "watermark": False,
            "max_queue": 5,
            "concurrent_tasks": 2,
            "priority": 3
        }
    }
    
    async def get_user_quota(self, user_id: int) -> Dict[str, Any]:
        """获取用户当前额度"""
        pass
    
    async def consume_credits(self, user_id: int, credits: int = 30) -> bool:
        """消耗用户积分"""
        pass
    
    async def refund_credits(self, user_id: int, credits: int, reason: str) -> bool:
        """退还积分"""
        pass
```

### 3. 数据层设计

#### 3.1 PostgreSQL数据库设计
```sql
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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 订阅表
CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    tier VARCHAR(20) NOT NULL DEFAULT 'free',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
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
    camera_movements VARCHAR(500), -- JSON格式存储运镜方式
    status VARCHAR(20) DEFAULT 'preparing',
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
    status VARCHAR(20) NOT NULL,
    payment_method VARCHAR(20) DEFAULT 'paypal',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 国际化文本表
CREATE TABLE i18n_texts (
    id SERIAL PRIMARY KEY,
    key VARCHAR(255) NOT NULL,
    language VARCHAR(10) NOT NULL,
    value TEXT NOT NULL,
    module VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(key, language)
);
```

### 4. 第三方服务集成

#### 4.1 MiniMax API集成
```python
# services/minimax_service.py
import httpx
from typing import Dict, List, Optional

class MinimaxService:
    def __init__(self, api_key: str, base_url: str):
        self.api_key = api_key
        self.base_url = base_url
        self.client = httpx.AsyncClient()
    
    async def create_text_to_video(self, prompt: str, options: Dict) -> Dict:
        """文本转视频"""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": options.get("model", "T2V-01"),
            "prompt": prompt,
            "prompt_optimizer": options.get("prompt_optimizer", True)
        }
        
        # 根据模型设置参数
        if options.get("model") == "MiniMax-Hailuo-02":
            payload.update({
                "duration": options.get("duration", 6),
                "resolution": options.get("resolution", "768p")
            })
            
        # 添加运镜方式
        if options.get("camera_movements"):
            payload["camera_movements"] = options["camera_movements"]
        
        response = await self.client.post(
            f"{self.base_url}/v1/video_generation",
            headers=headers,
            json=payload
        )
        
        return response.json()
    
    async def create_image_to_video(self, image_url: str, prompt: str, options: Dict) -> Dict:
        """图片转视频"""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": options.get("model", "I2V-01"),
            "first_frame_image": image_url,
            "prompt": prompt,
            "prompt_optimizer": options.get("prompt_optimizer", True)
        }
        
        # 添加运镜方式
        if options.get("camera_movements"):
            payload["camera_movements"] = options["camera_movements"]
        
        response = await self.client.post(
            f"{self.base_url}/v1/video_generation",
            headers=headers,
            json=payload
        )
        
        return response.json()
    
    async def get_task_status(self, task_id: str) -> Dict:
        """获取任务状态"""
        headers = {"Authorization": f"Bearer {self.api_key}"}
        
        response = await self.client.get(
            f"{self.base_url}/v1/query/video_generation",
            headers=headers,
            params={"task_id": task_id}
        )
        
        return response.json()
```

#### 4.2 PayPal支付集成
```python
# services/paypal_service.py
import httpx
from typing import Dict, Optional

class PayPalService:
    def __init__(self, client_id: str, client_secret: str, mode: str = "sandbox"):
        self.client_id = client_id
        self.client_secret = client_secret
        self.base_url = "https://api.sandbox.paypal.com" if mode == "sandbox" else "https://api.paypal.com"
        self.client = httpx.AsyncClient()
    
    async def get_access_token(self) -> str:
        """获取访问令牌"""
        headers = {
            "Accept": "application/json",
            "Accept-Language": "en_US",
        }
        
        auth = (self.client_id, self.client_secret)
        data = {"grant_type": "client_credentials"}
        
        response = await self.client.post(
            f"{self.base_url}/v1/oauth2/token",
            headers=headers,
            auth=auth,
            data=data
        )
        
        return response.json()["access_token"]
    
    async def create_subscription(self, plan_id: str, user_email: str) -> Dict:
        """创建订阅"""
        access_token = await self.get_access_token()
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {access_token}",
            "PayPal-Request-Id": f"subscription-{user_email}-{plan_id}"
        }
        
        payload = {
            "plan_id": plan_id,
            "subscriber": {
                "email_address": user_email
            }
        }
        
        response = await self.client.post(
            f"{self.base_url}/v1/billing/subscriptions",
            headers=headers,
            json=payload
        )
        
        return response.json()
```

### 5. 运镜功能架构

#### 5.1 运镜方式定义
```python
# models/camera_movements.py
from enum import Enum
from typing import List, Dict

class CameraMovement(Enum):
    # 左右移动
    LEFT_MOVE = "左移"
    RIGHT_MOVE = "右移"
    
    # 左右摇摆
    LEFT_SHAKE = "左摇"
    RIGHT_SHAKE = "右摇"
    
    # 推拉镜头
    PUSH_IN = "推进"
    PULL_OUT = "拉远"
    
    # 升降运动
    UP_MOVE = "上升"
    DOWN_MOVE = "下降"
    
    # 上下摇摆
    UP_SHAKE = "上摇"
    DOWN_SHAKE = "下摇"
    
    # 变焦控制
    ZOOM_IN = "变焦推近"
    ZOOM_OUT = "变焦拉远"
    
    # 其他效果
    SHAKE = "晃动"
    FOLLOW = "跟随"
    FIXED = "固定"

class CameraMovementService:
    MOVEMENT_GRID = [
        [CameraMovement.LEFT_MOVE, CameraMovement.RIGHT_MOVE, CameraMovement.LEFT_SHAKE],
        [CameraMovement.RIGHT_SHAKE, CameraMovement.PUSH_IN, CameraMovement.PULL_OUT],
        [CameraMovement.UP_MOVE, CameraMovement.DOWN_MOVE, CameraMovement.UP_SHAKE],
        [CameraMovement.DOWN_SHAKE, CameraMovement.ZOOM_IN, CameraMovement.ZOOM_OUT],
        [CameraMovement.SHAKE, CameraMovement.FOLLOW, CameraMovement.FIXED]
    ]
    
    @staticmethod
    def validate_movements(movements: List[str]) -> bool:
        """验证运镜方式选择（最多3种）"""
        return len(movements) <= 3
    
    @staticmethod
    def get_supported_models() -> List[str]:
        """获取支持运镜的模型"""
        return [
            "MiniMax-Hailuo-02",
            "T2V-01-Director", 
            "I2V-01-Director"
        ]
```

### 6. 缓存架构

#### 6.1 Redis缓存策略
```python
# services/cache_service.py
import redis
from typing import Dict, Any, Optional

class CacheService:
    def __init__(self, redis_client):
        self.redis = redis_client
    
    # 缓存键设计
    CACHE_KEYS = {
        "user_session": "user:session:{user_id}",
        "user_quota": "user:quota:{user_id}:{type}:{month}",
        "task_status": "task:status:{task_id}",
        "subscription_config": "subscription:config:{tier}",
        "i18n_texts": "i18n:{language}:{module}",
        "api_rate_limit": "rate_limit:{user_id}:{endpoint}"
    }
    
    async def get_user_quota(self, user_id: int, quota_type: str, month: str = None) -> Dict:
        """获取用户配额缓存"""
        key = self.CACHE_KEYS["user_quota"].format(
            user_id=user_id, 
            type=quota_type, 
            month=month or ""
        )
        return await self.redis.hgetall(key)
    
    async def set_user_quota(self, user_id: int, quota_type: str, quota_data: Dict, month: str = None):
        """设置用户配额缓存"""
        key = self.CACHE_KEYS["user_quota"].format(
            user_id=user_id, 
            type=quota_type, 
            month=month or ""
        )
        await self.redis.hmset(key, quota_data)
        await self.redis.expire(key, 86400)  # 24小时过期
    
    async def get_i18n_texts(self, language: str, module: str = "common") -> Dict:
        """获取国际化文本缓存"""
        key = self.CACHE_KEYS["i18n_texts"].format(language=language, module=module)
        return await self.redis.hgetall(key)
```

## 🔒 安全架构

### 1. 认证和授权
```python
# security/auth.py
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext

class AuthService:
    def __init__(self, secret_key: str, algorithm: str = "HS256"):
        self.secret_key = secret_key
        self.algorithm = algorithm
        self.pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    
    def create_access_token(self, data: dict, expires_delta: Optional[timedelta] = None):
        """创建访问令牌"""
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=15)
        
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, self.secret_key, algorithm=self.algorithm)
        return encoded_jwt
    
    def verify_token(self, token: str) -> dict:
        """验证令牌"""
        try:
            payload = jwt.decode(token, self.secret_key, algorithms=[self.algorithm])
            return payload
        except JWTError:
            return None
```

### 2. API限流
```python
# middleware/rate_limit.py
from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware

class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, redis_client):
        super().__init__(app)
        self.redis = redis_client
    
    async def dispatch(self, request: Request, call_next):
        user_id = getattr(request.state, 'user_id', None)
        endpoint = request.url.path
        
        if user_id and endpoint.startswith('/api/v1/videos'):
            # 基于用户套餐的限流
            user_tier = await self.get_user_tier(user_id)
            limit = self.get_tier_limit(user_tier)
            
            limit_key = f"rate_limit:{user_id}:{endpoint}"
            current_count = await self.redis.incr(limit_key)
            
            if current_count == 1:
                await self.redis.expire(limit_key, 3600)  # 1小时窗口
            
            if current_count > limit:
                raise HTTPException(status_code=429, detail="Rate limit exceeded")
        
        response = await call_next(request)
        return response
```

## 📊 监控和日志架构

### 1. 业务监控
```python
# monitoring/metrics.py
from prometheus_client import Counter, Histogram, Gauge

# 业务指标
video_generation_counter = Counter(
    'video_generation_total', 
    'Video generation requests', 
    ['user_tier', 'task_type', 'model']
)

video_generation_duration = Histogram(
    'video_generation_duration_seconds', 
    'Video generation duration'
)

active_subscriptions = Gauge(
    'active_subscriptions', 
    'Active subscriptions', 
    ['tier']
)

paypal_payment_counter = Counter(
    'paypal_payments_total', 
    'PayPal payments', 
    ['status', 'tier']
)

camera_movement_usage = Counter(
    'camera_movement_usage_total',
    'Camera movement usage',
    ['movement_type', 'model']
)

language_usage = Counter(
    'language_usage_total',
    'Language usage statistics',
    ['language', 'page']
)
```

### 2. 日志架构
```python
# utils/logger.py
import structlog
import logging
from typing import Dict, Any

# 配置结构化日志
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer()
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    wrapper_class=structlog.stdlib.BoundLogger,
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()

class LogService:
    @staticmethod
    def log_user_action(user_id: int, action: str, details: Dict[str, Any] = None):
        """记录用户操作"""
        logger.info(
            "user_action",
            user_id=user_id,
            action=action,
            details=details or {},
            event_type="user_action"
        )
    
    @staticmethod
    def log_video_generation(task_id: int, user_id: int, model: str, status: str, error: str = None):
        """记录视频生成"""
        logger.info(
            "video_generation",
            task_id=task_id,
            user_id=user_id,
            model=model,
            status=status,
            error=error,
            event_type="video_generation"
        )
    
    @staticmethod
    def log_payment(user_id: int, payment_id: str, amount: float, status: str):
        """记录支付事件"""
        logger.info(
            "payment_event",
            user_id=user_id,
            payment_id=payment_id,
            amount=amount,
            status=status,
            event_type="payment"
        )
```

## 🚀 部署架构

### 1. Docker容器化
```yaml
# docker-compose.yml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend
    restart: always

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    environment:
      - REACT_APP_API_URL=https://api.orange.ai
      - REACT_APP_PAYPAL_CLIENT_ID=${PAYPAL_CLIENT_ID}
    restart: always

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - MINIMAX_API_KEY=${MINIMAX_API_KEY}
      - PAYPAL_CLIENT_SECRET=${PAYPAL_CLIENT_SECRET}
    depends_on:
      - postgres
      - redis
    restart: always

  worker:
    build:
      context: ./backend
      dockerfile: Dockerfile
    command: celery -A app.tasks worker --loglevel=info
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - MINIMAX_API_KEY=${MINIMAX_API_KEY}
    depends_on:
      - postgres
      - redis
    restart: always

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_DB=orangeai
      - POSTGRES_USER=${DB_USER}
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: always

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    restart: always

volumes:
  postgres_data:
  redis_data:
```

### 2. 性能优化策略

#### 2.1 前端优化
- **代码分割**: 按路由和功能模块进行代码分割
- **懒加载**: 非关键组件延迟加载
- **缓存策略**: 静态资源长期缓存，API数据合理缓存
- **CDN加速**: 静态资源通过CDN分发

#### 2.2 后端优化
- **数据库连接池**: 使用连接池管理数据库连接
- **Redis缓存**: 热点数据Redis缓存
- **异步处理**: 视频生成等耗时操作异步处理
- **API限流**: 防止恶意请求和过载

#### 2.3 存储优化
- **OSS存储**: 视频文件存储在阿里云OSS
- **CDN分发**: 视频文件通过CDN加速访问
- **缩略图优化**: 自动生成多尺寸缩略图
- **清理策略**: 定期清理过期和冗余文件

## 📈 扩展性设计

### 1. 水平扩展
- **无状态设计**: 后端服务无状态，支持水平扩展
- **负载均衡**: Nginx负载均衡多个后端实例
- **数据库分片**: 根据用户ID进行数据分片
- **缓存集群**: Redis集群支持高并发

### 2. 功能扩展
- **插件架构**: 支持第三方AI服务接入
- **API开放**: 提供REST API给第三方集成
- **模型扩展**: 易于接入新的AI模型
- **支付扩展**: 支持更多支付方式

这个架构设计完整地支持了Orange.ai V1.0的所有功能需求，包括双语国际化、15种运镜方式、4层订阅套餐、PayPal支付等核心功能，同时具备良好的可扩展性和可维护性。 