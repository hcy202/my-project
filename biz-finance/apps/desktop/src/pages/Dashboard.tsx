import { useEffect, useState } from 'react';
import { Row, Col, Card, Table, Tag, Typography, Progress, Space, Tooltip } from 'antd';
import {
  ArrowUpOutlined,
  ArrowDownOutlined,
  MoneyCollectOutlined,
  PayCircleOutlined,
  FileTextOutlined,
  TeamOutlined,
  ShopOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  RiseOutlined,
  FallOutlined,
} from '@ant-design/icons';
import { invoiceAPI, receivableAPI, payableAPI, customerAPI, supplierAPI } from '../utils/api';
import { formatAmount } from '@biz-finance/shared/utils';

const Title = Typography.Title;
const Text = Typography.Text;

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    invoice: { input: { count: 0, totalAmount: 0 }, output: { count: 0, totalAmount: 0 } },
    receivable: { current: { amount: 0, count: 0 }, days30: { amount: 0, count: 0 }, days60: { amount: 0, count: 0 }, days90Plus: { amount: 0, count: 0 } },
    payable: { current: { amount: 0, count: 0 }, days30: { amount: 0, count: 0 }, days60: { amount: 0, count: 0 }, days90Plus: { amount: 0, count: 0 } },
    customerCount: 0,
    supplierCount: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [invoiceRes, receivableRes, payableRes, customerRes, supplierRes] = await Promise.all([
        invoiceAPI.stats({ year: new Date().getFullYear(), month: new Date().getMonth() + 1 }),
        receivableAPI.aging(),
        payableAPI.aging(),
        customerAPI.list({ pageSize: 1 }),
        supplierAPI.list({ pageSize: 1 }),
      ]);

      const invoiceData = (invoiceRes as any).data || {};
      const receivableData = (receivableRes as any).data || [];
      const payableData = (payableRes as any).data || [];

      // Sum up aging data from array
      const sumAging = (arr: any[]) => ({
        current: arr.reduce((s, r) => s + (r.current || 0), 0),
        days30: arr.reduce((s, r) => s + (r.days30 || 0), 0),
        days60: arr.reduce((s, r) => s + (r.days60 || 0), 0),
        days90Plus: arr.reduce((s, r) => s + (r.days90Plus || 0), 0),
      });

      const receivableAging = sumAging(Array.isArray(receivableData) ? receivableData : []);
      const payableAging = sumAging(Array.isArray(payableData) ? payableData : []);

      setStats({
        invoice: {
          input: { count: invoiceData.count || 0, totalAmount: invoiceData.totalPurchase || 0 },
          output: { count: invoiceData.count || 0, totalAmount: invoiceData.totalSales || 0 },
        },
        receivable: {
          current: { amount: receivableAging.current, count: 0 },
          days30: { amount: receivableAging.days30, count: 0 },
          days60: { amount: receivableAging.days60, count: 0 },
          days90Plus: { amount: receivableAging.days90Plus, count: 0 },
        },
        payable: {
          current: { amount: payableAging.current, count: 0 },
          days30: { amount: payableAging.days30, count: 0 },
          days60: { amount: payableAging.days60, count: 0 },
          days90Plus: { amount: payableAging.days90Plus, count: 0 },
        },
        customerCount: (customerRes as any).data?.total || 0,
        supplierCount: (supplierRes as any).data?.total || 0,
      });
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalReceivable =
    stats.receivable.current.amount +
    stats.receivable.days30.amount +
    stats.receivable.days60.amount +
    stats.receivable.days90Plus.amount;

  const totalPayable =
    stats.payable.current.amount +
    stats.payable.days30.amount +
    stats.payable.days60.amount +
    stats.payable.days90Plus.amount;

  const overdueReceivable = stats.receivable.days90Plus.amount;
  const overduePayable = stats.payable.days90Plus.amount;

  const agingColumns = [
    {
      title: '账龄区间',
      dataIndex: 'label',
      key: 'label',
      render: (text: string, record: any) => (
        <Space>
          <ClockCircleOutlined style={{ color: record.key === 'days90Plus' ? '#ef4444' : '#6b7280' }} />
          <span>{text}</span>
        </Space>
      ),
    },
    {
      title: '笔数',
      dataIndex: 'count',
      key: 'count',
      align: 'center' as const,
      render: (count: number) => (
        <span style={{ fontWeight: 600, color: count > 0 ? '#4f46e5' : '#9ca3af' }}>
          {count}
        </span>
      ),
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (amount: number) => (
        <span style={{
          fontFamily: "'SF Mono', 'Monaco', 'Menlo', 'Consolas', monospace",
          fontWeight: 600,
          color: amount > 0 ? '#1f2937' : '#9ca3af',
        }}>
          {formatAmount(amount)}
        </span>
      ),
    },
    {
      title: '占比',
      key: 'percent',
      align: 'right' as const,
      render: (_: any, record: any) => {
        const total = stats.receivable.current.amount + stats.receivable.days30.amount + stats.receivable.days60.amount + stats.receivable.days90Plus.amount;
        const percent = total > 0 ? (record.amount / total) * 100 : 0;
        return (
          <Progress
            percent={Math.round(percent)}
            size="small"
            strokeColor={record.key === 'days90Plus' ? '#ef4444' : '#4f46e5'}
            style={{ width: 80, margin: 0 }}
          />
        );
      },
    },
  ];

  const receivableData = [
    { key: 'current', label: '0-30天', amount: stats.receivable.current.amount, count: stats.receivable.current.count },
    { key: 'days30', label: '31-60天', amount: stats.receivable.days30.amount, count: stats.receivable.days30.count },
    { key: 'days60', label: '61-90天', amount: stats.receivable.days60.amount, count: stats.receivable.days60.count },
    { key: 'days90Plus', label: '90天以上', amount: stats.receivable.days90Plus.amount, count: stats.receivable.days90Plus.count },
  ];

  const payableData = [
    { key: 'current', label: '0-30天', amount: stats.payable.current.amount, count: stats.payable.current.count },
    { key: 'days30', label: '31-60天', amount: stats.payable.days30.amount, count: stats.payable.days30.count },
    { key: 'days60', label: '61-90天', amount: stats.payable.days60.amount, count: stats.payable.days60.count },
    { key: 'days90Plus', label: '90天以上', amount: stats.payable.days90Plus.amount, count: stats.payable.days90Plus.count },
  ];

  return (
    <div className="fade-in">
      <div className="page-header">
        <Title level={4} className="page-title" style={{ margin: 0 }}>
          工作台
        </Title>
        <Text type="secondary">
          欢迎回来，今日数据概览
        </Text>
      </div>

      {/* 统计卡片 */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <div className="stat-card" style={{ borderLeft: '4px solid #10b981' }}>
            <div className="stat-card-icon green">
              <RiseOutlined />
            </div>
            <div className="stat-card-value" style={{ color: '#10b981' }}>
              {formatAmount(stats.invoice.output.totalAmount)}
            </div>
            <div className="stat-card-label">
              本月销项发票
              <Text type="secondary" style={{ marginLeft: 8 }}>
                {stats.invoice.output.count} 张
              </Text>
            </div>
          </div>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <div className="stat-card" style={{ borderLeft: '4px solid #3b82f6' }}>
            <div className="stat-card-icon blue">
              <FallOutlined />
            </div>
            <div className="stat-card-value" style={{ color: '#3b82f6' }}>
              {formatAmount(stats.invoice.input.totalAmount)}
            </div>
            <div className="stat-card-label">
              本月进项发票
              <Text type="secondary" style={{ marginLeft: 8 }}>
                {stats.invoice.input.count} 张
              </Text>
            </div>
          </div>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <div className="stat-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
            <div className="stat-card-icon purple">
              <MoneyCollectOutlined />
            </div>
            <div className="stat-card-value" style={{ color: '#8b5cf6' }}>
              {formatAmount(totalReceivable)}
            </div>
            <div className="stat-card-label">
              应收账款余额
              {overdueReceivable > 0 && (
                <Tooltip title="包含逾期账款">
                  <ExclamationCircleOutlined style={{ color: '#ef4444', marginLeft: 8 }} />
                </Tooltip>
              )}
            </div>
          </div>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <div className="stat-card" style={{ borderLeft: '4px solid #f59e0b' }}>
            <div className="stat-card-icon orange">
              <PayCircleOutlined />
            </div>
            <div className="stat-card-value" style={{ color: '#f59e0b' }}>
              {formatAmount(totalPayable)}
            </div>
            <div className="stat-card-label">
              应付账款余额
              {overduePayable > 0 && (
                <Tooltip title="包含逾期账款">
                  <ExclamationCircleOutlined style={{ color: '#ef4444', marginLeft: 8 }} />
                </Tooltip>
              )}
            </div>
          </div>
        </Col>
      </Row>

      {/* 快捷统计 */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" style={{ textAlign: 'center' }}>
            <Space direction="vertical" size={4}>
              <TeamOutlined style={{ fontSize: 24, color: '#4f46e5' }} />
              <Text type="secondary">客户数量</Text>
              <Title level={4} style={{ margin: 0 }}>{stats.customerCount}</Title>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" style={{ textAlign: 'center' }}>
            <Space direction="vertical" size={4}>
              <ShopOutlined style={{ fontSize: 24, color: '#7c3aed' }} />
              <Text type="secondary">供应商数量</Text>
              <Title level={4} style={{ margin: 0 }}>{stats.supplierCount}</Title>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" style={{ textAlign: 'center' }}>
            <Space direction="vertical" size={4}>
              <FileTextOutlined style={{ fontSize: 24, color: '#10b981' }} />
              <Text type="secondary">本月发票</Text>
              <Title level={4} style={{ margin: 0 }}>
                {stats.invoice.output.count + stats.invoice.input.count}
              </Title>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" style={{ textAlign: 'center' }}>
            <Space direction="vertical" size={4}>
              <MoneyCollectOutlined style={{ fontSize: 24, color: '#f59e0b' }} />
              <Text type="secondary">待收款</Text>
              <Title level={4} style={{ margin: 0 }}>
                {stats.receivable.current.count + stats.receivable.days30.count + stats.receivable.days60.count + stats.receivable.days90Plus.count}
              </Title>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* 账龄分析 */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <MoneyCollectOutlined style={{ color: '#8b5cf6' }} />
                <span>应收账龄分析</span>
              </Space>
            }
            extra={<Text type="secondary">单位：元</Text>}
            loading={loading}
          >
            <Table
              dataSource={receivableData}
              columns={agingColumns}
              pagination={false}
              size="small"
              rowKey="key"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <PayCircleOutlined style={{ color: '#f59e0b' }} />
                <span>应付账龄分析</span>
              </Space>
            }
            extra={<Text type="secondary">单位：元</Text>}
            loading={loading}
          >
            <Table
              dataSource={payableData}
              columns={agingColumns}
              pagination={false}
              size="small"
              rowKey="key"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
