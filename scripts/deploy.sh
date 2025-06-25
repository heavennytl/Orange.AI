#!/bin/bash

# Orange.ai 一键部署脚本
# =======================

set -e  # 遇到错误立即退出

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${GREEN}INFO${NC}: $1"
}

warn() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${YELLOW}WARN${NC}: $1"
}

error() {
    echo -e "[$(date '+%Y-%m-%d %H:%M:%S')] ${RED}ERROR${NC}: $1"
    exit 1
}

# 配置变量
PROJECT_DIR="/var/www/OrangeAI"
USER="root"
PYTHON_VERSION="3.11"

log "开始Orange.ai部署流程..."

# 检查运行权限
if [ "$EUID" -ne 0 ]; then
    error "请以root权限运行此脚本"
fi

# 1. 系统环境检查和安装
log "1. 检查系统环境..."

# 更新系统包
log "更新系统包..."
apt update && apt upgrade -y

# 安装必要的系统包
log "安装系统依赖..."
apt install -y \
    python${PYTHON_VERSION} \
    python${PYTHON_VERSION}-pip \
    python${PYTHON_VERSION}-venv \
    postgresql-15 \
    postgresql-contrib \
    redis-server \
    nginx \
    curl \
    wget \
    git \
    htop \
    tree \
    unzip \
    ffmpeg \
    supervisor

# 安装Node.js (用于前端)
log "安装Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# 2. 数据库配置
log "2. 配置PostgreSQL数据库..."

# 启动PostgreSQL
systemctl start postgresql
systemctl enable postgresql

# 创建数据库用户和数据库
sudo -u postgres psql -c "CREATE USER orangeai WITH PASSWORD 'orangeai123';" || true
sudo -u postgres psql -c "CREATE DATABASE orangeai OWNER orangeai;" || true
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE orangeai TO orangeai;" || true

log "数据库配置完成"

# 3. Redis配置
log "3. 配置Redis..."
systemctl start redis-server
systemctl enable redis-server
log "Redis配置完成"

# 4. 项目目录设置
log "4. 设置项目目录..."
cd ${PROJECT_DIR}

# 5. 后端环境配置
log "5. 配置后端环境..."
cd ${PROJECT_DIR}/backend

# 创建虚拟环境
log "创建Python虚拟环境..."
python${PYTHON_VERSION} -m venv venv
source venv/bin/activate

# 安装Python依赖
log "安装Python依赖..."
pip install --upgrade pip
pip install -r requirements.txt

# 运行数据库迁移
log "运行数据库迁移..."
export PYTHONPATH="${PROJECT_DIR}/backend:$PYTHONPATH"
alembic upgrade head

log "后端环境配置完成"

# 6. 前端环境配置
log "6. 配置前端环境..."
cd ${PROJECT_DIR}/frontend

# 安装Node.js依赖
log "安装Node.js依赖..."
npm install

# 构建前端
log "构建前端应用..."
npm run build

log "前端环境配置完成"

# 7. Nginx配置
log "7. 配置Nginx..."

# 复制Nginx配置
cp ${PROJECT_DIR}/config/nginx.conf /etc/nginx/sites-available/orangeai
ln -sf /etc/nginx/sites-available/orangeai /etc/nginx/sites-enabled/

# 删除默认配置
rm -f /etc/nginx/sites-enabled/default

# 测试Nginx配置
nginx -t

# 启动Nginx
systemctl restart nginx
systemctl enable nginx

log "Nginx配置完成"

# 8. 创建系统服务
log "8. 创建系统服务..."

# 创建后端服务配置
cat > /etc/systemd/system/orangeai-backend.service << EOF
[Unit]
Description=Orange.ai Backend Service
After=network.target postgresql.service redis.service

[Service]
Type=simple
User=root
WorkingDirectory=${PROJECT_DIR}/backend
Environment=PATH=${PROJECT_DIR}/backend/venv/bin
Environment=PYTHONPATH=${PROJECT_DIR}/backend
EnvironmentFile=${PROJECT_DIR}/.env
ExecStart=${PROJECT_DIR}/backend/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

# 创建前端服务配置
cat > /etc/systemd/system/orangeai-frontend.service << EOF
[Unit]
Description=Orange.ai Frontend Service
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=${PROJECT_DIR}/frontend
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=3
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

# 创建Celery服务配置
cat > /etc/systemd/system/orangeai-celery.service << EOF
[Unit]
Description=Orange.ai Celery Worker Service
After=network.target redis.service

[Service]
Type=simple
User=root
WorkingDirectory=${PROJECT_DIR}/backend
Environment=PATH=${PROJECT_DIR}/backend/venv/bin
Environment=PYTHONPATH=${PROJECT_DIR}/backend
EnvironmentFile=${PROJECT_DIR}/.env
ExecStart=${PROJECT_DIR}/backend/venv/bin/celery -A app.tasks.celery worker --loglevel=info
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

# 重新加载systemd
systemctl daemon-reload

log "系统服务创建完成"

# 9. 设置定时备份
log "9. 设置定时备份..."

# 给备份脚本执行权限
chmod +x ${PROJECT_DIR}/scripts/backup.sh
chmod +x ${PROJECT_DIR}/scripts/restore.sh

# 创建备份目录
mkdir -p /var/backups/orangeai

# 添加定时任务
(crontab -l 2>/dev/null || echo "") | grep -v "${PROJECT_DIR}/scripts/backup.sh" | (cat; echo "0 2 * * * ${PROJECT_DIR}/scripts/backup.sh") | crontab -

log "定时备份设置完成"

# 10. 创建日志目录
log "10. 创建日志目录..."
mkdir -p /var/log/orangeai
chown -R root:root /var/log/orangeai

# 复制日志轮转配置
cp ${PROJECT_DIR}/config/logrotate.conf /etc/logrotate.d/orangeai

# 11. 启动所有服务
log "11. 启动所有服务..."

# 启动服务
systemctl start orangeai-backend
systemctl start orangeai-frontend
systemctl start orangeai-celery

# 设置开机自启
systemctl enable orangeai-backend
systemctl enable orangeai-frontend
systemctl enable orangeai-celery

# 等待服务启动
sleep 10

# 12. 服务状态检查
log "12. 检查服务状态..."

services=("postgresql" "redis-server" "nginx" "orangeai-backend" "orangeai-frontend" "orangeai-celery")

for service in "${services[@]}"; do
    if systemctl is-active --quiet $service; then
        log "✓ $service 运行正常"
    else
        warn "✗ $service 启动失败，请检查日志：journalctl -u $service"
    fi
done

# 13. 健康检查
log "13. 进行健康检查..."

# 检查API健康状态
sleep 5
if curl -f http://localhost:8000/health >/dev/null 2>&1; then
    log "✓ 后端API健康检查通过"
else
    warn "✗ 后端API健康检查失败，请检查服务状态"
fi

# 检查前端访问
if curl -f http://localhost:3000 >/dev/null 2>&1; then
    log "✓ 前端应用健康检查通过"
else
    warn "✗ 前端应用健康检查失败，请检查服务状态"
fi

# 14. 防火墙配置
log "14. 配置防火墙..."
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 22/tcp
ufw --force enable

# 15. 显示部署结果
log "15. 部署完成!"

echo ""
echo "======================================="
echo -e "${GREEN}🎉 Orange.ai 部署成功! 🎉${NC}"
echo "======================================="
echo ""
echo "访问地址:"
echo "  前端: http://47.250.188.111"
echo "  API:  http://47.250.188.111:8000"
echo "  文档: http://47.250.188.111:8000/docs"
echo "  健康: http://47.250.188.111:8000/health"
echo ""
echo "管理命令:"
echo "  查看服务状态: systemctl status orangeai-backend"
echo "  查看日志:     journalctl -u orangeai-backend -f"
echo "  重启服务:     systemctl restart orangeai-backend"
echo "  备份数据:     ${PROJECT_DIR}/scripts/backup.sh"
echo "  恢复数据:     ${PROJECT_DIR}/scripts/restore.sh <backup_file>"
echo ""
echo "下一步:"
echo "  1. 检查 ${PROJECT_DIR}/.env 配置文件"
echo "  2. 配置MiniMax API密钥"
echo "  3. 配置PayPal支付参数"
echo "  4. 配置阿里云OSS存储"
echo "  5. 配置邮件服务"
echo ""
echo "配置示例:"
echo "  SECRET_KEY=\$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
echo "  MINIMAX_API_KEY=your_minimax_api_key"
echo "  PAYPAL_CLIENT_ID=your_paypal_client_id"
echo ""
echo "======================================="

log "部署流程全部完成!" 