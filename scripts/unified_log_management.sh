#!/bin/bash

# Orange.ai 统一日志管理脚本
# 用于统一管理所有日志文件的生成、轮转和清理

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

# 配置变量
LOG_DIR="/var/www/OrangeAI/logs"
PROJECT_DIR="/var/www/OrangeAI"

# 新的统一日志保留策略
declare -A LOG_RETENTION=(
    # 应用日志 - 保留30天
    ["app.log"]="30"
    ["error.log"]="30"
    ["backend.log"]="30"
    ["frontend.log"]="30"
    ["celery.log"]="30"
    
    # 系统日志 - 保留14天
    ["nginx_access.log"]="14"
    ["nginx_error.log"]="14"
    ["ssl_check.log"]="14"
    
    # 监控日志 - 保留7天
    ["monitor.log"]="7"
    ["cron.log"]="7"
    
    # 备份日志 - 保留90天
    ["backup.log"]="90"
)

# 报告文件保留策略
declare -A REPORT_RETENTION=(
    # 监控报告 - 只保留最近3天
    ["monitor_report_"]="3"
    
    # 备份报告 - 保留30天
    ["backup_report_"]="30"
    
    # 性能测试报告 - 保留30天
    ["performance_"]="30"
    
    # 安全检查报告 - 保留30天
    ["security_"]="30"
)

# 清理日志文件
cleanup_log_files() {
    log_info "开始清理日志文件..."
    
    local total_cleaned=0
    
    for log_file in "${!LOG_RETENTION[@]}"; do
        local retention_days=${LOG_RETENTION[$log_file]}
        local pattern="$LOG_DIR/$log_file*"
        
        # 清理主日志文件的旧版本
        local count_before=$(find "$LOG_DIR" -name "$log_file.*" 2>/dev/null | wc -l)
        find "$LOG_DIR" -name "$log_file.*" -mtime +$retention_days -delete 2>/dev/null || true
        local count_after=$(find "$LOG_DIR" -name "$log_file.*" 2>/dev/null | wc -l)
        local cleaned=$((count_before - count_after))
        
        if [ $cleaned -gt 0 ]; then
            log_success "清理 $log_file: 删除 $cleaned 个文件（保留${retention_days}天）"
            total_cleaned=$((total_cleaned + cleaned))
        fi
    done
    
    log_info "日志文件清理完成，共删除 $total_cleaned 个文件"
}

# 清理报告文件
cleanup_report_files() {
    log_info "开始清理报告文件..."
    
    local total_cleaned=0
    
    for report_prefix in "${!REPORT_RETENTION[@]}"; do
        local retention_days=${REPORT_RETENTION[$report_prefix]}
        
        local count_before=$(find "$LOG_DIR" -name "${report_prefix}*.txt" 2>/dev/null | wc -l)
        find "$LOG_DIR" -name "${report_prefix}*.txt" -mtime +$retention_days -delete 2>/dev/null || true
        local count_after=$(find "$LOG_DIR" -name "${report_prefix}*.txt" 2>/dev/null | wc -l)
        local cleaned=$((count_before - count_after))
        
        if [ $cleaned -gt 0 ]; then
            log_success "清理 ${report_prefix}报告: 删除 $cleaned 个文件（保留${retention_days}天）"
            total_cleaned=$((total_cleaned + cleaned))
        fi
    done
    
    log_info "报告文件清理完成，共删除 $total_cleaned 个文件"
}

# 优化监控报告生成频率
optimize_monitor_reports() {
    log_info "优化监控报告生成策略..."
    
    # 修改aliyun_monitor.sh，改为每小时生成一次报告，而不是每5分钟
    if crontab -l | grep -q "aliyun_monitor.sh.*monitor"; then
        # 备份当前crontab
        crontab -l > /tmp/crontab_backup_$(date +%Y%m%d_%H%M%S)
        
        # 修改监控频率：从每5分钟改为每小时
        crontab -l | sed 's|*/5 \* \* \* \* /var/www/OrangeAI/scripts/aliyun_monitor.sh monitor|0 * * * * /var/www/OrangeAI/scripts/aliyun_monitor.sh monitor|g' | crontab -
        
        log_success "已将监控报告生成频率从每5分钟改为每小时"
    fi
}

# 创建日志轮转配置
update_logrotate_config() {
    log_info "更新日志轮转配置..."
    
    cat > /tmp/orangeai_logrotate << 'EOF'
# Orange.ai 统一日志轮转配置
# =============================

# 应用日志 - 保留30天
/var/www/OrangeAI/logs/app.log
/var/www/OrangeAI/logs/error.log
/var/www/OrangeAI/logs/backend.log
/var/www/OrangeAI/logs/frontend.log
/var/www/OrangeAI/logs/celery.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 644 root root
    postrotate
        systemctl reload orangeai-backend || true
        systemctl reload orangeai-celery || true
    endscript
}

# 系统日志 - 保留14天
/var/www/OrangeAI/logs/nginx_*.log
/var/www/OrangeAI/logs/ssl_check.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 644 root root
    postrotate
        systemctl reload nginx || true
    endscript
}

# 监控和定时任务日志 - 保留7天
/var/www/OrangeAI/logs/monitor.log
/var/www/OrangeAI/logs/cron.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 644 root root
}

# 备份日志 - 保留90天
/var/www/OrangeAI/logs/backup.log {
    daily
    rotate 90
    compress
    delaycompress
    missingok
    notifempty
    create 644 root root
}
EOF

    # 安装新的logrotate配置
    cp /tmp/orangeai_logrotate /etc/logrotate.d/orangeai
    chmod 644 /etc/logrotate.d/orangeai
    
    log_success "日志轮转配置已更新"
}

# 显示日志统计信息
show_log_statistics() {
    log_info "当前日志目录统计..."
    
    echo "日志目录: $LOG_DIR"
    echo "总文件数: $(find "$LOG_DIR" -type f | wc -l)"
    echo "目录大小: $(du -sh "$LOG_DIR" | cut -f1)"
    echo
    
    echo "各类文件统计:"
    echo "  - 应用日志(.log): $(find "$LOG_DIR" -name "*.log" | wc -l) 个"
    echo "  - 压缩日志(.gz): $(find "$LOG_DIR" -name "*.gz" | wc -l) 个"
    echo "  - 监控报告: $(find "$LOG_DIR" -name "monitor_report_*.txt" | wc -l) 个"
    echo "  - 备份报告: $(find "$LOG_DIR" -name "backup_report_*.txt" | wc -l) 个"
    echo "  - 性能报告: $(find "$LOG_DIR" -name "performance_*.txt" | wc -l) 个"
    echo "  - 安全报告: $(find "$LOG_DIR" -name "security_*.txt" | wc -l) 个"
    echo
    
    echo "磁盘使用情况:"
    echo "  - 应用日志: $(find "$LOG_DIR" -name "*.log*" -exec du -ch {} + 2>/dev/null | tail -1 | cut -f1)"
    echo "  - 报告文件: $(find "$LOG_DIR" -name "*_report_*.txt" -o -name "*_*.txt" -exec du -ch {} + 2>/dev/null | tail -1 | cut -f1)"
}

# 设置定时清理任务
setup_automated_cleanup() {
    log_info "设置自动化日志清理..."
    
    # 创建统一的日志清理cron任务
    cleanup_cron="0 2 * * * /var/www/OrangeAI/scripts/unified_log_management.sh auto_cleanup >> /var/www/OrangeAI/logs/cleanup.log 2>&1"
    
    # 检查是否已存在
    if ! crontab -l 2>/dev/null | grep -q "unified_log_management.sh"; then
        (crontab -l 2>/dev/null; echo "$cleanup_cron") | crontab -
        log_success "已添加自动化日志清理任务（每天凌晨2点执行）"
    else
        log_info "自动化日志清理任务已存在"
    fi
}

# 主函数
main() {
    case "${1:-help}" in
        "cleanup")
            show_log_statistics
            echo
            cleanup_log_files
            cleanup_report_files
            echo
            show_log_statistics
            ;;
        "optimize")
            optimize_monitor_reports
            update_logrotate_config
            setup_automated_cleanup
            ;;
        "auto_cleanup")
            # 用于cron任务的自动清理
            cleanup_log_files
            cleanup_report_files
            ;;
        "stats")
            show_log_statistics
            ;;
        "full")
            log_info "执行完整的日志管理优化..."
            show_log_statistics
            echo
            cleanup_log_files
            cleanup_report_files
            optimize_monitor_reports
            update_logrotate_config
            setup_automated_cleanup
            echo
            show_log_statistics
            ;;
        "help"|*)
            echo "Orange.ai 统一日志管理脚本"
            echo "用法: $0 {cleanup|optimize|auto_cleanup|stats|full|help}"
            echo ""
            echo "命令说明:"
            echo "  cleanup      - 清理过期日志和报告文件"
            echo "  optimize     - 优化监控策略和配置"
            echo "  auto_cleanup - 自动清理（用于cron任务）"
            echo "  stats        - 显示日志统计信息"
            echo "  full         - 执行完整优化"
            echo "  help         - 显示此帮助信息"
            echo ""
            echo "新的日志保留策略:"
            echo "  - 应用日志: 30天"
            echo "  - 系统日志: 14天"
            echo "  - 监控日志: 7天"
            echo "  - 备份日志: 90天"
            echo "  - 监控报告: 3天"
            echo "  - 其他报告: 30天"
            ;;
    esac
}

# 确保日志目录存在
mkdir -p "$LOG_DIR"

# 执行主函数
main "$@"
