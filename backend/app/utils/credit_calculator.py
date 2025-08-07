"""
积分计算工具模块

根据视频生成参数计算所需积分数量
"""

from typing import Dict, List, Optional, Any


class CreditCalculator:
    """积分计算器"""

    # 积分计算规则
    CREDIT_RULES = {
        # 经济配置 - 10积分 (512P 6秒)
        "economy": {
            "credits": 10,
            "configurations": [
                # MiniMax-Hailuo-02 经济配置 - 512P 6秒
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 6,
                    "resolution": "512P",
                },
            ],
        },
        # 轻量配置 - 15积分 (512P 10秒)
        "light": {
            "credits": 15,
            "configurations": [
                # MiniMax-Hailuo-02 轻量配置 - 512P 10秒
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 10,
                    "resolution": "512P",
                },
            ],
        },
        # 标准配置 - 30积分
        "standard": {
            "credits": 30,
            "configurations": [
                # T2V-01-Director 所有配置
                {
                    "model": "T2V-01-Director",
                    "duration": 6,
                    "resolution": "720p",
                },
                {
                    "model": "T2V-01-Director",
                    "duration": 10,
                    "resolution": "720p",
                },
                # I2V-01-Director 所有配置
                {
                    "model": "I2V-01-Director",
                    "duration": 6,
                    "resolution": "720p",
                },
                {
                    "model": "I2V-01-Director",
                    "duration": 10,
                    "resolution": "720p",
                },
                # I2V-01-live 所有配置
                {
                    "model": "I2V-01-live",
                    "duration": 6,
                    "resolution": "720p",
                },
                # MiniMax-Hailuo-02 标准配置
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 6,
                    "resolution": "768P",
                },
            ],
        },
        # 高级配置 - 60积分
        "premium": {
            "credits": 60,
            "configurations": [
                # MiniMax-Hailuo-02 高级配置
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 6,
                    "resolution": "1080P",
                },
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 10,
                    "resolution": "768P",
                },
            ],
        },
    }

    @classmethod
    def calculate_credits(
        cls,
        model: str,
        duration: int,
        resolution: str,
        camera_movements: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """
        计算视频生成所需积分

        Args:
            model: 模型名称
            duration: 视频时长(秒)
            resolution: 视频分辨率
            camera_movements: 运镜方式列表(暂不影响积分计算)

        Returns:
            积分计算结果
        """
        # 标准化分辨率格式
        normalized_resolution = cls._normalize_resolution(resolution)

        # 按优先级检查配置：经济 -> 轻量 -> 标准 -> 高级
        for tier_name in ["economy", "light", "standard", "premium"]:
            tier_config = cls.CREDIT_RULES[tier_name]
            for config in tier_config["configurations"]:
                if (
                    config["model"] == model
                    and config["duration"] == duration
                    and config["resolution"] == normalized_resolution
                ):
                    tier_names = {
                        "economy": "经济",
                        "light": "轻量",
                        "standard": "标准",
                        "premium": "高级"
                    }
                    return {
                        "credits": tier_config["credits"],
                        "tier": tier_name,
                        "config": config,
                        "description": (
                            f"{tier_names[tier_name]}配置: {model} {duration}秒 "
                            f"{normalized_resolution}"
                        ),
                    }

        # 如果没有找到匹配配置，使用标准积分
        return {
            "credits": cls.CREDIT_RULES["standard"]["credits"],
            "tier": "standard",
            "config": {
                "model": model,
                "duration": duration,
                "resolution": normalized_resolution,
            },
            "description": (
                f"默认配置: {model} {duration}秒 " f"{normalized_resolution}"
            ),
            "warning": (
                f"未找到配置 {model}/{duration}s/"
                f"{normalized_resolution} 的精确匹配，使用标准积分"
            ),
        }

    @classmethod
    def _normalize_resolution(cls, resolution: str) -> str:
        """
        标准化分辨率格式

        Args:
            resolution: 原始分辨率字符串

        Returns:
            标准化的分辨率字符串
        """
        # 移除空格并转为小写
        resolution = resolution.strip().lower()

        # 分辨率映射表
        resolution_map = {
            "512p": "512P",
            "512": "512P",
            "910x512": "512P",
            "720p": "720p",
            "720": "720p",
            "1280x720": "720p",
            "768p": "768P",
            "768": "768P",
            "1360x768": "768P",
            "1080p": "1080P",
            "1080": "1080P",
            "1920x1080": "1080P",
        }

        return resolution_map.get(resolution, resolution)

    @classmethod
    def validate_configuration(
        cls, model: str, duration: int, resolution: str
    ) -> Dict[str, Any]:
        """
        验证视频生成配置是否有效

        Args:
            model: 模型名称
            duration: 视频时长(秒)
            resolution: 视频分辨率

        Returns:
            验证结果
        """
        normalized_resolution = cls._normalize_resolution(resolution)

        # 模型验证 - 🔥 更新为官方支持的模型
        supported_models = [
            "MiniMax-Hailuo-02",
            "T2V-01-Director",
            "I2V-01-Director",
            "I2V-01-live",
        ]

        if model not in supported_models:
            return {
                "valid": False,
                "error": f"不支持的模型: {model}",
                "supported_models": supported_models,
            }

        # 时长验证
        if duration not in [6, 10]:
            return {
                "valid": False,
                "error": f"不支持的时长: {duration}秒，仅支持6秒或10秒",
            }

        # 分辨率验证
        supported_resolutions = ["512P", "720p", "768P", "1080P"]
        if normalized_resolution not in supported_resolutions:
            return {
                "valid": False,
                "error": f"不支持的分辨率: {normalized_resolution}",
                "supported_resolutions": supported_resolutions,
            }

        # 模型特定验证
        if model == "MiniMax-Hailuo-02":
            if duration == 6 and normalized_resolution not in [
                "512P",
                "768P",
                "1080P",
            ]:
                return {
                    "valid": False,
                    "error": "MiniMax-Hailuo-02 6秒时长支持512P、768P或1080P分辨率",
                }
            elif duration == 10 and normalized_resolution not in [
                "512P", "768P"
            ]:
                return {
                    "valid": False,
                    "error": "MiniMax-Hailuo-02 10秒时长支持512P或768P分辨率",
                }
        elif model in ["T2V-01-Director", "I2V-01-Director", "I2V-01-live"]:
            # 01系列模型限制
            if duration == 10 and model == "I2V-01-live":
                return {
                    "valid": False,
                    "error": "I2V-01-live模型仅支持6秒时长",
                }
            if normalized_resolution != "720p":
                return {
                    "valid": False,
                    "error": f"{model}模型仅支持720p分辨率",
                }

        return {
            "valid": True,
            "model": model,
            "duration": duration,
            "resolution": normalized_resolution,
        }

    @classmethod
    def get_all_configurations(cls) -> Dict[str, Any]:
        """
        获取所有支持的配置

        Returns:
            所有配置信息
        """
        return {
            "standard_configs": cls.CREDIT_RULES["standard"]["configurations"],
            "premium_configs": cls.CREDIT_RULES["premium"]["configurations"],
            "standard_credits": cls.CREDIT_RULES["standard"]["credits"],
            "premium_credits": cls.CREDIT_RULES["premium"]["credits"],
        }

    @classmethod
    def estimate_cost_for_batch(
        cls, tasks: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        批量估算任务成本

        Args:
            tasks: 任务列表，每个任务包含model、duration、resolution

        Returns:
            批量成本估算
        """
        total_credits = 0
        task_breakdown = []

        for i, task in enumerate(tasks):
            result = cls.calculate_credits(
                model=task.get("model", "MiniMax-Hailuo-02"),
                duration=task.get("duration", 6),
                resolution=task.get("resolution", "768P"),
            )

            task_breakdown.append(
                {
                    "task_index": i,
                    "credits": result["credits"],
                    "tier": result["tier"],
                    "description": result["description"],
                }
            )

            total_credits += result["credits"]

        return {
            "total_credits": total_credits,
            "task_count": len(tasks),
            "average_credits_per_task": (
                total_credits / len(tasks) if tasks else 0
            ),
            "task_breakdown": task_breakdown,
        }


# 创建全局实例
credit_calculator = CreditCalculator()
