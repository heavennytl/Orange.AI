import React, { useState, useEffect } from 'react';
import { 
  Form, 
  Input, 
  Select, 
  Button, 
  Typography, 
  Tabs, 
  Upload, 
  Switch,
  Slider,
  Space,
  Tag,
  message,
  Row,
  Col
} from 'antd';
import { 
  SendOutlined, 
  PictureOutlined, 
  UploadOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { RcFile } from 'antd/es/upload';
import CameraMovementSelector from '../video/CameraMovementSelector';
import { CameraMovement, formatCameraMovementsForPrompt } from '../../constants/cameraMovements';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { TextArea } = Input;
const { Option } = Select;

export interface VideoGenerationFormData {
  task_type: 'text_to_video' | 'image_to_video';
  model: string;
  prompt: string;
  duration: number;
  resolution: string;
  camera_movements: CameraMovement[];
  prompt_optimizer: boolean;
  first_frame_image?: string;
}

interface VideoGenerationFormProps {
  onSubmit: (data: VideoGenerationFormData) => void;
  loading?: boolean;
  userCredits?: number;
  creditCost?: number;
  className?: string;
}

const VideoGenerationForm: React.FC<VideoGenerationFormProps> = ({
  onSubmit,
  loading = false,
  userCredits = 0,
  creditCost = 30,
  className
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState<'text_to_video' | 'image_to_video'>('text_to_video');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [selectedMovements, setSelectedMovements] = useState<CameraMovement[]>([]);
  const [uploadedImage, setUploadedImage] = useState<string>('');
  const [imagePreview, setImagePreview] = useState<string>('');
  const [showCameraPanel, setShowCameraPanel] = useState<boolean>(false);
  const [originalMovements, setOriginalMovements] = useState<CameraMovement[]>([]);

  // 初始化默认模型
  useEffect(() => {
    if (!selectedModel) {
      const filteredModels = getFilteredModels();
      const defaultModel = filteredModels[0]?.name;
      
      if (defaultModel) {
        setSelectedModel(defaultModel);
        form.setFieldsValue({ 
          model: defaultModel,
          resolution: '768P',
          duration: 6
        });
      }
    }
  }, [activeTab, selectedModel, form]);

  // 处理Tab切换
  const handleTabChange = (key: string) => {
    const newActiveTab = key as 'text_to_video' | 'image_to_video';
    setActiveTab(newActiveTab);
    
    // 重置表单
    form.resetFields();
    setSelectedMovements([]);
    setUploadedImage('');
    setImagePreview('');
    
    // 根据新的任务类型设置默认模型
    const filteredModels = newActiveTab === 'text_to_video' 
      ? [
          { name: 'MiniMax-Hailuo-02', supports_camera_movement: true, supports_text_to_video: true },
          { name: 'T2V-01-Director', supports_camera_movement: true, supports_text_to_video: true }
        ]
      : [
          { name: 'MiniMax-Hailuo-02', supports_camera_movement: true, supports_image_to_video: true },
          { name: 'I2V-01-Director', supports_camera_movement: true, supports_image_to_video: true },
          { name: 'I2V-01-live', supports_camera_movement: false, supports_image_to_video: true }
        ];
    
    const defaultModel = filteredModels[0]?.name;
    if (defaultModel) {
      setSelectedModel(defaultModel);
      form.setFieldsValue({ 
        model: defaultModel,
        resolution: '768P',
        duration: 6
      });
    }
  };

  // 处理运镜方式变更 - 仅更新选中状态，不立即导入提示词
  const handleCameraMovementChange = (movements: CameraMovement[]) => {
    setSelectedMovements(movements);
  };

  // 打开运镜面板
  const handleOpenCameraPanel = () => {
    // 保存当前状态，以便取消时恢复
    setOriginalMovements([...selectedMovements]);
    setShowCameraPanel(true);
  };

  // 取消运镜面板操作
  const handleCancelCameraPanel = () => {
    // 恢复到打开面板前的状态
    setSelectedMovements([...originalMovements]);
    setShowCameraPanel(false);
  };

  // 确定应用运镜设置
  const handleCloseCameraPanel = () => {
    // 导入运镜方式到提示词
    if (selectedMovements.length > 0) {
      const currentPrompt = form.getFieldValue('prompt') || '';
      const movementPrompt = formatCameraMovementsForPrompt(selectedMovements);
      
      // 移除之前的运镜描述（匹配[运镜]格式）
      let newPrompt = currentPrompt.replace(/\[[^\]]*[左右推拉上下变焦晃动跟随固定][^\]]*\]/g, '');
      newPrompt = newPrompt.replace(/，+/g, '，'); // 清理多余逗号
      newPrompt = newPrompt.replace(/^，|，$/g, ''); // 清理首尾逗号
      
      // 添加新的运镜描述
      if (newPrompt) {
        newPrompt = `${newPrompt}，${movementPrompt}`;
      } else {
        newPrompt = movementPrompt;
      }
      
      form.setFieldsValue({ prompt: newPrompt });
    }
    
    // 关闭面板
    setShowCameraPanel(false);
  };

  // 检查是否为Hailuo-02模型
  const isHailuo02Model = () => {
    return selectedModel === 'MiniMax-Hailuo-02';
  };

  // 获取可用的分辨率选项
  const getAvailableResolutions = () => {
    if (isHailuo02Model()) {
      return [
        { value: '768P', label: '768P' },
        { value: '1080P', label: '1080P' }
      ];
    }
    // 01系列模型使用720P
    return [{ value: '720P', label: '720P (固定)' }];
  };

  // 获取可用的时长选项
  const getAvailableDurations = () => {
    if (isHailuo02Model()) {
      return [
        { value: 6, label: '6s' },
        { value: 10, label: '10s' }
      ];
    }
    return [{ value: 6, label: '6s (固定)' }];
  };

  // 处理模型变更
  const handleModelChange = (model: string) => {
    setSelectedModel(model);
    
    // 如果新模型不支持运镜，清空运镜选择
    if (model === 'I2V-01-live') {
      setSelectedMovements([]);
    }
    
    // 如果不是Hailuo-02模型，重置分辨率和时长为默认值
    if (model !== 'MiniMax-Hailuo-02') {
      form.setFieldsValue({
        resolution: '720P',
        duration: 6
      });
    } else {
      // 如果是Hailuo-02模型，设置为默认的768P
      const currentResolution = form.getFieldValue('resolution');
      if (!currentResolution || currentResolution === '720P') {
        form.setFieldsValue({
          resolution: '768P'
        });
      }
    }
  };

  // 处理图片上传
  const handleImageUpload = (file: RcFile) => {
    return new Promise<void>((resolve, reject) => {
      // 1. 文件大小检查 (最大10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        message.error(t('图片文件大小不能超过10MB'));
        reject(new Error('文件过大'));
        return;
      }

      // 2. 文件格式检查
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        message.error(t('仅支持JPG、JPEG、PNG格式的图片'));
        reject(new Error('格式不支持'));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result as string;
        
        // 3. 图片尺寸检查
        const img = new Image();
        img.onload = () => {
          const { width, height } = img;
          const aspectRatio = width / height;
          
          // 检查最小尺寸
          if (width < 512 || height < 512) {
            message.error(t('图片尺寸至少为512x512像素'));
            reject(new Error('尺寸太小'));
            return;
          }
          
          // 建议16:9比例，但不强制
          if (Math.abs(aspectRatio - 16/9) > 0.2) {
            message.warning(t('建议使用16:9比例的图片以获得最佳效果'));
          }
          
          setUploadedImage(base64String);
          setImagePreview(base64String);
          form.setFieldsValue({ first_frame_image: base64String });
          message.success(t('图片上传成功'));
          resolve();
        };
        
        img.onerror = () => {
          message.error(t('图片格式无效或已损坏'));
          reject(new Error('图片无效'));
        };
        
        img.src = base64String;
      };
      
      reader.onerror = () => {
        message.error(t('图片读取失败'));
        reject(new Error('读取失败'));
      };
      
      reader.readAsDataURL(file);
    });
  };

  // 表单提交
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      // 检查积分是否足够
      if (userCredits < creditCost) {
        message.error(t('积分不足，请升级套餐或购买积分'));
        return;
      }

      const formData: VideoGenerationFormData = {
        task_type: activeTab,
        model: selectedModel,
        prompt: values.prompt,
        duration: values.duration || 6,
        resolution: values.resolution || (selectedModel === 'MiniMax-Hailuo-02' ? '768P' : '720P'),
        camera_movements: selectedMovements,
        prompt_optimizer: values.prompt_optimizer !== false,
        first_frame_image: activeTab === 'image_to_video' ? uploadedImage : undefined,
      };

      onSubmit(formData);
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  };

  // 获取过滤后的模型列表
  const getFilteredModels = () => {
      if (activeTab === 'text_to_video') {
      // 文生视频模型：使用完整的MiniMax模型名称
      return [
        { name: 'MiniMax-Hailuo-02', supports_camera_movement: true, supports_text_to_video: true },
        { name: 'T2V-01-Director', supports_camera_movement: true, supports_text_to_video: true }
      ];
      } else {
      // 图生视频模型：使用完整的MiniMax模型名称
      return [
        { name: 'MiniMax-Hailuo-02', supports_camera_movement: true, supports_image_to_video: true },
        { name: 'I2V-01-Director', supports_camera_movement: true, supports_image_to_video: true },
        { name: 'I2V-01-live', supports_camera_movement: false, supports_image_to_video: true }
      ];
      }
  };

  // 检查当前模型是否支持运镜
  const isModelSupportCameraMovement = () => {
    // I2V-01-live 不支持运镜控制
    if (selectedModel === 'I2V-01-live') {
      return false;
    }
    // 其他模型都支持运镜
    return ['MiniMax-Hailuo-02', 'T2V-01-Director', 'I2V-01-Director'].includes(selectedModel);
  };

  const filteredModels = getFilteredModels();

  return (
    <div className={className} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部标签页 */}
      <div style={{ marginBottom: '20px' }}>
        <Tabs 
          activeKey={activeTab} 
          onChange={handleTabChange} 
          size="large"
        >
          <TabPane tab="文生视频" key="text_to_video" />
          <TabPane tab="图生视频" key="image_to_video" />
          <TabPane tab="主体参考" key="subject_reference" disabled />
        </Tabs>
      </div>

      {/* 主要内容区域 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              duration: 6,
            resolution: '768P',
              prompt_optimizer: true
            }}
          style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
        >
          {/* 图片上传区域 - 仅在图生视频时显示 */}
          {activeTab === 'image_to_video' && (
            <Form.Item
              name="first_frame_image"
              rules={[{ required: true, message: t('请上传首帧图片') }]}
              style={{ marginBottom: '20px' }}
            >
              <Upload.Dragger
                accept="image/*"
                showUploadList={false}
                beforeUpload={handleImageUpload}
                style={{ 
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '2px dashed rgba(255, 140, 0, 0.3)',
                  borderRadius: '12px',
                  minHeight: '200px'
                }}
              >
                {imagePreview ? (
                  <div>
                    <img 
                      src={imagePreview} 
                      alt="预览" 
                      style={{ 
                        maxWidth: '100%', 
                        maxHeight: '180px',
                        objectFit: 'contain',
                        borderRadius: '8px'
                      }} 
                    />
                    <p style={{ marginTop: '8px', color: '#cccccc' }}>
                      拖拽/点击上传新图片
                    </p>
                  </div>
                ) : (
                  <div>
                    <p><UploadOutlined style={{ fontSize: '48px', color: '#666' }} /></p>
                    <p style={{ color: '#cccccc', fontSize: '16px' }}>拖拽/点击上传首帧图片</p>
                    <p style={{ color: '#888', fontSize: '14px' }}>支持 JPG、PNG 格式，建议尺寸 16:9</p>
                  </div>
                )}
              </Upload.Dragger>
            </Form.Item>
          )}

          {/* 提示词输入 */}
            <Form.Item
              name="prompt"
            rules={[
              { required: activeTab === 'text_to_video', message: t('请输入视频描述') },
              { max: 2000, message: t('描述不能超过2000字符') }
            ]}
            style={{ flex: 1, marginBottom: '20px', display: 'flex', flexDirection: 'column' }}
            >
              <TextArea
              placeholder={
                activeTab === 'text_to_video' 
                  ? "您可通过输入自然语言/输入运镜指令，增加对于视频的运镜控制。如何控制运镜"
                  : "可以在文本中多个位置，通过光标输入运镜指令"
              }
                showCount
              maxLength={2000}
              autoSize={{ minRows: 4 }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#ffffff',
                fontSize: '14px',
                lineHeight: '1.6',
                resize: 'none',
                flex: 1,
                minHeight: '120px'
              }}
              className="custom-textarea flexible-textarea"
              />
            </Form.Item>

          {/* 底部参数区域 */}
          <div style={{ marginTop: 'auto' }}>
            {/* 模型和参数设置 */}
            <Row gutter={16} style={{ marginBottom: '16px' }}>
              <Col span={8}>
            <Form.Item
              name="model"
              rules={[{ required: true, message: t('请选择模型') }]}
                  style={{ marginBottom: 0 }}
            >
                  <Select 
                    value={selectedModel} 
                    onChange={handleModelChange}
                    size="large"
                    placeholder="选择模型"
                    style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                    }}
                  >
                {filteredModels.map(model => (
                  <Option key={model.name} value={model.name}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span>{model.name}</span>
                                                     {model.name.includes('02') && (
                             <Tag style={{ marginLeft: '8px', backgroundColor: '#FF8C00', color: 'white', fontSize: '12px', padding: '0 6px' }}>
                               NEW
                        </Tag>
                      )}
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>
              </Col>

                             <Col span={6}>
                <Form.Item 
                   name="resolution" 
                  style={{ marginBottom: 0 }}
                >
                   <Select 
                     size="large" 
                     placeholder="分辨率"
                     disabled={!isHailuo02Model()}
                   >
                     {getAvailableResolutions().map(option => (
                       <Option key={option.value} value={option.value}>
                         {option.label}
                       </Option>
                     ))}
                   </Select>
                </Form.Item>
               </Col>

               <Col span={6}>
                <Form.Item 
                   name="duration" 
                  style={{ marginBottom: 0 }}
                >
                   <Select 
                     size="large" 
                     placeholder="时长"
                     disabled={!isHailuo02Model()}
                   >
                     {getAvailableDurations().map(option => (
                       <Option key={option.value} value={option.value}>
                         {option.label}
                       </Option>
                     ))}
                  </Select>
                </Form.Item>
               </Col>
              
              <Col span={4}>
                <Button
                  type="text"
                  icon={<SettingOutlined />}
                  size="large"
                  onClick={handleOpenCameraPanel}
                  style={{
                    width: '100%',
                    height: '40px',
                    color: selectedMovements.length > 0 ? '#FF8C00' : '#cccccc',
                    border: '1px solid ' + (selectedMovements.length > 0 ? '#FF8C00' : 'rgba(255, 255, 255, 0.1)'),
                    background: selectedMovements.length > 0 ? 'rgba(255, 140, 0, 0.1)' : 'rgba(255, 255, 255, 0.05)'
                  }}
                >
                  运镜控制
                  {selectedMovements.length > 0 && (
                    <span style={{ marginLeft: '4px' }}>({selectedMovements.length})</span>
                  )}
            </Button>
              </Col>
            </Row>

      {/* 生成按钮 */}
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                 <Text style={{ color: '#cccccc' }}>生成数量:</Text>
                 <Select 
                   defaultValue={1} 
                   size="small" 
                   style={{ width: '60px' }}
                   disabled
                 >
                   <Option value={1}>1</Option>
                 </Select>
               </div>

      <Button
        type="primary"
        size="large"
        icon={<SendOutlined />}
        loading={loading}
        onClick={handleSubmit}
        style={{ 
          height: '48px',
                   padding: '0 32px',
          fontSize: '16px',
                   backgroundColor: '#FF8C00',
                   borderColor: '#FF8C00',
                   borderRadius: '24px',
                   fontWeight: 'bold'
        }}
      >
                 {loading ? '生成中...' : '生成'}
      </Button>
             </div>
          </div>
        </Form>
      </div>

      {/* 运镜控制面板 */}
      {showCameraPanel && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          onClick={handleCancelCameraPanel}
        >
          <div
            style={{
              width: '80%',
              maxWidth: '800px',
              height: '70%',
              background: '#1B1D22',
              borderRadius: '16px',
              padding: '24px',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 关闭按钮 */}
            <Button
              type="text"
              onClick={handleCancelCameraPanel}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                color: '#cccccc',
                fontSize: '18px',
                width: 'auto',
                height: 'auto',
                padding: '4px 8px'
              }}
            >
              ✕
            </Button>
            
            <CameraMovementSelector
              selectedMovements={selectedMovements}
              onSelectionChange={handleCameraMovementChange}
              disabled={loading}
              modelSupported={isModelSupportCameraMovement()}
            />
            
            {/* 底部操作按钮 */}
            <div style={{ 
              position: 'absolute', 
              bottom: '24px', 
              right: '24px',
              display: 'flex',
              gap: '12px'
            }}>
              <Button 
                onClick={handleCancelCameraPanel}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                  color: '#cccccc'
                }}
              >
                取消
              </Button>
              <Button 
                type="primary"
                onClick={handleCloseCameraPanel}
                style={{
                  background: '#FF8C00',
                  borderColor: '#FF8C00'
                }}
              >
                确定应用
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoGenerationForm;
