export interface SharedSeasonBase {
  id: string;
  name: string;
  academicYear: string;
  term: string;
  schoolName: string;
  schoolStage: "小学" | "初中" | "高中" | "中职" | "K12";
  mainWindowStart: string;
  mainWindowEnd: string;
  extendWindowStart?: string;
  extendWindowEnd?: string;
}

export interface SharedClassUnit {
  id: string;
  gradeName: string;
  className: string;
  studentCount: number;
  leadTeacher: string;
}

export interface SharedStudentBase {
  id: string;
  studentNo: string;
  name: string;
  gender: "男" | "女";
  gradeName: string;
  className: string;
}

export interface SharedAuditEntry {
  id: string;
  time: string;
  operator: string;
  role: string;
  action: string;
  reason?: string;
  detail?: string;
}

export interface SharedArtifactMeta {
  id: string;
  title: string;
  format: "PDF" | "Word" | "Excel" | "打印张贴版";
  scope: string;
  generatedAt: string;
}

export interface PlatformCapabilityItem {
  domain: string;
  sharedAbstraction: string;
  footballImpl: string;
  fitnessImpl: string;
  futureExtension: string;
}

export const PLATFORM_CAPABILITY_MATRIX: PlatformCapabilityItem[] = [
  {
    domain: "学期与赛季容器",
    sharedAbstraction: "SharedSeasonBase（学年、主窗口/延展期、主办校、落款）",
    footballImpl: "单一秋/春校园足球赛季，支持多设项并行",
    fitnessImpl: "一学年一赛季（9-12月主窗口 + 3-6月延展期）+ 四级赛制开关",
    futureExtension: "篮球/排球常规赛季或校运会单次赛会容器",
  },
  {
    domain: "学校班级与学生底座",
    sharedAbstraction: "SharedClassUnit + SharedStudentBase（年级/班级/学籍号/性别）",
    footballImpl: "勾选班级生成 Entry 参赛球队，班主任默认领队",
    fitnessImpl: "复用全校班级花名册，附加引导教师、免测/缓测标记",
    futureExtension: "跨项目运动员基础档案与班级荣誉累计",
  },
  {
    domain: "设项与赛道范式",
    sharedAbstraction: "竞赛单元划分 + 参数化规则表 + 独立进度卡片",
    footballImpl: "年级+性别+人制设项，配置积分/同分/点球规则",
    fitnessImpl: "双赛道隔离：国标必做（运动表现可排/形态不进榜）+ 自选特色个人项目",
    futureExtension: "3v3/5v5 组别、排球局分制、田径径赛/田赛项目库",
  },
  {
    domain: "报名与资格审核",
    sharedAbstraction: "Excel 模板导入、逐个增改、审核状态与锁班机制",
    footballImpl: "家长 H5 收集、保险有效期校验、领队锁班",
    fitnessImpl: "学体网模板兼容导入、免测/缓测申请核准、班级应测人数核定",
    futureExtension: "田径兼项数上限校验与赛前检录资格核验",
  },
  {
    domain: "资源池与排程校验",
    sharedAbstraction: "场地/开放时段/禁赛日与互斥冲突检测引擎",
    footballImpl: "人制场地兼容、同场地/同队互斥、一键自动排期与顺延",
    fitnessImpl: "随堂测/集中赛会/校运会专区配置、场地分区、中长跑错日冲突校验",
    futureExtension: "球馆半场/全场复用、田径跑道与田赛场地并行排程",
  },
  {
    domain: "成绩采集与全过程留痕",
    sharedAbstraction: "SharedAuditEntry（操作人、角色、原值、原因与附件）",
    footballImpl: "单场《比赛记录单》录入比分/红黄牌/MVP 与事后更正留痕",
    fitnessImpl: "多轮次独立录分不覆盖、国标查表折算、抽样/重抽/顶替全留痕",
    futureExtension: "篮球技术统计、排球局分表、田径电计时/手工计时回传",
  },
  {
    domain: "榜单公示与产物导出",
    sharedAbstraction: "SharedArtifactMeta（秩序册/成绩册/奖状/分析报告）",
    footballImpl: "积分榜/射手榜/MVP、秩序册、奖状批量导出与展示站",
    fitnessImpl: "年级内5大榜+特色独立榜、宣传栏打印张贴版、学体网上报导出",
    futureExtension: "单项前八名成绩公告、运动会团体总分榜与破纪录榜",
  },
];
