#!/bin/bash

# Orange.ai 数据库连接配置脚本
# ==============================
# 配置PostgreSQL允许SSH隧道连接，供Navicat等客户端使用

set -e

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

# 配置变量
POSTGRES_CONF="/var/lib/pgsql/data/postgresql.conf"
PG_HBA_CONF="/var/lib/pgsql/data/pg_hba.conf"
DB_NAME="orangeai"
DB_USER="orangeai"
DB_PASSWORD="orangeai123"

log() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${GREEN}INFO${NC}: $1"
}

warn() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${YELLOW}WARN${NC}: $1"
}

error() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${RED}ERROR${NC}: $1"
}

# 检查权限
if [ "$EUID" -ne 0 ]; then
    error "请使用root权限运行此脚本"
    exit 1
fi

log "开始配置PostgreSQL数据库访问..."

# 1. 检查PostgreSQL是否运行
if ! systemctl is-active --quiet postgresql; then
    log "启动PostgreSQL服务..."
    systemctl start postgresql
    systemctl enable postgresql
fi

# 2. 备份原始配置文件
log "备份PostgreSQL配置文件..."
cp "$POSTGRES_CONF" "$POSTGRES_CONF.backup.$(date +%Y%m%d_%H%M%S)"
cp "$PG_HBA_CONF" "$PG_HBA_CONF.backup.$(date +%Y%m%d_%H%M%S)"

# 3. 配置PostgreSQL监听本地连接
log "配置PostgreSQL监听设置..."

# 确保监听本地地址（保持安全，只允许本地连接）
if ! grep -q "^listen_addresses = 'localhost'" "$POSTGRES_CONF"; then
    sed -i "s/#listen_addresses = 'localhost'/listen_addresses = 'localhost'/" "$POSTGRES_CONF"
    log "已配置PostgreSQL监听localhost"
fi

# 确保端口配置
if ! grep -q "^port = 5432" "$POSTGRES_CONF"; then
    sed -i "s/#port = 5432/port = 5432/" "$POSTGRES_CONF"
    log "已配置PostgreSQL端口5432"
fi

# 4. 配置认证方式
log "配置PostgreSQL认证..."

# 添加本地连接认证规则
cat > /tmp/pg_hba_local.conf << EOF
# 本地连接配置（用于SSH隧道）
local   all             all                                     md5
host    all             all             127.0.0.1/32            md5
host    all             all             ::1/128                 md5

# Orange.ai 专用数据库连接
host    $DB_NAME        $DB_USER        127.0.0.1/32            md5
EOF

# 检查是否已经添加了配置
if ! grep -q "Orange.ai 专用数据库连接" "$PG_HBA_CONF"; then
    log "添加Orange.ai数据库连接配置到pg_hba.conf..."
    cat /tmp/pg_hba_local.conf >> "$PG_HBA_CONF"
else
    log "Orange.ai数据库连接配置已存在"
fi

rm -f /tmp/pg_hba_local.conf

# 5. 创建或更新数据库和用户
log "配置数据库和用户..."

# 创建数据库用户（如果不存在）
sudo -u postgres psql -c "
DO \$\$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$DB_USER') THEN
        CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';
        RAISE NOTICE 'User $DB_USER created';
    ELSE
        ALTER USER $DB_USER WITH PASSWORD '$DB_PASSWORD';
        RAISE NOTICE 'User $DB_USER password updated';
    END IF;
END
\$\$;
" 2>/dev/null || warn "用户配置可能已存在"

# 创建数据库（如果不存在）
sudo -u postgres psql -c "
SELECT 'CREATE DATABASE $DB_NAME OWNER $DB_USER'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$DB_NAME')\gexec
" 2>/dev/null || warn "数据库可能已存在"

# 授予权限
sudo -u postgres psql -c "
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;
ALTER USER $DB_USER CREATEDB;
" 2>/dev/null || warn "权限配置可能已存在"

# 6. 重启PostgreSQL服务
log "重启PostgreSQL服务以应用配置..."
systemctl restart postgresql

# 等待服务启动
sleep 3

# 7. 测试数据库连接
log "测试数据库连接..."
if PGPASSWORD="$DB_PASSWORD" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -c "SELECT version();" >/dev/null 2>&1; then
    log "✓ 数据库连接测试成功"
else
    error "✗ 数据库连接测试失败"
fi

# 8. 配置SSH服务（如果需要）
log "检查SSH服务配置..."

# 确保SSH服务运行
if ! systemctl is-active --quiet sshd; then
    log "启动SSH服务..."
    systemctl start sshd
    systemctl enable sshd
fi

# 检查SSH端口
SSH_PORT=$(grep -E "^Port|^#Port" /etc/ssh/sshd_config | head -1 | awk '{print $2}' || echo "22")
if [ -z "$SSH_PORT" ] || [ "$SSH_PORT" = "22" ]; then
    SSH_PORT=22
fi

log "SSH服务运行在端口: $SSH_PORT"

# 9. 显示连接信息
echo ""
echo -e "${CYAN}=== 数据库连接配置完成 ===${NC}"
echo ""
echo -e "${GREEN}数据库连接信息:${NC}"
echo "  数据库类型: PostgreSQL"
echo "  主机地址:   127.0.0.1 (通过SSH隧道)"
echo "  端口:       5432"
echo "  数据库名:   $DB_NAME"
echo "  用户名:     $DB_USER"
echo "  密码:       $DB_PASSWORD"
echo ""
echo -e "${GREEN}SSH隧道信息:${NC}"
echo "  SSH主机:    47.250.188.111"
echo "  SSH端口:    $SSH_PORT"
echo "  SSH用户:    root"
echo "  本地端口:   5432 (映射到远程localhost:5432)"
echo ""
echo -e "${YELLOW}Navicat配置步骤:${NC}"
echo "1. 新建连接 → PostgreSQL"
echo "2. 连接设置："
echo "   - 连接名: Orange.ai Database"
echo "   - 主机: localhost 或 127.0.0.1"
echo "   - 端口: 5432"
echo "   - 数据库: $DB_NAME"
echo "   - 用户名: $DB_USER"
echo "   - 密码: $DB_PASSWORD"
echo ""
echo "3. SSH设置（点击SSH选项卡）："
echo "   - ✓ 使用SSH通道"
echo "   - 主机: 47.250.188.111"
echo "   - 端口: $SSH_PORT"
echo "   - 用户名: root"
echo "   - 认证方法: 密码或密钥"
echo ""
echo "4. 测试连接并保存"
echo ""
echo -e "${GREEN}命令行测试连接:${NC}"
echo "PGPASSWORD='$DB_PASSWORD' psql -h localhost -U $DB_USER -d $DB_NAME"
echo ""

log "数据库访问配置完成！" 