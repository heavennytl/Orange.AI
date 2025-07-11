import api from './api';
import { 
  VideoTaskCreate, 
  VideoTask, 
  VideoTaskList, 
  TaskStats, 
  QueueInfo 
} from '../types/video';

export class VideoService {
  /**
   * 上传图片并获取URL
   */
  static async uploadImage(file: File): Promise<{
    image_url: string;
    oss_key: string;
    file_size: string;
    format: string;
    dimensions: { width: number; height: number };
  }> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/videos/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  /**
   * 创建视频生成任务
   */
  static async createVideoTask(taskData: VideoTaskCreate): Promise<VideoTask> {
    const response = await api.post('/videos/generate', taskData);
    return response.data;
  }

  /**
   * 获取用户视频任务列表
   */
  static async getUserTasks(page = 1, perPage = 20): Promise<VideoTaskList> {
    const response = await api.get('/videos/tasks', {
      params: { page, per_page: perPage }
    });
    return response.data;
  }

  /**
   * 获取任务详情
   */
  static async getTaskDetail(taskId: number): Promise<VideoTask> {
    const response = await api.get(`/videos/tasks/${taskId}`);
    return response.data;
  }

  /**
   * 获取用户任务统计
   */
  static async getTaskStats(): Promise<TaskStats> {
    const response = await api.get('/videos/stats');
    return response.data;
  }

  /**
   * 获取队列信息
   */
  static async getQueueInfo(): Promise<QueueInfo> {
    const response = await api.get('/videos/queue');
    return response.data;
  }

  /**
   * 下载视频文件
   */
  static getDownloadUrl(taskId: number, withWatermark = false): string {
    const params = withWatermark ? '?watermark=true' : '';
    return `/api/v1/videos/download/${taskId}${params}`;
  }

  /**
   * 删除视频任务
   */
  static async deleteTask(taskId: number): Promise<void> {
    await api.delete(`/videos/tasks/${taskId}`);
  }

  /**
   * 轮询任务状态直到完成
   */
  static async pollTaskStatus(
    taskId: number, 
    onStatusUpdate?: (task: VideoTask) => void,
    maxPollTime = 30 * 60 * 1000 // 30分钟
  ): Promise<VideoTask> {
    const startTime = Date.now();
    const pollInterval = 5000; // 5秒

    return new Promise((resolve, reject) => {
      const poll = async () => {
        try {
          // 检查超时
          if (Date.now() - startTime > maxPollTime) {
            reject(new Error('轮询超时'));
            return;
          }

          const task = await this.getTaskDetail(taskId);
          
          // 状态更新回调
          if (onStatusUpdate) {
            onStatusUpdate(task);
          }

          // 检查是否完成
          if (task.status === 'Success' || task.status === 'Fail') {
            resolve(task);
            return;
          }

          // 继续轮询
          setTimeout(poll, pollInterval);

        } catch (error) {
          reject(error);
        }
      };

      // 开始轮询
      poll();
    });
  }

  /**
   * 将base64图片转换为File对象
   */
  static base64ToFile(base64: string, filename: string): File {
    const arr = base64.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    
    return new File([u8arr], filename, { type: mime });
  }

  /**
   * 将File对象转换为base64
   */
  static fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }

  /**
   * 验证图片文件
   */
  static validateImageFile(file: File): { valid: boolean; error?: string } {
    // 检查文件类型
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (allowedTypes.indexOf(file.type) === -1) {
      return { valid: false, error: '只支持 JPG/JPEG/PNG 格式' };
    }

    // 检查文件大小 (20MB)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      return { valid: false, error: '文件大小不能超过20MB' };
    }

    return { valid: true };
  }

  /**
   * 验证图片尺寸
   */
  static validateImageDimensions(file: File): Promise<{ valid: boolean; error?: string; dimensions?: { width: number; height: number } }> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const { width, height } = img;
        const aspectRatio = width / height;
        const minSide = Math.min(width, height);

        // 检查长宽比 (2:5 到 5:2)
        if (aspectRatio < 2/5 || aspectRatio > 5/2) {
          resolve({ 
            valid: false, 
            error: `长宽比不符合要求 (${aspectRatio.toFixed(2)})，需要在2:5到5:2之间`,
            dimensions: { width, height }
          });
          return;
        }

        // 检查短边像素
        if (minSide <= 300) {
          resolve({ 
            valid: false, 
            error: `短边像素过小 (${minSide}px)，需要大于300px`,
            dimensions: { width, height }
          });
          return;
        }

        resolve({ valid: true, dimensions: { width, height } });
      };

      img.onerror = () => {
        resolve({ valid: false, error: '图片格式错误' });
      };

      img.src = URL.createObjectURL(file);
    });
  }

  /**
   * 格式化任务状态显示
   */
  static formatTaskStatus(status: string): { text: string; color: string } {
    const statusMap = {
      'Preparing': { text: '准备中', color: '#666' },
      'Queueing': { text: '队列中', color: '#faad14' },
      'Processing': { text: '生成中', color: '#1890ff' },
      'Success': { text: '已完成', color: '#52c41a' },
      'Fail': { text: '失败', color: '#ff4d4f' }
    };

    return statusMap[status as keyof typeof statusMap] || { text: status, color: '#666' };
  }

  /**
   * 格式化时间显示
   */
  static formatTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;
    
    return date.toLocaleDateString('zh-CN');
  }

  /**
   * 格式化文件大小显示
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  }

  /**
   * 格式化等待时间显示
   */
  static formatWaitTime(minutes: number): string {
    if (minutes < 1) return '马上开始';
    if (minutes < 60) return `约${minutes}分钟`;
    
    const hours = Math.floor(minutes / 60);
    const remainingMins = minutes % 60;
    
    if (remainingMins === 0) return `约${hours}小时`;
    return `约${hours}小时${remainingMins}分钟`;
  }

  /**
   * 获取用户作品列表 (我的作品页面使用)
   */
  static async getMyWorks(params: {
    limit?: number;
    offset?: number;
    status_filter?: string;
  } = {}): Promise<VideoTask[]> {
    const response = await api.get('/videos/my-works', { params });
    return response.data;
  }

  /**
   * 获取视频预览信息
   */
  static async getVideoPreview(taskId: number): Promise<{
    task_id: number;
    status: string;
    prompt: string;
    model: string;
    duration: number;
    resolution: string;
    file_size: number;
    thumbnail_url: string;
    created_at: string;
  }> {
    const response = await api.get(`/videos/preview/${taskId}`);
    return response.data;
  }

  /**
   * 删除任务 (通过任务ID)
   */
  static async deleteTaskById(taskId: number): Promise<void> {
    await api.delete(`/videos/task/${taskId}`);
  }

  /**
   * 获取视频下载链接
   */
  static async getDownloadLink(taskId: number): Promise<string> {
    // 这里返回完整的下载URL，由后端处理水印逻辑
    const baseUrl = process.env.REACT_APP_API_URL || '/api/v1';
    return `${baseUrl}/videos/download/${taskId}`;
  }

  /**
   * 处理视频URL格式，去掉可能的@前缀
   */
  static processVideoUrl(url: string | null | undefined): string {
    if (!url) return '';
    
    // 如果URL以@开头，去掉@符号
    if (url.startsWith('@')) {
      return url.substring(1);
    }
    
    return url;
  }

  /**
   * 处理缩略图URL格式，去掉可能的@前缀
   */
  static processThumbnailUrl(url: string | null | undefined): string {
    if (!url) return '';
    
    // 如果URL以@开头，去掉@符号
    if (url.startsWith('@')) {
      return url.substring(1);
    }
    
    return url;
  }
}

export default VideoService;
