#!/bin/bash

# Orange.ai 服务管理脚本
# 简化版 - 专注核心服务管理功能

# 项目路径
PROJECT_DIR="/var/www/OrangeAI"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

# 服务名称
BACKEND_SERVICE="orangeai-backend"
FRONTEND_SERVICE="orangeai-frontend"
CELERY_SERVICE="orangeai-celery"

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查服务状态
check_service_status() {
    local service_name=$1
    if systemctl is-active --quiet $service_name; then
        echo -e "${GREEN}运行中${NC}"
    else
        echo -e "${RED}已停止${NC}"
    fi
}

# 检查端口占用
check_port() {
    local port=$1
    if netstat -tuln | grep -q ":$port "; then
        echo -e "${GREEN}活跃${NC}"
    else
        echo -e "${RED}未使用${NC}"
    fi
}

# 显示服务状态
status() {
    print_info "=== Orange.ai 服务状态 ==="
    echo
    
    print_info "系统服务状态:"
    echo "PostgreSQL:  $(check_service_status postgresql)"
    echo "Redis:       $(check_service_status redis)"
    echo "Nginx:       $(check_service_status nginx)"
    echo
    
    print_info "应用服务状态:"
    echo "后端API:     $(check_service_status $BACKEND_SERVICE)"
    echo "前端Web:     $(check_service_status $FRONTEND_SERVICE)"
    echo "Celery:      $(check_service_status $CELERY_SERVICE)"
    echo
    
    print_info "端口使用状态:"
    echo "5432 (PostgreSQL): $(check_port 5432)"
    echo "6379 (Redis):      $(check_port 6379)"
    echo "8000 (后端API):    $(check_port 8000)"
    echo "3000 (前端Web):    $(check_port 3000)"
    echo "80   (Nginx):      $(check_port 80)"
    echo
    
    # 简单内存检查
    local available_mem=$(free -m | awk '/^Mem:/{print $7}')
    echo "可用内存: ${available_mem}MB"
    if [ "$available_mem" -lt 1000 ]; then
        print_warning "可用内存不足1GB，建议清理进程"
    fi
}

# 清理端口占用
cleanup_port() {
    local port=$1
    local port_pids=$(netstat -tlnp 2>/dev/null | grep ":$port " | awk '{print $7}' | cut -d'/' -f1 | grep -v -)
    if [ -n "$port_pids" ]; then
        print_info "清理${port}端口占用进程..."
        for pid in $port_pids; do
            if [ -n "$pid" ] && [ "$pid" != "-" ]; then
                kill -TERM $pid 2>/dev/null && print_info "已终止进程 $pid"
            fi
        done
        sleep 1
    fi
}

# 启动前清理（每次启动前自动执行）
pre_start_cleanup() {
    print_info "启动前清理..."
    
    # 清理残留进程
    pkill -f "react-scripts" 2>/dev/null || true
    pkill -f "webpack" 2>/dev/null || true
    pkill -f "node.*frontend" 2>/dev/null || true
    pkill -f "npm.*start" 2>/dev/null || true
    
    # 清理系统缓存（释放内存）
    sync && echo 1 > /proc/sys/vm/drop_caches 2>/dev/null || true
    
    # 等待进程清理完成
    sleep 1
}

# 检查编辑器进程占用内存
check_editor_memory() {
    local editor_mem=$(ps aux | grep -E "(cursor-server|vscode|code)" | grep -v grep | awk '{sum += $6} END {print sum/1024}')
    if [ -n "$editor_mem" ] && [ "$editor_mem" != "" ]; then
        echo "$editor_mem"
    else
        echo "0"
    fi
}

# 智能进程管理 - 暂停编辑器进程
pause_editor_processes() {
    print_info "正在暂停编辑器进程以释放内存..."

    # 记录暂停状态
    echo "$(date): 编辑器进程已暂停用于前端构建" > /tmp/vscode_paused_for_build

    # 暂停VSCode相关进程（使用STOP信号，不杀死进程）
    pkill -STOP -f "vscode-server" 2>/dev/null || true
    pkill -STOP -f "cursor-server" 2>/dev/null || true
    pkill -STOP -f "pylance" 2>/dev/null || true
    pkill -STOP -f "typescript.*tsserver" 2>/dev/null || true

    sleep 3  # 等待进程暂停

    # 清理系统缓存
    print_info "清理系统缓存..."
    sync && echo 3 > /proc/sys/vm/drop_caches 2>/dev/null || true

    local available_mem=$(free -m | awk '/^Mem:/{print $7}')
    print_success "编辑器已暂停，当前可用内存: ${available_mem}MB"
}

# 恢复编辑器进程
resume_editor_processes() {
    if [ -f "/tmp/vscode_paused_for_build" ]; then
        print_info "恢复编辑器进程..."

        # 恢复VSCode相关进程
        pkill -CONT -f "vscode-server" 2>/dev/null || true
        pkill -CONT -f "cursor-server" 2>/dev/null || true
        pkill -CONT -f "pylance" 2>/dev/null || true
        pkill -CONT -f "typescript.*tsserver" 2>/dev/null || true

        rm -f /tmp/vscode_paused_for_build

        print_success "编辑器进程已恢复"
        print_info "💡 如果IDE连接断开，请刷新浏览器重新连接"
    fi
}

# 智能内存管理
smart_memory_management() {
    local available_mem=$(free -m | awk '/^Mem:/{print $7}')
    local min_required_mem=400

    print_info "当前可用内存: ${available_mem}MB"

    if [ "$available_mem" -lt "$min_required_mem" ]; then
        print_warning "内存不足，需要至少${min_required_mem}MB"

        # 检查编辑器内存占用
        local editor_mem=$(check_editor_memory)
        local editor_mem_int=$(echo "$editor_mem" | cut -d'.' -f1)

        if [ "$editor_mem_int" -gt 500 ]; then
            print_info "检测到编辑器进程占用${editor_mem}MB内存"
            print_warning "🤖 将自动暂停编辑器进程进行构建"
            print_info "📝 构建完成后会自动恢复，请稍等..."

            # 暂停编辑器进程
            pause_editor_processes

            return 0
        else
            # 编辑器内存占用不高，尝试其他清理方式
            print_info "自动清理系统缓存以释放内存..."
            sync && echo 3 > /proc/sys/vm/drop_caches 2>/dev/null || true
            sleep 1

            available_mem=$(free -m | awk '/^Mem:/{print $7}')
            if [ "$available_mem" -lt "$min_required_mem" ]; then
                print_info "内存仍然不足，启用低内存构建模式"
                export NODE_OPTIONS="--max-old-space-size=256"
            fi
        fi
    fi

    return 0
}

# 检查内存是否足够（保留原函数以兼容）
check_memory_for_build() {
    return 0  # 现在由smart_memory_management处理
}

# 等待端口绑定
wait_for_port() {
    local port=$1
    local service_name=$2
    local timeout=15
    local count=0
    
    print_info "等待${service_name}端口${port}绑定..."
    while [ $count -lt $timeout ]; do
        if netstat -tuln | grep -q ":$port "; then
            print_success "${service_name}端口${port}已绑定"
            return 0
        fi
        sleep 1
        count=$((count + 1))
        echo -n "."
    done
    echo
    print_warning "${service_name}端口${port}绑定超时"
    return 1
}

# 构建前端
build_frontend() {
    print_info "开始构建前端应用..."
    
    if [ ! -d "$FRONTEND_DIR" ]; then
        print_error "前端目录不存在: $FRONTEND_DIR"
        return 1
    fi
    
    # 智能内存管理
    smart_memory_management
    
    cd "$FRONTEND_DIR" || {
        print_error "无法切换到前端目录"
        return 1
    }

    # 智能构建检查 - 如果构建文件存在且较新，跳过构建
    if [ -d "build" ] && [ -f "build/index.html" ]; then
        local src_newest=$(find src public package.json -type f -newer build/index.html 2>/dev/null | wc -l)
        if [ "$src_newest" -eq 0 ]; then
            print_info "检测到构建文件已是最新，跳过构建"
            local build_size=$(du -sh build/ 2>/dev/null | cut -f1 || "未知")
            print_info "现有构建大小: $build_size"
            return 0
        fi
    fi

    # 清理构建缓存（但保留node_modules缓存）
    print_info "清理构建缓存..."
    rm -rf build/ 2>/dev/null || true
    
    # 检查依赖
    if [ ! -d "node_modules" ]; then
        print_info "安装依赖..."
        if ! npm install; then
            print_error "依赖安装失败"
            return 1
        fi
    fi
    
    # 构建（单次尝试，简化逻辑）
    print_info "正在构建前端应用..."
    export NODE_ENV=production
    export GENERATE_SOURCEMAP=false
    export CI=false  # 避免ESLint警告被当作错误
    export NODE_OPTIONS="--max-old-space-size=512"   # 限制Node.js内存使用
    
    if npm run build; then
        print_success "前端构建完成"

        # 恢复编辑器进程
        resume_editor_processes

        if [ -d "build" ] && [ -f "build/index.html" ]; then
            local build_size=$(du -sh build/ 2>/dev/null | cut -f1 || "未知")
            print_info "构建大小: $build_size"
            return 0
        else
            print_error "构建失败，build目录不存在"
            return 1
        fi
    else
        print_error "前端构建失败"

        # 恢复编辑器进程（如果之前暂停了）
        resume_editor_processes

        return 1
    fi
}

# 启动服务
start_service() {
    local service=$1
    
    # 启动前清理
    pre_start_cleanup
    
    if [ "$service" = "$FRONTEND_SERVICE" ]; then
        cleanup_port 3000
        if ! build_frontend; then
            print_error "前端构建失败，无法启动服务"
            return 1
        fi
        cd "$PROJECT_DIR" || return 1
    elif [ "$service" = "$BACKEND_SERVICE" ]; then
        cleanup_port 8000
    fi
    
    print_info "启动 $service..."
    if systemctl start $service; then
        print_success "$service 启动成功"
        
        if [ "$service" = "$BACKEND_SERVICE" ]; then
            wait_for_port 8000 "后端API"
        elif [ "$service" = "$FRONTEND_SERVICE" ]; then
            wait_for_port 3000 "前端Web"
        fi
    else
        print_error "$service 启动失败"
        return 1
    fi
}

# 停止服务
stop_service() {
    local service=$1
    print_info "停止 $service..."
    if systemctl stop $service; then
        print_success "$service 停止成功"
    else
        print_error "$service 停止失败"
        return 1
    fi
}

# 重启服务
restart_service() {
    local service=$1
    
    # 启动前清理
    pre_start_cleanup
    
    if [ "$service" = "$FRONTEND_SERVICE" ]; then
        systemctl stop $service 2>/dev/null
        cleanup_port 3000
        if ! build_frontend; then
            print_error "前端构建失败，无法重启服务"
            return 1
        fi
        cd "$PROJECT_DIR" || return 1
        
        print_info "启动 $service..."
        if systemctl start $service; then
            print_success "$service 重启成功"
            wait_for_port 3000 "前端Web"
        else
            print_error "$service 重启失败"
            return 1
        fi
    elif [ "$service" = "$BACKEND_SERVICE" ]; then
        systemctl stop $service 2>/dev/null
        cleanup_port 8000
        print_info "启动 $service..."
        if systemctl start $service; then
            print_success "$service 重启成功"
            wait_for_port 8000 "后端API"
        else
            print_error "$service 重启失败"
            return 1
        fi
    else
        print_info "重启 $service..."
        if systemctl restart $service; then
            print_success "$service 重启成功"
        else
            print_error "$service 重启失败"
            return 1
        fi
    fi
}

# 启动所有服务
start_all() {
    print_info "=== 启动所有服务 ==="
    
    # 启动前清理
    pre_start_cleanup
    
    start_service postgresql
    start_service redis
    sleep 2
    start_service $BACKEND_SERVICE
    start_service $CELERY_SERVICE
    start_service $FRONTEND_SERVICE
    start_service nginx
    
    print_success "所有服务启动完成"
    status
}

# 停止所有服务
stop_all() {
    print_info "=== 停止所有服务 ==="
    stop_service nginx
    stop_service $FRONTEND_SERVICE
    stop_service $CELERY_SERVICE
    stop_service $BACKEND_SERVICE
    
    read -p "是否也停止PostgreSQL和Redis？(y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        stop_service redis
        stop_service postgresql
    fi
    
    print_success "服务停止完成"
}

# 重启所有服务
restart_all() {
    print_info "=== 重启所有服务 ==="
    
    # 启动前清理
    pre_start_cleanup
    
    restart_service $BACKEND_SERVICE
    restart_service $CELERY_SERVICE
    restart_service $FRONTEND_SERVICE
    restart_service nginx
    
    print_success "所有服务重启完成"
    status
}

# 清理系统资源
cleanup() {
    print_info "=== 清理系统资源 ==="
    
    # 清理残留进程
    print_info "清理残留进程..."
    pkill -f "react-scripts" 2>/dev/null || true
    pkill -f "webpack" 2>/dev/null || true
    pkill -f "node.*frontend" 2>/dev/null || true
    pkill -f "npm.*start" 2>/dev/null || true
    
    # 清理端口占用
    cleanup_port 8000
    cleanup_port 3000
    cleanup_port 5555
    
    # 清理内存
    print_info "清理系统内存..."
    sync && echo 1 > /proc/sys/vm/drop_caches 2>/dev/null || true
    sync && echo 2 > /proc/sys/vm/drop_caches 2>/dev/null || true
    sync && echo 3 > /proc/sys/vm/drop_caches 2>/dev/null || true
    
    print_success "系统资源清理完成"
    status
}

# 查看日志
logs() {
    local service=$1
    if [ -z "$service" ]; then
        print_info "可用的日志选项: backend, frontend, celery, nginx, all"
        return
    fi
    
    case $service in
        backend) journalctl -u $BACKEND_SERVICE -f ;;
        frontend) journalctl -u $FRONTEND_SERVICE -f ;;
        celery) journalctl -u $CELERY_SERVICE -f ;;
        nginx) tail -f /var/log/nginx/access.log /var/log/nginx/error.log ;;
        all) journalctl -u $BACKEND_SERVICE -u $FRONTEND_SERVICE -u $CELERY_SERVICE -f ;;
        *) print_error "未知的日志选项: $service" ;;
    esac
}

# 健康检查
health() {
    print_info "=== 健康检查 ==="
    
    # 检查后端API
    if curl -s http://localhost:8000/health > /dev/null; then
        print_success "后端API正常"
    else
        print_error "后端API异常"
    fi
    
    # 检查前端Web
    if curl -s http://localhost:3000 > /dev/null; then
        print_success "前端Web正常"
    else
        print_error "前端Web异常"
    fi
    
    # 检查数据库
    if pg_isready -h localhost > /dev/null 2>&1; then
        print_success "数据库连接正常"
    else
        print_error "数据库连接异常"
    fi
    
    # 检查Redis
    if redis-cli ping > /dev/null 2>&1; then
        print_success "Redis连接正常"
    else
        print_error "Redis连接异常"
    fi
}

# 显示帮助信息
show_help() {
    echo "Orange.ai 服务管理脚本 - 简化版"
    echo
    echo "用法: $0 <命令> [选项]"
    echo
    echo "命令:"
    echo "  status              显示所有服务状态"
    echo "  start <service>     启动指定服务"
    echo "  stop <service>      停止指定服务"
    echo "  restart <service>   重启指定服务"
    echo "  start-all           启动所有服务"
    echo "  stop-all            停止所有服务"
    echo "  restart-all         重启所有服务"
    echo "  build               构建前端应用 (智能内存管理)"
    echo "  cleanup             清理系统资源"
    echo "  resume-editor       手动恢复编辑器进程"
    echo "  logs <service>      查看服务日志"
    echo "  health              健康检查"
    echo "  help                显示此帮助信息"
    echo
    echo "服务选项:"
    echo "  backend, frontend, celery, nginx, postgresql, redis"
    echo
    echo "示例:"
    echo "  $0 status           # 查看服务状态"
    echo "  $0 restart-all      # 重启所有服务"
    echo "  $0 build            # 构建前端"
    echo "  $0 cleanup          # 清理资源"
}

# 主程序
main() {
    case $1 in
        status) status ;;
        start)
            case $2 in
                backend) start_service $BACKEND_SERVICE ;;
                frontend) start_service $FRONTEND_SERVICE ;;
                celery) start_service $CELERY_SERVICE ;;
                nginx) start_service nginx ;;
                postgresql) start_service postgresql ;;
                redis) start_service redis ;;
                *) print_error "请指定服务: backend, frontend, celery, nginx, postgresql, redis" ;;
            esac ;;
        stop)
            case $2 in
                backend) stop_service $BACKEND_SERVICE ;;
                frontend) stop_service $FRONTEND_SERVICE ;;
                celery) stop_service $CELERY_SERVICE ;;
                nginx) stop_service nginx ;;
                postgresql) stop_service postgresql ;;
                redis) stop_service redis ;;
                *) print_error "请指定服务: backend, frontend, celery, nginx, postgresql, redis" ;;
            esac ;;
        restart)
            case $2 in
                backend) restart_service $BACKEND_SERVICE ;;
                frontend) restart_service $FRONTEND_SERVICE ;;
                celery) restart_service $CELERY_SERVICE ;;
                nginx) restart_service nginx ;;
                postgresql) restart_service postgresql ;;
                redis) restart_service redis ;;
                *) print_error "请指定服务: backend, frontend, celery, nginx, postgresql, redis" ;;
            esac ;;
        start-all) start_all ;;
        stop-all) stop_all ;;
        restart-all) restart_all ;;
        build) build_frontend ;;
        cleanup) cleanup ;;
        resume-editor) resume_editor_processes ;;
        logs) logs $2 ;;
        health) health ;;
        help|--help|-h) show_help ;;
        *) print_error "未知命令: $1"; echo; show_help; exit 1 ;;
    esac
}

# 检查权限
if [[ $EUID -ne 0 ]]; then
   print_error "此脚本需要root权限运行"
   print_info "请使用: sudo $0 $*"
   exit 1
fi

# 执行主程序
main "$@" 