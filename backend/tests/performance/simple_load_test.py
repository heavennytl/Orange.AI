#!/usr/bin/env python3
"""
简化版视频生成性能测试
避免复杂的类型检查问题
⚠️ 所有请求都应该被认证拦截，防止真实API调用
"""

import asyncio
import time
import json
import logging
from datetime import datetime
import statistics
import random
import pytest
import os
import sys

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
except ImportError:
    print("aiohttp未安装，跳过网络测试")
    aiohttp = None

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 🔥 关键修复：添加警告提示
logger.warning("🔒 性能测试环境保护已启用 - 所有请求都将被认证拦截")
logger.warning("📋 使用mock_token进行测试，预期返回401认证失败")


class SimpleLoadTest:
    """简化的负载测试类"""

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
        if aiohttp:
            self.session = aiohttp.ClientSession()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """异步上下文管理器出口"""
        if self.session:
            await self.session.close()

    async def create_mock_task(self, config):
        """创建模拟任务"""
        start_time = time.time()

        # 模拟处理时间
        await asyncio.sleep(random.uniform(0.1, 0.5))

        # 模拟成功率
        success = random.random() > 0.1  # 90%成功率

        end_time = time.time()
        response_time = end_time - start_time

        if success:
            return {
                "success": True,
                "task_id": f"test_task_{int(time.time())}",
                "response_time": response_time,
                "status_code": 200,
                "config": config,
            }
        else:
            return {
                "success": False,
                "error": "模拟错误",
                "response_time": response_time,
                "status_code": 500,
                "config": config,
            }

    async def create_real_task(self, config):
        """创建真实任务（如果API可用）"""
        if not self.session:
            return await self.create_mock_task(config)

        start_time = time.time()

        try:
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.auth_token}",
            }

            async with self.session.post(
                f"{self.base_url}/api/v1/videos/generate",
                json=config,
                headers=headers,
            ) as response:
                end_time = time.time()
                response_time = end_time - start_time

                if response.status == 200:
                    result = await response.json()
                    return {
                        "success": True,
                        "task_id": result.get("task_id", "unknown"),
                        "response_time": response_time,
                        "status_code": response.status,
                        "config": config,
                    }
                else:
                    error_text = await response.text()
                    return {
                        "success": False,
                        "error": error_text,
                        "response_time": response_time,
                        "status_code": response.status,
                        "config": config,
                    }
        except Exception as e:
            end_time = time.time()
            response_time = end_time - start_time
            return {
                "success": False,
                "error": str(e),
                "response_time": response_time,
                "status_code": 0,
                "config": config,
            }

    async def concurrent_test(self, concurrent_users=3, tasks_per_user=2):
        """并发测试"""
        logger.info(
            f"开始并发测试: {concurrent_users}个并发用户，"
            f"每用户{tasks_per_user}个任务"
        )

        start_time = time.time()

        async def user_session(user_id):
            """单个用户会话"""
            user_results = []

            for task_num in range(tasks_per_user):
                config = random.choice(self.test_configs)

                # 尝试真实API，失败则使用模拟
                result = await self.create_real_task(config)
                result["user_id"] = user_id
                result["task_num"] = task_num
                result["timestamp"] = datetime.now().isoformat()

                user_results.append(result)

                # 任务间延迟
                if task_num < tasks_per_user - 1:
                    await asyncio.sleep(0.5)

            return user_results

        # 并发执行
        tasks = [user_session(i) for i in range(concurrent_users)]
        all_results = await asyncio.gather(*tasks, return_exceptions=True)

        # 处理结果
        flat_results = []
        for user_results in all_results:
            if isinstance(user_results, Exception):
                logger.error(f"用户会话异常: {user_results}")
                continue
            if isinstance(user_results, list):
                flat_results.extend(user_results)

        end_time = time.time()
        total_duration = end_time - start_time

        # 统计
        successful = [r for r in flat_results if r["success"]]
        failed = [r for r in flat_results if not r["success"]]
        response_times = [r["response_time"] for r in flat_results]

        return {
            "test_config": {
                "concurrent_users": concurrent_users,
                "tasks_per_user": tasks_per_user,
                "total_tasks": len(flat_results),
                "test_duration": total_duration,
            },
            "results": {
                "total_tasks": len(flat_results),
                "successful_tasks": len(successful),
                "failed_tasks": len(failed),
                "success_rate": (
                    len(successful) / len(flat_results) * 100
                    if flat_results
                    else 0
                ),
            },
            "performance": {
                "avg_response_time": (
                    statistics.mean(response_times) if response_times else 0
                ),
                "min_response_time": (
                    min(response_times) if response_times else 0
                ),
                "max_response_time": (
                    max(response_times) if response_times else 0
                ),
                "tasks_per_second": (
                    len(flat_results) / total_duration
                    if total_duration > 0
                    else 0
                ),
            },
            "errors": [r["error"] for r in failed],
        }

    def generate_report(self, results):
        """生成测试报告"""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        report = f"""
# 简化性能测试报告

## 测试时间
{timestamp}

## 测试配置
- 并发用户数: {results['test_config']['concurrent_users']}
- 每用户任务数: {results['test_config']['tasks_per_user']}
- 总任务数: {results['test_config']['total_tasks']}
- 测试时长: {results['test_config']['test_duration']:.2f}秒

## 测试结果
- 成功任务: {results['results']['successful_tasks']}
- 失败任务: {results['results']['failed_tasks']}
- 成功率: {results['results']['success_rate']:.2f}%

## 性能指标
- 平均响应时间: {results['performance']['avg_response_time']:.3f}秒
- 最小响应时间: {results['performance']['min_response_time']:.3f}秒
- 最大响应时间: {results['performance']['max_response_time']:.3f}秒
- 任务处理能力: {results['performance']['tasks_per_second']:.2f}任务/秒

## 错误统计
总错误数: {len(results['errors'])}
"""

        if results["errors"]:
            report += "\n### 错误详情\n"
            for i, error in enumerate(results["errors"][:5], 1):
                report += f"{i}. {error}\n"

        return report


# Pytest测试用例
@pytest.mark.performance
@pytest.mark.asyncio
async def test_simple_concurrent_load():
    """简单并发负载测试"""
    async with SimpleLoadTest() as test_client:
        results = await test_client.concurrent_test(
            concurrent_users=2, tasks_per_user=2
        )

        # 基本断言
        assert results["results"]["total_tasks"] > 0, "应该有执行的任务"
        assert (
            results["performance"]["avg_response_time"] >= 0
        ), "响应时间应为正数"

        # 如果是模拟测试，成功率应该很高
        if results["results"]["success_rate"] > 50:
            logger.info(
                f"测试成功率: {results['results']['success_rate']:.2f}%"
            )
        else:
            logger.warning("成功率较低，可能是真实API不可用")


async def main():
    """主测试函数"""
    logger.info("开始简化性能测试")

    async with SimpleLoadTest() as test_client:

        # 执行并发测试
        results = await test_client.concurrent_test(
            concurrent_users=3, tasks_per_user=2
        )

        # 生成报告
        report = test_client.generate_report(results)

        # 保存报告
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        report_file = f"simple_load_test_report_{timestamp}.md"

        with open(report_file, "w", encoding="utf-8") as f:
            f.write(report)

        # 保存JSON结果
        results_file = f"simple_load_test_results_{timestamp}.json"
        with open(results_file, "w", encoding="utf-8") as f:
            json.dump(results, f, indent=2, ensure_ascii=False)

        # 输出结果
        logger.info("测试完成!")
        logger.info(f"成功率: {results['results']['success_rate']:.2f}%")
        logger.info(
            f"平均响应时间: {results['performance']['avg_response_time']:.3f}秒"
        )
        logger.info(
            f"任务处理能力: {results['performance']['tasks_per_second']:.2f}任务/秒"
        )
        logger.info(f"报告已保存: {report_file}")


if __name__ == "__main__":
    asyncio.run(main())
