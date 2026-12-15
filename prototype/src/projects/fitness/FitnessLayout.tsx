import * as React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  Database,
  Home,
  Menu,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import sportsAdminLogo from "@/assets/sports-admin-logo.png";
import { cn } from "@/lib/utils";
import "@/projects/master-platform/masterPlatform.css";
import {
  DEFAULT_FITNESS_PAGE_ID,
  FITNESS_MENU_GROUPS,
  FITNESS_MENU_ITEMS,
  getFitnessMenuGroupById,
  getFitnessMenuItemById,
} from "./menuData";

const GROUP_ICONS: Record<string, typeof Trophy> = {
  "tournament-activity": Trophy,
  "prep-arrangement": CalendarRange,
  "match-results": BarChart3,
  "fitness-core": Activity,
  "standards-system": Database,
};

interface OpenTab {
  id: string;
  title: string;
  path: string;
}

export function FitnessLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [expandedGroupIds, setExpandedGroupIds] = React.useState<string[]>(() =>
    FITNESS_MENU_GROUPS.map((g) => g.id)
  );
  const [tabActionsOpen, setTabActionsOpen] = React.useState(false);
  const [openTabs, setOpenTabs] = React.useState<OpenTab[]>([]);

  const tabActionsRef = React.useRef<HTMLDivElement>(null);

  const pageMatch = pathname.match(/^\/fitness\/page\/([^/]+)/);
  const activePageId = pageMatch?.[1] ?? DEFAULT_FITNESS_PAGE_ID;
  const activeItem = getFitnessMenuItemById(activePageId);
  const activeGroup = activeItem ? getFitnessMenuGroupById(activeItem.groupId) : undefined;

  React.useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (tabActionsRef.current && !tabActionsRef.current.contains(e.target as Node)) {
        setTabActionsOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  React.useEffect(() => {
    if (!activeItem) return;
    setExpandedGroupIds((prev) =>
      prev.includes(activeItem.groupId) ? prev : [...prev, activeItem.groupId]
    );
    setOpenTabs((prev) => {
      if (prev.some((t) => t.id === activeItem.id)) return prev;
      return [
        ...prev,
        {
          id: activeItem.id,
          title: activeItem.title,
          path: `/fitness/page/${activeItem.id}`,
        },
      ];
    });
  }, [activeItem]);

  const toggleGroup = (groupId: string) => {
    if (sidebarCollapsed) {
      setSidebarCollapsed(false);
      setExpandedGroupIds((prev) => (prev.includes(groupId) ? prev : [...prev, groupId]));
      return;
    }
    setExpandedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const closeTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextTabs = openTabs.filter((t) => t.id !== tabId);
    setOpenTabs(nextTabs);
    if (activePageId === tabId) {
      const fallback = nextTabs[nextTabs.length - 1];
      navigate(fallback ? fallback.path : `/fitness/page/${DEFAULT_FITNESS_PAGE_ID}`);
    }
  };

  const closeOtherTabs = () => {
    setTabActionsOpen(false);
    if (!activeItem) return;
    setOpenTabs((prev) => prev.filter((t) => t.id === activeItem.id));
  };

  const closeAllTabs = () => {
    setTabActionsOpen(false);
    setOpenTabs([]);
    navigate(`/fitness/page/${DEFAULT_FITNESS_PAGE_ID}`);
  };

  return (
    <div className="mp-root flex min-h-[calc(100vh-44px)] flex-col">
      {/* 1. 与赛事总后台统一的皇室蓝渐变顶部条 */}
      <header className="mp-header sticky top-11 z-30 flex h-[52px] shrink-0 items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/fitness/page/${DEFAULT_FITNESS_PAGE_ID}`)}
            className="flex shrink-0 items-center gap-2.5 text-left"
            title="回到体测联赛默认页面"
          >
            <img
              src={sportsAdminLogo}
              alt="赛事管理后台"
              className="h-8 w-8 rounded-lg bg-white object-cover p-0.5 shadow-sm"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-white">
                  赛事管理后台
                </span>
                <span className="hidden rounded border border-white/25 bg-white/15 px-1.5 py-0.5 text-[10.5px] font-medium text-white sm:inline-block">
                  体测联赛
                </span>
              </div>
            </div>
          </button>

          <div className="hidden h-4 w-px bg-white/20 md:block" />

          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            title={sidebarCollapsed ? "展开左侧菜单" : "收起左侧菜单"}
            aria-label={sidebarCollapsed ? "展开左侧菜单" : "收起左侧菜单"}
          >
            <Menu className="h-4 w-4" />
          </button>

          <nav
            aria-label="当前位置"
            className="hidden min-w-0 items-center gap-1.5 text-[12.5px] text-white/80 lg:flex"
          >
            <Home className="h-3.5 w-3.5 shrink-0 text-white/75" />
            <span>/</span>
            <span className="truncate">{activeGroup?.title ?? "功能菜单"}</span>
            <span>/</span>
            <span className="truncate font-medium text-white">
              {activeItem?.title ?? "未选择页面"}
            </span>
          </nav>
        </div>
      </header>

      {/* 2. 主体：左侧可折叠菜单 + 右侧多页签与空白设计画布 */}
      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            "mp-sidebar flex shrink-0 flex-col transition-all duration-200",
            sidebarCollapsed ? "w-[64px]" : "w-[236px]"
          )}
        >
          {!sidebarCollapsed && (
            <div
              className="flex items-center justify-between border-b px-3.5 py-2.5 text-[11.5px]"
              style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
            >
              <span className="font-medium">
                菜单：{FITNESS_MENU_GROUPS.length} 组 · {FITNESS_MENU_ITEMS.length} 项
              </span>
              <button
                type="button"
                onClick={() => {
                  const allIds = FITNESS_MENU_GROUPS.map((g) => g.id);
                  setExpandedGroupIds((prev) => (prev.length === allIds.length ? [] : allIds));
                }}
                className="text-[11px] hover:underline"
                style={{ color: "var(--mp-primary)" }}
              >
                {expandedGroupIds.length >= FITNESS_MENU_GROUPS.length ? "全部收起" : "全部展开"}
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-2 py-2">
            {FITNESS_MENU_GROUPS.slice()
              .sort((a, b) => a.order - b.order)
              .map((group) => {
                const items = FITNESS_MENU_ITEMS.filter((i) => i.groupId === group.id).sort(
                  (a, b) => a.order - b.order
                );
                const Icon = GROUP_ICONS[group.id] ?? BookOpen;
                const isExpanded = expandedGroupIds.includes(group.id);
                const hasActiveLeaf = items.some((item) => item.id === activePageId);

                return (
                  <div key={group.id} className="mb-1">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      title={sidebarCollapsed ? `${group.title}（${items.length}项）` : group.subtitle}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors",
                        hasActiveLeaf ? "font-semibold" : "font-medium",
                        "mp-nav-leaf"
                      )}
                      style={hasActiveLeaf ? { color: "var(--mp-primary)" } : undefined}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!sidebarCollapsed && (
                        <>
                          <span className="flex-1 truncate">{group.title}</span>
                          <span
                            className="rounded px-1.5 py-px font-mono text-[10px]"
                            style={{
                              backgroundColor: "var(--mp-card-subtle)",
                              color: "var(--mp-text-muted)",
                            }}
                          >
                            {items.length}
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          )}
                        </>
                      )}
                    </button>

                    {!sidebarCollapsed && isExpanded && (
                      <div className="mt-0.5 space-y-0.5 pl-6 pr-1">
                        {items.map((item) => {
                          const active = item.id === activePageId;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => navigate(`/fitness/page/${item.id}`)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px]",
                                active ? "mp-nav-leaf-active" : "mp-nav-leaf"
                              )}
                            >
                              <span className="truncate">{item.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* 顶部多页签条 */}
          <div className="mp-tabbar flex h-[38px] shrink-0 items-end justify-between gap-2 px-3 pt-1.5">
            <div className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto">
              {openTabs.map((tab) => {
                const active = activePageId === tab.id;
                return (
                  <div
                    key={tab.id}
                    onClick={() => navigate(tab.path)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") navigate(tab.path);
                    }}
                    className={cn(
                      "mp-tab-item group inline-flex h-[31px] shrink-0 cursor-pointer items-center gap-1.5 px-2.5 text-[12px]",
                      active && "mp-tab-item-active"
                    )}
                  >
                    <span className="max-w-[130px] truncate">{tab.title}</span>
                    {openTabs.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => closeTab(tab.id, e)}
                        className="rounded p-0.5 opacity-60 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/15"
                        aria-label={`关闭 ${tab.title}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="relative shrink-0 pb-1" ref={tabActionsRef}>
              <button
                type="button"
                onClick={() => setTabActionsOpen((v) => !v)}
                className="inline-flex h-6 w-6 items-center justify-center rounded border text-[12px]"
                style={{
                  borderColor: "var(--mp-border)",
                  color: "var(--mp-text-muted)",
                  backgroundColor: "var(--mp-card-subtle)",
                }}
                title="页签操作"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {tabActionsOpen && (
                <div
                  className="mp-card absolute right-0 top-[calc(100%+4px)] z-50 w-36 p-1"
                  style={{ boxShadow: "var(--mp-shadow-md)" }}
                >
                  <button
                    type="button"
                    onClick={closeOtherTabs}
                    className="mp-nav-leaf flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    关闭其他页签
                  </button>
                  <button
                    type="button"
                    onClick={closeAllTabs}
                    className="mp-nav-leaf flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px]"
                  >
                    <X className="h-3.5 w-3.5" />
                    关闭全部页签
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 主内容区 */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-5">
            <div className="mx-auto max-w-[1260px]">
              <Outlet />
            </div>
          </main>

          <footer
            className="border-t px-5 py-2.5 text-center text-[11.5px]"
            style={{
              borderColor: "var(--mp-border)",
              backgroundColor: "var(--mp-tabbar-bg)",
              color: "var(--mp-text-muted)",
            }}
          >
            赛事管理后台 · 体测与校园赛事工作台
          </footer>
        </div>
      </div>
    </div>
  );
}
