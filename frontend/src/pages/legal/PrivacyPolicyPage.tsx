import React from 'react';
import { Typography, Card } from 'antd';
import { useTranslation } from 'react-i18next';
import PageLayout from '../../components/layout/PageLayout';
import './LegalPage.css';

const { Title, Paragraph, Text } = Typography;

const PrivacyPolicyPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';

  const renderChineseContent = () => (
    <div className="legal-content">
      <Title level={1} style={{ color: '#FF8C00', textAlign: 'center', marginBottom: 32 }}>
        Orange.ai 隐私政策
      </Title>
      
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <Text style={{ color: '#999' }}>
          生效日期: 2025年1月20日 | 最后更新: 2025年1月20日
        </Text>
      </div>

      <div className="legal-section">
        <Title level={2}>1. 政策概述</Title>
        <Paragraph>
          Orange.ai（"我们"、"平台"）致力于保护您的隐私和个人信息安全。本隐私政策详细说明了我们如何收集、使用、存储和保护您的个人信息，以及您对这些信息享有的权利。
        </Paragraph>
        <Paragraph>
          本政策适用于Orange.ai平台的所有服务，包括网站、API接口和相关功能。使用我们的服务即表示您同意本隐私政策的条款。
        </Paragraph>
      </div>

      <div className="legal-section">
        <Title level={2}>2. 信息收集</Title>
        
        <Title level={3}>2.1 我们收集的信息类型</Title>
        
        <Title level={4}>2.1.1 账户信息</Title>
        <ul>
          <li><strong>邮箱地址</strong>: 用于账户注册、登录和重要通知</li>
          <li><strong>密码</strong>: 经过加密存储，我们无法查看您的明文密码</li>
          <li><strong>用户名</strong>: 可选的显示名称</li>
          <li><strong>头像</strong>: 可选的个人头像图片</li>
          <li><strong>语言偏好</strong>: 界面语言设置（中文/英文）</li>
          <li><strong>时区设置</strong>: 用于正确显示时间信息</li>
        </ul>

        <Title level={4}>2.1.2 订阅和支付信息</Title>
        <ul>
          <li><strong>订阅套餐</strong>: 您选择的服务套餐类型</li>
          <li><strong>积分使用记录</strong>: 积分消耗和充值历史</li>
          <li><strong>支付记录</strong>: 通过PayPal处理的支付信息</li>
          <li><strong>发票信息</strong>: 用于生成账单和税务记录</li>
        </ul>
        <Paragraph style={{ background: '#2a2a2a', padding: 16, borderRadius: 8, border: '1px solid #444' }}>
          <strong>重要说明</strong>: 我们不存储您的信用卡信息或银行账户信息。所有支付信息由PayPal安全处理。
        </Paragraph>

        <Title level={4}>2.1.3 内容创作信息</Title>
        <ul>
          <li><strong>视频生成提示词</strong>: 您输入的文本描述</li>
          <li><strong>上传的图片</strong>: 用于图片转视频功能的源图片</li>
          <li><strong>生成的视频</strong>: 您创建的AI视频内容</li>
          <li><strong>运镜参数</strong>: 您选择的运镜方式和参数设置</li>
          <li><strong>任务历史</strong>: 视频生成任务的状态和结果</li>
        </ul>

        <Title level={4}>2.1.4 技术信息</Title>
        <ul>
          <li><strong>IP地址</strong>: 用于安全监控和地理位置分析</li>
          <li><strong>设备信息</strong>: 浏览器类型、操作系统、设备型号</li>
          <li><strong>访问日志</strong>: 页面访问记录、API调用记录</li>
          <li><strong>性能数据</strong>: 响应时间、错误日志等技术指标</li>
          <li><strong>Cookie信息</strong>: 用于保持登录状态和用户偏好</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>3. 信息使用</Title>
        
        <Title level={3}>3.1 主要用途</Title>
        
        <Title level={4}>3.1.1 服务提供</Title>
        <ul>
          <li><strong>账户管理</strong>: 创建和维护您的用户账户</li>
          <li><strong>身份验证</strong>: 验证您的身份和访问权限</li>
          <li><strong>内容生成</strong>: 处理您的视频生成请求</li>
          <li><strong>订阅管理</strong>: 管理您的套餐和积分</li>
          <li><strong>支付处理</strong>: 处理订阅费用和相关交易</li>
        </ul>

        <Title level={4}>3.1.2 服务改进</Title>
        <ul>
          <li><strong>功能优化</strong>: 基于使用数据改进产品功能</li>
          <li><strong>性能提升</strong>: 优化系统响应速度和稳定性</li>
          <li><strong>用户体验</strong>: 个性化界面和推荐内容</li>
          <li><strong>错误修复</strong>: 识别和解决技术问题</li>
        </ul>

        <Title level={4}>3.1.3 安全保护</Title>
        <ul>
          <li><strong>欺诈防护</strong>: 检测和防止恶意行为</li>
          <li><strong>账户安全</strong>: 监控异常登录和操作</li>
          <li><strong>内容审核</strong>: 确保生成内容符合使用规范</li>
          <li><strong>系统安全</strong>: 防护网络攻击和数据泄露</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>4. 信息共享</Title>
        
        <Title level={3}>4.1 我们不会出售您的个人信息</Title>
        <Paragraph>
          我们承诺永远不会向第三方出售、租赁或交易您的个人信息。
        </Paragraph>

        <Title level={3}>4.2 有限的信息共享</Title>
        
        <Title level={4}>4.2.1 服务提供商</Title>
        <ul>
          <li><strong>MiniMax</strong>: AI视频生成服务提供商，仅共享必要的生成参数</li>
          <li><strong>PayPal</strong>: 支付服务提供商，处理订阅和支付信息</li>
          <li><strong>阿里云</strong>: 云服务提供商，提供存储和计算服务</li>
          <li><strong>邮件服务</strong>: 用于发送重要通知和验证邮件</li>
        </ul>

        <Title level={4}>4.2.2 法律要求</Title>
        <Paragraph>
          在以下情况下，我们可能被要求披露您的信息：
        </Paragraph>
        <ul>
          <li>法院命令或法律程序要求</li>
          <li>政府监管部门的合法要求</li>
          <li>保护我们的权利和财产</li>
          <li>防止欺诈或其他违法行为</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>5. 数据存储和安全</Title>
        
        <Title level={3}>5.1 存储位置</Title>
        <ul>
          <li><strong>主要数据</strong>: 存储在阿里云（中国）数据中心</li>
          <li><strong>备份数据</strong>: 在多个地理位置进行加密备份</li>
          <li><strong>CDN缓存</strong>: 全球CDN节点临时缓存公开内容</li>
        </ul>

        <Title level={3}>5.2 安全措施</Title>
        
        <Title level={4}>5.2.1 技术保护</Title>
        <ul>
          <li><strong>数据加密</strong>: 传输和存储过程中的端到端加密</li>
          <li><strong>访问控制</strong>: 基于角色的严格访问权限管理</li>
          <li><strong>安全监控</strong>: 24/7实时安全监控和威胁检测</li>
          <li><strong>定期备份</strong>: 自动化的数据备份和恢复机制</li>
        </ul>

        <Title level={4}>5.2.2 管理保护</Title>
        <ul>
          <li><strong>员工培训</strong>: 定期的隐私保护和安全培训</li>
          <li><strong>访问审计</strong>: 详细记录所有数据访问操作</li>
          <li><strong>最小权限</strong>: 员工仅能访问工作必需的数据</li>
          <li><strong>保密协议</strong>: 所有员工签署严格的保密协议</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>6. 您的权利</Title>
        <ul>
          <li><strong>访问权利</strong>: 您有权了解我们收集了您的哪些个人信息</li>
          <li><strong>更正权利</strong>: 您可以随时更新和修正您的个人信息</li>
          <li><strong>删除权利</strong>: 您可以要求删除您的个人信息</li>
          <li><strong>限制处理权利</strong>: 在特定情况下，您可以要求限制我们对您个人信息的处理</li>
          <li><strong>数据可携权利</strong>: 您可以要求以结构化、常用的机器可读格式获取您的个人信息</li>
          <li><strong>撤回同意权利</strong>: 对于基于同意的数据处理，您可以随时撤回您的同意</li>
          <li><strong>投诉权利</strong>: 如果您认为我们违反了隐私保护规定，您可以向相关监管部门投诉</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>7. Cookie和跟踪技术</Title>
        
        <Title level={3}>7.1 Cookie使用</Title>
        
        <Title level={4}>7.1.1 必要Cookie</Title>
        <ul>
          <li><strong>身份验证</strong>: 保持您的登录状态</li>
          <li><strong>安全防护</strong>: 防止跨站请求伪造攻击</li>
          <li><strong>会话管理</strong>: 维护用户会话信息</li>
        </ul>

        <Title level={4}>7.1.2 功能Cookie</Title>
        <ul>
          <li><strong>语言偏好</strong>: 记住您的界面语言选择</li>
          <li><strong>主题设置</strong>: 保存您的界面主题偏好</li>
          <li><strong>表单数据</strong>: 临时保存表单输入内容</li>
        </ul>

        <Title level={4}>7.1.3 分析Cookie</Title>
        <ul>
          <li><strong>使用统计</strong>: 了解网站使用情况和用户行为</li>
          <li><strong>性能监控</strong>: 监控网站性能和错误情况</li>
          <li><strong>功能改进</strong>: 基于数据分析改进产品功能</li>
        </ul>

        <Title level={3}>7.2 Cookie管理</Title>
        <Paragraph>
          您可以通过浏览器设置管理Cookie：
        </Paragraph>
        <ul>
          <li>查看和删除现有Cookie</li>
          <li>阻止特定类型的Cookie</li>
          <li>设置Cookie过期时间</li>
        </ul>
        <Paragraph style={{ background: '#2a2a2a', padding: 16, borderRadius: 8, border: '1px solid #444' }}>
          <strong>注意</strong>: 禁用必要Cookie可能影响网站正常功能。
        </Paragraph>
      </div>

      <div className="legal-section">
        <Title level={2}>8. 联系我们</Title>
        <Paragraph>
          如果您对本隐私政策有任何疑问、意见或投诉，请通过以下方式联系我们：
        </Paragraph>
        <ul>
          <li><strong>邮箱</strong>: privacy@orangeai.me</li>
          <li><strong>在线客服</strong>: 通过网站客服系统</li>
        </ul>
        <Paragraph>
          我们将在收到您的询问后30天内给予回复。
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
          本隐私政策的英文版本为正式版本。如中英文版本存在差异，以英文版本为准。
        </Text>
      </div>
    </div>
  );

  const renderEnglishContent = () => (
    <div className="legal-content">
      <Title level={1} style={{ color: '#FF8C00', textAlign: 'center', marginBottom: 32 }}>
        Orange.ai Privacy Policy
      </Title>
      
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <Text style={{ color: '#999' }}>
          Effective Date: January 20, 2025 | Last Updated: January 20, 2025
        </Text>
      </div>

      <div className="legal-section">
        <Title level={2}>1. Policy Overview</Title>
        <Paragraph>
          Orange.ai ("we," "platform") is committed to protecting your privacy and personal information security. This Privacy Policy details how we collect, use, store, and protect your personal information, as well as your rights regarding this information.
        </Paragraph>
        <Paragraph>
          This policy applies to all Orange.ai platform services, including websites, API interfaces, and related functions. By using our services, you agree to the terms of this Privacy Policy.
        </Paragraph>
      </div>

      <div className="legal-section">
        <Title level={2}>2. Information Collection</Title>
        
        <Title level={3}>2.1 Types of Information We Collect</Title>
        
        <Title level={4}>2.1.1 Account Information</Title>
        <ul>
          <li><strong>Email Address</strong>: Used for account registration, login, and important notifications</li>
          <li><strong>Password</strong>: Encrypted and stored securely; we cannot view your plain text password</li>
          <li><strong>Username</strong>: Optional display name</li>
          <li><strong>Avatar</strong>: Optional personal profile picture</li>
          <li><strong>Language Preference</strong>: Interface language setting (Chinese/English)</li>
          <li><strong>Timezone Setting</strong>: For correct time display</li>
        </ul>

        <Title level={4}>2.1.2 Subscription and Payment Information</Title>
        <ul>
          <li><strong>Subscription Plan</strong>: Your selected service plan type</li>
          <li><strong>Credit Usage Records</strong>: Credit consumption and recharge history</li>
          <li><strong>Payment Records</strong>: Payment information processed through PayPal</li>
          <li><strong>Invoice Information</strong>: Used for billing and tax records</li>
        </ul>
        <Paragraph style={{ background: '#2a2a2a', padding: 16, borderRadius: 8, border: '1px solid #444' }}>
          <strong>Important Note</strong>: We do not store your credit card or bank account information. All payment information is securely processed by PayPal.
        </Paragraph>

        <Title level={4}>2.1.3 Content Creation Information</Title>
        <ul>
          <li><strong>Video Generation Prompts</strong>: Text descriptions you input</li>
          <li><strong>Uploaded Images</strong>: Source images for image-to-video functionality</li>
          <li><strong>Generated Videos</strong>: AI video content you create</li>
          <li><strong>Camera Movement Parameters</strong>: Your selected camera movements and parameter settings</li>
          <li><strong>Task History</strong>: Status and results of video generation tasks</li>
        </ul>

        <Title level={4}>2.1.4 Technical Information</Title>
        <ul>
          <li><strong>IP Address</strong>: Used for security monitoring and geographic analysis</li>
          <li><strong>Device Information</strong>: Browser type, operating system, device model</li>
          <li><strong>Access Logs</strong>: Page visit records, API call logs</li>
          <li><strong>Performance Data</strong>: Response times, error logs, and other technical metrics</li>
          <li><strong>Cookie Information</strong>: Used to maintain login status and user preferences</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>3. Information Use</Title>
        
        <Title level={3}>3.1 Primary Purposes</Title>
        
        <Title level={4}>3.1.1 Service Provision</Title>
        <ul>
          <li><strong>Account Management</strong>: Creating and maintaining your user account</li>
          <li><strong>Authentication</strong>: Verifying your identity and access permissions</li>
          <li><strong>Content Generation</strong>: Processing your video generation requests</li>
          <li><strong>Subscription Management</strong>: Managing your plans and credits</li>
          <li><strong>Payment Processing</strong>: Processing subscription fees and related transactions</li>
        </ul>

        <Title level={4}>3.1.2 Service Improvement</Title>
        <ul>
          <li><strong>Feature Optimization</strong>: Improving product features based on usage data</li>
          <li><strong>Performance Enhancement</strong>: Optimizing system response speed and stability</li>
          <li><strong>User Experience</strong>: Personalizing interface and recommended content</li>
          <li><strong>Bug Fixes</strong>: Identifying and resolving technical issues</li>
        </ul>

        <Title level={4}>3.1.3 Security Protection</Title>
        <ul>
          <li><strong>Fraud Prevention</strong>: Detecting and preventing malicious behavior</li>
          <li><strong>Account Security</strong>: Monitoring abnormal logins and operations</li>
          <li><strong>Content Moderation</strong>: Ensuring generated content complies with usage guidelines</li>
          <li><strong>System Security</strong>: Protecting against cyber attacks and data breaches</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>4. Information Sharing</Title>
        
        <Title level={3}>4.1 We Do Not Sell Your Personal Information</Title>
        <Paragraph>
          We commit to never selling, renting, or trading your personal information to third parties.
        </Paragraph>

        <Title level={3}>4.2 Limited Information Sharing</Title>
        
        <Title level={4}>4.2.1 Service Providers</Title>
        <ul>
          <li><strong>MiniMax</strong>: AI video generation service provider, sharing only necessary generation parameters</li>
          <li><strong>PayPal</strong>: Payment service provider, processing subscription and payment information</li>
          <li><strong>Alibaba Cloud</strong>: Cloud service provider, providing storage and computing services</li>
          <li><strong>Email Services</strong>: For sending important notifications and verification emails</li>
        </ul>

        <Title level={4}>4.2.2 Legal Requirements</Title>
        <Paragraph>
          We may be required to disclose your information in the following circumstances:
        </Paragraph>
        <ul>
          <li>Court orders or legal proceedings</li>
          <li>Legitimate requests from government regulatory authorities</li>
          <li>Protecting our rights and property</li>
          <li>Preventing fraud or other illegal activities</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>5. Your Rights</Title>
        <ul>
          <li><strong>Right to Access</strong>: You have the right to know what personal information we have collected about you</li>
          <li><strong>Right to Rectification</strong>: You can update and correct your personal information at any time</li>
          <li><strong>Right to Erasure</strong>: You can request deletion of your personal information</li>
          <li><strong>Right to Restrict Processing</strong>: In specific circumstances, you can request that we restrict our processing</li>
          <li><strong>Right to Data Portability</strong>: You can request to receive your personal information in a machine-readable format</li>
          <li><strong>Right to Withdraw Consent</strong>: You can withdraw your consent at any time for consent-based processing</li>
          <li><strong>Right to Complain</strong>: You can file a complaint with relevant regulatory authorities</li>
        </ul>
      </div>

      <div className="legal-section">
        <Title level={2}>6. Contact Us</Title>
        <Paragraph>
          If you have any questions, comments, or complaints about this Privacy Policy, please contact us through:
        </Paragraph>
        <ul>
          <li><strong>Email</strong>: privacy@orangeai.me</li>
          <li><strong>Online Customer Service</strong>: Through the website customer service system</li>
        </ul>
        <Paragraph>
          We will respond to your inquiry within 30 days of receipt.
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
          The English version of this Privacy Policy is the official version. In case of any discrepancy between Chinese and English versions, the English version shall prevail.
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

export default PrivacyPolicyPage;
