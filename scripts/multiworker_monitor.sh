#!/bin/bash

# Orange.ai 多Worker监控脚本

SERVICE_NAME="orangeai-backend"
LOG_FILE="/var/www/OrangeAI/logs/multiworker_monitor.log"
API_URL="http://localhost:8000/api/v1/videos/models"
DB_CONNECTION_LIMIT=20  # 数据库连接数告警阈值
MEMORY_LIMIT=80  # 内存使用率告警阈值(%)

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 日志函数
log_message() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
    echo -e "$1"
}

# 检查服务状态
check_service_status() {
    if systemctl is-active --quiet $SERVICE_NAME; then
        return 0
    else
        return 1
    fi
}

# 检查API响应
check_api_response() {
    local start_time=$(date +%s.%N)
    local response=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL" --connect-timeout 5 --max-time 10)
    local end_time=$(date +%s.%N)
    local response_time=$(echo "$end_time - $start_time" | bc)
    
    if [ "$response" = "200" ]; then
        echo "$response_time"
        return 0
    else
        log_message "${RED}❌ API响应异常: HTTP $response${NC}"
        return 1
    fi
}

# 检查worker进程
check_worker_processes() {
    local master_pid=$(pgrep -f "uvicorn.*app.main:app.*--workers" | head -1)
    
    if [ -z "$master_pid" ]; then
        log_message "${RED}❌ 没有master进程运行${NC}"
        return 1
    fi
    
    # 统计子进程数量（worker进程）
    local worker_count=$(pgrep -P $master_pid | wc -l)
    
    log_message "${GREEN}ℹ️  Master进程PID: $master_pid, Worker子进程数: $worker_count${NC}"
    
    if [ "$worker_count" -lt 3 ]; then
        log_message "${YELLOW}⚠️  Worker进程数不足，期望3个，实际$worker_count个${NC}"
        return 1
    fi
    
    return 0
}

# 检查内存使用
check_memory_usage() {
    local memory_usage=$(free | awk '/^Mem:/ {printf "%.0f", ($3/$2)*100}')
    log_message "${GREEN}ℹ️  内存使用率: ${memory_usage}%${NC}"
    
    if [ "$memory_usage" -gt "$MEMORY_LIMIT" ]; then
        log_message "${YELLOW}⚠️  内存使用率过高: ${memory_usage}%${NC}"
        return 1
    fi
    
    return 0
}

# 检查数据库连接数
check_db_connections() {
    local db_connections=$(PGPASSWORD=orangeai123 psql -h localhost -U orangeai -d orangeai -t -c "SELECT count(*) FROM pg_stat_activity WHERE datname='orangeai';" 2>/dev/null | tr -d ' ')
    
    if [ -n "$db_connections" ] && [ "$db_connections" -gt 0 ]; then
        log_message "${GREEN}ℹ️  数据库连接数: $db_connections${NC}"
        
        if [ "$db_connections" -gt "$DB_CONNECTION_LIMIT" ]; then
            log_message "${YELLOW}⚠️  数据库连接数过多: $db_connections${NC}"
            return 1
        fi
    else
        log_message "${RED}❌ 无法获取数据库连接数${NC}"
        return 1
    fi
    
    return 0
}

# 检查worker进程内存占用
check_worker_memory() {
    local master_pid=$(pgrep -f "uvicorn.*app.main:app.*--workers" | head -1)
    
    if [ -n "$master_pid" ]; then
        log_message "${GREEN}ℹ️  进程内存占用:${NC}"
        
        # 显示master进程
        local master_info=$(ps -p $master_pid -o pid,pcpu,pmem,rss --no-headers)
        if [ -n "$master_info" ]; then
            local pid=$(echo $master_info | awk '{print $1}')
            local cpu=$(echo $master_info | awk '{print $2}')
            local memory=$(echo $master_info | awk '{print $3}')
            local rss=$(echo $master_info | awk '{print $4}')
            log_message "    Master PID $pid: CPU ${cpu}%, MEM ${memory}% ($(($rss/1024))MB)"
        fi
        
        # 显示worker子进程
        local worker_pids=$(pgrep -P $master_pid)
        for worker_pid in $worker_pids; do
            local worker_info=$(ps -p $worker_pid -o pid,pcpu,pmem,rss --no-headers 2>/dev/null)
            if [ -n "$worker_info" ]; then
                local pid=$(echo $worker_info | awk '{print $1}')
                local cpu=$(echo $worker_info | awk '{print $2}')
                local memory=$(echo $worker_info | awk '{print $3}')
                local rss=$(echo $worker_info | awk '{print $4}')
                log_message "    Worker PID $pid: CPU ${cpu}%, MEM ${memory}% ($(($rss/1024))MB)"
            fi
        done
    else
        log_message "${RED}❌ 未找到master进程${NC}"
    fi
}

# 重启服务
restart_service() {
    log_message "${YELLOW}🔄 重启服务中...${NC}"
    
    if systemctl restart $SERVICE_NAME; then
        sleep 10  # 等待服务启动
        
        if check_service_status; then
            log_message "${GREEN}✅ 服务重启成功${NC}"
            return 0
        else
            log_message "${RED}❌ 服务重启失败${NC}"
            return 1
        fi
    else
        log_message "${RED}❌ 服务重启命令失败${NC}"
        return 1
    fi
}

# 主监控逻辑
monitor_multiworker() {
    log_message "${GREEN}🚀 开始多Worker监控...${NC}"
    
    local restart_count=0
    local max_restarts=3
    
    while true; do
        log_message "${GREEN}--- 开始健康检查 ---${NC}"
        
        local issues=0
        
        # 检查服务状态
        if ! check_service_status; then
            log_message "${RED}❌ 服务未运行${NC}"
            issues=$((issues + 1))
        fi
        
        # 检查worker进程
        if ! check_worker_processes; then
            issues=$((issues + 1))
        fi
        
        # 检查API响应
        if response_time=$(check_api_response); then
            log_message "${GREEN}✅ API响应正常 (${response_time}s)${NC}"
        else
            issues=$((issues + 1))
        fi
        
        # 检查内存使用
        if ! check_memory_usage; then
            issues=$((issues + 1))
        fi
        
        # 检查数据库连接
        if ! check_db_connections; then
            issues=$((issues + 1))
        fi
        
        # 检查worker内存占用
        check_worker_memory
        
        # 决定是否需要重启
        if [ "$issues" -gt 2 ]; then
            if [ "$restart_count" -lt "$max_restarts" ]; then
                log_message "${YELLOW}⚠️  检测到${issues}个问题，执行重启 (${restart_count}/${max_restarts})${NC}"
                
                if restart_service; then
                    restart_count=$((restart_count + 1))
                else
                    log_message "${RED}❌ 重启失败，停止监控${NC}"
                    break
                fi
            else
                log_message "${RED}❌ 重启次数达到上限，需要人工介入${NC}"
                break
            fi
        else
            if [ "$issues" -eq 0 ]; then
                log_message "${GREEN}✅ 所有检查通过${NC}"
            else
                log_message "${YELLOW}⚠️  发现${issues}个轻微问题，继续监控${NC}"
            fi
            restart_count=0  # 重置重启计数
        fi
        
        log_message "${GREEN}--- 等待下次检查 (60秒) ---${NC}"
        sleep 60
    done
}

# 显示实时状态
show_status() {
    echo "=== Orange.ai 多Worker服务状态 ==="
    echo
    
    # 服务状态
    if check_service_status; then
        echo -e "服务状态: ${GREEN}运行中${NC}"
    else
        echo -e "服务状态: ${RED}已停止${NC}"
    fi
    
    # Worker进程
    local master_pid=$(pgrep -f "uvicorn.*app.main:app.*--workers" | head -1)
    local worker_count=$(pgrep -P $master_pid | wc -l)
    echo "Worker进程数: $worker_count/3"
    
    # API响应
    if response_time=$(check_api_response); then
        echo -e "API状态: ${GREEN}正常${NC} (响应时间: ${response_time}s)"
    else
        echo -e "API状态: ${RED}异常${NC}"
    fi
    
    # 内存使用
    local memory_usage=$(free | awk '/^Mem:/ {printf "%.0f", ($3/$2)*100}')
    echo "内存使用率: ${memory_usage}%"
    
    # 数据库连接
    local db_connections=$(PGPASSWORD=orangeai123 psql -h localhost -U orangeai -d orangeai -t -c "SELECT count(*) FROM pg_stat_activity WHERE datname='orangeai';" 2>/dev/null | tr -d ' ')
    if [ -n "$db_connections" ]; then
        echo "数据库连接数: $db_connections"
    else
        echo "数据库连接数: 未知"
    fi
    
    echo
    echo "Worker进程详情:"
    local master_pid=$(pgrep -f "uvicorn.*app.main:app.*--workers" | head -1)
    if [ -n "$master_pid" ]; then
        # 显示master进程
        local master_info=$(ps -p $master_pid -o pid,pcpu,pmem,rss --no-headers)
        if [ -n "$master_info" ]; then
            local pid=$(echo $master_info | awk '{print $1}')
            local cpu=$(echo $master_info | awk '{print $2}')
            local memory=$(echo $master_info | awk '{print $3}')
            local rss=$(echo $master_info | awk '{print $4}')
            echo "  Master PID $pid: CPU ${cpu}%, MEM ${memory}% ($(($rss/1024))MB)"
        fi
        
        # 显示worker子进程
        local worker_pids=$(pgrep -P $master_pid)
        for worker_pid in $worker_pids; do
            local worker_info=$(ps -p $worker_pid -o pid,pcpu,pmem,rss --no-headers 2>/dev/null)
            if [ -n "$worker_info" ]; then
                local pid=$(echo $worker_info | awk '{print $1}')
                local cpu=$(echo $worker_info | awk '{print $2}')
                local memory=$(echo $worker_info | awk '{print $3}')
                local rss=$(echo $worker_info | awk '{print $4}')
                echo "  Worker PID $pid: CPU ${cpu}%, MEM ${memory}% ($(($rss/1024))MB)"
            fi
        done
    else
        echo "  未找到进程"
    fi
}

# 主程序
case "$1" in
    monitor)
        monitor_multiworker
        ;;
    status)
        show_status
        ;;
    *)
        echo "用法: $0 {monitor|status}"
        echo "  monitor  - 开始监控（持续运行）"
        echo "  status   - 显示当前状态"
        exit 1
        ;;
esac 