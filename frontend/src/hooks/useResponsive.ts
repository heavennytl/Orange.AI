import { useState, useEffect, useCallback } from 'react';

export const BREAKPOINTS = {
  xs: 0,     // 手机竖屏
  sm: 576,   // 手机横屏
  md: 768,   // 平板竖屏
  lg: 992,   // 平板横屏/小桌面
  xl: 1200,  // 桌面
  xxl: 1600  // 大桌面
} as const;

interface ResponsiveState {
  width: number;
  height: number;
  isMobile: boolean;      // < 768px
  isTablet: boolean;      // 768px - 991px
  isDesktop: boolean;     // >= 992px
  breakpoint: keyof typeof BREAKPOINTS;
}

export const useResponsive = (): ResponsiveState => {
  const [state, setState] = useState<ResponsiveState>(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const height = typeof window !== 'undefined' ? window.innerHeight : 800;

    return {
      width,
      height,
      isMobile: width < BREAKPOINTS.md,
      isTablet: width >= BREAKPOINTS.md && width < BREAKPOINTS.lg,
      isDesktop: width >= BREAKPOINTS.lg,
      breakpoint: getBreakpoint(width)
    };
  });

  const updateSize = useCallback(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;

    setState({
      width,
      height,
      isMobile: width < BREAKPOINTS.md,
      isTablet: width >= BREAKPOINTS.md && width < BREAKPOINTS.lg,
      isDesktop: width >= BREAKPOINTS.lg,
      breakpoint: getBreakpoint(width)
    });
  }, []);

  useEffect(() => {
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [updateSize]);

  return state;
};

function getBreakpoint(width: number): keyof typeof BREAKPOINTS {
  if (width < BREAKPOINTS.sm) return 'xs';
  if (width < BREAKPOINTS.md) return 'sm';
  if (width < BREAKPOINTS.lg) return 'md';
  if (width < BREAKPOINTS.xl) return 'lg';
  if (width < BREAKPOINTS.xxl) return 'xl';
  return 'xxl';
}
