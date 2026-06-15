// AI 路由 - 财务问答、发票OCR、报表分析、预测分析

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { chatWithAI, analyzeImage } from '../services/ai.js';
import {
  buildAIContext,
  getCompanyOverview,
  getMonthlyStats,
  getOverdueReceivables,
  getOverduePayables,
} from '../services/ai-data.js';

const ChatSchema = z.object({
  message: z.string().min(1, '消息不能为空').max(2000, '消息过长'),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional(),
});

const OCRSchema = z.object({
  image: z.string().min(1, '图片数据不能为空'),
});

const AnalyzeSchema = z.object({
  type: z.enum(['monthly', 'quarterly', 'yearly']).default('monthly'),
});

export async function aiRoutes(app: FastifyInstance) {
  // 财务智能问答
  app.post('/chat', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { message, history } = ChatSchema.parse(request.body);
    const companyId = (request as any).user.companyId;

    // 构建财务数据上下文
    const context = await buildAIContext(companyId, message);

    const systemPrompt = `你是一个专业的财务助手，帮助小微企业管理者分析财务数据、回答财务问题。

你的职责：
1. 基于提供的财务数据回答用户问题
2. 给出专业、准确的财务建议
3. 用简洁易懂的语言解释财务概念
4. 发现潜在的财务风险并提醒用户
5. 所有金额用人民币（¥）表示

当前财务数据：
${context}

请基于以上数据回答用户问题。如果数据不足以回答，请说明需要什么额外信息。`;

    // 构建对话历史
    const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    if (history) {
      history.slice(-10).forEach(h => messages.push(h)); // 最近10条历史
    }
    messages.push({ role: 'user', content: message });

    const answer = await chatWithAI({
      messages,
      system: systemPrompt,
      maxTokens: 2048,
      temperature: 0.7,
    });

    return { success: true, data: { answer } };
  });

  // 发票 OCR 识别
  app.post('/invoice-ocr', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { image } = OCRSchema.parse(request.body);

    const prompt = `请识别这张发票图片中的信息，并以 JSON 格式返回以下字段：
{
  "number": "发票号码",
  "type": "INPUT 或 OUTPUT（进项发票为INPUT，销项发票为OUTPUT）",
  "date": "开票日期（YYYY-MM-DD格式）",
  "amount": "不含税金额",
  "taxAmount": "税额",
  "totalAmount": "价税合计",
  "sellerName": "销售方名称",
  "buyerName": "购买方名称",
  "items": [
    {
      "name": "货物或服务名称",
      "spec": "规格型号",
      "unit": "单位",
      "quantity": "数量",
      "price": "单价",
      "amount": "金额",
      "taxRate": "税率",
      "taxAmount": "税额"
    }
  ]
}

请只返回 JSON，不要其他文字。如果某个字段无法识别，使用 null。`;

    const result = await analyzeImage(image, prompt);

    // 尝试解析 JSON
    let parsedData = null;
    try {
      // 提取 JSON 部分（可能包含在 ```json ``` 中）
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      // JSON 解析失败，返回原始文本
    }

    return {
      success: true,
      data: {
        raw: result,
        parsed: parsedData,
      },
    };
  });

  // 报表分析
  app.post('/analyze-report', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { type } = AnalyzeSchema.parse(request.body);
    const companyId = (request as any).user.companyId;

    // 获取财务数据
    const [overview, overdueReceivables, overduePayables, monthlyStats] = await Promise.all([
      getCompanyOverview(companyId),
      getOverdueReceivables(companyId),
      getOverduePayables(companyId),
      getMonthlyStats(companyId, type === 'yearly' ? 12 : type === 'quarterly' ? 3 : 1),
    ]);

    const dataContext = `
## 财务概览
- 发票总数: ${overview.invoices.total}，总金额: ¥${Number(overview.invoices.totalAmount).toLocaleString()}
- 应收账款: ${overview.receivables.total}笔，总额: ¥${Number(overview.receivables.totalAmount).toLocaleString()}，未收: ¥${overview.receivables.unpaidAmount.toLocaleString()}
- 应付账款: ${overview.payables.total}笔，总额: ¥${Number(overview.payables.totalAmount).toLocaleString()}，未付: ¥${overview.payables.unpaidAmount.toLocaleString()}

## 逾期应收（${overdueReceivables.length}笔）
${overdueReceivables.map(r => `- ${r.customer.name}: ¥${Number(r.amount).toLocaleString()}，到期 ${r.dueDate.toISOString().split('T')[0]}`).join('\n') || '无'}

## 逾期应付（${overduePayables.length}笔）
${overduePayables.map(p => `- ${p.supplier.name}: ¥${Number(p.amount).toLocaleString()}，到期 ${p.dueDate.toISOString().split('T')[0]}`).join('\n') || '无'}

## 期间发票统计
- 进项发票: ${monthlyStats.invoices.filter(i => i.type === 'INPUT').length}笔
- 销项发票: ${monthlyStats.invoices.filter(i => i.type === 'OUTPUT').length}笔
- 期间收款: ${monthlyStats.receivablePayments.length}笔
- 期间付款: ${monthlyStats.payablePayments.length}笔
`;

    const systemPrompt = `你是一个专业的财务分析师，请基于以下财务数据进行分析，给出专业的分析报告。

报告应包含：
1. 【财务健康度评估】- 整体财务状况评分和评价
2. 【现金流分析】- 收支平衡情况，现金流风险
3. 【应收账款分析】- 逾期情况，坏账风险
4. 【应付账款分析】- 付款压力，供应商关系
5. 【经营建议】- 3-5条具体可执行的建议
6. 【风险提示】- 需要关注的风险点

请用专业但易懂的语言，适合小微企业主阅读。`;

    const answer = await chatWithAI({
      messages: [{ role: 'user', content: `请分析以下财务数据：\n${dataContext}` }],
      system: systemPrompt,
      maxTokens: 3000,
      temperature: 0.5,
    });

    return { success: true, data: { analysis: answer, overview } };
  });

  // 预测分析
  app.post('/predict', { preHandler: [app.authenticate] }, async (request, reply) => {
    const companyId = (request as any).user.companyId;

    // 获取历史数据
    const [overview, monthlyStats, overdueReceivables] = await Promise.all([
      getCompanyOverview(companyId),
      getMonthlyStats(companyId, 6),
      getOverdueReceivables(companyId),
    ]);

    const dataContext = `
## 当前财务状况
- 应收总额: ¥${Number(overview.receivables.totalAmount).toLocaleString()}，未收: ¥${overview.receivables.unpaidAmount.toLocaleString()}
- 应付总额: ¥${Number(overview.payables.totalAmount).toLocaleString()}，未付: ¥${overview.payables.unpaidAmount.toLocaleString()}
- 净现金流: ¥${(overview.receivables.unpaidAmount - overview.payables.unpaidAmount).toLocaleString()}

## 近6个月数据
- 进项发票: ${monthlyStats.invoices.filter(i => i.type === 'INPUT').length}笔
- 销项发票: ${monthlyStats.invoices.filter(i => i.type === 'OUTPUT').length}笔
- 收款记录: ${monthlyStats.receivablePayments.length}笔
- 付款记录: ${monthlyStats.payablePayments.length}笔

## 逾期应收（影响未来现金流）
${overdueReceivables.map(r => `- ${r.customer.name}: ¥${Number(r.amount).toLocaleString()}`).join('\n') || '无'}
`;

    const systemPrompt = `你是一个财务预测专家，请基于历史数据预测未来3个月的财务趋势。

预测报告应包含：
1. 【收入预测】- 未来3个月预计收入范围
2. 【支出预测】- 未来3个月预计支出
3. 【现金流预测】- 现金流趋势和可能的资金缺口
4. 【收款预测】- 预计能收回的应收账款
5. 【风险预警】- 可能出现的资金风险
6. 【应对建议】- 提前做好资金安排的建议

请给出具体的数字范围和置信度。`;

    const answer = await chatWithAI({
      messages: [{ role: 'user', content: `请基于以下数据进行财务预测：\n${dataContext}` }],
      system: systemPrompt,
      maxTokens: 2048,
      temperature: 0.6,
    });

    return { success: true, data: { prediction: answer } };
  });
}
