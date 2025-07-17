#!/bin/bash

# Orange.ai 增强版备份脚本 - 生产环境
# ===================================

set -e  # 遇到错误立即退出

# 配置变量
PROJECT_DIR="/var/www/OrangeAI"
BACKUP_DIR="$PROJECT_DIR/backups"
LOG_DIR="$PROJECT_DIR/logs"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=7

# 数据库配置
DB_NAME="orangeai"
DB_USER="orangeai"
DB_HOST="localhost"
DB_PORT="5432"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 确保目录存在
mkdir -p "$BACKUP_DIR"
mkdir -p "$LOG_DIR"

# 日志函数
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_DIR/backup.log"
}

log_error() {
    echo -e "${RED}$(date '+%Y-%m-%d %H:%M:%S') - ERROR: $1${NC}" | tee -a "$LOG_DIR/backup.log"
}

log_success() {
    echo -e "${GREEN}$(date '+%Y-%m-%d %H:%M:%S') - SUCCESS: $1${NC}" | tee -a "$LOG_DIR/backup.log"
}

log_warning() {
    echo -e "${YELLOW}$(date '+%Y-%m-%d %H:%M:%S') - WARNING: $1${NC}" | tee -a "$LOG_DIR/backup.log"
}

log_info() {
    echo -e "${BLUE}$(date '+%Y-%m-%d %H:%M:%S') - INFO: $1${NC}" | tee -a "$LOG_DIR/backup.log"
}

# 检查磁盘空间
check_disk_space() {
    local required_space_gb=1
    local available_space=$(df "$BACKUP_DIR" | awk 'NR==2 {print $4}')
    local available_space_gb=$((available_space / 1024 / 1024))
    
    if [ "$available_space_gb" -lt "$required_space_gb" ]; then
        log_error "磁盘空间不足，需要至少 ${required_space_gb}GB，当前可用 ${available_space_gb}GB"
        return 1
    fi
    
    log_info "磁盘空间检查通过，可用空间: ${available_space_gb}GB"
    return 0
}

# 检查数据库连接
check_database_connection() {
    if ! pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1; then
        log_error "无法连接到数据库 $DB_NAME"
        return 1
    fi
    
    log_success "数据库连接正常"
    return 0
}

# 备份数据库
backup_database() {
    local backup_file="db_backup_${TIMESTAMP}.sql"
    local backup_path="$BACKUP_DIR/$backup_file"
    
    log_info "开始备份数据库 $DB_NAME..."
    
    if pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
        --verbose --no-password --format=custom \
        --file="$backup_path" 2>>"$LOG_DIR/backup.log"; then
        
        # 压缩备份文件
        gzip "$backup_path"
        local compressed_file="${backup_path}.gz"
        
        # 获取文件大小
        local file_size=$(du -h "$compressed_file" | cut -f1)
        
        log_success "数据库备份完成: $backup_file.gz (大小: $file_size)"
        echo "$compressed_file"
        return 0
    else
        log_error "数据库备份失败"
        return 1
    fi
}

# 备份配置文件
backup_configs() {
    local config_backup="config_backup_${TIMESTAMP}.tar.gz"
    local config_path="$BACKUP_DIR/$config_backup"
    
    log_info "开始备份配置文件..."
    
    tar -czf "$config_path" \
        -C "$PROJECT_DIR" \
        .env \
        config/ \
        scripts/ \
        2>>"$LOG_DIR/backup.log"
    
    if [ $? -eq 0 ]; then
        local file_size=$(du -h "$config_path" | cut -f1)
        log_success "配置文件备份完成: $config_backup (大小: $file_size)"
        echo "$config_path"
        return 0
    else
        log_error "配置文件备份失败"
        return 1
    fi
}

# 备份上传文件
backup_uploads() {
    local uploads_dir="$PROJECT_DIR/uploads"
    
    if [ ! -d "$uploads_dir" ]; then
        log_warning "上传目录不存在，跳过文件备份"
        return 0
    fi
    
    local uploads_backup="uploads_backup_${TIMESTAMP}.tar.gz"
    local uploads_path="$BACKUP_DIR/$uploads_backup"
    
    log_info "开始备份上传文件..."
    
    tar -czf "$uploads_path" \
        -C "$PROJECT_DIR" \
        uploads/ \
        2>>"$LOG_DIR/backup.log"
    
    if [ $? -eq 0 ]; then
        local file_size=$(du -h "$uploads_path" | cut -f1)
        log_success "上传文件备份完成: $uploads_backup (大小: $file_size)"
        echo "$uploads_path"
        return 0
    else
        log_error "上传文件备份失败"
        return 1
    fi
}

# 备份Redis数据
backup_redis() {
    if ! systemctl is-active --quiet redis; then
        log_warning "Redis服务未运行，跳过Redis备份"
        return 0
    fi
    
    local redis_backup="redis_backup_${TIMESTAMP}.rdb"
    local redis_path="$BACKUP_DIR/$redis_backup"
    
    log_info "开始备份Redis数据..."
    
    if redis-cli --rdb "$redis_path" 2>>"$LOG_DIR/backup.log"; then
        # 压缩Redis备份
        gzip "$redis_path"
        local file_size=$(du -h "${redis_path}.gz" | cut -f1)
        log_success "Redis备份完成: $redis_backup.gz (大小: $file_size)"
        echo "${redis_path}.gz"
        return 0
    else
        log_error "Redis备份失败"
        return 1
    fi
}

# 清理旧备份
cleanup_old_backups() {
    log_info "开始清理超过 $RETENTION_DAYS 天的旧备份..."
    
    local deleted_count=0
    
    # 清理数据库备份
    deleted_count=$(find "$BACKUP_DIR" -name "db_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
    if [ "$deleted_count" -gt 0 ]; then
        log_info "删除了 $deleted_count 个旧的数据库备份文件"
    fi
    
    # 清理配置备份
    deleted_count=$(find "$BACKUP_DIR" -name "config_backup_*.tar.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
    if [ "$deleted_count" -gt 0 ]; then
        log_info "删除了 $deleted_count 个旧的配置备份文件"
    fi
    
    # 清理上传文件备份
    deleted_count=$(find "$BACKUP_DIR" -name "uploads_backup_*.tar.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
    if [ "$deleted_count" -gt 0 ]; then
        log_info "删除了 $deleted_count 个旧的上传文件备份"
    fi
    
    # 清理Redis备份
    deleted_count=$(find "$BACKUP_DIR" -name "redis_backup_*.rdb.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
    if [ "$deleted_count" -gt 0 ]; then
        log_info "删除了 $deleted_count 个旧的Redis备份文件"
    fi
    
    log_success "旧备份清理完成"
}

# 生成备份报告
generate_backup_report() {
    local report_file="$LOG_DIR/backup_report_${TIMESTAMP}.txt"
    
    echo "Orange.ai 备份报告" > "$report_file"
    echo "备份时间: $(date)" >> "$report_file"
    echo "================================" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "备份文件列表:" >> "$report_file"
    ls -lh "$BACKUP_DIR"/*"$TIMESTAMP"* >> "$report_file" 2>/dev/null || echo "无备份文件" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "备份目录总大小:" >> "$report_file"
    du -sh "$BACKUP_DIR" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "磁盘使用情况:" >> "$report_file"
    df -h "$BACKUP_DIR" >> "$report_file"
    
    log_success "备份报告已生成: $report_file"
}

# 主备份函数
main_backup() {
    log_info "开始 Orange.ai 系统备份..."
    
    # 检查前置条件
    if ! check_disk_space; then
        exit 1
    fi
    
    if ! check_database_connection; then
        exit 1
    fi
    
    local backup_success=true
    
    # 执行各项备份
    backup_database || backup_success=false
    backup_configs || backup_success=false
    backup_uploads || backup_success=false
    backup_redis || backup_success=false
    
    # 清理旧备份
    cleanup_old_backups
    
    # 生成报告
    generate_backup_report
    
    if [ "$backup_success" = true ]; then
        log_success "所有备份任务完成"
    else
        log_error "部分备份任务失败，请检查日志"
        exit 1
    fi
}

# 根据参数执行不同操作
case "${1:-backup}" in
    "backup")
        main_backup
        ;;
    "database")
        check_database_connection && backup_database
        ;;
    "config")
        backup_configs
        ;;
    "uploads")
        backup_uploads
        ;;
    "redis")
        backup_redis
        ;;
    "cleanup")
        cleanup_old_backups
        ;;
    "report")
        generate_backup_report
        ;;
    *)
        echo "用法: $0 [backup|database|config|uploads|redis|cleanup|report]"
        echo "  backup   - 执行完整备份（默认）"
        echo "  database - 仅备份数据库"
        echo "  config   - 仅备份配置文件"
        echo "  uploads  - 仅备份上传文件"
        echo "  redis    - 仅备份Redis数据"
        echo "  cleanup  - 清理旧备份文件"
        echo "  report   - 生成备份报告"
        exit 1
        ;;
esac
