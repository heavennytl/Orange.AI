import React from 'react';
import { Layout } from 'antd';
import { ResponsiveHeader } from './ResponsiveHeader';
import Footer from './Footer';
import LanguageSwitcher from './LanguageSwitcher';
import { useResponsive } from '../../hooks/useResponsive';

const { Content } = Layout;

interface PageLayoutProps {
  children: React.ReactNode;
  showHeader?: boolean;
  showFooter?: boolean;
}

const PageLayout: React.FC<PageLayoutProps> = ({
  children,
  showHeader = true,
  showFooter = false
}) => {
  const { isMobile } = useResponsive();
  // Auth页面布局：只有LanguageSwitcher（无Header、Footer）
  if (!showHeader && !showFooter) {
    return (
      <div style={{ minHeight: '100vh', position: 'relative' }}>
        {/* 语言切换器固定在右上角 */}
        <div style={{
          position: 'fixed',
          top: 16,
          right: 16,
          zIndex: 1000
        }}>
          <LanguageSwitcher />
        </div>
        {children}
      </div>
    );
  }

  // 正常页面布局：Header（含LanguageSwitcher）+ Content + Footer（可选）
  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#000' }}>
      {showHeader && <ResponsiveHeader />}

      <Content style={{
        backgroundColor: '#000',
        minHeight: showHeader ? (isMobile ? 'calc(100vh - 56px)' : 'calc(100vh - 64px)') : '100vh'
      }}>
        {children}
      </Content>

      {showFooter && <Footer />}
    </Layout>
  );
};

export default PageLayout; 