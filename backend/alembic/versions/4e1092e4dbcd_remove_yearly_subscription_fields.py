"""Remove yearly subscription fields

Revision ID: 4e1092e4dbcd
Revises: 13e17f0cd731
Create Date: 2025-07-17 16:49:06.283492

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4e1092e4dbcd'
down_revision: Union[str, Sequence[str], None] = '13e17f0cd731'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # 删除subscription_plans表中的yearly相关字段
    op.drop_column('subscription_plans', 'price_yearly')
    op.drop_column('subscription_plans', 'original_price_yearly')
    op.drop_column('subscription_plans', 'credits_yearly')
    op.drop_column('subscription_plans', 'paypal_plan_id_yearly')


def downgrade() -> None:
    """Downgrade schema."""
    # 恢复subscription_plans表中的yearly相关字段
    op.add_column(
        'subscription_plans',
        sa.Column(
            'price_yearly',
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default='0'
        )
    )
    op.add_column(
        'subscription_plans',
        sa.Column(
            'original_price_yearly',
            sa.Numeric(precision=10, scale=2),
            nullable=True
        )
    )
    op.add_column(
        'subscription_plans',
        sa.Column(
            'credits_yearly',
            sa.Integer(),
            nullable=False,
            server_default='0'
        )
    )
    op.add_column(
        'subscription_plans',
        sa.Column(
            'paypal_plan_id_yearly',
            sa.String(length=255),
            nullable=True
        )
    )
