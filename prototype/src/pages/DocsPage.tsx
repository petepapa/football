import { Link } from "react-router-dom";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import footballV1Md from "@/content/docs/football-v1.md?raw";
import { MarkdownDocViewer, type DocPageItem } from "@/platform/components/MarkdownDocViewer";

const pages: DocPageItem[] = [
  { path: "/football/dashboard", name: "赛事概览", desc: "赛事资料与封面、核心指标、客观待办与各设项独立进度" },
  { path: "/football/competitions", name: "比赛设项", desc: "赛事容器与设项列表" },
  { path: "/football/discipline/:id?", name: "设项配置", desc: "年级（可跨年级）、性别、人制、竞赛规则" },
  { path: "/football/entries/:id?", name: "参赛球队", desc: "勾选班级生成球队、领队（班主任）、教练（选填）与种子" },
  { path: "/football/stages/:id?", name: "阶段与编排", desc: "建阶段生成比赛骨架、抽签落位 / 确认对阵" },
  { path: "/football/bracket/:id?", name: "对阵图", desc: "淘汰赛轮次树、循环赛列表与首列冻结交锋矩阵" },
  { path: "/football/resources", name: "场地与时段", desc: "多选兼容人制场地、绑定场地与星期的开放时段、常规比赛日与特殊禁赛日" },
  { path: "/football/schedule", name: "赛程排期", desc: "一键自动排期、单场调场、按日批量顺延与冲突阻断" },
  { path: "/football/matches", name: "赛果录入", desc: "按比赛日与三态展示（未开始 / 录入中 / 已完赛，两态结算）查看全场次，点击进入单场《比赛记录单》" },
  { path: "/football/matches/:matchId", name: "比赛记录单", desc: "单场检录、事件时间线录分、更正留痕与打印" },
  { path: "/football/registration", name: "报名管理", desc: "Excel 导入 / 逐个添加、审核与设项一键截止" },
  { path: "/football/stats", name: "数据统计", desc: "赛中实时查看分组/循环积分榜、淘汰赛进程、射手榜、停赛预警与 MVP 榜" },
  { path: "/football/awards", name: "表彰发布", desc: "分设项完赛校验、确认团队与个人奖项、发布表彰并批量导出奖状与总结报告" },
  { path: "/football/handbook", name: "秩序册", desc: "设项 / 赛季两级导出、姓名脱敏（*）与最近导出记录" },
  { path: "/football/mobile", name: "移动端原型", desc: "APP 端稳态 4 Tab 基础框架与左机右文交互展示台" },
  { path: "/football/qa", name: "规则速查（Q&A）", desc: "可搜索的高频研发规则与群内已拍板定论速查中心，支持直达链接分享" },
];

const stack: [string, string][] = [
  ["框架", "Vite 5 + React 18 + TypeScript"],
  ["路由", "React Router（BrowserRouter）"],
  ["样式", "Tailwind CSS 3，主题色使用 CSS 变量"],
  ["组件", "shadcn/ui（Radix 原语），源码在 src/components/ui"],
  ["图标", "lucide-react"],
  ["数据", "本地模拟数据，集中在 src/lib/data.ts 与 src/lib/prototypeStore.ts"],
];

const directoryTree = `src/
├── platform/             公共展示壳层与多项目抽象（所有子项目共用）
│   ├── domain.ts         跨项目业务域抽象
│   ├── registry.ts       子项目注册表
│   └── components/       PrototypeBar · WorkspaceShell · MobileShowcaseShell · MarkdownDocViewer
├── components/layout/    AppShell（足球后台包装，复用 WorkspaceShell）
├── lib/                  data.ts · drawStore.ts · prototypeStore.ts · scheduleEngine.ts · guides.ts
├── pages/                足球 PC 页面（挂载于 /football/*）
├── mobile-showcase/      足球移动端展示台与屏幕实现
└── content/docs/         同步自仓库根目录的 V1.0 产品开发文档`;

const handoffNotes = [
  "文档正本为仓库根目录《校园足球赛事平台-V1短期开发版本.md》，本页默认展示完整 V1.0 产品与技术规范。",
  "日常写代码确认字段、口径与群内最新定论，建议优先使用顶部「规则速查（/football/qa）」按关键词直达检索，不必通篇翻阅长文档。",
  "足球子项目所有路由已收敛在 /football/*，原根路径（/dashboard、/mobile、/docs、/qa 等）自动重定向至 /football/*。",
  "全部业务数据来自 src/lib/data.ts 与 src/lib/prototypeStore.ts，PC 端与移动端实时联动。",
  "非业务逻辑的公共壳层与文档阅读器位于 src/platform/，调整展示层时全平台子项目同步生效。",
];

export function DocsPage() {
  return (
    <MarkdownDocViewer
      projectTitle="校园足球赛事平台 · 汉峪小学第四届「校长杯」"
      docBadge="V1.0 开发规范"
      summary="本页完整接入《校园足球赛事平台-V1短期开发版本.md》，涵盖 V1.0 定位、交付边界、数据责任链、功能规格、赛制与编排规则，并附原型路由清单与交接说明。"
      markdown={footballV1Md}
      pages={pages}
      pagesFootnote="设项 id：d1 三年级、d2 四年级、d3 五年级、d4 六年级。例如 /football/bracket/d3 直接打开五年级对阵图。"
      stack={stack}
      directoryTree={directoryTree}
      handoffNotes={handoffNotes}
      extraHeaderAction={
        <Button asChild size="sm" className="h-9 gap-1.5">
          <Link to="/football/qa">
            <CircleHelp className="h-3.5 w-3.5" />
            打开规则速查与 Q&amp;A
          </Link>
        </Button>
      }
    />
  );
}
