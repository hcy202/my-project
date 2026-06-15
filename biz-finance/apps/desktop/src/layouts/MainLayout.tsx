import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Avatar, Dropdown, Badge } from 'antd';
import {
  DashboardOutlined,
  FileTextOutlined,
  TeamOutlined,
  ShopOutlined,
  MoneyCollectOutlined,
  PayCircleOutlined,
  TransactionOutlined,
  BarChartOutlined,
  SettingOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  BellOutlined,
  QuestionCircleOutlined,
  RobotOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../stores/auth';

const { Header, Sider, Content } = Layout;

const menuItems = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: '工作台',
  },
  {
    type: 'divider' as const,
  },
  {
    key: 'business',
    label: '业务管理',
    type: 'group' as const,
    children: [
      {
        key: '/invoices',
        icon: <FileTextOutlined />,
        label: '发票管理',
      },
      {
        key: '/customers',
        icon: <TeamOutlined />,
        label: '客户管理',
      },
      {
        key: '/suppliers',
        icon: <ShopOutlined />,
        label: '供应商管理',
      },
    ],
  },
  {
    type: 'divider' as const,
  },
  {
    key: 'finance',
    label: '财务管理',
    type: 'group' as const,
    children: [
      {
        key: '/cashier',
        icon: <TransactionOutlined />,
        label: '出纳管理',
      },
      {
        key: '/receivables',
        icon: <MoneyCollectOutlined />,
        label: '应收账款',
      },
      {
        key: '/payables',
        icon: <PayCircleOutlined />,
        label: '应付账款',
      },
      {
        key: '/reports',
        icon: <BarChartOutlined />,
        label: '报表中心',
      },
    ],
  },
  {
    type: 'divider' as const,
  },
  {
    key: '/ai',
    icon: <RobotOutlined />,
    label: 'AI 助手',
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: '系统设置',
  },
];

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const handleMenuClick = ({ key }: { key: string }) => {
    if (key.startsWith('/')) {
      navigate(key);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人信息',
    },
    {
      key: 'help',
      icon: <QuestionCircleOutlined />,
      label: '帮助文档',
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
      onClick: handleLogout,
    },
  ];

  const getSelectedKeys = () => {
    const path = location.pathname;
    if (path === '/') return ['/dashboard'];
    return [path];
  };

  const getOpenKeys = () => {
    const path = location.pathname;
    if (path.startsWith('/invoices') || path.startsWith('/customers') || path.startsWith('/suppliers')) {
      return ['business'];
    }
    if (path.startsWith('/cashier') || path.startsWith('/receivables') || path.startsWith('/payables') || path.startsWith('/reports')) {
      return ['finance'];
    }
    return [];
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={240}
        collapsedWidth={72}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 100,
        }}
      >
        <div className="sidebar-logo">
          {collapsed ? (
            <div className="sidebar-logo-icon">
              <span>财</span>
            </div>
          ) : (
            <>
              <div className="sidebar-logo-icon">
                <span>财</span>
              </div>
              <h1>财务管理系统</h1>
            </>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={getSelectedKeys()}
          defaultOpenKeys={getOpenKeys()}
          items={menuItems}
          onClick={handleMenuClick}
          style={{
            borderRight: 0,
            marginTop: 8,
          }}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 72 : 240, transition: 'all 0.2s ease' }}>
        <Header
          style={{
            padding: '0 24px',
            height: 64,
            lineHeight: '64px',
          }}
        >
          <div className="header-content">
            <div className="header-left">
              <Button
                type="text"
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setCollapsed(!collapsed)}
                style={{
                  fontSize: 18,
                  width: 40,
                  height: 40,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              />
            </div>
            <div className="header-right">
              <span className="company-name">
                {user?.company?.name || '未设置公司'}
              </span>
              <Badge count={3} size="small">
                <Button
                  type="text"
                  icon={<BellOutlined />}
                  style={{ fontSize: 18, width: 40, height: 40 }}
                />
              </Badge>
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow>
                <div className="user-dropdown">
                  <Avatar
                    size={36}
                    icon={<UserOutlined />}
                    style={{
                      background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                    }}
                  />
                  <div style={{ lineHeight: 1.2 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{user?.name || user?.username}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {user?.role === 'ADMIN' ? '管理员' : user?.role === 'USER' ? '普通用户' : '查看者'}
                    </div>
                  </div>
                </div>
              </Dropdown>
            </div>
          </div>
        </Header>
        <Content className="content-wrapper">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
