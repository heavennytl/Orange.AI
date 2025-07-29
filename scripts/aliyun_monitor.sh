#!/bin/bash

# Orange.ai 阿里云监控配置脚本
# 用于配置系统监控和健康检查

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查系统资源使用情况
check_system_resources() {
    log_info "检查系统资源使用情况..."
    
    # CPU使用率
    cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}')
    echo "CPU使用率: ${cpu_usage}%"
    
    # 内存使用率
    memory_info=$(free | grep Mem)
    total_mem=$(echo $memory_info | awk '{print $2}')
    used_mem=$(echo $memory_info | awk '{print $3}')
    memory_usage=$(echo "scale=1; $used_mem * 100 / $total_mem" | bc)
    echo "内存使用率: ${memory_usage}%"
    
    # 磁盘使用率
    disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
    echo "磁盘使用率: ${disk_usage}%"
    
    # 网络连接数
    network_connections=$(netstat -an | wc -l)
    echo "网络连接数: ${network_connections}"
    
    # 检查告警阈值
    if (( $(echo "$cpu_usage > 80" | bc -l) )); then
        log_warning "CPU使用率过高: ${cpu_usage}%"
    fi
    
    if (( $(echo "$memory_usage > 85" | bc -l) )); then
        log_warning "内存使用率过高: ${memory_usage}%"
    fi
    
    if [ "$disk_usage" -gt 90 ]; then
        log_warning "磁盘使用率过高: ${disk_usage}%"
    fi
}

# 检查关键服务状态
check_services() {
    log_info "检查关键服务状态..."
    
    services=("nginx" "postgresql" "redis")
    
    for service in "${services[@]}"; do
        if systemctl is-active --quiet "$service"; then
            log_success "服务 $service 运行正常"
        else
            log_error "服务 $service 未运行"
        fi
    done
    
    # 检查Orange.ai应用进程
    if pgrep -f "uvicorn.*main:app" > /dev/null; then
        log_success "Orange.ai后端服务运行正常"
    else
        log_error "Orange.ai后端服务未运行"
    fi
    
    # 检查Celery进程
    if pgrep -f "celery.*worker" > /dev/null; then
        log_success "Celery任务队列运行正常"
    else
        log_warning "Celery任务队列未运行"
    fi
}

# 检查端口监听状态
check_ports() {
    log_info "检查端口监听状态..."
    
    ports=("80:HTTP" "443:HTTPS" "8000:API" "5432:PostgreSQL" "6379:Redis")
    
    for port_info in "${ports[@]}"; do
        port=$(echo $port_info | cut -d':' -f1)
        service=$(echo $port_info | cut -d':' -f2)
        
        if netstat -tuln | grep -q ":$port "; then
            log_success "端口 $port ($service) 正常监听"
        else
            log_warning "端口 $port ($service) 未监听"
        fi
    done
}

# 检查应用健康状态
check_app_health() {
    log_info "检查应用健康状态..."
    
    # 检查健康检查端点
    if curl -s -f http://localhost:8000/health > /dev/null; then
        health_response=$(curl -s http://localhost:8000/health)
        status=$(echo $health_response | jq -r '.status' 2>/dev/null || echo "unknown")
        
        if [ "$status" = "healthy" ]; then
            log_success "应用健康检查通过"
        else
            log_error "应用健康检查失败: $status"
        fi
    else
        log_error "无法访问健康检查端点"
    fi
}

# 检查SSL证书状态
check_ssl_certificate() {
    log_info "检查SSL证书状态..."
    
    domain="orangeai.me"
    cert_file="/etc/letsencrypt/live/$domain/fullchain.pem"
    
    if [ -f "$cert_file" ]; then
        expiry_date=$(openssl x509 -enddate -noout -in "$cert_file" | cut -d= -f2)
        expiry_timestamp=$(date -d "$expiry_date" +%s)
        current_timestamp=$(date +%s)
        days_left=$(( (expiry_timestamp - current_timestamp) / 86400 ))
        
        if [ "$days_left" -lt 30 ]; then
            log_warning "SSL证书将在 $days_left 天后过期"
        else
            log_success "SSL证书有效期正常，还有 $days_left 天"
        fi
    else
        log_error "SSL证书文件不存在"
    fi
}

# 生成监控报告
generate_report() {
    log_info "生成监控报告..."
    
    report_file="/var/www/OrangeAI/logs/monitor_report_$(date +%Y%m%d_%H%M%S).txt"
    
    {
        echo "Orange.ai 系统监控报告"
        echo "生成时间: $(date)"
        echo "=================================="
        echo
        
        echo "系统资源使用情况:"
        check_system_resources 2>&1
        echo
        
        echo "服务状态检查:"
        check_services 2>&1
        echo
        
        echo "端口监听状态:"
        check_ports 2>&1
        echo
        
        echo "应用健康状态:"
        check_app_health 2>&1
        echo
        
        echo "SSL证书状态:"
        check_ssl_certificate 2>&1
        echo
        
    } > "$report_file"
    
    log_success "监控报告已生成: $report_file"
}

# 安装监控依赖
install_dependencies() {
    log_info "安装监控依赖..."
    
    # 检查并安装必要的工具
    tools=("bc" "jq" "curl" "netstat")
    
    for tool in "${tools[@]}"; do
        if ! command -v "$tool" &> /dev/null; then
            log_info "安装 $tool..."
            case "$tool" in
                "bc")
                    if command -v yum &> /dev/null; then
                        yum install -y bc
                    elif command -v apt-get &> /dev/null; then
                        apt-get update && apt-get install -y bc
                    fi
                    ;;
                "jq")
                    if command -v yum &> /dev/null; then
                        yum install -y jq
                    elif command -v apt-get &> /dev/null; then
                        apt-get update && apt-get install -y jq
                    fi
                    ;;
                "curl")
                    if command -v yum &> /dev/null; then
                        yum install -y curl
                    elif command -v apt-get &> /dev/null; then
                        apt-get update && apt-get install -y curl
                    fi
                    ;;
                "netstat")
                    if command -v yum &> /dev/null; then
                        yum install -y net-tools
                    elif command -v apt-get &> /dev/null; then
                        apt-get update && apt-get install -y net-tools
                    fi
                    ;;
            esac
        else
            log_success "$tool 已安装"
        fi
    done
}

# 配置定时监控
setup_cron_monitoring() {
    log_info "配置定时监控..."
    
    # 创建cron任务
    cron_job="*/5 * * * * /var/www/OrangeAI/scripts/aliyun_monitor.sh monitor >> /var/www/OrangeAI/logs/monitor.log 2>&1"
    
    # 检查cron任务是否已存在
    if crontab -l 2>/dev/null | grep -q "aliyun_monitor.sh"; then
        log_info "监控cron任务已存在"
    else
        # 添加cron任务
        (crontab -l 2>/dev/null; echo "$cron_job") | crontab -
        log_success "已添加监控cron任务，每5分钟执行一次"
    fi
}

# 主函数
main() {
    case "${1:-help}" in
        "install")
            log_info "开始安装阿里云监控配置..."
            install_dependencies
            setup_cron_monitoring
            log_success "阿里云监控配置安装完成"
            ;;
        "monitor")
            check_system_resources
            check_services
            check_ports
            check_app_health
            check_ssl_certificate
            ;;
        "report")
            generate_report
            ;;
        "help"|*)
            echo "Orange.ai 阿里云监控脚本"
            echo "用法: $0 {install|monitor|report|help}"
            echo ""
            echo "命令说明:"
            echo "  install  - 安装监控依赖和配置定时任务"
            echo "  monitor  - 执行系统监控检查"
            echo "  report   - 生成详细监控报告"
            echo "  help     - 显示此帮助信息"
            ;;
    esac
}

# 确保日志目录存在
mkdir -p /var/www/OrangeAI/logs

# 执行主函数
main "$@"
