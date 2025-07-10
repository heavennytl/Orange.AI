#!/usr/bin/env python3
"""
简化版负载测试
提供更详细的负载测试场景，补充simple_load_test.py的功能
⚠️ 所有请求都应该被认证拦截，防止真实API调用
"""

import asyncio
import time
import logging
import pytest
import os
import sys
from datetime import datetime
import statistics
import random

# 添加项目路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))


# 🔥 关键修复：环境保护机制 - 防止在生产环境运行
def check_test_environment():
    """检查是否为测试环境"""
    if not (os.getenv("TESTING") == "true" or os.getenv("ENV") == "test"):
        print("❌ 错误：负载测试只能在测试环境中运行！")
        print("请设置环境变量：export TESTING=true")
        print("或者：export ENV=test")
        sys.exit(1)


# 在导入时就检查环境
check_test_environment()

try:
    import aiohttp

    HTTP_AVAILABLE = True
except ImportError:
    print("aiohttp未安装，跳过网络测试")
    HTTP_AVAILABLE = False
    aiohttp = None

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 🔥 关键修复：添加警告提示
logger.warning("🔒 性能测试环境保护已启用 - 所有请求都将被认证拦截")
logger.warning("📋 使用mock_token进行测试，预期返回401认证失败")


class LoadTestRunner:
    """负载测试运行器"""

    def __init__(self, base_url="http://localhost:8000"):
        self.base_url = base_url
        self.session = None
        self.auth_token = "mock_token"

        # 测试配置
        self.test_configs = [
            {
                "task_type": "text_to_video",
                "model": "MiniMax-Hailuo-02",
                "prompt": "一只可爱的猫在阳光下玩耍",
                "duration": 6,
                "resolution": "768P",
            },
            {
                "task_type": "text_to_video",
                "model": "T2V-01-Director",
                "prompt": "城市夜景，霓虹灯闪烁",
                "duration": 6,
                "resolution": "720P",
            },
        ]

    async def __aenter__(self):
        """异步上下文管理器入口"""
        if HTTP_AVAILABLE and aiohttp:
            self.session = aiohttp.ClientSession()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """异步上下文管理器出口"""
        if self.session:
            await self.session.close()

    async def make_request(self, endpoint, method="GET", data=None):
        """发送HTTP请求"""
        if not self.session:
            # 模拟响应
            await asyncio.sleep(random.uniform(0.01, 0.1))
            return {
                "status_code": 401,
                "response_time": random.uniform(0.01, 0.1),
                "error": "Could not validate credentials",
            }

        start_time = time.time()

        try:
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.auth_token}",
            }

            url = f"{self.base_url}{endpoint}"

            if method == "POST":
                async with self.session.post(
                    url, json=data, headers=headers
                ) as response:
                    end_time = time.time()
                    response_time = end_time - start_time

                    if response.status == 200:
                        result = await response.json()
                        return {
                            "status_code": response.status,
                            "response_time": response_time,
                            "data": result,
                        }
                    else:
                        error_text = await response.text()
                        return {
                            "status_code": response.status,
                            "response_time": response_time,
                            "error": error_text,
                        }
            else:
                async with self.session.get(url, headers=headers) as response:
                    end_time = time.time()
                    response_time = end_time - start_time

                    if response.status == 200:
                        result = await response.json()
                        return {
                            "status_code": response.status,
                            "response_time": response_time,
                            "data": result,
                        }
                    else:
                        error_text = await response.text()
                        return {
                            "status_code": response.status,
                            "response_time": response_time,
                            "error": error_text,
                        }

        except Exception as e:
            end_time = time.time()
            response_time = end_time - start_time
            return {
                "status_code": 0,
                "response_time": response_time,
                "error": str(e),
            }

    async def stress_test(self, concurrent_requests=10, duration_seconds=30):
        """压力测试 - 固定时间内的持续请求"""
        logger.info(
            f"开始压力测试: {concurrent_requests}并发请求，"
            f"持续{duration_seconds}秒"
        )

        test_end_time = time.time() + duration_seconds
        results = []

        async def worker():
            """工作协程"""
            local_results = []
            while time.time() < test_end_time:
                config = random.choice(self.test_configs)
                result = await self.make_request(
                    "/api/v1/videos/generate", "POST", config
                )
                result["timestamp"] = datetime.now().isoformat()
                local_results.append(result)

                # 短暂延迟避免过于密集
                await asyncio.sleep(0.1)

            return local_results

        # 启动并发工作协程
        start_time = time.time()
        tasks = [worker() for _ in range(concurrent_requests)]
        all_worker_results = await asyncio.gather(
            *tasks, return_exceptions=True
        )

        # 合并结果
        for worker_results in all_worker_results:
            if isinstance(worker_results, Exception):
                logger.error(f"工作协程异常: {worker_results}")
                continue
            if isinstance(worker_results, list):
                results.extend(worker_results)

        total_duration = time.time() - start_time

        return self._analyze_results(results, total_duration, "压力测试")

    async def burst_test(self, burst_size=50, burst_interval=5, burst_count=3):
        """突发测试 - 间歇性的大量并发请求"""
        logger.info(
            f"开始突发测试: {burst_count}轮突发，"
            f"每轮{burst_size}个请求，间隔{burst_interval}秒"
        )

        all_results = []

        for burst_num in range(burst_count):
            logger.info(f"执行第{burst_num + 1}轮突发请求")

            # 单轮突发请求
            async def single_request():
                config = random.choice(self.test_configs)
                result = await self.make_request(
                    "/api/v1/videos/generate", "POST", config
                )
                result["burst_num"] = burst_num
                result["timestamp"] = datetime.now().isoformat()
                return result

            start_time = time.time()
            tasks = [single_request() for _ in range(burst_size)]
            burst_results = await asyncio.gather(
                *tasks, return_exceptions=True
            )

            # 处理结果
            valid_results = []
            for result in burst_results:
                if isinstance(result, Exception):
                    logger.error(f"请求异常: {result}")
                    continue
                valid_results.append(result)

            all_results.extend(valid_results)

            # 等待下一轮突发
            if burst_num < burst_count - 1:
                await asyncio.sleep(burst_interval)

        total_duration = time.time() - start_time

        return self._analyze_results(all_results, total_duration, "突发测试")

    def _analyze_results(self, results, total_duration, test_type):
        """分析测试结果"""
        if not results:
            return {
                "test_type": test_type,
                "status": "no_results",
                "total_duration": total_duration,
            }

        # 统计成功和失败
        successful = [r for r in results if r.get("status_code") == 200]
        failed = [r for r in results if r.get("status_code") != 200]

        # 响应时间统计
        response_times = [r.get("response_time", 0) for r in results]

        # 状态码统计
        status_codes = {}
        for result in results:
            code = result.get("status_code", 0)
            status_codes[code] = status_codes.get(code, 0) + 1

        return {
            "test_type": test_type,
            "total_duration": total_duration,
            "total_requests": len(results),
            "successful_requests": len(successful),
            "failed_requests": len(failed),
            "success_rate": (
                len(successful) / len(results) * 100 if results else 0
            ),
            "requests_per_second": (
                len(results) / total_duration if total_duration > 0 else 0
            ),
            "response_time_stats": {
                "avg": (
                    statistics.mean(response_times) if response_times else 0
                ),
                "min": min(response_times) if response_times else 0,
                "max": max(response_times) if response_times else 0,
                "median": (
                    statistics.median(response_times) if response_times else 0
                ),
            },
            "status_code_distribution": status_codes,
            "errors": [r.get("error", "") for r in failed if r.get("error")],
        }

    def generate_report(self, results):
        """生成测试报告"""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        report = f"""
# 负载测试报告

## 测试时间
{timestamp}

## 测试类型
{results.get('test_type', '未知')}

## 基本统计
- 总测试时长: {results.get('total_duration', 0):.2f}秒
- 总请求数: {results.get('total_requests', 0)}
- 成功请求: {results.get('successful_requests', 0)}
- 失败请求: {results.get('failed_requests', 0)}
- 成功率: {results.get('success_rate', 0):.2f}%
- 请求速率: {results.get('requests_per_second', 0):.2f}请求/秒

## 响应时间统计
"""

        stats = results.get("response_time_stats", {})
        report += f"""
- 平均响应时间: {stats.get('avg', 0):.3f}秒
- 最小响应时间: {stats.get('min', 0):.3f}秒
- 最大响应时间: {stats.get('max', 0):.3f}秒
- 中位数响应时间: {stats.get('median', 0):.3f}秒

## 状态码分布
"""

        status_codes = results.get("status_code_distribution", {})
        for code, count in status_codes.items():
            report += f"- {code}: {count}次\n"

        errors = results.get("errors", [])
        if errors:
            report += "\n## 错误详情 (前5个)\n"
            for i, error in enumerate(errors[:5], 1):
                report += f"{i}. {error}\n"

        return report


# Pytest测试用例
@pytest.mark.performance
@pytest.mark.asyncio
async def test_stress_performance():
    """压力测试"""
    async with LoadTestRunner() as runner:
        results = await runner.stress_test(
            concurrent_requests=5, duration_seconds=10  # 缩短测试时间
        )

        # 基本断言
        assert results["total_requests"] > 0, "应该有发送的请求"
        assert results["total_duration"] > 0, "测试时长应大于0"

        logger.info(f"压力测试完成，成功率: {results['success_rate']:.2f}%")


@pytest.mark.performance
@pytest.mark.asyncio
async def test_burst_performance():
    """突发测试"""
    async with LoadTestRunner() as runner:
        results = await runner.burst_test(
            burst_size=10, burst_interval=2, burst_count=2  # 减少突发轮数
        )

        # 基本断言
        assert results["total_requests"] > 0, "应该有发送的请求"
        assert results["total_duration"] > 0, "测试时长应大于0"

        logger.info(f"突发测试完成，成功率: {results['success_rate']:.2f}%")


@pytest.mark.performance
@pytest.mark.asyncio
async def test_api_response_time():
    """API响应时间测试"""
    async with LoadTestRunner() as runner:
        # 单个请求测试
        result = await runner.make_request(
            "/api/v1/videos/generate", "POST", runner.test_configs[0]
        )

        # 断言
        assert result["response_time"] > 0, "响应时间应大于0"
        assert (
            result["response_time"] < 5.0
        ), f"单个请求响应时间应小于5秒，实际: {result['response_time']:.3f}秒"

        logger.info(f"API响应时间: {result['response_time']:.3f}秒")


async def main():
    """主测试函数"""
    logger.info("开始负载测试")

    async with LoadTestRunner() as runner:

        # 压力测试
        logger.info("=" * 50)
        logger.info("执行压力测试")
        stress_results = await runner.stress_test(
            concurrent_requests=10, duration_seconds=20
        )

        # 突发测试
        logger.info("=" * 50)
        logger.info("执行突发测试")
        burst_results = await runner.burst_test(
            burst_size=20, burst_interval=3, burst_count=3
        )

        # 生成报告
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        # 压力测试报告
        stress_report = runner.generate_report(stress_results)
        stress_file = f"stress_test_report_{timestamp}.md"
        with open(stress_file, "w", encoding="utf-8") as f:
            f.write(stress_report)

        # 突发测试报告
        burst_report = runner.generate_report(burst_results)
        burst_file = f"burst_test_report_{timestamp}.md"
        with open(burst_file, "w", encoding="utf-8") as f:
            f.write(burst_report)

        # 输出结果摘要
        logger.info("=" * 50)
        logger.info("测试完成摘要:")
        logger.info(f"压力测试成功率: {stress_results['success_rate']:.2f}%")
        logger.info(
            f"压力测试RPS: {stress_results['requests_per_second']:.2f}"
        )
        logger.info(f"突发测试成功率: {burst_results['success_rate']:.2f}%")
        logger.info(f"突发测试RPS: {burst_results['requests_per_second']:.2f}")
        logger.info(f"报告已保存: {stress_file}, {burst_file}")


if __name__ == "__main__":
    asyncio.run(main())
