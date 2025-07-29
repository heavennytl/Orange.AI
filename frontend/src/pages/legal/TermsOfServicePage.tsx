import React from 'react';
import { Typography, Card } from 'antd';
import { useTranslation } from 'react-i18next';
import PageLayout from '../../components/layout/PageLayout';
import './LegalPage.css';

const { Title, Paragraph, Text } = Typography;

const TermsOfServicePage: React.FC = () => {
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';

  const renderChineseContent = () => (
    <div className="legal-content">
      <Title level={1} style={{ color: '#FF8C00', textAlign: 'center', marginBottom: 32 }}>
        Orange.ai 服务条款
      </Title>
      
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <Text style={{ color: '#999' }}>
          生效日期: 2025年1月20日 | 最后更新: 2025年1月20日
        </Text>
      </div>

      <div className="legal-section">
        <Title level={2}>1. 服务概述</Title>
        <Paragraph>
          欢迎使用Orange.ai！我们是一个基于人工智能技术的视频生成平台，为全球用户提供专业的AI视频创作服务。
        </Paragraph>
        <Paragraph>
          本服务条款（"条款"）是您与Orange.ai（"我们"、"平台"）之间关于使用Orange.ai平台服务的法律协议。使用我们的服务即表示您同意受本条款约束。
        </Paragraph>
      </div>

      <div className="legal-section">
        <Title level={2}>2. 服务内容</Title>
        
        <Title level={3}>2.1 核心功能</Title>
        <ul>
          <li><strong>文本转视频</strong>: 基于您的文字描述生成AI视频</li>
          <li><strong>图片转视频</strong>: 将静态图片转换为动态视频</li>
          <li><strong>15种运镜方式</strong>: 专业的摄像机运动控制</li>
          <li><strong>多种分辨率</strong>: 支持不同质量的视频输出</li>
          <li><strong>双语界面</strong>: 中英文界面切换</li>
        </ul>

        <Title level={3}>2.2 技术规格</Title>
        <ul>
          <li><strong>视频时长</strong>: 支持1-10秒的视频生成</li>
          <li><strong>分辨率选项</strong>: 720p、1080p等多种分辨率</li>
          <li><strong>文件格式</strong>: MP4格式输出</li>
          <li><strong>处理时间</strong>: 通常1-10分钟完成生成</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>3. 用户账户</Title>
        
        <Title level={3}>3.1 账户注册</Title>
        <ul>
          <li>您必须年满18岁才能注册和使用我们的服务</li>
          <li>注册时需要提供真实、准确的信息</li>
          <li>每个用户只能注册一个账户</li>
          <li>您有责任保护账户安全和密码保密</li>
        </ul>

        <Title level={3}>3.2 账户责任</Title>
        <ul>
          <li>您对账户下的所有活动承担责任</li>
          <li>如发现账户被盗用，请立即联系我们</li>
          <li>我们有权暂停或终止违规账户</li>
          <li>账户注销后，相关数据将按隐私政策处理</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>4. 订阅和付费</Title>
        
        <Title level={3}>4.1 订阅套餐</Title>
        <Paragraph>我们提供以下订阅套餐：</Paragraph>
        <ul>
          <li><strong>Free免费版</strong>: $0/月，60积分总额度，带水印</li>
          <li><strong>Standard标准版</strong>: $12.99/月，1000积分/月，去除水印</li>
          <li><strong>Pro专业版</strong>: $44.99/月，4500积分/月，优先处理</li>
          <li><strong>Ultimate旗舰版</strong>: $129.99/月，15000积分/月，最高优先级</li>
        </ul>

        <Title level={3}>4.2 积分系统</Title>
        <ul>
          <li><strong>标准消费</strong>: 30积分/次（大多数生成任务）</li>
          <li><strong>高级消费</strong>: 60积分/次（高分辨率或长时长视频）</li>
          <li>积分在任务开始时扣除，失败时全额退还</li>
          <li>付费用户积分每30天重置</li>
        </ul>

        <Title level={3}>4.3 支付条款</Title>
        <ul>
          <li>支付通过PayPal处理，我们不存储您的支付信息</li>
          <li>订阅费用按月收取，自动续费</li>
          <li>价格可能因促销活动而变化</li>
          <li>所有费用均以美元计价</li>
        </ul>

        <Title level={3}>4.4 退款政策</Title>
        <ul>
          <li>免费试用期内可随时取消，无需付费</li>
          <li>付费订阅可在下个计费周期前取消</li>
          <li>已使用的积分不予退款</li>
          <li>特殊情况下的退款将根据具体情况处理</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>5. 使用规范</Title>
        
        <Title level={3}>5.1 合法使用</Title>
        <Paragraph>您同意仅将我们的服务用于合法目的，不得：</Paragraph>
        <ul>
          <li>生成违法、有害、威胁性或骚扰性内容</li>
          <li>侵犯他人的知识产权或隐私权</li>
          <li>传播虚假信息或恶意内容</li>
          <li>进行任何形式的网络攻击或滥用</li>
        </ul>

        <Title level={3}>5.2 内容限制</Title>
        <Paragraph>禁止生成以下类型的内容：</Paragraph>
        <ul>
          <li>色情、暴力或极端内容</li>
          <li>涉及未成年人的不当内容</li>
          <li>仇恨言论或歧视性内容</li>
          <li>侵犯版权的内容</li>
          <li>可能造成伤害的误导性内容</li>
        </ul>

        <Title level={3}>5.3 技术限制</Title>
        <ul>
          <li>不得尝试逆向工程或破解我们的服务</li>
          <li>不得使用自动化工具恶意刷量</li>
          <li>不得干扰服务的正常运行</li>
          <li>遵守API使用限制和频率限制</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>6. 知识产权</Title>
        
        <Title level={3}>6.1 平台知识产权</Title>
        <ul>
          <li>Orange.ai平台及其所有内容均受知识产权法保护</li>
          <li>未经许可，不得复制、修改或分发平台内容</li>
          <li>Orange.ai商标和标识归我们所有</li>
        </ul>

        <Title level={3}>6.2 用户生成内容</Title>
        <ul>
          <li>您保留对生成视频内容的所有权</li>
          <li>您授权我们为提供服务而使用您的内容</li>
          <li>您确保拥有上传内容的合法权利</li>
          <li>我们有权移除违规内容</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>7. 服务可用性</Title>
        
        <Title level={3}>7.1 服务保证</Title>
        <ul>
          <li>我们努力提供99.5%的服务可用性</li>
          <li>定期维护可能导致短暂服务中断</li>
          <li>重大维护将提前通知用户</li>
        </ul>

        <Title level={3}>7.2 免责声明</Title>
        <ul>
          <li>服务按"现状"提供，不提供任何明示或暗示的保证</li>
          <li>我们不保证服务完全无错误或不中断</li>
          <li>第三方服务（如MiniMax API）的问题可能影响我们的服务</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>8. 责任限制</Title>
        
        <Title level={3}>8.1 损害赔偿限制</Title>
        <ul>
          <li>我们的责任限于您支付的服务费用</li>
          <li>不承担间接、特殊或后果性损害</li>
          <li>不对第三方服务造成的损失承担责任</li>
        </ul>

        <Title level={3}>8.2 用户责任</Title>
        <ul>
          <li>您对使用服务产生的后果承担全部责任</li>
          <li>您同意赔偿因违规使用造成的损失</li>
          <li>您负责确保生成内容的合法性</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>9. 服务变更和终止</Title>
        
        <Title level={3}>9.1 服务变更</Title>
        <ul>
          <li>我们可能随时修改或更新服务功能</li>
          <li>重大变更将提前30天通知用户</li>
          <li>价格调整将在下个计费周期生效</li>
        </ul>

        <Title level={3}>9.2 服务终止</Title>
        <ul>
          <li>您可以随时取消订阅或删除账户</li>
          <li>我们可能因违规行为终止您的服务</li>
          <li>服务终止后，您的数据将按隐私政策处理</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>10. 争议解决</Title>
        
        <Title level={3}>10.1 适用法律</Title>
        <Paragraph>
          本条款受中华人民共和国法律管辖，不考虑法律冲突原则。
        </Paragraph>

        <Title level={3}>10.2 争议处理</Title>
        <ul>
          <li>优先通过友好协商解决争议</li>
          <li>协商不成的，提交有管辖权的人民法院解决</li>
          <li>争议解决期间，其他条款继续有效</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>11. 其他条款</Title>
        
        <Title level={3}>11.1 条款修改</Title>
        <ul>
          <li>我们可能不时更新本服务条款</li>
          <li>重大变更将通过邮件或网站公告通知</li>
          <li>继续使用服务即表示接受更新后的条款</li>
        </ul>

        <Title level={3}>11.2 可分割性</Title>
        <Paragraph>
          如果本条款的任何部分被认定为无效或不可执行，其余部分仍然有效。
        </Paragraph>

        <Title level={3}>11.3 完整协议</Title>
        <Paragraph>
          本条款与隐私政策和用户协议构成您与我们之间的完整协议。
        </Paragraph>
      </div>

      <div className="legal-section">
        <Title level={2}>12. 联系我们</Title>
        <Paragraph>
          如果您对本服务条款有任何疑问，请通过以下方式联系我们：
        </Paragraph>
        <ul>
          <li><strong>邮箱</strong>: support@orangeai.me</li>
          <li><strong>在线客服</strong>: 通过网站客服系统</li>
        </ul>
        <Paragraph>
          我们将在收到您的询问后48小时内给予回复。
        </Paragraph>
      </div>

      <div style={{ 
        marginTop: 40, 
        padding: 20, 
        background: '#2a2a2a', 
        borderRadius: 8, 
        border: '1px solid #444',
        textAlign: 'center'
      }}>
        <Text style={{ color: '#999', fontStyle: 'italic' }}>
          本服务条款的英文版本为正式版本。如中英文版本存在差异，以英文版本为准。
        </Text>
      </div>
    </div>
  );

  const renderEnglishContent = () => (
    <div className="legal-content">
      <Title level={1} style={{ color: '#FF8C00', textAlign: 'center', marginBottom: 32 }}>
        Orange.ai Terms of Service
      </Title>
      
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <Text style={{ color: '#999' }}>
          Effective Date: January 20, 2025 | Last Updated: January 20, 2025
        </Text>
      </div>

      <div className="legal-section">
        <Title level={2}>1. Service Overview</Title>
        <Paragraph>
          Welcome to Orange.ai! We are an artificial intelligence-powered video generation platform that provides professional AI video creation services to users worldwide.
        </Paragraph>
        <Paragraph>
          These Terms of Service ("Terms") constitute a legal agreement between you and Orange.ai ("we," "platform") regarding the use of Orange.ai platform services. By using our services, you agree to be bound by these Terms.
        </Paragraph>
      </div>

      <div className="legal-section">
        <Title level={2}>2. Service Content</Title>
        
        <Title level={3}>2.1 Core Features</Title>
        <ul>
          <li><strong>Text-to-Video</strong>: Generate AI videos based on your text descriptions</li>
          <li><strong>Image-to-Video</strong>: Convert static images into dynamic videos</li>
          <li><strong>15 Camera Movements</strong>: Professional camera motion controls</li>
          <li><strong>Multiple Resolutions</strong>: Support for different video quality outputs</li>
          <li><strong>Bilingual Interface</strong>: Chinese and English interface switching</li>
        </ul>

        <Title level={3}>2.2 Technical Specifications</Title>
        <ul>
          <li><strong>Video Duration</strong>: Support for 1-10 second video generation</li>
          <li><strong>Resolution Options</strong>: 720p, 1080p and other resolutions</li>
          <li><strong>File Format</strong>: MP4 format output</li>
          <li><strong>Processing Time</strong>: Usually completed within 1-10 minutes</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>3. User Accounts</Title>
        
        <Title level={3}>3.1 Account Registration</Title>
        <ul>
          <li>You must be at least 18 years old to register and use our services</li>
          <li>You must provide truthful and accurate information during registration</li>
          <li>Each user may only register one account</li>
          <li>You are responsible for protecting account security and password confidentiality</li>
        </ul>

        <Title level={3}>3.2 Account Responsibility</Title>
        <ul>
          <li>You are responsible for all activities under your account</li>
          <li>Contact us immediately if you discover account theft</li>
          <li>We reserve the right to suspend or terminate violating accounts</li>
          <li>After account cancellation, related data will be processed according to the privacy policy</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>4. Subscription and Payment</Title>
        
        <Title level={3}>4.1 Subscription Plans</Title>
        <Paragraph>We offer the following subscription plans:</Paragraph>
        <ul>
          <li><strong>Free Plan</strong>: $0/month, 60 total credits, with watermark</li>
          <li><strong>Standard Plan</strong>: $12.99/month, 1000 credits/month, watermark removed</li>
          <li><strong>Pro Plan</strong>: $44.99/month, 4500 credits/month, priority processing</li>
          <li><strong>Ultimate Plan</strong>: $129.99/month, 15000 credits/month, highest priority</li>
        </ul>

        <Title level={3}>4.2 Credit System</Title>
        <ul>
          <li><strong>Standard Consumption</strong>: 30 credits/task (most generation tasks)</li>
          <li><strong>Premium Consumption</strong>: 60 credits/task (high resolution or long duration videos)</li>
          <li>Credits are deducted when tasks begin, fully refunded upon failure</li>
          <li>Paid user credits reset every 30 days</li>
        </ul>

        <Title level={3}>4.3 Payment Terms</Title>
        <ul>
          <li>Payments are processed through PayPal; we do not store your payment information</li>
          <li>Subscription fees are charged monthly with automatic renewal</li>
          <li>Prices may change due to promotional activities</li>
          <li>All fees are priced in US dollars</li>
        </ul>

        <Title level={3}>4.4 Refund Policy</Title>
        <ul>
          <li>Free trial period can be cancelled anytime without payment</li>
          <li>Paid subscriptions can be cancelled before the next billing cycle</li>
          <li>Used credits are non-refundable</li>
          <li>Refunds in special circumstances will be handled case by case</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>5. Usage Guidelines</Title>
        
        <Title level={3}>5.1 Lawful Use</Title>
        <Paragraph>You agree to use our services only for lawful purposes and not to:</Paragraph>
        <ul>
          <li>Generate illegal, harmful, threatening, or harassing content</li>
          <li>Infringe on others' intellectual property or privacy rights</li>
          <li>Spread false information or malicious content</li>
          <li>Conduct any form of cyber attacks or abuse</li>
        </ul>

        <Title level={3}>5.2 Content Restrictions</Title>
        <Paragraph>The following types of content are prohibited:</Paragraph>
        <ul>
          <li>Pornographic, violent, or extreme content</li>
          <li>Inappropriate content involving minors</li>
          <li>Hate speech or discriminatory content</li>
          <li>Copyright-infringing content</li>
          <li>Misleading content that may cause harm</li>
        </ul>

        <Title level={3}>5.3 Technical Restrictions</Title>
        <ul>
          <li>Do not attempt to reverse engineer or hack our services</li>
          <li>Do not use automated tools for malicious volume generation</li>
          <li>Do not interfere with normal service operation</li>
          <li>Comply with API usage limits and frequency restrictions</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>6. Intellectual Property</Title>
        
        <Title level={3}>6.1 Platform Intellectual Property</Title>
        <ul>
          <li>The Orange.ai platform and all its content are protected by intellectual property laws</li>
          <li>Platform content may not be copied, modified, or distributed without permission</li>
          <li>Orange.ai trademarks and logos are owned by us</li>
        </ul>

        <Title level={3}>6.2 User-Generated Content</Title>
        <ul>
          <li>You retain ownership of generated video content</li>
          <li>You grant us permission to use your content for service provision</li>
          <li>You ensure you have legal rights to uploaded content</li>
          <li>We reserve the right to remove violating content</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>7. Service Availability</Title>
        
        <Title level={3}>7.1 Service Guarantee</Title>
        <ul>
          <li>We strive to provide 99.5% service availability</li>
          <li>Regular maintenance may cause brief service interruptions</li>
          <li>Major maintenance will be announced to users in advance</li>
        </ul>

        <Title level={3}>7.2 Disclaimer</Title>
        <ul>
          <li>Services are provided "as is" without any express or implied warranties</li>
          <li>We do not guarantee services are completely error-free or uninterrupted</li>
          <li>Third-party service issues (such as MiniMax API) may affect our services</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>8. Limitation of Liability</Title>
        
        <Title level={3}>8.1 Damage Compensation Limits</Title>
        <ul>
          <li>Our liability is limited to the service fees you have paid</li>
          <li>We are not liable for indirect, special, or consequential damages</li>
          <li>We are not responsible for losses caused by third-party services</li>
        </ul>

        <Title level={3}>8.2 User Responsibility</Title>
        <ul>
          <li>You bear full responsibility for consequences arising from service use</li>
          <li>You agree to compensate for losses caused by violating usage</li>
          <li>You are responsible for ensuring the legality of generated content</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>9. Contact Us</Title>
        <Paragraph>
          If you have any questions about these Terms of Service, please contact us through:
        </Paragraph>
        <ul>
          <li><strong>Email</strong>: support@orangeai.me</li>
          <li><strong>Online Customer Service</strong>: Through the website customer service system</li>
        </ul>
        <Paragraph>
          We will respond to your inquiry within 48 hours of receipt.
        </Paragraph>
      </div>

      <div style={{ 
        marginTop: 40, 
        padding: 20, 
        background: '#2a2a2a', 
        borderRadius: 8, 
        border: '1px solid #444',
        textAlign: 'center'
      }}>
        <Text style={{ color: '#999', fontStyle: 'italic' }}>
          The English version of these Terms of Service is the official version. In case of any discrepancy between Chinese and English versions, the English version shall prevail.
        </Text>
      </div>
    </div>
  );

  return (
    <PageLayout showFooter={true}>
      <div className="legal-page">
        <Card
          style={{
            maxWidth: 1000,
            margin: '40px auto',
            backgroundColor: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
          }}
          styles={{ body: { padding: '40px' } }}
        >
          {isZh ? renderChineseContent() : renderEnglishContent()}
        </Card>
      </div>
    </PageLayout>
  );
};

export default TermsOfServicePage;
