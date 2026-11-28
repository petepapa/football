import * as React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpen,
  CalendarRange,
  ClipboardList,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Network,
  Settings2,
  Trophy,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { competition } from "@/lib/data";

export type PageId =
  | "dashboard"
  | "season"
  | "competitions"
  | "discipline"
  | "entries"
  | "stages"
  | "bracket"
  | "resources"
  | "schedule"
  | "registration"
  | "handbook";

export const pageMeta: Record<PageId, { title: string; subtitle: string; path: string }> = {
  dashboard: { title: "工作台", subtitle: "赛前总览与待办", path: "/dashboard" },
  season: { title: "赛事资料", subtitle: "赛季基本信息与封面", path: "/season" },
  competitions: { title: "比赛设项", subtitle: "赛事容器与设项列表", path: "/competitions" },
  discipline: { title: "设项配置", subtitle: "年级、性别、人制与竞赛规则", path: "/discipline" },
  entries: { title: "参赛球队", subtitle: "勾选班级生成参赛球队、指定领队与种子", path: "/entries" },
  stages: { title: "阶段与编排", subtitle: "建阶段生成比赛骨架，再抽签落位或确认对阵", path: "/stages" },
  bracket: { title: "对阵图", subtitle: "按轮次层级查看对阵、签位与赛程时间", path: "/bracket" },
  resources: { title: "场地与时段", subtitle: "统一设置可用场地、开放时段、常规比赛日与特殊禁赛日（赛季共享）", path: "/resources" },
  schedule: { title: "赛程排期", subtitle: "一键自动排期、单场调场与按日批量顺延", path: "/schedule" },
  registration: { title: "报名管理", subtitle: "三种录入方式、领队分发催报与设项报名截止", path: "/registration" },
  handbook: { title: "秩序册", subtitle: "开赛前最终产物 · 设项 / 赛季两级导出", path: "/handbook" },
};

const navGroups: { label: string; items: { id: PageId; label: string; icon: React.ElementType }[] }[] = [
  {
    label: "概览",
    items: [{ id: "dashboard", label: "工作台", icon: LayoutDashboard }],
  },
  {
    label: "赛事建项",
    items: [
      { id: "season", label: "赛事资料", icon: CalendarRange },
      { id: "competitions", label: "比赛设项", icon: Trophy },
      { id: "discipline", label: "设项配置", icon: Settings2 },
      { id: "entries", label: "参赛球队", icon: Users },
    ],
  },
  {
    label: "编排赛程",
    items: [
      { id: "stages", label: "阶段与编排", icon: ListChecks },
      { id: "bracket", label: "对阵图", icon: Network },
      { id: "resources", label: "场地与时段", icon: MapPin },
      { id: "schedule", label: "赛程排期", icon: CalendarRange },
    ],
  },
  {
    label: "报名管理",
    items: [{ id: "registration", label: "报名管理", icon: ClipboardList }],
  },
  {
    label: "赛前产物",
    items: [{ id: "handbook", label: "秩序册", icon: BookOpen }],
  },
];

const allItems = navGroups.flatMap((g) => g.items);

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const active = allItems
    .filter((item) => {
      const path = pageMeta[item.id].path;
      return pathname === path || pathname.startsWith(`${path}/`);
    })
    .sort((a, b) => pageMeta[b.id].path.length - pageMeta[a.id].path.length)[0]?.id;

  const meta = pageMeta[(active ?? "dashboard") as PageId];

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed bottom-0 left-0 top-11 z-20 w-[228px] border-r bg-card">
        <div className="flex h-16 items-center border-b px-5">
          <div className="leading-tight">
            <div className="text-[13px] font-semibold">校园足球赛事平台</div>
            <div className="text-[10.5px] tracking-wide text-muted-foreground">赛事管理后台</div>
          </div>
        </div>

        <nav className="h-[calc(100vh-11rem)] min-w-0 overflow-y-auto px-3 pb-6 pt-3">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-5">
              <div className="px-2 pb-2 text-[10.5px] font-semibold tracking-wider text-muted-foreground/70">
                {group.label}
              </div>
              <div className="grid gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = active === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(pageMeta[item.id].path)}
                      className={cn(
                        "flex h-9 items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] transition-colors",
                        isActive
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-foreground/70 hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t bg-card px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[11px] font-medium">
              王
            </div>
            <div className="leading-tight">
              <div className="text-[11.5px] font-medium">王老师</div>
              <div className="text-[10px] text-muted-foreground">赛事管理员</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="ml-[228px] min-w-0 flex-1">
        <header className="sticky top-11 z-10 flex h-16 items-center justify-between gap-4 border-b bg-card/90 px-8 backdrop-blur">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="relative h-8 w-12 shrink-0 overflow-hidden rounded-md bg-gradient-to-br from-emerald-900 via-emerald-700 to-emerald-500 ring-1 ring-border">
                <span className="absolute bottom-0.5 left-1 text-[7.5px] font-medium leading-none text-white/85">
                  2026 秋
                </span>
              </div>
              <div className="leading-tight">
                <div className="whitespace-nowrap text-[13px] font-semibold">第四届「校长杯」班级足球联赛</div>
                <div className="text-[10.5px] text-muted-foreground">2026 年秋季 · 三至六年级</div>
              </div>
            </div>

            <div className="h-7 w-px bg-border" />

            <nav className="flex items-center gap-1">
              {[
                { label: "赛前", hint: "建项·编排·报名·出册", active: true },
                { label: "赛中", hint: "检录·记录·认证", active: false },
                { label: "赛事结束", hint: "表彰与总结", active: false },
              ].map((stage) => (
                <button
                  key={stage.label}
                  type="button"
                  disabled={!stage.active}
                  title={stage.active ? undefined : "下一批原型提供"}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-left transition-colors",
                    stage.active ? "bg-primary/10 text-primary" : "text-muted-foreground/50"
                  )}
                >
                  <span className="block text-[12px] font-medium leading-tight">{stage.label}</span>
                  <span className="block text-[9.5px] leading-tight opacity-75">{stage.hint}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="success" className="h-6 px-2 text-[10.5px]">
              {competition.status}
            </Badge>
            <Button size="sm" variant="ghost" aria-label="通知">
              <Bell className="h-4 w-4 text-muted-foreground" />
            </Button>
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
              王
            </div>
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1280px] overflow-x-hidden px-8 py-7">
          <div className="mb-5">
            <h1 className="text-[18px] font-semibold leading-tight tracking-tight">{meta.title}</h1>
            <p className="mt-1 text-[12px] text-muted-foreground">{meta.subtitle}</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
