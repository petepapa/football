import * as React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Database,
  GraduationCap,
  Home,
  LayoutGrid,
  Menu,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
  X,
} from "lucide-react";
import huoliLogo from "@/assets/huoli-logo.svg";
import { cn } from "@/lib/utils";
import { MasterPlatformContext } from "./MasterRoleContext";
import { MasterThemeToggle } from "./MasterThemeToggle";
import {
  MENU_GROUPS,
  MENU_ITEMS,
  ROLES,
  getMenuItemById,
  getRoleById,
  getVisibleGroupsForRole,
  getVisibleItemsForRole,
  type RoleId,
} from "./menuData";
import "./masterPlatform.css";

const GROUP_ICONS: Record<string, typeof Trophy> = {
  "tournament-hub": Trophy,
  "registration-insurance": ClipboardList,
  arrangement: CalendarRange,
  "execution-score": LayoutGrid,
  "academic-fitness": GraduationCap,
  "notice-resource": Bell,
  "standards-library": Database,
  organization: Building2,
  "personnel-auth": Users,
};

interface OpenTab {
  id: string;
  title: string;
  path: string;
}

export function MasterPlatformLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // 默认按最高权限（全国总控管理员）展示
  const [roleId, setRoleIdState] = React.useState<RoleId>("national_admin");
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [expandedGroupIds, setExpandedGroupIds] = React.useState<string[]>(() =>
    MENU_GROUPS.map((g) => g.id)
  );
  const [roleMenuOpen, setRoleMenuOpen] = React.useState(false);
  const [tabActionsOpen, setTabActionsOpen] = React.useState(false);
  const [openTabs, setOpenTabs] = React.useState<OpenTab[]>([]);

  const roleMenuRef = React.useRef<HTMLDivElement>(null);
  const tabActionsRef = React.useRef<HTMLDivElement>(null);

  const currentRole = getRoleById(roleId);
  const visibleGroups = React.useMemo(() => getVisibleGroupsForRole(roleId), [roleId]);
  const visibleItems = React.useMemo(() => getVisibleItemsForRole(roleId), [roleId]);

  const pageMatch = pathname.match(/^\/master-platform\/page\/([^/]+)/);
  const activePageId = pageMatch?.[1];
  const activeItem = activePageId ? getMenuItemById(activePageId) : undefined;
  const activeGroup = activeItem
    ? MENU_GROUPS.find((g) => g.id === activeItem.groupId)
    : undefined;
  const isOverview = pathname === "/master-platform/overview" || pathname === "/master-platform";

  // 点击外部关闭下拉菜单
  React.useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
      if (tabActionsRef.current && !tabActionsRef.current.contains(e.target as Node)) {
        setTabActionsOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // 打开页面时同步加入页签条并展开所属分组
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
          path: `/master-platform/page/${activeItem.id}`,
        },
      ];
    });
  }, [activeItem]);

  // 切换角色权限时保持当前页面或自动平滑落位到有权限页面，同时清理无权页签
  const handleSelectRole = (nextRole: RoleId) => {
    setRoleIdState(nextRole);
    setRoleMenuOpen(false);

    const nextVisibleIds = new Set(getVisibleItemsForRole(nextRole).map((i) => i.id));
    setOpenTabs((prev) => prev.filter((t) => nextVisibleIds.has(t.id)));

    if (activeItem && !nextVisibleIds.has(activeItem.id)) {
      const firstVisible = getVisibleItemsForRole(nextRole)[0];
      if (firstVisible) {
        navigate(`/master-platform/page/${firstVisible.id}`, { replace: true });
      } else {
        navigate("/master-platform/overview", { replace: true });
      }
    }
  };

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
      navigate(fallback ? fallback.path : "/master-platform/overview");
    }
  };

  const closeOtherTabs = () => {
    setTabActionsOpen(false);
    if (!activePageId) {
      setOpenTabs([]);
      return;
    }
    setOpenTabs((prev) => prev.filter((t) => t.id === activePageId));
  };

  const closeAllTabs = () => {
    setTabActionsOpen(false);
    setOpenTabs([]);
    navigate("/master-platform/overview");
  };

  const ctxValue = React.useMemo(() => ({ roleId, setRoleId: handleSelectRole }), [roleId]);

  return (
    <MasterPlatformContext.Provider value={ctxValue}>
      <div className="mp-root flex min-h-screen flex-col">
        {/* 1. 测试系统风格皇室蓝顶部导航条 */}
        <header className="mp-header sticky top-0 z-40 flex h-[52px] shrink-0 items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            {/* 品牌标识 */}
            <button
              type="button"
              onClick={() => navigate("/master-platform/overview")}
              className="flex shrink-0 items-center gap-2.5 text-left"
              title="回到菜单结构总览"
            >
              <img
                src={huoliLogo}
                alt="全国学生健康活力大赛"
                className="h-8 w-8 rounded-full bg-white p-0.5 shadow-sm"
              />
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold tracking-tight text-white">
                    全国学生健康活力大赛
                  </span>
                  <span className="hidden rounded border border-white/25 bg-white/15 px-1.5 py-0.5 text-[10.5px] font-medium text-white sm:inline-block">
                    赛事总平台原型设计
                  </span>
                </div>
              </div>
            </button>

            <div className="hidden h-4 w-px bg-white/20 md:block" />

            {/* 折叠菜单 & 刷新 */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                title={sidebarCollapsed ? "展开左侧菜单" : "收起左侧菜单"}
                aria-label={sidebarCollapsed ? "展开左侧菜单" : "收起左侧菜单"}
              >
                <Menu className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/master-platform/overview")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                title="回到菜单结构总览"
                aria-label="回到菜单结构总览"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 面包屑 */}
            <nav
              aria-label="当前位置"
              className="hidden min-w-0 items-center gap-1.5 text-[12.5px] text-white/80 lg:flex"
            >
              <Home className="h-3.5 w-3.5 shrink-0 text-white/75" />
              <span>/</span>
              {isOverview ? (
                <span className="truncate font-medium text-white">菜单结构梳理总览</span>
              ) : (
                <>
                  <span className="truncate">{activeGroup?.title ?? "功能菜单"}</span>
                  <span>/</span>
                  <span className="truncate font-medium text-white">{activeItem?.title}</span>
                </>
              )}
            </nav>
          </div>

          {/* 右侧：当前用户级别展示 + 权限切换 + 暗黑模式按钮 + 返回项目首页 */}
          <div className="flex shrink-0 items-center gap-2">
            {/* 当前用户级别徽章与切换器 */}
            <div className="relative" ref={roleMenuRef}>
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="mp-header-btn inline-flex h-8 items-center gap-2 rounded-md px-2.5 text-[12px]"
                title="切换用户权限级别，验证不同权限下的菜单一致性"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                <span className="hidden rounded bg-white/20 px-1.5 py-px font-mono text-[10.5px] font-semibold text-white xl:inline">
                  {currentRole.levelBadge}
                </span>
                <span className="max-w-[140px] truncate font-medium text-white">
                  {currentRole.shortTitle}
                </span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" />
              </button>

              {roleMenuOpen && (
                <div
                  className="mp-card absolute right-0 top-[calc(100%+6px)] z-50 w-[340px] p-2"
                  style={{ boxShadow: "var(--mp-shadow-md)" }}
                >
                  <div className="border-b px-2.5 pb-2 pt-1" style={{ borderColor: "var(--mp-border)" }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold" style={{ color: "var(--mp-text)" }}>
                        当前用户权限级别预览
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px]"
                        style={{
                          backgroundColor: "var(--mp-primary-soft)",
                          color: "var(--mp-primary)",
                        }}
                      >
                        菜单顺序保持一致
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed" style={{ color: "var(--mp-text-muted)" }}>
                      原型默认以最高权限展示；切换不同级别仅按权限隐藏无权菜单，名称、分组与排序完全一致。
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {ROLES.map((role) => {
                      const selected = role.id === roleId;
                      const count = getVisibleItemsForRole(role.id).length;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => handleSelectRole(role.id)}
                          className={cn(
                            "flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors",
                            selected ? "mp-nav-leaf-active" : "mp-nav-leaf"
                          )}
                        >
                          <UserCog className="mt-0.5 h-4 w-4 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] font-semibold">{role.name}</span>
                              <span
                                className="shrink-0 rounded px-1.5 py-px font-mono text-[10px]"
                                style={{
                                  backgroundColor: "var(--mp-card-subtle)",
                                  color: "var(--mp-text-muted)",
                                  border: "1px solid var(--mp-border)",
                                }}
                              >
                                {role.levelBadge.split(" · ")[0]} · {count}/{MENU_ITEMS.length}项
                              </span>
                            </div>
                            <div
                              className="mt-0.5 truncate text-[11px]"
                              style={{ color: "var(--mp-text-muted)" }}
                            >
                              {role.accountExample} · {role.dataScope}
                            </div>
                          </div>
                          {selected && <Check className="mt-0.5 h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 暗黑模式切换按钮 */}
            <MasterThemeToggle />

            {/* 返回项目首页 */}
            <button
              type="button"
              onClick={() => navigate("/")}
              className="mp-header-btn inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium"
              title="返回原型平台首页"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">返回首页</span>
            </button>
          </div>
        </header>

        {/* 2. 主体：左侧可折叠菜单 + 右侧多页签与内容区 */}
        <div className="flex min-h-0 flex-1">
          {/* 左侧菜单栏 */}
          <aside
            className={cn(
              "mp-sidebar flex shrink-0 flex-col transition-all duration-200",
              sidebarCollapsed ? "w-[64px]" : "w-[236px]"
            )}
          >
            {/* 菜单统计提示头 */}
            {!sidebarCollapsed && (
              <div
                className="flex items-center justify-between border-b px-3.5 py-2.5 text-[11.5px]"
                style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
              >
                <span className="font-medium">
                  可见菜单：{visibleGroups.length} 组 · {visibleItems.length}/{MENU_ITEMS.length} 项
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const allIds = visibleGroups.map((v) => v.group.id);
                    setExpandedGroupIds((prev) =>
                      prev.length === allIds.length ? [] : allIds
                    );
                  }}
                  className="text-[11px] hover:underline"
                  style={{ color: "var(--mp-primary)" }}
                >
                  {expandedGroupIds.length >= visibleGroups.length ? "全部收起" : "全部展开"}
                </button>
              </div>
            )}

            {/* 分组与叶子列表 */}
            <div className="flex-1 overflow-y-auto px-2 py-2">
              {visibleGroups.map(({ group, items }) => {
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
                              onClick={() => navigate(`/master-platform/page/${item.id}`)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px]",
                                active ? "mp-nav-leaf-active" : "mp-nav-leaf"
                              )}
                            >
                              <span className="truncate">{item.title}</span>
                              {item.title !== item.originalTitle && (
                                <span
                                  className="shrink-0 rounded px-1 py-px text-[9.5px]"
                                  style={{
                                    backgroundColor: active
                                      ? "var(--mp-card-bg)"
                                      : "var(--mp-warning-soft)",
                                    color: active ? "var(--mp-primary)" : "var(--mp-warning)",
                                  }}
                                  title={`原名：${item.originalTitle}`}
                                >
                                  已优化
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 侧栏底部角色状态提示 */}
            {!sidebarCollapsed && (
              <div
                className="border-t px-3.5 py-2.5 text-[11px]"
                style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
              >
                <div className="font-medium" style={{ color: "var(--mp-text-secondary)" }}>
                  {currentRole.levelBadge} · {currentRole.name}
                </div>
                <div className="mt-0.5 truncate">{currentRole.dataScope}</div>
              </div>
            )}
          </aside>

          {/* 右侧：多页签栏 + 主画布 */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* 顶部多页签条 */}
            <div className="mp-tabbar flex h-[38px] shrink-0 items-end justify-between gap-2 px-3 pt-1.5">
              <div className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => navigate("/master-platform/overview")}
                  className={cn(
                    "mp-tab-item inline-flex h-[31px] shrink-0 items-center gap-1.5 px-3 text-[12px]",
                    isOverview && "mp-tab-item-active"
                  )}
                  title="菜单结构总览与新旧对比表"
                >
                  <Home className="h-3.5 w-3.5" />
                  <span>总览对照</span>
                </button>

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
                      <button
                        type="button"
                        onClick={(e) => closeTab(tab.id, e)}
                        className="rounded p-0.5 opacity-60 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/15"
                        aria-label={`关闭 ${tab.title}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* 右侧页签管理下拉 */}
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

            {/* 底部说明条 */}
            <footer
              className="border-t px-5 py-2.5 text-center text-[11.5px]"
              style={{
                borderColor: "var(--mp-border)",
                backgroundColor: "var(--mp-tabbar-bg)",
                color: "var(--mp-text-muted)",
              }}
            >
              全国学生健康活力大赛 · 赛事总平台原型设计（独立菜单与权限架构阶段 · 共 {MENU_GROUPS.length} 组 {MENU_ITEMS.length} 项，0 新增 / 0 删减）
            </footer>
          </div>
        </div>
      </div>
    </MasterPlatformContext.Provider>
  );
}
