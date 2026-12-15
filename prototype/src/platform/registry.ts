export type ProjectId =
  | "football"
  | "fitness"
  | "basketball"
  | "volleyball"
  | "sports-meet";

export type ProjectStatus = "active" | "planned";

export interface ProjectDefinition {
  id: ProjectId;
  name: string;
  shortName: string;
  tagline: string;
  status: ProjectStatus;
  hiddenOnHome?: boolean;
  basePath: string;
  pcEntry: string;
  mobileEntry: string;
  portalEntry?: string;
  docsEntry: string;
  qaEntry?: string;
  pcLabel?: string;
  mobileLabel?: string;
  docsLabel?: string;
  qaLabel?: string;
  schoolDemo: string;
  version: string;
  accentColor: string;
  badgeClass: string;
  highlights: string[];
  sharedModules: string[];
  uniqueModules: string[];
}

export const PROJECTS: ProjectDefinition[] = [
  {
    id: "football",
    name: "足球班级联赛",
    shortName: "足球班级联赛",
    tagline: "校园班级足球联赛全周期闭环（建项 → 编排 → 排期 → 录分 → 榜单 → 表彰与秩序册）",
    status: "active",
    basePath: "/football",
    pcEntry: "/football/dashboard",
    mobileEntry: "/football/mobile",
    portalEntry: "/football/portal",
    docsEntry: "/football/docs",
    qaEntry: "/football/qa",
    schoolDemo: "汉峪小学 · 2026 秋季第四届「校长杯」",
    version: "V1.0",
    accentColor: "emerald",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    highlights: [
      "14 个 PC 管理页面 + 移动端交互展示台",
      "支持分组循环/单败淘汰/混合赛制串联与自动排期冲突检测",
      "内置《校园足球赛事平台-V1短期开发版本.md》完整规范",
    ],
    sharedModules: ["赛季与班级底座", "资源池冲突思想", "榜单与产物导出", "统一原型壳层"],
    uniqueModules: ["阶段抽签落位与对阵树", "单场时间线事件与红黄牌停赛", "点球决胜与射手/MVP榜"],
  },
  {
    id: "fitness",
    name: "体测联赛专项平台",
    shortName: "体测联赛",
    tagline: "把国家体质健康标准测试用「班级赛」组织完成：一次测试，同时产出上报数据与联赛成绩",
    status: "active",
    hiddenOnHome: true,
    basePath: "/fitness",
    pcEntry: "/fitness/page/tournament",
    mobileEntry: "/fitness/mobile",
    docsEntry: "/fitness/docs",
    qaEntry: "/fitness/qa",
    pcLabel: "PC端",
    mobileLabel: "移动端",
    docsLabel: "PRD文档",
    qaLabel: "问题速查",
    schoolDemo: "北京市第十五中学（高中部）· 2026-2027 学年",
    version: "V1.0",
    accentColor: "blue",
    badgeClass:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    highlights: [
      "严格落实两条铁律与八条红线（健康指标不进榜 · 校际不排名）",
      "可复现分层随机抽样淘汰赛（10主力+6替补 · 相近性校验 · 轮空优先）",
      "双赛道隔离（国标项目 + 特色个人项目）与学体网兼容上报闭环",
    ],
    sharedModules: ["赛季与班级底座", "排测资源与秩序单", "五榜公示与产物导出", "统一原型壳层"],
    uniqueModules: ["高中《国标》查表折算引擎", "分层抽样淘汰赛与替补顶替", "多轮取最优与学体网上报"],
  },
  {
    id: "basketball",
    name: "校园篮球联赛",
    shortName: "篮球联赛",
    tagline: "班级 5v5 / 三人制 3v3 校园篮球联赛，支持节次犯规、24 秒与技术统计台",
    status: "planned",
    basePath: "/basketball",
    pcEntry: "/basketball/dashboard",
    mobileEntry: "/basketball/mobile",
    docsEntry: "/basketball/docs",
    schoolDemo: "规划接入中",
    version: "规划中",
    accentColor: "amber",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    highlights: [
      "直接复用平台赛季、班级 Entry、场地时段排程与产物体系",
      "扩展篮球独有：3v3/5v5 切换、个人 5 犯离场与单节团队犯规",
    ],
    sharedModules: ["赛季/设项/班级派生", "场地排期引擎", "秩序册与奖状"],
    uniqueModules: ["得分/篮板/助攻/抢断统计", "节次犯规与暂停管理"],
  },
  {
    id: "volleyball",
    name: "校园排球联赛",
    shortName: "排球联赛",
    tagline: "支持三局两胜 / 五局三胜局分制、发球轮次与自由人替补记录",
    status: "planned",
    basePath: "/volleyball",
    pcEntry: "/volleyball/dashboard",
    mobileEntry: "/volleyball/mobile",
    docsEntry: "/volleyball/docs",
    schoolDemo: "规划接入中",
    version: "规划中",
    accentColor: "violet",
    badgeClass:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
    highlights: [
      "复用平台编排与排期能力，补充局分胜负比（C值/Z值）同分规则",
      "支持男女混合与气排球趣味组别",
    ],
    sharedModules: ["多阶段循环/淘汰编排", "报名与保险核验", "展示与表彰"],
    uniqueModules: ["逐局比分记录单", "局分比 C 值 / 得失分比 Z 值排序"],
  },
  {
    id: "sports-meet",
    name: "校园田径运动会",
    shortName: "校园运动会",
    tagline: "径赛分组道次、田赛及格/决赛、接力项目兼项冲突校验，支持内嵌「体测专区」",
    status: "planned",
    basePath: "/sports-meet",
    pcEntry: "/sports-meet/dashboard",
    mobileEntry: "/sports-meet/mobile",
    docsEntry: "/sports-meet/docs",
    schoolDemo: "规划接入中（可与体测联赛合并举办）",
    version: "规划中",
    accentColor: "rose",
    badgeClass:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    highlights: [
      "与体测联赛天然联动：支持校运会期间开设体测专区降本 30%+",
      "支持跨项兼报限制、预决赛晋级与班级团体总分榜",
    ],
    sharedModules: ["全校班级与学生底座", "场地时段调度", "秩序册与奖状"],
    uniqueModules: ["径赛分道次编排", "田赛远度/高度轮次记录", "破校纪录标识"],
  },
];

export const ACTIVE_PROJECTS = PROJECTS.filter((p) => p.status === "active");
export const HOME_PROJECTS = ACTIVE_PROJECTS.filter((p) => !p.hiddenOnHome);

export function getProjectByPathname(pathname: string): ProjectDefinition | undefined {
  return PROJECTS.find(
    (p) => pathname === p.basePath || pathname.startsWith(`${p.basePath}/`)
  );
}
