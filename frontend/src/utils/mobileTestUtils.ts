/**
 * 移动端测试工具集
 * 用于验证移动端适配的各项功能
 */

// 设备类型定义
interface DeviceConfig {
  width: number;
  height: number;
  pixelRatio: number;
}

interface DeviceSimulator {
  devices: Record<string, DeviceConfig>;
  simulateDevice: (deviceName: string) => void;
  getCurrentDevice: () => any;
}

// 设备模拟器
export const deviceSimulator: DeviceSimulator = {
  // 常见移动设备尺寸
  devices: {
    'iPhone SE': { width: 375, height: 667, pixelRatio: 2 },
    'iPhone 12': { width: 390, height: 844, pixelRatio: 3 },
    'iPhone 12 Pro Max': { width: 428, height: 926, pixelRatio: 3 },
    'Samsung Galaxy S21': { width: 384, height: 854, pixelRatio: 2.75 },
    'iPad': { width: 768, height: 1024, pixelRatio: 2 },
    'iPad Pro': { width: 1024, height: 1366, pixelRatio: 2 }
  },

  // 模拟设备尺寸
  simulateDevice(deviceName: string) {
    const device = this.devices[deviceName];
    if (!device) {
      console.warn(`设备 ${String(deviceName)} 不存在`);
      return;
    }

    // 调整视口大小
    if (window.innerWidth !== device.width || window.innerHeight !== device.height) {
      console.log(`模拟设备: ${String(deviceName)} (${device.width}x${device.height})`);

      // 触发resize事件
      window.dispatchEvent(new Event('resize'));
    }
  },

  // 获取当前设备信息
  getCurrentDevice() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = window.devicePixelRatio;

    return {
      width,
      height,
      pixelRatio,
      isMobile: width < 768,
      isTablet: width >= 768 && width < 1024,
      isDesktop: width >= 1024
    };
  }
};

// 触摸事件测试
export const touchTestUtils = {
  // 模拟触摸事件
  simulateTouch(element: Element, type: 'touchstart' | 'touchmove' | 'touchend', options: {
    clientX?: number;
    clientY?: number;
    touches?: number;
  } = {}) {
    const touch = new Touch({
      identifier: 0,
      target: element,
      clientX: options.clientX || 0,
      clientY: options.clientY || 0,
      radiusX: 10,
      radiusY: 10,
      rotationAngle: 0,
      force: 1
    });

    const touchEvent = new TouchEvent(type, {
      touches: type === 'touchend' ? [] : [touch],
      targetTouches: type === 'touchend' ? [] : [touch],
      changedTouches: [touch],
      bubbles: true,
      cancelable: true
    });

    element.dispatchEvent(touchEvent);
  },

  // 模拟滑动手势
  simulateSwipe(element: Element, direction: 'left' | 'right' | 'up' | 'down', distance: number = 100) {
    const rect = element.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;

    let endX = startX;
    let endY = startY;

    switch (direction) {
      case 'left':
        endX = startX - distance;
        break;
      case 'right':
        endX = startX + distance;
        break;
      case 'up':
        endY = startY - distance;
        break;
      case 'down':
        endY = startY + distance;
        break;
    }

    // 开始触摸
    this.simulateTouch(element, 'touchstart', { clientX: startX, clientY: startY });
    
    // 移动
    setTimeout(() => {
      this.simulateTouch(element, 'touchmove', { clientX: endX, clientY: endY });
    }, 50);

    // 结束触摸
    setTimeout(() => {
      this.simulateTouch(element, 'touchend', { clientX: endX, clientY: endY });
    }, 100);
  },

  // 检查元素是否触摸友好
  checkTouchFriendly(element: Element): {
    isTouchFriendly: boolean;
    issues: string[];
  } {
    const rect = element.getBoundingClientRect();
    const issues: string[] = [];

    // 检查最小触摸目标尺寸 (44px)
    if (rect.width < 44 || rect.height < 44) {
      issues.push(`触摸目标过小: ${rect.width}x${rect.height}px (建议最小44x44px)`);
    }

    // 检查是否有足够的间距
    const computedStyle = window.getComputedStyle(element);
    const margin = parseInt(computedStyle.margin) || 0;
    const padding = parseInt(computedStyle.padding) || 0;

    if (margin + padding < 8) {
      issues.push('触摸目标间距不足 (建议至少8px)');
    }

    return {
      isTouchFriendly: issues.length === 0,
      issues
    };
  }
};

// 性能测试工具
export const performanceTestUtils = {
  // 测试页面加载性能
  measurePageLoad(): Promise<{
    fcp: number;
    lcp: number;
    fid: number;
    cls: number;
  }> {
    return new Promise((resolve) => {
      const metrics = { fcp: 0, lcp: 0, fid: 0, cls: 0 };
      let metricsCollected = 0;
      const totalMetrics = 4;

      const checkComplete = () => {
        metricsCollected++;
        if (metricsCollected >= totalMetrics) {
          resolve(metrics);
        }
      };

      // FCP
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcp = entries.find(entry => entry.name === 'first-contentful-paint');
        if (fcp) {
          metrics.fcp = fcp.startTime;
          checkComplete();
        }
      }).observe({ entryTypes: ['paint'] });

      // LCP
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        metrics.lcp = lastEntry.startTime;
        checkComplete();
      }).observe({ entryTypes: ['largest-contentful-paint'] });

      // FID
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach(entry => {
          const fidEntry = entry as any;
          metrics.fid = fidEntry.processingStart - fidEntry.startTime;
          checkComplete();
        });
      }).observe({ entryTypes: ['first-input'] });

      // CLS
      new PerformanceObserver((list) => {
        let clsValue = 0;
        const entries = list.getEntries();
        entries.forEach(entry => {
          const clsEntry = entry as any;
          if (!clsEntry.hadRecentInput) {
            clsValue += clsEntry.value;
          }
        });
        metrics.cls = clsValue;
        checkComplete();
      }).observe({ entryTypes: ['layout-shift'] });

      // 超时处理
      setTimeout(() => {
        resolve(metrics);
      }, 5000);
    });
  },

  // 测试滚动性能
  measureScrollPerformance(element: Element, duration: number = 1000): Promise<{
    averageFPS: number;
    droppedFrames: number;
  }> {
    return new Promise((resolve) => {
      let frameCount = 0;
      let droppedFrames = 0;
      let lastTime = performance.now();
      const startTime = lastTime;

      const measureFrame = () => {
        const currentTime = performance.now();
        const deltaTime = currentTime - lastTime;
        
        frameCount++;
        
        // 检测掉帧 (超过16.67ms表示掉帧)
        if (deltaTime > 16.67) {
          droppedFrames++;
        }

        lastTime = currentTime;

        if (currentTime - startTime < duration) {
          requestAnimationFrame(measureFrame);
        } else {
          const averageFPS = (frameCount / (duration / 1000));
          resolve({ averageFPS, droppedFrames });
        }
      };

      // 开始滚动测试
      element.scrollBy({ top: 100, behavior: 'smooth' });
      requestAnimationFrame(measureFrame);
    });
  }
};

// 可访问性测试工具
export const accessibilityTestUtils = {
  // 检查颜色对比度
  checkColorContrast(element: Element): {
    ratio: number;
    isAccessible: boolean;
  } {
    const computedStyle = window.getComputedStyle(element);
    const color = computedStyle.color;
    const backgroundColor = computedStyle.backgroundColor;

    // 简化的对比度计算 (实际应用中应使用更精确的算法)
    const colorLuminance = this.getLuminance(color);
    const bgLuminance = this.getLuminance(backgroundColor);
    
    const ratio = (Math.max(colorLuminance, bgLuminance) + 0.05) / 
                  (Math.min(colorLuminance, bgLuminance) + 0.05);

    return {
      ratio,
      isAccessible: ratio >= 4.5 // WCAG AA标准
    };
  },

  // 计算颜色亮度 (简化版)
  getLuminance(_color: string): number {
    // 这是一个简化的实现，实际应用中需要更复杂的颜色解析
    return 0.5; // 占位符
  },

  // 检查焦点可见性
  checkFocusVisibility(element: Element): boolean {
    const focusableElement = element as HTMLElement;
    if (focusableElement.focus) {
      focusableElement.focus();
    }
    const computedStyle = window.getComputedStyle(element, ':focus');
    const outline = computedStyle.outline;
    const outlineWidth = computedStyle.outlineWidth;

    return outline !== 'none' && outlineWidth !== '0px';
  },

  // 检查ARIA标签
  checkAriaLabels(element: Element): {
    hasAriaLabel: boolean;
    hasAriaDescribedBy: boolean;
    hasRole: boolean;
  } {
    return {
      hasAriaLabel: element.hasAttribute('aria-label') || element.hasAttribute('aria-labelledby'),
      hasAriaDescribedBy: element.hasAttribute('aria-describedby'),
      hasRole: element.hasAttribute('role')
    };
  }
};

// 综合测试报告
export const generateMobileTestReport = async (): Promise<{
  device: any;
  performance: any;
  touchFriendliness: any[];
  accessibility: any[];
  recommendations: string[];
}> => {
  const device = deviceSimulator.getCurrentDevice();
  const performance = await performanceTestUtils.measurePageLoad();
  
  // 检查所有按钮的触摸友好性
  const buttons = document.querySelectorAll('button, .ant-btn');
  const touchFriendliness = Array.from(buttons).map(button => ({
    element: button.tagName,
    className: button.className,
    ...touchTestUtils.checkTouchFriendly(button)
  }));

  // 检查可访问性
  const interactiveElements = document.querySelectorAll('button, input, a, [tabindex]');
  const accessibility = Array.from(interactiveElements).map(element => ({
    element: element.tagName,
    className: element.className,
    colorContrast: accessibilityTestUtils.checkColorContrast(element),
    focusVisible: accessibilityTestUtils.checkFocusVisibility(element),
    ariaLabels: accessibilityTestUtils.checkAriaLabels(element)
  }));

  // 生成建议
  const recommendations: string[] = [];
  
  if (performance.fcp > 2500) {
    recommendations.push('首次内容绘制时间过长，建议优化资源加载');
  }
  
  if (performance.lcp > 4000) {
    recommendations.push('最大内容绘制时间过长，建议优化图片和字体加载');
  }

  const touchIssues = touchFriendliness.filter(item => !item.isTouchFriendly);
  if (touchIssues.length > 0) {
    recommendations.push(`发现 ${touchIssues.length} 个触摸友好性问题，建议增大触摸目标尺寸`);
  }

  return {
    device,
    performance,
    touchFriendliness,
    accessibility,
    recommendations
  };
};

export default {
  deviceSimulator,
  touchTestUtils,
  performanceTestUtils,
  accessibilityTestUtils,
  generateMobileTestReport
};
