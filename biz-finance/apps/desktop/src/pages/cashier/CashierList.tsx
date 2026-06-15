import { useEffect, useState } from 'react';
import { Table, Card, Button, Input, Select, Space, Tag, Modal, Form, DatePicker, InputNumber, message, Popconfirm, Row, Col, Statistic } from 'antd';
import { PlusOutlined, SearchOutlined, ArrowUpOutlined, ArrowDownOutlined, WalletOutlined } from '@ant-design/icons';
import { cashierAPI } from '../../utils/api';
import { formatAmount, formatDate } from '@biz-finance/shared/utils';
import { PAYMENT_METHOD_LABELS } from '@biz-finance/shared/constants';
import dayjs from 'dayjs';

const { Option } = Select;

export default function CashierList() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({ totalIn: 0, totalOut: 0, balance: 0, count: 0 });
  const [params, setParams] = useState({ page: 1, pageSize: 20, type: undefined as string | undefined, method: undefined as string | undefined });
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
    loadSummary();
  }, [params.page, params.pageSize, params.type, params.method]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await cashierAPI.list(params);
      setData(res.data.items);
      setTotal(res.data.total);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    try {
      const res: any = await cashierAPI.summary();
      setSummary(res.data);
    } catch (error) {
      console.error('加载汇总失败:', error);
    }
  };

  const handleAdd = () => {
    form.resetFields();
    form.setFieldsValue({ date: dayjs(), type: 'IN', method: 'BANK' });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await cashierAPI.delete(id);
      message.success('删除成功');
      loadData();
      loadSummary();
    } catch (error: any) {
      message.error(error?.error || '删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      await cashierAPI.create({
        ...values,
        date: values.date.format('YYYY-MM-DD'),
      });
      message.success('创建成功');
      setModalVisible(false);
      loadData();
      loadSummary();
    } catch (error: any) {
      if (error.errorFields) return;
      message.error(error?.error || '操作失败');
    }
  };

  const typeColors: Record<string, string> = {
    IN: 'green',
    OUT: 'red',
  };

  const typeLabels: Record<string, string> = {
    IN: '收入',
    OUT: '支出',
  };

  const columns = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      render: (date: string) => formatDate(date),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag color={typeColors[type]} icon={type === 'IN' ? <ArrowUpOutlined /> : <ArrowDownOutlined />}>
          {typeLabels[type]}
        </Tag>
      ),
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (amount: number, record: any) => (
        <span style={{ color: record.type === 'IN' ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>
          {record.type === 'IN' ? '+' : '-'}{formatAmount(amount)}
        </span>
      ),
    },
    {
      title: '方式',
      dataIndex: 'method',
      key: 'method',
      render: (method: string) => PAYMENT_METHOD_LABELS[method] || method,
    },
    {
      title: '说明',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      align: 'right' as const,
      render: (balance: number) => (
        <span style={{ fontWeight: 600 }}>{formatAmount(balance)}</span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: any) => (
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
          <Button type="link" size="small" danger>
            删除
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总收入"
              value={summary.totalIn}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#52c41a' }}
              suffix={<ArrowUpOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总支出"
              value={summary.totalOut}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#ff4d4f' }}
              suffix={<ArrowDownOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="当前余额"
              value={summary.balance}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#1890ff' }}
              suffix={<WalletOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="交易笔数"
              value={summary.count}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="出纳管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增流水
          </Button>
        }
      >
        <Space style={{ marginBottom: 16 }}>
          <Select
            placeholder="类型"
            allowClear
            style={{ width: 100 }}
            value={params.type}
            onChange={(v) => setParams({ ...params, type: v, page: 1 })}
          >
            <Option value="IN">收入</Option>
            <Option value="OUT">支出</Option>
          </Select>
          <Select
            placeholder="方式"
            allowClear
            style={{ width: 120 }}
            value={params.method}
            onChange={(v) => setParams({ ...params, method: v, page: 1 })}
          >
            {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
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

      <Modal title="新增资金流水" open={modalVisible} onOk={handleSubmit} onCancel={() => setModalVisible(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="类型" rules={[{ required: true, message: '请选择类型' }]}>
            <Select>
              <Option value="IN">收入</Option>
              <Option value="OUT">支出</Option>
            </Select>
          </Form.Item>
          <Form.Item name="amount" label="金额" rules={[{ required: true, message: '请输入金额' }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="method" label="方式" rules={[{ required: true, message: '请选择方式' }]}>
            <Select>
              {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                <Option key={key} value={key}>{label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="date" label="日期" rules={[{ required: true, message: '请选择日期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="description" label="说明" rules={[{ required: true, message: '请输入说明' }]}>
            <Input.TextArea rows={2} placeholder="交易说明" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
