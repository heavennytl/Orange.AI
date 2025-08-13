import React from 'react';
import { Button, ButtonProps } from 'antd';
import { useResponsive } from '../../hooks/useResponsive';

interface MobileButtonProps extends ButtonProps {
  touchFriendly?: boolean;
}

export const MobileButton: React.FC<MobileButtonProps> = ({
  touchFriendly = true,
  style,
  className,
  ...props
}) => {
  const { isMobile } = useResponsive();

  const mobileStyle = isMobile && touchFriendly ? {
    height: 48,
    fontSize: 16,
    fontWeight: 600,
    borderRadius: 8,
    padding: '0 24px',
    minWidth: 44,
    ...style
  } : style;

  const mobileClassName = isMobile ? `mobile-button ${className || ''}` : className;

  return (
    <Button 
      {...props} 
      style={mobileStyle}
      className={mobileClassName}
    />
  );
};

export default MobileButton;
