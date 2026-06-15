import { useEffect, useState } from 'react';
import { Card, Row, Col, DatePicker, Table, Typography, Spin } from 'antd';
import { reportAPI } from '../../utils/api';
import { formatAmount } from '@biz-finance/shared/utils';
import dayjs from 'dayjs';

const Title = Typography.Title;

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(dayjs().year());
  const [profitLoss, setProfitLoss] = useState<any>(null);
  const [receivableAging, setReceivableAging] = useState<any[]>([]);
  const [payableAging, setPayableAging] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, [year]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [plRes, raRes, paRes] = await Promise.all([
        reportAPI.profitLoss({ year }),
        reportAPI.receivableAging(),
        reportAPI.payableAging(),
      ]);
      setProfitLoss((plRes as any).data);
      setReceivableAging((raRes as any).data);
      setPayableAging((paRes as any).data);
    } catch (error) {
      console.error('加载报表数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const agingColumns = [
    { title: '名称', dataIndex: ['customer', 'name'], key: 'name', render: (_: any, record: any) => record.customer?.name || record.supplier?.name },
    { title: '0-30天', dataIndex: 'current', key: 'current', align: 'right' as const, render: (v: number) => formatAmount(v) },
    { title: '31-60天', dataIndex: 'days30', key: 'days30', align: 'right' as const, render: (v: number) => formatAmount(v) },
    { title: '61-90天', dataIndex: 'days60', key: 'days60', align: 'right' as const, render: (v: number) => formatAmount(v) },
    { title: '90天以上', dataIndex: 'days90Plus', key: 'days90Plus', align: 'right' as const, render: (v: number) => formatAmount(v) },
    { title: '合计', dataIndex: 'total', key: 'total', align: 'right' as const, render: (v: number) => <strong>{formatAmount(v)}</strong> },
  ];

  return (
    <Spin spinning={loading}>
      <div>
        <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
          <Title level={4} style={{ margin: 0 }}>报表中心</Title>
          <DatePicker
            picker="year"
            value={dayjs().year(year)}
            onChange={(d) => d && setYear(d.year())}
          />
        </Row>

        {/* 利润表 */}
        <Card title="利润表" style={{ marginBottom: 24 }}>
          <Table
            dataSource={[
              { key: 'revenue', label: '营业收入', amount: profitLoss?.revenue || 0 },
              { key: 'cost', label: '营业成本', amount: profitLoss?.cost || 0 },
              { key: 'grossProfit', label: '毛利润', amount: profitLoss?.grossProfit || 0, bold: true },
            ]}
            columns={[
              { title: '项目', dataIndex: 'label', key: 'label' },
              {
                title: '金额',
                dataIndex: 'amount',
                key: 'amount',
                align: 'right',
                render: (v: number, record: any) => (
                  <span style={{ fontWeight: record.bold ? 700 : 400 }}>{formatAmount(v)}</span>
                ),
              },
            ]}
            pagination={false}
            size="small"
          />
        </Card>

        {/* 账龄分析 */}
        <Row gutter={24}>
          <Col span={12}>
            <Card title="应收账龄分析">
              <Table
                dataSource={receivableAging}
                columns={agingColumns}
                rowKey={(record, index) => record.customer?.id ?? `row-${index}`}
                pagination={false}
                size="small"
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0}><strong>合计</strong></Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                      <strong>{formatAmount(receivableAging.reduce((s, r) => s + r.current, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">
                      <strong>{formatAmount(receivableAging.reduce((s, r) => s + r.days30, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      <strong>{formatAmount(receivableAging.reduce((s, r) => s + r.days60, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">
                      <strong>{formatAmount(receivableAging.reduce((s, r) => s + r.days90Plus, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">
                      <strong>{formatAmount(receivableAging.reduce((s, r) => s + r.total, 0))}</strong>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                )}
              />
            </Card>
          </Col>
          <Col span={12}>
            <Card title="应付账龄分析">
              <Table
                dataSource={payableAging}
                columns={agingColumns}
                rowKey={(record, index) => record.supplier?.id ?? `row-${index}`}
                pagination={false}
                size="small"
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0}><strong>合计</strong></Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                      <strong>{formatAmount(payableAging.reduce((s, p) => s + p.current, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">
                      <strong>{formatAmount(payableAging.reduce((s, p) => s + p.days30, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      <strong>{formatAmount(payableAging.reduce((s, p) => s + p.days60, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">
                      <strong>{formatAmount(payableAging.reduce((s, p) => s + p.days90Plus, 0))}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">
                      <strong>{formatAmount(payableAging.reduce((s, p) => s + p.total, 0))}</strong>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                )}
              />
            </Card>
          </Col>
        </Row>
      </div>
    </Spin>
  );
}
