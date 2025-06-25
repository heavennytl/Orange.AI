#!/bin/bash

# Orange.ai 快捷操作脚本
# =======================
# 提供常用的快速命令，简化日常操作

# 项目根目录
PROJECT_DIR="/var/www/OrangeAI"
SERVICE_MANAGER="$PROJECT_DIR/scripts/service_manager.sh"

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

# 检查服务管理器是否存在
if [ ! -f "$SERVICE_MANAGER" ]; then
    echo -e "${RED}错误: 服务管理器不存在 $SERVICE_MANAGER${NC}"
    exit 1
fi

echo -e "${CYAN}Orange.ai 快捷操作菜单${NC}"
echo ""
echo "选择操作："
echo ""
echo -e "${YELLOW}基础操作:${NC}"
echo "  1) 启动所有服务"
echo "  2) 停止所有服务" 
echo "  3) 重启所有服务"
echo "  4) 查看服务状态"
echo "  5) 健康检查"
echo ""
echo -e "${YELLOW}单独服务:${NC}"
echo "  6) 重启后端API"
echo "  7) 重启前端Web"
echo "  8) 重启异步任务"
echo "  9) 重启数据库"
echo " 10) 重启Redis"
echo " 11) 重启Nginx"
echo ""
echo -e "${YELLOW}日志监控:${NC}"
echo " 12) 查看后端日志"
echo " 13) 查看前端日志"
echo " 14) 查看异步任务日志"
echo " 15) 实时监控"
echo ""
echo -e "${YELLOW}数据管理:${NC}"
echo " 16) 备份数据"
echo " 17) 恢复数据"
echo ""
echo " 0) 退出"

echo ""
read -p "请输入选项 (0-17): " choice

case $choice in
    1)
        echo -e "${GREEN}启动所有服务...${NC}"
        sudo bash "$SERVICE_MANAGER" start all
        ;;
    2)
        echo -e "${YELLOW}停止所有服务...${NC}"
        sudo bash "$SERVICE_MANAGER" stop all
        ;;
    3)
        echo -e "${YELLOW}重启所有服务...${NC}"
        sudo bash "$SERVICE_MANAGER" restart all
        ;;
    4)
        echo -e "${CYAN}查看服务状态...${NC}"
        bash "$SERVICE_MANAGER" status
        ;;
    5)
        echo -e "${CYAN}进行健康检查...${NC}"
        bash "$SERVICE_MANAGER" health
        ;;
    6)
        echo -e "${GREEN}重启后端API...${NC}"
        sudo bash "$SERVICE_MANAGER" restart backend
        ;;
    7)
        echo -e "${GREEN}重启前端Web...${NC}"
        sudo bash "$SERVICE_MANAGER" restart frontend
        ;;
    8)
        echo -e "${GREEN}重启异步任务...${NC}"
        sudo bash "$SERVICE_MANAGER" restart celery
        ;;
    9)
        echo -e "${GREEN}重启数据库...${NC}"
        sudo bash "$SERVICE_MANAGER" restart db
        ;;
    10)
        echo -e "${GREEN}重启Redis...${NC}"
        sudo bash "$SERVICE_MANAGER" restart redis
        ;;
    11)
        echo -e "${GREEN}重启Nginx...${NC}"
        sudo bash "$SERVICE_MANAGER" restart nginx
        ;;
    12)
        echo -e "${CYAN}查看后端日志...${NC}"
        bash "$SERVICE_MANAGER" logs backend
        ;;
    13)
        echo -e "${CYAN}查看前端日志...${NC}"
        bash "$SERVICE_MANAGER" logs frontend
        ;;
    14)
        echo -e "${CYAN}查看异步任务日志...${NC}"
        bash "$SERVICE_MANAGER" logs celery
        ;;
    15)
        echo -e "${CYAN}启动实时监控...${NC}"
        bash "$SERVICE_MANAGER" monitor
        ;;
    16)
        echo -e "${GREEN}开始数据备份...${NC}"
        sudo bash "$SERVICE_MANAGER" backup
        ;;
    17)
        echo -e "${YELLOW}数据恢复${NC}"
        echo "请输入备份文件路径:"
        read -p "备份文件: " backup_file
        if [ -n "$backup_file" ]; then
            sudo bash "$SERVICE_MANAGER" restore "$backup_file"
        else
            echo -e "${RED}错误: 请提供备份文件路径${NC}"
        fi
        ;;
    0)
        echo -e "${GREEN}退出${NC}"
        exit 0
        ;;
    *)
        echo -e "${RED}无效选项: $choice${NC}"
        exit 1
        ;;
esac 