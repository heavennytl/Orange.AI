#!/bin/bash

# Orange.ai 数据库恢复脚本
# ==========================

set -e  # 遇到错误立即退出

# 配置变量
BACKUP_DIR="/var/backups/orangeai"
DB_NAME="orangeai"
DB_USER="orangeai"
DB_HOST="localhost"
DB_PORT="5432"

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

# 使用说明
usage() {
    echo "使用方法: $0 <backup_file>"
    echo "示例: $0 orangeai_backup_20231201_120000.sql.gz"
    echo ""
    echo "可用的备份文件:"
    ls -la ${BACKUP_DIR}/orangeai_backup_*.sql.gz 2>/dev/null || echo "未找到备份文件"
    exit 1
}

# 检查参数
if [ $# -eq 0 ]; then
    usage
fi

BACKUP_FILE="$1"
FULL_BACKUP_PATH="${BACKUP_DIR}/${BACKUP_FILE}"

# 检查备份文件是否存在
if [ ! -f "${FULL_BACKUP_PATH}" ]; then
    log "错误: 备份文件不存在: ${FULL_BACKUP_PATH}"
    usage
fi

# 确认恢复操作
echo "========================================="
echo "警告: 此操作将覆盖当前数据库!"
echo "备份文件: ${BACKUP_FILE}"
echo "数据库: ${DB_NAME}"
echo "========================================="
read -p "确认要继续恢复吗? (输入 'YES' 确认): " confirm

if [ "$confirm" != "YES" ]; then
    log "恢复操作已取消"
    exit 0
fi

log "开始数据库恢复..."

# 检查数据库连接
if ! pg_isready -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} >/dev/null 2>&1; then
    log "错误: 无法连接到PostgreSQL服务器"
    exit 1
fi

# 停止应用服务 (避免数据冲突)
log "停止相关服务..."
systemctl stop orangeai-backend || true
systemctl stop orangeai-frontend || true
systemctl stop orangeai-celery || true

# 创建恢复前备份
log "创建恢复前的安全备份..."
SAFETY_BACKUP="orangeai_before_restore_$(date +%Y%m%d_%H%M%S).sql"
pg_dump -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME} \
    --format=custom --file=${BACKUP_DIR}/${SAFETY_BACKUP} || true

# 删除现有数据库 (小心!)
log "删除现有数据库..."
dropdb -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} ${DB_NAME} || true

# 创建新数据库
log "创建新数据库..."
createdb -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} ${DB_NAME}

# 恢复数据
log "正在恢复数据库数据..."
if [[ "${BACKUP_FILE}" == *.gz ]]; then
    # 处理压缩文件
    log "解压并恢复压缩备份文件..."
    gunzip -c ${FULL_BACKUP_PATH} | pg_restore -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME} --verbose
else
    # 处理未压缩文件
    log "恢复备份文件..."
    pg_restore -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME} --verbose ${FULL_BACKUP_PATH}
fi

if [ $? -eq 0 ]; then
    log "数据库恢复成功!"
else
    log "错误: 数据库恢复失败"
    exit 1
fi

# 恢复Redis数据 (如果有备份)
REDIS_BACKUP="${BACKUP_DIR}/redis_backup_$(basename ${BACKUP_FILE} .sql.gz | sed 's/orangeai_backup_//')}.rdb"
if [ -f "${REDIS_BACKUP}" ]; then
    log "恢复Redis数据..."
    systemctl stop redis
    cp ${REDIS_BACKUP} /var/lib/redis/dump.rdb
    chown redis:redis /var/lib/redis/dump.rdb
    systemctl start redis
    log "Redis数据恢复完成"
fi

# 重启应用服务
log "重启应用服务..."
systemctl start orangeai-backend
systemctl start orangeai-frontend  
systemctl start orangeai-celery

# 等待服务启动
sleep 5

# 检查服务状态
log "检查服务状态..."
if systemctl is-active --quiet orangeai-backend; then
    log "✓ 后端服务运行正常"
else
    log "✗ 后端服务异常"
fi

if systemctl is-active --quiet orangeai-frontend; then
    log "✓ 前端服务运行正常"  
else
    log "✗ 前端服务异常"
fi

if systemctl is-active --quiet orangeai-celery; then
    log "✓ Celery服务运行正常"
else
    log "✗ Celery服务异常"
fi

log "======================================="
log "恢复操作完成!"
log "备份文件: ${BACKUP_FILE}"
log "安全备份: ${SAFETY_BACKUP}"
log "=======================================" 