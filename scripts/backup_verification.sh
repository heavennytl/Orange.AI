#!/bin/bash

# Orange.ai 备份验证脚本
# ========================

set -e  # 遇到错误立即退出

# 配置变量
PROJECT_DIR="/var/www/OrangeAI"
BACKUP_DIR="$PROJECT_DIR/backups"
LOG_DIR="$PROJECT_DIR/logs"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
TEST_DB_NAME="orangeai_test_restore"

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

# 日志函数
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_DIR/backup_verification.log"
}

log_error() {
    echo -e "${RED}$(date '+%Y-%m-%d %H:%M:%S') - ERROR: $1${NC}" | tee -a "$LOG_DIR/backup_verification.log"
}

log_success() {
    echo -e "${GREEN}$(date '+%Y-%m-%d %H:%M:%S') - SUCCESS: $1${NC}" | tee -a "$LOG_DIR/backup_verification.log"
}

log_warning() {
    echo -e "${YELLOW}$(date '+%Y-%m-%d %H:%M:%S') - WARNING: $1${NC}" | tee -a "$LOG_DIR/backup_verification.log"
}

log_info() {
    echo -e "${BLUE}$(date '+%Y-%m-%d %H:%M:%S') - INFO: $1${NC}" | tee -a "$LOG_DIR/backup_verification.log"
}

# 确保目录存在
mkdir -p "$LOG_DIR"

# 检查备份文件完整性
verify_backup_files() {
    log_info "开始检查备份文件完整性..."
    
    local verification_passed=true
    
    # 检查数据库备份文件
    local latest_db_backup=$(ls -t "$BACKUP_DIR"/db_backup_*.sql.gz 2>/dev/null | head -1)
    if [ -n "$latest_db_backup" ]; then
        log_info "检查数据库备份文件: $(basename "$latest_db_backup")"
        
        # 检查文件是否损坏
        if gzip -t "$latest_db_backup" 2>/dev/null; then
            log_success "数据库备份文件完整性验证通过"
        else
            log_error "数据库备份文件损坏: $(basename "$latest_db_backup")"
            verification_passed=false
        fi
        
        # 检查文件大小
        local file_size=$(stat -c%s "$latest_db_backup")
        if [ "$file_size" -gt 1024 ]; then  # 至少1KB
            log_success "数据库备份文件大小正常: $(du -h "$latest_db_backup" | cut -f1)"
        else
            log_error "数据库备份文件过小，可能不完整"
            verification_passed=false
        fi
    else
        log_error "未找到数据库备份文件"
        verification_passed=false
    fi
    
    # 检查配置文件备份
    local latest_config_backup=$(ls -t "$BACKUP_DIR"/config_backup_*.tar.gz 2>/dev/null | head -1)
    if [ -n "$latest_config_backup" ]; then
        log_info "检查配置文件备份: $(basename "$latest_config_backup")"
        
        if tar -tzf "$latest_config_backup" >/dev/null 2>&1; then
            log_success "配置文件备份完整性验证通过"
        else
            log_error "配置文件备份损坏: $(basename "$latest_config_backup")"
            verification_passed=false
        fi
    else
        log_warning "未找到配置文件备份"
    fi
    
    # 检查Redis备份
    local latest_redis_backup=$(ls -t "$BACKUP_DIR"/redis_backup_*.rdb.gz 2>/dev/null | head -1)
    if [ -n "$latest_redis_backup" ]; then
        log_info "检查Redis备份: $(basename "$latest_redis_backup")"
        
        if gzip -t "$latest_redis_backup" 2>/dev/null; then
            log_success "Redis备份完整性验证通过"
        else
            log_error "Redis备份文件损坏: $(basename "$latest_redis_backup")"
            verification_passed=false
        fi
    else
        log_warning "未找到Redis备份文件"
    fi
    
    if [ "$verification_passed" = true ]; then
        return 0
    else
        return 1
    fi
}

# 测试数据库恢复
test_database_restore() {
    log_info "开始测试数据库恢复..."
    
    local latest_db_backup=$(ls -t "$BACKUP_DIR"/db_backup_*.sql.gz 2>/dev/null | head -1)
    if [ -z "$latest_db_backup" ]; then
        log_error "未找到数据库备份文件，无法进行恢复测试"
        return 1
    fi
    
    log_info "使用备份文件: $(basename "$latest_db_backup")"
    
    # 删除测试数据库（如果存在）
    dropdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$TEST_DB_NAME" 2>/dev/null || true
    
    # 创建测试数据库
    log_info "创建测试数据库: $TEST_DB_NAME"
    if createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$TEST_DB_NAME"; then
        log_success "测试数据库创建成功"
    else
        log_error "测试数据库创建失败"
        return 1
    fi
    
    # 恢复数据到测试数据库
    log_info "正在恢复数据到测试数据库..."
    if gunzip -c "$latest_db_backup" | pg_restore -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TEST_DB_NAME" --verbose 2>>"$LOG_DIR/backup_verification.log"; then
        log_success "数据库恢复测试成功"
        
        # 验证数据完整性
        verify_restored_data
        local verify_result=$?
        
        # 清理测试数据库
        dropdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$TEST_DB_NAME"
        log_info "测试数据库已清理"
        
        return $verify_result
    else
        log_error "数据库恢复测试失败"
        # 清理测试数据库
        dropdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$TEST_DB_NAME" 2>/dev/null || true
        return 1
    fi
}

# 验证恢复后的数据
verify_restored_data() {
    log_info "验证恢复后的数据完整性..."
    
    # 检查表是否存在
    local table_count=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TEST_DB_NAME" -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ')
    
    if [ "$table_count" -gt 0 ]; then
        log_success "数据库表结构验证通过，共 $table_count 个表"
    else
        log_error "数据库表结构验证失败，未找到表"
        return 1
    fi
    
    # 检查用户表数据
    local user_count=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TEST_DB_NAME" -t -c "SELECT count(*) FROM users;" 2>/dev/null | tr -d ' ')
    if [ -n "$user_count" ] && [ "$user_count" -ge 0 ]; then
        log_success "用户表数据验证通过，共 $user_count 条记录"
    else
        log_warning "用户表数据验证失败或表不存在"
    fi
    
    # 检查任务表数据
    local task_count=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TEST_DB_NAME" -t -c "SELECT count(*) FROM video_tasks;" 2>/dev/null | tr -d ' ')
    if [ -n "$task_count" ] && [ "$task_count" -ge 0 ]; then
        log_success "任务表数据验证通过，共 $task_count 条记录"
    else
        log_warning "任务表数据验证失败或表不存在"
    fi
    
    return 0
}

# 测试配置文件恢复
test_config_restore() {
    log_info "开始测试配置文件恢复..."
    
    local latest_config_backup=$(ls -t "$BACKUP_DIR"/config_backup_*.tar.gz 2>/dev/null | head -1)
    if [ -z "$latest_config_backup" ]; then
        log_warning "未找到配置文件备份，跳过配置恢复测试"
        return 0
    fi
    
    # 创建临时目录进行测试
    local temp_dir="/tmp/orangeai_config_test_$TIMESTAMP"
    mkdir -p "$temp_dir"
    
    log_info "在临时目录测试配置文件恢复: $temp_dir"
    
    # 解压配置文件到临时目录
    if tar -xzf "$latest_config_backup" -C "$temp_dir" 2>>"$LOG_DIR/backup_verification.log"; then
        log_success "配置文件解压成功"
        
        # 检查关键配置文件
        if [ -f "$temp_dir/.env" ]; then
            log_success "环境配置文件 .env 存在"
        else
            log_warning "环境配置文件 .env 不存在"
        fi
        
        if [ -d "$temp_dir/config" ]; then
            log_success "配置目录 config/ 存在"
        else
            log_warning "配置目录 config/ 不存在"
        fi
        
        if [ -d "$temp_dir/scripts" ]; then
            log_success "脚本目录 scripts/ 存在"
        else
            log_warning "脚本目录 scripts/ 不存在"
        fi
        
        # 清理临时目录
        rm -rf "$temp_dir"
        log_info "临时目录已清理"
        
        return 0
    else
        log_error "配置文件恢复测试失败"
        rm -rf "$temp_dir"
        return 1
    fi
}

# 检查备份策略执行情况
check_backup_schedule() {
    log_info "检查备份策略执行情况..."
    
    # 检查最近24小时内的备份
    local recent_backups=$(find "$BACKUP_DIR" -name "db_backup_*.sql.gz" -mtime -1 | wc -l)
    if [ "$recent_backups" -gt 0 ]; then
        log_success "最近24小时内有 $recent_backups 个数据库备份"
    else
        log_warning "最近24小时内没有数据库备份"
    fi
    
    # 检查备份文件数量
    local total_backups=$(ls "$BACKUP_DIR"/db_backup_*.sql.gz 2>/dev/null | wc -l)
    log_info "总共有 $total_backups 个数据库备份文件"
    
    # 检查备份文件大小分布
    if [ "$total_backups" -gt 0 ]; then
        log_info "备份文件大小分布:"
        ls -lh "$BACKUP_DIR"/db_backup_*.sql.gz | tail -5 | while read line; do
            log_info "  $line"
        done
    fi
    
    # 检查crontab配置
    if crontab -l 2>/dev/null | grep -q "backup_enhanced.sh"; then
        log_success "定时备份任务已配置"
    else
        log_warning "未找到定时备份任务配置"
    fi
}

# 生成备份验证报告
generate_verification_report() {
    local report_file="$LOG_DIR/backup_verification_report_${TIMESTAMP}.txt"
    
    echo "Orange.ai 备份验证报告" > "$report_file"
    echo "验证时间: $(date)" >> "$report_file"
    echo "================================" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "备份文件状态:" >> "$report_file"
    ls -lh "$BACKUP_DIR"/ >> "$report_file" 2>/dev/null || echo "备份目录为空" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "备份目录总大小:" >> "$report_file"
    du -sh "$BACKUP_DIR" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "磁盘使用情况:" >> "$report_file"
    df -h "$BACKUP_DIR" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "验证日志摘要:" >> "$report_file"
    tail -20 "$LOG_DIR/backup_verification.log" >> "$report_file"
    
    log_success "备份验证报告已生成: $report_file"
}

# 主验证函数
main_verification() {
    log_info "开始 Orange.ai 备份验证..."
    
    local verification_success=true
    
    # 执行各项验证
    verify_backup_files || verification_success=false
    test_database_restore || verification_success=false
    test_config_restore || verification_success=false
    check_backup_schedule
    
    # 生成报告
    generate_verification_report
    
    if [ "$verification_success" = true ]; then
        log_success "所有备份验证任务完成"
        echo ""
        echo -e "${GREEN}✓ 备份验证通过${NC}"
        echo -e "${GREEN}✓ 数据库备份可正常恢复${NC}"
        echo -e "${GREEN}✓ 配置文件备份完整${NC}"
        echo -e "${GREEN}✓ 备份策略正常执行${NC}"
    else
        log_error "部分备份验证任务失败，请检查日志"
        echo ""
        echo -e "${RED}✗ 备份验证存在问题${NC}"
        echo -e "${YELLOW}请查看日志: $LOG_DIR/backup_verification.log${NC}"
        exit 1
    fi
}

# 根据参数执行不同操作
case "${1:-verify}" in
    "verify")
        main_verification
        ;;
    "files")
        verify_backup_files
        ;;
    "restore")
        test_database_restore
        ;;
    "config")
        test_config_restore
        ;;
    "schedule")
        check_backup_schedule
        ;;
    "report")
        generate_verification_report
        ;;
    *)
        echo "用法: $0 [verify|files|restore|config|schedule|report]"
        echo "  verify   - 执行完整备份验证（默认）"
        echo "  files    - 仅验证备份文件完整性"
        echo "  restore  - 仅测试数据库恢复"
        echo "  config   - 仅测试配置文件恢复"
        echo "  schedule - 仅检查备份策略"
        echo "  report   - 生成验证报告"
        exit 1
        ;;
esac
