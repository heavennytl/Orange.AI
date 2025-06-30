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

  // 处理运镜方式选择
  const handleMovementToggle = (movement: CameraMovement) => {
    if (disabled) return;

    const currentIndex = selectedMovements.indexOf(movement);
    let newSelection: CameraMovement[];

    if (currentIndex > -1) {
      // 取消选择
      newSelection = selectedMovements.filter(m => m !== movement);
    } else {
      // 添加选择
      if (selectedMovements.length >= 3) {
        // 已达到最大选择数，替换第一个
        newSelection = [movement, ...selectedMovements.slice(0, 2)];
      } else {
        newSelection = [...selectedMovements, movement];
      }
    }

    onSelectionChange(newSelection);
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

    return (
      <Col span={8} key={movement}>
        <Tooltip title={displayName}>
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
              borderColor: isSelected ? '#ff6b35' : undefined,
              backgroundColor: isSelected ? '#ff6b35' : undefined,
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
                color: isSelected ? 'white' : undefined,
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
          </Button>
        </Tooltip>
      </Col>
    );
  };

  return (
    <Card 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Title level={5} style={{ margin: 0 }}>
            {t('运镜控制')}
          </Title>
          <Tooltip title={t('最多可选择3种运镜方式，选择后将影响视频的镜头运动效果')}>
            <InfoCircleOutlined style={{ color: '#8c8c8c' }} />
          </Tooltip>
        </div>
      }
      size="small"
      className={className}
      style={{ marginBottom: '16px' }}
      extra={
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {t('已选择')}: {selectedMovements.length}/3
          </Text>
          {selectedMovements.length > 0 && (
            <Button 
              size="small" 
              onClick={handleClearAll}
              disabled={disabled}
            >
              {t('清空')}
            </Button>
          )}
        </div>
      }
    >
      {/* 模型支持提示 */}
      {!modelSupported && (
        <div style={{ marginBottom: '16px' }}>
          <Tag color="warning">
            <InfoCircleOutlined style={{ marginRight: '4px' }} />
            {t('当前模型不支持运镜功能')}
          </Tag>
        </div>
      )}

      {/* 运镜选择网格 */}
      <div style={{ opacity: disabled || !modelSupported ? 0.5 : 1 }}>
        {CAMERA_MOVEMENT_GRID.map((row, rowIndex) => (
          <Row gutter={[8, 8]} key={rowIndex} style={{ marginBottom: '8px' }}>
            {row.map((movement, colIndex) => 
              renderMovementButton(movement, rowIndex * 3 + colIndex)
            )}
          </Row>
        ))}
      </div>

      {/* 选择预览 */}
      {selectedMovements.length > 0 && (
        <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px' }}>
          <Text strong style={{ fontSize: '12px', marginBottom: '4px', display: 'block' }}>
            {t('运镜序列')}:
          </Text>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {selectedMovements.map((movement, index) => (
              <Tag 
                key={movement}
                color="processing"
                style={{ margin: '2px', fontSize: '12px' }}
              >
                {index + 1}. {getMovementDisplayName(movement)}
              </Tag>
            ))}
          </div>
          
          {/* 格式化提示词预览 */}
          <div style={{ marginTop: '8px' }}>
            <Text type="secondary" style={{ fontSize: '11px' }}>
              {t('提示词')}: {formatCameraMovementsForPrompt(selectedMovements)}
            </Text>
          </div>
        </div>
      )}

      {/* 错误和警告信息 */}
      {errors.length > 0 && (
        <div style={{ marginTop: '8px' }}>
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


    </Card>
  );
};

export default CameraMovementSelector;
