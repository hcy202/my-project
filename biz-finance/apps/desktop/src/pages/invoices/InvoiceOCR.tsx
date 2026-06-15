import { useState } from 'react';
import { Modal, Upload, Button, Typography, Space, Spin, Descriptions, message } from 'antd';
import { UploadOutlined, ScanOutlined, CheckCircleOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { aiAPI } from '../../utils/api';

const Title = Typography.Title;
const Text = Typography.Text;

interface InvoiceOCRProps {
  visible: boolean;
  onClose: () => void;
  onResult: (data: any) => void;
}

export default function InvoiceOCR({ visible, onClose, onResult }: InvoiceOCRProps) {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleScan = async () => {
    if (fileList.length === 0) {
      message.warning('请先上传发票图片');
      return;
    }

    setLoading(true);
    try {
      // 获取文件的 base64
      const file = fileList[0];
      const reader = new FileReader();

      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          // 去掉 data:image/xxx;base64, 前缀
          const base64Data = result.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file.originFileObj as File);
      });

      const res: any = await aiAPI.invoiceOCR({ image: base64 });

      if (res.data.parsed) {
        setResult(res.data.parsed);
        message.success('发票识别成功！');
      } else {
        message.warning('识别结果格式不正确，请手动填写');
      }
    } catch (error: any) {
      message.error(error.message || '识别失败');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (result) {
      onResult(result);
      handleClose();
    }
  };

  const handleClose = () => {
    setFileList([]);
    setResult(null);
    onClose();
  };

  return (
    <Modal
      title={
        <Space>
          <ScanOutlined />
          <span>发票智能识别</span>
        </Space>
      }
      open={visible}
      onCancel={handleClose}
      width={600}
      footer={
        result
          ? [
              <Button key="cancel" onClick={handleClose}>
                取消
              </Button>,
              <Button key="confirm" type="primary" icon={<CheckCircleOutlined />} onClick={handleConfirm}>
                确认填入
              </Button>,
            ]
          : [
              <Button key="cancel" onClick={handleClose}>
                取消
              </Button>,
              <Button
                key="scan"
                type="primary"
                icon={<ScanOutlined />}
                onClick={handleScan}
                loading={loading}
                disabled={fileList.length === 0}
              >
                开始识别
              </Button>,
            ]
      }
    >
      {!result ? (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <Upload
            accept="image/*"
            maxCount={1}
            fileList={fileList}
            onChange={({ fileList }) => setFileList(fileList)}
            beforeUpload={() => false}
            listType="picture-card"
          >
            {fileList.length === 0 && (
              <div>
                <UploadOutlined style={{ fontSize: 24, color: '#9ca3af' }} />
                <div style={{ marginTop: 8, color: '#6b7280' }}>点击上传发票图片</div>
              </div>
            )}
          </Upload>

          {loading && (
            <div style={{ marginTop: 24 }}>
              <Spin size="large" />
              <div style={{ marginTop: 16 }}>
                <Text type="secondary">AI 正在识别发票内容...</Text>
              </div>
            </div>
          )}

          <div style={{ marginTop: 24, color: '#6b7280', fontSize: 13 }}>
            <p>支持 JPG、PNG 格式的发票图片</p>
            <p>请确保图片清晰，发票内容完整</p>
          </div>
        </div>
      ) : (
        <div>
          <Title level={5} style={{ marginBottom: 16 }}>
            <CheckCircleOutlined style={{ color: '#10b981', marginRight: 8 }} />
            识别结果
          </Title>

          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="发票号码">{result.number || '-'}</Descriptions.Item>
            <Descriptions.Item label="发票类型">
              {result.type === 'OUTPUT' ? '销项发票' : result.type === 'INPUT' ? '进项发票' : result.type || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="开票日期">{result.date || '-'}</Descriptions.Item>
            <Descriptions.Item label="销售方">{result.sellerName || '-'}</Descriptions.Item>
            <Descriptions.Item label="购买方">{result.buyerName || '-'}</Descriptions.Item>
            <Descriptions.Item label="不含税金额">¥{result.amount || '0'}</Descriptions.Item>
            <Descriptions.Item label="税额">¥{result.taxAmount || '0'}</Descriptions.Item>
            <Descriptions.Item label="价税合计">
              <Text strong style={{ color: '#ef4444', fontSize: 16 }}>
                ¥{result.totalAmount || '0'}
              </Text>
            </Descriptions.Item>
          </Descriptions>

          {result.items && result.items.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <Text strong>发票明细：</Text>
              {result.items.map((item: any, i: number) => (
                <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <Text>{item.name}</Text>
                  <Text type="secondary" style={{ marginLeft: 8 }}>
                    ¥{item.amount} × {item.quantity || 1}
                  </Text>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
