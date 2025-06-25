import React, { useState, useEffect } from 'react';
import { 
  Form, 
  Input, 
  Select, 
  Button, 
  Card, 
  Typography, 
  Tabs, 
  Upload, 
  Switch,
  Slider,
  Space,
  Tag,
  Alert,
  message
} from 'antd';
import { 
  SendOutlined, 
  PictureOutlined, 
  UploadOutlined,
  InfoCircleOutlined 
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { RcFile } from 'antd/es/upload';
import CameraMovementSelector from '../video/CameraMovementSelector';
import { CameraMovement } from '../../constants/cameraMovements';

const { Title, Text, Paragraph } = Typography;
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
  availableModels?: any[];
  userCredits?: number;
  creditCost?: number;
  className?: string;
}

const VideoGenerationForm: React.FC<VideoGenerationFormProps> = ({
  onSubmit,
  loading = false,
  availableModels = [],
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

  // 初始化默认模型
  useEffect(() => {
    if (availableModels.length > 0 && !selectedModel) {
      const defaultModel = activeTab === 'text_to_video' 
        ? availableModels.find(m => m.supports_text_to_video)?.name || availableModels[0]?.name
        : availableModels.find(m => m.supports_image_to_video)?.name || availableModels[0]?.name;
      
      if (defaultModel) {
        setSelectedModel(defaultModel);
        form.setFieldsValue({ model: defaultModel });
      }
    }
  }, [availableModels, activeTab, selectedModel, form]);

  // 获取当前模型信息
  const getCurrentModelInfo = () => {
    return availableModels.find(m => m.name === selectedModel);
  };

  // 检查是否支持运镜
  const isModelSupportCameraMovement = () => {
    const modelInfo = getCurrentModelInfo();
    return modelInfo?.supports_camera_movement || false;
  };

  // 处理Tab切换
  const handleTabChange = (key: string) => {
    const newActiveTab = key as 'text_to_video' | 'image_to_video';
    setActiveTab(newActiveTab);
    
    // 重置表单
    form.resetFields();
    setSelectedMovements([]);
    setUploadedImage('');
    setImagePreview('');
    
    // 更新模型选择
    const defaultModel = newActiveTab === 'text_to_video' 
      ? availableModels.find(m => m.supports_text_to_video)?.name
      : availableModels.find(m => m.supports_image_to_video)?.name;
    
    if (defaultModel) {
      setSelectedModel(defaultModel);
      form.setFieldsValue({ model: defaultModel });
    }
  };

  // 处理模型变更
  const handleModelChange = (model: string) => {
    setSelectedModel(model);
    
    // 如果新模型不支持运镜，清空运镜选择
    const modelInfo = availableModels.find(m => m.name === model);
    if (!modelInfo?.supports_camera_movement) {
      setSelectedMovements([]);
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
        resolution: values.resolution || '720p',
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
    return availableModels.filter(model => {
      if (activeTab === 'text_to_video') {
        return model.supports_text_to_video;
      } else {
        return model.supports_image_to_video;
      }
    });
  };

  const currentModelInfo = getCurrentModelInfo();
  const filteredModels = getFilteredModels();

  return (
    <Card 
      className={className}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Title level={4} style={{ margin: 0 }}>
            {t('视频生成')}
          </Title>
          <div style={{ fontSize: '14px' }}>
            <Text type="secondary">{t('可用积分')}: </Text>
            <Text strong style={{ color: userCredits >= creditCost ? '#52c41a' : '#ff4d4f' }}>
              {userCredits}
            </Text>
            <Text type="secondary"> / {t('消耗')}: {creditCost}</Text>
          </div>
        </div>
      }
      style={{ height: 'fit-content' }}
    >
      <Tabs activeKey={activeTab} onChange={handleTabChange} centered>
        <TabPane 
          tab={
            <Space>
              <SendOutlined />
              {t('文本生成视频')}
            </Space>
          } 
          key="text_to_video"
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              duration: 6,
              resolution: '720p',
              prompt_optimizer: true
            }}
          >
            {/* 提示词输入 */}
            <Form.Item
              name="prompt"
              label={t('视频描述')}
              rules={[
                { required: true, message: t('请输入视频描述') },
                { max: 2000, message: t('描述不能超过2000字符') }
              ]}
            >
              <TextArea
                rows={4}
                placeholder={t('请详细描述您想生成的视频内容，包括场景、动作、风格等...')}
                showCount
                maxLength={2000}
              />
            </Form.Item>

            {/* 模型选择 */}
            <Form.Item
              name="model"
              label={t('模型选择')}
              rules={[{ required: true, message: t('请选择模型') }]}
            >
              <Select value={selectedModel} onChange={handleModelChange}>
                {filteredModels.map(model => (
                  <Option key={model.name} value={model.name}>
                    <div>
                      <Text>{model.name}</Text>
                      {model.supports_camera_movement && (
                        <Tag color="blue" style={{ marginLeft: '8px' }}>
                          {t('支持运镜')}
                        </Tag>
                      )}
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>

            {/* 基础参数 */}
            <Form.Item label={t('基础参数')}>
              <Space size="large" wrap>
                <Form.Item 
                  name="duration" 
                  label={t('时长(秒)')} 
                  style={{ marginBottom: 0 }}
                >
                  <Slider
                    min={6}
                    max={currentModelInfo?.max_duration || 10}
                    step={1}
                    marks={{ 6: '6s', 10: '10s' }}
                    style={{ width: '120px' }}
                  />
                </Form.Item>

                <Form.Item 
                  name="resolution" 
                  label={t('分辨率')} 
                  style={{ marginBottom: 0 }}
                >
                  <Select style={{ width: '120px' }}>
                    <Option value="720p">720P</Option>
                    <Option value="1080p">1080P</Option>
                  </Select>
                </Form.Item>

                <Form.Item 
                  name="prompt_optimizer" 
                  label={t('提示词优化')} 
                  style={{ marginBottom: 0 }}
                  valuePropName="checked"
                >
                  <Switch size="small" />
                </Form.Item>
              </Space>
            </Form.Item>
          </Form>
        </TabPane>

        <TabPane 
          tab={
            <Space>
              <PictureOutlined />
              {t('图像生成视频')}
            </Space>
          } 
          key="image_to_video"
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              duration: 6,
              resolution: '720p',
              prompt_optimizer: true
            }}
          >
            {/* 图片上传 */}
            <Form.Item
              name="first_frame_image"
              label={t('首帧图片')}
              rules={[{ required: true, message: t('请上传首帧图片') }]}
            >
              <Upload.Dragger
                accept="image/*"
                showUploadList={false}
                beforeUpload={handleImageUpload}
                style={{ marginBottom: '16px' }}
              >
                {imagePreview ? (
                  <div>
                    <img 
                      src={imagePreview} 
                      alt="预览" 
                      style={{ 
                        maxWidth: '100%', 
                        maxHeight: '200px',
                        objectFit: 'contain'
                      }} 
                    />
                    <p style={{ marginTop: '8px' }}>
                      <Text type="secondary">{t('点击或拖拽替换图片')}</Text>
                    </p>
                  </div>
                ) : (
                  <div>
                    <p><UploadOutlined style={{ fontSize: '48px', color: '#999' }} /></p>
                    <p>{t('点击或拖拽上传图片')}</p>
                    <p><Text type="secondary">{t('支持 JPG、PNG 格式，建议尺寸 16:9')}</Text></p>
                  </div>
                )}
              </Upload.Dragger>
            </Form.Item>

            {/* 可选提示词 */}
            <Form.Item
              name="prompt"
              label={t('补充描述（可选）')}
              rules={[{ max: 1000, message: t('描述不能超过1000字符') }]}
            >
              <TextArea
                rows={3}
                placeholder={t('可选择添加对视频内容的补充描述...')}
                showCount
                maxLength={1000}
              />
            </Form.Item>

            {/* 其他参数同文本转视频 */}
            <Form.Item
              name="model"
              label={t('模型选择')}
              rules={[{ required: true, message: t('请选择模型') }]}
            >
              <Select value={selectedModel} onChange={handleModelChange}>
                {filteredModels.map(model => (
                  <Option key={model.name} value={model.name}>
                    <div>
                      <Text>{model.name}</Text>
                      {model.supports_camera_movement && (
                        <Tag color="blue" style={{ marginLeft: '8px' }}>
                          {t('支持运镜')}
                        </Tag>
                      )}
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>

            {/* 基础参数 */}
            <Form.Item label={t('基础参数')}>
              <Space size="large" wrap>
                <Form.Item 
                  name="duration" 
                  label={t('时长(秒)')} 
                  style={{ marginBottom: 0 }}
                >
                  <Slider
                    min={6}
                    max={currentModelInfo?.max_duration || 10}
                    step={1}
                    marks={{ 6: '6s', 10: '10s' }}
                    style={{ width: '120px' }}
                  />
                </Form.Item>

                <Form.Item 
                  name="resolution" 
                  label={t('分辨率')} 
                  style={{ marginBottom: 0 }}
                >
                  <Select style={{ width: '120px' }}>
                    <Option value="720p">720P</Option>
                    <Option value="1080p">1080P</Option>
                  </Select>
                </Form.Item>

                <Form.Item 
                  name="prompt_optimizer" 
                  label={t('提示词优化')} 
                  style={{ marginBottom: 0 }}
                  valuePropName="checked"
                >
                  <Switch size="small" />
                </Form.Item>
              </Space>
            </Form.Item>
          </Form>
        </TabPane>
      </Tabs>

      {/* 运镜选择 */}
      <div style={{ marginTop: '16px' }}>
        <CameraMovementSelector
          selectedMovements={selectedMovements}
          onSelectionChange={setSelectedMovements}
          disabled={loading}
          modelSupported={isModelSupportCameraMovement()}
        />
      </div>

      {/* 积分不足警告 */}
      {userCredits < creditCost && (
        <Alert
          message={t('积分不足')}
          description={t('当前积分不足以生成视频，请升级套餐或购买更多积分')}
          type="warning"
          showIcon
          style={{ marginTop: '16px' }}
          action={
            <Button size="small" type="primary">
              {t('升级套餐')}
            </Button>
          }
        />
      )}

      {/* 生成按钮 */}
      <Button
        type="primary"
        size="large"
        icon={<SendOutlined />}
        loading={loading}
        disabled={userCredits < creditCost}
        onClick={handleSubmit}
        block
        style={{ 
          marginTop: '24px',
          height: '48px',
          fontSize: '16px',
          backgroundColor: '#ff6b35',
          borderColor: '#ff6b35'
        }}
      >
        {loading ? t('生成中...') : `${t('开始生成')} (-${creditCost} ${t('积分')})`}
      </Button>
    </Card>
  );
};

export default VideoGenerationForm;
