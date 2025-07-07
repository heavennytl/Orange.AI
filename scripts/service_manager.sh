#!/bin/bash

# Orange.ai 服务管理脚本
# 用于统一管理前后端服务、Celery、Redis、PostgreSQL、Nginx等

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

# 详细内存分析函数
analyze_memory_usage() {
    print_info "=== 详细内存使用分析 ==="
    
    # 基础内存信息
    local total_mem=$(free -m | awk '/^Mem:/{print $2}')
    local used_mem=$(free -m | awk '/^Mem:/{print $3}')
    local free_mem=$(free -m | awk '/^Mem:/{print $4}')
    local available_mem=$(free -m | awk '/^Mem:/{print $7}')
    local cache_mem=$(free -m | awk '/^Mem:/{print $6}')
    
    echo "总内存: ${total_mem}MB"
    echo "已使用: ${used_mem}MB"
    echo "空闲: ${free_mem}MB"
    echo "可用: ${available_mem}MB"
    echo "缓存: ${cache_mem}MB"
    echo
    
    # 分析主要进程内存使用
    print_info "主要进程内存使用："
    
    # VSCode Remote SSH相关进程
    local vscode_mem=0
    if pgrep -f "cursor-server\|vscode-server\|code-server" >/dev/null; then
        vscode_mem=$(ps aux | grep -E "cursor-server|vscode-server|code-server" | grep -v grep | awk '{sum+=$6} END {printf "%.0f", sum/1024}')
        echo "VSCode Remote Server: ${vscode_mem}MB"
    fi
    
    # TypeScript Language Server
    local ts_mem=0
    if pgrep -f "tsserver" >/dev/null; then
        ts_mem=$(ps aux | grep tsserver | grep -v grep | awk '{sum+=$6} END {printf "%.0f", sum/1024}')
        echo "TypeScript Server: ${ts_mem}MB"
    fi
    
    # Python Language Server
    local py_mem=0
    if pgrep -f "pylsp\|pyright" >/dev/null; then
        py_mem=$(ps aux | grep -E "pylsp|pyright" | grep -v grep | awk '{sum+=$6} END {printf "%.0f", sum/1024}')
        echo "Python Language Server: ${py_mem}MB"
    fi
    
    # Node.js进程
    local node_mem=0
    if pgrep -f "node" >/dev/null; then
        node_mem=$(ps aux | grep node | grep -v grep | awk '{sum+=$6} END {printf "%.0f", sum/1024}')
        echo "Node.js进程: ${node_mem}MB"
    fi
    
    # PostgreSQL
    local pg_mem=0
    if pgrep -f "postgres" >/dev/null; then
        pg_mem=$(ps aux | grep postgres | grep -v grep | awk '{sum+=$6} END {printf "%.0f", sum/1024}')
        echo "PostgreSQL: ${pg_mem}MB"
    fi
    
    # Redis
    local redis_mem=0
    if pgrep -f "redis" >/dev/null; then
        redis_mem=$(ps aux | grep redis | grep -v grep | awk '{sum+=$6} END {printf "%.0f", sum/1024}')
        echo "Redis: ${redis_mem}MB"
    fi
    
    echo
    
    # 计算开发工具总内存使用
    local dev_tools_mem=$((vscode_mem + ts_mem + py_mem))
    local system_services_mem=$((pg_mem + redis_mem))
    local estimated_safe_node_mem=$((available_mem - 200)) # 预留200MB缓冲
    
    print_info "内存使用汇总："
    echo "开发工具总计: ${dev_tools_mem}MB"
    echo "系统服务总计: ${system_services_mem}MB"
    echo "估算可用于Node.js: ${estimated_safe_node_mem}MB"
    echo
    
    # 内存使用建议
    if [ $available_mem -lt 1000 ]; then
        print_warning "可用内存不足1GB，建议优化："
        echo "1. 关闭不必要的VSCode扩展"
        echo "2. 使用轻量级主题"
        echo "3. 减少同时打开的文件数量"
        echo "4. 考虑升级服务器内存"
    elif [ $available_mem -lt 1500 ]; then
        print_warning "可用内存较少，构建可能较慢"
        echo "建议使用低内存模式构建"
    else
        print_success "内存充足，可以正常构建"
    fi
    echo
    
    # 返回推荐的Node.js内存限制
    if [ $estimated_safe_node_mem -gt 1536 ]; then
        echo "1536"
    elif [ $estimated_safe_node_mem -gt 1024 ]; then
        echo "1024" 
    elif [ $estimated_safe_node_mem -gt 768 ]; then
        echo "768"
    else
        echo "512"
    fi
}

# 智能内存配置函数
get_optimal_node_memory() {
    local purpose=$1  # "build" 或 "install"
    
    # 获取推荐内存
    local recommended_mem=$(analyze_memory_usage | tail -n 1)
    
    # 根据用途调整
    case $purpose in
        "build")
            # 构建需要更多内存
            if [ $recommended_mem -ge 1024 ]; then
                echo $recommended_mem
            else
                echo "768"  # 构建最低要求
            fi
            ;;
        "install")
            # 安装相对需要较少内存
            if [ $recommended_mem -gt 1024 ]; then
                echo "1024"
            else
                echo $recommended_mem
            fi
            ;;
        *)
            echo $recommended_mem
            ;;
    esac
}

# 内存优化建议
show_memory_optimization_tips() {
    print_info "=== 内存优化建议 ==="
    echo "在开发环境中优化内存使用（不会断开连接）："
    echo
    echo "1. VSCode 扩展优化："
    echo "   - 禁用不必要的扩展"
    echo "   - 使用轻量级主题"
    echo "   - 关闭预览功能"
    echo
    echo "2. 工作方式优化："
    echo "   - 减少同时打开的文件"
    echo "   - 关闭不用的标签页"
    echo "   - 暂时关闭文件监听"
    echo
    echo "3. 系统级优化："
    echo "   - 清理系统缓存"
    echo "   - 关闭不必要的系统服务"
    echo
    print_warning "注意：我们不会强制停止开发工具，因为那会断开您的连接"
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
}

# 清理3000端口占用
cleanup_3000_port() {
    local port_pids=$(netstat -tlnp 2>/dev/null | grep ":3000 " | awk '{print $7}' | cut -d'/' -f1 | grep -v -)
    if [ -n "$port_pids" ]; then
        print_info "清理3000端口占用进程..."
        for pid in $port_pids; do
            if [ -n "$pid" ] && [ "$pid" != "-" ]; then
                kill -TERM $pid 2>/dev/null && print_info "已终止进程 $pid"
            fi
        done
        sleep 1
    fi
}

# 清理8000端口占用
cleanup_8000_port() {
    local port_pids=$(netstat -tlnp 2>/dev/null | grep ":8000 " | awk '{print $7}' | cut -d'/' -f1 | grep -v -)
    if [ -n "$port_pids" ]; then
        print_info "清理8000端口占用进程..."
        for pid in $port_pids; do
            if [ -n "$pid" ] && [ "$pid" != "-" ]; then
                kill -TERM $pid 2>/dev/null && print_info "已终止进程 $pid"
            fi
        done
        sleep 1
    fi
}

# 等待端口绑定
wait_for_port() {
    local port=$1
    local service_name=$2
    local timeout=10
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
    print_warning "${service_name}端口${port}绑定超时，但服务可能仍在启动中"
    return 1
}

# 构建前端
build_frontend() {
    print_info "开始构建前端应用..."
    
    # 检查前端目录是否存在
    if [ ! -d "$FRONTEND_DIR" ]; then
        print_error "前端目录不存在: $FRONTEND_DIR"
        return 1
    fi
    
    # 检查package.json是否存在
    if [ ! -f "$FRONTEND_DIR/package.json" ]; then
        print_error "package.json不存在: $FRONTEND_DIR/package.json"
        return 1
    fi
    
    # 构建前的系统资源检查和清理
    print_info "进行构建前系统资源检查..."
    
    # 检查可用内存
    local available_mem=$(free -m | awk '/^Mem:/{print $7}')
    if [ "$available_mem" -lt 1500 ]; then
        print_warning "可用内存不足 ${available_mem}MB，建议至少1500MB"
        print_info "尝试清理系统内存..."
        
        # 清理页面缓存
        sync && echo 1 > /proc/sys/vm/drop_caches 2>/dev/null || true
        
        # 等待内存清理完成
        sleep 2
        available_mem=$(free -m | awk '/^Mem:/{print $7}')
        print_info "清理后可用内存: ${available_mem}MB"
    fi
    
    # 清理可能存在的Node.js进程
    print_info "清理残留的Node.js构建进程..."
    pkill -f "react-scripts build" 2>/dev/null || true
    pkill -f "webpack" 2>/dev/null || true
    sleep 1
    
    # 切换到前端目录
    cd "$FRONTEND_DIR" || {
        print_error "无法切换到前端目录: $FRONTEND_DIR"
        return 1
    }
    
    # 清理构建缓存
    print_info "清理构建缓存..."
    rm -rf build/ 2>/dev/null || true
    rm -rf node_modules/.cache/ 2>/dev/null || true
    
    # 检查node_modules是否存在，如果不存在则安装依赖
    if [ ! -d "node_modules" ]; then
        print_info "node_modules不存在，正在安装依赖..."
        
        # 智能设置npm安装内存限制
        local npm_memory=$(get_optimal_node_memory "install")
        print_info "设置npm安装内存限制为: ${npm_memory}MB"
        
        # 使用内存优化的npm安装
        if ! NODE_OPTIONS="--max-old-space-size=${npm_memory}" npm install --no-optional; then
            print_error "依赖安装失败"
            return 1
        fi
        print_success "依赖安装完成"
    fi
    
    # 执行构建（带重试机制）
    local max_attempts=2
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        print_info "正在构建前端应用（尝试 $attempt/$max_attempts，这可能需要几分钟）..."
        
        # 智能设置Node.js内存限制
        local node_memory=$(get_optimal_node_memory "build")
        local available_mem=$(free -m | awk '/^Mem:/{print $7}')
        
        print_info "设置Node.js内存限制为: ${node_memory}MB (可用内存: ${available_mem}MB)"
        
        # 设置构建环境变量和Node.js内存限制
        export NODE_OPTIONS="--max-old-space-size=${node_memory}"
        export GENERATE_SOURCEMAP=false
        export NODE_ENV=production
        export CI=false
        
        # 根据可用内存选择合适的构建模式
        local build_command
        if [ $available_mem -lt 800 ]; then
            build_command="npm run build:micro"
            print_info "使用超低内存构建模式 (200MB限制)"
        elif [ $available_mem -lt 1200 ]; then
            build_command="npm run build:low-mem"
            print_info "使用低内存构建模式 (300MB限制)"
        else
            build_command="npm run build"
            print_info "使用标准构建模式 (400MB限制)"
        fi
        
        # 执行构建命令
        if $build_command; then
            print_success "前端构建完成"
            
            # 检查构建结果
            if [ -d "build" ] && [ -f "build/index.html" ]; then
                local build_time=$(stat -c %y build/index.html 2>/dev/null || date)
                local build_size=$(du -sh build/ 2>/dev/null | cut -f1 || "未知")
                print_info "构建时间: $build_time"
                print_info "构建大小: $build_size"
                
                # 清理构建后的临时文件
                rm -rf node_modules/.cache/ 2>/dev/null || true
                
                return 0
            else
                print_error "构建似乎失败了，build目录或index.html不存在"
                attempt=$((attempt + 1))
            fi
        else
            local exit_code=$?
            print_error "前端构建失败 (退出码: $exit_code)"
            
            if [ $attempt -lt $max_attempts ]; then
                print_info "准备重试构建..."
                
                # 清理内存和缓存
                sync && echo 1 > /proc/sys/vm/drop_caches 2>/dev/null || true
                rm -rf build/ node_modules/.cache/ 2>/dev/null || true
                
                # 等待系统稳定
                sleep 5
                attempt=$((attempt + 1))
            else
                print_error "前端构建失败，已达到最大重试次数"
                return 1
            fi
        fi
    done
    
    return 1
}

# 启动服务
start_service() {
    local service=$1
    
    # 如果是前端服务，先构建并清理3000端口
    if [ "$service" = "$FRONTEND_SERVICE" ]; then
        cleanup_3000_port
        
        # 构建前端
        print_info "前端服务启动前进行构建..."
        if ! build_frontend; then
            print_error "前端构建失败，无法启动服务"
            return 1
        fi
        
        # 返回项目根目录
        cd "$PROJECT_DIR" || {
            print_error "无法返回项目根目录"
            return 1
        }
        
    # 如果是后端服务，先清理8000端口
    elif [ "$service" = "$BACKEND_SERVICE" ]; then
        cleanup_8000_port
    fi
    
    print_info "启动 $service..."
    if systemctl start $service; then
        print_success "$service 启动成功"
        
        # 对需要端口绑定的服务进行启动验证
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
    
    # 如果是前端服务，先停止服务、构建、清理3000端口
    if [ "$service" = "$FRONTEND_SERVICE" ]; then
        print_info "停止前端服务..."
        systemctl stop $service 2>/dev/null
        sleep 1
        cleanup_3000_port
        
        # 构建前端
        print_info "前端服务重启前进行构建..."
        if ! build_frontend; then
            print_error "前端构建失败，无法重启服务"
            return 1
        fi
        
        # 返回项目根目录
        cd "$PROJECT_DIR" || {
            print_error "无法返回项目根目录"
            return 1
        }
        
        print_info "启动 $service..."
        if systemctl start $service; then
            print_success "$service 重启成功"
            wait_for_port 3000 "前端Web"
        else
            print_error "$service 重启失败"
            return 1
        fi
    # 如果是后端服务，先停止服务并清理8000端口
    elif [ "$service" = "$BACKEND_SERVICE" ]; then
        print_info "停止后端服务..."
        systemctl stop $service 2>/dev/null
        sleep 1
        cleanup_8000_port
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
    
    # 启动基础服务
    start_service postgresql
    start_service redis
    
    # 等待基础服务启动
    sleep 2
    
    # 启动应用服务
    start_service $BACKEND_SERVICE
    start_service $CELERY_SERVICE
    start_service $FRONTEND_SERVICE
    start_service nginx
    
    echo
    print_success "所有服务启动完成"
    status
}

# 停止所有服务
stop_all() {
    print_info "=== 停止所有服务 ==="
    
    # 停止应用服务
    stop_service nginx
    stop_service $FRONTEND_SERVICE
    stop_service $CELERY_SERVICE
    stop_service $BACKEND_SERVICE
    
    # 停止基础服务（可选）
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
    
    # 重启应用服务
    restart_service $BACKEND_SERVICE
    restart_service $CELERY_SERVICE
    restart_service $FRONTEND_SERVICE
    restart_service nginx
    
    print_success "所有服务重启完成"
    status
}

# 启动开发模式
start_dev() {
    print_info "=== 启动开发模式 ==="
    
    # 启动基础服务
    start_service postgresql
    start_service redis
    
    print_info "在开发模式下启动后端..."
    cleanup_8000_port
    cd $BACKEND_DIR
    source venv/bin/activate
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
    BACKEND_PID=$!
    
    print_info "在开发模式下启动前端..."
    cleanup_3000_port
    cd $FRONTEND_DIR
    npm start &
    FRONTEND_PID=$!
    
    print_info "在开发模式下启动Celery..."
    cd $BACKEND_DIR
    celery -A app.tasks.video_tasks worker --loglevel=info &
    CELERY_PID=$!
    
    print_success "开发环境启动完成"
    print_info "后端API: http://localhost:8000"
    print_info "前端Web: http://localhost:3000"
    print_info "按 Ctrl+C 停止开发服务器"
    
    # 等待用户中断
    trap "kill $BACKEND_PID $FRONTEND_PID $CELERY_PID 2>/dev/null; exit" INT
    wait
}

# 查看日志
logs() {
    local service=$1
    if [ -z "$service" ]; then
        print_info "可用的日志选项:"
        echo "  backend  - 后端服务日志"
        echo "  frontend - 前端服务日志"
        echo "  celery   - Celery任务日志"
        echo "  nginx    - Nginx日志"
        echo "  all      - 所有服务日志"
        return
    fi
    
    case $service in
        backend)
            journalctl -u $BACKEND_SERVICE -f
            ;;
        frontend)
            journalctl -u $FRONTEND_SERVICE -f
            ;;
        celery)
            journalctl -u $CELERY_SERVICE -f
            ;;
        nginx)
            tail -f /var/log/nginx/access.log /var/log/nginx/error.log
            ;;
        all)
            journalctl -u $BACKEND_SERVICE -u $FRONTEND_SERVICE -u $CELERY_SERVICE -f
            ;;
        *)
            print_error "未知的日志选项: $service"
            ;;
    esac
}

# 健康检查
health_check() {
    print_info "=== 健康检查 ==="
    
    # 检查后端API
    print_info "检查后端API..."
    if curl -s http://localhost:8000/health > /dev/null; then
        print_success "后端API正常"
    else
        print_error "后端API异常"
    fi
    
    # 检查前端Web
    print_info "检查前端Web..."
    if curl -s http://localhost:3000 > /dev/null; then
        print_success "前端Web正常"
    else
        print_error "前端Web异常"
    fi
    
    # 检查数据库连接
    print_info "检查数据库连接..."
    if su - postgres -c "psql -c 'SELECT 1;'" > /dev/null 2>&1; then
        print_success "数据库连接正常"
    else
        print_error "数据库连接异常"
    fi
    
    # 检查Redis连接
    print_info "检查Redis连接..."
    if redis-cli ping > /dev/null 2>&1; then
        print_success "Redis连接正常"
    else
        print_error "Redis连接异常"
    fi
}

# 显示帮助信息
show_help() {
    echo "Orange.ai 服务管理脚本"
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
    echo "  build               构建前端应用"
    echo "  dev                 启动开发模式"
    echo "  logs <service>      查看服务日志"
    echo "  memory              分析内存使用情况和优化建议"
    echo "  health              健康检查"
    echo "  help                显示此帮助信息"
    echo
    echo "服务选项:"
    echo "  backend             后端API服务"
    echo "  frontend            前端Web服务"
    echo "  celery              Celery任务服务"
    echo "  nginx               Nginx服务"
    echo "  postgresql          PostgreSQL数据库"
    echo "  redis               Redis缓存"
    echo
    echo "示例:"
    echo "  $0 status                  # 查看所有服务状态"
    echo "  $0 start backend           # 启动后端服务"
    echo "  $0 restart-all             # 重启所有服务"
    echo "  $0 build                   # 构建前端应用"
    echo "  $0 logs backend            # 查看后端日志"
    echo "  $0 memory                  # 分析内存使用情况"
    echo "  $0 dev                     # 启动开发模式"
}

# 主程序
main() {
    case $1 in
        status)
            status
            ;;
        start)
            if [ -z "$2" ]; then
                print_error "请指定要启动的服务"
                exit 1
            fi
            case $2 in
                backend) start_service $BACKEND_SERVICE ;;
                frontend) start_service $FRONTEND_SERVICE ;;
                celery) start_service $CELERY_SERVICE ;;
                nginx) start_service nginx ;;
                postgresql) start_service postgresql ;;
                redis) start_service redis ;;
                *) print_error "未知服务: $2" ;;
            esac
            ;;
        stop)
            if [ -z "$2" ]; then
                print_error "请指定要停止的服务"
                exit 1
            fi
            case $2 in
                backend) stop_service $BACKEND_SERVICE ;;
                frontend) stop_service $FRONTEND_SERVICE ;;
                celery) stop_service $CELERY_SERVICE ;;
                nginx) stop_service nginx ;;
                postgresql) stop_service postgresql ;;
                redis) stop_service redis ;;
                *) print_error "未知服务: $2" ;;
            esac
            ;;
        restart)
            if [ -z "$2" ]; then
                print_error "请指定要重启的服务"
                exit 1
            fi
            case $2 in
                backend) restart_service $BACKEND_SERVICE ;;
                frontend) restart_service $FRONTEND_SERVICE ;;
                celery) restart_service $CELERY_SERVICE ;;
                nginx) restart_service nginx ;;
                postgresql) restart_service postgresql ;;
                redis) restart_service redis ;;
                *) print_error "未知服务: $2" ;;
            esac
            ;;
        start-all)
            start_all
            ;;
        stop-all)
            stop_all
            ;;
        restart-all)
            restart_all
            ;;
        build)
            build_frontend
            ;;
        dev)
            start_dev
            ;;
        logs)
            logs $2
            ;;
                 memory|mem)
             analyze_memory_usage
             echo
             show_memory_optimization_tips
             ;;
         health)
             health_check
             ;;
         help|--help|-h)
             show_help
             ;;
         *)
            print_error "未知命令: $1"
            echo
            show_help
            exit 1
            ;;
    esac
}

# 检查是否为root用户
if [[ $EUID -ne 0 ]]; then
   print_error "此脚本需要root权限运行"
   print_info "请使用: sudo $0 $*"
   exit 1
fi

# 执行主程序
main "$@" 