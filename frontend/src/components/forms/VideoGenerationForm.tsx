import React, { useState, useEffect } from 'react';
import { 
  Form, 
  Input, 
  Select, 
  Button, 
  Typography, 
  Tabs, 
  Upload, 
  Tag,
  message,
  Row,
  Col
} from 'antd';
import { 
  SendOutlined, 
  UploadOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { RcFile } from 'antd/es/upload';
import CameraMovementSelector from '../video/CameraMovementSelector';
import { CameraMovement, formatCameraMovementsForPrompt } from '../../constants/cameraMovements';
import CreditCalculator, { CreditCalculationResult } from '../../utils/creditCalculator';
import { VideoService } from '../../services/videoService';
import { useResponsive } from '../../hooks/useResponsive';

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
  first_frame_image_url?: string;
}

interface VideoGenerationFormProps {
  onSubmit: (data: VideoGenerationFormData) => void;
  loading?: boolean;
  userCredits?: number;
  creditCost?: number; // 保留向后兼容，但已被动态计算替代
  className?: string;
}

const VideoGenerationForm: React.FC<VideoGenerationFormProps> = ({
  onSubmit,
  loading = false,
  userCredits = 0,
  creditCost = 30,
  className
}) => {
  const { t, i18n } = useTranslation();
  const { isMobile } = useResponsive();
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState<'text_to_video' | 'image_to_video'>('text_to_video');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [selectedMovements, setSelectedMovements] = useState<CameraMovement[]>([]);
  const [cachedImageFile, setCachedImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [showCameraPanel, setShowCameraPanel] = useState<boolean>(false);
  const [originalMovements, setOriginalMovements] = useState<CameraMovement[]>([]);
  
  // 积分计算状态
  const [calculatedCredits, setCalculatedCredits] = useState<number>(30); // 默认30积分

  // 简化积分计算
  useEffect(() => {
    if (selectedModel) {
      try {
        const formValues = form.getFieldsValue();
        const duration = formValues.duration || 6;
        const resolution = formValues.resolution || (selectedModel === 'MiniMax-Hailuo-02' ? '512P' : '720P');
        
        const calculation = CreditCalculator.calculateCredits(
          selectedModel,
          duration,
          resolution,
          selectedMovements
        );
        
        setCalculatedCredits(calculation.credits);
      } catch (error) {
        console.error('积分计算失败:', error);
        setCalculatedCredits(30);
      }
    }
  }, [selectedModel, selectedMovements, form]);

  // 简化表单变化处理
  const handleFormChange = () => {
    // 简单延迟重新计算
    setTimeout(() => {
      if (selectedModel) {
        try {
          const formValues = form.getFieldsValue();
          const duration = formValues.duration || 6;
          const resolution = formValues.resolution || (selectedModel === 'MiniMax-Hailuo-02' ? '512P' : '720P');
          
          const calculation = CreditCalculator.calculateCredits(
            selectedModel,
            duration,
            resolution,
            selectedMovements
          );
          
          setCalculatedCredits(calculation.credits);
        } catch (error) {
          console.error('积分计算失败:', error);
        }
      }
    }, 100);
  };

  // 初始化默认模型
  useEffect(() => {
    if (!selectedModel) {
      const models = activeTab === 'text_to_video' 
        ? [
            { name: 'MiniMax-Hailuo-02', supports_camera_movement: true, supports_text_to_video: true },
            { name: 'T2V-01-Director', supports_camera_movement: true, supports_text_to_video: true }
          ]
        : [
            { name: 'MiniMax-Hailuo-02', supports_camera_movement: true, supports_image_to_video: true },
            { name: 'I2V-01-Director', supports_camera_movement: true, supports_image_to_video: true },
            { name: 'I2V-01-live', supports_camera_movement: false, supports_image_to_video: true }
          ];
      
      const defaultModel = models[0]?.name;
      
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

  // 处理Tab切换（混合方案：清理缓存）
  const handleTabChange = (key: string) => {
    const newActiveTab = key as 'text_to_video' | 'image_to_video';

    // 🔥 清理图片缓存和预览URL
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setCachedImageFile(null);

    setActiveTab(newActiveTab);

    // 重置表单
    form.resetFields();
    setSelectedMovements([]);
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
      const movementPrompt = formatCameraMovementsForPrompt(selectedMovements, i18n.language);
      
      // 移除之前的运镜描述（匹配[运镜]格式，支持中英文）
      let newPrompt = currentPrompt.replace(/\[[^\]]*(?:[左右推拉上下变焦晃动跟随固定]|Move|Pan|Push|Pull|Tilt|Zoom|Shake|Follow|Fixed)[^\]]*\]/g, '');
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
      const currentDuration = form.getFieldValue('duration') || 6;
      if (currentDuration === 6) {
        return [
          { value: '512P', label: '512P (经济 10积分)' },
          { value: '768P', label: '768P (标准 30积分)' },
          { value: '1080P', label: '1080P (高清 60积分)' }
        ];
      } else if (currentDuration === 10) {
        return [
          { value: '512P', label: '512P (轻量 15积分)' },
          { value: '768P', label: '768P (高级 60积分)' }
        ];
      }
      // 默认返回所有选项
      return [
        { value: '512P', label: '512P (经济 10积分)' },
        { value: '768P', label: '768P (标准 30积分)' },
        { value: '1080P', label: '1080P (高清 60积分)' }
      ];
    }
    // 01系列模型使用720P
    return [{ value: '720P', label: t('workspace.resolution720pFixed') }];
  };

  // 获取可用的时长选项
  const getAvailableDurations = () => {
    if (isHailuo02Model()) {
      return [
        { value: 6, label: '6s' },
        { value: 10, label: '10s' }
      ];
    }
    return [{ value: 6, label: t('workspace.duration6sFixed') }];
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
      // 如果是Hailuo-02模型，设置为默认的512P（经济选项）
      const currentResolution = form.getFieldValue('resolution');
      if (!currentResolution || currentResolution === '720P') {
        form.setFieldsValue({
          resolution: '512P'
        });
      }
    }
    
    // 🔥 触发积分重新计算（通过useEffect依赖项）
    // selectedModel状态变化会触发useEffect重新计算
  };

  // 🔥 处理分辨率变更 - 触发积分重新计算
  const handleResolutionChange = (resolution: string) => {
    form.setFieldsValue({ resolution });
    // 表单值变化会通过useEffect监听触发重新计算
  };

  // 🔥 处理时长变更 - 触发积分重新计算
  const handleDurationChange = (duration: number) => {
    form.setFieldsValue({ duration });

    // 如果是Hailuo-02模型，检查分辨率兼容性
    if (isHailuo02Model()) {
      const currentResolution = form.getFieldValue('resolution');

      // 如果选择10秒时长，但当前分辨率是1080P，则重置为768P
      if (duration === 10 && currentResolution === '1080P') {
        form.setFieldsValue({ resolution: '768P' });
        message.info('10秒时长不支持1080P分辨率，已自动调整为768P');
      }
    }

    // 表单值变化会通过useEffect监听触发重新计算
  };

  // 处理图片上传（混合方案：只缓存，不立即上传）
  const handleImageUpload = async (file: RcFile) => {
    try {
      // 1. 文件大小检查 (最大20MB)
      const maxSize = 20 * 1024 * 1024; // 20MB
      if (file.size > maxSize) {
        message.error(t('Image file size cannot exceed 20MB'));
        return false;
      }

      // 2. 文件格式检查
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        message.error(t('Only JPG, JPEG, PNG formats are supported'));
        return false;
      }

      // 3. 图片尺寸检查
      const dimensionCheck = await VideoService.validateImageDimensions(file);
      if (!dimensionCheck.valid) {
        message.error(dimensionCheck.error);
        return false;
      }

      // 4. 🔥 混合方案：缓存File对象，显示本地预览
      setCachedImageFile(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      form.setFieldsValue({ first_frame_image_url: 'cached' }); // 标记有图片缓存

      // 5. 建议16:9比例，但不强制
      if (dimensionCheck.dimensions) {
        const aspectRatio = dimensionCheck.dimensions.width / dimensionCheck.dimensions.height;
        if (Math.abs(aspectRatio - 16/9) > 0.2) {
          message.warning(t('Recommended to use 16:9 aspect ratio images for best results'));
        }
      }

      message.success(t('Image selected successfully'));
      return false; // 阻止Upload组件的默认行为
    } catch (error) {
      console.error('图片处理失败:', error);
      message.error('Image processing failed');
      return false;
    }
  };

  // 表单提交（混合方案：生成时才上传图片）
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      // 🔥 使用动态计算的积分进行检查
      const requiredCredits = calculatedCredits;
      if (userCredits < requiredCredits) {
        message.error(t('Insufficient credits, please upgrade plan or purchase credits'));
        return;
      }

      // 🔥 验证配置有效性
      const validation = CreditCalculator.validateConfiguration(
        selectedModel,
        values.duration || 6,
        values.resolution || (selectedModel === 'MiniMax-Hailuo-02' ? '768P' : '720P')
      );

      if (!validation.valid) {
        message.error(validation.error || 'Invalid configuration');
        return;
      }

      let firstFrameImageUrl: string | undefined = undefined;

      // 🔥 混合方案：图生视频时才上传缓存的图片
      if (activeTab === 'image_to_video' && cachedImageFile) {
        const hideLoading = message.loading('Uploading image...', 0);
        try {
          const uploadResult = await VideoService.uploadImage(cachedImageFile);
          firstFrameImageUrl = uploadResult.image_url;
          hideLoading();
        } catch (error) {
          hideLoading();
          console.error('图片上传失败:', error);
          message.error('Image upload failed, please try again');
          return;
        }
      }

      const formData: VideoGenerationFormData = {
        task_type: activeTab,
        model: selectedModel,
        prompt: values.prompt,
        duration: values.duration || 6,
        resolution: values.resolution || (selectedModel === 'MiniMax-Hailuo-02' ? '512P' : '720P'),
        camera_movements: selectedMovements,
        prompt_optimizer: values.prompt_optimizer !== false,
        first_frame_image_url: firstFrameImageUrl,
      };

      onSubmit(formData);
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  };

  // 获取过滤后的模型列表 - 🔥 只使用官方支持的模型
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

  // 🔥 清理内存中的预览URL
  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);



  return (
    <div className={className} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部标签页 */}
      <div style={{ marginBottom: '20px' }}>
        <Tabs 
          activeKey={activeTab} 
          onChange={handleTabChange} 
          size="large"
        >
          <TabPane tab={t('workspace.textToVideo')} key="text_to_video" />
          <TabPane tab={t('workspace.imageToVideo')} key="image_to_video" />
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
            onValuesChange={handleFormChange}
          style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
        >
          {/* 图片上传区域 - 仅在图生视频时显示 */}
          {activeTab === 'image_to_video' && (
            <Form.Item
              name="first_frame_image_url"
              rules={[{ required: true, message: t('Please upload first frame image') }]}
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
                      alt="Preview" 
                      style={{ 
                        maxWidth: '100%', 
                        maxHeight: '180px',
                        objectFit: 'contain',
                        borderRadius: '8px'
                      }} 
                    />
                    <p style={{ marginTop: '8px', color: '#cccccc' }}>
                      {t('workspace.dragClickUpload')}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p><UploadOutlined style={{ fontSize: '48px', color: '#666' }} /></p>
                    <p style={{ color: '#cccccc', fontSize: '16px' }}>{t('workspace.dragClickUploadFirstFrame')}</p>
                    <p style={{ color: '#888', fontSize: '14px' }}>{t('workspace.supportFormats')}</p>
                  </div>
                )}
              </Upload.Dragger>
            </Form.Item>
          )}

          {/* 提示词输入 */}
            <Form.Item
              name="prompt"
            rules={[
              { required: activeTab === 'text_to_video', message: t('Please enter video description') },
              { max: 2000, message: t('Description cannot exceed 2000 characters') }
            ]}
            style={{ flex: 1, marginBottom: '20px', display: 'flex', flexDirection: 'column' }}
            >
              <TextArea
              placeholder={
                activeTab === 'text_to_video'
                  ? t('workspace.textToVideoPlaceholder')
                  : t('workspace.imageToVideoPlaceholder')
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
            {/* 2x2 网格布局 */}
            {/* 第一行：模型选择 + 分辨率 */}
            <Row gutter={isMobile ? [0, 12] : 16} style={{ marginBottom: '16px' }}>
              <Col span={isMobile ? 24 : 12}>
                <Form.Item
                  name="model"
                  rules={[{ required: true, message: t('Please select model') }]}
                  style={{ marginBottom: 0 }}
                >
                  <Select
                    value={selectedModel}
                    onChange={handleModelChange}
                    size="large"
                    placeholder="Select Model"
                    style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      height: '40px'
                    }}
                  >
                    {filteredModels.map(model => (
                      <Option key={model.name} value={model.name}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span>{model.name}</span>
                          {model.name.includes('02') && (
                            <Tag style={{ marginLeft: '8px', backgroundColor: '#FF8C00', color: 'white', fontSize: '12px', padding: '0 6px' }}>
                              {t('workspace.new')}
                            </Tag>
                          )}
                        </div>
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>

              <Col span={isMobile ? 24 : 12}>
                <Form.Item
                  name="resolution"
                  style={{ marginBottom: 0 }}
                >
                  <Select
                    size="large"
                    placeholder={t('workspace.resolution')}
                    disabled={!isHailuo02Model()}
                    onChange={handleResolutionChange}
                    style={{ height: '40px' }}
                  >
                    {getAvailableResolutions().map(option => (
                      <Option key={option.value} value={option.value}>
                        {option.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            {/* 第二行：时长选择 + 运镜控制 */}
            <Row gutter={isMobile ? [0, 12] : 16} style={{ marginBottom: '16px', alignItems: 'center' }}>
              <Col span={isMobile ? 24 : 12}>
                <Form.Item
                  name="duration"
                  style={{ marginBottom: 0 }}
                >
                  <Select
                    size="large"
                    placeholder="Duration"
                    disabled={!isHailuo02Model()}
                    onChange={handleDurationChange}
                    style={{ height: '40px' }}
                  >
                    {getAvailableDurations().map(option => (
                      <Option key={option.value} value={option.value}>
                        {option.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>

              <Col span={isMobile ? 24 : 12}>
                <Button
                  icon={<SettingOutlined />}
                  size="large"
                  onClick={handleOpenCameraPanel}
                  style={{
                    width: '100%',
                    height: isMobile ? '48px' : '40px',
                    color: selectedMovements.length > 0 ? '#FF8C00' : '#cccccc',
                    border: '1px solid ' + (selectedMovements.length > 0 ? '#FF8C00' : 'rgba(255, 255, 255, 0.1)'),
                    background: selectedMovements.length > 0 ? 'rgba(255, 140, 0, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '8px',
                    fontSize: isMobile ? '14px' : '12px'
                  }}
                >
                  {t('workspace.cameraControl')}
                  {selectedMovements.length > 0 && (
                    <span style={{ marginLeft: '4px' }}>({selectedMovements.length})</span>
                  )}
                </Button>
              </Col>
            </Row>

      {/* 生成按钮区域 */}
             <div style={{ display: 'flex', justifyContent: 'center', marginTop: '16px' }}>
                 <Button
                   type="primary"
                   size="large"
                   icon={<SendOutlined />}
                   loading={loading}
                   onClick={handleSubmit}
                   disabled={userCredits < calculatedCredits}
                   style={{
                     height: isMobile ? '48px' : '56px',
                     padding: isMobile ? '0 24px' : '0 48px',
                     fontSize: '16px',
                     backgroundColor: userCredits >= calculatedCredits ? '#FF8C00' : '#666',
                     borderColor: userCredits >= calculatedCredits ? '#FF8C00' : '#666',
                     borderRadius: isMobile ? '8px' : '28px',
                     fontWeight: 'bold',
                     minWidth: isMobile ? '100%' : '240px',
                     width: isMobile ? '100%' : 'auto'
                   }}
                 >
                   {loading ? t('workspace.generating') : t('workspace.generateWithCredits', { credits: calculatedCredits })}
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
              width: isMobile ? '95%' : '80%',
              maxWidth: isMobile ? '100vw' : '800px',
              height: isMobile ? '90%' : '75%',
              background: '#1B1D22',
              borderRadius: '16px',
              padding: isMobile ? '16px' : '24px',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column'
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
                padding: '4px 8px',
                zIndex: 10
              }}
            >
              ✕
            </Button>

            {/* 运镜选择器容器 */}
            <div style={{
              flex: 1,
              overflow: 'hidden',
              paddingBottom: '80px' // 为底部按钮留出空间
            }}>
              <CameraMovementSelector
                selectedMovements={selectedMovements}
                onSelectionChange={handleCameraMovementChange}
                disabled={loading}
                modelSupported={isModelSupportCameraMovement()}
              />
            </div>

            {/* 底部操作按钮 */}
            <div style={{
              position: 'absolute',
              bottom: isMobile ? '16px' : '24px',
              left: isMobile ? '16px' : '24px',
              right: isMobile ? '16px' : '24px',
              display: 'flex',
              justifyContent: isMobile ? 'space-between' : 'flex-end',
              gap: '12px',
              background: '#1B1D22',
              paddingTop: '16px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <Button
                onClick={handleCancelCameraPanel}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                  color: '#cccccc',
                  height: isMobile ? '44px' : 'auto',
                  flex: isMobile ? 1 : 'none'
                }}
              >
                Cancel
              </Button>
              <Button
                type="primary"
                onClick={handleCloseCameraPanel}
                style={{
                  background: '#FF8C00',
                  borderColor: '#FF8C00',
                  height: isMobile ? '44px' : 'auto',
                  flex: isMobile ? 1 : 'none'
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoGenerationForm;
