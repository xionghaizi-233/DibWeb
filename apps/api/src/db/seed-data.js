import { ALLOWED_ICONS, NEWS_CATEGORIES, INQUIRY_TYPES, INQUIRY_STATUSES } from '@dib/shared';

export { ALLOWED_ICONS, NEWS_CATEGORIES, INQUIRY_TYPES, INQUIRY_STATUSES };

export function buildSeedData() {
  return {
    settings: {
      brandName: '帝博生物',
      companyName: '广州帝博生物科技有限公司',
      logo: '/uploads/LOGO-DIB.png',
      phoneDisplay: '020-XXXX XXXX',
      phoneHref: 'tel:02000000000',
      email: 'contact@dib-bio.example',
      supportEmail: 'support@dib-bio.example',
      address: '广州市黄埔区科学城',
      icp: '粤ICP备XXXXXXXX号',
      icpUrl: 'https://beian.miit.gov.cn/',
      heroEyebrow: 'Life Science · Research Reagents',
      heroTitle: 'DIB 帝博生物・稳定可靠的科研试剂供应伙伴',
      heroSubtitle: '专注细胞培养试剂、高品质动物血清与实验室耗材，为生命科学研究提供品质保障',
      heroTypedDefault: '高品质动物血清 · 细胞培养基 · 缓冲液试剂 · 科研耗材',
      typedStrings: [
        '高品质动物血清 · 稳定批次供应',
        '细胞培养基 · 配方成熟可靠',
        '缓冲液试剂 · 严格品控放行',
        '科研耗材 · 现货快速配送'
      ],
      ctaTitle: '科研试剂选型与报价咨询',
      ctaSubtitle: '专业技术团队 1 对 1 响应，提供完整选型方案',
      catalogToast: '产品目录正在整理中，请通过咨询表单获取最新版目录。',
      afterSalesToast: '如需售后支持，请通过上方联系方式或咨询表单与我们联系。',
      shippingToast: '配送与退换详情请联系客服确认，我们将按产品品类与您沟通具体安排。',
      downloadToast: '资料下载请联系我们获取，我们会提供最新版本文件。',
      copyright: '© 2026 广州帝博生物科技有限公司 版权所有'
    },
    stats: [
      { eyebrow: '01', value: 1000, decimals: 0, suffix: '+', label: '在售产品 SKU' },
      { eyebrow: '02', value: 300, decimals: 0, suffix: '+', label: '服务科研机构' },
      { eyebrow: '03', value: 99.8, decimals: 1, suffix: '%', label: '批次合格率' },
      { eyebrow: '04', value: 24, decimals: 0, suffix: 'h', label: '技术响应时效' }
    ],
    products: [
      {
        id: 'cell-culture', icon: 'i-flask', title: '细胞培养系列',
        carouselSummary: '培养基 · 消化液 · 缓冲液 · 冻存液',
        description: '覆盖细胞生长、传代与冻存关键环节，配方稳定、批次一致，适配常规细胞系培养场景。',
        tags: ['培养基', '消化液', '缓冲液', '冻存液'], active: true
      },
      {
        id: 'animal-serum', icon: 'i-serum', title: '动物血清系列',
        carouselSummary: '胎牛血清 · 特级血清 · 透析血清 · 灭活血清',
        description: '多种规格与处理等级可选，严格冷链储运，为细胞增殖提供稳定的营养支持。',
        tags: ['胎牛血清', '特级血清', '透析血清', '灭活血清'], active: true
      },
      {
        id: 'common-reagents', icon: 'i-reagent', title: '常用试剂系列',
        carouselSummary: 'PBS 缓冲液 · 染色试剂 · 抗体稀释液 · 标准品',
        description: '基础缓冲体系与检测辅助试剂，配制规范、标识清晰，满足日常实验的稳定使用需求。',
        tags: ['PBS 缓冲液', '染色试剂', '抗体稀释液', '标准品'], active: true
      },
      {
        id: 'lab-consumables', icon: 'i-consumable', title: '科研耗材系列',
        carouselSummary: '离心管 · 培养皿 · 移液枪头 · 细胞培养板',
        description: '高洁净度塑料耗材，规格齐全、适配主流实验器具，降低操作过程中的污染风险。',
        tags: ['离心管', '培养皿', '移液枪头', '细胞培养板'], active: true
      }
    ],
    advantages: [
      { title: '严格品控批次稳定', description: '从原料验收到批次放行，建立完整记录与追溯管理。' },
      { title: '现货储备快速配送', description: '常用培养基、血清与耗材保持常备库存，缩短等待周期。' },
      { title: '专业技术支持', description: '技术人员协助选型、浓度优化与实验异常排查。' },
      { title: '定制化试剂方案', description: '按实验方向提供规格包装与配方调整建议。' }
    ],
    processSteps: [
      { icon: 'i-consult', stepLabel: 'STEP 01', title: '选型咨询', description: '明确实验目标与规格要求，给出适配建议。' },
      { icon: 'i-truck', stepLabel: 'STEP 02', title: '下单配送', description: '现货快速出库，冷链与包装按品类规范执行。' },
      { icon: 'i-support', stepLabel: 'STEP 03', title: '售后支持', description: '使用指导与问题跟进，24h 内响应技术需求。' }
    ],
    qcSeries: {
      '7': [
        { label: '周一', v: 99.62 }, { label: '周二', v: 99.74 }, { label: '周三', v: 99.68 },
        { label: '周四', v: 99.85 }, { label: '周五', v: 99.79 }, { label: '周六', v: 99.91 },
        { label: '周日', v: 99.80 }
      ],
      '30': [
        { label: '12/01', v: 99.58 }, { label: '12/05', v: 99.71 }, { label: '12/09', v: 99.66 },
        { label: '12/13', v: 99.83 }, { label: '12/17', v: 99.75 }, { label: '12/21', v: 99.88 },
        { label: '12/25', v: 99.72 }, { label: '12/29', v: 99.92 }
      ],
      '90': [
        { label: '第 1 周', v: 99.52 }, { label: '第 2 周', v: 99.64 }, { label: '第 3 周', v: 99.59 },
        { label: '第 4 周', v: 99.78 }, { label: '第 5 周', v: 99.71 }, { label: '第 6 周', v: 99.86 },
        { label: '第 7 周', v: 99.69 }, { label: '第 8 周', v: 99.81 }, { label: '第 9 周', v: 99.77 },
        { label: '第 10 周', v: 99.90 }, { label: '第 11 周', v: 99.74 }, { label: '第 12 周', v: 99.93 }
      ]
    },
    ringMetrics: [
      { percent: 99.8, title: '批次合格率', description: '近 12 个月检测记录汇总' },
      { percent: 100, title: '检测覆盖率', description: '出库批次全项检测覆盖' },
      { percent: 98.6, title: '按期交付率', description: '现货订单履约情况统计' }
    ],
    certifications: [
      { icon: 'i-shield', title: 'ISO 质量管理体系', description: '标准化流程覆盖采购、验收与放行。' },
      { icon: 'i-shield', title: '生物安全备案', description: '经营与仓储流程符合相关管理要求。' },
      { icon: 'i-shield', title: '产品批次检测', description: '每批次留存检测记录与追溯信息。' },
      { icon: 'i-shield', title: '进口报关资质', description: '合规进口渠道与完整单证管理。' },
      { icon: 'i-shield', title: '第三方质检报告', description: '关键指标由独立机构复核确认。' },
      { icon: 'i-shield', title: '无菌检测认证', description: '无菌与支原体项目常规检测。' }
    ],
    news: [
      {
        id: 'news-fbs-batch', category: 'product', date: '2026-12-18',
        title: '胎牛血清新批次到库，适配多类细胞培养需求',
        summary: '本批次已完成无菌、支原体与内毒素检测，配套检测报告可随货提供。欢迎咨询批次信息与样品申请。',
        detail: '本次到库批次已完成无菌、支原体、内毒素及病毒污染检测，检测报告随货提供。适用于常规贴壁细胞与悬浮细胞培养，可提供 100 mL / 500 mL 两种规格样品。如需批次报告或试用装，请通过咨询表单提交需求。',
        published: true
      },
      {
        id: 'news-medium-guide', category: 'knowledge', date: '2026-12-05',
        title: '细胞培养基选择与换液节奏：稳定性的关键细节',
        summary: '从细胞类型、血清比例到缓冲体系，梳理培养基选型中容易被忽略的影响因素，帮助降低批次间差异。',
        detail: '培养基选型应综合考虑细胞系来源、血清比例、缓冲体系与葡萄糖含量。建议传代后 24 小时内完成首次换液，此后按细胞生长密度每 2–3 天换液一次；换液前将培养基平衡至 37℃，可减少温度与 pH 波动对细胞状态的影响。',
        published: true
      },
      {
        id: 'news-support-24h', category: 'company', date: '2026-11-22',
        title: 'DIB 技术支持团队升级 24 小时响应机制',
        summary: '面向高校与生物医药研发客户，提供选型咨询、使用指导与售后跟进的一体化支持流程。',
        detail: '升级后的响应机制覆盖选型咨询、使用指导与售后跟进三个阶段，工作日内 24 小时内给予技术回复。针对血清批次差异、培养基浑浊、支原体排查等常见问题，技术团队可提供远程协助与处理建议。',
        published: true
      }
    ]
  };
}
