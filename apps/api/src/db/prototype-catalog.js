/**
 * 官网原型目录数据（原 frontend/site/assets/data.js 的静态部分）。
 *
 * 用途：`npm run seed:dictionary` 初始化或重置演示目录（分类树 / 产品 / 资料 / 方案 / 图库）。
 * 正式运营后以 /admin 后台维护为准，此处仅用于新环境快速还原可演示的站点内容。
 */

export const CATEGORY_TREE = [
  {
    key: 'lab-reagent',
    name: '实验试剂',
    children: [
      { key: 'cell-culture', name: '细胞培养试剂', children: [{ key: 'medium', name: '培养基' }, { key: 'digestion', name: '消化液' }, { key: 'cryo', name: '冻存液' }] },
      { key: 'buffer-base', name: '缓冲与基础试剂', children: [{ key: 'pbs', name: 'PBS 缓冲液' }, { key: 'stain', name: '染色试剂' }] }
    ]
  },
  {
    key: 'chem-reagent',
    name: '化学试剂',
    children: [
      { key: 'biochem', name: '生化试剂', children: [{ key: 'standard', name: '蛋白标准品' }, { key: 'assay', name: '检测试剂盒' }] },
      { key: 'analytical', name: '分析试剂', children: [{ key: 'salt', name: '缓冲盐' }, { key: 'indicator', name: '指示剂' }] }
    ]
  },
  {
    key: 'animal-serum',
    name: '动物血清',
    children: [{ key: 'fbs', name: '胎牛血清', children: [{ key: 'fbs-std', name: '标准级' }, { key: 'fbs-dial', name: '透析级' }, { key: 'fbs-hi', name: '热灭活' }] }]
  },
  {
    key: 'consumable',
    name: '科研耗材',
    children: [
      { key: 'culture-ware', name: '细胞培养耗材', children: [{ key: 'flask', name: '培养瓶' }, { key: 'dish', name: '培养皿' }, { key: 'plate', name: '培养板' }] },
      { key: 'liquid-ware', name: '液体处理耗材', children: [{ key: 'tube', name: '离心管' }, { key: 'tip', name: '移液枪头' }] }
    ]
  }
];

/** 原型产品：l1/l2/l3 对应上面的分类树，price/unit 为展示价 */
export const PRODUCTS = [
  {
    id: 'CM-101', slug: 'dmem-high-glucose', title: 'DMEM 高糖培养基', l1: 'lab-reagent', l2: 'cell-culture', l3: 'medium', sub: '培养基', art: 'flask',
    summary: '适用于贴壁细胞常规培养，氨基酸与维生素配比稳定，支持高增殖速率细胞系。',
    specs: [['规格', '500 mL / 1000 mL'], ['储存', '2–8 ℃ 避光保存'], ['灭菌', '0.22 μm 过滤除菌'], ['质控', 'pH、渗透压、无菌、支原体、细胞生长试验']],
    views: ['flask', 'bottle', 'plate'], price: 68, unit: '500 mL'
  },
  {
    id: 'CM-102', slug: 'trypsin-edta', title: '胰蛋白酶-EDTA 消化液', l1: 'lab-reagent', l2: 'cell-culture', l3: 'digestion', sub: '消化液', art: 'bottle',
    summary: '用于贴壁细胞传代消化，浓度经过优化，作用温和、消化时间可控。',
    specs: [['规格', '100 mL / 500 mL'], ['储存', '-20 ℃ 冷冻保存'], ['灭菌', '0.22 μm 过滤除菌'], ['适用', '常规贴壁细胞系传代']],
    views: ['bottle', 'flask', 'tube'], price: 58, unit: '100 mL'
  },
  {
    id: 'CM-103', slug: 'cell-freezing-medium', title: '无血清细胞冻存液', l1: 'lab-reagent', l2: 'cell-culture', l3: 'cryo', sub: '冻存液', art: 'vial',
    summary: '成分明确、无需程序降温，适用于多种细胞系的低温冻存与复苏。',
    specs: [['规格', '50 mL / 100 mL'], ['储存', '2–8 ℃ 避光'], ['特点', '无血清、无动物源成分'], ['复苏活率', '批次一致性验证']],
    views: ['vial', 'bottle', 'tube'], price: 198, unit: '50 mL'
  },
  {
    id: 'FS-201', slug: 'fetal-bovine-serum', title: '胎牛血清（标准级）', l1: 'animal-serum', l2: 'fbs', l3: 'fbs-std', sub: '胎牛血清', art: 'bottle',
    summary: '严格冷链采集与多级过滤，生长因子活性稳定，适用于常规细胞培养。',
    specs: [['规格', '50 mL / 500 mL'], ['储存', '-20 ℃ 冷冻'], ['过滤', '三级 0.1 μm 过滤'], ['随货', '批次质检报告、来源声明']],
    views: ['bottle', 'bag', 'vial'], price: 3200, unit: '500 mL'
  },
  {
    id: 'FS-202', slug: 'dialyzed-serum', title: '透析胎牛血清', l1: 'animal-serum', l2: 'fbs', l3: 'fbs-dial', sub: '透析血清', art: 'bag',
    summary: '去除小分子与部分激素干扰，适用于对血清背景敏感的实验体系。',
    specs: [['规格', '100 mL / 500 mL'], ['储存', '-20 ℃ 冷冻'], ['处理', '透析去除小分子成分'], ['适用', '分子检测与敏感细胞培养']],
    views: ['bag', 'bottle', 'vial'], price: 3800, unit: '500 mL'
  },
  {
    id: 'FS-203', slug: 'heat-inactivated-serum', title: '热灭活胎牛血清', l1: 'animal-serum', l2: 'fbs', l3: 'fbs-hi', sub: '灭活血清', art: 'vial',
    summary: '按 56 ℃ 30 分钟标准工艺灭活补体，减少补体介导的细胞反应。',
    specs: [['规格', '50 mL / 500 mL'], ['储存', '-20 ℃ 冷冻'], ['灭活', '56 ℃ 30 min 标准处理'], ['质控', '无菌、内毒素、支原体检测']],
    views: ['vial', 'bottle', 'bag'], price: 3450, unit: '500 mL'
  },
  {
    id: 'RB-301', slug: 'sterile-pbs', title: '无菌 PBS 缓冲液（1×）', l1: 'lab-reagent', l2: 'buffer-base', l3: 'pbs', sub: '缓冲液', art: 'bottle',
    summary: 'pH 7.4 等渗磷酸盐缓冲体系，适用于细胞洗涤、稀释与常规实验操作。',
    specs: [['规格', '500 mL / 1000 mL'], ['储存', '2–8 ℃ 室温亦可'], ['pH', '7.4 ± 0.1'], ['灭菌', '0.22 μm 过滤除菌']],
    views: ['bottle', 'flask', 'tube'], price: 45, unit: '500 mL'
  },
  {
    id: 'RB-302', slug: 'cell-staining-kit', title: '细胞活力染色试剂', l1: 'lab-reagent', l2: 'buffer-base', l3: 'stain', sub: '染色试剂', art: 'vial',
    summary: '用于细胞活率与凋亡快速评估，信号清晰、操作流程简洁。',
    specs: [['规格', '50 次 / 100 次'], ['储存', '-20 ℃ 避光'], ['检测', '流式 / 荧光显微'], ['配套', '含缓冲液与阳性对照']],
    views: ['vial', 'plate', 'bottle'], price: 680, unit: '50 次'
  },
  {
    id: 'RB-303', slug: 'protein-standard', title: '蛋白定量标准品', l1: 'chem-reagent', l2: 'biochem', l3: 'standard', sub: '标准品', art: 'tube',
    summary: '浓度经标定，适用于 BCA / Bradford 等常规蛋白定量方法的曲线绘制。',
    specs: [['规格', '1 mL / 支'], ['储存', '2–8 ℃ 或按说明'], ['标定', '批次浓度证书'], ['适用', '常规蛋白定量实验']],
    views: ['tube', 'vial', 'bottle'], price: 320, unit: '1 mL'
  },
  {
    id: 'LC-401', slug: 'centrifuge-tube', title: '无菌离心管（15 / 50 mL）', l1: 'consumable', l2: 'liquid-ware', l3: 'tube', sub: '离心管', art: 'tube',
    summary: '高透明聚丙烯材质，刻度清晰，耐高速离心与低温储存。',
    specs: [['规格', '15 mL / 50 mL'], ['材质', '医用级聚丙烯'], ['灭菌', '辐照灭菌'], ['洁净', '无 DNase / RNase、无热原']],
    views: ['tube', 'vial', 'flask'], price: 128, unit: '50 mL / 包'
  },
  {
    id: 'LC-402', slug: 'cell-culture-dish', title: '细胞培养皿（玻底 / 常规）', l1: 'consumable', l2: 'culture-ware', l3: 'dish', sub: '培养皿', art: 'dish',
    summary: '底面平整、光学性能优异，适合显微成像与常规细胞培养。',
    specs: [['规格', '35 / 60 / 100 mm'], ['材质', '光学级聚苯乙烯'], ['表面', 'TC 处理 / 未处理可选'], ['包装', '独立无菌包装']],
    views: ['dish', 'plate', 'flask'], price: 165, unit: '100 mm / 盒'
  },
  {
    id: 'LC-403', slug: 'pipette-tips', title: '低吸附滤芯移液枪头', l1: 'consumable', l2: 'liquid-ware', l3: 'tip', sub: '移液枪头', art: 'tip',
    summary: '适配主流移液器，滤芯阻隔气溶胶，降低交叉污染风险。',
    specs: [['规格', '10 / 200 / 1000 μL'], ['滤芯', '疏水滤芯'], ['洁净', '无 DNase / RNase、无热原'], ['适配', '主流单道与多道移液器']],
    views: ['tip', 'tube', 'plate'], price: 148, unit: '1000 μL / 盒'
  },
  {
    id: 'RB-304', slug: 'bca-protein-assay', title: 'BCA 蛋白定量试剂盒', l1: 'chem-reagent', l2: 'biochem', l3: 'assay', sub: '检测试剂盒', art: 'vial',
    summary: '线性范围宽、抗干扰能力强，适用于细胞裂解液与纯化样品的蛋白浓度测定。',
    specs: [['规格', '50 次 / 100 次'], ['储存', '2–8 ℃ 避光'], ['检测波长', '562 nm'], ['配套', '含标准品与工作液']],
    views: ['vial', 'bottle', 'plate'], price: 480, unit: '50 次'
  },
  {
    id: 'RB-305', slug: 'phosphate-salt-powder', title: '磷酸盐缓冲盐粉末', l1: 'chem-reagent', l2: 'analytical', l3: 'salt', sub: '缓冲盐', art: 'bottle',
    summary: '用于自配 PBS 等渗缓冲液，溶解迅速、批次稳定，适合大批量实验配制。',
    specs: [['规格', '500 g / 1 kg'], ['储存', '常温干燥'], ['配制', '按说明定容后过滤除菌'], ['pH', '7.4 ± 0.1']],
    views: ['bottle', 'flask', 'tube'], price: 88, unit: '500 g'
  },
  {
    id: 'RB-306', slug: 'phenol-red-indicator', title: '酚红指示剂溶液', l1: 'chem-reagent', l2: 'analytical', l3: 'indicator', sub: '指示剂', art: 'vial',
    summary: '用于培养基 pH 变化目视监测，颜色变化敏锐、添加量小。',
    specs: [['规格', '100 mL'], ['储存', '2–8 ℃ 避光'], ['适用', '细胞培养基 pH 指示'], ['灭菌', '0.22 μm 过滤除菌']],
    views: ['vial', 'bottle', 'flask'], price: 65, unit: '100 mL'
  },
  {
    id: 'LC-404', slug: 'cell-culture-plate', title: '细胞培养板（6 / 12 / 24 孔）', l1: 'consumable', l2: 'culture-ware', l3: 'plate', sub: '培养板', art: 'plate',
    summary: '孔间隔离良好、边缘效应低，适用于细胞增殖、转染与高通量筛选。',
    specs: [['规格', '6 / 12 / 24 / 96 孔'], ['材质', '光学级聚苯乙烯'], ['表面', 'TC 处理可选'], ['包装', '独立无菌包装']],
    views: ['plate', 'dish', 'flask'], price: 138, unit: '5 块 / 盒'
  },
  {
    id: 'LC-405', slug: 'cell-culture-flask', title: '细胞培养瓶（T25 / T75）', l1: 'consumable', l2: 'culture-ware', l3: 'flask', sub: '培养瓶', art: 'flask',
    summary: '贴壁面积充足、气体交换稳定，瓶盖透气/密封可选，适配常规传代培养。',
    specs: [['规格', 'T25 / T75 / T175'], ['材质', '光学级聚苯乙烯'], ['表面', 'TC 处理'], ['包装', '独立无菌包装']],
    views: ['flask', 'dish', 'plate'], price: 118, unit: '10 个 / 盒'
  }
];

export const SOLUTIONS = [
  {
    title: '胎牛血清使用与融化指南', cat: '血清应用', date: '2026.10.18',
    brief: '从解冻温度、灭活条件到批次替换验证，梳理血清使用中的关键控制点。',
    detail: '建议采用 4 ℃ 缓慢融化并轻轻混匀，避免反复冻融；56 ℃ 30 分钟热灭活须按细胞系要求执行。更换新批次前，建议并行培养 3–5 代做生长曲线与形态对比，确认状态一致后再批量切换。全程留存批次号与质检报告，便于结果追溯。'
  },
  {
    title: '细胞培养常见误区与排查', cat: '细胞培养', date: '2026.09.26',
    brief: '围绕细胞来源、培养基更换节奏、支原体污染与传代密度，归纳高频问题。',
    detail: '传代密度过高或过低都会影响增殖速率，建议按细胞系推荐密度接种并记录倍增时间；培养基开封后按说明避光冷藏，避免长期室温放置；定期做支原体检测，新引入细胞先隔离观察，再并入主培养体系。'
  },
  {
    title: '无菌缓冲液配制与保存要点', cat: '缓冲体系', date: '2026.08.14',
    brief: 'pH 校准、过滤除菌与分装储存的标准化流程，保证缓冲体系稳定。',
    detail: '配制时使用校准后的 pH 计，在目标温度下定容与调 pH；0.22 μm 滤膜除菌后分装至无菌容器，避免多次开瓶；标注配制日期、批号与操作人，按说明书条件储存，开封后建议限定使用周期。'
  },
  {
    title: 'DNA 提取纯度控制思路', cat: '分子实验', date: '2026.07.02',
    brief: '从样本裂解、蛋白去除到洗脱条件，梳理影响核酸得率与纯度的关键环节。',
    detail: '样本裂解应充分且避免过度机械剪切；洗涤步骤确保残留盐分与蛋白彻底去除；洗脱液温度与静置时间会影响最终浓度。建议同时记录 A260/A280 与 A260/A230 比值，发现异常时优先回查裂解与洗涤环节。'
  }
];

export const DOWNLOADS = [
  { name: '细胞培养基系列 · 产品说明书', code: 'DOC-CM-001', date: '2026.10.12', type: 'manual', cats: ['lab-reagent'] },
  { name: '动物血清系列 · 质检与规格说明', code: 'DOC-FBS-002', date: '2026.09.28', type: 'manual', cats: ['animal-serum'] },
  { name: '无菌缓冲液配制与储存技术手册', code: 'DOC-BF-003', date: '2026.08.20', type: 'guide', cats: ['lab-reagent', 'chem-reagent'] },
  { name: '生化试剂与标准品应用指引', code: 'DOC-CH-004', date: '2026.07.28', type: 'guide', cats: ['chem-reagent'] },
  { name: '科研耗材选型与灭菌指引', code: 'DOC-CS-005', date: '2026.07.15', type: 'guide', cats: ['consumable'] },
  { name: '质量管理体系与批次追溯说明', code: 'DOC-QC-006', date: '2026.06.30', type: 'compliance', cats: [] }
];

export const GALLERY = [
  { title: '细胞培养瓶', cat: 'culture', art: 'flask', ratio: '4/5', desc: '贴壁细胞培养专用，表面处理均匀，低吸附、无热原。' },
  { title: '胎牛血清分装', cat: 'serum', art: 'bottle', ratio: '1/1', desc: '全流程冷链处理，批次间一致性可控，多种分装规格。' },
  { title: '无菌离心管', cat: 'consumable', art: 'tube', ratio: '3/4', desc: '高透明聚丙烯材质，刻度清晰，耐离心与低温冻存。' },
  { title: '细胞培养皿', cat: 'culture', art: 'dish', ratio: '1/1', desc: '光学级聚苯乙烯，底面平整利于显微观察，独立灭菌。' },
  { title: '移液枪头', cat: 'consumable', art: 'tip', ratio: '4/5', desc: '低残留滤芯枪头，适配主流移液器，无酶无热原。' },
  { title: '透析血清', cat: 'serum', art: 'bag', ratio: '5/6', desc: '去除小分子成分，适用于对血清背景敏感的实验体系。' }
];

/** 分类 id → 名称，用于拼出产品三级路径 */
function flatten(nodes, level, path, out) {
  nodes.forEach(n => {
    const cur = { key: n.key, name: n.name, level, path: [...path, n.name] };
    out.push(cur);
    if (n.children) flatten(n.children, level + 1, cur.path, out);
  });
  return out;
}

export const CATEGORIES = flatten(CATEGORY_TREE, 1, [], []);
const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.key, c]));

/** 补齐 path 字段（原站产品卡片与面包屑都依赖它） */
export const PROTOTYPE_CATALOG = {
  categoryTree: CATEGORY_TREE,
  products: PRODUCTS.map(p => ({
    ...p,
    path: [p.l1, p.l2, p.l3].map(k => CAT_MAP[k]?.name).filter(Boolean)
  })),
  solutions: SOLUTIONS,
  downloads: DOWNLOADS,
  gallery: GALLERY
};
