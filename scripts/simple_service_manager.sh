#!/bin/bash

# Orange.ai 简化服务管理脚本
# 原则：简单、清晰、可靠

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 打印函数
print_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 项目路径
PROJECT_DIR="/var/www/OrangeAI"
FRONTEND_DIR="$PROJECT_DIR/frontend"
BACKEND_DIR="$PROJECT_DIR/backend"

# 服务名称
BACKEND_SERVICE="orangeai-backend"
FRONTEND_SERVICE="orangeai-frontend"
CELERY_SERVICE="orangeai-celery"

# 检查VSCode重复实例
check_vscode_instances() {
    local vscode_count=$(ps aux | grep -E "vscode-server.*server-main" | grep -v grep | wc -l)
    if [ $vscode_count -gt 1 ]; then
        print_warning "⚠️  检测到 $vscode_count 个VSCode服务器实例正在运行"
        print_warning "这可能导致内存不足，建议清理旧实例"

        echo "VSCode实例详情:"
        ps aux | grep -E "vscode-server.*server-main" | grep -v grep | while read line; do
            echo "  $line"
        done
        echo

        read -p "是否清理旧的VSCode实例? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            print_info "清理旧的VSCode实例..."
            # 保留最新的实例，清理旧的
            ps aux | grep -E "vscode-server.*server-main" | grep -v grep | sort -k9 | head -n -1 | awk '{print $2}' | xargs -r kill -9
            print_success "旧VSCode实例已清理"
        fi
    fi
}

# 检查内存状态
check_memory_status() {
    local available_mb=$(free -m | awk 'NR==2{printf "%.0f", $7}')
    print_info "当前可用内存: ${available_mb}MB"

    if [ $available_mb -lt 800 ]; then
        print_warning "⚠️  可用内存不足800MB，可能影响构建"
        print_info "占用内存最多的进程:"
        ps aux --sort=-%mem | head -6 | tail -5 | while read line; do
            echo "  $line"
        done
        echo
    fi
}

# 清理所有非IDE进程
cleanup_processes() {
    print_info "清理所有非IDE进程..."

    # 检查VSCode重复实例
    check_vscode_instances

    # 停止所有Orange.ai服务
    systemctl stop $BACKEND_SERVICE 2>/dev/null || true
    systemctl stop $FRONTEND_SERVICE 2>/dev/null || true
    systemctl stop $CELERY_SERVICE 2>/dev/null || true
    
    # 清理残留进程（保留IDE进程）
    pkill -f "uvicorn.*app.main" 2>/dev/null || true
    pkill -f "celery.*worker" 2>/dev/null || true
    pkill -f "react-scripts" 2>/dev/null || true
    pkill -f "webpack" 2>/dev/null || true
    pkill -f "node.*frontend" 2>/dev/null || true
    pkill -f "npm.*start" 2>/dev/null || true
    pkill -f "serve.*build" 2>/dev/null || true
    
    # 清理端口占用
    fuser -k 8000/tcp 2>/dev/null || true
    fuser -k 3000/tcp 2>/dev/null || true
    
    # 清理系统缓存
    sync && echo 3 > /proc/sys/vm/drop_caches 2>/dev/null || true
    
    sleep 2
    print_success "进程清理完成"
}

# 构建前端
build_frontend() {
    print_info "开始构建前端应用..."
    
    if [ ! -d "$FRONTEND_DIR" ]; then
        print_error "前端目录不存在: $FRONTEND_DIR"
        return 1
    fi
    
    cd "$FRONTEND_DIR" || {
        print_error "无法切换到前端目录"
        return 1
    }
    
    # 检查内存状态
    check_memory_status
    
    # 清理构建缓存
    print_info "清理构建缓存..."
    rm -rf build/ 2>/dev/null || true
    
    # 检查依赖
    if [ ! -d "node_modules" ]; then
        print_info "安装依赖..."
        npm install || {
            print_error "依赖安装失败"
            return 1
        }
    fi
    
    # 构建前端
    print_info "正在构建前端应用..."
    export NODE_ENV=production
    export GENERATE_SOURCEMAP=false
    export CI=false
    export NODE_OPTIONS="--max-old-space-size=1024"
    
    if npm run build; then
        if [ -d "build" ] && [ -f "build/index.html" ]; then
            local build_size=$(du -sh build/ 2>/dev/null | cut -f1 || "未知")
            print_success "前端构建完成，大小: $build_size"
            return 0
        else
            print_error "构建失败，build目录不完整"
            return 1
        fi
    else
        print_error "前端构建失败"
        return 1
    fi
}

# 启动后端服务
start_backend() {
    print_info "启动后端服务..."
    
    cd "$PROJECT_DIR" || return 1
    
    if systemctl start $BACKEND_SERVICE; then
        # 等待后端启动
        local count=0
        while [ $count -lt 30 ]; do
            if curl -s http://localhost:8000/ >/dev/null 2>&1; then
                print_success "后端服务启动成功"
                return 0
            fi
            sleep 1
            count=$((count + 1))
            echo -n "."
        done
        print_error "后端服务启动超时"
        return 1
    else
        print_error "后端服务启动失败"
        return 1
    fi
}

# 启动前端服务
start_frontend() {
    print_info "启动前端服务..."
    
    cd "$PROJECT_DIR" || return 1
    
    if systemctl start $FRONTEND_SERVICE; then
        # 等待前端启动
        local count=0
        while [ $count -lt 20 ]; do
            if curl -s http://localhost:3000/ >/dev/null 2>&1; then
                print_success "前端服务启动成功"
                return 0
            fi
            sleep 1
            count=$((count + 1))
            echo -n "."
        done
        print_error "前端服务启动超时"
        return 1
    else
        print_error "前端服务启动失败"
        return 1
    fi
}

# 启动Celery服务
start_celery() {
    print_info "启动Celery服务..."
    
    cd "$PROJECT_DIR" || return 1
    
    if systemctl start $CELERY_SERVICE; then
        sleep 3
        if systemctl is-active $CELERY_SERVICE >/dev/null 2>&1; then
            print_success "Celery服务启动成功"
            return 0
        else
            print_error "Celery服务启动失败"
            return 1
        fi
    else
        print_error "Celery服务启动失败"
        return 1
    fi
}

# 检查服务状态
check_status() {
    print_info "=== Orange.ai 服务状态 ==="
    echo
    
    local backend_status=$(systemctl is-active $BACKEND_SERVICE 2>/dev/null || echo "inactive")
    local frontend_status=$(systemctl is-active $FRONTEND_SERVICE 2>/dev/null || echo "inactive")
    local celery_status=$(systemctl is-active $CELERY_SERVICE 2>/dev/null || echo "inactive")
    
    echo "后端服务:   $backend_status"
    echo "前端服务:   $frontend_status"
    echo "Celery服务: $celery_status"
    echo
    
    # 检查端口
    echo "端口状态:"
    echo "8000 (后端): $(netstat -tuln | grep -q ':8000 ' && echo '活跃' || echo '未使用')"
    echo "3000 (前端): $(netstat -tuln | grep -q ':3000 ' && echo '活跃' || echo '未使用')"
    echo
    
    # 显示内存使用
    echo "内存使用:"
    free -h
}

# 完整重启所有服务
restart_all() {
    print_info "=== 重启所有Orange.ai服务 ==="
    
    # 1. 清理进程
    cleanup_processes
    
    # 2. 构建前端
    if ! build_frontend; then
        print_error "前端构建失败，停止重启流程"
        return 1
    fi
    
    # 3. 启动服务
    start_backend || return 1
    start_celery || return 1
    start_frontend || return 1
    
    print_success "=== 所有服务重启完成 ==="
    check_status
}

# 停止所有服务
stop_all() {
    print_info "停止所有服务..."
    
    systemctl stop $FRONTEND_SERVICE 2>/dev/null || true
    systemctl stop $CELERY_SERVICE 2>/dev/null || true
    systemctl stop $BACKEND_SERVICE 2>/dev/null || true
    
    cleanup_processes
    
    print_success "所有服务已停止"
}

# 显示帮助
show_help() {
    echo "Orange.ai 简化服务管理脚本"
    echo
    echo "用法: $0 <命令>"
    echo
    echo "命令:"
    echo "  status       显示服务状态"
    echo "  restart-all  重启所有服务 (清理+构建+启动)"
    echo "  stop-all     停止所有服务"
    echo "  build        仅构建前端"
    echo "  cleanup      仅清理进程"
    echo "  help         显示帮助信息"
    echo
    echo "示例:"
    echo "  $0 status       # 查看状态"
    echo "  $0 restart-all  # 完整重启"
    echo "  $0 build        # 仅构建前端"
}

# 主程序
main() {
    case "${1:-}" in
        status)
            check_status
            ;;
        restart-all)
            restart_all
            ;;
        stop-all)
            stop_all
            ;;
        build)
            cleanup_processes
            build_frontend
            ;;
        cleanup)
            cleanup_processes
            ;;
        help|--help|-h)
            show_help
            ;;
        "")
            print_error "请指定命令"
            echo
            show_help
            exit 1
            ;;
        *)
            print_error "未知命令: $1"
            echo
            show_help
            exit 1
            ;;
    esac
}

# 检查权限
if [[ $EUID -ne 0 ]]; then
    print_error "此脚本需要root权限运行"
    exit 1
fi

# 执行主程序
main "$@"
