import { useState, useEffect, useCallback } from 'react';
import { useResponsive } from './useResponsive';

interface NetworkInfo {
  online: boolean;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

interface DeviceInfo {
  isLowEndDevice: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

interface MobileOptimization {
  network: NetworkInfo;
  device: DeviceInfo;
  shouldReduceAnimations: boolean;
  shouldOptimizeImages: boolean;
  shouldLazyLoad: boolean;
}

export const useMobileOptimization = (): MobileOptimization => {
  const { isMobile } = useResponsive();
  const [network, setNetwork] = useState<NetworkInfo>({
    online: navigator.onLine
  });
  const [device, setDevice] = useState<DeviceInfo>({
    isLowEndDevice: false
  });

  // 检测网络状态
  const updateNetworkInfo = useCallback(() => {
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;

    setNetwork({
      online: navigator.onLine,
      effectiveType: connection?.effectiveType,
      downlink: connection?.downlink,
      rtt: connection?.rtt
    });
  }, []);

  // 检测设备性能
  const updateDeviceInfo = useCallback(() => {
    const deviceMemory = (navigator as any).deviceMemory;
    const hardwareConcurrency = navigator.hardwareConcurrency;
    
    // 判断是否为低端设备
    const isLowEndDevice = 
      (deviceMemory && deviceMemory <= 2) || 
      (hardwareConcurrency && hardwareConcurrency <= 2) ||
      /Android.*Chrome\/[0-5]/.test(navigator.userAgent);

    setDevice({
      isLowEndDevice,
      deviceMemory,
      hardwareConcurrency
    });
  }, []);

  useEffect(() => {
    updateNetworkInfo();
    updateDeviceInfo();

    // 监听网络状态变化
    const handleOnline = () => updateNetworkInfo();
    const handleOffline = () => updateNetworkInfo();
    const handleConnectionChange = () => updateNetworkInfo();

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    const connection = (navigator as any).connection;
    if (connection) {
      connection.addEventListener('change', handleConnectionChange);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (connection) {
        connection.removeEventListener('change', handleConnectionChange);
      }
    };
  }, [updateNetworkInfo, updateDeviceInfo]);

  // 计算优化策略
  const shouldReduceAnimations = 
    device.isLowEndDevice || 
    network.effectiveType === 'slow-2g' || 
    network.effectiveType === '2g' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const shouldOptimizeImages = 
    isMobile || 
    device.isLowEndDevice || 
    network.effectiveType === 'slow-2g' || 
    network.effectiveType === '2g';

  const shouldLazyLoad = 
    isMobile || 
    device.isLowEndDevice || 
    !network.online;

  return {
    network,
    device,
    shouldReduceAnimations,
    shouldOptimizeImages,
    shouldLazyLoad
  };
};

// 性能监控Hook
export const usePerformanceMonitor = () => {
  const [metrics, setMetrics] = useState<{
    fcp?: number;
    lcp?: number;
    fid?: number;
    cls?: number;
  }>({});

  useEffect(() => {
    // 监控核心Web指标
    if ('PerformanceObserver' in window) {
      // First Contentful Paint
      const fcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcp = entries.find(entry => entry.name === 'first-contentful-paint');
        if (fcp) {
          setMetrics(prev => ({ ...prev, fcp: fcp.startTime }));
        }
      });
      fcpObserver.observe({ entryTypes: ['paint'] });

      // Largest Contentful Paint
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        setMetrics(prev => ({ ...prev, lcp: lastEntry.startTime }));
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // First Input Delay
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach(entry => {
          const fidEntry = entry as any; // 类型断言处理兼容性
          setMetrics(prev => ({ ...prev, fid: fidEntry.processingStart - fidEntry.startTime }));
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });

      // Cumulative Layout Shift
      const clsObserver = new PerformanceObserver((list) => {
        let clsValue = 0;
        const entries = list.getEntries();
        entries.forEach(entry => {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
          }
        });
        setMetrics(prev => ({ ...prev, cls: clsValue }));
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

      return () => {
        fcpObserver.disconnect();
        lcpObserver.disconnect();
        fidObserver.disconnect();
        clsObserver.disconnect();
      };
    }
  }, []);

  return metrics;
};

// 图片懒加载Hook
export const useLazyImage = (src: string, options?: IntersectionObserverInit) => {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [imageRef, setImageRef] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!imageRef || !src) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setImageSrc(src);
          observer.disconnect();
        }
      },
      {
        threshold: 0.1,
        rootMargin: '50px',
        ...options
      }
    );

    observer.observe(imageRef);

    return () => observer.disconnect();
  }, [imageRef, src, options]);

  return [imageSrc, setImageRef] as const;
};

export default useMobileOptimization;
