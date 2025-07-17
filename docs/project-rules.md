---
description: 
globs: 
alwaysApply: true
---
# OrangeAI 项目开发规范

## 📋 项目原则与约束

### 1. 需求边界严格控制
- **功能边界**: 严格按照PRD执行，不得随意扩展功能范围
- **技术选型**: 坚持已确定的技术栈，不得随意更换
- **第三方依赖**: 优先使用稳定可靠的第三方服务
- **版本规划**: 按版本迭代，不得在当前版本混入下个版本功能

### 2. 架构设计原则
- **简单优于复杂**: 优先选择简单可靠的解决方案
- **可维护性**: 代码结构清晰，易于维护和扩展
- **可测试性**: 所有功能都应该可以被测试
- **安全第一**: 安全性考虑优于功能实现

### 3. 项目约束
- **总代码量**: 不超过12,000行
- **单文件大小**: 不超过500行
- **函数复杂度**: 圈复杂度不超过10
- **嵌套深度**: 不超过4层

## 🏗️ 代码质量标准

### 代码格式规范
- **行长度限制**: 每行代码最多79个字符，严格遵循PEP8标准
- **缩进**: 使用4个空格，不使用Tab
- **空行**: 顶级函数和类定义间用两个空行分隔
- **导入**: 按标准库、第三方库、本地应用顺序分组

### 命名规范
- **变量和函数**: 使用snake_case
- **类名**: 使用PascalCase
- **常量**: 使用UPPER_CASE
- **私有成员**: 前缀下划线_

### 注释规范
- **函数文档**: 使用中文docstring说明功能、参数、返回值
- **复杂逻辑**: 添加中文注释解释
- **TODO标记**: 使用TODO:注明待完成功能

### 类型标注
- **函数参数**: 必须添加类型标注
- **返回值**: 必须添加返回类型标注
- **变量**: 复杂类型必须添加类型标注

### 错误处理
- **异常捕获**: 具体异常类型，避免bare except
- **错误消息**: 使用中文，便于用户理解
- **日志记录**: 重要操作必须记录日志

### 性能考虑
- **避免硬编码**: 使用配置文件或常量
- **数据库查询**: 避免N+1查询，使用索引
- **缓存策略**: 合理使用Redis缓存
- **异步处理**: 长时间操作使用异步任务

### 代码组织
- **单一职责**: 每个函数只做一件事
- **模块划分**: 按功能模块组织代码
- **依赖注入**: 避免硬依赖，便于测试
- **配置分离**: 开发、测试、生产环境配置分离

### 安全规范
- **密码处理**: 使用bcrypt哈希
- **输入验证**: 所有用户输入必须验证
- **SQL注入**: 使用ORM防止SQL注入
- **敏感信息**: 不在代码中硬编码密钥

## 💻 Python 后端规范

### 1. 代码风格
```python
# 使用 Black 格式化代码
# 使用 flake8 进行代码检查
# 使用 isort 排序导入

# 函数命名: 小写+下划线
def generate_video_task():
    pass

# 类命名: 大驼峰
class VideoGenerationService:
    pass

# 常量: 大写+下划线
MAX_VIDEO_DURATION = 10
```

### 2. 文档字符串
```python
def create_video_task(prompt: str, duration: int) -> dict:
    """
    创建视频生成任务
    
    Args:
        prompt: 视频生成提示词
        duration: 视频时长(秒)
    
    Returns:
        任务信息字典
        
    Raises:
        ValueError: 当参数无效时抛出
    """
    pass
```

### 3. 类型注解
```python
from typing import Optional, List, Dict, Any

def process_video_request(
    user_id: int,
    prompt: str,
    options: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    pass
```

### 4. 错误处理
```python
# 使用自定义异常
class VideoGenerationError(Exception):
    """视频生成相关错误"""
    pass

# 统一错误处理
try:
    result = call_minimax_api(prompt)
except APIError as e:
    logger.error(f"API调用失败: {e}")
    raise VideoGenerationError(f"生成失败: {e}")
```

## 🌐 TypeScript 前端规范

### 1. 组件规范
```typescript
// 函数组件 + TypeScript
interface VideoPlayerProps {
  videoUrl: string;
  onLoadComplete?: () => void;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  videoUrl, 
  onLoadComplete 
}) => {
  return <div>...</div>;
};
```

### 2. 状态管理
```typescript
// Redux Toolkit Slice
interface VideoState {
  tasks: VideoTask[];
  loading: boolean;
  error: string | null;
}

const videoSlice = createSlice({
  name: 'video',
  initialState,
  reducers: {
    // 使用 Immer 语法
    addTask: (state, action) => {
      state.tasks.push(action.payload);
    }
  }
});
```

### 3. API 调用
```typescript
// 统一 API 接口
interface CreateTaskRequest {
  prompt: string;
  duration: number;
  aspectRatio: string;
}

const api = {
  createVideoTask: (data: CreateTaskRequest) =>
    axios.post<VideoTask>('/api/v1/tasks', data),
    
  getTaskStatus: (taskId: string) =>
    axios.get<VideoTask>(`/api/v1/tasks/${taskId}`)
};
```

## 🗂️ 目录结构规范

### 后端目录结构
```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI 应用入口
│   ├── config.py            # 配置管理
│   ├── database.py          # 数据库连接
│   ├── dependencies.py      # 依赖注入
│   │
│   ├── api/                 # API 路由
│   │   ├── __init__.py
│   │   ├── v1/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py      # 认证相关
│   │   │   ├── users.py     # 用户管理
│   │   │   ├── tasks.py     # 任务管理
│   │   │   └── files.py     # 文件管理
│   │
│   ├── core/                # 核心功能
│   │   ├── __init__.py
│   │   ├── auth.py          # 认证逻辑
│   │   ├── security.py      # 安全相关
│   │   └── exceptions.py    # 自定义异常
│   │
│   ├── models/              # 数据模型
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── task.py
│   │   └── file.py
│   │
│   ├── schemas/             # Pydantic 模式
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── task.py
│   │   └── file.py
│   │
│   ├── services/            # 业务逻辑
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── video_service.py
│   │   ├── file_service.py
│   │   └── minimax_service.py
│   │
│   ├── tasks/               # Celery 任务
│   │   ├── __init__.py
│   │   └── video_tasks.py
│   │
│   └── utils/               # 工具函数
│       ├── __init__.py
│       ├── logger.py
│       ├── validators.py
│       ├── helpers.py
│       └── camera_movements.py  # 运镜方式常量定义
```

### 前端目录结构
```
frontend/src/
├── components/              # 通用组件
│   ├── common/             # 基础组件
│   ├── forms/              # 表单组件
│   ├── layout/             # 布局组件
│   └── video/              # 视频相关组件
│
├── pages/                  # 页面组件
│   ├── auth/               # 认证页面
│   ├── dashboard/          # 仪表板
│   ├── home/               # 首页
│   ├── pricing/            # 订阅套餐页面
│   └── profile/            # 用户中心
│
├── hooks/                  # 自定义 Hooks
├── services/               # API 服务
├── store/                  # Redux 状态管理
├── utils/                  # 工具函数
├── types/                  # TypeScript 类型定义
├── constants/              # 常量定义
├── i18n/                   # 国际化
│   ├── locales/           # 语言文件
│   │   ├── en.json        # 英文翻译
│   │   └── zh.json        # 中文翻译
│   ├── index.ts           # 国际化配置
│   └── constants.ts       # 国际化常量
```

## 🔧 开发工具配置

### Black格式化
```toml
[tool.black]
line-length = 79
target-version = ['py312']
```

### Flake8检查
```ini
[flake8]
max-line-length = 79
extend-ignore = E203, W503
```

### isort导入排序
```toml
[tool.isort]
profile = "black"
line_length = 79
```

### Pre-commit 配置
```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/psf/black
    rev: 22.3.0
    hooks:
      - id: black
  - repo: https://github.com/pycqa/isort
    rev: 5.10.1
    hooks:
      - id: isort
```

### IDE 配置
```json
// .vscode/settings.json
{
  "python.formatting.provider": "black",
  "python.linting.enabled": true,
  "python.linting.flake8Enabled": true,
  "typescript.preferences.importModuleSpecifier": "relative"
}
```

## 🧪 测试规范

### 测试要求
- **单元测试**: 核心业务逻辑必须有测试
- **集成测试**: API端点必须有测试
- **覆盖率**: 代码覆盖率不低于80%

### 1. 后端测试
```python
import pytest
from fastapi.testclient import TestClient

def test_create_video_task():
    """测试视频任务创建"""
    response = client.post("/api/v1/tasks", json={
        "prompt": "测试视频",
        "duration": 5
    })
    assert response.status_code == 200
    assert "task_id" in response.json()
```

### 2. 前端测试
```typescript
import { render, screen } from '@testing-library/react';

test('renders video generation form', () => {
  render(<VideoGenerationForm />);
  const promptInput = screen.getByLabelText(/提示词/i);
  expect(promptInput).toBeInTheDocument();
});
```

### 3. 测试覆盖率要求
- **单元测试覆盖率**: > 80%
- **集成测试**: 覆盖所有 API 端点
- **E2E测试**: 覆盖主要用户流程

## 📝 Git 规范

### 1. 分支管理
```
main                # 主分支，用于生产环境
develop             # 开发分支
feature/xxx         # 功能分支
hotfix/xxx          # 热修复分支
```

### 2. 提交信息规范
```
类型: 简短描述

类型说明:
- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式调整
- refactor: 代码重构
- test: 测试相关
- chore: 构建过程或辅助工具的变动

示例:
feat: 添加视频生成任务API
fix: 修复文件上传错误处理
docs: 更新API文档
```

### 代码审查
- 所有代码必须经过代码审查
- 遵循以上所有规范
- 确保测试通过

## 🚀 部署规范

### 1. 环境管理
```bash
# 环境变量文件
.env.development    # 开发环境
.env.testing       # 测试环境
.env.production    # 生产环境
```

### 2. Docker 构建
```dockerfile
# 多阶段构建，优化镜像大小
FROM python:3.11-slim as builder
# ... 构建步骤

FROM python:3.11-slim as runtime
# ... 运行时配置
```

### 3. 版本发布
```
版本号格式: MAJOR.MINOR.PATCH
- MAJOR: 不兼容的 API 修改
- MINOR: 向下兼容的功能性新增
- PATCH: 向下兼容的问题修正

示例: v1.0.0, v1.1.0, v1.1.1
```

## 📊 监控和日志规范

### 1. 日志规范
```python
import logging
from app.utils.logger import get_logger

logger = get_logger(__name__)

# 日志级别使用
logger.debug("调试信息")
logger.info("一般信息")
logger.warning("警告信息")
logger.error("错误信息")
logger.critical("严重错误")
```

### 2. 性能监控
- **响应时间监控**: 每个 API 端点
- **错误率监控**: 4xx, 5xx 错误统计
- **资源使用监控**: CPU, 内存, 磁盘使用率
- **业务指标监控**: 任务成功率, 用户活跃度

## 🔒 安全规范

### 1. 输入验证
```python
from pydantic import BaseModel, validator

class VideoTaskCreate(BaseModel):
    prompt: str
    duration: int
    
    @validator('prompt')
    def validate_prompt(cls, v):
        if len(v) > 500:
            raise ValueError('提示词不能超过500字符')
        return v
```

### 2. 敏感信息处理
- **API密钥**: 使用环境变量存储
- **用户密码**: 使用bcrypt加密
- **JWT Token**: 设置合理过期时间
- **日志脱敏**: 不记录敏感信息

## 📋 Code Review 规范

### 1. 必检项目
- [ ] 代码功能是否符合需求
- [ ] 代码风格是否符合规范
- [ ] 是否有适当的错误处理
- [ ] 是否有安全风险
- [ ] 是否有性能问题
- [ ] 测试覆盖是否充分

### 2. Review 流程
1. **创建 PR**: 提供清晰的描述和测试说明
2. **自动检查**: CI/CD 自动运行测试和代码检查
3. **人工审查**: 至少一人进行代码审查
4. **修改完善**: 根据反馈修改代码
5. **合并代码**: 审查通过后合并到目标分支

## 🎯 质量把控

### 1. 开发阶段
- **需求评审**: 确保需求理解准确
- **设计评审**: 技术方案合理性评估
- **代码评审**: 代码质量和规范检查

### 2. 测试阶段
- **功能测试**: 验证功能正确性
- **性能测试**: 验证性能指标
- **安全测试**: 验证安全性
- **用户体验测试**: 验证易用性

### 3. 发布阶段
- **灰度发布**: 小范围验证
- **监控告警**: 实时监控系统状态
- **回滚准备**: 快速回滚机制

## 📞 问题处理流程

### 1. Bug 处理
1. **问题报告**: 详细记录问题现象和复现步骤
2. **问题分析**: 定位问题根因
3. **解决方案**: 制定修复方案
4. **测试验证**: 验证修复效果
5. **发布修复**: 部署到生产环境

### 2. 紧急问题处理
- **立即响应**: 30分钟内响应
- **问题隔离**: 优先隔离问题影响
- **快速修复**: 临时方案快速上线
- **根因分析**: 事后进行深入分析
- **预防措施**: 制定预防措施

## 📚 文档维护

### 1. 必需文档
- **API文档**: 自动生成并保持更新
- **部署文档**: 详细部署和运维说明
- **故障处理文档**: 常见问题解决方案
- **变更日志**: 记录每次发布的变更内容

### 2. 文档更新
- **同步更新**: 代码变更时同步更新文档
- **定期审查**: 定期检查文档准确性
- **用户反馈**: 根据用户反馈完善文档

## 🎯 开发指导原则

### 基本原则
- 始终使用中文输出答案
- 每次操作前详细说明具体操作内容
- 优先选择简洁优雅的解决方案
- 避免硬编码，使用配置文件或常量
- 面向生产环境开发，避免开发环境特殊配置
- 严格遵循主流编程语言的编码标准
- 考虑性能优化，避免低效算法和代码
- 添加必要的中文注释，清晰解释复杂逻辑
- 实现适当的错误处理，防止程序崩溃

### 文件引用
- [PRD.md](mdc:docs/PRD.md)
---

**注意**: 本规范文档将根据项目发展持续更新和完善，所有团队成员都应严格遵守以上规范。