#!/bin/bash
# Orange.ai Docker开发助手脚本

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 显示帮助信息
show_help() {
    echo -e "${GREEN}🍊 Orange.ai Docker开发助手${NC}"
    echo ""
    echo "使用方式: $0 [命令]"
    echo ""
    echo "可用命令:"
    echo "  start     - 启动所有服务"
    echo "  stop      - 停止所有服务"
    echo "  restart   - 重启后端服务"
    echo "  logs      - 查看后端日志"
    echo "  shell     - 进入后端容器shell"
    echo "  test      - 运行测试"
    echo "  format    - 格式化代码"
    echo "  install   - 安装新依赖包"
    echo "  migrate   - 运行数据库迁移"
    echo "  status    - 查看服务状态"
    echo "  docs      - 打开API文档"
    echo ""
    echo "示例:"
    echo "  $0 start"
    echo "  $0 shell"
    echo "  $0 install fastapi-mail"
}

# 检查Docker是否运行
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        echo -e "${RED}❌ Docker未运行，请先启动Docker${NC}"
        exit 1
    fi
}

# 启动服务
start_services() {
    echo -e "${BLUE}🚀 启动Orange.ai服务...${NC}"
    docker compose up -d
    echo -e "${GREEN}✅ 服务启动成功！${NC}"
    echo -e "${YELLOW}📊 API文档: http://localhost:8000/docs${NC}"
    echo -e "${YELLOW}🔍 健康检查: http://localhost:8000/health${NC}"
}

# 停止服务
stop_services() {
    echo -e "${BLUE}🛑 停止Orange.ai服务...${NC}"
    docker compose down
    echo -e "${GREEN}✅ 服务已停止${NC}"
}

# 重启后端
restart_backend() {
    echo -e "${BLUE}🔄 重启后端服务...${NC}"
    docker compose restart backend
    echo -e "${GREEN}✅ 后端服务重启成功${NC}"
}

# 查看日志
show_logs() {
    echo -e "${BLUE}📋 后端服务日志:${NC}"
    docker compose logs -f backend
}

# 进入Shell
enter_shell() {
    echo -e "${BLUE}🐚 进入后端容器Shell...${NC}"
    docker compose exec backend bash
}

# 运行测试
run_tests() {
    echo -e "${BLUE}🧪 运行测试...${NC}"
    docker compose exec backend python -m pytest
}

# 格式化代码
format_code() {
    echo -e "${BLUE}🎨 格式化代码...${NC}"
    docker compose exec backend black app/
    docker compose exec backend isort app/
    echo -e "${GREEN}✅ 代码格式化完成${NC}"
}

# 安装依赖
install_package() {
    if [ -z "$2" ]; then
        echo -e "${RED}❌ 请指定要安装的包名${NC}"
        exit 1
    fi
    echo -e "${BLUE}📦 安装依赖: $2${NC}"
    docker compose exec backend pip install "$2"
    docker compose exec backend pip freeze > backend/requirements-frozen.txt
    echo -e "${GREEN}✅ 依赖安装完成${NC}"
}

# 数据库迁移
run_migrate() {
    echo -e "${BLUE}🗄️ 运行数据库迁移...${NC}"
    docker compose exec backend alembic upgrade head
    echo -e "${GREEN}✅ 数据库迁移完成${NC}"
}

# 查看状态
show_status() {
    echo -e "${BLUE}📊 服务状态:${NC}"
    docker compose ps
    echo ""
    echo -e "${BLUE}🔍 健康检查:${NC}"
    curl -s http://localhost:8000/health || echo -e "${RED}❌ 后端服务不可用${NC}"
}

# 打开文档
open_docs() {
    echo -e "${BLUE}📖 打开API文档...${NC}"
    if command -v xdg-open > /dev/null; then
        xdg-open http://localhost:8000/docs
    elif command -v open > /dev/null; then
        open http://localhost:8000/docs
    else
        echo -e "${YELLOW}请在浏览器中打开: http://localhost:8000/docs${NC}"
    fi
}

# 主逻辑
main() {
    check_docker

    case "${1:-help}" in
        "start")
            start_services
            ;;
        "stop")
            stop_services
            ;;
        "restart")
            restart_backend
            ;;
        "logs")
            show_logs
            ;;
        "shell")
            enter_shell
            ;;
        "test")
            run_tests
            ;;
        "format")
            format_code
            ;;
        "install")
            install_package "$@"
            ;;
        "migrate")
            run_migrate
            ;;
        "status")
            show_status
            ;;
        "docs")
            open_docs
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

main "$@" 