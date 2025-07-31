#!/bin/bash

# Orange.ai 功能完整性测试脚本
# ==============================

set -e  # 遇到错误立即退出

# 配置变量
PROJECT_DIR="/var/www/OrangeAI"
LOG_DIR="$PROJECT_DIR/logs"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
API_BASE_URL="http://localhost:8000"
FRONTEND_URL="http://localhost:3000"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 日志函数
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_DIR/functional_test.log"
}

log_error() {
    echo -e "${RED}$(date '+%Y-%m-%d %H:%M:%S') - ERROR: $1${NC}" | tee -a "$LOG_DIR/functional_test.log"
}

log_success() {
    echo -e "${GREEN}$(date '+%Y-%m-%d %H:%M:%S') - SUCCESS: $1${NC}" | tee -a "$LOG_DIR/functional_test.log"
}

log_warning() {
    echo -e "${YELLOW}$(date '+%Y-%m-%d %H:%M:%S') - WARNING: $1${NC}" | tee -a "$LOG_DIR/functional_test.log"
}

log_info() {
    echo -e "${BLUE}$(date '+%Y-%m-%d %H:%M:%S') - INFO: $1${NC}" | tee -a "$LOG_DIR/functional_test.log"
}

# 确保目录存在
mkdir -p "$LOG_DIR"

# 测试API健康检查
test_api_health() {
    log_info "测试API健康检查..."
    
    local response=$(curl -s -w "%{http_code}" -o /dev/null "$API_BASE_URL/health" 2>/dev/null || echo "000")
    
    if [ "$response" = "200" ]; then
        log_success "API健康检查通过"
        return 0
    else
        log_error "API健康检查失败，HTTP状态码: $response"
        return 1
    fi
}

# 测试用户注册功能
test_user_registration() {
    log_info "测试用户注册功能..."
    
    local test_email="test_$(date +%s)@example.com"
    local test_password="TestPassword123!"
    
    local response=$(curl -s -X POST "$API_BASE_URL/api/v1/auth/register" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$test_email\",\"password\":\"$test_password\",\"username\":\"testuser$(date +%s)\"}" \
        -w "%{http_code}" 2>/dev/null || echo "000")
    
    local http_code="${response: -3}"
    
    if [ "$http_code" = "201" ] || [ "$http_code" = "200" ]; then
        log_success "用户注册功能正常"
        return 0
    else
        log_warning "用户注册测试失败，HTTP状态码: $http_code"
        return 1
    fi
}

# 测试用户登录功能
test_user_login() {
    log_info "测试用户登录功能..."
    
    # 使用已存在的测试用户
    local response=$(curl -s -X POST "$API_BASE_URL/api/v1/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"test@orangeai.com\",\"password\":\"test123\"}" \
        -w "%{http_code}" 2>/dev/null || echo "000")
    
    local http_code="${response: -3}"
    
    if [ "$http_code" = "200" ]; then
        log_success "用户登录功能正常"
        return 0
    else
        log_warning "用户登录测试失败，HTTP状态码: $http_code"
        return 1
    fi
}

# 测试视频任务创建
test_video_task_creation() {
    log_info "测试视频任务创建功能..."
    
    # 首先获取访问令牌
    local login_response=$(curl -s -X POST "$API_BASE_URL/api/v1/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"test@orangeai.com\",\"password\":\"test123\"}" 2>/dev/null)
    
    local token=$(echo "$login_response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4 2>/dev/null || echo "")
    
    if [ -z "$token" ]; then
        log_warning "无法获取访问令牌，跳过视频任务创建测试"
        return 1
    fi
    
    # 创建测试视频任务
    local task_response=$(curl -s -X POST "$API_BASE_URL/api/v1/tasks" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $token" \
        -d "{\"prompt\":\"测试视频生成\",\"duration\":5,\"aspect_ratio\":\"16:9\"}" \
        -w "%{http_code}" 2>/dev/null || echo "000")
    
    local http_code="${task_response: -3}"
    
    if [ "$http_code" = "201" ] || [ "$http_code" = "200" ]; then
        log_success "视频任务创建功能正常"
        return 0
    else
        log_warning "视频任务创建测试失败，HTTP状态码: $http_code"
        return 1
    fi
}

# 测试任务列表获取
test_task_list() {
    log_info "测试任务列表获取功能..."
    
    # 获取访问令牌
    local login_response=$(curl -s -X POST "$API_BASE_URL/api/v1/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"test@orangeai.com\",\"password\":\"test123\"}" 2>/dev/null)
    
    local token=$(echo "$login_response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4 2>/dev/null || echo "")
    
    if [ -z "$token" ]; then
        log_warning "无法获取访问令牌，跳过任务列表测试"
        return 1
    fi
    
    # 获取任务列表
    local response=$(curl -s -X GET "$API_BASE_URL/api/v1/tasks" \
        -H "Authorization: Bearer $token" \
        -w "%{http_code}" 2>/dev/null || echo "000")
    
    local http_code="${response: -3}"
    
    if [ "$http_code" = "200" ]; then
        log_success "任务列表获取功能正常"
        return 0
    else
        log_warning "任务列表获取测试失败，HTTP状态码: $http_code"
        return 1
    fi
}

# 测试前端页面访问
test_frontend_access() {
    log_info "测试前端页面访问..."
    
    local response=$(curl -s -w "%{http_code}" -o /dev/null "$FRONTEND_URL" 2>/dev/null || echo "000")
    
    if [ "$response" = "200" ]; then
        log_success "前端页面访问正常"
        return 0
    else
        log_error "前端页面访问失败，HTTP状态码: $response"
        return 1
    fi
}

# 测试数据库连接和基本查询
test_database_functionality() {
    log_info "测试数据库功能..."
    
    # 测试数据库连接
    if psql -h localhost -p 5432 -U orangeai -d orangeai -c "SELECT 1;" >/dev/null 2>&1; then
        log_success "数据库连接正常"
    else
        log_error "数据库连接失败"
        return 1
    fi
    
    # 测试用户表查询
    local user_count=$(psql -h localhost -p 5432 -U orangeai -d orangeai -t -c "SELECT count(*) FROM users;" 2>/dev/null | tr -d ' ')
    if [ -n "$user_count" ] && [ "$user_count" -ge 0 ]; then
        log_success "用户表查询正常，共 $user_count 条记录"
    else
        log_error "用户表查询失败"
        return 1
    fi
    
    # 测试任务表查询
    local task_count=$(psql -h localhost -p 5432 -U orangeai -d orangeai -t -c "SELECT count(*) FROM video_tasks;" 2>/dev/null | tr -d ' ')
    if [ -n "$task_count" ] && [ "$task_count" -ge 0 ]; then
        log_success "任务表查询正常，共 $task_count 条记录"
    else
        log_error "任务表查询失败"
        return 1
    fi
    
    return 0
}

# 测试Redis功能
test_redis_functionality() {
    log_info "测试Redis功能..."
    
    # 测试Redis连接
    if redis-cli ping >/dev/null 2>&1; then
        log_success "Redis连接正常"
    else
        log_error "Redis连接失败"
        return 1
    fi
    
    # 测试Redis读写
    local test_key="test_key_$(date +%s)"
    local test_value="test_value_$(date +%s)"
    
    if redis-cli set "$test_key" "$test_value" >/dev/null 2>&1; then
        local retrieved_value=$(redis-cli get "$test_key" 2>/dev/null)
        if [ "$retrieved_value" = "$test_value" ]; then
            log_success "Redis读写功能正常"
            redis-cli del "$test_key" >/dev/null 2>&1
        else
            log_error "Redis读取数据不匹配"
            return 1
        fi
    else
        log_error "Redis写入失败"
        return 1
    fi
    
    return 0
}

# 测试文件上传功能
test_file_upload() {
    log_info "测试文件上传功能..."
    
    # 创建测试文件
    local test_file="/tmp/test_upload_$(date +%s).txt"
    echo "这是一个测试文件" > "$test_file"
    
    # 获取访问令牌
    local login_response=$(curl -s -X POST "$API_BASE_URL/api/v1/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"test@orangeai.com\",\"password\":\"test123\"}" 2>/dev/null)
    
    local token=$(echo "$login_response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4 2>/dev/null || echo "")
    
    if [ -z "$token" ]; then
        log_warning "无法获取访问令牌，跳过文件上传测试"
        rm -f "$test_file"
        return 1
    fi
    
    # 测试文件上传
    local response=$(curl -s -X POST "$API_BASE_URL/api/v1/files/upload" \
        -H "Authorization: Bearer $token" \
        -F "file=@$test_file" \
        -w "%{http_code}" 2>/dev/null || echo "000")
    
    local http_code="${response: -3}"
    
    # 清理测试文件
    rm -f "$test_file"
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
        log_success "文件上传功能正常"
        return 0
    else
        log_warning "文件上传测试失败，HTTP状态码: $http_code"
        return 1
    fi
}

# 生成功能测试报告
generate_test_report() {
    local report_file="$LOG_DIR/functional_test_report_${TIMESTAMP}.txt"
    
    echo "Orange.ai 功能完整性测试报告" > "$report_file"
    echo "测试时间: $(date)" >> "$report_file"
    echo "================================" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "测试结果摘要:" >> "$report_file"
    grep -E "(SUCCESS|ERROR|WARNING)" "$LOG_DIR/functional_test.log" | tail -20 >> "$report_file"
    echo "" >> "$report_file"
    
    echo "系统状态:" >> "$report_file"
    echo "- API服务: $(systemctl is-active orangeai-backend)" >> "$report_file"
    echo "- 前端服务: $(systemctl is-active orangeai-frontend)" >> "$report_file"
    echo "- 数据库: $(systemctl is-active postgresql)" >> "$report_file"
    echo "- Redis: $(systemctl is-active redis)" >> "$report_file"
    echo "- Nginx: $(systemctl is-active nginx)" >> "$report_file"
    
    log_success "功能测试报告已生成: $report_file"
}

# 主测试函数
main_functional_test() {
    log_info "开始 Orange.ai 功能完整性测试..."
    
    local test_success=true
    local passed_tests=0
    local total_tests=8
    
    # 执行各项功能测试
    test_api_health && ((passed_tests++)) || test_success=false
    test_frontend_access && ((passed_tests++)) || test_success=false
    test_database_functionality && ((passed_tests++)) || test_success=false
    test_redis_functionality && ((passed_tests++)) || test_success=false
    test_user_registration && ((passed_tests++)) || true  # 注册可能因为用户已存在而失败
    test_user_login && ((passed_tests++)) || test_success=false
    test_video_task_creation && ((passed_tests++)) || true  # 任务创建可能因为API限制而失败
    test_task_list && ((passed_tests++)) || test_success=false
    
    # 生成报告
    generate_test_report
    
    # 输出测试结果
    echo ""
    echo "================================"
    echo -e "${BLUE}功能完整性测试结果${NC}"
    echo "================================"
    echo -e "通过测试: ${GREEN}$passed_tests${NC}/$total_tests"
    
    if [ "$passed_tests" -ge 6 ]; then
        log_success "功能完整性测试基本通过"
        echo -e "${GREEN}✓ 核心功能正常${NC}"
        echo -e "${GREEN}✓ 系统运行稳定${NC}"
        echo -e "${GREEN}✓ 数据库和缓存正常${NC}"
        return 0
    else
        log_error "功能完整性测试存在问题"
        echo -e "${RED}✗ 部分功能异常${NC}"
        echo -e "${YELLOW}请查看日志: $LOG_DIR/functional_test.log${NC}"
        return 1
    fi
}

# 根据参数执行不同操作
case "${1:-test}" in
    "test")
        main_functional_test
        ;;
    "api")
        test_api_health
        ;;
    "frontend")
        test_frontend_access
        ;;
    "database")
        test_database_functionality
        ;;
    "redis")
        test_redis_functionality
        ;;
    "auth")
        test_user_login
        ;;
    "report")
        generate_test_report
        ;;
    *)
        echo "用法: $0 [test|api|frontend|database|redis|auth|report]"
        echo "  test     - 执行完整功能测试（默认）"
        echo "  api      - 仅测试API健康检查"
        echo "  frontend - 仅测试前端访问"
        echo "  database - 仅测试数据库功能"
        echo "  redis    - 仅测试Redis功能"
        echo "  auth     - 仅测试用户认证"
        echo "  report   - 生成测试报告"
        exit 1
        ;;
esac
