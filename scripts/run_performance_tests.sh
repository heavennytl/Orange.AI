#!/bin/bash

# Orange.ai 性能测试执行脚本
# 整合并发测试、数据库优化测试等功能

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查是否在项目根目录
check_project_root() {
    if [[ ! -f "backend/app/main.py" ]]; then
        log_error "请在项目根目录执行此脚本"
        exit 1
    fi
}

# 检查Python环境
check_python_env() {
    log_info "检查Python环境..."
    
    if ! command -v python3 &> /dev/null; then
        log_error "Python3 未安装"
        exit 1
    fi
    
    cd backend
    
    # 检查虚拟环境
    if [[ ! -d "../venv" ]]; then
        log_warning "虚拟环境不存在，创建中..."
        cd ..
        python3 -m venv venv
        source venv/bin/activate
        cd backend
        pip install -r requirements.txt
    else
        source ../venv/bin/activate
    fi
    
    # 检查必要的依赖
    python -c "import aiohttp, pytest, asyncio" 2>/dev/null || {
        log_warning "安装缺失的依赖..."
        pip install aiohttp pytest asyncio psycopg2-binary redis sqlalchemy
    }
    
    log_success "Python环境检查完成"
}

# 检查服务状态
check_services() {
    log_info "检查服务状态..."
    
    # 检查后端API
    if curl -s http://localhost:8000/health > /dev/null 2>&1; then
        log_success "后端API服务正常"
    else
        log_warning "后端API服务不可用，某些测试可能失败"
    fi
    
    # 检查Redis
    if redis-cli ping > /dev/null 2>&1; then
        log_success "Redis服务正常"
    else
        log_warning "Redis服务不可用，缓存测试将跳过"
    fi
    
    # 检查PostgreSQL
    if pg_isready -h localhost > /dev/null 2>&1; then
        log_success "PostgreSQL服务正常"
    else
        log_warning "PostgreSQL服务不可用，数据库测试将跳过"
    fi
}

# 清理之前的测试报告
cleanup_old_reports() {
    log_info "清理旧的测试报告..."
    
    # 清理根目录和backend目录的报告文件
    find . -name "*_test_report_*.md" -delete 2>/dev/null || true
    find . -name "*_test_results_*.json" -delete 2>/dev/null || true
    find . -name "load_test.log" -delete 2>/dev/null || true
    
    log_success "旧报告清理完成"
}

# 运行并发负载测试
run_load_tests() {
    log_info "开始运行并发负载测试..."
    
    cd backend/tests/performance
    
    # 设置测试环境变量
    export TEST_USER_EMAIL="test@example.com"
    export TEST_USER_PASSWORD="testpassword"
    export PYTHONPATH="../../..:$PYTHONPATH"
    
    # 运行负载测试脚本
    if python test_load_performance.py; then
        log_success "并发负载测试完成"
        
        # 移动报告到项目根目录
        mv *_test_report_*.md ../../../ 2>/dev/null || true
        mv *_test_results_*.json ../../../ 2>/dev/null || true
        mv load_test.log ../../../ 2>/dev/null || true
        
    else
        log_error "并发负载测试失败"
        return 1
    fi
    
    cd ../../..
}

# 运行数据库优化测试
run_database_tests() {
    log_info "开始运行数据库优化测试..."
    
    cd backend/tests/performance
    
    # 设置数据库环境变量
    export DATABASE_URL="${DATABASE_URL:-postgresql://orangeai:orangeai123@localhost:5432/orangeai}"
    export REDIS_HOST="${REDIS_HOST:-localhost}"
    export REDIS_PORT="${REDIS_PORT:-6379}"
    export REDIS_DB="${REDIS_DB:-0}"
    export PYTHONPATH="../../..:$PYTHONPATH"
    
    # 运行数据库测试脚本
    if python test_database_optimization.py; then
        log_success "数据库优化测试完成"
        
        # 移动报告到项目根目录
        mv *_optimization_report_*.md ../../../ 2>/dev/null || true
        mv *_optimization_results_*.json ../../../ 2>/dev/null || true
        
    else
        log_error "数据库优化测试失败"
        return 1
    fi
    
    cd ../../..
}

# 运行pytest性能测试套件
run_pytest_tests() {
    log_info "开始运行pytest性能测试套件..."
    
    cd backend
    
    # 运行标记为performance的测试
    if python -m pytest -v -m performance tests/performance/ --tb=short; then
        log_success "pytest性能测试套件完成"
    else
        log_warning "部分pytest测试失败，请查看详细日志"
    fi
    
    cd ..
}

# 生成汇总报告
generate_summary() {
    log_info "生成测试汇总报告..."
    
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    SUMMARY_FILE="performance_test_summary_${TIMESTAMP}.md"
    
    cat > "$SUMMARY_FILE" << EOF
# Orange.ai 性能测试汇总报告

## 测试时间
$(date '+%Y-%m-%d %H:%M:%S')

## 测试环境
- 服务器: $(hostname)
- Python版本: $(python3 --version)
- 系统信息: $(uname -a)

## 测试执行情况

### ✅ 已完成的测试
EOF

    # 检查各种报告文件是否存在
    if ls concurrent_test_report_*.md 1> /dev/null 2>&1; then
        echo "- [x] 并发负载测试" >> "$SUMMARY_FILE"
        echo "  - 报告文件: $(ls concurrent_test_report_*.md | tail -1)" >> "$SUMMARY_FILE"
    else
        echo "- [ ] 并发负载测试 (未完成)" >> "$SUMMARY_FILE"
    fi
    
    if ls sustained_test_report_*.md 1> /dev/null 2>&1; then
        echo "- [x] 持续负载测试" >> "$SUMMARY_FILE"
        echo "  - 报告文件: $(ls sustained_test_report_*.md | tail -1)" >> "$SUMMARY_FILE"
    else
        echo "- [ ] 持续负载测试 (未完成)" >> "$SUMMARY_FILE"
    fi
    
    if ls database_optimization_report_*.md 1> /dev/null 2>&1; then
        echo "- [x] 数据库优化测试" >> "$SUMMARY_FILE"
        echo "  - 报告文件: $(ls database_optimization_report_*.md | tail -1)" >> "$SUMMARY_FILE"
    else
        echo "- [ ] 数据库优化测试 (未完成)" >> "$SUMMARY_FILE"
    fi

    cat >> "$SUMMARY_FILE" << EOF

## 📊 快速指标概览
EOF

    # 尝试从JSON结果文件中提取关键指标
    if ls performance_test_results_*.json 1> /dev/null 2>&1; then
        LATEST_JSON=$(ls performance_test_results_*.json | tail -1)
        if command -v jq &> /dev/null; then
            echo "" >> "$SUMMARY_FILE"
            echo "### 并发测试关键指标" >> "$SUMMARY_FILE"
            jq -r '.concurrent_test.results | "- 成功率: \(.success_rate)%\n- 总任务数: \(.total_tasks)\n- 成功任务: \(.successful_tasks)"' "$LATEST_JSON" >> "$SUMMARY_FILE" 2>/dev/null || true
            echo "" >> "$SUMMARY_FILE"
            echo "### 性能指标" >> "$SUMMARY_FILE"
            jq -r '.concurrent_test.performance | "- 平均响应时间: \(.avg_response_time)s\n- 任务处理能力: \(.tasks_per_second) tasks/s"' "$LATEST_JSON" >> "$SUMMARY_FILE" 2>/dev/null || true
        fi
    fi

    cat >> "$SUMMARY_FILE" << EOF

## 🔍 问题和建议

### 需要关注的指标
- 如果平均响应时间 > 5秒，建议检查网络和服务器性能
- 如果成功率 < 80%，建议检查服务配置和依赖
- 如果数据库查询时间 > 2秒，建议优化索引

### 优化建议
- 定期运行性能测试监控系统状态
- 根据报告中的建议优化数据库索引
- 配置适当的缓存策略提高响应速度
- 监控系统资源使用情况

## 📁 报告文件清单
EOF

    # 列出所有生成的报告文件
    echo "" >> "$SUMMARY_FILE"
    find . -maxdepth 1 -name "*_test_*.md" -o -name "*_test_*.json" -o -name "*_optimization_*.md" -o -name "*_optimization_*.json" | sort >> "$SUMMARY_FILE"

    log_success "汇总报告已生成: $SUMMARY_FILE"
}

# 显示帮助信息
show_help() {
    cat << EOF
Orange.ai 性能测试脚本

用法: $0 [选项]

选项:
  -h, --help              显示此帮助信息
  -a, --all              运行所有性能测试 (默认)
  -l, --load             仅运行负载测试
  -d, --database         仅运行数据库测试
  -p, --pytest          仅运行pytest测试套件
  -c, --cleanup          仅清理旧报告
  -s, --summary          仅生成汇总报告
  --skip-services-check  跳过服务状态检查

示例:
  $0                     # 运行所有测试
  $0 -l                  # 仅运行负载测试
  $0 -d                  # 仅运行数据库测试
  $0 -c                  # 清理旧报告
EOF
}

# 主函数
main() {
    local run_all=true
    local run_load=false
    local run_database=false
    local run_pytest=false
    local cleanup_only=false
    local summary_only=false
    local skip_services_check=false

    # 解析命令行参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -a|--all)
                run_all=true
                shift
                ;;
            -l|--load)
                run_all=false
                run_load=true
                shift
                ;;
            -d|--database)
                run_all=false
                run_database=true
                shift
                ;;
            -p|--pytest)
                run_all=false
                run_pytest=true
                shift
                ;;
            -c|--cleanup)
                cleanup_only=true
                shift
                ;;
            -s|--summary)
                summary_only=true
                shift
                ;;
            --skip-services-check)
                skip_services_check=true
                shift
                ;;
            *)
                log_error "未知选项: $1"
                show_help
                exit 1
                ;;
        esac
    done

    log_info "开始Orange.ai性能测试..."
    
    # 检查项目环境
    check_project_root
    check_python_env
    
    # 根据参数执行相应操作
    if [[ "$cleanup_only" == true ]]; then
        cleanup_old_reports
        exit 0
    fi
    
    if [[ "$summary_only" == true ]]; then
        generate_summary
        exit 0
    fi
    
    if [[ "$skip_services_check" != true ]]; then
        check_services
    fi
    
    cleanup_old_reports
    
    # 记录开始时间
    START_TIME=$(date +%s)
    
    # 执行测试
    if [[ "$run_all" == true || "$run_load" == true ]]; then
        run_load_tests || log_warning "负载测试失败，继续执行其他测试"
    fi
    
    if [[ "$run_all" == true || "$run_database" == true ]]; then
        run_database_tests || log_warning "数据库测试失败，继续执行其他测试"
    fi
    
    if [[ "$run_all" == true || "$run_pytest" == true ]]; then
        run_pytest_tests || log_warning "pytest测试失败，继续执行其他测试"
    fi
    
    # 生成汇总报告
    generate_summary
    
    # 计算总耗时
    END_TIME=$(date +%s)
    DURATION=$((END_TIME - START_TIME))
    
    log_success "性能测试完成! 总耗时: ${DURATION}秒"
    log_info "查看汇总报告: $(ls performance_test_summary_*.md | tail -1)"
    log_info "详细报告文件已保存在当前目录"
}

# 脚本入口点
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi 