#!/bin/bash

# WebSocket连接监控脚本
# 用于监控WebSocket连接状态和性能

LOG_FILE="/var/www/OrangeAI/logs/websocket_monitor.log"
APP_LOG="/var/www/OrangeAI/logs/app.log"

# 日志函数
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

# 检查WebSocket连接统计
check_websocket_stats() {
    log "=== WebSocket连接统计 ==="
    
    # 调用API获取连接统计
    local stats=$(curl -s http://localhost:8000/api/v1/ws/stats 2>/dev/null)
    if [ $? -eq 0 ]; then
        log "WebSocket统计: $stats"
    else
        log "ERROR: 无法获取WebSocket统计信息"
    fi
}

# 检查最近的WebSocket错误
check_websocket_errors() {
    log "=== 最近的WebSocket错误 ==="
    
    # 检查最近5分钟的WebSocket错误
    local recent_errors=$(grep "$(date -d '5 minutes ago' '+%Y-%m-%d %H:%M')" "$APP_LOG" | grep -i "websocket.*error" | wc -l)
    log "最近5分钟WebSocket错误数: $recent_errors"
    
    if [ "$recent_errors" -gt 10 ]; then
        log "WARNING: WebSocket错误数过多，可能存在连接问题"
        # 显示最近的错误
        grep "$(date -d '5 minutes ago' '+%Y-%m-%d %H:%M')" "$APP_LOG" | grep -i "websocket.*error" | tail -5 >> "$LOG_FILE"
    fi
}

# 检查系统资源
check_system_resources() {
    log "=== 系统资源使用情况 ==="
    
    # CPU使用率
    local cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | sed 's/%us,//')
    log "CPU使用率: ${cpu_usage}%"
    
    # 内存使用率
    local mem_usage=$(free | grep Mem | awk '{printf "%.1f", $3/$2 * 100.0}')
    log "内存使用率: ${mem_usage}%"
    
    # 检查uvicorn进程
    local uvicorn_count=$(ps aux | grep uvicorn | grep -v grep | wc -l)
    log "Uvicorn进程数: $uvicorn_count"
    
    # 检查进程CPU使用率
    local high_cpu_processes=$(ps aux --sort=-%cpu | head -6 | tail -5)
    log "CPU使用率最高的进程:"
    echo "$high_cpu_processes" >> "$LOG_FILE"
}

# 检查WebSocket重连频率
check_reconnect_frequency() {
    log "=== WebSocket重连频率分析 ==="
    
    # 统计最近10分钟的连接建立次数
    local connect_count=$(grep "$(date -d '10 minutes ago' '+%Y-%m-%d %H:%M')" "$APP_LOG" | grep "WebSocket连接建立" | wc -l)
    log "最近10分钟WebSocket连接建立次数: $connect_count"
    
    # 统计最近10分钟的连接断开次数
    local disconnect_count=$(grep "$(date -d '10 minutes ago' '+%Y-%m-%d %H:%M')" "$APP_LOG" | grep "WebSocket连接断开" | wc -l)
    log "最近10分钟WebSocket连接断开次数: $disconnect_count"
    
    # 计算重连频率
    if [ "$connect_count" -gt 0 ]; then
        local reconnect_ratio=$(echo "scale=2; $disconnect_count / $connect_count" | bc -l 2>/dev/null || echo "N/A")
        log "重连比率: $reconnect_ratio"
        
        # 如果重连比率过高，发出警告
        if [ "$disconnect_count" -gt "$connect_count" ]; then
            log "WARNING: WebSocket重连频率过高，可能存在配置问题"
        fi
    fi
}

# 主监控函数
main_monitor() {
    log "开始WebSocket监控检查..."
    
    check_websocket_stats
    check_websocket_errors
    check_system_resources
    check_reconnect_frequency
    
    log "WebSocket监控检查完成"
    log "================================"
}

# 清理旧日志
cleanup_logs() {
    log "清理WebSocket监控日志..."
    
    # 保留最近7天的日志
    find "$(dirname "$LOG_FILE")" -name "websocket_monitor_*.log" -mtime +7 -delete 2>/dev/null
    
    # 如果当前日志文件过大，进行轮转
    if [ -f "$LOG_FILE" ] && [ $(stat -f%z "$LOG_FILE" 2>/dev/null || stat -c%s "$LOG_FILE" 2>/dev/null || echo 0) -gt 10485760 ]; then
        mv "$LOG_FILE" "${LOG_FILE}.$(date +%Y%m%d_%H%M%S)"
        touch "$LOG_FILE"
        log "日志文件已轮转"
    fi
}

# 确保日志目录存在
mkdir -p "$(dirname "$LOG_FILE")"

# 根据参数执行不同操作
case "${1:-monitor}" in
    "monitor")
        main_monitor
        ;;
    "cleanup")
        cleanup_logs
        ;;
    "stats")
        check_websocket_stats
        ;;
    "errors")
        check_websocket_errors
        ;;
    *)
        echo "用法: $0 [monitor|cleanup|stats|errors]"
        echo "  monitor  - 执行完整监控检查（默认）"
        echo "  cleanup  - 清理旧日志文件"
        echo "  stats    - 仅检查WebSocket统计"
        echo "  errors   - 仅检查WebSocket错误"
        exit 1
        ;;
esac
