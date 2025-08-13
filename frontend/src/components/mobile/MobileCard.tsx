import React from 'react';
import { Card, CardProps } from 'antd';
import { useResponsive } from '../../hooks/useResponsive';

export const MobileCard: React.FC<CardProps> = ({
  style,
  className,
  ...props
}) => {
  const { isMobile } = useResponsive();

  const mobileStyle = isMobile ? {
    borderRadius: 12,
    margin: '0 0 16px 0',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    ...style
  } : style;

  const mobileClassName = isMobile ? `mobile-card ${className || ''}` : className;

  return (
    <Card
      {...props}
      style={mobileStyle}
      className={mobileClassName}
      styles={isMobile ? {
        body: {
          padding: 16,
        }
      } : undefined}
    />
  );
};

export default MobileCard;
