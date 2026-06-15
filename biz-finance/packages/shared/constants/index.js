// 增值税率
export const TAX_RATES = {
    ZERO: 0,
    ONE: 0.01,
    THREE: 0.03,
    SIX: 0.06,
    NINE: 0.09,
    THIRTEEN: 0.13,
};
// 默认会计科目
export const DEFAULT_ACCOUNTS = [
    // 资产类
    { code: '1001', name: '库存现金', type: 'ASSET' },
    { code: '1002', name: '银行存款', type: 'ASSET' },
    { code: '1012', name: '其他货币资金', type: 'ASSET' },
    { code: '1101', name: '交易性金融资产', type: 'ASSET' },
    { code: '1121', name: '应收票据', type: 'ASSET' },
    { code: '1122', name: '应收账款', type: 'ASSET' },
    { code: '1123', name: '预付账款', type: 'ASSET' },
    { code: '1131', name: '应收股利', type: 'ASSET' },
    { code: '1132', name: '应收利息', type: 'ASSET' },
    { code: '1221', name: '其他应收款', type: 'ASSET' },
    { code: '1401', name: '材料采购', type: 'ASSET' },
    { code: '1402', name: '在途物资', type: 'ASSET' },
    { code: '1403', name: '原材料', type: 'ASSET' },
    { code: '1405', name: '库存商品', type: 'ASSET' },
    { code: '1601', name: '固定资产', type: 'ASSET' },
    { code: '1602', name: '累计折旧', type: 'ASSET' },
    { code: '1701', name: '无形资产', type: 'ASSET' },
    // 负债类
    { code: '2001', name: '短期借款', type: 'LIABILITY' },
    { code: '2201', name: '应付票据', type: 'LIABILITY' },
    { code: '2202', name: '应付账款', type: 'LIABILITY' },
    { code: '2203', name: '预收账款', type: 'LIABILITY' },
    { code: '2211', name: '应付职工薪酬', type: 'LIABILITY' },
    { code: '2221', name: '应交税费', type: 'LIABILITY' },
    { code: '2231', name: '应付利息', type: 'LIABILITY' },
    { code: '2232', name: '应付股利', type: 'LIABILITY' },
    { code: '2241', name: '其他应付款', type: 'LIABILITY' },
    { code: '2501', name: '长期借款', type: 'LIABILITY' },
    // 所有者权益类
    { code: '3001', name: '实收资本', type: 'EQUITY' },
    { code: '3002', name: '资本公积', type: 'EQUITY' },
    { code: '3101', name: '盈余公积', type: 'EQUITY' },
    { code: '3103', name: '本年利润', type: 'EQUITY' },
    { code: '3104', name: '利润分配', type: 'EQUITY' },
    // 成本类
    { code: '4001', name: '生产成本', type: 'COST' },
    { code: '4101', name: '制造费用', type: 'COST' },
    { code: '5001', name: '主营业务成本', type: 'COST' },
    { code: '5301', name: '其他业务成本', type: 'COST' },
    { code: '5401', name: '营业税金及附加', type: 'COST' },
    { code: '5601', name: '销售费用', type: 'COST' },
    { code: '5602', name: '管理费用', type: 'COST' },
    { code: '5603', name: '财务费用', type: 'COST' },
    // 损益类
    { code: '6001', name: '主营业务收入', type: 'REVENUE' },
    { code: '6051', name: '其他业务收入', type: 'REVENUE' },
    { code: '6101', name: '公允价值变动损益', type: 'REVENUE' },
    { code: '6111', name: '投资收益', type: 'REVENUE' },
    { code: '6301', name: '营业外收入', type: 'REVENUE' },
    { code: '6701', name: '资产减值损失', type: 'REVENUE' },
    { code: '6711', name: '营业外支出', type: 'REVENUE' },
    { code: '6801', name: '所得税费用', type: 'REVENUE' },
];
// 支付方式显示名称
export const PAYMENT_METHOD_LABELS = {
    BANK: '银行转账',
    CASH: '现金',
    WECHAT: '微信',
    ALIPAY: '支付宝',
};
// 发票状态显示名称
export const INVOICE_STATUS_LABELS = {
    DRAFT: '草稿',
    ISSUED: '已开票',
    RECEIVED: '已收票',
    CANCELLED: '已作废',
};
// 应收/应付状态显示名称
export const PAYMENT_STATUS_LABELS = {
    PENDING: '待收款',
    PARTIAL: '部分收款',
    PAID: '已收款',
    OVERDUE: '已逾期',
};
// 账龄区间
export const AGING_BUCKETS = [
    { key: 'current', label: '0-30天', min: 0, max: 30 },
    { key: 'days30', label: '31-60天', min: 31, max: 60 },
    { key: 'days60', label: '61-90天', min: 61, max: 90 },
    { key: 'days90Plus', label: '90天以上', min: 91, max: Infinity },
];
//# sourceMappingURL=index.js.map