import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, message, Typography, Avatar, Space, Divider } from 'antd';
import { UserOutlined, MailOutlined, PhoneOutlined, EditOutlined, SaveOutlined } from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { updateUser } from '../../store/authSlice';
import PageLayout from '../../components/layout/PageLayout';

const { Title, Text } = Typography;

interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  phone?: string;
  avatar?: string;
  language: string;
  createdAt: string;
}

const ProfilePage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form] = Form.useForm();
  const dispatch = useDispatch();
  
  // 从Redux状态获取用户信息
  const authState = useSelector((state: RootState) => state.auth);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // 初始化用户资料
  useEffect(() => {
    if (authState.user) {
      const profile: UserProfile = {
        id: authState.user.id,
        email: authState.user.email,
        fullName: authState.user.fullName,
        phone: '', // 这个字段需要从API获取
        language: authState.user.language,
        createdAt: '2024-01-01' // 这个字段需要从API获取
      };
      setUserProfile(profile);
      form.setFieldsValue(profile);
    }
  }, [authState.user, form]);

  const handleSave = async (values: Partial<UserProfile>) => {
    setLoading(true);
    try {
      // TODO: 调用真实的API更新用户资料
      // 目前先更新Redux状态和本地状态
      if (values.fullName) {
        dispatch(updateUser({
          fullName: values.fullName,
          language: values.language || 'zh'
        }));
      }
      
      // 更新本地状态
      setUserProfile(prev => prev ? { ...prev, ...values } : null);
      setEditing(false);
      message.success('个人资料更新成功');
    } catch (error: any) {
      console.error('更新用户资料失败:', error);
      message.error('更新失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (userProfile) {
      form.setFieldsValue(userProfile);
    }
    setEditing(false);
  };

  // 如果没有用户信息，显示加载状态
  if (!userProfile) {
    return (
      <PageLayout>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px' }}>
          <Card loading />
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px' }}>
        <Card>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <Avatar
              size={80}
              icon={<UserOutlined />}
              src={userProfile.avatar}
              style={{ marginBottom: 16 }}
            />
            <Title level={3} style={{ margin: 0 }}>
              {userProfile.fullName}
            </Title>
            <Text type="secondary">{userProfile.email}</Text>
          </div>

          <Divider />

          <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: 24 }}>
            <Title level={4} style={{ margin: 0 }}>
              个人信息
            </Title>
            {!editing && (
              <Button
                icon={<EditOutlined />}
                onClick={() => setEditing(true)}
              >
                编辑
              </Button>
            )}
          </div>

          <Form
            form={form}
            layout="vertical"
            initialValues={userProfile}
            onFinish={handleSave}
            disabled={!editing}
          >
            <Form.Item
              label="邮箱地址"
              name="email"
              rules={[
                { required: true, message: '请输入邮箱地址' },
                { type: 'email', message: '请输入有效的邮箱地址' }
              ]}
            >
              <Input
                prefix={<MailOutlined />}
                placeholder="邮箱地址"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </Form.Item>

            <Form.Item
              label="姓名"
              name="fullName"
              rules={[{ required: true, message: '请输入姓名' }]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder="姓名"
              />
            </Form.Item>

            <Form.Item
              label="手机号码"
              name="phone"
            >
              <Input
                prefix={<PhoneOutlined />}
                placeholder="手机号码"
              />
            </Form.Item>

            <Form.Item
              label="注册时间"
            >
              <Input
                value={userProfile.createdAt}
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </Form.Item>

            {editing && (
              <Form.Item>
                <Space>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={loading}
                    icon={<SaveOutlined />}
                  >
                    保存
                  </Button>
                  <Button onClick={handleCancel}>
                    取消
                  </Button>
                </Space>
              </Form.Item>
            )}
          </Form>

          <Divider />

          <div>
            <Title level={4}>账户设置</Title>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button block>修改密码</Button>
              <Button block>语言设置</Button>
              <Button block>通知设置</Button>
            </Space>
          </div>
        </Card>
      </div>
    </PageLayout>
  );
};

export default ProfilePage;
