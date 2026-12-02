import type { FooterGuideInfo, FooterNavItem } from "@/platform/components/WorkspaceFooter";

export const fitnessGuides: Record<string, FooterGuideInfo> = {
  "/fitness/dashboard": {
    title: "体测工作台",
    steps: [
      "顶部实时统计全校正式测试覆盖率、异常待核对数、多轮取最优人数及分层抽样淘汰赛进程。",
      "显性展示两条铁律（一次测试两用途、测法口径不变）与红线（校际不排名、健康指标不进榜）。",
      "下方分高一/高二/高三展示独立进度，点击快捷按钮直达对应业务页。",
    ],
    notes: ["演示学校：北京市第十五中学（高中部）。"],
  },
  "/fitness/season": {
    title: "赛季与方案",
    steps: [
      "配置学年主窗口（9-12月）与延展期（3-6月），以及四级赛制开关（预选赛必做不可关）。",
      "支持一键切换「与校运会合并举办（体测专区）」模式，降低 30%+ 专员与教师工时。",
      "右侧跟踪驻校专员 27h 学期服务包交付清单，勾选完成状态实时联动。",
    ],
  },
  "/fitness/events": {
    title: "体测与特色项目",
    steps: [
      "赛道一严格按《国标》高中项目与权重配置：运动表现类可进联赛榜，BMI 与肺活量标注禁止排名。",
      "赛道二（特色项目）仅收个人独立完成项目（每校 1-3 个），来源按大赛推荐 > 项目库 > 自建报备。",
      "自建项目若命中「攀岩/极限/格斗」等高风险词会自动拦截，且所有特色项目不进入国标上报。",
    ],
  },
  "/fitness/roster": {
    title: "班级与名单",
    steps: [
      "按年级查看各班应测人数、班主任及体育引导教师配置，兼容学体网 Excel 模板导入。",
      "支持为因伤病/特殊情况学生标记「免测」或「缓测」，自动扣减对应班级应测基数。",
    ],
  },
  "/fitness/schedule": {
    title: "轮次与排测",
    steps: [
      "支持随堂测、集中赛会式与校运会体测专区三种组织形式，明确准备区/测试区/通道编号。",
      "新增日程时自动校验「中长跑（1000/800米）不得与高强度项目同日举行」规则。",
      "支持一键预览可打印秩序单（用于赛前张贴与引导教师带队）。",
    ],
  },
  "/fitness/scoring": {
    title: "成绩采集与核对",
    steps: [
      "以手工录入为一等公民，支持按年级/班级/轮次直接修改测试成绩，系统按高中《国标》实时重算得分与等级。",
      "支持切换查看正式测试（预选/挑战）与课外自测打卡（仅激励），严守数据源隔离。",
      "支持筛查缺测与超范围异常值、一键同步操场离线暂存记录、点开任意学生查看多轮次取最优溯源。",
    ],
  },
  "/fitness/challenge": {
    title: "班级挑战赛",
    steps: [
      "基于预选赛成绩自动诊断各班薄弱项目（如 50 米、坐位体前屈、引体向上）。",
      "可向排名靠前班级或本班历史最好成绩发起挑战，并设置体育课/大课间训练间隔期。",
      "挑战赛刷新成绩后自动取最优同步至个人与班级进步榜。",
    ],
  },
  "/fitness/knockout": {
    title: "抽样淘汰赛",
    steps: [
      "按高/中/低 3 层 + 男女分性别抽取每班 10 主力 + 6 替补，记录随机种子并自动做代表性(≤3分)与极差(≤6分)校验。",
      "高一 6 班晋级第 2 轮呈 3 队奇数，系统自动把轮空优先权授予预选赛第 1 且未轮空过的班级。",
      "支持赛前同层替补顶替申报（开赛锁定后不可改）、每轮优先抽未参赛学生及不让分比分录入。",
    ],
  },
  "/fitness/rankings": {
    title: "榜单与公示",
    steps: [
      "严格限制在年级内展示五大正式榜：班级全能、班级单项、个人荣誉、班级进步榜、参与率榜，另设特色项目独立榜。",
      "严禁出现身高/体重/BMI/肺活量排名与校际排名。",
      "点击「宣传栏打印版」可预览适合张贴于学校宣传栏的排版视图。",
    ],
  },
  "/fitness/report": {
    title: "数据上报与报告",
    steps: [
      "上报前自动核对异常清零状态，并显性列明已剔除的抽样淘汰赛、课外打卡与特色项目数据。",
      "学校负责人签字确认后，可一键导出兼容学体网字段的上报数据表、学期分析报告与电子奖状。",
      "下方附教育局区域质量抽测比对视图（只校验偏差率与真实性，不做校际排名）。",
    ],
  },
};

export const fitnessNav: FooterNavItem[] = [
  { group: "概览", path: "/fitness/dashboard", label: "工作台" },
  { group: "规划配置", path: "/fitness/season", label: "赛季与方案" },
  { group: "规划配置", path: "/fitness/events", label: "体测与特色项目" },
  { group: "规划配置", path: "/fitness/roster", label: "班级与名单" },
  { group: "组织排测", path: "/fitness/schedule", label: "轮次与排测" },
  { group: "数据采集", path: "/fitness/scoring", label: "成绩采集与核对" },
  { group: "联赛激励", path: "/fitness/challenge", label: "班级挑战赛" },
  { group: "联赛激励", path: "/fitness/knockout", label: "抽样淘汰赛" },
  { group: "公示上报", path: "/fitness/rankings", label: "榜单与公示" },
  { group: "公示上报", path: "/fitness/report", label: "数据上报与报告" },
];

export function fitnessGuideFor(pathname: string): FooterGuideInfo {
  const key = Object.keys(fitnessGuides).find(
    (k) => pathname === k || pathname.startsWith(`${k}/`)
  );
  return key ? fitnessGuides[key] : fitnessGuides["/fitness/dashboard"];
}
