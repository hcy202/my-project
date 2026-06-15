export declare const TAX_RATES: {
    readonly ZERO: 0;
    readonly ONE: 0.01;
    readonly THREE: 0.03;
    readonly SIX: 0.06;
    readonly NINE: 0.09;
    readonly THIRTEEN: 0.13;
};
export type TaxRateKey = keyof typeof TAX_RATES;
export declare const DEFAULT_ACCOUNTS: readonly [{
    readonly code: "1001";
    readonly name: "库存现金";
    readonly type: "ASSET";
}, {
    readonly code: "1002";
    readonly name: "银行存款";
    readonly type: "ASSET";
}, {
    readonly code: "1012";
    readonly name: "其他货币资金";
    readonly type: "ASSET";
}, {
    readonly code: "1101";
    readonly name: "交易性金融资产";
    readonly type: "ASSET";
}, {
    readonly code: "1121";
    readonly name: "应收票据";
    readonly type: "ASSET";
}, {
    readonly code: "1122";
    readonly name: "应收账款";
    readonly type: "ASSET";
}, {
    readonly code: "1123";
    readonly name: "预付账款";
    readonly type: "ASSET";
}, {
    readonly code: "1131";
    readonly name: "应收股利";
    readonly type: "ASSET";
}, {
    readonly code: "1132";
    readonly name: "应收利息";
    readonly type: "ASSET";
}, {
    readonly code: "1221";
    readonly name: "其他应收款";
    readonly type: "ASSET";
}, {
    readonly code: "1401";
    readonly name: "材料采购";
    readonly type: "ASSET";
}, {
    readonly code: "1402";
    readonly name: "在途物资";
    readonly type: "ASSET";
}, {
    readonly code: "1403";
    readonly name: "原材料";
    readonly type: "ASSET";
}, {
    readonly code: "1405";
    readonly name: "库存商品";
    readonly type: "ASSET";
}, {
    readonly code: "1601";
    readonly name: "固定资产";
    readonly type: "ASSET";
}, {
    readonly code: "1602";
    readonly name: "累计折旧";
    readonly type: "ASSET";
}, {
    readonly code: "1701";
    readonly name: "无形资产";
    readonly type: "ASSET";
}, {
    readonly code: "2001";
    readonly name: "短期借款";
    readonly type: "LIABILITY";
}, {
    readonly code: "2201";
    readonly name: "应付票据";
    readonly type: "LIABILITY";
}, {
    readonly code: "2202";
    readonly name: "应付账款";
    readonly type: "LIABILITY";
}, {
    readonly code: "2203";
    readonly name: "预收账款";
    readonly type: "LIABILITY";
}, {
    readonly code: "2211";
    readonly name: "应付职工薪酬";
    readonly type: "LIABILITY";
}, {
    readonly code: "2221";
    readonly name: "应交税费";
    readonly type: "LIABILITY";
}, {
    readonly code: "2231";
    readonly name: "应付利息";
    readonly type: "LIABILITY";
}, {
    readonly code: "2232";
    readonly name: "应付股利";
    readonly type: "LIABILITY";
}, {
    readonly code: "2241";
    readonly name: "其他应付款";
    readonly type: "LIABILITY";
}, {
    readonly code: "2501";
    readonly name: "长期借款";
    readonly type: "LIABILITY";
}, {
    readonly code: "3001";
    readonly name: "实收资本";
    readonly type: "EQUITY";
}, {
    readonly code: "3002";
    readonly name: "资本公积";
    readonly type: "EQUITY";
}, {
    readonly code: "3101";
    readonly name: "盈余公积";
    readonly type: "EQUITY";
}, {
    readonly code: "3103";
    readonly name: "本年利润";
    readonly type: "EQUITY";
}, {
    readonly code: "3104";
    readonly name: "利润分配";
    readonly type: "EQUITY";
}, {
    readonly code: "4001";
    readonly name: "生产成本";
    readonly type: "COST";
}, {
    readonly code: "4101";
    readonly name: "制造费用";
    readonly type: "COST";
}, {
    readonly code: "5001";
    readonly name: "主营业务成本";
    readonly type: "COST";
}, {
    readonly code: "5301";
    readonly name: "其他业务成本";
    readonly type: "COST";
}, {
    readonly code: "5401";
    readonly name: "营业税金及附加";
    readonly type: "COST";
}, {
    readonly code: "5601";
    readonly name: "销售费用";
    readonly type: "COST";
}, {
    readonly code: "5602";
    readonly name: "管理费用";
    readonly type: "COST";
}, {
    readonly code: "5603";
    readonly name: "财务费用";
    readonly type: "COST";
}, {
    readonly code: "6001";
    readonly name: "主营业务收入";
    readonly type: "REVENUE";
}, {
    readonly code: "6051";
    readonly name: "其他业务收入";
    readonly type: "REVENUE";
}, {
    readonly code: "6101";
    readonly name: "公允价值变动损益";
    readonly type: "REVENUE";
}, {
    readonly code: "6111";
    readonly name: "投资收益";
    readonly type: "REVENUE";
}, {
    readonly code: "6301";
    readonly name: "营业外收入";
    readonly type: "REVENUE";
}, {
    readonly code: "6701";
    readonly name: "资产减值损失";
    readonly type: "REVENUE";
}, {
    readonly code: "6711";
    readonly name: "营业外支出";
    readonly type: "REVENUE";
}, {
    readonly code: "6801";
    readonly name: "所得税费用";
    readonly type: "REVENUE";
}];
export declare const PAYMENT_METHOD_LABELS: Record<string, string>;
export declare const INVOICE_STATUS_LABELS: Record<string, string>;
export declare const PAYMENT_STATUS_LABELS: Record<string, string>;
export declare const AGING_BUCKETS: readonly [{
    readonly key: "current";
    readonly label: "0-30天";
    readonly min: 0;
    readonly max: 30;
}, {
    readonly key: "days30";
    readonly label: "31-60天";
    readonly min: 31;
    readonly max: 60;
}, {
    readonly key: "days60";
    readonly label: "61-90天";
    readonly min: 61;
    readonly max: 90;
}, {
    readonly key: "days90Plus";
    readonly label: "90天以上";
    readonly min: 91;
    readonly max: number;
}];
//# sourceMappingURL=index.d.ts.map