#!/bin/bash

# Orange.ai 性能测试脚本
# 用于基础性能测试和基准记录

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

# 检查依赖工具
check_dependencies() {
    log_info "检查性能测试依赖工具..."
    
    tools=("ab" "curl" "jq")
    missing_tools=()
    
    for tool in "${tools[@]}"; do
        if ! command -v "$tool" &> /dev/null; then
            missing_tools+=("$tool")
        fi
    done
    
    if [ ${#missing_tools[@]} -gt 0 ]; then
        log_warning "缺少以下工具: ${missing_tools[*]}"
        log_info "正在安装缺少的工具..."
        
        for tool in "${missing_tools[@]}"; do
            case "$tool" in
                "ab")
                    if command -v yum &> /dev/null; then
                        yum install -y httpd-tools
                    elif command -v apt-get &> /dev/null; then
                        apt-get update && apt-get install -y apache2-utils
                    fi
                    ;;
                "curl")
                    if command -v yum &> /dev/null; then
                        yum install -y curl
                    elif command -v apt-get &> /dev/null; then
                        apt-get update && apt-get install -y curl
                    fi
                    ;;
                "jq")
                    if command -v yum &> /dev/null; then
                        yum install -y jq
                    elif command -v apt-get &> /dev/null; then
                        apt-get update && apt-get install -y jq
                    fi
                    ;;
            esac
        done
    fi
    
    log_success "所有依赖工具已就绪"
}

# 测试网站主页性能
test_homepage_performance() {
    log_info "测试网站主页性能..."
    
    local url="https://orangeai.me/"
    local requests=100
    local concurrency=10
    
    log_info "执行负载测试: $requests 请求, $concurrency 并发"
    
    # 执行Apache Bench测试
    ab_result=$(ab -n $requests -c $concurrency "$url" 2>/dev/null)
    
    # 提取关键指标
    time_per_request=$(echo "$ab_result" | grep "Time per request:" | head -1 | awk '{print $4}')
    requests_per_second=$(echo "$ab_result" | grep "Requests per second:" | awk '{print $4}')
    failed_requests=$(echo "$ab_result" | grep "Failed requests:" | awk '{print $3}')
    
    echo "主页性能测试结果:"
    echo "  - 平均响应时间: ${time_per_request}ms"
    echo "  - 每秒请求数: ${requests_per_second}"
    echo "  - 失败请求数: ${failed_requests}"
    
    # 记录到全局变量
    homepage_response_time="$time_per_request"
    homepage_rps="$requests_per_second"
    homepage_failed="$failed_requests"
}

# 测试API健康检查性能
test_health_api_performance() {
    log_info "测试API健康检查性能..."
    
    local url="https://orangeai.me/health"
    local requests=100
    local concurrency=10
    
    log_info "执行API负载测试: $requests 请求, $concurrency 并发"
    
    # 执行Apache Bench测试
    ab_result=$(ab -n $requests -c $concurrency "$url" 2>/dev/null)
    
    # 提取关键指标
    time_per_request=$(echo "$ab_result" | grep "Time per request:" | head -1 | awk '{print $4}')
    requests_per_second=$(echo "$ab_result" | grep "Requests per second:" | awk '{print $4}')
    failed_requests=$(echo "$ab_result" | grep "Failed requests:" | awk '{print $3}')
    
    echo "健康检查API性能测试结果:"
    echo "  - 平均响应时间: ${time_per_request}ms"
    echo "  - 每秒请求数: ${requests_per_second}"
    echo "  - 失败请求数: ${failed_requests}"
    
    # 记录到全局变量
    api_response_time="$time_per_request"
    api_rps="$requests_per_second"
    api_failed="$failed_requests"
}

# 测试单个API响应时间
test_single_api_response() {
    log_info "测试单个API响应时间..."
    
    local url="https://orangeai.me/health"
    
    # 使用curl测试单次响应时间
    response_time=$(curl -o /dev/null -s -w "%{time_total}" "$url")
    response_time_ms=$(echo "$response_time * 1000" | bc)
    
    echo "单次API响应时间: ${response_time_ms}ms"
    
    # 测试API响应内容
    response=$(curl -s "$url")
    status=$(echo "$response" | jq -r '.status' 2>/dev/null || echo "unknown")
    
    if [ "$status" = "healthy" ]; then
        log_success "API健康检查响应正常"
    else
        log_warning "API健康检查响应异常: $status"
    fi
    
    single_api_time="$response_time_ms"
}

# 测试数据库连接性能
test_database_performance() {
    log_info "测试数据库连接性能..."
    
    # 通过健康检查API间接测试数据库性能
    local url="https://orangeai.me/health"
    local iterations=10
    local total_time=0
    
    for i in $(seq 1 $iterations); do
        response_time=$(curl -o /dev/null -s -w "%{time_total}" "$url")
        total_time=$(echo "$total_time + $response_time" | bc)
    done
    
    avg_time=$(echo "scale=3; $total_time / $iterations" | bc)
    avg_time_ms=$(echo "$avg_time * 1000" | bc)
    
    echo "数据库连接平均响应时间: ${avg_time_ms}ms (基于健康检查)"
    
    db_avg_time="$avg_time_ms"
}

# 生成性能基准报告
generate_performance_baseline() {
    log_info "生成性能基准报告..."
    
    local report_file="/var/www/OrangeAI/logs/performance_baseline_$(date +%Y%m%d_%H%M%S).txt"
    
    {
        echo "Orange.ai 性能基准测试报告"
        echo "测试时间: $(date)"
        echo "=================================="
        echo
        
        echo "网站主页性能:"
        echo "  - 平均响应时间: ${homepage_response_time}ms"
        echo "  - 每秒请求数: ${homepage_rps}"
        echo "  - 失败请求数: ${homepage_failed}"
        echo
        
        echo "API健康检查性能:"
        echo "  - 平均响应时间: ${api_response_time}ms"
        echo "  - 每秒请求数: ${api_rps}"
        echo "  - 失败请求数: ${api_failed}"
        echo
        
        echo "单次API响应:"
        echo "  - 响应时间: ${single_api_time}ms"
        echo
        
        echo "数据库连接性能:"
        echo "  - 平均响应时间: ${db_avg_time}ms"
        echo
        
        echo "性能评估:"
        if (( $(echo "$api_response_time < 100" | bc -l) )); then
            echo "  - API性能: 优秀 (< 100ms)"
        elif (( $(echo "$api_response_time < 500" | bc -l) )); then
            echo "  - API性能: 良好 (< 500ms)"
        else
            echo "  - API性能: 需要优化 (> 500ms)"
        fi
        
        if (( $(echo "$homepage_response_time < 200" | bc -l) )); then
            echo "  - 页面性能: 优秀 (< 200ms)"
        elif (( $(echo "$homepage_response_time < 1000" | bc -l) )); then
            echo "  - 页面性能: 良好 (< 1000ms)"
        else
            echo "  - 页面性能: 需要优化 (> 1000ms)"
        fi
        
        echo
        echo "建议:"
        echo "  - 定期监控性能指标"
        echo "  - 在高负载时重新测试"
        echo "  - 考虑CDN加速静态资源"
        echo "  - 优化数据库查询"
        
    } > "$report_file"
    
    log_success "性能基准报告已生成: $report_file"
    
    # 也输出到控制台
    cat "$report_file"
}

# 主函数
main() {
    case "${1:-help}" in
        "install")
            log_info "安装性能测试依赖..."
            check_dependencies
            log_success "性能测试环境准备完成"
            ;;
        "test")
            log_info "开始性能测试..."
            check_dependencies
            test_homepage_performance
            echo
            test_health_api_performance
            echo
            test_single_api_response
            echo
            test_database_performance
            echo
            generate_performance_baseline
            ;;
        "quick")
            log_info "快速性能检查..."
            test_single_api_response
            ;;
        "help"|*)
            echo "Orange.ai 性能测试脚本"
            echo "用法: $0 {install|test|quick|help}"
            echo ""
            echo "命令说明:"
            echo "  install  - 安装性能测试依赖"
            echo "  test     - 执行完整性能测试"
            echo "  quick    - 快速性能检查"
            echo "  help     - 显示此帮助信息"
            ;;
    esac
}

# 确保日志目录存在
mkdir -p /var/www/OrangeAI/logs

# 执行主函数
main "$@"
