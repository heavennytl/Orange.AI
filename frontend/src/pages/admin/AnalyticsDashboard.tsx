import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import './AnalyticsDashboard.css';

// 注册Chart.js组件
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface OverviewStats {
  today: {
    pv: number;
    uv: number;
    page_ranking: Array<{ path: string; count: number }>;
  };
  yesterday: {
    pv: number;
    uv: number;
  };
  growth: {
    pv_growth: number;
    uv_growth: number;
  };
  recent_visits: Array<{
    timestamp: string;
    path: string;
    ip: string;
    user_agent: string;
    status_code: number;
  }>;
  last_updated: string;
}

interface WeeklyStats {
  total_pv: number;
  total_uv: number;
  daily_data: Array<{
    date: string;
    pv: number;
    uv: number;
  }>;
}

interface HourlyStats {
  hourly_distribution: Array<{
    hour: number;
    count: number;
  }>;
}

interface UserStats {
  total_users: number;
  today_registrations: number;
  yesterday_registrations: number;
  registration_growth: number;
  verified_users: number;
  verification_rate: number;
  daily_registrations: Array<{
    date: string;
    count: number;
  }>;
  last_updated: string;
}

interface UserListData {
  users: Array<{
    id: number;
    email: string;
    full_name: string | null;
    email_verified: boolean;
    language: string;
    created_at: string | null;
    updated_at: string | null;
  }>;
  pagination: {
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

const AnalyticsDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [hourlyStats, setHourlyStats] = useState<HourlyStats | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [userList, setUserList] = useState<UserListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // 设置页面标题
  useEffect(() => {
    document.title = 'Orange.ai - 运营数据看板';
    return () => {
      document.title = 'Orange.ai'; // 组件卸载时恢复默认标题
    };
  }, []);

  // 获取统计数据
  const fetchAnalyticsData = async () => {
    try {
      const [overviewRes, weeklyRes, hourlyRes, userStatsRes, userListRes] = await Promise.all([
        fetch('/api/v1/analytics/overview', { credentials: 'include' }),
        fetch('/api/v1/analytics/weekly', { credentials: 'include' }),
        fetch('/api/v1/analytics/hourly', { credentials: 'include' }),
        fetch('/api/v1/analytics/users/overview', { credentials: 'include' }),
        fetch('/api/v1/analytics/users/list?page=1&per_page=10', { credentials: 'include' })
      ]);

      if (overviewRes.status === 401) {
        navigate('/admin/dashboard/login');
        return;
      }

      const [overviewData, weeklyData, hourlyData, userStatsData, userListData] = await Promise.all([
        overviewRes.json(),
        weeklyRes.json(),
        hourlyRes.json(),
        userStatsRes.json(),
        userListRes.json()
      ]);

      if (overviewData.success) setOverview(overviewData.data);
      if (weeklyData.success) setWeeklyStats(weeklyData.data);
      if (hourlyData.success) setHourlyStats(hourlyData.data);
      if (userStatsData.success) setUserStats(userStatsData.data);
      if (userListData.success) setUserList(userListData.data);

    } catch (err) {
      setError('获取数据失败');
      console.error('获取统计数据失败:', err);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchAnalyticsData();
      setLoading(false);
    };
    loadData();
  }, []);

  // 刷新数据
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnalyticsData();
    setRefreshing(false);
  };

  // 注销
  const handleLogout = async () => {
    try {
      await fetch('/api/v1/analytics/logout', {
        method: 'POST',
        credentials: 'include'
      });
      navigate('/admin/dashboard/login');
    } catch (err) {
      console.error('注销失败:', err);
    }
  };

  // 格式化数字
  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  // 格式化增长率
  const formatGrowth = (growth: number) => {
    const sign = growth >= 0 ? '+' : '';
    return `${sign}${growth.toFixed(1)}%`;
  };

  // 7天趋势图表配置
  const weeklyChartData = weeklyStats ? {
    labels: weeklyStats.daily_data.map(d => d.date.slice(5)), // 只显示月-日
    datasets: [
      {
        label: 'PV (页面访问量)',
        data: weeklyStats.daily_data.map(d => d.pv),
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1,
      },
      {
        label: 'UV (独立访客)',
        data: weeklyStats.daily_data.map(d => d.uv),
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        tension: 0.1,
      }
    ]
  } : null;

  // 24小时分布图表配置
  const hourlyChartData = hourlyStats ? {
    labels: hourlyStats.hourly_distribution.map(h => `${h.hour}:00`),
    datasets: [
      {
        label: '访问量',
        data: hourlyStats.hourly_distribution.map(h => h.count),
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      }
    ]
  } : null;

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  if (loading) {
    return (
      <div className="analytics-dashboard">
        <div className="loading-container">
          <i className="fas fa-spinner fa-spin"></i>
          <p>加载统计数据中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-dashboard">
        <div className="error-container">
          <i className="fas fa-exclamation-triangle"></i>
          <p>{error}</p>
          <button onClick={handleRefresh}>重试</button>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      {/* 头部 */}
      <header className="dashboard-header">
        <div className="header-left">
          <h1>
            <i className="fas fa-chart-line"></i>
            运营数据看板
          </h1>
          <p>实时网站访问数据分析</p>
        </div>
        <div className="header-right">
          <button 
            className="refresh-btn"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <i className={`fas fa-sync-alt ${refreshing ? 'fa-spin' : ''}`}></i>
            刷新
          </button>
          <button className="logout-btn" onClick={handleLogout}>
            <i className="fas fa-sign-out-alt"></i>
            注销
          </button>
        </div>
      </header>

      {/* 概览卡片 */}
      {overview && (
        <div className="stats-overview">
          <div className="stat-card">
            <div className="stat-icon pv">
              <i className="fas fa-eye"></i>
            </div>
            <div className="stat-content">
              <h3>今日PV</h3>
              <p className="stat-number">{formatNumber(overview.today.pv)}</p>
              <span className={`growth ${overview.growth.pv_growth >= 0 ? 'positive' : 'negative'}`}>
                {formatGrowth(overview.growth.pv_growth)}
              </span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon uv">
              <i className="fas fa-users"></i>
            </div>
            <div className="stat-content">
              <h3>今日UV</h3>
              <p className="stat-number">{formatNumber(overview.today.uv)}</p>
              <span className={`growth ${overview.growth.uv_growth >= 0 ? 'positive' : 'negative'}`}>
                {formatGrowth(overview.growth.uv_growth)}
              </span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon pages">
              <i className="fas fa-file-alt"></i>
            </div>
            <div className="stat-content">
              <h3>热门页面</h3>
              <p className="stat-number">{overview.today.page_ranking.length}</p>
              <span className="growth-label">个页面有访问</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon total">
              <i className="fas fa-chart-bar"></i>
            </div>
            <div className="stat-content">
              <h3>7日总PV</h3>
              <p className="stat-number">{weeklyStats ? formatNumber(weeklyStats.total_pv) : '0'}</p>
              <span className="growth-label">最近一周</span>
            </div>
          </div>
        </div>
      )}

      {/* 用户统计概览卡片 */}
      {userStats && (
        <div className="stats-overview">
          <div className="stat-card">
            <div className="stat-icon users">
              <i className="fas fa-user-plus"></i>
            </div>
            <div className="stat-content">
              <h3>注册用户总量</h3>
              <p className="stat-number">{formatNumber(userStats.total_users)}</p>
              <span className="growth-label">累计注册</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon registration">
              <i className="fas fa-user-check"></i>
            </div>
            <div className="stat-content">
              <h3>今日注册</h3>
              <p className="stat-number">{formatNumber(userStats.today_registrations)}</p>
              <span className={`growth ${userStats.registration_growth >= 0 ? 'positive' : 'negative'}`}>
                {formatGrowth(userStats.registration_growth)}
              </span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon verified">
              <i className="fas fa-shield-check"></i>
            </div>
            <div className="stat-content">
              <h3>邮箱验证率</h3>
              <p className="stat-number">{userStats.verification_rate.toFixed(1)}%</p>
              <span className="growth-label">{formatNumber(userStats.verified_users)} 已验证</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon trend">
              <i className="fas fa-chart-line"></i>
            </div>
            <div className="stat-content">
              <h3>7日注册趋势</h3>
              <p className="stat-number">
                {userStats.daily_registrations.reduce((sum, day) => sum + day.count, 0)}
              </p>
              <span className="growth-label">最近一周</span>
            </div>
          </div>
        </div>
      )}

      {/* 图表区域 */}
      <div className="charts-container">
        <div className="chart-card">
          <h3>
            <i className="fas fa-chart-line"></i>
            7天访问趋势
          </h3>
          {weeklyChartData && (
            <Line data={weeklyChartData} options={chartOptions} />
          )}
        </div>

        <div className="chart-card">
          <h3>
            <i className="fas fa-clock"></i>
            今日24小时分布
          </h3>
          {hourlyChartData && (
            <Bar data={hourlyChartData} options={chartOptions} />
          )}
        </div>
      </div>

      {/* 详细数据区域 */}
      <div className="details-container">
        {/* 热门页面排行 */}
        <div className="detail-card">
          <h3>
            <i className="fas fa-trophy"></i>
            热门页面排行
          </h3>
          {overview && overview.today.page_ranking.length > 0 ? (
            <div className="page-ranking">
              {overview.today.page_ranking.slice(0, 10).map((page, index) => (
                <div key={page.path} className="ranking-item">
                  <span className="rank">#{index + 1}</span>
                  <span className="path">{page.path}</span>
                  <span className="count">{formatNumber(page.count)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-data">
              <i className="fas fa-inbox"></i>
              <p>暂无访问数据</p>
            </div>
          )}
        </div>

        {/* 最近访问记录 */}
        <div className="detail-card">
          <h3>
            <i className="fas fa-history"></i>
            最近访问记录
          </h3>
          {overview && overview.recent_visits.length > 0 ? (
            <div className="recent-visits">
              {overview.recent_visits.slice(0, 10).map((visit, index) => (
                <div key={index} className="visit-item">
                  <div className="visit-time">
                    {new Date(visit.timestamp).toLocaleTimeString()}
                  </div>
                  <div className="visit-path">{visit.path}</div>
                  <div className="visit-ip">{visit.ip}</div>
                  <div className={`visit-status status-${Math.floor(visit.status_code / 100)}`}>
                    {visit.status_code}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-data">
              <i className="fas fa-inbox"></i>
              <p>暂无访问记录</p>
            </div>
          )}
        </div>

        {/* 用户明细表 */}
        <div className="detail-card">
          <h3>
            <i className="fas fa-users"></i>
            注册用户明细
          </h3>
          {userList && userList.users.length > 0 ? (
            <div className="users-table">
              <div className="table-header">
                <div className="header-cell">邮箱</div>
                <div className="header-cell">注册时间</div>
                <div className="header-cell">验证状态</div>
              </div>
              <div className="table-body">
                {userList.users.map((user) => (
                  <div key={user.id} className="table-row">
                    <div className="table-cell email">
                      <i className="fas fa-envelope"></i>
                      {user.email}
                    </div>
                    <div className="table-cell date">
                      {user.created_at ? new Date(user.created_at).toLocaleString('zh-CN') : '未知'}
                    </div>
                    <div className="table-cell status">
                      <span className={`verification-badge ${user.email_verified ? 'verified' : 'unverified'}`}>
                        <i className={`fas ${user.email_verified ? 'fa-check-circle' : 'fa-clock'}`}></i>
                        {user.email_verified ? '已验证' : '未验证'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              {userList.pagination.total > userList.pagination.per_page && (
                <div className="table-footer">
                  <p>
                    显示 {userList.users.length} 条，共 {formatNumber(userList.pagination.total)} 条记录
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="no-data">
              <i className="fas fa-inbox"></i>
              <p>暂无用户数据</p>
            </div>
          )}
        </div>
      </div>

      {/* 页脚信息 */}
      <footer className="dashboard-footer">
        <p>
          <i className="fas fa-clock"></i>
          最后更新: {overview ? new Date(overview.last_updated).toLocaleString() : '未知'}
        </p>
        <p>
          <i className="fas fa-database"></i>
          数据保留90天 | 实时统计
        </p>
      </footer>
    </div>
  );
};

export default AnalyticsDashboard;
