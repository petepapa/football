import * as React from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CalendarRange,
  GitBranch,
  Shield,
  Users,
} from "lucide-react";
import huoliLogo from "@/assets/huoli-logo.svg";
import { competition, season } from "@/lib/data";
import { usePrototypeState } from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { BroadcastHero } from "./components/BroadcastHero";
import { OfficialViHeader } from "./components/OfficialViHeader";
import { SharePosterDialog } from "./components/SharePosterDialog";
import { FOOTBALL_PORTAL_CONFIG, type SportPortalConfig } from "./sportConfig";
import { PortalContext, usePortalMatches } from "./portalUtils";
import "./portal.css";

const PINNED_TEAM_KEY = "campus-football.portal.pinned-team";

const NAV_ITEMS = [
  { to: "/football/portal", label: "赛程赛果", shortLabel: "赛程", icon: CalendarRange, end: true },
  { to: "/football/portal/bracket", label: "积分对阵", shortLabel: "对阵", icon: GitBranch },
  { to: "/football/portal/stats", label: "数据榜单", shortLabel: "榜单", icon: BarChart3 },
  { to: "/football/portal/teams", label: "参赛球队", shortLabel: "球队", icon: Users },
  { to: "/football/portal/rules", label: "赛事规程", shortLabel: "规程", icon: BookOpen },
];

export function FootballPortalLayout({
  sportConfig = FOOTBALL_PORTAL_CONFIG,
}: {
  sportConfig?: SportPortalConfig;
}) {
  const { pathname } = useLocation();
  const { disciplines, entries, venues, timeSlots } = usePrototypeState();
  const matches = usePortalMatches();

  const [selectedDisciplineId, setSelectedDisciplineId] = React.useState<string>("all");
  const [pinnedEntryId, setPinnedEntryIdState] = React.useState<string | null>(() => {
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(PINNED_TEAM_KEY) : null;
    } catch {
      return null;
    }
  });
  const [shareOpen, setShareOpen] = React.useState(false);

  const setPinnedEntryId = React.useCallback((id: string | null) => {
    setPinnedEntryIdState(id);
    try {
      if (id) window.localStorage.setItem(PINNED_TEAM_KEY, id);
      else window.localStorage.removeItem(PINNED_TEAM_KEY);
    } catch {
      // ignore storage failure
    }
  }, []);

  const isSubDetailPage =
    /^\/football\/portal\/matches\/[^/]+$/.test(pathname) ||
    /^\/football\/portal\/teams\/[^/]+$/.test(pathname);

  const isDisciplineFilterVisible =
    pathname === "/football/portal" ||
    pathname === "/football/portal/bracket" ||
    pathname === "/football/portal/stats" ||
    pathname === "/football/portal/teams";

  const portalStyle = {
    "--bp-primary": sportConfig.theme.primary,
    "--bp-primary-deep": sportConfig.theme.primaryDeep,
    "--bp-primary-soft": sportConfig.theme.primarySoft,
    "--bp-primary-border": sportConfig.theme.primaryBorder,
    "--bp-accent": sportConfig.theme.accent,
    "--bp-canvas": sportConfig.theme.canvas,
    "--bp-surface": sportConfig.theme.surface,
  } as React.CSSProperties;

  return (
    <PortalContext.Provider
      value={{
        sportConfig,
        selectedDisciplineId,
        setSelectedDisciplineId,
        pinnedEntryId,
        setPinnedEntryId,
        openShareModal: () => setShareOpen(true),
      }}
    >
      <div className="bp-portal pb-20 md:pb-0" style={portalStyle}>
        {/* 1. 最顶部：纯白底 VI 抬头（无描边活力赛 Logo） */}
        <OfficialViHeader />

        {/* 2. 轻量化白昼封面横幅（详情页自动隐藏以直达内容） */}
        {!isSubDetailPage && (
          <BroadcastHero
            matches={matches}
            entries={entries}
            selectedDisciplineId={selectedDisciplineId}
          />
        )}

        {/* 3. 极简 5 栏吸顶导航 + 组别快筛 */}
        <div className="bp-surface sticky top-0 z-20 border-b border-[var(--bp-line)] shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-1 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <nav className="hidden items-center gap-1 md:flex" aria-label="赛事专题导航">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn("bp-tab-btn", isActive && "text-[#047857]")
                    }
                    style={({ isActive }) =>
                      isActive
                        ? {
                            borderBottom: `2.5px solid ${sportConfig.theme.primary}`,
                            paddingBottom: "8.5px",
                          }
                        : undefined
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            {isDisciplineFilterVisible && (
              <div className="bp-no-scrollbar flex items-center gap-1.5 overflow-x-auto py-2 lg:py-0">
                <button
                  type="button"
                  data-active={selectedDisciplineId === "all"}
                  onClick={() => setSelectedDisciplineId("all")}
                  className="bp-pill"
                >
                  全部
                </button>
                {disciplines.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-active={selectedDisciplineId === d.id}
                    onClick={() => setSelectedDisciplineId(d.id)}
                    className="bp-pill"
                  >
                    {d.name.replace("混合五人制", "")}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 4. 页面主体 */}
        <main className="mx-auto w-full max-w-[1240px] px-4 py-5 sm:px-6 sm:py-7">
          <Outlet />
        </main>

        {/* 5. 清爽纯白简约页脚 */}
        <footer className="bp-surface mt-10 border-t border-[var(--bp-line)]">
          <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[var(--bp-line)] pb-4 md:flex-row md:items-center">
              <div className="flex items-center gap-3">
                <img
                  src={huoliLogo}
                  alt="全国健康活力大赛"
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <div>
                  <div className="text-[13.5px] font-extrabold text-[#0F172A]">
                    全国健康活力大赛 · {sportConfig.projectName}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#64748B]">
                    {season.school} · {season.name}（{season.term}）
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#64748B]">
                <span>赛期：{competition.period}</span>
                <span>场地：{venues.map((v) => v.name).join(" / ")}</span>
                <span>时段：{timeSlots.map((t) => `${t.name} ${t.startTime}`).join(" · ")}</span>
              </div>
            </div>

            <div className="mt-3.5 flex flex-col items-start justify-between gap-2 text-[11px] text-[#64748B] sm:flex-row sm:items-center">
              <div className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-[#009944]" />
                <span>已启用校园隐私保护：学生姓名自动脱敏，不公开学号与保险信息</span>
              </div>
              <span>
                {competition.scope} · {entries.length} 支参赛班
              </span>
            </div>
          </div>
        </footer>

        {/* 6. 移动端固定 5 栏底部导航 */}
        <nav
          className="bp-surface fixed inset-x-0 bottom-0 z-30 border-t border-[var(--bp-line)] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] md:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          aria-label="移动端专题导航"
        >
          <div className="grid grid-cols-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] font-bold transition-colors",
                      isActive ? "text-[#009944]" : "text-[#64748B]"
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.shortLabel}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>

        <SharePosterDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          matches={matches}
          entries={entries}
        />
      </div>
    </PortalContext.Provider>
  );
}
