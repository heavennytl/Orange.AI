#!/bin/bash

# Orange.ai 数据库连接信息查看脚本
# =================================

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${CYAN}🗄️  Orange.ai 数据库连接信息${NC}"
echo ""

echo -e "${GREEN}📊 数据库连接参数:${NC}"
echo "  数据库类型: PostgreSQL 13.x"
echo "  主机地址:   127.0.0.1 (localhost)"
echo "  端口:       5432"
echo "  数据库名:   orangeai"
echo "  用户名:     orangeai"
echo "  密码:       orangeai123"
echo ""

echo -e "${GREEN}🔒 SSH隧道信息:${NC}"
echo "  SSH主机:    47.250.188.111"
echo "  SSH端口:    22"
echo "  SSH用户:    root"
echo "  隧道映射:   本地5432 → 远程localhost:5432"
echo ""

echo -e "${YELLOW}🔧 Navicat 连接配置:${NC}"
echo ""
echo "1️⃣  新建连接设置:"
echo "   连接类型: PostgreSQL"
echo "   连接名称: Orange.ai Database"
echo "   主机名:   localhost"
echo "   端口:     5432"
echo "   用户名:   orangeai"
echo "   密码:     orangeai123"
echo "   数据库:   orangeai"
echo ""
echo "2️⃣  SSH隧道设置:"
echo "   ☑️  使用SSH隧道"
echo "   主机:     47.250.188.111"
echo "   端口:     22"
echo "   用户名:   root"
echo "   认证:     密码或SSH密钥"
echo ""

echo -e "${BLUE}💻 命令行连接测试:${NC}"
echo "PGPASSWORD='orangeai123' psql -h localhost -U orangeai -d orangeai"
echo ""

echo -e "${BLUE}🔍 快速数据库状态检查:${NC}"
if systemctl is-active --quiet postgresql; then
    echo -e "  ✅ PostgreSQL服务: ${GREEN}运行中${NC}"
else
    echo -e "  ❌ PostgreSQL服务: ${RED}已停止${NC}"
fi

if netstat -tlnp 2>/dev/null | grep -q ":5432"; then
    echo -e "  ✅ 端口5432: ${GREEN}已监听${NC}"
else
    echo -e "  ❌ 端口5432: ${RED}未监听${NC}"
fi

# 测试数据库连接
if PGPASSWORD='orangeai123' psql -h localhost -U orangeai -d orangeai -c "SELECT 1;" >/dev/null 2>&1; then
    echo -e "  ✅ 数据库连接: ${GREEN}正常${NC}"
else
    echo -e "  ❌ 数据库连接: ${RED}失败${NC}"
fi

echo ""
echo -e "${CYAN}💡 提示:${NC}"
echo "   • 使用SSH隧道可以安全地远程访问数据库"
echo "   • 数据库只监听本地连接，提高安全性"
echo "   • 如需重新配置，请运行: sudo ./scripts/setup_db_access.sh"
echo "" 