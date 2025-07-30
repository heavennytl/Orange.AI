#!/bin/bash

# Orange.ai 安全检查脚本
# 用于基础安全验证和漏洞检查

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

# 检查HTTPS配置
check_https_configuration() {
    log_info "检查HTTPS配置..."
    
    local domain="orangeai.me"
    
    # 检查HTTPS重定向
    log_info "检查HTTP到HTTPS重定向..."
    http_response=$(curl -s -I "http://$domain" | head -1)
    if echo "$http_response" | grep -q "301\|302"; then
        log_success "HTTP到HTTPS重定向配置正常"
    else
        log_warning "HTTP到HTTPS重定向可能未配置"
    fi
    
    # 检查HSTS头
    log_info "检查HSTS安全头..."
    hsts_header=$(curl -s -I "https://$domain" | grep -i "strict-transport-security" || echo "")
    if [ -n "$hsts_header" ]; then
        log_success "HSTS头配置正常: $hsts_header"
    else
        log_warning "HSTS头未配置"
    fi
    
    # 检查SSL证书
    log_info "检查SSL证书..."
    ssl_info=$(openssl s_client -connect "$domain:443" -servername "$domain" < /dev/null 2>/dev/null | openssl x509 -noout -dates 2>/dev/null || echo "")
    if [ -n "$ssl_info" ]; then
        log_success "SSL证书有效"
        echo "  $ssl_info"
    else
        log_error "SSL证书检查失败"
    fi
}

# 检查安全头
check_security_headers() {
    log_info "检查安全头配置..."
    
    local domain="orangeai.me"
    local headers=$(curl -s -I "https://$domain")
    
    # 检查各种安全头
    security_headers=(
        "X-Frame-Options"
        "X-Content-Type-Options"
        "X-XSS-Protection"
        "Referrer-Policy"
        "Content-Security-Policy"
        "Permissions-Policy"
    )
    
    for header in "${security_headers[@]}"; do
        if echo "$headers" | grep -qi "$header"; then
            header_value=$(echo "$headers" | grep -i "$header" | head -1)
            log_success "$header: $header_value"
        else
            log_warning "$header 头未配置"
        fi
    done
}

# 检查API认证机制
check_api_authentication() {
    log_info "检查API认证机制..."
    
    # 测试无认证访问受保护的API
    log_info "测试无认证访问受保护API..."
    
    protected_endpoints=(
        "https://orangeai.me/api/v1/users/me"
        "https://orangeai.me/api/v1/videos"
        "https://orangeai.me/api/v1/subscriptions"
    )
    
    for endpoint in "${protected_endpoints[@]}"; do
        response_code=$(curl -s -o /dev/null -w "%{http_code}" "$endpoint")
        if [ "$response_code" = "401" ] || [ "$response_code" = "403" ]; then
            log_success "端点 $endpoint 正确返回 $response_code (需要认证)"
        else
            log_warning "端点 $endpoint 返回 $response_code (可能存在认证问题)"
        fi
    done
    
    # 测试健康检查端点（应该公开访问）
    health_response=$(curl -s -o /dev/null -w "%{http_code}" "https://orangeai.me/health")
    if [ "$health_response" = "200" ]; then
        log_success "健康检查端点正常（公开访问）"
    else
        log_warning "健康检查端点异常: $health_response"
    fi
}

# 检查输入验证
check_input_validation() {
    log_info "检查输入验证..."
    
    # 测试超长字符串
    log_info "测试超长字符串输入..."
    long_string=$(python3 -c "print('A' * 10000)")
    
    # 测试登录API的输入验证
    response_code=$(curl -s -o /dev/null -w "%{http_code}" \
        -X POST "https://orangeai.me/api/v1/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$long_string\",\"password\":\"test\"}")
    
    if [ "$response_code" = "400" ] || [ "$response_code" = "422" ]; then
        log_success "输入验证正常，拒绝超长字符串: $response_code"
    else
        log_warning "输入验证可能存在问题: $response_code"
    fi
    
    # 测试SQL注入尝试
    log_info "测试SQL注入防护..."
    sql_injection="'; DROP TABLE users; --"
    response_code=$(curl -s -o /dev/null -w "%{http_code}" \
        -X POST "https://orangeai.me/api/v1/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$sql_injection\",\"password\":\"test\"}")
    
    if [ "$response_code" = "400" ] || [ "$response_code" = "422" ]; then
        log_success "SQL注入防护正常: $response_code"
    else
        log_warning "SQL注入防护可能存在问题: $response_code"
    fi
}

# 检查文件上传安全
check_file_upload_security() {
    log_info "检查文件上传安全..."
    
    # 创建测试文件
    echo "#!/bin/bash\necho 'test'" > /tmp/test_script.sh
    echo "<?php phpinfo(); ?>" > /tmp/test_php.php
    echo "test content" > /tmp/test.txt
    
    # 测试上传非图片文件（需要认证，这里只测试响应）
    log_info "测试文件类型限制..."
    
    # 由于需要认证，我们只能测试端点是否存在
    upload_endpoint="https://orangeai.me/api/v1/files/upload"
    response_code=$(curl -s -o /dev/null -w "%{http_code}" "$upload_endpoint")
    
    if [ "$response_code" = "401" ] || [ "$response_code" = "403" ]; then
        log_success "文件上传端点需要认证: $response_code"
    elif [ "$response_code" = "405" ]; then
        log_success "文件上传端点存在但方法不允许: $response_code"
    else
        log_info "文件上传端点响应: $response_code"
    fi
    
    # 清理测试文件
    rm -f /tmp/test_script.sh /tmp/test_php.php /tmp/test.txt
}

# 检查敏感信息泄露
check_sensitive_information() {
    log_info "检查敏感信息泄露..."
    
    # 检查常见的敏感文件路径
    sensitive_paths=(
        "/.env"
        "/config.json"
        "/package.json"
        "/.git/config"
        "/admin"
        "/debug"
        "/phpinfo.php"
        "/server-status"
        "/server-info"
    )
    
    for path in "${sensitive_paths[@]}"; do
        response_code=$(curl -s -o /dev/null -w "%{http_code}" "https://orangeai.me$path")
        if [ "$response_code" = "200" ]; then
            log_error "敏感路径可访问: $path (响应: $response_code)"
        elif [ "$response_code" = "404" ]; then
            log_success "敏感路径已保护: $path"
        else
            log_info "敏感路径响应: $path ($response_code)"
        fi
    done
}

# 检查端口安全
check_port_security() {
    log_info "检查端口安全..."
    
    # 检查不应该公开的端口
    dangerous_ports=(
        "22:SSH"
        "3306:MySQL"
        "5432:PostgreSQL"
        "6379:Redis"
        "27017:MongoDB"
        "9200:Elasticsearch"
    )
    
    for port_info in "${dangerous_ports[@]}"; do
        port=$(echo $port_info | cut -d':' -f1)
        service=$(echo $port_info | cut -d':' -f2)
        
        # 使用nmap检查端口（如果可用）
        if command -v nmap &> /dev/null; then
            if nmap -p "$port" orangeai.me 2>/dev/null | grep -q "open"; then
                log_warning "端口 $port ($service) 对外开放"
            else
                log_success "端口 $port ($service) 已关闭或过滤"
            fi
        else
            # 使用telnet或nc检查
            if timeout 3 bash -c "</dev/tcp/orangeai.me/$port" 2>/dev/null; then
                log_warning "端口 $port ($service) 可能对外开放"
            else
                log_success "端口 $port ($service) 已关闭或过滤"
            fi
        fi
    done
}

# 检查日志安全
check_log_security() {
    log_info "检查日志安全..."
    
    # 检查日志文件权限
    log_files=(
        "/var/www/OrangeAI/logs/app.log"
        "/var/www/OrangeAI/logs/error.log"
        "/var/www/OrangeAI/logs/access.log"
    )
    
    for log_file in "${log_files[@]}"; do
        if [ -f "$log_file" ]; then
            permissions=$(ls -la "$log_file" | awk '{print $1}')
            owner=$(ls -la "$log_file" | awk '{print $3}')
            
            # 检查是否包含敏感信息（简单检查）
            if grep -qi "password\|secret\|key\|token" "$log_file" 2>/dev/null; then
                log_warning "日志文件可能包含敏感信息: $log_file"
            else
                log_success "日志文件未发现明显敏感信息: $log_file"
            fi
            
            echo "  权限: $permissions, 所有者: $owner"
        fi
    done
}

# 生成安全检查报告
generate_security_report() {
    log_info "生成安全检查报告..."
    
    local report_file="/var/www/OrangeAI/logs/security_check_$(date +%Y%m%d_%H%M%S).txt"
    
    {
        echo "Orange.ai 安全检查报告"
        echo "检查时间: $(date)"
        echo "=================================="
        echo
        
        echo "HTTPS配置检查:"
        check_https_configuration 2>&1
        echo
        
        echo "安全头检查:"
        check_security_headers 2>&1
        echo
        
        echo "API认证检查:"
        check_api_authentication 2>&1
        echo
        
        echo "输入验证检查:"
        check_input_validation 2>&1
        echo
        
        echo "文件上传安全检查:"
        check_file_upload_security 2>&1
        echo
        
        echo "敏感信息泄露检查:"
        check_sensitive_information 2>&1
        echo
        
        echo "端口安全检查:"
        check_port_security 2>&1
        echo
        
        echo "日志安全检查:"
        check_log_security 2>&1
        echo
        
        echo "安全建议:"
        echo "  - 定期更新系统和依赖"
        echo "  - 监控安全日志"
        echo "  - 定期进行安全扫描"
        echo "  - 实施最小权限原则"
        echo "  - 备份重要数据"
        
    } > "$report_file"
    
    log_success "安全检查报告已生成: $report_file"
}

# 主函数
main() {
    case "${1:-help}" in
        "https")
            check_https_configuration
            ;;
        "headers")
            check_security_headers
            ;;
        "auth")
            check_api_authentication
            ;;
        "input")
            check_input_validation
            ;;
        "upload")
            check_file_upload_security
            ;;
        "sensitive")
            check_sensitive_information
            ;;
        "ports")
            check_port_security
            ;;
        "logs")
            check_log_security
            ;;
        "full")
            log_info "开始完整安全检查..."
            check_https_configuration
            echo
            check_security_headers
            echo
            check_api_authentication
            echo
            check_input_validation
            echo
            check_file_upload_security
            echo
            check_sensitive_information
            echo
            check_port_security
            echo
            check_log_security
            echo
            generate_security_report
            ;;
        "help"|*)
            echo "Orange.ai 安全检查脚本"
            echo "用法: $0 {https|headers|auth|input|upload|sensitive|ports|logs|full|help}"
            echo ""
            echo "命令说明:"
            echo "  https     - 检查HTTPS配置"
            echo "  headers   - 检查安全头"
            echo "  auth      - 检查API认证"
            echo "  input     - 检查输入验证"
            echo "  upload    - 检查文件上传安全"
            echo "  sensitive - 检查敏感信息泄露"
            echo "  ports     - 检查端口安全"
            echo "  logs      - 检查日志安全"
            echo "  full      - 执行完整安全检查"
            echo "  help      - 显示此帮助信息"
            ;;
    esac
}

# 确保日志目录存在
mkdir -p /var/www/OrangeAI/logs

# 执行主函数
main "$@"
