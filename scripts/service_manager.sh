#!/bin/bash

# Orange.ai 服务管理脚本
# ========================
# 用于统一管理项目相关的所有服务

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 项目配置
PROJECT_DIR="/var/www/OrangeAI"
SERVICES=(
    "postgresql"
    "redis-server"
    "nginx"
    "orangeai-backend"
    "orangeai-frontend"
    "orangeai-celery"
)

# 日志函数
log() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${GREEN}INFO${NC}: $1"
}

warn() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${YELLOW}WARN${NC}: $1"
}

error() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${RED}ERROR${NC}: $1"
}

success() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${GREEN}SUCCESS${NC}: $1"
}

# 显示帮助信息
show_help() {
    echo -e "${CYAN}Orange.ai 服务管理工具${NC}"
    echo ""
    echo "用法: $0 [命令] [服务名]"
    echo ""
    echo -e "${YELLOW}命令:${NC}"
    echo "  start     - 启动服务"
    echo "  stop      - 停止服务"
    echo "  restart   - 重启服务"
    echo "  status    - 查看状态"
    echo "  logs      - 查看日志"
    echo "  health    - 健康检查"
    echo "  backup    - 数据备份"
    echo "  restore   - 数据恢复"
    echo "  monitor   - 实时监控"
    echo ""
    echo -e "${YELLOW}服务名:${NC}"
    echo "  all       - 所有服务"
    echo "  backend   - 后端API服务"
    echo "  frontend  - 前端Web服务"
    echo "  celery    - 异步任务服务"
    echo "  db        - PostgreSQL数据库"
    echo "  redis     - Redis缓存"
    echo "  nginx     - Nginx反向代理"
    echo ""
    echo -e "${YELLOW}示例:${NC}"
    echo "  $0 start all          # 启动所有服务"
    echo "  $0 restart backend    # 重启后端服务"
    echo "  $0 status             # 查看所有服务状态"
    echo "  $0 logs backend       # 查看后端日志"
    echo "  $0 health             # 进行健康检查"
    echo ""
}

# 检查权限
check_permission() {
    if [ "$EUID" -ne 0 ]; then
        error "请使用root权限运行此脚本"
        exit 1
    fi
}

# 获取服务的systemd名称
get_service_name() {
    local service=$1
    case $service in
        "backend")
            echo "orangeai-backend"
            ;;
        "frontend")
            echo "orangeai-frontend"
            ;;
        "celery")
            echo "orangeai-celery"
            ;;
        "db")
            echo "postgresql"
            ;;
        "redis")
            echo "redis-server"
            ;;
        "nginx")
            echo "nginx"
            ;;
        *)
            echo $service
            ;;
    esac
}

# 启动服务
start_service() {
    local service=$1
    local systemd_name=$(get_service_name $service)
    
    log "启动服务: $service ($systemd_name)"
    
    if systemctl is-active --quiet $systemd_name; then
        warn "服务 $service 已经在运行"
        return 0
    fi
    
    systemctl start $systemd_name
    
    # 等待服务启动
    sleep 2
    
    if systemctl is-active --quiet $systemd_name; then
        success "服务 $service 启动成功"
    else
        error "服务 $service 启动失败"
        return 1
    fi
}

# 停止服务
stop_service() {
    local service=$1
    local systemd_name=$(get_service_name $service)
    
    log "停止服务: $service ($systemd_name)"
    
    if ! systemctl is-active --quiet $systemd_name; then
        warn "服务 $service 未在运行"
        return 0
    fi
    
    systemctl stop $systemd_name
    
    # 等待服务停止
    sleep 2
    
    if ! systemctl is-active --quiet $systemd_name; then
        success "服务 $service 停止成功"
    else
        error "服务 $service 停止失败"
        return 1
    fi
}

# 重启服务
restart_service() {
    local service=$1
    local systemd_name=$(get_service_name $service)
    
    log "重启服务: $service ($systemd_name)"
    
    systemctl restart $systemd_name
    
    # 等待服务重启
    sleep 3
    
    if systemctl is-active --quiet $systemd_name; then
        success "服务 $service 重启成功"
    else
        error "服务 $service 重启失败"
        return 1
    fi
}

# 查看服务状态
show_status() {
    local service=$1
    
    if [ "$service" = "all" ] || [ -z "$service" ]; then
        echo -e "${CYAN}=== Orange.ai 服务状态总览 ===${NC}"
        echo ""
        
        printf "%-20s %-10s %-15s %s\n" "服务名称" "状态" "启动时间" "描述"
        echo "$(printf '%.60s' '────────────────────────────────────────────────────────────')"
        
        for svc in "${SERVICES[@]}"; do
            local display_name=""
            case $svc in
                "orangeai-backend") display_name="后端API" ;;
                "orangeai-frontend") display_name="前端Web" ;;
                "orangeai-celery") display_name="异步任务" ;;
                "postgresql") display_name="数据库" ;;
                "redis-server") display_name="缓存服务" ;;
                "nginx") display_name="反向代理" ;;
            esac
            
            if systemctl is-active --quiet $svc; then
                local status="${GREEN}运行中${NC}"
                local uptime=$(systemctl show $svc --property=ActiveEnterTimestamp --value | cut -d' ' -f2-3 2>/dev/null || echo "未知")
            else
                local status="${RED}已停止${NC}"
                local uptime="N/A"
            fi
            
            printf "%-20s %-20s %-15s %s\n" "$svc" "$status" "$uptime" "$display_name"
        done
        
    else
        local systemd_name=$(get_service_name $service)
        echo -e "${CYAN}=== $service 服务详细状态 ===${NC}"
        systemctl status $systemd_name --no-pager
    fi
}

# 查看日志
show_logs() {
    local service=$1
    local lines=${2:-50}
    
    if [ -z "$service" ] || [ "$service" = "all" ]; then
        error "请指定要查看日志的服务名"
        return 1
    fi
    
    local systemd_name=$(get_service_name $service)
    
    echo -e "${CYAN}=== $service 最近 $lines 行日志 ===${NC}"
    journalctl -u $systemd_name -n $lines --no-pager
    
    echo ""
    echo -e "${YELLOW}实时日志命令: journalctl -u $systemd_name -f${NC}"
}

# 健康检查
health_check() {
    echo -e "${CYAN}=== Orange.ai 健康检查 ===${NC}"
    echo ""
    
    local all_healthy=true
    
    # 检查系统服务
    log "检查系统服务..."
    for service in "${SERVICES[@]}"; do
        if systemctl is-active --quiet $service; then
            echo -e "  ✓ $service ${GREEN}正常${NC}"
        else
            echo -e "  ✗ $service ${RED}异常${NC}"
            all_healthy=false
        fi
    done
    
    echo ""
    
    # 检查端口连接
    log "检查端口连接..."
    
    # 数据库连接
    if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
        echo -e "  ✓ PostgreSQL (5432) ${GREEN}可连接${NC}"
    else
        echo -e "  ✗ PostgreSQL (5432) ${RED}连接失败${NC}"
        all_healthy=false
    fi
    
    # Redis连接
    if redis-cli ping >/dev/null 2>&1; then
        echo -e "  ✓ Redis (6379) ${GREEN}可连接${NC}"
    else
        echo -e "  ✗ Redis (6379) ${RED}连接失败${NC}"
        all_healthy=false
    fi
    
    # HTTP服务检查
    if curl -f -s http://localhost:8000/health >/dev/null 2>&1; then
        echo -e "  ✓ 后端API (8000) ${GREEN}可访问${NC}"
    else
        echo -e "  ✗ 后端API (8000) ${RED}访问失败${NC}"
        all_healthy=false
    fi
    
    if curl -f -s http://localhost:3000 >/dev/null 2>&1; then
        echo -e "  ✓ 前端Web (3000) ${GREEN}可访问${NC}"
    else
        echo -e "  ✗ 前端Web (3000) ${RED}访问失败${NC}"
        all_healthy=false
    fi
    
    if curl -f -s http://localhost:80 >/dev/null 2>&1; then
        echo -e "  ✓ Nginx (80) ${GREEN}可访问${NC}"
    else
        echo -e "  ✗ Nginx (80) ${RED}访问失败${NC}"
        all_healthy=false
    fi
    
    echo ""
    
    # 检查磁盘空间
    log "检查系统资源..."
    local disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
    if [ $disk_usage -lt 80 ]; then
        echo -e "  ✓ 磁盘空间 (${disk_usage}%) ${GREEN}充足${NC}"
    else
        echo -e "  ⚠ 磁盘空间 (${disk_usage}%) ${YELLOW}紧张${NC}"
    fi
    
    # 检查内存使用
    local mem_usage=$(free | awk 'NR==2{printf "%.0f", $3*100/$2}')
    if [ $mem_usage -lt 80 ]; then
        echo -e "  ✓ 内存使用 (${mem_usage}%) ${GREEN}正常${NC}"
    else
        echo -e "  ⚠ 内存使用 (${mem_usage}%) ${YELLOW}较高${NC}"
    fi
    
    echo ""
    
    if $all_healthy; then
        echo -e "${GREEN}🎉 所有服务运行正常！${NC}"
    else
        echo -e "${RED}⚠️  部分服务存在问题，请检查日志${NC}"
    fi
}

# 实时监控
monitor_services() {
    echo -e "${CYAN}=== Orange.ai 实时监控 (按 Ctrl+C 退出) ===${NC}"
    echo ""
    
    while true; do
        clear
        echo -e "${CYAN}Orange.ai 服务监控 - $(date)${NC}"
        echo ""
        
        # 显示服务状态
        show_status
        
        echo ""
        echo -e "${YELLOW}系统负载:${NC}"
        uptime
        
        echo ""
        echo -e "${YELLOW}内存使用:${NC}"
        free -h
        
        echo ""
        echo -e "${YELLOW}磁盘使用:${NC}"
        df -h / | grep -v Filesystem
        
        echo ""
        echo -e "${YELLOW}网络连接:${NC}"
        ss -tulpn | grep -E ':(80|443|8000|3000|5432|6379)' | head -10
        
        sleep 5
    done
}

# 数据备份
backup_data() {
    log "开始数据备份..."
    if [ -f "$PROJECT_DIR/scripts/backup.sh" ]; then
        bash "$PROJECT_DIR/scripts/backup.sh"
    else
        error "备份脚本不存在: $PROJECT_DIR/scripts/backup.sh"
        return 1
    fi
}

# 数据恢复
restore_data() {
    local backup_file=$1
    
    if [ -z "$backup_file" ]; then
        error "请指定备份文件路径"
        echo "用法: $0 restore <backup_file>"
        return 1
    fi
    
    if [ ! -f "$backup_file" ]; then
        error "备份文件不存在: $backup_file"
        return 1
    fi
    
    log "开始数据恢复..."
    if [ -f "$PROJECT_DIR/scripts/restore.sh" ]; then
        bash "$PROJECT_DIR/scripts/restore.sh" "$backup_file"
    else
        error "恢复脚本不存在: $PROJECT_DIR/scripts/restore.sh"
        return 1
    fi
}

# 处理所有服务的操作
handle_all_services() {
    local action=$1
    local success_count=0
    local total_count=${#SERVICES[@]}
    
    case $action in
        "start")
            log "启动所有服务..."
            # 按依赖顺序启动
            for service in "postgresql" "redis-server" "nginx" "orangeai-backend" "orangeai-celery" "orangeai-frontend"; do
                if start_service $(echo $service | sed 's/orangeai-//'); then
                    ((success_count++))
                fi
                sleep 1
            done
            ;;
        "stop")
            log "停止所有服务..."
            # 反向停止
            for service in "orangeai-frontend" "orangeai-celery" "orangeai-backend" "nginx" "redis-server" "postgresql"; do
                if stop_service $(echo $service | sed 's/orangeai-//'); then
                    ((success_count++))
                fi
                sleep 1
            done
            ;;
        "restart")
            log "重启所有服务..."
            for service in "${SERVICES[@]}"; do
                if restart_service $(echo $service | sed 's/orangeai-//'); then
                    ((success_count++))
                fi
                sleep 1
            done
            ;;
    esac
    
    echo ""
    if [ $success_count -eq $total_count ]; then
        success "所有服务 $action 成功 ($success_count/$total_count)"
    else
        warn "部分服务 $action 失败 ($success_count/$total_count)"
    fi
}

# 主函数
main() {
    local command=$1
    local service=$2
    
    # 检查参数
    if [ -z "$command" ]; then
        show_help
        exit 0
    fi
    
    # 需要root权限的命令
    case $command in
        "start"|"stop"|"restart"|"backup"|"restore")
            check_permission
            ;;
    esac
    
    # 执行命令
    case $command in
        "start")
            if [ "$service" = "all" ] || [ -z "$service" ]; then
                handle_all_services "start"
            else
                start_service $service
            fi
            ;;
        "stop")
            if [ "$service" = "all" ] || [ -z "$service" ]; then
                handle_all_services "stop"
            else
                stop_service $service
            fi
            ;;
        "restart")
            if [ "$service" = "all" ] || [ -z "$service" ]; then
                handle_all_services "restart"
            else
                restart_service $service
            fi
            ;;
        "status")
            show_status $service
            ;;
        "logs")
            show_logs $service $3
            ;;
        "health")
            health_check
            ;;
        "monitor")
            monitor_services
            ;;
        "backup")
            backup_data
            ;;
        "restore")
            restore_data $service
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            error "未知命令: $command"
            echo ""
            show_help
            exit 1
            ;;
    esac
}

# 执行主函数
main "$@" 