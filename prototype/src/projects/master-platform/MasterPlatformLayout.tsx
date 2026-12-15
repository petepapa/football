import * as React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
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
  Layers,
  LayoutGrid,
  Menu,
  RefreshCw,
  RotateCcw,
  Settings,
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
  LONGTERM_GROUPS,
  LONGTERM_WORKSPACES,
  MENU_GROUPS,
  ROLES,
  getItemsForMode,
  getMenuItemById,
  getRoleById,
  getVisibleGroupsForModeAndRole,
  getVisibleItemsForModeAndRole,
  getVisibleWorkspacesForRole,
  getWorkspaceById,
  type ArchitectureMode,
  type RoleId,
  type WorkspaceId,
} from "./menuData";
import "./masterPlatform.css";

const GROUP_ICONS: Record<string, typeof Trophy> = {
  // 短期过渡版分组
  "tournament-hub": Trophy,
  "registration-insurance": ClipboardList,
  arrangement: CalendarRange,
  "execution-score": LayoutGrid,
  "academic-fitness": GraduationCap,
  "notice-resource": Bell,
  "standards-library": Database,
  organization: Building2,
  "personnel-auth": Users,
  // 中长期目标版分组
  "lt-event-hub": Trophy,
  "lt-registration": ClipboardList,
  "lt-arrangement": CalendarRange,
  "lt-execution": LayoutGrid,
  "lt-academics": BookOpen,
  "lt-fitness": Activity,
  "lt-org": Building2,
  "lt-personnel": Users,
  "lt-standards": Database,
  "lt-ops": Bell,
};

const WORKSPACE_ICONS: Record<WorkspaceId, typeof Trophy> = {
  "event-center": Trophy,
  "academic-fitness": GraduationCap,
  foundation: Settings,
};

interface OpenTab {
  id: string;
  title: string;
  path: string;
  workspaceId?: WorkspaceId;
}

export function MasterPlatformLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // 默认展示「中长期目标版」+ 最高权限（L1 全国总控）+「赛事中心」工作台
  const [archMode, setArchModeState] = React.useState<ArchitectureMode>("longterm");
  const [activeWorkspaceId, setActiveWorkspaceIdState] =
    React.useState<WorkspaceId>("event-center");
  const [roleId, setRoleIdState] = React.useState<RoleId>("national_admin");
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [expandedGroupIds, setExpandedGroupIds] = React.useState<string[]>(() => [
    ...LONGTERM_GROUPS.map((g) => g.id),
    ...MENU_GROUPS.map((g) => g.id),
  ]);
  const [roleMenuOpen, setRoleMenuOpen] = React.useState(false);
  const [tabActionsOpen, setTabActionsOpen] = React.useState(false);
  const [openTabs, setOpenTabs] = React.useState<OpenTab[]>([]);

  const roleMenuRef = React.useRef<HTMLDivElement>(null);
  const tabActionsRef = React.useRef<HTMLDivElement>(null);

  const pageMatch = pathname.match(/^\/master-platform\/page\/([^/]+)/);
  const activePageId = pageMatch?.[1];
  const activeItem = activePageId ? getMenuItemById(activePageId) : undefined;
  const isOverview =
    pathname === "/master-platform/overview" || pathname === "/master-platform";

  const currentRole = getRoleById(roleId);
  const allModeItems = React.useMemo(() => getItemsForMode(archMode), [archMode]);
  const visibleWorkspaces = React.useMemo(
    () => getVisibleWorkspacesForRole(roleId),
    [roleId]
  );

  // 确保中长期模式下 activeWorkspaceId 对当前角色始终可见
  const effectiveWorkspaceId = React.useMemo<WorkspaceId>(() => {
    if (visibleWorkspaces.some((w) => w.workspace.id === activeWorkspaceId)) {
      return activeWorkspaceId;
    }
    return visibleWorkspaces[0]?.workspace.id ?? "event-center";
  }, [activeWorkspaceId, visibleWorkspaces]);

  const activeWorkspace = getWorkspaceById(effectiveWorkspaceId);

  const visibleGroups = React.useMemo(
    () =>
      getVisibleGroupsForModeAndRole(
        archMode,
        roleId,
        archMode === "longterm" ? effectiveWorkspaceId : undefined
      ),
    [archMode, roleId, effectiveWorkspaceId]
  );

  const visibleItemsInSidebar = React.useMemo(
    () =>
      getVisibleItemsForModeAndRole(
        archMode,
        roleId,
        archMode === "longterm" ? effectiveWorkspaceId : undefined
      ),
    [archMode, roleId, effectiveWorkspaceId]
  );

  const totalVisibleItemsForRole = React.useMemo(
    () => getVisibleItemsForModeAndRole(archMode, roleId),
    [archMode, roleId]
  );

  const activeGroup = activeItem
    ? [...LONGTERM_GROUPS, ...MENU_GROUPS].find((g) => g.id === activeItem.groupId)
    : undefined;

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

  // 打开页面时同步所属模式、所属工作台、展开分组并加入多页签条
  React.useEffect(() => {
    if (!activeItem) return;
    const itemMode: ArchitectureMode = activeItem.workspaceId ? "longterm" : "shortterm";
    setArchModeState((prev) => (prev === itemMode ? prev : itemMode));
    if (activeItem.workspaceId) {
      setActiveWorkspaceIdState(activeItem.workspaceId);
    }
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
          workspaceId: activeItem.workspaceId,
        },
      ];
    });
  }, [activeItem]);

  // 切换顶栏工作台
  const handleSelectWorkspace = React.useCallback(
    (nextWsId: WorkspaceId) => {
      setActiveWorkspaceIdState(nextWsId);
      setExpandedGroupIds((prev) => {
        const wsGroupIds = LONGTERM_GROUPS.filter((g) => g.workspaceId === nextWsId).map(
          (g) => g.id
        );
        return Array.from(new Set([...prev, ...wsGroupIds]));
      });

      if (!isOverview && activeItem?.workspaceId !== nextWsId) {
        const firstInWs = getVisibleItemsForModeAndRole("longterm", roleId, nextWsId)[0];
        if (firstInWs) {
          navigate(`/master-platform/page/${firstInWs.id}`);
        } else {
          navigate("/master-platform/overview");
        }
      }
    },
    [activeItem, isOverview, navigate, roleId]
  );

  // 切换架构演进模式（中长期目标版 ⇄ 短期过渡版）
  const handleSelectArchMode = React.useCallback(
    (nextMode: ArchitectureMode) => {
      if (nextMode === archMode) return;
      setArchModeState(nextMode);
      setOpenTabs([]);
      if (nextMode === "longterm") {
        const firstWs = getVisibleWorkspacesForRole(roleId)[0]?.workspace.id ?? "event-center";
        setActiveWorkspaceIdState(firstWs);
      }
      navigate("/master-platform/overview");
    },
    [archMode, navigate, roleId]
  );

  // 切换角色权限时平滑同步工作台、可访问页签与当前路由
  const handleSelectRole = React.useCallback(
    (nextRole: RoleId) => {
      setRoleIdState(nextRole);
      setRoleMenuOpen(false);

      const nextVisibleAll = getVisibleItemsForModeAndRole(archMode, nextRole);
      const nextVisibleIds = new Set(nextVisibleAll.map((i) => i.id));
      setOpenTabs((prev) => prev.filter((t) => nextVisibleIds.has(t.id)));

      let targetWs = activeWorkspaceId;
      if (archMode === "longterm") {
        const nextWorkspaces = getVisibleWorkspacesForRole(nextRole);
        if (!nextWorkspaces.some((w) => w.workspace.id === targetWs)) {
          targetWs = nextWorkspaces[0]?.workspace.id ?? "event-center";
          setActiveWorkspaceIdState(targetWs);
        }
      }

      if (activeItem && !nextVisibleIds.has(activeItem.id)) {
        const preferred =
          archMode === "longterm"
            ? getVisibleItemsForModeAndRole("longterm", nextRole, targetWs)[0]
            : nextVisibleAll[0];
        if (preferred) {
          navigate(`/master-platform/page/${preferred.id}`, { replace: true });
        } else {
          navigate("/master-platform/overview", { replace: true });
        }
      }
    },
    [activeItem, activeWorkspaceId, archMode, navigate]
  );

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

  const ctxValue = React.useMemo(
    () => ({
      roleId,
      setRoleId: handleSelectRole,
      archMode,
      setArchMode: handleSelectArchMode,
      activeWorkspaceId: effectiveWorkspaceId,
      setActiveWorkspaceId: handleSelectWorkspace,
    }),
    [
      roleId,
      handleSelectRole,
      archMode,
      handleSelectArchMode,
      effectiveWorkspaceId,
      handleSelectWorkspace,
    ]
  );

  return (
    <MasterPlatformContext.Provider value={ctxValue}>
      <div className="mp-root flex min-h-screen flex-col">
        {/* 1. 测试系统风格皇室蓝顶部导航条 */}
        <header className="mp-header sticky top-0 z-40 flex h-[54px] shrink-0 items-center justify-between gap-2 px-3.5 sm:px-4">
          {/* 左侧：品牌 + 折叠 + 顶栏工作台切换（中长期版） */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/master-platform/overview")}
              className="flex shrink-0 items-center gap-2 text-left"
              title="回到架构总览与对照表"
            >
              <img
                src={huoliLogo}
                alt="全国学生健康活力大赛"
                className="h-8 w-8 rounded-full bg-white p-0.5 shadow-sm"
              />
              <span className="hidden text-[14.5px] font-semibold tracking-tight text-white xl:inline">
                全国学生健康活力大赛
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-0.5">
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
                title="回到架构总览与对照表"
                aria-label="回到架构总览与对照表"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {archMode === "longterm" ? (
              <nav aria-label="一级业务工作台" className="mp-workspace-nav">
                {visibleWorkspaces.map(({ workspace, itemCount }) => {
                  const WsIcon = WORKSPACE_ICONS[workspace.id];
                  const active = workspace.id === effectiveWorkspaceId;
                  return (
                    <button
                      key={workspace.id}
                      type="button"
                      onClick={() => handleSelectWorkspace(workspace.id)}
                      className={cn(
                        "mp-workspace-pill",
                        active && "mp-workspace-pill-active"
                      )}
                      title={workspace.subtitle}
                    >
                      <WsIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>{workspace.shortTitle}</span>
                      <span
                        className={cn(
                          "hidden rounded px-1 py-px font-mono text-[10px] xl:inline",
                          active
                            ? "bg-blue-600/10 text-blue-800 dark:bg-slate-900/20 dark:text-slate-950"
                            : "bg-white/15 text-white/85"
                        )}
                      >
                        {itemCount}
                      </span>
                    </button>
                  );
                })}
              </nav>
            ) : (
              <nav
                aria-label="当前位置"
                className="hidden min-w-0 items-center gap-1.5 text-[12.5px] text-white/80 lg:flex"
              >
                <Home className="h-3.5 w-3.5 shrink-0 text-white/75" />
                <span>/</span>
                {isOverview ? (
                  <span className="truncate font-medium text-white">短期过渡版总览</span>
                ) : (
                  <>
                    <span className="truncate">{activeGroup?.title ?? "功能菜单"}</span>
                    <span>/</span>
                    <span className="truncate font-medium text-white">{activeItem?.title}</span>
                  </>
                )}
              </nav>
            )}
          </div>

          {/* 右侧：架构模式切换 + 权限级别切换 + 暗黑模式 + 返回首页 */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* 架构版本切换器 */}
            <div className="mp-mode-switch" title="切换中长期三工作台模式与短期九组过渡模式">
              <button
                type="button"
                onClick={() => handleSelectArchMode("longterm")}
                className={cn(
                  "mp-mode-btn inline-flex items-center gap-1",
                  archMode === "longterm" && "mp-mode-btn-active"
                )}
              >
                <Layers className="hidden h-3 w-3 sm:inline" />
                <span>中长期目标</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectArchMode("shortterm")}
                className={cn(
                  "mp-mode-btn",
                  archMode === "shortterm" && "mp-mode-btn-active"
                )}
              >
                <span>短期过渡</span>
              </button>
            </div>

            {/* 当前用户级别徽章与切换器 */}
            <div className="relative" ref={roleMenuRef}>
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="mp-header-btn inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px]"
                title="切换用户权限级别，验证不同权限下的工作台与菜单一致性"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                <span className="hidden rounded bg-white/20 px-1.5 py-px font-mono text-[10.5px] font-semibold text-white 2xl:inline">
                  {currentRole.levelBadge}
                </span>
                <span className="max-w-[110px] truncate font-medium text-white sm:max-w-[140px]">
                  {currentRole.shortTitle}
                </span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" />
              </button>

              {roleMenuOpen && (
                <div
                  className="mp-card absolute right-0 top-[calc(100%+6px)] z-50 w-[356px] p-2"
                  style={{ boxShadow: "var(--mp-shadow-md)" }}
                >
                  <div
                    className="border-b px-2.5 pb-2 pt-1"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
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
                        {archMode === "longterm" ? "工作台+菜单对齐" : "菜单顺序一致"}
                      </span>
                    </div>
                    <p
                      className="mt-1 text-[11px] leading-relaxed"
                      style={{ color: "var(--mp-text-muted)" }}
                    >
                      默认以最高权限（L1）展示；切换低权限角色时自动隐藏无权工作台或菜单，保留项名称与顺序保持一致。
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {ROLES.map((role) => {
                      const selected = role.id === roleId;
                      const count = getVisibleItemsForModeAndRole(archMode, role.id).length;
                      const wsCount = getVisibleWorkspacesForRole(role.id).length;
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
                                {archMode === "longterm"
                                  ? `${wsCount}域 · ${count}/${allModeItems.length}`
                                  : `${role.levelBadge.split(" · ")[0]} · ${count}/${allModeItems.length}`}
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
              <span className="hidden xl:inline">返回首页</span>
            </button>
          </div>
        </header>

        {/* 2. 主体：左侧可折叠菜单 + 右侧多页签与内容区 */}
        <div className="flex min-h-0 flex-1">
          {/* 左侧菜单栏 */}
          <aside
            className={cn(
              "mp-sidebar flex shrink-0 flex-col transition-all duration-200",
              sidebarCollapsed ? "w-[64px]" : "w-[240px]"
            )}
          >
            {/* 工作台标识头 / 统计头 */}
            {!sidebarCollapsed && (
              <div
                className="border-b px-3.5 py-2.5"
                style={{ borderColor: "var(--mp-border)" }}
              >
                {archMode === "longterm" && (
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold"
                      style={{ color: "var(--mp-primary)" }}
                    >
                      {React.createElement(WORKSPACE_ICONS[effectiveWorkspaceId], {
                        className: "h-3.5 w-3.5",
                      })}
                      {activeWorkspace.title}
                    </span>
                    <span
                      className="rounded px-1.5 py-px text-[10px]"
                      style={{
                        backgroundColor: "var(--mp-primary-soft)",
                        color: "var(--mp-primary)",
                      }}
                    >
                      中长期工作台
                    </span>
                  </div>
                )}

                <div
                  className="flex items-center justify-between text-[11.5px]"
                  style={{ color: "var(--mp-text-muted)" }}
                >
                  <span className="font-medium">
                    {archMode === "longterm"
                      ? `本域可见：${visibleGroups.length} 组 · ${visibleItemsInSidebar.length} 项`
                      : `可见菜单：${visibleGroups.length} 组 · ${totalVisibleItemsForRole.length}/${allModeItems.length} 项`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const visibleIds = visibleGroups.map((v) => v.group.id);
                      const allExpanded = visibleIds.every((id) =>
                        expandedGroupIds.includes(id)
                      );
                      setExpandedGroupIds((prev) =>
                        allExpanded
                          ? prev.filter((id) => !visibleIds.includes(id))
                          : Array.from(new Set([...prev, ...visibleIds]))
                      );
                    }}
                    className="text-[11px] hover:underline"
                    style={{ color: "var(--mp-primary)" }}
                  >
                    {visibleGroups.every((v) => expandedGroupIds.includes(v.group.id))
                      ? "收起"
                      : "展开"}
                  </button>
                </div>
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
                      title={
                        sidebarCollapsed
                          ? `${group.title}（${items.length}项）`
                          : group.subtitle
                      }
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
                          const isMerged = Boolean(item.innerTabs?.length);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => navigate(`/master-platform/page/${item.id}`)}
                              className={cn(
                                "flex w-full items-center justify-between gap-1.5 rounded-md px-2.5 py-1.5 text-left text-[12.5px]",
                                active ? "mp-nav-leaf-active" : "mp-nav-leaf"
                              )}
                            >
                              <span className="truncate">{item.title}</span>
                              {isMerged ? (
                                <span
                                  className="shrink-0 rounded px-1 py-px text-[9.5px]"
                                  style={{
                                    backgroundColor: active
                                      ? "var(--mp-card-bg)"
                                      : "var(--mp-purple-soft)",
                                    color: active ? "var(--mp-primary)" : "var(--mp-purple)",
                                  }}
                                  title="该页面为中长期整合多 Tab 视图"
                                >
                                  整合
                                </span>
                              ) : item.title !== item.originalTitle ? (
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
                              ) : null}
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
                <div className="mt-0.5 truncate">
                  {archMode === "longterm"
                    ? `共可见 ${visibleWorkspaces.length}/${LONGTERM_WORKSPACES.length} 个工作台 · ${totalVisibleItemsForRole.length}/${allModeItems.length} 项`
                    : currentRole.dataScope}
                </div>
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
                  title="架构总览与新旧对比表"
                >
                  <Home className="h-3.5 w-3.5" />
                  <span>{archMode === "longterm" ? "中长期架构总览" : "短期总览对照"}</span>
                </button>

                {openTabs.map((tab) => {
                  const active = activePageId === tab.id;
                  const tabWs = tab.workspaceId ? getWorkspaceById(tab.workspaceId) : undefined;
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
                      title={tabWs ? `${tabWs.title} · ${tab.title}` : tab.title}
                    >
                      {tabWs && (
                        <span
                          className="hidden rounded px-1 py-px text-[9.5px] md:inline"
                          style={{
                            backgroundColor: "var(--mp-card-bg)",
                            color: "var(--mp-text-muted)",
                          }}
                        >
                          {tabWs.shortTitle.slice(0, 2)}
                        </span>
                      )}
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
              {archMode === "longterm"
                ? `全国学生健康活力大赛 · 赛事总平台原型设计（中长期目标版 · ${LONGTERM_WORKSPACES.length} 大顶栏工作台 / ${LONGTERM_GROUPS.length} 个业务组 / ${allModeItems.length} 个整合页面）`
                : `全国学生健康活力大赛 · 赛事总平台原型设计（短期过渡版 · 共 ${MENU_GROUPS.length} 组 ${allModeItems.length} 项，0 新增 / 0 删减）`}
            </footer>
          </div>
        </div>
      </div>
    </MasterPlatformContext.Provider>
  );
}
