#!/bin/bash

# Orange.ai 开发模式管理脚本
# ============================
# 用于开发环境的服务管理和调试

PROJECT_DIR="/var/www/OrangeAI"

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# 日志函数
log() {
    echo -e "[$(date '+%H:%M:%S')] ${GREEN}INFO${NC}: $1"
}

warn() {
    echo -e "[$(date '+%H:%M:%S')] ${YELLOW}WARN${NC}: $1"
}

error() {
    echo -e "[$(date '+%H:%M:%S')] ${RED}ERROR${NC}: $1"
}

# 显示帮助
show_help() {
    echo -e "${CYAN}Orange.ai 开发模式管理工具${NC}"
    echo ""
    echo "用法: $0 [命令]"
    echo ""
    echo -e "${YELLOW}命令:${NC}"
    echo "  dev-start     - 启动开发环境"
    echo "  dev-stop      - 停止开发环境"
    echo "  dev-restart   - 重启开发环境"
    echo "  dev-logs      - 查看开发日志"
    echo "  dev-status    - 查看开发状态"
    echo "  db-reset      - 重置数据库"
    echo "  db-migrate    - 运行数据库迁移"
    echo "  test          - 运行测试"
    echo "  install-deps  - 安装依赖"
    echo "  build         - 构建项目"
    echo ""
}

# 检查虚拟环境
check_venv() {
    if [ ! -d "$PROJECT_DIR/backend/venv" ]; then
        error "虚拟环境不存在，请先运行: python3 -m venv backend/venv"
        return 1
    fi
    
    if [ -z "$VIRTUAL_ENV" ]; then
        log "激活虚拟环境..."
        source "$PROJECT_DIR/backend/venv/bin/activate"
    fi
}

# 启动开发环境
dev_start() {
    log "启动开发环境..."
    
    # 确保必要服务运行
    log "检查基础服务..."
    
    # 启动PostgreSQL
    if ! systemctl is-active --quiet postgresql; then
        log "启动PostgreSQL..."
        sudo systemctl start postgresql
    fi
    
    # 启动Redis
    if ! systemctl is-active --quiet redis-server; then
        log "启动Redis..."
        sudo systemctl start redis-server
    fi
    
    # 检查虚拟环境
    check_venv
    
    # 启动后端开发服务器
    log "启动后端开发服务器..."
    cd "$PROJECT_DIR/backend"
    export PYTHONPATH="$PROJECT_DIR/backend:$PYTHONPATH"
    
    # 在后台启动FastAPI开发服务器
    nohup uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload > /tmp/orangeai-backend-dev.log 2>&1 &
    echo $! > /tmp/orangeai-backend-dev.pid
    
    # 启动Celery开发worker
    log "启动Celery开发worker..."
    nohup celery -A app.tasks.celery worker --loglevel=debug > /tmp/orangeai-celery-dev.log 2>&1 &
    echo $! > /tmp/orangeai-celery-dev.pid
    
    # 启动前端开发服务器
    log "启动前端开发服务器..."
    cd "$PROJECT_DIR/frontend"
    nohup npm start > /tmp/orangeai-frontend-dev.log 2>&1 &
    echo $! > /tmp/orangeai-frontend-dev.pid
    
    sleep 3
    log "开发环境启动完成!"
    
    echo ""
    echo -e "${GREEN}开发环境访问地址:${NC}"
    echo "  前端: http://localhost:3000"
    echo "  后端API: http://localhost:8000"
    echo "  API文档: http://localhost:8000/docs"
    echo ""
}

# 停止开发环境
dev_stop() {
    log "停止开发环境..."
    
    # 停止后端
    if [ -f /tmp/orangeai-backend-dev.pid ]; then
        local backend_pid=$(cat /tmp/orangeai-backend-dev.pid)
        if kill -0 $backend_pid 2>/dev/null; then
            log "停止后端开发服务器..."
            kill $backend_pid
            rm -f /tmp/orangeai-backend-dev.pid
        fi
    fi
    
    # 停止Celery
    if [ -f /tmp/orangeai-celery-dev.pid ]; then
        local celery_pid=$(cat /tmp/orangeai-celery-dev.pid)
        if kill -0 $celery_pid 2>/dev/null; then
            log "停止Celery开发worker..."
            kill $celery_pid
            rm -f /tmp/orangeai-celery-dev.pid
        fi
    fi
    
    # 停止前端
    if [ -f /tmp/orangeai-frontend-dev.pid ]; then
        local frontend_pid=$(cat /tmp/orangeai-frontend-dev.pid)
        if kill -0 $frontend_pid 2>/dev/null; then
            log "停止前端开发服务器..."
            kill $frontend_pid
            rm -f /tmp/orangeai-frontend-dev.pid
        fi
    fi
    
    # 清理可能残留的Node.js进程
    pkill -f "npm start" 2>/dev/null || true
    pkill -f "react-scripts start" 2>/dev/null || true
    
    log "开发环境已停止"
}

# 重启开发环境
dev_restart() {
    log "重启开发环境..."
    dev_stop
    sleep 2
    dev_start
}

# 查看开发日志
dev_logs() {
    echo -e "${CYAN}=== 开发环境日志 ===${NC}"
    echo ""
    
    echo -e "${YELLOW}后端日志:${NC}"
    if [ -f /tmp/orangeai-backend-dev.log ]; then
        tail -20 /tmp/orangeai-backend-dev.log
    else
        echo "后端日志文件不存在"
    fi
    
    echo ""
    echo -e "${YELLOW}Celery日志:${NC}"
    if [ -f /tmp/orangeai-celery-dev.log ]; then
        tail -20 /tmp/orangeai-celery-dev.log
    else
        echo "Celery日志文件不存在"
    fi
    
    echo ""
    echo -e "${YELLOW}前端日志:${NC}"
    if [ -f /tmp/orangeai-frontend-dev.log ]; then
        tail -20 /tmp/orangeai-frontend-dev.log
    else
        echo "前端日志文件不存在"
    fi
}

# 查看开发状态
dev_status() {
    echo -e "${CYAN}=== 开发环境状态 ===${NC}"
    echo ""
    
    # 检查后端
    if [ -f /tmp/orangeai-backend-dev.pid ]; then
        local backend_pid=$(cat /tmp/orangeai-backend-dev.pid)
        if kill -0 $backend_pid 2>/dev/null; then
            echo -e "  ✓ 后端开发服务器 ${GREEN}运行中${NC} (PID: $backend_pid)"
        else
            echo -e "  ✗ 后端开发服务器 ${RED}已停止${NC}"
        fi
    else
        echo -e "  ✗ 后端开发服务器 ${RED}未启动${NC}"
    fi
    
    # 检查Celery
    if [ -f /tmp/orangeai-celery-dev.pid ]; then
        local celery_pid=$(cat /tmp/orangeai-celery-dev.pid)
        if kill -0 $celery_pid 2>/dev/null; then
            echo -e "  ✓ Celery开发worker ${GREEN}运行中${NC} (PID: $celery_pid)"
        else
            echo -e "  ✗ Celery开发worker ${RED}已停止${NC}"
        fi
    else
        echo -e "  ✗ Celery开发worker ${RED}未启动${NC}"
    fi
    
    # 检查前端
    if [ -f /tmp/orangeai-frontend-dev.pid ]; then
        local frontend_pid=$(cat /tmp/orangeai-frontend-dev.pid)
        if kill -0 $frontend_pid 2>/dev/null; then
            echo -e "  ✓ 前端开发服务器 ${GREEN}运行中${NC} (PID: $frontend_pid)"
        else
            echo -e "  ✗ 前端开发服务器 ${RED}已停止${NC}"
        fi
    else
        echo -e "  ✗ 前端开发服务器 ${RED}未启动${NC}"
    fi
    
    echo ""
    
    # 检查基础服务
    echo -e "${YELLOW}基础服务状态:${NC}"
    
    if systemctl is-active --quiet postgresql; then
        echo -e "  ✓ PostgreSQL ${GREEN}运行中${NC}"
    else
        echo -e "  ✗ PostgreSQL ${RED}已停止${NC}"
    fi
    
    if systemctl is-active --quiet redis-server; then
        echo -e "  ✓ Redis ${GREEN}运行中${NC}"
    else
        echo -e "  ✗ Redis ${RED}已停止${NC}"
    fi
}

# 重置数据库
db_reset() {
    warn "这将清空所有数据库数据！"
    read -p "确认重置数据库? (y/N): " confirm
    
    if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
        log "取消重置操作"
        return 0
    fi
    
    log "重置数据库..."
    check_venv
    
    cd "$PROJECT_DIR/backend"
    export PYTHONPATH="$PROJECT_DIR/backend:$PYTHONPATH"
    
    # 删除所有表
    log "删除数据库表..."
    alembic downgrade base
    
    # 重新创建表
    log "重新创建数据库表..."
    alembic upgrade head
    
    log "数据库重置完成"
}

# 运行数据库迁移
db_migrate() {
    log "运行数据库迁移..."
    check_venv
    
    cd "$PROJECT_DIR/backend"
    export PYTHONPATH="$PROJECT_DIR/backend:$PYTHONPATH"
    
    alembic upgrade head
    
    log "数据库迁移完成"
}

# 运行测试
run_test() {
    log "运行测试..."
    check_venv
    
    cd "$PROJECT_DIR/backend"
    export PYTHONPATH="$PROJECT_DIR/backend:$PYTHONPATH"
    
    # 运行后端测试
    if [ -d "tests" ]; then
        log "运行后端测试..."
        python -m pytest tests/ -v
    else
        warn "后端测试目录不存在"
    fi
    
    # 运行前端测试
    cd "$PROJECT_DIR/frontend"
    if [ -f "package.json" ]; then
        log "运行前端测试..."
        npm test -- --watchAll=false
    else
        warn "前端package.json不存在"
    fi
}

# 安装依赖
install_deps() {
    log "安装项目依赖..."
    
    # 后端依赖
    log "安装后端依赖..."
    check_venv
    cd "$PROJECT_DIR/backend"
    pip install --upgrade pip
    pip install -r requirements.txt
    
    # 前端依赖
    log "安装前端依赖..."
    cd "$PROJECT_DIR/frontend"
    npm install
    
    log "依赖安装完成"
}

# 构建项目
build_project() {
    log "构建项目..."
    
    # 构建前端
    log "构建前端..."
    cd "$PROJECT_DIR/frontend"
    npm run build
    
    log "项目构建完成"
}

# 主函数
main() {
    local command=$1
    
    case $command in
        "dev-start")
            dev_start
            ;;
        "dev-stop")
            dev_stop
            ;;
        "dev-restart")
            dev_restart
            ;;
        "dev-logs")
            dev_logs
            ;;
        "dev-status")
            dev_status
            ;;
        "db-reset")
            db_reset
            ;;
        "db-migrate")
            db_migrate
            ;;
        "test")
            run_test
            ;;
        "install-deps")
            install_deps
            ;;
        "build")
            build_project
            ;;
        "help"|"-h"|"--help"|"")
            show_help
            ;;
        *)
            error "未知命令: $command"
            show_help
            exit 1
            ;;
    esac
}

# 执行主函数
main "$@" 