import { useEffect, useState } from 'react';
import { Card, Tabs, Form, Input, Button, Table, Modal, Select, Space, message, Popconfirm, Typography } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { companyAPI, userAPI } from '../../utils/api';
import { useAuthStore } from '../../stores/auth';

const Title = Typography.Title;
const Option = Select.Option;

export default function Settings() {
  const { user } = useAuthStore();
  const [companyForm] = Form.useForm();
  const [userForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    loadCompany();
    if (user?.role === 'ADMIN') {
      loadUsers();
    }
  }, []);

  const loadCompany = async () => {
    try {
      const res: any = await companyAPI.get();
      companyForm.setFieldsValue(res.data);
    } catch (error) {
      console.error('加载公司信息失败:', error);
    }
  };

  const loadUsers = async () => {
    try {
      const res: any = await userAPI.list();
      setUsers(res.data);
    } catch (error) {
      console.error('加载用户失败:', error);
    }
  };

  const handleCompanySubmit = async () => {
    setLoading(true);
    try {
      const values = await companyAPI.update(companyForm.getFieldsValue());
      message.success('公司信息更新成功');
    } catch (error: any) {
      message.error(error?.error || '更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = () => {
    setEditingId(null);
    userForm.resetFields();
    setModalVisible(true);
  };

  const handleEditUser = (record: any) => {
    setEditingId(record.id);
    userForm.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await userAPI.delete(id);
      message.success('删除成功');
      loadUsers();
    } catch (error: any) {
      message.error(error?.error || '删除失败');
    }
  };

  const handleUserSubmit = async () => {
    try {
      const values = await userForm.validateFields();
      if (editingId) {
        await userAPI.update(editingId, values);
        message.success('更新成功');
      } else {
        await userAPI.create(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      loadUsers();
    } catch (error: any) {
      if (error.errorFields) return;
      message.error(error?.error || '操作失败');
    }
  };

  const userColumns = [
    { title: '用户名', dataIndex: 'username', key: 'username' },
    { title: '姓名', dataIndex: 'name', key: 'name' },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        const labels: Record<string, string> = { ADMIN: '管理员', USER: '普通用户', VIEWER: '查看者' };
        return labels[role] || role;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEditUser(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDeleteUser(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const items = [
    {
      key: 'company',
      label: '公司信息',
      children: (
        <Form form={companyForm} layout="vertical" style={{ maxWidth: 600 }}>
          <Form.Item name="name" label="公司名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="taxNumber" label="税号">
            <Input />
          </Form.Item>
          <Form.Item name="address" label="地址">
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="电话">
            <Input />
          </Form.Item>
          <Form.Item name="bankAccount" label="开户行账号">
            <Input />
          </Form.Item>
          <Form.Item>
            <Button type="primary" loading={loading} onClick={handleCompanySubmit}>
              保存
            </Button>
          </Form.Item>
        </Form>
      ),
    },
    ...(user?.role === 'ADMIN'
      ? [
          {
            key: 'users',
            label: '用户管理',
            children: (
              <div>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddUser} style={{ marginBottom: 16 }}>
                  新增用户
                </Button>
                <Table columns={userColumns} dataSource={users} rowKey="id" pagination={false} />
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>系统设置</Title>
      <Card>
        <Tabs items={items} />
      </Card>

      <Modal
        title={editingId ? '编辑用户' : '新增用户'}
        open={modalVisible}
        onOk={handleUserSubmit}
        onCancel={() => setModalVisible(false)}
      >
        <Form form={userForm} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true, min: 3, max: 20 }]}>
            <Input disabled={!!editingId} />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={editingId ? [] : [{ required: true, min: 6 }]}>
            <Input.Password placeholder={editingId ? '留空则不修改' : ''} />
          </Form.Item>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select>
              <Option value="ADMIN">管理员</Option>
              <Option value="USER">普通用户</Option>
              <Option value="VIEWER">查看者</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
