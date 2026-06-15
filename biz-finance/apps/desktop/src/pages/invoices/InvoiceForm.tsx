import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Form, Input, Select, DatePicker, Button, Card, Table, InputNumber, Space, message, Row, Col } from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { invoiceAPI, customerAPI, supplierAPI } from '../../utils/api';
import { calculateTax, calculateTotal } from '@biz-finance/shared/utils';
import dayjs from 'dayjs';

const { Option } = Select;

export default function InvoiceForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const invoiceType = Form.useWatch('type', form);

  useEffect(() => {
    loadOptions();
    if (id) {
      loadInvoice();
    }
  }, [id]);

  const loadOptions = async () => {
    try {
      const [custRes, suppRes] = await Promise.all([
        customerAPI.list({ pageSize: 1000 }),
        supplierAPI.list({ pageSize: 1000 }),
      ]);
      setCustomers((custRes as any).data.items);
      setSuppliers((suppRes as any).data.items);
    } catch (error) {
      console.error('加载选项失败:', error);
    }
  };

  const loadInvoice = async () => {
    setLoading(true);
    try {
      const res: any = await invoiceAPI.get(id!);
      const invoice = res.data;
      form.setFieldsValue({
        ...invoice,
        date: dayjs(invoice.date),
        items: invoice.items,
      });
    } catch (error) {
      message.error('加载发票失败');
    } finally {
      setLoading(false);
    }
  };

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const data = {
        ...values,
        date: values.date.toISOString(),
        items: values.items.map((item: any) => ({
          ...item,
          quantity: Number(item.quantity),
          price: Number(item.price),
          taxRate: Number(item.taxRate),
        })),
      };

      if (id) {
        await invoiceAPI.update(id, data);
        message.success('更新成功');
      } else {
        await invoiceAPI.create(data);
        message.success('创建成功');
      }
      navigate('/invoices');
    } catch (error: any) {
      message.error(error?.error || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title={id ? '编辑发票' : '新增发票'} loading={loading}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          type: 'OUTPUT',
          date: dayjs(),
          items: [{ name: '', quantity: 1, price: 0, taxRate: 0.13 }],
        }}
      >
        <Row gutter={24}>
          <Col span={8}>
            <Form.Item name="type" label="发票类型" rules={[{ required: true }]}>
              <Select>
                <Option value="OUTPUT">销项发票</Option>
                <Option value="INPUT">进项发票</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="number" label="发票号码" rules={[{ required: true }]}>
              <Input placeholder="请输入发票号码" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="date" label="开票日期" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={24}>
          <Col span={12}>
            {invoiceType === 'OUTPUT' ? (
              <Form.Item name="customerId" label="客户" rules={[{ required: true }]}>
                <Select showSearch placeholder="选择客户" optionFilterProp="children">
                  {customers.map((c) => (
                    <Option key={c.id} value={c.id}>{c.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            ) : (
              <Form.Item name="supplierId" label="供应商" rules={[{ required: true }]}>
                <Select showSearch placeholder="选择供应商" optionFilterProp="children">
                  {suppliers.map((s) => (
                    <Option key={s.id} value={s.id}>{s.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            )}
          </Col>
          <Col span={12}>
            <Form.Item name="remark" label="备注">
              <Input.TextArea rows={1} placeholder="备注信息" />
            </Form.Item>
          </Col>
        </Row>

        <Card title="发票明细" size="small" style={{ marginBottom: 24 }}>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                <Table
                  dataSource={fields}
                  rowKey="key"
                  pagination={false}
                  size="small"
                  columns={[
                    {
                      title: '商品/服务名称',
                      dataIndex: 'name',
                      width: 200,
                      render: (_: any, __: any, index: number) => (
                        <Form.Item name={[index, 'name']} noStyle rules={[{ required: true }]}>
                          <Input placeholder="请输入名称" />
                        </Form.Item>
                      ),
                    },
                    {
                      title: '数量',
                      dataIndex: 'quantity',
                      width: 100,
                      render: (_: any, __: any, index: number) => (
                        <Form.Item name={[index, 'quantity']} noStyle rules={[{ required: true }]}>
                          <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      ),
                    },
                    {
                      title: '单价',
                      dataIndex: 'price',
                      width: 120,
                      render: (_: any, __: any, index: number) => (
                        <Form.Item name={[index, 'price']} noStyle rules={[{ required: true }]}>
                          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
                        </Form.Item>
                      ),
                    },
                    {
                      title: '税率',
                      dataIndex: 'taxRate',
                      width: 100,
                      render: (_: any, __: any, index: number) => (
                        <Form.Item name={[index, 'taxRate']} noStyle>
                          <Select style={{ width: '100%' }}>
                            <Option value={0.13}>13%</Option>
                            <Option value={0.09}>9%</Option>
                            <Option value={0.06}>6%</Option>
                            <Option value={0.03}>3%</Option>
                            <Option value={0.01}>1%</Option>
                            <Option value={0}>0%</Option>
                          </Select>
                        </Form.Item>
                      ),
                    },
                    {
                      title: '操作',
                      width: 60,
                      render: (_: any, __: any, index: number) => (
                        <MinusCircleOutlined onClick={() => remove(index)} style={{ color: '#ff4d4f' }} />
                      ),
                    },
                  ]}
                />
                <Button
                  type="dashed"
                  onClick={() => add({ name: '', quantity: 1, price: 0, taxRate: 0.13 })}
                  icon={<PlusOutlined />}
                  style={{ marginTop: 8, width: '100%' }}
                >
                  添加明细
                </Button>
              </>
            )}
          </Form.List>
        </Card>

        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading}>
              {id ? '更新' : '创建'}
            </Button>
            <Button onClick={() => navigate('/invoices')}>
              取消
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
}
