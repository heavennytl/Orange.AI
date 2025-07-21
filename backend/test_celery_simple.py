#!/usr/bin/env python3
"""
简化的 Celery 测试文件 - 用于排查配置问题
"""

from celery import Celery

# 创建最简单的 Celery 应用
app = Celery('test_simple', broker='redis://localhost:6379/0')

# 最简单的配置
app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    result_backend='redis://localhost:6379/0',
)

@app.task
def simple_test():
    """最简单的测试任务"""
    return {"success": True, "message": "简单测试成功"}

if __name__ == '__main__':
    # 测试任务提交
    result = simple_test.delay()
    print(f"Task ID: {result.id}")
    print(f"Task state: {result.state}")
