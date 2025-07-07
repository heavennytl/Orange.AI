#!/usr/bin/env python3
"""
简化版数据库性能测试
避免复杂的类型检查问题，专注于核心功能测试
"""

import time
import logging
import pytest
import os
import sys
from datetime import datetime

# 添加项目路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

# 尝试导入数据库相关模块
try:
    import redis
    from sqlalchemy import create_engine, text

    DB_AVAILABLE = True
except ImportError:
    print("数据库模块未安装，跳过数据库测试")
    DB_AVAILABLE = False
    redis = None

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class SimpleDatabaseTest:
    """简化的数据库性能测试类"""

    def __init__(self):
        self.db_url = os.getenv(
            "DATABASE_URL",
            "postgresql://orangeai:orangeai123@localhost:5432/orangeai",
        )
        self.redis_host = os.getenv("REDIS_HOST", "localhost")
        self.redis_port = int(os.getenv("REDIS_PORT", "6379"))
        self.redis_db = int(os.getenv("REDIS_DB", "0"))

        self.db_engine = None
        self.redis_client = None

    def setup_connections(self):
        """设置数据库连接"""
        try:
            if DB_AVAILABLE:
                # PostgreSQL连接
                self.db_engine = create_engine(self.db_url)
                logger.info("PostgreSQL连接已建立")

                # Redis连接
                if redis:
                    self.redis_client = redis.Redis(
                        host=self.redis_host,
                        port=self.redis_port,
                        db=self.redis_db,
                        decode_responses=True,
                    )
                    # 测试Redis连接
                    self.redis_client.ping()
                    logger.info("Redis连接已建立")

        except Exception as e:
            logger.warning(f"数据库连接失败: {e}")
            self.db_engine = None
            self.redis_client = None

    def cleanup_connections(self):
        """清理数据库连接"""
        if self.db_engine:
            self.db_engine.dispose()
        if self.redis_client:
            self.redis_client.close()

    def test_postgresql_query_performance(self):
        """测试PostgreSQL查询性能"""
        if not self.db_engine:
            return {"status": "skipped", "reason": "数据库连接不可用"}

        results = []

        # 测试查询
        test_queries = [
            "SELECT 1",
            "SELECT COUNT(*) FROM users",
            "SELECT COUNT(*) FROM video_tasks",
        ]

        for query in test_queries:
            try:
                start_time = time.time()
                with self.db_engine.connect() as conn:
                    result = conn.execute(text(query))
                    # 获取结果
                    rows = result.fetchall()
                end_time = time.time()

                query_time = end_time - start_time
                results.append(
                    {
                        "query": query,
                        "execution_time": query_time,
                        "status": "success",
                        "row_count": len(rows),
                    }
                )

            except Exception as e:
                results.append(
                    {
                        "query": query,
                        "execution_time": 0,
                        "status": "error",
                        "error": str(e),
                    }
                )

        return {
            "status": "completed",
            "results": results,
            "avg_query_time": sum(
                r["execution_time"]
                for r in results
                if r["status"] == "success"
            )
            / max(1, sum(1 for r in results if r["status"] == "success")),
        }

    def test_redis_performance(self):
        """测试Redis性能"""
        if not self.redis_client:
            return {"status": "skipped", "reason": "Redis连接不可用"}

        # 清理测试数据
        test_key_prefix = "perf_test_"

        try:
            # 写入测试
            write_times = []
            for i in range(10):
                start_time = time.time()
                self.redis_client.set(f"{test_key_prefix}{i}", f"value_{i}")
                end_time = time.time()
                write_times.append(end_time - start_time)

            # 读取测试
            read_times = []
            for i in range(10):
                start_time = time.time()
                _ = self.redis_client.get(f"{test_key_prefix}{i}")
                end_time = time.time()
                read_times.append(end_time - start_time)

            # 清理测试数据
            for i in range(10):
                self.redis_client.delete(f"{test_key_prefix}{i}")

            avg_write_time = sum(write_times) / len(write_times)
            avg_read_time = sum(read_times) / len(read_times)

            return {
                "status": "completed",
                "avg_write_time": avg_write_time,
                "avg_read_time": avg_read_time,
                "total_operations": 20,
                "write_ops_per_sec": (
                    1 / avg_write_time if avg_write_time > 0 else 0
                ),
                "read_ops_per_sec": (
                    1 / avg_read_time if avg_read_time > 0 else 0
                ),
            }

        except Exception as e:
            return {"status": "error", "error": str(e)}

    def run_all_tests(self):
        """运行所有数据库性能测试"""
        logger.info("开始数据库性能测试")

        self.setup_connections()

        try:
            # PostgreSQL测试
            pg_results = self.test_postgresql_query_performance()

            # Redis测试
            redis_results = self.test_redis_performance()

            return {
                "timestamp": datetime.now().isoformat(),
                "postgresql": pg_results,
                "redis": redis_results,
            }

        finally:
            self.cleanup_connections()

    def generate_report(self, results):
        """生成测试报告"""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        report = f"""
# 数据库性能测试报告

## 测试时间
{timestamp}

## PostgreSQL测试结果
"""

        pg_results = results.get("postgresql", {})
        if pg_results.get("status") == "completed":
            report += f"""
- 状态: 测试完成
- 平均查询时间: {pg_results.get('avg_query_time', 0):.4f}秒
- 测试查询数: {len(pg_results.get('results', []))}个

### 查询详情
"""
            for result in pg_results.get("results", []):
                status = result.get("status", "unknown")
                query = result.get("query", "")
                exec_time = result.get("execution_time", 0)
                report += f"- {query}: {exec_time:.4f}秒 ({status})\n"
        else:
            reason = pg_results.get("reason", "未知原因")
            report += f"- 状态: 跳过 ({reason})\n"

        report += "\n## Redis测试结果\n"

        redis_results = results.get("redis", {})
        if redis_results.get("status") == "completed":
            report += f"""
- 状态: 测试完成
- 平均写入时间: {redis_results.get('avg_write_time', 0):.4f}秒
- 平均读取时间: {redis_results.get('avg_read_time', 0):.4f}秒
- 写入操作/秒: {redis_results.get('write_ops_per_sec', 0):.2f}
- 读取操作/秒: {redis_results.get('read_ops_per_sec', 0):.2f}
"""
        else:
            reason = redis_results.get("reason", "未知原因")
            report += f"- 状态: 跳过 ({reason})\n"

        return report


# Pytest测试用例
@pytest.mark.performance
def test_database_connection():
    """测试数据库连接"""
    if not DB_AVAILABLE:
        pytest.skip("数据库模块不可用")

    test_client = SimpleDatabaseTest()
    test_client.setup_connections()

    try:
        # 基本连接测试
        assert (
            test_client.db_engine is not None
            or test_client.redis_client is not None
        ), "至少一个数据库连接应该可用"
        logger.info("数据库连接测试通过")

    finally:
        test_client.cleanup_connections()


@pytest.mark.performance
def test_database_performance():
    """测试数据库性能"""
    if not DB_AVAILABLE:
        pytest.skip("数据库模块不可用")

    test_client = SimpleDatabaseTest()
    results = test_client.run_all_tests()

    # 基本断言
    assert "postgresql" in results, "应该包含PostgreSQL测试结果"
    assert "redis" in results, "应该包含Redis测试结果"

    # 如果PostgreSQL可用，检查性能
    pg_results = results.get("postgresql", {})
    if pg_results.get("status") == "completed":
        avg_time = pg_results.get("avg_query_time", 0)
        assert (
            avg_time < 2.0
        ), f"PostgreSQL平均查询时间应小于2秒，实际: {avg_time:.4f}秒"

    # 如果Redis可用，检查性能
    redis_results = results.get("redis", {})
    if redis_results.get("status") == "completed":
        write_time = redis_results.get("avg_write_time", 0)
        read_time = redis_results.get("avg_read_time", 0)
        assert (
            write_time < 0.1
        ), f"Redis写入时间应小于0.1秒，实际: {write_time:.4f}秒"
        assert (
            read_time < 0.1
        ), f"Redis读取时间应小于0.1秒，实际: {read_time:.4f}秒"

    logger.info("数据库性能测试通过")


def main():
    """主测试函数"""
    logger.info("开始数据库性能测试")

    test_client = SimpleDatabaseTest()
    results = test_client.run_all_tests()

    # 生成报告
    report = test_client.generate_report(results)

    # 保存报告
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    report_file = f"database_perf_report_{timestamp}.md"

    with open(report_file, "w", encoding="utf-8") as f:
        f.write(report)

    # 输出结果
    logger.info("数据库测试完成!")

    pg_results = results.get("postgresql", {})
    if pg_results.get("status") == "completed":
        logger.info(
            f"PostgreSQL平均查询时间: "
            f"{pg_results.get('avg_query_time', 0):.4f}秒"
        )

    redis_results = results.get("redis", {})
    if redis_results.get("status") == "completed":
        avg_write = redis_results.get("avg_write_time", 0)
        avg_read = redis_results.get("avg_read_time", 0)
        avg_total = (avg_write + avg_read) / 2
        logger.info(f"Redis平均读写时间: {avg_total:.4f}秒")

    logger.info(f"报告已保存: {report_file}")


if __name__ == "__main__":
    main()
