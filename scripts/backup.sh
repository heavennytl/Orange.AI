#!/bin/bash

# Orange.ai 数据库备份脚本
# ==========================

set -e  # 遇到错误立即退出

# 配置变量
BACKUP_DIR="/var/backups/orangeai"
DB_NAME="orangeai"
DB_USER="orangeai"
DB_HOST="localhost"
DB_PORT="5432"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="orangeai_backup_${TIMESTAMP}.sql"
RETENTION_DAYS=30

# 创建备份目录
mkdir -p ${BACKUP_DIR}

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a ${BACKUP_DIR}/backup.log
}

log "开始数据库备份..."

# 检查数据库连接
if ! pg_isready -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME} >/dev/null 2>&1; then
    log "错误: 无法连接到数据库"
    exit 1
fi

# 执行备份
log "正在备份数据库 ${DB_NAME}..."
if pg_dump -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME} \
    --verbose --no-password --format=custom \
    --file=${BACKUP_DIR}/${BACKUP_FILE} 2>>${BACKUP_DIR}/backup.log; then
    
    log "数据库备份成功: ${BACKUP_FILE}"
    
    # 压缩备份文件
    gzip ${BACKUP_DIR}/${BACKUP_FILE}
    log "备份文件已压缩: ${BACKUP_FILE}.gz"
    
    # 备份文件信息
    backup_size=$(du -h ${BACKUP_DIR}/${BACKUP_FILE}.gz | cut -f1)
    log "备份文件大小: ${backup_size}"
    
else
    log "错误: 数据库备份失败"
    exit 1
fi

# 清理旧备份文件
log "清理超过 ${RETENTION_DAYS} 天的旧备份文件..."
find ${BACKUP_DIR} -name "orangeai_backup_*.sql.gz" -mtime +${RETENTION_DAYS} -delete
log "旧备份文件清理完成"

# 备份Redis数据 (如果存在)
if systemctl is-active --quiet redis; then
    log "备份Redis数据..."
    redis-cli --rdb ${BACKUP_DIR}/redis_backup_${TIMESTAMP}.rdb
    log "Redis备份完成"
fi

# 备份应用配置文件
log "备份应用配置文件..."
tar -czf ${BACKUP_DIR}/config_backup_${TIMESTAMP}.tar.gz \
    /var/www/OrangeAI/.env \
    /var/www/OrangeAI/config/ \
    /etc/nginx/sites-available/orangeai 2>/dev/null || true

log "配置文件备份完成"

# 备份完成通知
log "======================================="
log "备份任务完成!"
log "数据库备份: ${BACKUP_FILE}.gz"
log "备份位置: ${BACKUP_DIR}"
log "======================================="

# 可选: 发送备份通知邮件 (需要配置邮件服务)
# echo "Orange.ai数据库备份完成 - $(date)" | mail -s "备份成功通知" admin@orange.ai 