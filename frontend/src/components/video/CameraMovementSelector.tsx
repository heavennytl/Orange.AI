import React, { useState, useEffect } from 'react';
import { Card, Button, Typography, Row, Col, Tag, Tooltip } from 'antd';
import { CheckOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { 
  CameraMovement, 
  CAMERA_MOVEMENT_GRID, 
  CAMERA_MOVEMENT_ICONS,
  CAMERA_MOVEMENT_EN,
  formatCameraMovementsForPrompt,
  validateCameraMovements 
} from '../../constants/cameraMovements';

const { Title, Text } = Typography;

interface CameraMovementSelectorProps {
  selectedMovements: CameraMovement[];
  onSelectionChange: (movements: CameraMovement[]) => void;
  disabled?: boolean;
  modelSupported?: boolean;
  className?: string;
}

const CameraMovementSelector: React.FC<CameraMovementSelectorProps> = ({
  selectedMovements,
  onSelectionChange,
  disabled = false,
  modelSupported = true,
  className
}) => {
  const { t, i18n } = useTranslation();
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  // 验证选择的运镜方式
  useEffect(() => {
    const validation = validateCameraMovements(selectedMovements);
    setErrors(validation.errors);
    setWarnings(validation.warnings);
  }, [selectedMovements]);

  // 定义互斥的运镜组合 - 根据官方文档的9类运镜方式
  // 前6类是成对互斥的，后3类（晃动、跟随、固定）是独立的，不与其他运镜互斥
  const MUTUALLY_EXCLUSIVE_GROUPS = [
    [CameraMovement.LEFT_MOVE, CameraMovement.RIGHT_MOVE], // 左右移: 左移↔右移
    [CameraMovement.LEFT_SHAKE, CameraMovement.RIGHT_SHAKE], // 左右摇: 左摇↔右摇
    [CameraMovement.PUSH_IN, CameraMovement.PULL_OUT], // 推拉: 推进↔拉远
    [CameraMovement.UP_MOVE, CameraMovement.DOWN_MOVE], // 升降: 上升↔下降
    [CameraMovement.UP_SHAKE, CameraMovement.DOWN_SHAKE], // 上下摇: 上摇↔下摇
    [CameraMovement.ZOOM_IN, CameraMovement.ZOOM_OUT] // 变焦: 变焦推近↔变焦拉远
    // SHAKE、FOLLOW、FIXED 是独立类别，不放在互斥组中
  ];

  // 检查是否与已选择的运镜方式互斥
  const getConflictingMovement = (newMovement: CameraMovement): CameraMovement | null => {
    // 遍历所有互斥组
    for (const group of MUTUALLY_EXCLUSIVE_GROUPS) {
      // 如果新运镜在当前组中
      if (group.includes(newMovement)) {
        // 查找已选择的运镜中是否有与新运镜在同一互斥组的
        for (const selectedMovement of selectedMovements) {
          if (group.includes(selectedMovement) && selectedMovement !== newMovement) {
            return selectedMovement;
          }
        }
      }
    }
    return null;
  };

  // 处理运镜方式选择
  const handleMovementToggle = (movement: CameraMovement) => {
    if (disabled || !modelSupported) return;

    const isSelected = selectedMovements.includes(movement);
    let newMovements = [...selectedMovements];

    if (isSelected) {
      // 取消选择
      newMovements = newMovements.filter(m => m !== movement);
    } else {
      // 1. 优先处理互斥逻辑：如果与已选择的运镜互斥，先移除互斥的运镜
      const conflictingMovement = getConflictingMovement(movement);
      if (conflictingMovement) {
        newMovements = newMovements.filter(m => m !== conflictingMovement);
      }

      // 2. 处理队列逻辑：如果已达到3个运镜，移除最早选择的（FIFO）
      if (newMovements.length >= 3) {
        newMovements = newMovements.slice(1); // 移除第一个（最早选择的）
      }

      // 3. 添加新的运镜方式
      newMovements.push(movement);
    }

    onSelectionChange(newMovements);
  };

  // 清空所有选择
  const handleClearAll = () => {
    if (!disabled) {
      onSelectionChange([]);
    }
  };

  // 获取运镜方式显示名称
  const getMovementDisplayName = (movement: CameraMovement): string => {
    return i18n.language === 'en' ? CAMERA_MOVEMENT_EN[movement] : movement;
  };

  // 渲染运镜方式按钮
  const renderMovementButton = (movement: CameraMovement, index: number) => {
    const isSelected = selectedMovements.includes(movement);
    const selectionIndex = selectedMovements.indexOf(movement);
    const icon = CAMERA_MOVEMENT_ICONS[movement];
    const displayName = getMovementDisplayName(movement);
    
    // 检查是否与已选择的运镜方式互斥（仅用于提示）
    const conflictingMovement = getConflictingMovement(movement);
    const willReplace = !isSelected && conflictingMovement !== null;
    const willRemoveOldest = !isSelected && !conflictingMovement && selectedMovements.length >= 3;

    return (
      <Col span={8} key={movement}>
        <Tooltip 
          title={
            willReplace 
              ? `Will replace selected "${getMovementDisplayName(conflictingMovement!)}"` 
              : willRemoveOldest
                ? `Will remove the earliest selected "${getMovementDisplayName(selectedMovements[0])}" and add this movement`
                : displayName
          }
        >
          <Button
            type={isSelected ? "primary" : "default"}
            size="large"
            block
            disabled={disabled || !modelSupported}
            onClick={() => handleMovementToggle(movement)}
            style={{
              height: '80px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '8px',
              position: 'relative',
              borderColor: isSelected ? '#ff6b35' : willReplace ? '#faad14' : undefined,
              backgroundColor: isSelected ? '#ff6b35' : willReplace ? 'rgba(250, 173, 20, 0.1)' : undefined,
              transition: 'all 0.3s ease',
              boxShadow: isSelected ? '0 4px 12px rgba(255,107,53,0.3)' : undefined
            }}
            onMouseEnter={(e) => {
              if (!disabled && modelSupported) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
              }
            }}
            onMouseLeave={(e) => {
              if (!disabled && modelSupported) {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = isSelected ? '0 4px 12px rgba(255,107,53,0.3)' : 'none';
              }
            }}
          >
            {/* 运镜图标 */}
            <span style={{ fontSize: '24px', marginBottom: '4px' }}>
              {icon}
            </span>
            
            {/* 运镜名称 */}
            <Text 
              style={{ 
                fontSize: '12px', 
                color: isSelected ? 'white' : willReplace ? '#faad14' : undefined,
                textAlign: 'center',
                lineHeight: '14px'
              }}
            >
              {displayName}
            </Text>

            {/* 选择顺序标记 */}
            {isSelected && (
              <Tag
                color="success"
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  minWidth: '20px',
                  textAlign: 'center',
                  borderRadius: '10px'
                }}
              >
                {selectionIndex + 1}
              </Tag>
            )}

            {/* 选中图标 */}
            {isSelected && (
              <CheckOutlined
                style={{
                  position: 'absolute',
                  bottom: '4px',
                  right: '4px',
                  color: 'white',
                  fontSize: '12px'
                }}
              />
            )}
            
            {/* 替换提示图标 */}
            {willReplace && (
              <InfoCircleOutlined
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  color: '#faad14',
                  fontSize: '14px'
                }}
              />
            )}
          </Button>
        </Tooltip>
      </Col>
    );
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* 头部 */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        marginBottom: '20px',
        paddingBottom: '16px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Title level={4} style={{ margin: 0, color: 'white' }}>
            {t('workspace.cameraControl')}
          </Title>
          <Tooltip title={t('You can select up to 3 camera movements, which will affect the camera motion effects of the video')}>
            <InfoCircleOutlined style={{ color: '#8c8c8c' }} />
          </Tooltip>
        </div>
        
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <Text style={{ color: '#8c8c8c', fontSize: '14px' }}>
            Selected {selectedMovements.length}/3
          </Text>
          {selectedMovements.length > 0 && (
            <Button 
              size="small" 
              onClick={handleClearAll}
              disabled={disabled}
              style={{ 
                background: 'rgba(255, 140, 0, 0.1)',
                borderColor: '#FF8C00',
                color: '#FF8C00'
              }}
            >
              Clear All
            </Button>
          )}
        </div>
      </div>

      {/* 模型支持提示 */}
      {!modelSupported && (
        <div style={{ marginBottom: '16px' }}>
          <Tag color="warning">
            <InfoCircleOutlined style={{ marginRight: '4px' }} />
            Current model does not support camera movements
          </Tag>
        </div>
      )}

      {/* 运镜选择网格 */}
      <div style={{ 
        flex: 1,
        opacity: disabled || !modelSupported ? 0.5 : 1,
        overflowY: 'auto',
        paddingRight: '8px'
      }}>
        {CAMERA_MOVEMENT_GRID.map((row, rowIndex) => (
          <Row gutter={[12, 12]} key={rowIndex} style={{ marginBottom: '12px' }}>
            {row.map((movement, colIndex) => 
              renderMovementButton(movement, rowIndex * 3 + colIndex)
            )}
          </Row>
        ))}
      </div>

      {/* 选择预览 */}
      {selectedMovements.length > 0 && (
        <div style={{ 
          marginTop: '20px',
          padding: '16px', 
          backgroundColor: 'rgba(255, 140, 0, 0.05)', 
          borderRadius: '8px',
          border: '1px solid rgba(255, 140, 0, 0.2)'
        }}>
          <Text strong style={{ fontSize: '14px', marginBottom: '8px', display: 'block', color: 'white' }}>
            Camera Sequence:
          </Text>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
            {selectedMovements.map((movement, index) => (
              <Tag 
                key={movement}
                style={{ 
                  margin: '2px',
                  fontSize: '12px',
                  backgroundColor: '#FF8C00',
                  color: 'white',
                  border: 'none'
                }}
              >
                {index + 1}. {getMovementDisplayName(movement)}
              </Tag>
            ))}
          </div>
          
          <Text style={{ fontSize: '12px', color: '#cccccc' }}>
            {t('workspace.prompt')}: {formatCameraMovementsForPrompt(selectedMovements)}
            </Text>
        </div>
      )}

      {/* 错误和警告信息 */}
      {errors.length > 0 && (
        <div style={{ marginTop: '12px' }}>
          {errors.map((error, index) => (
            <Tag color="error" key={index} style={{ marginBottom: '4px' }}>
              {error}
            </Tag>
          ))}
        </div>
      )}

      {warnings.length > 0 && (
        <div style={{ marginTop: '8px' }}>
          {warnings.map((warning, index) => (
            <Tag color="warning" key={index} style={{ marginBottom: '4px' }}>
              {warning}
            </Tag>
          ))}
        </div>
      )}
    </div>
  );
};

export default CameraMovementSelector;
