import React, { useEffect } from 'react';
import { Result, Button, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  VideoCameraOutlined
} from '@ant-design/icons';
import { RootState } from '../../store';
import PageLayout from '../../components/layout/PageLayout';
import { subscriptionService } from '../../services/subscriptionService';
import { updateSubscription } from '../../store/subscriptionSlice';
import { SubscriptionTier, SubscriptionStatus } from '../../types/subscription';

const PaymentSuccessPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const authState = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const processPaymentSuccess = async () => {
      try {
        // 等待认证状态加载完成
        if (authState.loading) {
          return;
        }

        // 检查用户是否已登录
        if (!authState.isAuthenticated) {
          navigate('/auth/login');
          return;
        }

        // 等待PayPal webhook处理完成
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 获取最新的订阅信息并更新状态
        const stats = await subscriptionService.getSubscriptionStats();
        dispatch(updateSubscription({
          currentTier: stats.current_tier as SubscriptionTier,
          status: stats.current_status as SubscriptionStatus,
          remainingCredits: stats.remaining_credits,
          totalCredits: stats.total_credits,
          loading: false
        }));

        message.success(t('paymentSuccess.processingSuccess'));

        // 3秒后自动跳转到工作台
        setTimeout(() => {
          navigate('/workspace');
        }, 3000);

      } catch (error: any) {
        console.error('❌ 处理支付成功回调失败:', error);
        message.error(t('paymentSuccess.processingError'));
        // 出错时跳转到个人资料页面
        setTimeout(() => {
          navigate('/profile#subscription');
        }, 2000);
      }
    };

    processPaymentSuccess();
  }, [authState.isAuthenticated, authState.loading, navigate, dispatch, t]);

  return (
    <PageLayout>
      <div style={{ maxWidth: 600, margin: '40px auto', padding: '0 24px' }}>
        <Result
          status="success"
          title={t('paymentSuccess.title')}
          subTitle={t('paymentSuccess.subtitle')}
          extra={[
            <Button
              key="workspace"
              type="primary"
              size="large"
              icon={<VideoCameraOutlined />}
              onClick={() => navigate('/workspace')}
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00'
              }}
            >
              {t('paymentSuccess.startCreating')}
            </Button>
          ]}
        />

        <div style={{ textAlign: 'center', marginTop: 24, color: '#999' }}>
          {t('paymentSuccess.autoRedirect')}
        </div>
      </div>
    </PageLayout>
  );
};

export default PaymentSuccessPage; 