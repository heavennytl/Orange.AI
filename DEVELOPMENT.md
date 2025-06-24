# Orange.ai 开发指南

## 🚀 快速开始

### 使用Docker开发（推荐）

```bash
# 启动所有服务
./run-in-docker.sh start

# 查看服务状态
./run-in-docker.sh status

# 查看API文档
./run-in-docker.sh docs
```

## 💡 关于IDE导入错误

### 为什么会有导入错误？

您在IDE中看到的导入错误（如`无法解析导入 "fastapi"`）是**正常现象**，原因：

1. **容器化开发**: 我们使用Docker容器运行Python 3.12环境
2. **本地环境**: 您的本地系统是Python 3.6，没有安装相关依赖
3. **IDE限制**: IDE无法直接访问Docker容器内的Python环境

### 这些错误不影响开发！

✅ **代码运行正常**: Docker容器内有完整的Python 3.12 + 所有依赖  
✅ **功能完整**: API服务、数据库、认证系统都正常工作  
✅ **生产就绪**: 容器环境就是生产环境的镜像  

### 解决IDE警告的方法

#### 方法1: 禁用类型检查（已配置）
```json
// backend/.vscode/settings.json
{
    "python.analysis.typeCheckingMode": "off",
    "python.linting.enabled": false
}
```

#### 方法2: 使用Docker命令
```bash
# 进入容器执行Python命令
./run-in-docker.sh shell

# 在容器内运行Python
python -c "import fastapi; print('✅ FastAPI available')"
```

#### 方法3: 专注容器开发
- 使用 `./run-in-docker.sh` 脚本管理所有开发任务
- 在Docker容器内进行代码测试和调试
- IDE仅用于编辑代码，运行交给Docker

## 🛠️ 开发工作流

### 日常开发
```bash
# 1. 启动开发环境
./run-in-docker.sh start

# 2. 编辑代码（在IDE中）
# 代码保存后会自动重载

# 3. 查看日志
./run-in-docker.sh logs

# 4. 测试API
curl http://localhost:8000/health
```

### 代码质量
```bash
# 格式化代码
./run-in-docker.sh format

# 运行测试
./run-in-docker.sh test
```

### 依赖管理
```bash
# 安装新依赖
./run-in-docker.sh install package-name

# 重建容器（依赖变更后）
docker compose build backend
```

## 📊 服务地址

- **API服务**: http://localhost:8000
- **API文档**: http://localhost:8000/docs
- **健康检查**: http://localhost:8000/health
- **数据库**: localhost:5432 (PostgreSQL)
- **Redis**: localhost:6379

## 🔧 高级用法

### 进入容器Shell
```bash
./run-in-docker.sh shell

# 在容器内可以直接使用所有Python工具
python --version  # Python 3.12
pip list         # 查看已安装包
pytest           # 运行测试
black app/       # 格式化代码
```

### 数据库操作
```bash
# 数据库迁移
./run-in-docker.sh migrate

# 连接数据库
docker compose exec postgres psql -U orangeai -d orangeai
```

## 🎯 开发重点

1. **忽略IDE导入警告** - 这些不影响实际开发
2. **使用Docker环境** - 所有操作都在容器内进行
3. **关注功能实现** - API正常工作比IDE警告更重要
4. **容器化思维** - 开发环境就是生产环境

## 🆘 常见问题

### Q: 为什么不在本地安装Python 3.12？
A: 
- 系统环境复杂，升级风险高
- Docker提供一致的开发环境
- 生产部署更可靠

### Q: IDE报错很烦人怎么办？
A:
- 已配置禁用类型检查
- 专注业务逻辑开发
- 代码在Docker中运行正常即可

### Q: 如何调试代码？
A:
```bash
# 在代码中添加打印语句
print("Debug info")

# 查看实时日志
./run-in-docker.sh logs

# 进入容器交互调试
./run-in-docker.sh shell
python -c "from app.models.user import User; print(User.__table__)"
```

---

记住：**功能优于形式，实用优于完美** 🍊 