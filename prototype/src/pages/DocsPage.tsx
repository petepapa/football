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
  { path: "/football/matches/:matchId", name: "比赛记录单", desc: "单场检录、本节时间事件时间线录分、红牌已罚下、弃权兜底、更正留痕与 A4 双页打印" },
  { path: "/football/registration", name: "报名管理", desc: "Excel 导入 / 逐个添加（足球 3 必填字段）、默认展示全部含空队、审核与设项一键截止" },
  { path: "/football/stats", name: "数据统计", desc: "固定三栏「赛况 / 球员榜 / 统计」、红黄牌历史榜与停赛资格双路线、MVP 榜与球队攻防纪律" },
  { path: "/football/awards", name: "表彰发布", desc: "三分区工作台：完赛校验、确认团队与个人奖项、自定义表彰、发布并导出奖状与总结报告" },
  { path: "/football/handbook", name: "秩序册", desc: "设项 / 赛季两级导出、缺失提示不阻断、姓名脱敏（*）与最近导出记录" },
  { path: "/football/mobile", name: "移动端原型", desc: "APP 端稳态 4 Tab 基础框架与双泳道左机右文交互展示台（F-01~F-05 / F-05A）" },
  { path: "/football/portal", name: "专题门户 · 赛程赛果", desc: "对外轻量赛事专题站首页：官方 VI 抬头、白昼封面、按日赛程赛果与关注班级快筛" },
  { path: "/football/portal/matches/:matchId", name: "专题门户 · 单场战报", desc: "对外单场比分（含点球）、双向时间线、阵型阵容（姓名脱敏）与双方数据对比" },
  { path: "/football/portal/bracket", name: "专题门户 · 积分对阵", desc: "分阶段展示循环赛积分榜与淘汰赛晋级树" },
  { path: "/football/portal/stats", name: "专题门户 · 数据榜单", desc: "对外射手榜、MVP 榜与球队攻防纪律榜单（零值自动隐藏）" },
  { path: "/football/portal/teams", name: "专题门户 · 参赛球队", desc: "按设项展示参赛班级队卡片与徽标" },
  { path: "/football/portal/teams/:entryId", name: "专题门户 · 球队详情", desc: "队内赛程战绩、脱敏参赛大名单与「关注此班级」置顶" },
  { path: "/football/portal/rules", name: "专题门户 · 赛事规程", desc: "赛事制度、竞赛规则、积分与停赛规程公开说明" },
  { path: "/football/qa", name: "规则速查（Q&A）", desc: "可搜索的高频研发规则与群内已拍板定论速查中心（29 条），支持直达链接分享" },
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
├── lib/                  data.ts · drawStore.ts · prototypeStore.ts · scheduleEngine.ts · guides.ts · footballQaData.ts
├── pages/                足球 PC 页面与速查/文档页（挂载于 /football/*）
├── mobile-showcase/      足球移动端展示台与屏幕实现（F-01~F-05 / F-05A）
├── portal/               对外赛事专题门户（7 个页面，挂载于 /football/portal/*）
└── content/docs/         同步自仓库根目录的标准 PRD 文档`;

const handoffNotes = [
  "文档正本为仓库根目录《校园足球赛事平台-V1短期开发版本.md》（标准 PRD V1.2），已完整对齐当前原型功能、飞书《赛事沟通群》29 条定论与 12.11 上线门禁（FIX-01~09）。",
  "日常写代码确认字段、口径与群内最新定论，建议优先使用顶部「规则速查（/football/qa）」按关键词直达检索，不必通篇翻阅长文档。",
  "足球子项目所有路由已收敛在 /football/*，原根路径（/dashboard、/mobile、/docs、/qa 等）自动重定向至 /football/*。",
  "全部业务数据来自 src/lib/data.ts 与 src/lib/prototypeStore.ts，PC 端、移动端展示台与专题门户实时联动。",
  "非业务逻辑的公共壳层与文档阅读器位于 src/platform/，调整展示层时全平台子项目同步生效。",
];

export function DocsPage() {
  return (
    <MarkdownDocViewer
      projectTitle="校园足球赛事平台 · 汉峪小学第四届「校长杯」"
      docBadge="标准 PRD · V1.2"
      summary="标准产品需求文档（V1.2）：全面对齐当前 PC 后台、移动端 APP、对外专题门户与纸质记录单 OCR 原型，整合飞书群拍板定论与 12.11 上线边界及 FIX-01~09 验收门禁。"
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
