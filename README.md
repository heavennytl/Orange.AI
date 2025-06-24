# 🍊 Orange.ai - AI视频生成平台

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/python-3.11+-green.svg)](https://python.org)
[![React](https://img.shields.io/badge/react-18.0+-blue.svg)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/typescript-5.0+-blue.svg)](https://typescriptlang.org)

> 基于MiniMax AI能力的国际化视频生成SaaS平台，提供订阅制的专业AI视频创作服务

## 🎯 产品概述

Orange.ai 是一个现代化的AI视频生成平台，让全球用户都能轻松创作出专业级的AI视频内容。平台支持文本转视频和图片转视频两种生成方式，集成了15种运镜方式，提供4层订阅套餐，面向国际市场提供中英文双语服务。

### ✨ 核心特色

- 🎬 **15种运镜方式**: 完整的专业运镜控制，支持左右移动、推拉镜头、变焦控制等
- 🌐 **双语国际化**: 完整的中英文界面切换，面向全球用户
- 💳 **订阅制商业模式**: 4层套餐设计，PayPal支付集成
- 🚀 **专业AI模型**: 集成MiniMax最新AI视频生成模型
- 📱 **响应式设计**: 完美适配桌面端和移动端

## 🚀 功能特性

### 🎥 视频生成
- **文本转视频**: 支持中英文提示词，最长2000字符
- **图片转视频**: 支持JPG/JPEG/PNG格式，最大20MB
- **多模型支持**: 
  - MiniMax-Hailuo-02 (支持1080P超清)
  - T2V-01-Director (导演版文生视频)
  - I2V-01-Director (导演版图生视频)
  - I2V-01-live (卡通漫画风格)
  - I2V-01 (基础图生视频)
  - S2V-01 (主体参考视频)

### 🎬 运镜控制
**15种专业运镜方式**，3x3网格布局，最多选择3种：
- **左右移动**: 左移、右移
- **左右摇摆**: 左摇、右摇  
- **推拉镜头**: 推进、拉远
- **升降运动**: 上升、下降
- **上下摇摆**: 上摇、下摇
- **变焦控制**: 变焦推近、变焦拉远
- **其他效果**: 晃动、跟随、固定

### 💰 订阅套餐

#### Free 免费版 - $0/月
- 生命周期总计 **2次生成**
- 队列限制: 1个任务
- 下载视频带水印

#### Standard 标准版 - $12.99/月
- 月度额度: **1000积分** (约33次生成)
- 优先队列处理
- 队列限制: 2个任务
- 去除水印

#### Pro 专业版 - $44.99/月 ⭐ Most Popular
- 月度额度: **4500积分** (约150次生成)
- 优先队列处理
- 队列限制: 3个任务
- 去除水印
- 优先体验新功能

#### Ultimate 旗舰版 - $129.99/月
- 月度额度: **15000积分** (约500次生成)
- 最高优先级处理
- 队列限制: 5个任务
- 去除水印
- 优先体验新功能

### 🌐 国际化支持
- **双语界面**: 完整的中英文界面切换
- **本地化**: UTC时区、美元货币、标准日期格式
- **国际化邮件**: 中英文邮件模板和通知

### 👥 用户管理
- **邮箱注册登录**: JWT Token认证机制
- **密码重置**: 安全的邮箱验证重置流程
- **用户中心**: 订阅管理 + 作品管理
- **订阅状态**: Active/Cancelled/Expired等状态管理

### 📁 文件管理
- **智能存储**: 阿里云OSS高可靠存储
- **缩略图生成**: FFmpeg自动生成原尺寸缩略图
- **水印处理**: Free用户下载自动添加水印
- **视频预览**: H5播放器支持在线预览

## 🛠️ 技术栈

### 前端技术栈
- **React 18** + **TypeScript** - 现代前端框架
- **Ant Design** - 定制橙黑主题UI组件库
- **Redux Toolkit** - 状态管理
- **React Router v6** - 路由管理
- **react-i18next** - 国际化框架
- **PayPal JavaScript SDK** - 支付集成

### 后端技术栈
- **FastAPI** (Python 3.11+) - 高性能API框架
- **PostgreSQL 15** - 主数据库
- **Redis 7** - 缓存和消息队列
- **Celery** - 异步任务队列
- **JWT** - 用户认证
- **阿里云OSS** - 文件存储
- **FFmpeg** - 视频处理

### 第三方服务
- **MiniMax API** - AI视频生成
- **PayPal API** - 订阅支付
- **阿里云邮件推送** - 邮件服务

## 🏗️ 系统架构

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React前端     │    │   FastAPI后端   │    │   第三方服务    │
│                 │    │                 │    │                 │
│ • 用户界面      │◄──►│ • 用户管理      │◄──►│ • MiniMax API   │
│ • 双语支持      │    │ • 订阅系统      │    │ • PayPal API    │
│ • 运镜UI        │    │ • 视频生成      │    │ • 阿里云OSS     │
│ • 支付集成      │    │ • 文件管理      │    │ • 邮件服务      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                       ┌────────┴────────┐
                       │                 │
                   ┌───▼───┐         ┌───▼───┐
                   │PostgreSQL│     │ Redis │
                   │   数据库 │     │  缓存  │
                   └───────┘         └───────┘
```

## 📦 快速开始

### 一键启动
```bash
# 启动所有服务
./run-in-docker.sh start

# 查看服务状态
./run-in-docker.sh status
```

### 访问地址
- **API服务**: http://localhost:8000
- **API文档**: http://localhost:8000/docs  
- **健康检查**: http://localhost:8000/health

## 💡 重要说明：关于IDE导入错误

### ⚠️ 看到导入错误？这是正常的！

如果您在IDE中看到类似这样的错误：
```
无法解析导入 "fastapi"
无法解析导入 "sqlalchemy"
无法解析导入 "pydantic"
```

**不用担心！这些错误不影响开发和运行。**

### 为什么会有这些错误？

1. **容器化开发**: 项目使用Docker容器运行Python 3.12环境
2. **本地环境**: 您的系统可能是较老的Python版本，没有安装相关依赖  
3. **IDE限制**: IDE无法直接访问Docker容器内的Python环境

### 解决方案

我们已经配置了以下方案来处理这个问题：

#### ✅ 方案1: 禁用IDE类型检查（推荐）
项目已配置IDE设置来禁用导入错误检查：
- `backend/.vscode/settings.json` - VS Code配置
- `backend/pyrightconfig.json` - Pyright配置

#### ✅ 方案2: 使用Docker开发工具
```bash
# 进入容器Shell进行开发
./run-in-docker.sh shell

# 在容器内验证导入
python -c "import fastapi; print('✅ FastAPI可用')"
```

#### ✅ 方案3: 专注功能开发
- IDE仅用于编辑代码
- 所有运行和测试都在Docker容器内进行
- 代码在容器中运行正常即可

## 🛠️ 开发工具

### 开发助手脚本
```bash
./run-in-docker.sh help    # 查看所有可用命令
./run-in-docker.sh start   # 启动服务
./run-in-docker.sh logs    # 查看日志
./run-in-docker.sh shell   # 进入容器
./run-in-docker.sh format  # 格式化代码
```

### 技术栈
- **后端**: FastAPI 0.104.1 + Python 3.12
- **数据库**: PostgreSQL 15 + SQLAlchemy 2.0.23  
- **缓存**: Redis 7
- **认证**: JWT + bcrypt
- **容器**: Docker + Docker Compose

## 📋 项目状态

### ✅ Day 1 完成情况
- [x] 基础架构搭建 (Docker + PostgreSQL + Redis)
- [x] 用户认证系统 (注册、登录、JWT、邮箱验证)
- [x] 数据库设计 (完整表结构)
- [x] API框架 (FastAPI + 自动文档)
- [x] 开发环境 (Python 3.12 + 现代依赖)

### 🚀 服务状态
- ✅ 后端API服务正常运行
- ✅ API文档可正常访问  
- ✅ 数据库连接正常
- ✅ Redis缓存服务正常

## 📖 文档

- [开发指南](DEVELOPMENT.md) - 详细的开发说明和FAQ
- [项目状态](PROJECT_STATUS.md) - 当前开发进度
- [产品需求文档](docs/PRD.md) - 完整的产品规划
- [系统架构文档](docs/v1-architecture.md) - 技术架构设计

## 🎯 核心特性（规划中）

- 🎬 **文本转视频**: 支持中英文提示词生成视频
- 🖼️ **图片转视频**: 上传图片生成动态视频  
- 🎭 **15种运镜方式**: 专业级运镜效果
- 💰 **4层订阅套餐**: Free/Standard/Pro/Ultimate
- 💳 **PayPal支付**: 国际化支付支持
- 🌐 **双语界面**: 中英文界面切换
- 📱 **响应式设计**: 支持桌面端和移动端

## 🤝 开发哲学

**功能优于形式，实用优于完美**

- 代码在Docker中正常运行比IDE无警告更重要
- 用户体验比开发体验更重要  
- 快速迭代比完美配置更重要

---

需要帮助？查看 [开发指南](DEVELOPMENT.md) 或进入容器调试：
```bash
./run-in-docker.sh shell
```

## 📁 项目结构

```
OrangeAI/
├── backend/                 # 后端服务
│   ├── app/
│   │   ├── api/            # API路由
│   │   ├── core/           # 核心配置
│   │   ├── models/         # 数据模型
│   │   ├── services/       # 业务服务
│   │   ├── tasks/          # 异步任务
│   │   └── utils/          # 工具函数
│   ├── alembic/           # 数据库迁移
│   ├── requirements.txt    # Python依赖
│   └── Dockerfile         # Docker配置
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── components/    # React组件
│   │   ├── pages/         # 页面组件
│   │   ├── services/      # API服务
│   │   ├── store/         # Redux Store
│   │   ├── i18n/          # 国际化
│   │   └── utils/         # 工具函数
│   ├── package.json       # Node.js依赖
│   └── Dockerfile         # Docker配置
├── docs/                   # 项目文档
│   ├── PRD.md             # 产品需求文档
│   ├── v1-architecture.md  # 系统架构
│   └── v1-development-plan.md # 开发计划
├── docker-compose.yml      # Docker编排
└── README.md              # 项目说明
```

## 🎨 设计规范

### 品牌配色
- **主背景色**: #000000 (黑色)
- **主题色**: #FF8C00 (橙色)
- **辅助色**: #1a1a1a (深灰)
- **文字色**: #ffffff (白色)
- **次要文字**: #cccccc (浅灰)

### UI设计原则
- **现代简约**: 简洁明了的界面设计
- **专业商务**: 体现平台的专业性
- **用户友好**: 符合用户使用习惯
- **响应式**: 完美适配各种设备

## 📊 核心指标

### 性能指标
- **API响应时间**: < 500ms
- **首页加载时间**: < 3秒
- **视频生成**: 1-10分钟（依据模型）
- **并发支持**: 1000+在线用户

### 业务指标
- **转化率**: 免费用户转付费用户
- **用户留存**: 月度活跃用户留存率
- **使用频次**: 平均每用户月度生成次数
- **收入指标**: 月度经常性收入(MRR)

## 🔒 安全与合规

### 数据安全
- **加密存储**: 用户密码bcrypt加密
- **JWT认证**: 安全的token认证机制
- **API限流**: 防止恶意请求和滥用
- **文件权限**: 基于用户权限的文件访问控制

### 隐私保护
- **GDPR合规**: 支持用户数据删除和导出
- **数据最小化**: 只收集必要的用户信息
- **透明度**: 清晰的隐私政策和用户协议

## 🚀 部署指南

### 生产环境部署

1. **服务器要求**
   - CPU: 4核心+
   - 内存: 8GB+
   - 存储: 100GB+ SSD
   - 网络: 100Mbps+

2. **Docker部署**
   ```bash
   # 生产环境配置
   docker-compose -f docker-compose.prod.yml up -d
   ```

3. **域名和SSL**
   ```bash
   # 配置域名解析
   # 申请SSL证书
   # 配置Nginx反向代理
   ```

4. **监控配置**
   ```bash
   # Prometheus监控
   # Grafana仪表板
   # 告警配置
   ```

## 📈 路线图

### V1.0 (当前版本)
- ✅ 双语国际化支持
- ✅ 15种运镜方式
- ✅ 4层订阅套餐
- ✅ PayPal支付集成
- ✅ 文本/图片转视频

### V2.0 (规划中)
- 🔄 视频转视频功能
- 🔄 高级视频编辑
- 🔄 社交分享功能
- 🔄 API开放平台
- 🔄 移动端App

### V3.0 (未来)
- 🔄 企业管理后台
- 🔄 多AI模型集成
- 🔄 实时协作功能
- 🔄 插件生态系统

## 🤝 贡献指南

我们欢迎社区贡献！请遵循以下步骤：

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交Pull Request

### 开发规范
- 代码风格: Black (Python), Prettier (TypeScript)
- 提交信息: 遵循Conventional Commits规范
- 测试覆盖: 新功能需要包含测试用例
- 文档更新: 重要更改需要更新文档

## 📄 许可证

本项目使用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙋‍♂️ 支持与反馈

### 获取帮助
- 📧 邮件: support@orange.ai
- 💬 Discord: [Orange.ai Community](https://discord.gg/orangeai)
- 📖 文档: [docs.orange.ai](https://docs.orange.ai)
- 🐛 Bug报告: [GitHub Issues](https://github.com/yourusername/OrangeAI/issues)

### 商务合作
- 📧 商务邮箱: business@orange.ai
- 📞 商务电话: +1-xxx-xxx-xxxx

---

<div align="center">

**🍊 Orange.ai - 让AI视频创作更简单**

[官网](https://orange.ai) • [文档](https://docs.orange.ai) • [社区](https://discord.gg/orangeai) • [博客](https://blog.orange.ai)

</div> 