import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Card, Button, Input, Select, Space, Tag, message, Popconfirm, Tooltip, Typography } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, EyeOutlined, FileTextOutlined } from '@ant-design/icons';
import { invoiceAPI } from '../../utils/api';
import { formatAmount, formatDate } from '@biz-finance/shared/utils';
import { INVOICE_STATUS_LABELS } from '@biz-finance/shared/constants';
import type { Invoice, InvoiceType, InvoiceStatus } from '@biz-finance/shared/types';

const Option = Select.Option;
const Title = Typography.Title;
const Text = Typography.Text;

export default function InvoiceList() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [params, setParams] = useState({
    page: 1,
    pageSize: 20,
    type: undefined as InvoiceType | undefined,
    status: undefined as InvoiceStatus | undefined,
    search: '',
  });

  useEffect(() => {
    loadData();
  }, [params.page, params.pageSize, params.type, params.status]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await invoiceAPI.list(params);
      setData(res.data.items);
      setTotal(res.data.total);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await invoiceAPI.delete(id);
      message.success('删除成功');
      loadData();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const statusColors: Record<string, string> = {
    DRAFT: 'default',
    ISSUED: 'processing',
    RECEIVED: 'success',
    CANCELLED: 'error',
  };

  const typeColors: Record<string, string> = {
    OUTPUT: '#10b981',
    INPUT: '#3b82f6',
  };

  const columns = [
    {
      title: '发票号码',
      dataIndex: 'number',
      key: 'number',
      width: 160,
      render: (text: string) => (
        <Space>
          <FileTextOutlined style={{ color: '#4f46e5' }} />
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 90,
      render: (type: InvoiceType) => (
        <Tag
          color={typeColors[type]}
          style={{
            borderRadius: 6,
            fontWeight: 500,
            padding: '2px 12px',
          }}
        >
          {type === 'OUTPUT' ? '销项' : '进项'}
        </Tag>
      ),
    },
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 120,
      render: (date: string) => (
        <Text type="secondary">{formatDate(date)}</Text>
      ),
    },
    {
      title: '客户/供应商',
      key: 'entity',
      render: (_: any, record: Invoice) => (
        <Text strong>{record.customer?.name || record.supplier?.name || '-'}</Text>
      ),
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (amount: number) => (
        <span style={{ fontFamily: "'SF Mono', 'Monaco', monospace", fontWeight: 500 }}>
          {formatAmount(amount)}
        </span>
      ),
    },
    {
      title: '税额',
      dataIndex: 'taxAmount',
      key: 'taxAmount',
      align: 'right' as const,
      render: (amount: number) => (
        <span style={{ fontFamily: "'SF Mono', 'Monaco', monospace", color: '#6b7280' }}>
          {formatAmount(amount)}
        </span>
      ),
    },
    {
      title: '价税合计',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      align: 'right' as const,
      render: (amount: number) => (
        <span style={{
          fontFamily: "'SF Mono', 'Monaco', monospace",
          fontWeight: 700,
          fontSize: 15,
          color: '#1f2937',
        }}>
          {formatAmount(amount)}
        </span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: InvoiceStatus) => (
        <Tag color={statusColors[status]}>
          {INVOICE_STATUS_LABELS[status]}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: Invoice) => (
        <Space size={4}>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => navigate(`/invoices/${record.id}`)}
              style={{ color: '#4f46e5' }}
            />
          </Tooltip>
          <Popconfirm
            title="确定删除此发票？"
            description="删除后无法恢复"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Tooltip title="删除">
              <Button
                type="text"
                size="small"
                icon={<DeleteOutlined />}
                danger
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <Title level={4} className="page-title" style={{ margin: 0 }}>
            发票管理
          </Title>
          <Text type="secondary">管理进项和销项发票</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/invoices/new')}
          size="large"
        >
          新增发票
        </Button>
      </div>

      <Card>
        <div className="search-bar">
          <Input
            placeholder="搜索发票号码..."
            prefix={<SearchOutlined style={{ color: '#9ca3af' }} />}
            value={params.search}
            onChange={(e) => setParams({ ...params, search: e.target.value })}
            onPressEnter={loadData}
            style={{ width: 280 }}
            allowClear
          />
          <Select
            placeholder="发票类型"
            allowClear
            style={{ width: 140 }}
            value={params.type}
            onChange={(v) => setParams({ ...params, type: v, page: 1 })}
          >
            <Option value="OUTPUT">销项发票</Option>
            <Option value="INPUT">进项发票</Option>
          </Select>
          <Select
            placeholder="状态"
            allowClear
            style={{ width: 140 }}
            value={params.status}
            onChange={(v) => setParams({ ...params, status: v, page: 1 })}
          >
            {Object.entries(INVOICE_STATUS_LABELS).map(([key, label]) => (
              <Option key={key} value={key}>{label}</Option>
            ))}
          </Select>
          <Button icon={<ReloadOutlined />} onClick={loadData}>
            刷新
          </Button>
        </div>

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
            showTotal: (total) => (
              <Text type="secondary">共 <Text strong>{total}</Text> 条记录</Text>
            ),
            onChange: (page, pageSize) => setParams({ ...params, page, pageSize }),
          }}
          style={{ marginTop: 16 }}
        />
      </Card>
    </div>
  );
}
