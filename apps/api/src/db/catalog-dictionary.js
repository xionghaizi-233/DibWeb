/**
 * 产品目录标准字典（来源：用户提供的「一科生物科技有限公司-通用模板(1).xlsx」隐藏字典表 AF–AI 列 + 业务表统计）
 * 仅作后台初始化与导入校验依据；不直接替换官网当前启用的分类树。
 */

export const DICT_LEVEL1 = ['生物试剂', '仪器设备', '实验用动物'];

export const DICT_LEVEL2 = [
  '生物试剂__分子生物学', '生物试剂__免疫学', '生物试剂__蛋白组学', '生物试剂__细胞生物学',
  '生物试剂__微生物学', '生物试剂__其他生物制剂', '生物试剂__人间传染病原微生物_病毒_菌种',
  '仪器设备__实验室常规仪器', '仪器设备__生命科学仪器', '仪器设备__分析仪器', '仪器设备__光学仪器',
  '仪器设备__动物相关设备', '仪器设备__其他仪器设备', '仪器设备__仪器耐用配件',
  '实验用动物__啮齿类', '实验用动物__畜类', '实验用动物__犬类', '实验用动物__水生生物',
  '实验用动物__灵长类', '实验用动物__其他动物', '实验用动物__动物寄养_运输'
];

export const DICT_LEVEL3 = [
  '缓冲液/稀释液', 'DNA转染', 'DNA纯化', 'PCR相关试剂盒', '核酸染料', '酶类', '质粒', '文库',
  '二代测序', 'RNA纯化', '探针合成/标记', '原位杂交', 'ELISA试剂盒', '流式抗体', '免疫印迹',
  '单克隆抗体', '多克隆抗体', 'WB抗体组合', '抗体纯化', 'WB显色试剂盒', 'WB发光试剂盒',
  '免疫沉淀', '免疫组化', '蛋白表达', '蛋白质', '蛋白纯化', '蛋白质定量', '蛋白电泳',
  '蛋白标记', '多肽', '培养基', '免疫磁珠', '血清', '细胞因子', '抗生素', '细胞株',
  '细胞检测试剂', '原代细胞', '干细胞', '免疫细胞', '细胞染料/标记', '细胞裂解液',
  '平衡盐溶液', '感受态', '菌毒株', '检测试剂盒', '病毒', '其他生物制剂',
  '蒸发/蒸馏仪', '浓缩仪', '混合搅拌仪器', '手动移液器', '超纯水系统', '真空吸液系统',
  '生物安全柜', '制冰机', '低温设备', '电动移液器', '组织研磨仪', '干燥设备', '金属浴',
  '电热套', '水浴锅', '恒温器', '电泳设备', '高压灭菌器', '萃取仪', '离心机',
  '分子生物学仪器', '细胞生物学仪器', '生物工程设备', '微生物学仪器', '植物生理生态仪器',
  '成像系统', '芯片系统', '色谱仪', '质谱仪', '光谱仪', 'X射线衍射仪', '滴定仪', 'pH计',
  '凯氏定氮仪', '光学测量仪', '光学成像设备', '显微镜', '实验动物通气笼具', '动物监测系统',
  '动物实验仪器', '其他实验仪器', '减压阀', '防震台', '培养箱', '样品前处理器',
  '电极/电解池', '切割机', '切片机', '镶嵌机', '消解设备', '磨抛机', '除湿机',
  '手套箱', '清洗消毒类仪器', '分液器', '仪器专用电源', '萃取仪配件', '谱仪配件',
  '光学配件', '测试仪配件', '电镜配件', '核磁配件', '传感器', '阀门', '发生器配件',
  '天平配件', '电极类配件', '过滤器/滤芯', '气瓶固定架', '清洗消毒配件', '其他配件',
  '小鼠', '大鼠', '豚鼠', '猪', '狗', '鱼', '虾', '蟹', '贝', '猴子', '兔', '猫'
];

/** 当前启用品牌：仅 DIB 自有品牌（Excel 中的其他品牌仅作字典参考，不进入后台品牌列表） */
export const ACTIVE_BRANDS = ['DIB'];

/** Excel 模板隐藏表 AH 列品牌字典，仅用于导入参考与字段对照 */
export const DICT_BRANDS = [
  '爱必胜(ABCbio)', '博奥森(Bioss)', '源叶生物(YuanYe)', '广州洁特(jet)',
  'Affinity Biosciences', '东仁(DOJINDO)', '派普泰克(PeproTech)', 'InvivoGen', 'bioworld',
  '盒子生工(BOXBIO)', 'DIB', 'PPL', '赛戈巍(SAB)', '北纳生物(BNCC)', '贝博(BestBio)',
  '北京东方瑞利(DFRL)', '华美生物(cusabio)', '碧云天(Beyotime)', '康宁(corning)',
  '李记生物(LIFE-iLAB)', '西格玛(Sigma-Aldrich)', '雅酶(EpiZyme)', 'GIBCO',
  '索莱宝(Solarbio)', 'Falcon', '一科生物(YIKE)', 'Parafilm', '密理博(Merck millipore)',
  '科进(Kirgen)', 'MP Biomedicals', '赛恩斯瑟尔(ScienCell)', 'AAT Bioquest', '美仑(Meilunbio)',
  '阿拉丁(Aladdin)', 'Trinity Tek', '天正源生物(TZYBIO)', '碧迪(BD)', '赛默飞(ThermoFisher)',
  '赛信通(CST)', '苏州新赛美(NCM)', '劳斯(Roles-Bio)', '普诺赛', '利尔康(LIRCON)',
  '耐思(NEST)', 'Invitrogen', '艾比玛特(Abmart)', '甄选(LABSELECT)', '中杉金桥(ZS)',
  '艾博抗(Abcam)', '麦克林(Macklin)', '白鲨(Biosharp)', 'Thermo Scientific',
  '阿普斯黛尔(ABW)', 'ABW&mogengel', 'EFL', 'MCE', '爱博泰克(Abclonal)', 'Proteintech',
  '世泰(CITOTEST)', 'Biofroxx', '雷根(leagene)', 'EZBioscience', 'Jackson',
  '鸿泉生物(hqbio)', '天根生化(TIANGEN)', '励菲', 'TAKARA', '安迪(R&D)', '艾尔吉(eLGbio)',
  'Countstar', '伊莱瑞特(Elabscience)', '江莱生物(J&L Biological)', '近岸(NovoProtein)',
  'Cytoskeleton', '科百特(cobetter)', '艾本德(Eppendorf)', '上海生工', '蜀牛',
  '赛业生物(Cyagen)', '成都德思特生物', 'STEMCELL Technologies', '天能(Tanon)',
  '吉尔生化(GLS)', 'RARBIO', '艾科瑞生物(AG)', '赛文创新(SEVEN)', '翌圣(Yeasen)',
  '诺唯赞(Vazyme)', '康为世纪', 'BioXcell', '富衡生物(FuHeng BioLogy)', 'OriCell',
  'omimabs', 'BBI', '义翘神州(Sino Biological)', '纽英伦(NEB)', '安普未来',
  '亚科因(Abbkine)', '依科赛(ExCell Bio)', 'Atlas antibodies', 'Immunoway', '三鹰',
  '中乔新舟(zqxzbio)', '赛维尔生物(Servicebio)', '艾克伯朗(X-Blot)', 'GBCBIO',
  '奇松生物(gersion)', '默克密理博', '默克(MERCK)', '百达康(BAI-DAK)',
  '豫顺生物(yushun biotech)', '博士德(BOSTER)', 'Fermentas', 'SIGMA', '金诺',
  '飞捷生物(Fastagen)', '伯乐(BIO-RAD)', 'Zoonogen', '圣尔生物(share-bio)'
];

export const DICT_SHIPPING = ['全国包邮', '运费'];
export const DICT_UNITS = ['支', '盒', '套', '瓶', '台', '个', '根', '把'];
export const DICT_LEAD_TIMES = ['1周内', '一周内'];

/** 产品附件类型（截图约定：说明书 / 证书 / 质检报告 / MSDS，另补产品图片便于图库与详情页引用） */
export const ATTACHMENT_TYPES = [
  { id: 'ATT-MANUAL', name: '说明书', code: 'MANUAL', description: '产品说明书', sort_order: 0 },
  { id: 'ATT-CERT', name: '证书', code: 'CERT', description: '产品证书', sort_order: 1 },
  { id: 'ATT-QC', name: '质检报告', code: 'QC', description: '质检报告 / COA', sort_order: 2 },
  { id: 'ATT-MSDS', name: 'MSDS', code: 'MSDS', description: '化学品安全数据表', sort_order: 3 },
  { id: 'ATT-IMAGE', name: '产品图片', code: 'IMAGE', description: '产品主图与细节图', sort_order: 4 }
];

/** Excel 导入表头（A–O 列，与通用模板一致） */
export const IMPORT_HEADERS = [
  '规格编码', '货号/目录号', '商品名称', '二级分类', '三级分类', '品牌', '销售单位',
  '产品规格', '统一销售价(元)', 'CAS', '库存', '产品描述', '货期', '运费设置', '目录价(元)'
];

/** 生成标准分类字典树（一级 → 二级 → 三级），ID 为稳定 ASCII 编码 */
export function buildStandardCategoryTree() {
  const l1Map = new Map();
  DICT_LEVEL1.forEach((name, i) => {
    const id = `EX-L1-${String(i + 1).padStart(2, '0')}`;
    l1Map.set(name, { id, parent_id: null, name, level: 1, code: `L1-${i + 1}`, description: '', sort_order: i, children: [] });
  });
  DICT_LEVEL2.forEach((full, i) => {
    const [l1Name, l2Name] = full.split('__');
    const parent = l1Map.get(l1Name);
    if (!parent) return;
    const id = `EX-L2-${String(i + 1).padStart(2, '0')}`;
    parent.children.push({ id, parent_id: parent.id, name: l2Name, level: 2, code: `L2-${i + 1}`, description: full, sort_order: i, children: [] });
  });
  const l2List = [];
  l1Map.forEach(n => n.children.forEach(c => l2List.push(c)));
  DICT_LEVEL3.forEach((name, i) => {
    const id = `EX-L3-${String(i + 1).padStart(3, '0')}`;
    // 三级分类名在多个一级下可能复用；默认挂在仪器设备/对应类目下供参考，实际导入按业务表上下文匹配
    const parent = l2List.find(c => c.parent_id === 'EX-L1-02') || l2List[0];
    if (parent) parent.children.push({ id, parent_id: parent.id, name, level: 3, code: `L3-${i + 1}`, description: '', sort_order: i });
  });
  return Array.from(l1Map.values());
}

/** 将 Excel「一级__二级」拆为 [一级名, 二级名] */
export function splitLevel2(value) {
  const v = String(value || '').trim();
  if (!v) return ['', ''];
  const idx = v.indexOf('__');
  return idx > 0 ? [v.slice(0, idx), v.slice(idx + 2)] : ['', v];
}
