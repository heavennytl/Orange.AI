export enum TaskStatus {
  PREPARING = 'Preparing',
  QUEUEING = 'Queueing',
  PROCESSING = 'Processing',
  SUCCESS = 'Success',
  FAIL = 'Fail'
}

export enum TaskType {
  TEXT_TO_VIDEO = 'text_to_video',
  IMAGE_TO_VIDEO = 'image_to_video'
}

export enum VideoModel {
  HAILUO_02 = 'MiniMax-Hailuo-02',
  T2V_01_DIRECTOR = 'T2V-01-Director', 
  T2V_01 = 'T2V-01',
  I2V_01_DIRECTOR = 'I2V-01-Director',
  I2V_01_LIVE = 'I2V-01-live',
  I2V_01 = 'I2V-01',
  S2V_01 = 'S2V-01'
}

export enum CameraMovement {
  LEFT_MOVE = '左移',
  RIGHT_MOVE = '右移',
  LEFT_SHAKE = '左摇',
  RIGHT_SHAKE = '右摇',
  PUSH_IN = '推进',
  PULL_OUT = '拉远',
  UP_MOVE = '上升',
  DOWN_MOVE = '下降',
  UP_SHAKE = '上摇',
  DOWN_SHAKE = '下摇',
  ZOOM_IN = '变焦推近',
  ZOOM_OUT = '变焦拉远',
  SHAKE = '晃动',
  FOLLOW = '跟随',
  FIXED = '固定'
}

export interface VideoTaskCreate {
  task_type: TaskType;
  model: VideoModel;
  prompt: string;
  duration?: number;
  resolution?: string;
  camera_movements?: CameraMovement[];
  prompt_optimizer?: boolean;
  first_frame_image?: string;
  subject_reference_image?: string;
}

export interface VideoTask {
  id: number;
  user_id: number;
  task_type: TaskType;
  status: TaskStatus;
  minimax_task_id?: string;
  model: string;
  prompt?: string;
  duration: number;
  resolution: string;
  camera_movements?: string[];
  prompt_optimizer: boolean;
  first_frame_image_url?: string;
  subject_reference_url?: string;
  video_url?: string;
  thumbnail_url?: string;
  file_id?: string;
  error_message?: string;
  credits_consumed: number;
  credits_refunded: number;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  file_size?: number;
  video_duration?: number;
}

export interface VideoTaskList {
  tasks: VideoTask[];
  total: number;
  page: number;
  per_page: number;
  has_more: boolean;
}

export interface TaskStats {
  total_tasks: number;
  success_count: number;
  failed_count: number;
  processing_count: number;
  credits_consumed: number;
  credits_refunded: number;
}

export interface QueueInfo {
  current_queue_length: number;
  estimated_wait_time: number;
  user_queue_position?: number;
}

export interface VideoFile {
  id: number;
  task_id: number;
  user_id: number;
  filename: string;
  original_filename?: string;
  file_size?: number;
  duration?: number;
  resolution?: string;
  format: string;
  oss_key: string;
  oss_url: string;
  thumbnail_oss_key?: string;
  thumbnail_oss_url?: string;
  is_processed: boolean;
  created_at: string;
  updated_at: string;
}
