#!/bin/bash

# ZeekLog Cache Server 监控脚本

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 检查服务状态
check_service_status() {
    echo -e "${BLUE}📊 Checking service status...${NC}"
    
    # 检查容器状态
    if docker-compose ps | grep -q "Up"; then
        echo -e "${GREEN}✅ Services are running${NC}"
    else
        echo -e "${RED}❌ Some services are not running${NC}"
        docker-compose ps
        return 1
    fi
}

# 获取缓存统计
get_cache_stats() {
    echo -e "${BLUE}📈 Cache Statistics:${NC}"
    
    response=$(curl -s http://localhost:3000/cache-stats 2>/dev/null)
    if [ $? -eq 0 ]; then
        echo "$response" | jq '.' 2>/dev/null || echo "$response"
    else
        echo -e "${RED}❌ Unable to fetch cache statistics${NC}"
    fi
}

# 获取系统资源使用情况
get_resource_usage() {
    echo -e "${BLUE}💻 System Resources:${NC}"
    
    # Docker容器资源使用
    echo -e "${YELLOW}Container Resources:${NC}"
    docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}"
    
    echo ""
    echo -e "${YELLOW}System Memory:${NC}"
    free -h
    
    echo ""
    echo -e "${YELLOW}System Load:${NC}"
    uptime
}

# 检查Redis状态
check_redis_status() {
    echo -e "${BLUE}🔴 Redis Status:${NC}"
    
    redis_info=$(docker-compose exec -T redis redis-cli info server 2>/dev/null | head -20)
    if [ $? -eq 0 ]; then
        echo "$redis_info"
    else
        echo -e "${RED}❌ Unable to connect to Redis${NC}"
    fi
}

# 显示最近的日志
show_recent_logs() {
    echo -e "${BLUE}📝 Recent Logs (last 20 lines):${NC}"
    docker-compose logs --tail=20 cache-server
}

# 性能测试
performance_test() {
    echo -e "${BLUE}🚀 Running basic performance test...${NC}"
    
    # 测试健康检查端点
    echo "Testing health endpoint..."
    time curl -s http://localhost:3000/health > /dev/null
    
    # 如果有ab工具，进行简单的负载测试
    if command -v ab &> /dev/null; then
        echo "Running load test (100 requests, 10 concurrent)..."
        ab -n 100 -c 10 http://localhost:3000/health
    else
        echo "Apache Bench (ab) not available. Skipping load test."
    fi
}

# 主菜单
show_menu() {
    echo ""
    echo -e "${GREEN}ZeekLog Cache Server Monitor${NC}"
    echo "=========================="
    echo "1. Check service status"
    echo "2. Get cache statistics"
    echo "3. Check system resources"
    echo "4. Check Redis status"
    echo "5. Show recent logs"
    echo "6. Run performance test"
    echo "7. Full status report"
    echo "8. Exit"
    echo ""
}

# 完整状态报告
full_status_report() {
    echo -e "${GREEN}📋 Full Status Report${NC}"
    echo "==================="
    check_service_status
    echo ""
    get_cache_stats
    echo ""
    get_resource_usage
    echo ""
    check_redis_status
    echo ""
    show_recent_logs
}

# 主循环
while true; do
    show_menu
    read -p "Select an option (1-8): " choice
    
    case $choice in
        1)
            check_service_status
            ;;
        2)
            get_cache_stats
            ;;
        3)
            get_resource_usage
            ;;
        4)
            check_redis_status
            ;;
        5)
            show_recent_logs
            ;;
        6)
            performance_test
            ;;
        7)
            full_status_report
            ;;
        8)
            echo "Goodbye!"
            exit 0
            ;;
        *)
            echo -e "${RED}Invalid option. Please try again.${NC}"
            ;;
    esac
    
    echo ""
    read -p "Press Enter to continue..."
done
