import { useState, useRef, useEffect } from 'react';
import { Card, Input, Button, Typography, Space, Tag, Spin, message } from 'antd';
import {
  RobotOutlined,
  SendOutlined,
  BulbOutlined,
  BarChartOutlined,
  FileSearchOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { aiAPI } from '../../utils/api';

const Title = Typography.Title;
const Text = Typography.Text;
const Paragraph = Typography.Paragraph;
const TextArea = Input.TextArea;

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const quickQuestions = [
  { icon: <BarChartOutlined />, text: '本月财务概览如何？', color: '#4f46e5' },
  { icon: <FileSearchOutlined />, text: '哪些客户有逾期应收？', color: '#ef4444' },
  { icon: <RiseOutlined />, text: '最近的发票情况？', color: '#10b981' },
  { icon: <BulbOutlined />, text: '给我一些经营建议', color: '#f59e0b' },
];

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const history = messages.slice(-10).map(m => ({
        role: m.role,
        content: m.content,
      }));

      const res: any = await aiAPI.chat({
        message: text.trim(),
        history,
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: res.data.answer,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      message.error(error.message || 'AI 回答失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const res: any = await aiAPI.analyzeReport({ type: 'monthly' });

      const assistantMessage: Message = {
        role: 'assistant',
        content: `## 📊 月度财务分析报告\n\n${res.data.answer}`,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      message.error(error.message || '分析失败');
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePredict = async () => {
    setPredicting(true);
    try {
      const res: any = await aiAPI.predict();

      const assistantMessage: Message = {
        role: 'assistant',
        content: `## 🔮 财务预测报告\n\n${res.data.answer}`,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      message.error(error.message || '预测失败');
    } finally {
      setPredicting(false);
    }
  };

  const renderMessage = (msg: Message, index: number) => {
    const isUser = msg.role === 'user';

    return (
      <div
        key={index}
        style={{
          display: 'flex',
          justifyContent: isUser ? 'flex-end' : 'flex-start',
          marginBottom: 16,
        }}
      >
        <div
          style={{
            maxWidth: '75%',
            padding: '12px 16px',
            borderRadius: 12,
            background: isUser
              ? 'linear-gradient(135deg, #4f46e5, #7c3aed)'
              : '#f3f4f6',
            color: isUser ? '#fff' : '#1f2937',
          }}
        >
          {!isUser && (
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
              <RobotOutlined style={{ marginRight: 8, color: '#4f46e5' }} />
              <Text strong style={{ color: '#4f46e5' }}>AI 财务助手</Text>
            </div>
          )}
          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {msg.content.split('\n').map((line, i) => {
              // 简单的 Markdown 渲染
              if (line.startsWith('## ')) {
                return <div key={i} style={{ fontSize: 16, fontWeight: 700, margin: '8px 0 4px' }}>{line.replace('## ', '')}</div>;
              }
              if (line.startsWith('- ')) {
                return <div key={i} style={{ paddingLeft: 16 }}>• {line.substring(2)}</div>;
              }
              if (line.match(/^\d+\./)) {
                return <div key={i} style={{ paddingLeft: 16 }}>{line}</div>;
              }
              return <div key={i}>{line || <br />}</div>;
            })}
          </div>
          <div style={{ fontSize: 11, opacity: 0.6, marginTop: 8, textAlign: 'right' }}>
            {msg.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ height: 'calc(100vh - 112px)', display: 'flex', flexDirection: 'column' }}>
      {/* 头部 */}
      <Card
        style={{ marginBottom: 16, borderRadius: 12 }}
        bodyStyle={{ padding: '16px 24px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <RobotOutlined style={{ fontSize: 20, color: '#fff' }} />
            </div>
            <div>
              <Title level={5} style={{ margin: 0 }}>AI 财务助手</Title>
              <Text type="secondary" style={{ fontSize: 12 }}>基于小米 MiMo 大模型，智能分析您的财务数据</Text>
            </div>
          </Space>
          <Space>
            <Button
              icon={<BarChartOutlined />}
              onClick={handleAnalyze}
              loading={analyzing}
            >
              生成分析报告
            </Button>
            <Button
              icon={<RiseOutlined />}
              onClick={handlePredict}
              loading={predicting}
              type="primary"
            >
              财务预测
            </Button>
          </Space>
        </div>
      </Card>

      {/* 消息区域 */}
      <Card
        style={{ flex: 1, borderRadius: 12, marginBottom: 16, overflow: 'hidden' }}
        bodyStyle={{ height: '100%', overflow: 'auto', padding: 24 }}
      >
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <RobotOutlined style={{ fontSize: 64, color: '#d1d5db', marginBottom: 24 }} />
            <Title level={4} type="secondary">有什么财务问题可以问我</Title>
            <Paragraph type="secondary">
              我可以帮您分析财务数据、回答财务问题、生成分析报告
            </Paragraph>

            {/* 快捷问题 */}
            <div style={{ marginTop: 32 }}>
              <Text type="secondary" style={{ marginBottom: 16, display: 'block' }}>试试问我：</Text>
              <Space wrap>
                {quickQuestions.map((q, i) => (
                  <Tag
                    key={i}
                    icon={q.icon}
                    color={q.color}
                    style={{ padding: '8px 16px', cursor: 'pointer', fontSize: 14 }}
                    onClick={() => sendMessage(q.text)}
                  >
                    {q.text}
                  </Tag>
                ))}
              </Space>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => renderMessage(msg, i))}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
                <div style={{ padding: '12px 16px', borderRadius: 12, background: '#f3f4f6' }}>
                  <Space>
                    <RobotOutlined style={{ color: '#4f46e5' }} />
                    <Spin size="small" />
                    <Text type="secondary">AI 正在思考...</Text>
                  </Space>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </Card>

      {/* 输入区域 */}
      <Card style={{ borderRadius: 12 }} bodyStyle={{ padding: '16px 24px' }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <TextArea
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="输入您的财务问题...（Enter 发送，Shift+Enter 换行）"
            autoSize={{ minRows: 1, maxRows: 4 }}
            onPressEnter={e => {
              if (!e.shiftKey) {
                e.preventDefault();
                sendMessage(inputValue);
              }
            }}
            disabled={loading}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={() => sendMessage(inputValue)}
            loading={loading}
            disabled={!inputValue.trim()}
            style={{ height: 'auto' }}
          >
            发送
          </Button>
        </div>
      </Card>
    </div>
  );
}
