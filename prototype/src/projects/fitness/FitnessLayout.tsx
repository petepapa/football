import { Outlet, useLocation } from "react-router-dom";
import {
  Award,
  BarChart3,
  CalendarClock,
  ClipboardCheck,
  FileSpreadsheet,
  Flame,
  LayoutDashboard,
  ListChecks,
  Shuffle,
  Sliders,
  Users,
} from "lucide-react";
import {
  WorkspaceShell,
  type NavGroupDef,
  type PageMetaItem,
} from "@/platform/components/WorkspaceShell";
import { WorkspaceFooter } from "@/platform/components/WorkspaceFooter";
import { useFitnessState } from "./store";
import { fitnessGuideFor, fitnessNav } from "./guides";

export const fitnessPageMeta: Record<string, PageMetaItem> = {
  dashboard: {
    title: "体测联赛工作台",
    subtitle: "一次测试同时产出国家体测上报数据与班级联赛成绩 · 严守校际不排名红线",
    path: "/fitness/dashboard",
  },
  season: {
    title: "赛季与校情方案",
    subtitle: "9-12月主窗口 + 3-6月延展期 · 四级赛制开关 · 校运会合并模式与专员 27h 服务包",
    path: "/fitness/season",
  },
  events: {
    title: "体测与特色项目配置",
    subtitle: "双赛道并行：国标必做（健康指标不进榜）+ 特色个人项目（独立出榜，不进上报）",
    path: "/fitness/events",
  },
  roster: {
    title: "班级与学生名单",
    subtitle: "复用全校年级班级底座，确认引导教师、免测与缓测名单（兼容学体网导入）",
    path: "/fitness/roster",
  },
  schedule: {
    title: "轮次与排测秩序",
    subtitle: "随堂测 / 集中赛会式 / 校运会体测专区配置 · 中长跑错日冲突校验与秩序单打印",
    path: "/fitness/schedule",
  },
  scoring: {
    title: "成绩采集与异常核对",
    subtitle: "手工录入为一等公民 · 实时《国标》折算 · 多轮取最优溯源与数据源隔离",
    path: "/fitness/scoring",
  },
  challenge: {
    title: "班级挑战赛",
    subtitle: "基于预选赛诊断薄弱项 · 训练间隔期后班级对班级挑战刷新成绩",
    path: "/fitness/challenge",
  },
  knockout: {
    title: "分层抽样淘汰赛",
    subtitle: "高/中/低分层抽样（10主力+6替补）· 相近性校验 · 轮空优先 · 每轮换人与同层替补顶替",
    path: "/fitness/knockout",
  },
  rankings: {
    title: "榜单与宣传栏公示",
    subtitle: "年级内五大正式榜 + 特色独立榜 · 严禁身高/体重/BMI/肺活量与校际排名",
    path: "/fitness/rankings",
  },
  report: {
    title: "数据上报与学期报告",
    subtitle: "异常清零校验 · 正式数据源取最优隔离导出 · 学校签字确认与区域质量抽测比对",
    path: "/fitness/report",
  },
};

const navGroups: NavGroupDef[] = [
  {
    label: "概览",
    items: [
      { id: "dashboard", label: "工作台", path: fitnessPageMeta.dashboard.path, icon: LayoutDashboard },
    ],
  },
  {
    label: "建项与名单",
    items: [
      { id: "season", label: "赛季与方案", path: fitnessPageMeta.season.path, icon: Sliders },
      { id: "events", label: "体测与特色项目", path: fitnessPageMeta.events.path, icon: ListChecks },
      { id: "roster", label: "班级与名单", path: fitnessPageMeta.roster.path, icon: Users },
    ],
  },
  {
    label: "排测与采集",
    items: [
      { id: "schedule", label: "轮次与排测", path: fitnessPageMeta.schedule.path, icon: CalendarClock },
      { id: "scoring", label: "成绩采集与核对", path: fitnessPageMeta.scoring.path, icon: ClipboardCheck },
    ],
  },
  {
    label: "班级联赛机制",
    items: [
      { id: "challenge", label: "班级挑战赛", path: fitnessPageMeta.challenge.path, icon: Flame },
      { id: "knockout", label: "抽样淘汰赛", path: fitnessPageMeta.knockout.path, icon: Shuffle },
    ],
  },
  {
    label: "公示与上报",
    items: [
      { id: "rankings", label: "榜单与公示", path: fitnessPageMeta.rankings.path, icon: BarChart3 },
      { id: "report", label: "数据上报与报告", path: fitnessPageMeta.report.path, icon: FileSpreadsheet },
    ],
  },
];

export function FitnessLayout() {
  const { pathname } = useLocation();
  const { season } = useFitnessState();
  const guide = fitnessGuideFor(pathname);

  return (
    <>
      <WorkspaceShell
        brandTitle="体测联赛专项平台"
        brandSubtitle="健康活力大赛 · 班级体测"
        brandMark="体"
        navGroups={navGroups}
        pageMeta={fitnessPageMeta}
        defaultPageId="dashboard"
        headerCard={{
          badge: "2026 学年",
          gradientClass: "bg-gradient-to-br from-sky-900 via-sky-700 to-cyan-500",
          title: season.name,
          subtitle: `${season.schoolName} · 主窗口 ${season.mainWindowStart} ~ ${season.mainWindowEnd}`,
        }}
        operator={{
          avatar: "陈",
          name: "陈思远",
          role: "驻校赛事专员",
        }}
      >
        <Outlet />
      </WorkspaceShell>
      <WorkspaceFooter
        guide={guide}
        navItems={fitnessNav}
        dataHint="演示校为北京市第十五中学（高中部高一/高二/高三）模拟数据，支持实时录分与分层抽样演示，刷新后重置。"
        versionText="校园体测联赛平台 · V1.0 专项原型"
      />
    </>
  );
}
