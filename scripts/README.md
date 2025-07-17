# Orange.ai 服务管理脚本使用指南

本目录包含了 Orange.ai 项目的各种管理脚本，用于简化部署、测试和日常运维工作。

## 📁 脚本概览

### 🚀 部署脚本
- **`deploy.sh`** - 一键部署脚本，用于生产环境的完整部署
- **`backup.sh`** - 数据备份脚本，支持数据库和文件备份
- **`restore.sh`** - 数据恢复脚本，从备份文件恢复数据

### 🛠️ 服务管理脚本
- **`service_manager.sh`** - 统一服务管理工具（主要工具）
- **`quick_ops.sh`** - 快捷操作菜单，交互式服务管理
- **`dev_manager.sh`** - 开发模式管理工具

## 🎯 主要功能

### 1. 服务管理器 (`service_manager.sh`)

这是最重要的管理工具，提供完整的服务控制功能。

```bash
# 基本用法
./scripts/service_manager.sh [命令] [服务名]

# 常用命令示例
./scripts/service_manager.sh start all          # 启动所有服务
./scripts/service_manager.sh stop backend       # 停止后端服务
./scripts/service_manager.sh restart frontend   # 重启前端服务
./scripts/service_manager.sh status             # 查看所有服务状态
./scripts/service_manager.sh logs backend 100   # 查看后端最近100行日志
./scripts/service_manager.sh health             # 进行健康检查
./scripts/service_manager.sh monitor            # 实时监控（Ctrl+C退出）
./scripts/service_manager.sh backup             # 数据备份
```

#### 支持的命令：
- `start` - 启动服务
- `stop` - 停止服务  
- `restart` - 重启服务
- `status` - 查看状态
- `logs` - 查看日志
- `health` - 健康检查
- `backup` - 数据备份
- `restore` - 数据恢复
- `monitor` - 实时监控

#### 支持的服务：
- `all` - 所有服务
- `backend` - 后端API服务 (orangeai-backend)
- `frontend` - 前端Web服务 (orangeai-frontend)  
- `celery` - 异步任务服务 (orangeai-celery)
- `db` - PostgreSQL数据库
- `redis` - Redis缓存
- `nginx` - Nginx反向代理

### 2. 快捷操作 (`quick_ops.sh`)

提供交互式菜单，适合不熟悉命令行的用户。

```bash
./scripts/quick_ops.sh
```

然后按照菜单提示选择操作即可。

### 3. 开发模式管理 (`dev_manager.sh`)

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

# 2. 日常管理
./scripts/service_manager.sh status     # 检查状态
./scripts/service_manager.sh health     # 健康检查
./scripts/service_manager.sh backup     # 定期备份
```

### 前端服务自动端口清理
所有前端服务的启动和重启操作都会自动清理3000端口占用，确保服务能正常启动：
```bash
# 这些命令都会自动清理3000端口占用
sudo ./scripts/service_manager.sh start frontend
sudo ./scripts/service_manager.sh restart frontend
sudo ./scripts/service_manager.sh start-all
sudo ./scripts/service_manager.sh restart-all
```

### 日常运维
```bash
# 重启特定服务
sudo ./scripts/service_manager.sh restart backend

# 查看服务日志
./scripts/service_manager.sh logs backend

# 实时监控
./scripts/service_manager.sh monitor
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

### 1. 日常检查例程
```bash
# 每日健康检查
./scripts/service_manager.sh health

# 每周完整状态检查
./scripts/service_manager.sh status
./scripts/service_manager.sh logs backend 50
./scripts/service_manager.sh logs frontend 50
```

### 2. 部署后验证
```bash
# 部署完成后的验证流程
sudo ./scripts/deploy.sh
sleep 30
./scripts/service_manager.sh health
./scripts/service_manager.sh status
```

### 3. 故障恢复
```bash
# 服务异常时的恢复流程
./scripts/service_manager.sh stop all
sleep 10
./scripts/service_manager.sh start all
./scripts/service_manager.sh health
```

### 4. 更新部署
```bash
# 代码更新后的重启流程
sudo ./scripts/service_manager.sh stop all
# 更新代码...
sudo ./scripts/service_manager.sh start all
./scripts/service_manager.sh health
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