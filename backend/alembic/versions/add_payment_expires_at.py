"""添加支付过期时间字段

Revision ID: add_payment_expires_at
Revises: 
Create Date: 2025-01-30 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_payment_expires_at'
down_revision = '4e1092e4dbcd'  # 上一个迁移的ID
branch_labels = None
depends_on = None


def upgrade():
    """添加支付过期时间字段"""
    # 添加expires_at字段
    op.add_column('payments', sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True))
    
    # 添加索引以提高查询性能
    op.create_index('idx_payments_status_expires', 'payments', ['status', 'expires_at'])
    
    # 为现有的PENDING支付设置过期时间（当前时间+30分钟）
    op.execute("""
        UPDATE payments
        SET expires_at = created_at + INTERVAL '30 minutes'
        WHERE status = 'PENDING' AND expires_at IS NULL
    """)


def downgrade():
    """回滚支付过期时间字段"""
    # 删除索引
    op.drop_index('idx_payments_status_expires', table_name='payments')
    
    # 删除字段
    op.drop_column('payments', 'expires_at')
