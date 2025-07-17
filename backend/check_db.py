#!/usr/bin/env python3
"""检查数据库状态的脚本"""

import sys
import os
sys.path.append('/var/www/OrangeAI/backend')

from app.database import engine
from sqlalchemy import text

def check_database_status():
    try:
        with engine.connect() as conn:
            # 检查subscription_plans表是否存在
            result = conn.execute(text("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_name = 'subscription_plans'
            """))
            tables = result.fetchall()
            print('Tables found:', [row[0] for row in tables])
            
            if tables:
                # 检查subscription_plans表的所有列
                result = conn.execute(text("""
                    SELECT column_name, data_type, is_nullable 
                    FROM information_schema.columns 
                    WHERE table_name = 'subscription_plans' 
                    ORDER BY ordinal_position
                """))
                columns = result.fetchall()
                print('\nColumns in subscription_plans table:')
                for col in columns:
                    print(f'  {col[0]} ({col[1]}) - nullable: {col[2]}')
                
                # 特别检查yearly相关字段
                yearly_columns = [col for col in columns if 'yearly' in col[0]]
                print('\nYearly-related columns:')
                if yearly_columns:
                    for col in yearly_columns:
                        print(f'  {col[0]} ({col[1]}) - nullable: {col[2]}')
                else:
                    print('  No yearly columns found')
            
            # 检查alembic版本表
            result = conn.execute(text("""
                SELECT version_num 
                FROM alembic_version
            """))
            version = result.fetchone()
            print(f'\nCurrent alembic version: {version[0] if version else "None"}')
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_database_status()
