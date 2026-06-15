import { useEffect, useState } from 'react';
import { Table, Card, Button, Input, Select, Space, Tag, Modal, Form, DatePicker, InputNumber, message, Popconfirm } from 'antd';
import { PlusOutlined, SearchOutlined, DollarOutlined } from '@ant-design/icons';
import { payableAPI, supplierAPI } from '../../utils/api';
import { formatAmount, formatDate } from '@biz-finance/shared/utils';
import { PAYMENT_METHOD_LABELS } from '@biz-finance/shared/constants';
import dayjs from 'dayjs';

const { Option } = Select;

export default function PayableList() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [params, setParams] = useState({ page: 1, pageSize: 20, status: undefined as string | undefined, search: '' });
  const [modalVisible, setModalVisible] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [paymentForm] = Form.useForm();

  useEffect(() => {
    loadData();
    loadSuppliers();
  }, [params.page, params.pageSize, params.status]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await payableAPI.list(params);
      setData(res.data.items);
      setTotal(res.data.total);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const loadSuppliers = async () => {
    try {
      const res: any = await supplierAPI.list({ pageSize: 1000 });
      setSuppliers(res.data.items);
    } catch (error) {
      console.error('加载供应商失败:', error);
    }
  };

  const handleAdd = () => {
    form.resetFields();
    setModalVisible(true);
  };

  const handlePayment = (id: string) => {
    setCurrentId(id);
    paymentForm.resetFields();
    setPaymentModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await payableAPI.delete(id);
      message.success('删除成功');
      loadData();
    } catch (error: any) {
      message.error(error?.error || '删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      await payableAPI.create({
        ...values,
        dueDate: values.dueDate.toISOString(),
      });
      message.success('创建成功');
      setModalVisible(false);
      loadData();
    } catch (error: any) {
      if (error.errorFields) return;
      message.error(error?.error || '操作失败');
    }
  };

  const handlePaymentSubmit = async () => {
    try {
      const values = await paymentForm.validateFields();
      await payableAPI.addPayment(currentId!, {
        ...values,
        date: values.date.toISOString(),
      });
      message.success('付款成功');
      setPaymentModalVisible(false);
      loadData();
    } catch (error: any) {
      if (error.errorFields) return;
      message.error(error?.error || '操作失败');
    }
  };

  const statusColors: Record<string, string> = {
    PENDING: 'orange',
    PARTIAL: 'blue',
    PAID: 'green',
    OVERDUE: 'red',
  };

  const statusLabels: Record<string, string> = {
    PENDING: '待付款',
    PARTIAL: '部分付款',
    PAID: '已付款',
    OVERDUE: '已逾期',
  };

  const columns = [
    { title: '供应商', dataIndex: 'supplierName', key: 'supplier' },
    {
      title: '应付金额',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (v: number) => formatAmount(v),
    },
    {
      title: '已付金额',
      dataIndex: 'paidAmount',
      key: 'paidAmount',
      align: 'right' as const,
      render: (v: number) => formatAmount(v),
    },
    {
      title: '未付金额',
      key: 'remaining',
      align: 'right' as const,
      render: (_: any, record: any) => formatAmount(Number(record.amount) - Number(record.paidAmount)),
    },
    {
      title: '到期日',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (date: string) => formatDate(date),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={statusColors[status]}>{statusLabels[status]}</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: any) => (
        <Space>
          {record.status !== 'PAID' && (
            <Button type="link" size="small" icon={<DollarOutlined />} onClick={() => handlePayment(record.id)}>
              付款
            </Button>
          )}
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        title="应付账款"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增应付
          </Button>
        }
      >
        <Space style={{ marginBottom: 16 }}>
          <Input
            placeholder="搜索供应商"
            prefix={<SearchOutlined />}
            value={params.search}
            onChange={(e) => setParams({ ...params, search: e.target.value })}
            onPressEnter={loadData}
            style={{ width: 200 }}
          />
          <Select
            placeholder="状态"
            allowClear
            style={{ width: 120 }}
            value={params.status}
            onChange={(v) => setParams({ ...params, status: v, page: 1 })}
          >
            {Object.entries(statusLabels).map(([key, label]) => (
              <Option key={key} value={key}>{label}</Option>
            ))}
          </Select>
        </Space>
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={{
            current: params.page,
            pageSize: params.pageSize,
            total,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => setParams({ ...params, page, pageSize }),
          }}
        />
      </Card>

      {/* 新增应付弹窗 */}
      <Modal title="新增应付账款" open={modalVisible} onOk={handleSubmit} onCancel={() => setModalVisible(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="supplierId" label="供应商" rules={[{ required: true, message: '请选择供应商' }]}>
            <Select showSearch placeholder="选择供应商" optionFilterProp="children">
              {suppliers.map((s) => (
                <Option key={s.id} value={s.id}>{s.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="amount" label="应付金额" rules={[{ required: true, message: '请输入金额' }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="dueDate" label="到期日" rules={[{ required: true, message: '请选择到期日' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="备注信息" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 付款弹窗 */}
      <Modal title="付款" open={paymentModalVisible} onOk={handlePaymentSubmit} onCancel={() => setPaymentModalVisible(false)}>
        <Form form={paymentForm} layout="vertical" initialValues={{ date: dayjs(), method: 'BANK' }}>
          <Form.Item name="amount" label="付款金额" rules={[{ required: true, message: '请输入金额' }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="date" label="付款日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="method" label="付款方式" rules={[{ required: true }]}>
            <Select>
              {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                <Option key={key} value={key}>{label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="备注信息" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
