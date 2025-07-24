# Orange.ai 服务管理脚本使用指南

本目录包含了 Orange.ai 项目的各种管理脚本，用于简化部署、测试和日常运维工作。

## ⚠️ 重要说明

**推荐使用 `simple_service_manager.sh`** - 这是新的简化版服务管理脚本，专门解决内存不足和构建失败问题。

- ✅ **推荐**: `simple_service_manager.sh` - 简单可靠，自动处理内存管理
- ❌ **不推荐**: `service_manager.sh` - 功能复杂，容易出现内存问题

## 📁 脚本概览

### 🚀 部署脚本
- **`deploy.sh`** - 一键部署脚本，用于生产环境的完整部署
- **`backup.sh`** - 数据备份脚本，支持数据库和文件备份
- **`restore.sh`** - 数据恢复脚本，从备份文件恢复数据

### 🛠️ 服务管理脚本
- **`simple_service_manager.sh`** - 简化服务管理工具（推荐使用）⭐
- **`service_manager.sh`** - 完整服务管理工具（功能复杂，已弃用）
- **`quick_ops.sh`** - 快捷操作菜单，交互式服务管理
- **`dev_manager.sh`** - 开发模式管理工具

## 🎯 主要功能

### 1. 简化服务管理器 (`simple_service_manager.sh`) ⭐ 推荐

这是新的简化版服务管理工具，专注于核心功能，简单可靠。

```bash
# 基本用法
sudo ./scripts/simple_service_manager.sh [命令]

# 常用命令示例
sudo ./scripts/simple_service_manager.sh restart-all  # 重启所有服务（推荐）
sudo ./scripts/simple_service_manager.sh build       # 仅构建前端
sudo ./scripts/simple_service_manager.sh status      # 查看服务状态
sudo ./scripts/simple_service_manager.sh stop-all    # 停止所有服务
sudo ./scripts/simple_service_manager.sh cleanup     # 清理进程
```

#### 支持的命令：
- `restart-all` - 重启所有服务（清理+构建+启动）
- `build` - 仅构建前端应用
- `status` - 查看服务状态和内存使用
- `stop-all` - 停止所有服务
- `cleanup` - 清理所有非IDE进程
- `help` - 显示帮助信息

#### 脚本特点：
- ✅ **简单可靠**：逻辑清晰，不会出现复杂的内存管理问题
- ✅ **自动清理**：每次重启都会清理所有非IDE进程，确保干净环境
- ✅ **Vite构建**：使用Vite替代react-scripts，构建速度更快，内存占用更少
- ✅ **VSCode检测**：自动检测并处理VSCode重复实例问题
- ✅ **一键操作**：`restart-all` 命令完成所有必要步骤

### 2. 完整服务管理器 (`service_manager.sh`) - 已弃用

这是原来的复杂版本，功能全面但逻辑复杂，容易出现内存管理问题。**不推荐使用**。

如果确实需要使用，参考以下命令：

```bash
# 基本用法（不推荐）
./scripts/service_manager.sh [命令] [服务名]

# 示例命令
./scripts/service_manager.sh restart-all        # 重启所有服务
./scripts/service_manager.sh status             # 查看状态
./scripts/service_manager.sh build              # 构建前端
```

**注意**：此脚本包含复杂的内存管理逻辑，可能导致构建失败或IDE进程异常。建议使用简化版本。

### 3. 快捷操作 (`quick_ops.sh`)

提供交互式菜单，适合不熟悉命令行的用户。

```bash
./scripts/quick_ops.sh
```

然后按照菜单提示选择操作即可。

### 4. 开发模式管理 (`dev_manager.sh`)

专门用于开发环境的服务管理。

```bash
# 开发环境命令
./scripts/dev_manager.sh dev-start      # 启动开发环境
./scripts/dev_manager.sh dev-stop       # 停止开发环境
./scripts/dev_manager.sh dev-status     # 查看开发状态
./scripts/dev_manager.sh dev-logs       # 查看开发日志
./scripts/dev_manager.sh db-reset       # 重置数据库
./scripts/dev_manager.sh test           # 运行测试
```

## 🔧 使用场景

### 生产环境部署
```bash
# 1. 首次部署
sudo ./scripts/deploy.sh

# 2. 日常管理（推荐使用简化脚本）
sudo ./scripts/simple_service_manager.sh status      # 检查状态
sudo ./scripts/simple_service_manager.sh restart-all # 重启所有服务
```

### 日常运维（推荐使用简化脚本）
```bash
# 重启所有服务（最常用）
sudo ./scripts/simple_service_manager.sh restart-all

# 查看服务状态
sudo ./scripts/simple_service_manager.sh status

# 仅构建前端
sudo ./scripts/simple_service_manager.sh build

# 停止所有服务
sudo ./scripts/simple_service_manager.sh stop-all
```

### 开发测试
```bash
# 启动开发环境
./scripts/dev_manager.sh dev-start

# 查看开发状态
./scripts/dev_manager.sh dev-status

# 运行测试
./scripts/dev_manager.sh test
```

### 故障排查
```bash
# 检查所有服务状态
./scripts/service_manager.sh status

# 进行健康检查
./scripts/service_manager.sh health

# 查看错误日志
./scripts/service_manager.sh logs backend 200

# 重启有问题的服务
sudo ./scripts/service_manager.sh restart backend
```

## 📋 权限要求

- **查看类命令** (status, logs, health, monitor): 普通用户权限
- **控制类命令** (start, stop, restart): 需要 root 权限
- **系统操作** (backup, restore, deploy): 需要 root 权限

## 🌟 最佳实践

### 1. 推荐的日常操作流程
```bash
# 日常服务重启（推荐）
sudo ./scripts/simple_service_manager.sh restart-all

# 检查服务状态
sudo ./scripts/simple_service_manager.sh status

# 仅重新构建前端
sudo ./scripts/simple_service_manager.sh build
```

### 2. 故障恢复流程
```bash
# 服务异常时的恢复流程（推荐）
sudo ./scripts/simple_service_manager.sh stop-all
sleep 5
sudo ./scripts/simple_service_manager.sh restart-all
```

### 3. 代码更新后的部署
```bash
# 代码更新后的重启流程（推荐）
cd /var/www/OrangeAI
git pull  # 更新代码
sudo ./scripts/simple_service_manager.sh restart-all
```

### 4. 构建系统优化
```bash
# 项目已升级到Vite构建系统，具有以下优势：
# ✅ 构建速度更快（23秒 vs 之前的分钟级）
# ✅ 内存占用更少（依赖减少53%）
# ✅ 开发服务器启动更快（396ms）
# ✅ 自动代码分割和优化

# 如果遇到构建问题，使用简化脚本
sudo ./scripts/simple_service_manager.sh restart-all
# 该脚本会自动：
# 1. 检测VSCode重复实例并提示清理
# 2. 清理所有非IDE进程
# 3. 使用Vite快速构建
# 4. 重新启动所有服务
```

## 📞 常见问题

### Q: 服务启动失败怎么办？
```bash
# 查看详细错误信息
./scripts/service_manager.sh logs [服务名]
journalctl -u [systemd服务名] -n 50
```

### Q: 如何查看实时日志？
```bash
# 实时查看日志
journalctl -u orangeai-backend -f
# 或使用监控功能
./scripts/service_manager.sh monitor
```

### Q: 数据库连接失败？
```bash
# 检查数据库状态
./scripts/service_manager.sh status db
# 重启数据库
sudo ./scripts/service_manager.sh restart db
```

### Q: 如何进行完整的系统重启？
```bash
sudo ./scripts/service_manager.sh restart all
```

## 📝 日志位置

- **系统服务日志**: `journalctl -u [服务名]`
- **开发环境日志**: `/tmp/orangeai-*-dev.log`
- **备份日志**: `/var/log/orangeai/backup.log`
- **Nginx日志**: `/var/log/nginx/`

## 🔗 相关文档

- [部署检查清单](../DEPLOYMENT_CHECKLIST.md)
- [项目架构文档](../docs/v1-architecture.md)
- [开发计划](../docs/v1-development-plan.md)

---

💡 **提示**: 建议将常用命令创建别名，例如在 `~/.bashrc` 中添加：
```bash
alias oa-status="cd /var/www/OrangeAI && ./scripts/service_manager.sh status"
alias oa-health="cd /var/www/OrangeAI && ./scripts/service_manager.sh health"
alias oa-logs="cd /var/www/OrangeAI && ./scripts/service_manager.sh logs"
```

# 脚本使用说明

## sync_failed_videos.py - 重新同步失败的视频任务

### 功能描述
该脚本用于重新同步因下载存储失败的视频任务。脚本会：
1. 查找状态为FAIL且有file_id的视频任务
2. 从MiniMax获取文件下载链接
3. 下载视频文件并生成缩略图
4. 上传到OSS存储
5. 更新数据库记录

### 使用方法

#### 1. 查看需要同步的任务（预览模式）
```bash
cd /var/www/OrangeAI/scripts
python3 sync_failed_videos.py --dry-run
```

#### 2. 同步所有失败任务
```bash
cd /var/www/OrangeAI/scripts
python3 sync_failed_videos.py
```

#### 3. 同步指定任务ID
```bash
cd /var/www/OrangeAI/scripts
python3 sync_failed_videos.py --task-ids 1 2
```

#### 4. 查看指定任务ID（预览模式）
```bash
cd /var/www/OrangeAI/scripts
python3 sync_failed_videos.py --task-ids 1 2 --dry-run
```

### 参数说明

- `--task-ids`: 指定要同步的任务ID列表，不指定则同步所有失败任务
- `--dry-run`: 仅显示将要同步的任务，不执行实际同步

### 示例

针对您提供的失败任务（ID为1和2），可以使用以下命令：

```bash
# 预览要同步的任务
python3 sync_failed_videos.py --task-ids 1 2 --dry-run

# 执行同步
python3 sync_failed_videos.py --task-ids 1 2
```

### 注意事项

1. 脚本会自动检查数据库连接
2. 只会处理有file_id的失败任务（说明MiniMax生成成功，只是下载失败）
3. 脚本会创建或更新VideoFile记录
4. 成功同步后，任务状态会更新为SUCCESS
5. 如果任务已存在VideoFile记录，会更新现有记录

### 脚本执行权限

如果脚本没有执行权限，请先添加：
```bash
chmod +x sync_failed_videos.py
```

### 日志输出

脚本会输出详细的日志信息，包括：
- 任务查找结果
- 下载链接获取状态
- 文件处理进度
- 数据库更新结果
- 最终同步统计 