# -*- coding: utf-8 -*-
"""
运镜方式常量定义

运镜功能说明：
- 运镜方式只是UI选择功能，选中的运镜作为提示词参数传递给MiniMax API
- 不需要复杂的业务逻辑，只需要将选中的运镜方式添加到prompt中
- 🔥 支持运镜的模型：MiniMax-Hailuo-02、T2V-01-Director、I2V-01-Director
- 注意：I2V-01-live模型不支持运镜功能
"""

from enum import Enum
from typing import Any, Dict, List


class CameraMovement(Enum):
    """运镜方式枚举"""

    # 左右移动
    LEFT_MOVE = "左移"
    RIGHT_MOVE = "右移"

    # 左右摇摆
    LEFT_SHAKE = "左摇"
    RIGHT_SHAKE = "右摇"

    # 推拉镜头
    PUSH_IN = "推进"
    PULL_OUT = "拉远"

    # 升降运动
    UP_MOVE = "上升"
    DOWN_MOVE = "下降"

    # 上下摇摆
    UP_SHAKE = "上摇"
    DOWN_SHAKE = "下摇"

    # 变焦控制
    ZOOM_IN = "变焦推近"
    ZOOM_OUT = "变焦拉远"

    # 其他效果
    SHAKE = "晃动"
    FOLLOW = "跟随"
    FIXED = "固定"


# 3x3网格布局定义（前端UI使用）
CAMERA_MOVEMENT_GRID = [
    [
        CameraMovement.LEFT_MOVE,
        CameraMovement.RIGHT_MOVE,
        CameraMovement.LEFT_SHAKE,
    ],
    [
        CameraMovement.RIGHT_SHAKE,
        CameraMovement.PUSH_IN,
        CameraMovement.PULL_OUT,
    ],
    [
        CameraMovement.UP_MOVE,
        CameraMovement.DOWN_MOVE,
        CameraMovement.UP_SHAKE,
    ],
    [
        CameraMovement.DOWN_SHAKE,
        CameraMovement.ZOOM_IN,
        CameraMovement.ZOOM_OUT,
    ],
    [CameraMovement.SHAKE, CameraMovement.FOLLOW, CameraMovement.FIXED],
]


# 支持运镜的模型列表
CAMERA_MOVEMENT_SUPPORTED_MODELS = [
    "MiniMax-Hailuo-02",
    "T2V-01-Director",
    "I2V-01-Director",
]


def get_all_camera_movements() -> List[str]:
    """获取所有运镜方式"""
    return [movement.value for movement in CameraMovement]


def is_model_support_camera_movement(model: str) -> bool:
    """检查模型是否支持运镜功能"""
    return model in CAMERA_MOVEMENT_SUPPORTED_MODELS


def format_camera_movements_for_prompt(movements: List[str]) -> str:
    """
    将选中的运镜方式格式化为提示词

    Args:
        movements: 选中的运镜方式列表（最多3个）

    Returns:
        格式化后的运镜提示词，例如：[左移,推进,变焦推近]
    """
    if not movements:
        return ""

    # 限制最多3个运镜方式
    movements = movements[:3]

    # 格式化为 [运镜1,运镜2,运镜3] 的形式
    return f"[{','.join(movements)}]"


def validate_camera_movements(movements: List[str]) -> Dict[str, Any]:
    """
    验证运镜方式选择

    Args:
        movements: 选中的运镜方式列表

    Returns:
        验证结果字典
    """
    result = {"valid": True, "errors": [], "warnings": []}

    # 检查是否超过3个
    if len(movements) > 3:
        result["valid"] = False
        result["errors"].append("最多只能选择3种运镜方式")

    # 检查是否是有效的运镜方式
    valid_movements = get_all_camera_movements()
    for movement in movements:
        if movement not in valid_movements:
            result["valid"] = False
            result["errors"].append(f"无效的运镜方式: {movement}")

    return result
