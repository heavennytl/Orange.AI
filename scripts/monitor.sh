#!/bin/bash

# Orange.ai 系统监控脚本
# ========================

PROJECT_DIR="/var/www/OrangeAI"
LOG_DIR="$PROJECT_DIR/logs"
MONITOR_LOG="$LOG_DIR/monitor.log"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$MONITOR_LOG"
}

log_error() {
    echo -e "${RED}$(date '+%Y-%m-%d %H:%M:%S') - ERROR: $1${NC}" | tee -a "$MONITOR_LOG"
}

log_warning() {
    echo -e "${YELLOW}$(date '+%Y-%m-%d %H:%M:%S') - WARNING: $1${NC}" | tee -a "$MONITOR_LOG"
}

log_success() {
    echo -e "${GREEN}$(date '+%Y-%m-%d %H:%M:%S') - SUCCESS: $1${NC}" | tee -a "$MONITOR_LOG"
}

# 检查服务状态
check_service() {
    local service=$1
    if systemctl is-active --quiet "$service"; then
        log_success "服务 $service 运行正常"
        return 0
    else
        log_error "服务 $service 未运行"
        return 1
    fi
}

# 检查端口
check_port() {
    local port=$1
    local service=$2
    if netstat -tuln | grep -q ":$port "; then
        log_success "端口 $port ($service) 正常监听"
        return 0
    else
        log_error "端口 $port ($service) 未监听"
        return 1
    fi
}

# 检查磁盘空间
check_disk_space() {
    local threshold=80
    local usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
    
    if [ "$usage" -gt "$threshold" ]; then
        log_warning "磁盘使用率过高: ${usage}%"
        return 1
    else
        log_success "磁盘使用率正常: ${usage}%"
        return 0
    fi
}

# 检查内存使用
check_memory() {
    local threshold=80
    local usage=$(free | awk 'NR==2{printf "%.0f", $3*100/$2}')
    
    if [ "$usage" -gt "$threshold" ]; then
        log_warning "内存使用率过高: ${usage}%"
        return 1
    else
        log_success "内存使用率正常: ${usage}%"
        return 0
    fi
}

# 检查数据库连接
check_database() {
    if sudo -u postgres psql -d orangeai -c "SELECT 1;" > /dev/null 2>&1; then
        log_success "数据库连接正常"
        return 0
    else
        log_error "数据库连接失败"
        return 1
    fi
}

# 检查Redis连接
check_redis() {
    if redis-cli ping > /dev/null 2>&1; then
        log_success "Redis连接正常"
        return 0
    else
        log_error "Redis连接失败"
        return 1
    fi
}

# 检查API健康状态
check_api_health() {
    local response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/health)
    if [ "$response" = "200" ]; then
        log_success "API健康检查通过"
        return 0
    else
        log_error "API健康检查失败，状态码: $response"
        return 1
    fi
}

# 检查前端服务
check_frontend() {
    local response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000)
    if [ "$response" = "200" ]; then
        log_success "前端服务正常"
        return 0
    else
        log_error "前端服务异常，状态码: $response"
        return 1
    fi
}

# 检查SSL证书有效期
check_ssl_cert() {
    local domain="orangeai.me"
    local cert_file="/etc/letsencrypt/live/$domain/fullchain.pem"
    
    if [ -f "$cert_file" ]; then
        local expiry_date=$(openssl x509 -enddate -noout -in "$cert_file" | cut -d= -f2)
        local expiry_timestamp=$(date -d "$expiry_date" +%s)
        local current_timestamp=$(date +%s)
        local days_left=$(( (expiry_timestamp - current_timestamp) / 86400 ))
        
        if [ "$days_left" -lt 30 ]; then
            log_warning "SSL证书将在 $days_left 天后过期"
            return 1
        else
            log_success "SSL证书有效期正常，还有 $days_left 天"
            return 0
        fi
    else
        log_error "SSL证书文件不存在"
        return 1
    fi
}

# 清理旧日志
cleanup_logs() {
    log "开始清理旧日志文件..."
    
    # 清理超过30天的日志文件
    find "$LOG_DIR" -name "*.log.*" -mtime +30 -delete
    
    # 清理超过7天的备份文件
    find "$PROJECT_DIR" -name "*.backup.*" -mtime +7 -delete
    
    log_success "日志清理完成"
}

# 生成监控报告
generate_report() {
    local report_file="$LOG_DIR/monitor_report_$(date +%Y%m%d_%H%M%S).txt"
    
    echo "Orange.ai 系统监控报告" > "$report_file"
    echo "生成时间: $(date)" >> "$report_file"
    echo "================================" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "系统信息:" >> "$report_file"
    echo "- 系统负载: $(uptime | awk -F'load average:' '{print $2}')" >> "$report_file"
    echo "- 磁盘使用: $(df -h / | awk 'NR==2 {print $5}')" >> "$report_file"
    echo "- 内存使用: $(free -h | awk 'NR==2{printf "%s/%s (%.0f%%)", $3,$2,$3*100/$2}')" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "服务状态:" >> "$report_file"
    systemctl is-active orangeai-backend >> "$report_file" 2>&1
    systemctl is-active orangeai-frontend >> "$report_file" 2>&1
    systemctl is-active nginx >> "$report_file" 2>&1
    systemctl is-active postgresql >> "$report_file" 2>&1
    systemctl is-active redis >> "$report_file" 2>&1
    
    log_success "监控报告已生成: $report_file"
}

# 主监控函数
main_monitor() {
    log "开始系统监控检查..."
    
    local error_count=0
    
    # 检查系统服务
    check_service "orangeai-backend" || ((error_count++))
    check_service "orangeai-frontend" || ((error_count++))
    check_service "nginx" || ((error_count++))
    check_service "postgresql" || ((error_count++))
    check_service "redis" || ((error_count++))
    
    # 检查端口
    check_port "8000" "后端API" || ((error_count++))
    check_port "3000" "前端服务" || ((error_count++))
    check_port "80" "HTTP" || ((error_count++))
    check_port "443" "HTTPS" || ((error_count++))
    
    # 检查系统资源
    check_disk_space || ((error_count++))
    check_memory || ((error_count++))
    
    # 检查数据库和缓存
    check_database || ((error_count++))
    check_redis || ((error_count++))
    
    # 检查应用健康状态
    check_api_health || ((error_count++))
    check_frontend || ((error_count++))
    
    # 检查SSL证书
    check_ssl_cert || ((error_count++))
    
    # 清理日志
    cleanup_logs
    
    # 生成报告
    generate_report
    
    if [ "$error_count" -eq 0 ]; then
        log_success "所有检查项目通过，系统运行正常"
    else
        log_warning "发现 $error_count 个问题，请检查日志"
    fi
    
    log "监控检查完成"
}

# 确保日志目录存在
mkdir -p "$LOG_DIR"

# 根据参数执行不同操作
case "${1:-monitor}" in
    "monitor")
        main_monitor
        ;;
    "report")
        generate_report
        ;;
    "cleanup")
        cleanup_logs
        ;;
    *)
        echo "用法: $0 [monitor|report|cleanup]"
        echo "  monitor  - 执行完整监控检查（默认）"
        echo "  report   - 生成监控报告"
        echo "  cleanup  - 清理旧日志文件"
        exit 1
        ;;
esac
