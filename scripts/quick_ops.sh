#!/bin/bash

# Orange.ai 快速操作脚本
# 提供常用的服务管理命令

# 项目路径
PROJECT_DIR="/var/www/OrangeAI"
SERVICE_MANAGER="$PROJECT_DIR/scripts/service_manager.sh"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 显示欢迎信息
show_welcome() {
    clear
    echo -e "${GREEN}"
    echo "  ___                            _    ___ "
    echo " / _ \ _ __ __ _ _ __   __ _  ___  / \  |_ _|"
    echo "| | | | '__/ _\` | '_ \ / _\` |/ _ \/  /   | | "
    echo "| |_| | | | (_| | | | | (_| |  __/\_/\   | | "
    echo " \___/|_|  \__,_|_| |_|\__, |\___\/  /_/ |___|"
    echo "                      |___/                  "
    echo -e "${NC}"
    echo -e "${BLUE}Orange.ai 智能视频生成平台${NC}"
    echo "========================================"
    echo
}

# 主菜单
show_menu() {
    echo "请选择操作："
    echo
    echo -e "${GREEN}服务管理:${NC}"
    echo "  1) 查看服务状态"
    echo "  2) 启动所有服务"
    echo "  3) 停止所有服务"
    echo "  4) 重启所有服务"
    echo
    echo -e "${YELLOW}单个服务:${NC}"
    echo "  5) 启动后端服务"
    echo "  6) 启动前端服务"
    echo "  7) 重启后端服务"
    echo "  8) 重启前端服务"
    echo
    echo -e "${BLUE}开发调试:${NC}"
    echo "  9) 启动开发模式"
    echo " 10) 查看后端日志"
    echo " 11) 查看前端日志"
    echo " 12) 健康检查"
    echo
    echo -e "${RED}系统操作:${NC}"
    echo " 13) 更新代码"
    echo " 14) 重新构建前端"
    echo " 15) 数据库迁移"
    echo
    echo "  0) 退出"
    echo
}

# 更新代码
update_code() {
    print_info "正在更新代码..."
    cd $PROJECT_DIR
    git pull origin main
    print_success "代码更新完成"
}

# 重新构建前端
rebuild_frontend() {
    print_info "正在重新构建前端..."
    cd $PROJECT_DIR/frontend
    npm run build
    print_success "前端构建完成"
    
    print_info "重启前端服务..."
    $SERVICE_MANAGER restart frontend
}

# 数据库迁移
migrate_database() {
    print_info "正在执行数据库迁移..."
    cd $PROJECT_DIR/backend
    source venv/bin/activate
    alembic upgrade head
    print_success "数据库迁移完成"
}

# 处理用户输入
handle_choice() {
    local choice=$1
    
    case $choice in
        1)
            $SERVICE_MANAGER status
            ;;
        2)
            $SERVICE_MANAGER start-all
            ;;
        3)
            $SERVICE_MANAGER stop-all
            ;;
        4)
            $SERVICE_MANAGER restart-all
            ;;
        5)
            $SERVICE_MANAGER start backend
            ;;
        6)
            $SERVICE_MANAGER start frontend
            ;;
        7)
            $SERVICE_MANAGER restart backend
            ;;
        8)
            $SERVICE_MANAGER restart frontend
            ;;
        9)
            $SERVICE_MANAGER dev
            ;;
        10)
            $SERVICE_MANAGER logs backend
            ;;
        11)
            $SERVICE_MANAGER logs frontend
            ;;
        12)
            $SERVICE_MANAGER health
            ;;
        13)
            update_code
            ;;
        14)
            rebuild_frontend
            ;;
        15)
            migrate_database
            ;;
        0)
            print_info "再见！"
            exit 0
            ;;
        *)
            print_error "无效的选择，请重试"
            ;;
    esac
}

# 主程序
main() {
    # 检查是否为root用户
    if [[ $EUID -ne 0 ]]; then
       print_error "此脚本需要root权限运行"
       print_info "请使用: sudo $0"
       exit 1
    fi
    
    while true; do
        show_welcome
        show_menu
        
        read -p "请输入选择 (0-15): " choice
        echo
        
        handle_choice $choice
        
        echo
        read -p "按回车键继续..." -r
    done
}

# 如果直接运行脚本，执行主程序
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi 