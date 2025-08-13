import React from 'react';
import { Input, InputProps } from 'antd';
import { useResponsive } from '../../hooks/useResponsive';

export const MobileInput: React.FC<InputProps> = ({ 
  style, 
  className,
  ...props 
}) => {
  const { isMobile } = useResponsive();

  const mobileStyle = isMobile ? {
    height: 48,
    fontSize: 16,
    borderRadius: 8,
    padding: '12px 16px',
    ...style
  } : style;

  const mobileClassName = isMobile ? `mobile-input ${className || ''}` : className;

  return (
    <Input 
      {...props} 
      style={mobileStyle}
      className={mobileClassName}
    />
  );
};

export default MobileInput;
