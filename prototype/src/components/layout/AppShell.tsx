import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Network,
  Settings2,
  Trophy,
  Users,
} from "lucide-react";
import { competition } from "@/lib/data";
import { guideFor, prototypeNav } from "@/lib/guides";
import {
  WorkspaceShell,
  type NavGroupDef,
  type PageMetaItem,
} from "@/platform/components/WorkspaceShell";
import { WorkspaceFooter } from "@/platform/components/WorkspaceFooter";
import { PageQaTriggerBar } from "@/components/football/PageQaDrawer";

export type PageId =
  | "dashboard"
  | "competitions"
  | "discipline"
  | "entries"
  | "stages"
  | "bracket"
  | "resources"
  | "schedule"
  | "matches"
  | "registration"
  | "stats"
  | "awards"
  | "handbook";

export const pageMeta: Record<PageId, PageMetaItem> = {
  dashboard: { title: "赛事概览", subtitle: "赛事资料、核心指标、客观待办与各设项独立进度", path: "/football/dashboard" },
  competitions: { title: "比赛设项", subtitle: "赛事容器与设项列表", path: "/football/competitions" },
  discipline: { title: "设项配置", subtitle: "年级、性别、人制与竞赛规则", path: "/football/discipline" },
  entries: { title: "参赛球队", subtitle: "勾选班级生成参赛球队、指定领队与种子", path: "/football/entries" },
  stages: { title: "阶段与编排", subtitle: "建阶段生成比赛骨架，再抽签落位或确认对阵", path: "/football/stages" },
  bracket: { title: "对阵图", subtitle: "按轮次层级查看对阵、签位与赛程时间", path: "/football/bracket" },
  resources: { title: "场地与时段", subtitle: "统一设置可用场地、开放时段、常规比赛日与特殊禁赛日（赛季共享）", path: "/football/resources" },
  schedule: { title: "赛程排期", subtitle: "一键自动排期、单场调场与按日批量顺延（与赛果录入解耦）", path: "/football/schedule" },
  matches: { title: "赛果录入", subtitle: "按比赛日与状态查看全部场次，点击进入单场检录、录分与更正", path: "/football/matches" },
  registration: { title: "报名管理", subtitle: "Excel 导入、逐个添加、审核与设项报名截止", path: "/football/registration" },
  stats: { title: "数据统计", subtitle: "赛中实时查看分组积分榜、淘汰赛进程、射手榜、红黄牌停赛预警与 MVP 榜", path: "/football/stats" },
  awards: { title: "表彰发布", subtitle: "逐设项完赛校验、确认冠亚季军与个人奖项、发布表彰并导出奖状与总结报告", path: "/football/awards" },
  handbook: { title: "秩序册", subtitle: "设项 / 赛季两级导出 · 资料不全不阻断", path: "/football/handbook" },
};

const navGroups: NavGroupDef[] = [
  {
    label: "概览",
    items: [{ id: "dashboard", label: "赛事概览", path: pageMeta.dashboard.path, icon: LayoutDashboard }],
  },
  {
    label: "赛事建项",
    items: [
      { id: "competitions", label: "比赛设项", path: pageMeta.competitions.path, icon: Trophy },
      { id: "discipline", label: "设项配置", path: pageMeta.discipline.path, icon: Settings2 },
      { id: "entries", label: "参赛球队", path: pageMeta.entries.path, icon: Users },
    ],
  },
  {
    label: "编排赛程",
    items: [
      { id: "stages", label: "阶段与编排", path: pageMeta.stages.path, icon: ListChecks },
      { id: "bracket", label: "对阵图", path: pageMeta.bracket.path, icon: Network },
      { id: "resources", label: "场地与时段", path: pageMeta.resources.path, icon: MapPin },
      { id: "schedule", label: "赛程排期", path: pageMeta.schedule.path, icon: CalendarRange },
    ],
  },
  {
    label: "报名管理",
    items: [{ id: "registration", label: "报名管理", path: pageMeta.registration.path, icon: ClipboardList }],
  },
  {
    label: "比赛执行",
    items: [
      { id: "matches", label: "赛果录入", path: pageMeta.matches.path, icon: ClipboardCheck },
      { id: "stats", label: "数据统计", path: pageMeta.stats.path, icon: BarChart3 },
    ],
  },
  {
    label: "表彰与产物",
    items: [
      { id: "awards", label: "表彰发布", path: pageMeta.awards.path, icon: Award },
      { id: "handbook", label: "秩序册", path: pageMeta.handbook.path, icon: BookOpen },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceShell
      brandTitle="校园足球赛事平台"
      brandSubtitle="赛事管理后台"
      brandMark="足"
      navGroups={navGroups}
      pageMeta={pageMeta}
      defaultPageId="dashboard"
      headerCard={{
        badge: "2026 秋",
        gradientClass: "bg-gradient-to-br from-emerald-900 via-emerald-700 to-emerald-500",
        title: competition.name,
        subtitle: `2026 年秋季 · ${competition.scope} · ${competition.period}`,
      }}
      operator={{
        avatar: "王",
        name: "王老师",
        role: "赛事管理员",
      }}
      hideHeaderMatch={(p) => /^\/football\/matches\/[^/]+$/.test(p)}
    >
      {children}
    </WorkspaceShell>
  );
}

export function AppLayout() {
  const { pathname } = useLocation();
  const guide = guideFor(pathname);
  return (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      <WorkspaceFooter
        guide={guide}
        navItems={prototypeNav}
        dataHint="数据为汉峪小学第四届「校长杯」模拟数据，支持内存态交互演示，刷新后重置。"
        versionText="校园足球赛事平台 · 全周期原型 V1.0"
        extraSlot={<PageQaTriggerBar pathname={pathname} />}
      />
    </>
  );
}
