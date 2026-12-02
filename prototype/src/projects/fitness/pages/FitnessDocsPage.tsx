import fitnessV1Md from "@/content/docs/fitness-v1.md?raw";
import { MarkdownDocViewer, type DocPageItem } from "@/platform/components/MarkdownDocViewer";

const pages: DocPageItem[] = [
  { path: "/fitness/dashboard", name: "工作台", desc: "正式测试覆盖率、异常待核、挑战刷新与两条铁律提示" },
  { path: "/fitness/season", name: "赛季与方案", desc: "主/延展窗口、四级赛制开关、校运会合并模式与专员 27h 服务包" },
  { path: "/fitness/events", name: "体测与特色项目", desc: "国标必做（健康指标不进榜）+ 特色个人项目库与安全报备" },
  { path: "/fitness/roster", name: "班级与名单", desc: "分年级班级花名册、引导教师与免测/缓测核准" },
  { path: "/fitness/schedule", name: "轮次与排测", desc: "随堂/集中/校运会专区配置、中长跑错日冲突校验与秩序单" },
  { path: "/fitness/scoring", name: "成绩采集与核对", desc: "手工录分实时折算、离线补传、异常核对与多轮取最优溯源" },
  { path: "/fitness/challenge", name: "班级挑战赛", desc: "预选赛薄弱项诊断、训练间隔期设置与班级挑战刷新" },
  { path: "/fitness/knockout", name: "抽样淘汰赛", desc: "分层抽样 10+6、随机种子复现、轮空优先、同层替补顶替" },
  { path: "/fitness/rankings", name: "榜单与公示", desc: "年级内五大榜 + 特色独立榜 + 宣传栏 A3/A4 打印张贴版" },
  { path: "/fitness/report", name: "数据上报与报告", desc: "正式数据源隔离导出、学校签字确认与区域质量抽测比对" },
  { path: "/fitness/mobile", name: "移动端一级框架", desc: "APP 端 4 Tab 一级页面框架与左机右文展示" },
];

const stack: [string, string][] = [
  ["框架", "Vite 5 + React 18 + TypeScript"],
  ["公共壳层", "src/platform/（与足球赛事及其他后续子项目统一维护）"],
  ["独立领域", "src/projects/fitness/（国标查表、分层抽样引擎、Store、页面完全独立）"],
  ["样式组件", "Tailwind CSS 3 + shadcn/ui + lucide-react"],
];

const directoryTree = `src/projects/fitness/
├── types.ts                领域实体与数据源隔离类型
├── scoring.ts              高中《国标（2014修订）》实时评分表与异常范围校验
├── stratifiedSampling.ts   可复现分层随机抽样算法（含代表性≤3分/极差≤6分校验）
├── data.ts                 北京市第十五中学（高中部）模拟数据（含高一24人/班样本）
├── store.ts                useFitnessState() 内存态 Store（PC/移动端实时联动）
├── guides.ts               PC 各页面底部操作指南
├── FitnessLayout.tsx       复用 platform/WorkspaceShell 与 WorkspaceFooter
├── pages/                  10 个 PC 全流程页 + Mobile + Docs
└── mobile/                 APP 端 4 Tab 一级页面框架`;

const handoffNotes = [
  "文档正本为仓库根目录《校园体测联赛平台-V1短期开发版本.md》，源自《体测联赛专项方案_20261201.docx》。",
  "严守两条铁律（一次测试两用途；测法口径不变）与八条合规红线（校际不排名、BMI/肺活量不进榜、特色与打卡不进上报）。",
  "高一年级 6 个班预置每班 24 名学生（12男12女），可在「抽样淘汰赛」页真实运行分层抽样、同层替补顶替与第 2 轮 3 队轮空演示。",
  "非业务逻辑的公共壳层调整请在 src/platform/ 中修改，足球与体测子项目会同步生效。",
];

export function FitnessDocsPage() {
  return (
    <MarkdownDocViewer
      projectTitle="体测联赛专项平台 · 北京市第十五中学（高中部）"
      docBadge="V1.0 开发规范"
      summary="本页完整接入《校园体测联赛平台-V1短期开发版本.md》，详细定义两赛道隔离、国标高中评分口径、分层抽样淘汰赛算法规格、五大榜单与学体网上报闭环。"
      markdown={fitnessV1Md}
      pages={pages}
      pagesFootnote="演示学校：北京市第十五中学高中部（高一 6 班 / 高二 6 班 / 高三 4 班）。"
      stack={stack}
      directoryTree={directoryTree}
      handoffNotes={handoffNotes}
    />
  );
}
