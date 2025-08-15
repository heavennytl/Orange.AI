/**
 * FAQ数据配置
 */
export interface FAQItem {
  id: number;
  slug: string;
  question: string; // 英文问题（主要）
  questionZh: string; // 中文问题
  answer: string; // 英文答案（主要）
  answerZh: string; // 中文答案
  category: string; // 英文分类（主要）
  categoryZh: string; // 中文分类
  tags: string[]; // 英文标签（主要）
  tagsZh: string[]; // 中文标签
  priority: number; // 优先级，数字越小越靠前
  lastUpdated: string;
}

export const faqData: FAQItem[] = [
  // 基础使用类
  {
    id: 1,
    slug: 'what-is-orange-ai',
    question: 'What is Orange.ai?',
    questionZh: '什么是Orange.ai？',
    answer: 'Orange.ai is an AI-powered video generation platform that allows users to create high-quality video content through simple text descriptions. We use advanced AI technology, including models like MiniMax, to provide users with professional-grade video production experience. Whether you are a content creator, marketer, or business user, Orange.ai can help you quickly create impressive video works.',
    answerZh: 'Orange.ai是一个基于人工智能的视频生成平台，让用户通过简单的文字描述就能创建高质量的视频内容。我们使用先进的AI技术，包括MiniMax等模型，为用户提供专业级的视频制作体验。无论您是内容创作者、营销人员还是企业用户，Orange.ai都能帮助您快速制作出令人印象深刻的视频作品。',
    category: 'Basic Features',
    categoryZh: '基础功能',
    tags: ['Platform Introduction', 'AI Video', 'Basic Concepts'],
    tagsZh: ['平台介绍', 'AI视频', '基础概念'],
    priority: 1,
    lastUpdated: '2024-01-15'
  },
  {
    id: 2,
    slug: 'how-to-create-video',
    question: 'How do I create my first AI video?',
    questionZh: '如何创建我的第一个AI视频？',
    answer: 'Creating an AI video is very simple: 1. Register and log in to your Orange.ai account; 2. Go to the workspace page; 3. Describe the video content you want in the prompt input box; 4. Select video duration (3-10 seconds) and aspect ratio; 5. Optionally choose camera movements to enhance video effects; 6. Click the "Generate Video" button; 7. Wait for AI processing to complete, usually takes 1-3 minutes; 8. Download or share your video work. We recommend new users start with simple scene descriptions and gradually try more complex ideas.',
    answerZh: '创建AI视频非常简单：1. 注册并登录Orange.ai账户；2. 进入工作台页面；3. 在提示词输入框中描述您想要的视频内容；4. 选择视频时长（3-10秒）和宽高比；5. 可选择运镜方式来增强视频效果；6. 点击"生成视频"按钮；7. 等待AI处理完成，通常需要1-3分钟；8. 下载或分享您的视频作品。建议新用户从简单的场景描述开始，逐步尝试更复杂的创意。',
    category: 'Basic Features',
    categoryZh: '基础功能',
    tags: ['Video Creation', 'Beginner Guide', 'Workflow'],
    tagsZh: ['视频创建', '新手指南', '操作流程'],
    priority: 2,
    lastUpdated: '2024-01-15'
  },
  {
    id: 3,
    slug: 'video-generation-time',
    question: 'How long does it take to generate a video?',
    questionZh: '生成一个视频需要多长时间？',
    answer: 'Video generation time depends on several factors: video duration, complexity, and current server load. Typically: 3-5 second videos take 1-2 minutes, 6-10 second videos take 2-3 minutes. Paid users enjoy priority queue processing for faster generation. We recommend keeping the page open during generation, as the system will show real-time progress and notify you when complete.',
    answerZh: '视频生成时间取决于多个因素：视频时长、复杂度和当前服务器负载。通常情况下：3-5秒视频需要1-2分钟，6-10秒视频需要2-3分钟。付费用户享有优先队列处理，生成速度更快。我们建议在生成过程中保持页面打开，系统会实时显示进度并在完成后通知您。',
    category: 'Basic Features',
    categoryZh: '基础功能',
    tags: ['Generation Time', 'Processing Speed', 'Queue Priority'],
    tagsZh: ['生成时间', '处理速度', '队列优先级'],
    priority: 3,
    lastUpdated: '2024-01-15'
  },

  // 功能特性类
  {
    id: 4,
    slug: 'camera-movements',
    question: 'What are camera movements? How to use them?',
    questionZh: '什么是运镜方式？如何使用？',
    answer: 'Camera movements are professional cinematography techniques for camera motion. Orange.ai offers various camera movement options to enhance video visual effects: Push In - camera moves toward the subject; Pull Out - camera moves away from the subject; Pan Left/Pan Right - horizontal movement; Tilt Up/Tilt Down - vertical movement; Orbit - rotating around the subject. Choosing appropriate camera movements can make your videos more cinematic and professional.',
    answerZh: '运镜方式是专业电影制作中的摄像机运动技巧，Orange.ai提供多种运镜选项来增强视频的视觉效果：推镜（Push In）- 摄像机向主体推进；拉镜（Pull Out）- 摄像机远离主体；左移（Pan Left）/右移（Pan Right）- 水平移动；上移（Tilt Up）/下移（Tilt Down）- 垂直移动；环绕（Orbit）- 围绕主体旋转。选择合适的运镜方式可以让您的视频更具电影感和专业性。',
    category: 'Advanced Features',
    categoryZh: '高级功能',
    tags: ['Camera Techniques', 'Cinematography', 'Video Effects'],
    tagsZh: ['运镜技巧', '摄像技术', '视频效果'],
    priority: 4,
    lastUpdated: '2024-01-15'
  },
  {
    id: 5,
    slug: 'video-quality-resolution',
    question: 'What video quality and resolutions are supported?',
    questionZh: '支持哪些视频质量和分辨率？',
    answer: 'Orange.ai supports HD 1080p video output, ensuring your works have professional quality. We offer multiple aspect ratio options: 16:9 (suitable for YouTube, TV), 9:16 (suitable for TikTok, Instagram Stories), 1:1 (suitable for Instagram posts), 4:3 (classic ratio). All paid plans support watermark-free output, while free users will have Orange.ai watermark on generated videos.',
    answerZh: 'Orange.ai支持高清1080p视频输出，确保您的作品具有专业品质。我们提供多种宽高比选项：16:9（适合YouTube、电视）、9:16（适合TikTok、Instagram Stories）、1:1（适合Instagram帖子）、4:3（经典比例）。所有付费套餐都支持无水印输出，免费用户生成的视频会包含Orange.ai水印。',
    category: 'Technical Specifications',
    categoryZh: '技术规格',
    tags: ['Video Quality', 'Resolution', 'Aspect Ratio'],
    tagsZh: ['视频质量', '分辨率', '宽高比'],
    priority: 5,
    lastUpdated: '2024-01-15'
  },

  // 账户和订阅类
  {
    id: 6,
    slug: 'pricing-plans',
    question: 'What subscription plans are available? How much do they cost?',
    questionZh: '有哪些订阅套餐？价格如何？',
    answer: 'Orange.ai offers flexible subscription plans: Free Plan - 100 credits per month, experience basic features; Basic Plan - $19.99/month, 2000 credits, supports all models; Professional Plan - $49.99/month, 6000 credits, priority queue processing; Ultimate Plan - $129.99/month, 15000 credits, enterprise-grade support. All paid plans support 1080p HD output, watermark-free videos, and priority customer support. Credits never expire and unused credits roll over to the next month.',
    answerZh: 'Orange.ai提供灵活的订阅套餐：免费套餐 - 每月100积分，体验基础功能；基础套餐 - $19.99/月，2000积分，支持所有模型；专业套餐 - $49.99/月，6000积分，优先队列处理；旗舰套餐 - $129.99/月，15000积分，企业级支持。所有付费套餐都支持1080p高清输出、无水印视频和优先客服支持。积分永不过期，未使用的积分会累积到下个月。',
    category: 'Subscription Plans',
    categoryZh: '订阅套餐',
    tags: ['Pricing', 'Plans', 'Credit System'],
    tagsZh: ['价格', '套餐', '积分系统'],
    priority: 6,
    lastUpdated: '2024-01-15'
  },
  {
    id: 7,
    slug: 'credit-system',
    question: 'How does the credit system work?',
    questionZh: '积分系统是如何工作的？',
    answer: 'Credits are the currency for using Orange.ai. Different video durations consume different credits: 3-second videos consume 10 credits, 5-second videos consume 15 credits, 10-second videos consume 25 credits. Credit features: never expire, can accumulate, support multiple acquisition methods. You can get credits through subscription plans, one-time purchases, or referring friends. You can view detailed credit usage records and balance on your profile page.',
    answerZh: '积分是Orange.ai的使用货币。不同时长的视频消耗不同积分：3秒视频消耗10积分，5秒视频消耗15积分，10秒视频消耗25积分。积分特点：永不过期、可累积、支持多种获取方式。您可以通过订阅套餐、单次购买或推荐朋友获得积分。在个人资料页面可以查看详细的积分使用记录和余额。',
    category: 'Subscription Plans',
    categoryZh: '订阅套餐',
    tags: ['Credit Consumption', 'Usage Rules', 'Acquisition Methods'],
    tagsZh: ['积分消耗', '使用规则', '获取方式'],
    priority: 7,
    lastUpdated: '2024-01-15'
  },

  // 技术支持类
  {
    id: 8,
    slug: 'supported-languages',
    question: 'What languages are supported?',
    questionZh: '支持哪些语言？',
    answer: 'Orange.ai supports Chinese and English interfaces, which you can switch in the top right corner of the page. For video generation, our AI models support both Chinese and English prompts, understanding descriptions in both languages and generating corresponding video content. We are working to expand support for more languages to provide better service experience for global users.',
    answerZh: 'Orange.ai支持中文和英文界面，您可以在页面右上角切换语言。在视频生成方面，我们的AI模型支持中文和英文提示词，能够理解两种语言的描述并生成相应的视频内容。我们正在努力扩展更多语言支持，为全球用户提供更好的服务体验。',
    category: 'Technical Support',
    categoryZh: '技术支持',
    tags: ['Multilingual', 'Interface Language', 'Prompt Language'],
    tagsZh: ['多语言', '界面语言', '提示词语言'],
    priority: 8,
    lastUpdated: '2024-01-15'
  },
  {
    id: 9,
    slug: 'video-not-generating',
    question: 'What to do if video generation fails?',
    questionZh: '视频生成失败怎么办？',
    answer: 'If you encounter video generation failure, please try the following solutions: 1. Check if the prompt contains sensitive content or prohibited words; 2. Simplify the prompt description, avoid overly complex scenes; 3. Check if the network connection is stable; 4. Refresh the page and try again; 5. Confirm that your account has sufficient credit balance. If the problem persists, please contact customer support, and we will promptly solve the problem and compensate the corresponding credits.',
    answerZh: '如果遇到视频生成失败，请尝试以下解决方案：1. 检查提示词是否包含敏感内容或违规词汇；2. 简化提示词描述，避免过于复杂的场景；3. 检查网络连接是否稳定；4. 刷新页面重新尝试；5. 确认账户积分余额充足。如果问题持续存在，请联系客服支持，我们会及时为您解决问题并补偿相应积分。',
    category: 'Technical Support',
    categoryZh: '技术支持',
    tags: ['Troubleshooting', 'Generation Failure', 'Problem Solving'],
    tagsZh: ['故障排除', '生成失败', '问题解决'],
    priority: 9,
    lastUpdated: '2024-01-15'
  },

  // 商业使用类
  {
    id: 10,
    slug: 'commercial-usage',
    question: 'Can I use generated videos for commercial purposes?',
    questionZh: '可以商业使用生成的视频吗？',
    answer: 'Yes, videos generated by Orange.ai can be used for commercial purposes. Paid users have full commercial usage rights for generated videos, including but not limited to: social media marketing, advertising production, product showcases, corporate promotion, etc. Videos generated by free users are limited to personal non-commercial use. We recommend commercial users choose paid plans to get watermark-free professional videos and full usage rights.',
    answerZh: '是的，Orange.ai生成的视频可以用于商业用途。付费用户享有生成视频的完整商业使用权，包括但不限于：社交媒体营销、广告制作、产品展示、企业宣传等。免费用户生成的视频仅限个人非商业使用。我们建议商业用户选择付费套餐以获得无水印的专业视频和完整的使用权限。',
    category: 'Commercial Use',
    categoryZh: '商业使用',
    tags: ['Commercial License', 'Usage Rights', 'Copyright'],
    tagsZh: ['商业授权', '使用权限', '版权说明'],
    priority: 10,
    lastUpdated: '2024-01-15'
  }
];

/**
 * 根据slug获取FAQ项目
 */
export const getFAQBySlug = (slug: string): FAQItem | undefined => {
  return faqData.find(item => item.slug === slug);
};

/**
 * 获取所有FAQ数据
 */
export const getAllFAQs = (): FAQItem[] => {
  return faqData.sort((a, b) => a.priority - b.priority);
};

/**
 * 根据分类获取FAQ
 */
export const getFAQsByCategory = (category: string, isZh: boolean = false): FAQItem[] => {
  return faqData.filter(item =>
    isZh ? item.categoryZh === category : item.category === category
  ).sort((a, b) => a.priority - b.priority);
};

/**
 * 获取所有分类
 */
export const getAllCategories = (isZh: boolean = false): string[] => {
  const categories = isZh
    ? [...new Set(faqData.map(item => item.categoryZh))]
    : [...new Set(faqData.map(item => item.category))];
  return categories;
};

/**
 * 搜索FAQ
 */
export const searchFAQs = (query: string, isZh: boolean = false): FAQItem[] => {
  const searchTerm = query.toLowerCase();
  return faqData.filter(item => {
    const question = isZh ? item.questionZh.toLowerCase() : item.question.toLowerCase();
    const answer = isZh ? item.answerZh.toLowerCase() : item.answer.toLowerCase();
    const tags = isZh ? item.tagsZh : item.tags;

    return question.includes(searchTerm) ||
           answer.includes(searchTerm) ||
           tags.some(tag => tag.toLowerCase().includes(searchTerm));
  }).sort((a, b) => a.priority - b.priority);
};

/**
 * 格式化更新日期
 */
export const formatUpdateDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};
