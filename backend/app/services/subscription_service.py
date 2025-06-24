"""
订阅服务
"""

from sqlalchemy.orm import Session


class SubscriptionService:
    """订阅服务类"""

    def __init__(self, db: Session):
        self.db = db

    def _create_free_subscription(self, user_id: int):
        """为新用户创建免费订阅"""
        # TODO: 实现订阅逻辑
        print(f"为用户 {user_id} 创建免费订阅")
        pass
