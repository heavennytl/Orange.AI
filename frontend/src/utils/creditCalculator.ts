/**
 * 前端积分计算工具模块
 * 
 * 根据视频生成参数计算所需积分数量，与后端逻辑保持一致
 */

import { CameraMovement } from '../constants/cameraMovements';

// 积分计算规则配置
interface CreditRule {
  credits: number;
  configurations: Array<{
    model: string;
    duration: number;
    resolution: string;
  }>;
}

interface CreditCalculationResult {
  credits: number;
  tier: 'economy' | 'light' | 'standard' | 'premium';
  config: {
    model: string;
    duration: number;
    resolution: string;
  };
  description: string;
  warning?: string;
}

class CreditCalculator {
  // 积分计算规则 - 与后端保持一致
  private static readonly CREDIT_RULES: Record<'economy' | 'light' | 'standard' | 'premium', CreditRule> = {
    // 经济配置 - 10积分 (512P 6秒)
    economy: {
      credits: 10,
      configurations: [
        // MiniMax-Hailuo-02 经济配置 - 512P 6秒
        { model: 'MiniMax-Hailuo-02', duration: 6, resolution: '512P' },
      ],
    },
    // 轻量配置 - 15积分 (512P 10秒)
    light: {
      credits: 15,
      configurations: [
        // MiniMax-Hailuo-02 轻量配置 - 512P 10秒
        { model: 'MiniMax-Hailuo-02', duration: 10, resolution: '512P' },
      ],
    },
    // 标准配置 - 30积分
    standard: {
      credits: 30,
      configurations: [
        // T2V-01-Director 所有配置
        { model: 'T2V-01-Director', duration: 6, resolution: '720p' },
        { model: 'T2V-01-Director', duration: 10, resolution: '720p' },
        // I2V-01-Director 所有配置
        { model: 'I2V-01-Director', duration: 6, resolution: '720p' },
        { model: 'I2V-01-Director', duration: 10, resolution: '720p' },
        // I2V-01-live 所有配置
        { model: 'I2V-01-live', duration: 6, resolution: '720p' },
        // MiniMax-Hailuo-02 标准配置
        { model: 'MiniMax-Hailuo-02', duration: 6, resolution: '768P' },
      ],
    },
    // 高级配置 - 60积分
    premium: {
      credits: 60,
      configurations: [
        // MiniMax-Hailuo-02 高级配置
        { model: 'MiniMax-Hailuo-02', duration: 6, resolution: '1080P' },
        { model: 'MiniMax-Hailuo-02', duration: 10, resolution: '768P' },
      ],
    },
  };

  /**
   * 标准化分辨率格式
   */
  private static normalizeResolution(resolution: string): string {
    const normalized = resolution.trim().toLowerCase();
    
    const resolutionMap: Record<string, string> = {
      '512p': '512P',
      '512': '512P',
      '910x512': '512P',
      '720p': '720p',
      '720': '720p',
      '1280x720': '720p',
      '768p': '768P',
      '768': '768P',
      '1360x768': '768P',
      '1080p': '1080P',
      '1080': '1080P',
      '1920x1080': '1080P',
    };

    return resolutionMap[normalized] || resolution;
  }

  /**
   * 计算视频生成所需积分
   */
  static calculateCredits(
    model: string,
    duration: number,
    resolution: string,
    cameraMovements?: CameraMovement[]
  ): CreditCalculationResult {
    // 标准化分辨率格式
    const normalizedResolution = this.normalizeResolution(resolution);

    // 按优先级检查配置：经济 -> 轻量 -> 标准 -> 高级
    for (const tierName of ['economy', 'light', 'standard', 'premium'] as const) {
      const tierConfig = this.CREDIT_RULES[tierName];
      for (const config of tierConfig.configurations) {
        if (
          config.model === model &&
          config.duration === duration &&
          config.resolution === normalizedResolution
        ) {
          const tierNames = {
            economy: '经济',
            light: '轻量',
            standard: '标准',
            premium: '高级'
          };
          return {
            credits: tierConfig.credits,
            tier: tierName,
            config: {
              model,
              duration,
              resolution: normalizedResolution,
            },
            description: `${tierNames[tierName]}配置: ${model} ${duration}秒 ${normalizedResolution}`,
          };
        }
      }
    }

    // 如果没有找到匹配配置，使用标准积分
    return {
      credits: this.CREDIT_RULES.standard.credits,
      tier: 'standard',
      config: {
        model,
        duration,
        resolution: normalizedResolution,
      },
      description: `默认配置: ${model} ${duration}秒 ${normalizedResolution}`,
      warning: `未找到配置 ${model}/${duration}s/${normalizedResolution} 的精确匹配，使用标准积分`,
    };
  }

  /**
   * 验证视频生成配置是否有效
   */
  static validateConfiguration(
    model: string,
    duration: number,
    resolution: string
  ): { valid: boolean; error?: string; supportedModels?: string[] } {
    const normalizedResolution = this.normalizeResolution(resolution);

    // 模型验证 - 只使用官方支持的模型
    const supportedModels = [
      'MiniMax-Hailuo-02',
      'T2V-01-Director', 
      'I2V-01-Director',
      'I2V-01-live',
    ];

    if (!supportedModels.includes(model)) {
      return {
        valid: false,
        error: `不支持的模型: ${model}`,
        supportedModels,
      };
    }

    // 时长验证
    if (![6, 10].includes(duration)) {
      return {
        valid: false,
        error: `不支持的时长: ${duration}秒，仅支持6秒或10秒`,
      };
    }

    // 分辨率验证
    const supportedResolutions = ['512P', '720p', '768P', '1080P'];
    if (!supportedResolutions.includes(normalizedResolution)) {
      return {
        valid: false,
        error: `不支持的分辨率: ${normalizedResolution}`,
      };
    }

    // 模型特定验证
    if (model === 'MiniMax-Hailuo-02') {
      if (duration === 6 && !['512P', '768P', '1080P'].includes(normalizedResolution)) {
        return {
          valid: false,
          error: 'MiniMax-Hailuo-02 6秒时长支持512P、768P或1080P分辨率',
        };
      }
      if (duration === 10 && !['512P', '768P'].includes(normalizedResolution)) {
        return {
          valid: false,
          error: 'MiniMax-Hailuo-02 10秒时长支持512P或768P分辨率',
        };
      }
    } else if (['T2V-01-Director', 'I2V-01-Director', 'I2V-01-live'].includes(model)) {
      // 01系列模型限制
      if (duration === 10 && model === 'I2V-01-live') {
        return {
          valid: false,
          error: 'I2V-01-live模型仅支持6秒时长',
        };
      }
      if (normalizedResolution !== '720p') {
        return {
          valid: false,
          error: `${model}模型仅支持720p分辨率`,
        };
      }
    }

    return { valid: true };
  }

  /**
   * 批量估算任务成本
   */
  static estimateBatchCost(
    tasks: Array<{
      model: string;
      duration: number;
      resolution: string;
      cameraMovements?: CameraMovement[];
    }>
  ): {
    totalCredits: number;
    taskCount: number;
    averageCreditsPerTask: number;
    taskBreakdown: Array<{
      taskIndex: number;
      credits: number;
      tier: string;
      description: string;
    }>;
  } {
    let totalCredits = 0;
    const taskBreakdown: Array<{
      taskIndex: number;
      credits: number;
      tier: string;
      description: string;
    }> = [];

    tasks.forEach((task, index) => {
      const result = this.calculateCredits(
        task.model,
        task.duration,
        task.resolution,
        task.cameraMovements
      );

      taskBreakdown.push({
        taskIndex: index,
        credits: result.credits,
        tier: result.tier,
        description: result.description,
      });

      totalCredits += result.credits;
    });

    return {
      totalCredits,
      taskCount: tasks.length,
      averageCreditsPerTask: tasks.length > 0 ? totalCredits / tasks.length : 0,
      taskBreakdown,
    };
  }

  /**
   * 获取所有支持的配置
   */
  static getAllConfigurations(): {
    standardConfigs: Array<{ model: string; duration: number; resolution: string }>;
    premiumConfigs: Array<{ model: string; duration: number; resolution: string }>;
    standardCredits: number;
    premiumCredits: number;
  } {
    return {
      standardConfigs: this.CREDIT_RULES.standard.configurations,
      premiumConfigs: this.CREDIT_RULES.premium.configurations,
      standardCredits: this.CREDIT_RULES.standard.credits,
      premiumCredits: this.CREDIT_RULES.premium.credits,
    };
  }
}

export default CreditCalculator;
export type { CreditCalculationResult }; 