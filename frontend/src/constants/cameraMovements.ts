/**
 * 运镜方式常量定义
 * 
 * 运镜功能说明：
 * - 运镜方式只是UI选择功能，选中的运镜作为提示词参数传递给MiniMax API
 * - 不需要复杂的业务逻辑，只需要将选中的运镜方式添加到prompt中
 * - 🔥 支持运镜的模型：MiniMax-Hailuo-02、T2V-01-Director、I2V-01-Director
 * - 注意：I2V-01-live模型不支持运镜功能
 */

export enum CameraMovement {
  // 左右移动
  LEFT_MOVE = "左移",
  RIGHT_MOVE = "右移",
  
  // 左右摇摆  
  LEFT_SHAKE = "左摇",
  RIGHT_SHAKE = "右摇",
  
  // 推拉镜头
  PUSH_IN = "推进",
  PULL_OUT = "拉远",
  
  // 升降运动
  UP_MOVE = "上升",
  DOWN_MOVE = "下降",
  
  // 上下摇摆
  UP_SHAKE = "上摇",
  DOWN_SHAKE = "下摇",
  
  // 变焦控制
  ZOOM_IN = "变焦推近",
  ZOOM_OUT = "变焦拉远",
  
  // 其他效果
  SHAKE = "晃动",
  FOLLOW = "跟随",
  FIXED = "固定"
}

// 运镜方式的英文描述（国际化支持）
export const CAMERA_MOVEMENT_EN: Record<CameraMovement, string> = {
  [CameraMovement.LEFT_MOVE]: "Move Left",
  [CameraMovement.RIGHT_MOVE]: "Move Right", 
  [CameraMovement.LEFT_SHAKE]: "Pan Left",
  [CameraMovement.RIGHT_SHAKE]: "Pan Right",
  [CameraMovement.PUSH_IN]: "Push In",
  [CameraMovement.PULL_OUT]: "Pull Out",
  [CameraMovement.UP_MOVE]: "Move Up",
  [CameraMovement.DOWN_MOVE]: "Move Down",
  [CameraMovement.UP_SHAKE]: "Tilt Up",
  [CameraMovement.DOWN_SHAKE]: "Tilt Down",
  [CameraMovement.ZOOM_IN]: "Zoom In",
  [CameraMovement.ZOOM_OUT]: "Zoom Out",
  [CameraMovement.SHAKE]: "Shake",
  [CameraMovement.FOLLOW]: "Follow",
  [CameraMovement.FIXED]: "Fixed"
}

// 3x3网格布局定义（UI使用）
export const CAMERA_MOVEMENT_GRID: CameraMovement[][] = [
  [CameraMovement.LEFT_MOVE, CameraMovement.RIGHT_MOVE, CameraMovement.LEFT_SHAKE],
  [CameraMovement.RIGHT_SHAKE, CameraMovement.PUSH_IN, CameraMovement.PULL_OUT],
  [CameraMovement.UP_MOVE, CameraMovement.DOWN_MOVE, CameraMovement.UP_SHAKE],
  [CameraMovement.DOWN_SHAKE, CameraMovement.ZOOM_IN, CameraMovement.ZOOM_OUT],
  [CameraMovement.SHAKE, CameraMovement.FOLLOW, CameraMovement.FIXED]
]

// 支持运镜的模型列表
export const CAMERA_MOVEMENT_SUPPORTED_MODELS = [
  "MiniMax-Hailuo-02",
  "T2V-01-Director",
  "I2V-01-Director"
]

// 运镜方式图标映射（可选，UI美化用）
export const CAMERA_MOVEMENT_ICONS: Record<CameraMovement, string> = {
  [CameraMovement.LEFT_MOVE]: "←",
  [CameraMovement.RIGHT_MOVE]: "→",
  [CameraMovement.LEFT_SHAKE]: "↶",
  [CameraMovement.RIGHT_SHAKE]: "↷",
  [CameraMovement.PUSH_IN]: "⇒",
  [CameraMovement.PULL_OUT]: "⇐",
  [CameraMovement.UP_MOVE]: "↑",
  [CameraMovement.DOWN_MOVE]: "↓",
  [CameraMovement.UP_SHAKE]: "⤴",
  [CameraMovement.DOWN_SHAKE]: "⤵",
  [CameraMovement.ZOOM_IN]: "🔍+",
  [CameraMovement.ZOOM_OUT]: "🔍-",
  [CameraMovement.SHAKE]: "📳",
  [CameraMovement.FOLLOW]: "👁",
  [CameraMovement.FIXED]: "📍"
}

/**
 * 获取所有运镜方式
 */
export const getAllCameraMovements = (): CameraMovement[] => {
  return Object.values(CameraMovement)
}

/**
 * 检查模型是否支持运镜功能
 */
export const isModelSupportCameraMovement = (model: string): boolean => {
  return CAMERA_MOVEMENT_SUPPORTED_MODELS.includes(model)
}

/**
 * 将选中的运镜方式格式化为提示词
 * @param movements 选中的运镜方式数组
 * @param language 当前语言 ('en' | 'zh')
 */
export const formatCameraMovementsForPrompt = (movements: CameraMovement[], language: string = 'zh'): string => {
  if (!movements || movements.length === 0) {
    return ""
  }

  // 限制最多3个运镜方式
  const limitedMovements = movements.slice(0, 3)

  // 根据语言选择对应的运镜方式名称
  const movementNames = limitedMovements.map(movement => {
    return language === 'en' ? CAMERA_MOVEMENT_EN[movement] : movement
  })

  // 格式化为 [运镜1,运镜2,运镜3] 的形式
  return `[${movementNames.join(',')}]`
}

/**
 * 验证运镜方式选择
 */
export const validateCameraMovements = (movements: CameraMovement[]): {
  valid: boolean
  errors: string[]
  warnings: string[]
} => {
  const result = {
    valid: true,
    errors: [] as string[],
    warnings: [] as string[]
  }
  
  // 检查是否超过3个
  if (movements.length > 3) {
    result.valid = false
    result.errors.push("最多只能选择3种运镜方式")
  }
  
  // 检查是否是有效的运镜方式
  const validMovements = getAllCameraMovements()
  for (const movement of movements) {
    if (!validMovements.includes(movement)) {
      result.valid = false
      result.errors.push(`无效的运镜方式: ${movement}`)
    }
  }
  
  return result
}
