import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, message, Typography } from 'antd';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useAuthStore } from '../stores/auth';
import { authAPI } from '../utils/api';

const { Text } = Typography;

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      const res: any = await authAPI.login(values);
      if (res.success) {
        setAuth(res.data.token, res.data.user);
        message.success('登录成功，欢迎回来！');
        navigate('/');
      }
    } catch (error: any) {
      message.error(error?.error || '登录失败，请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <Card className="login-card" bordered={false}>
        <div className="login-title">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <div style={{
              width: 56,
              height: 56,
              background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
              borderRadius: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 16px rgba(79, 70, 229, 0.3)',
            }}>
              <SafetyCertificateOutlined style={{ fontSize: 28, color: '#fff' }} />
            </div>
          </div>
          <h2>小微企业财务系统</h2>
        </div>
        <div className="login-subtitle">
          高效管理您的财务，让生意更简单
        </div>
        <Form
          name="login"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
          style={{ marginTop: 8 }}
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#9ca3af' }} />}
              placeholder="请输入用户名"
              style={{ height: 48, fontSize: 15 }}
            />
          </Form.Item>
          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#9ca3af' }} />}
              placeholder="请输入密码"
              style={{ height: 48, fontSize: 15 }}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 16 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{
                height: 48,
                fontSize: 16,
                fontWeight: 600,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                border: 'none',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.4)',
              }}
            >
              登 录
            </Button>
          </Form.Item>
        </Form>
        {/* [H8] 移除默认凭据显示，仅在开发环境显示 */}
        {import.meta.env.DEV && (
          <div style={{
            textAlign: 'center',
            padding: '16px 0 0',
            borderTop: '1px solid #f3f4f6',
          }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              开发环境默认账号: <Text strong style={{ color: '#4f46e5' }}>admin</Text>
              {' / '}
              密码: <Text strong style={{ color: '#4f46e5' }}>admin123</Text>
            </Text>
          </div>
        )}
      </Card>
    </div>
  );
}
