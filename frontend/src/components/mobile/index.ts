export { MobileButton } from './MobileButton';
export { MobileInput } from './MobileInput';
export { MobileCard } from './MobileCard';
export { default as MobileErrorBoundary, withMobileErrorBoundary, useMobileErrorHandler } from './MobileErrorBoundary';
export { MobileNetworkIndicator, NetworkStatusProvider, useNetworkStatus } from './MobileNetworkIndicator';

// 导入组件用于统一导出
import { MobileButton } from './MobileButton';
import { MobileInput } from './MobileInput';
import { MobileCard } from './MobileCard';
import MobileErrorBoundary from './MobileErrorBoundary';
import { MobileNetworkIndicator } from './MobileNetworkIndicator';

// 移动端组件库统一导出
export const MobileComponents = {
  MobileButton,
  MobileInput,
  MobileCard,
  MobileErrorBoundary,
  MobileNetworkIndicator,
} as const;
