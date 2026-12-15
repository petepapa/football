import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  EyeOff,
  Filter,
  GraduationCap,
  LayoutGrid,
  Layers,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useMasterPlatformRole } from "./MasterRoleContext";
import {
  LONGTERM_WORKSPACES,
  ROLES,
  getGroupsForMode,
  getItemsForMode,
  getMenuItemById,
  getMenuItemByModeAndId,
  getRoleById,
  getVisibleGroupsForModeAndRole,
  getVisibleItemsForModeAndRole,
  getVisibleWorkspacesForRole,
  getWorkspaceById,
  type ChangeTag,
  type MenuItemDefinition,
  type WorkspaceId,
} from "./menuData";

const WORKSPACE_ICONS: Record<WorkspaceId, typeof Trophy> = {
  "event-center": Trophy,
  "academic-fitness": GraduationCap,
  foundation: Settings,
};

function tagStyle(tag: ChangeTag): React.CSSProperties {
  switch (tag) {
    case "名称纠偏":
      return {
        backgroundColor: "var(--mp-warning-soft)",
        color: "var(--mp-warning)",
        borderColor: "var(--mp-warning-border)",
      };
    case "层级归并":
      return {
        backgroundColor: "var(--mp-primary-soft)",
        color: "var(--mp-primary)",
        borderColor: "var(--mp-primary-soft-border)",
      };
    case "排序前置":
      return {
        backgroundColor: "var(--mp-success-soft)",
        color: "var(--mp-success)",
        borderColor: "var(--mp-success-border)",
      };
    case "沉底归库":
    case "冗余合并":
      return {
        backgroundColor: "var(--mp-purple-soft)",
        color: "var(--mp-purple)",
        borderColor: "var(--mp-purple-border)",
      };
    case "能力补齐":
      return {
        backgroundColor: "var(--mp-teal-soft)",
        color: "var(--mp-teal)",
        borderColor: "var(--mp-teal-border)",
      };
    default:
      return {
        backgroundColor: "var(--mp-card-subtle)",
        color: "var(--mp-text-muted)",
        borderColor: "var(--mp-border)",
      };
  }
}

export function MasterOverviewPage() {
  const navigate = useNavigate();
  const {
    roleId,
    setRoleId,
    archMode,
    setArchMode,
    activeWorkspaceId,
    setActiveWorkspaceId,
  } = useMasterPlatformRole();

  const currentRole = getRoleById(roleId);
  const allGroups = getGroupsForMode(archMode);
  const allItems = getItemsForMode(archMode);
  const visibleGroups = getVisibleGroupsForModeAndRole(archMode, roleId);
  const visibleItems = getVisibleItemsForModeAndRole(archMode, roleId);
  const visibleWorkspaces = getVisibleWorkspacesForRole(roleId);

  const [workspaceFilter, setWorkspaceFilter] = React.useState<string>("all");
  const [groupFilter, setGroupFilter] = React.useState<string>("all");
  const [tagFilter, setTagFilter] = React.useState<string>("all");

  // 切换模式时重置筛选条件
  React.useEffect(() => {
    setWorkspaceFilter("all");
    setGroupFilter("all");
    setTagFilter("all");
  }, [archMode]);

  const availableFilterGroups = React.useMemo(() => {
    if (archMode === "longterm" && workspaceFilter !== "all") {
      return allGroups.filter((g) => g.workspaceId === workspaceFilter);
    }
    return allGroups;
  }, [allGroups, archMode, workspaceFilter]);

  const filteredItems = React.useMemo(() => {
    return allItems.filter((item) => {
      if (archMode === "longterm" && workspaceFilter !== "all" && item.workspaceId !== workspaceFilter) {
        return false;
      }
      if (groupFilter !== "all" && item.groupId !== groupFilter) return false;
      if (tagFilter !== "all" && !item.changeTags.includes(tagFilter as ChangeTag)) return false;
      return true;
    });
  }, [allItems, archMode, groupFilter, tagFilter, workspaceFilter]);

  const renamedCount = allItems.filter((i) => i.title !== i.originalTitle).length;
  const mergedCount = allItems.filter((i) => Boolean(i.innerTabs?.length)).length;

  const availableTags: ChangeTag[] =
    archMode === "longterm"
      ? ["冗余合并", "能力补齐", "名称纠偏", "层级归并", "排序前置", "沉底归库", "保持原位"]
      : ["名称纠偏", "层级归并", "排序前置", "沉底归库", "保持原位"];

  return (
    <div className="space-y-4">
      {/* 1. 顶部标题与模式说明卡片 */}
      <section className="mp-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[20px] font-semibold tracking-tight">
                {archMode === "longterm"
                  ? "赛事总平台原型设计 · 中长期目标版（顶栏三工作台架构）"
                  : "赛事总平台原型设计 · 短期过渡版（单侧栏九组重组）"}
              </h1>
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--mp-primary-soft)",
                  color: "var(--mp-primary)",
                  borderColor: "var(--mp-primary-soft-border)",
                }}
              >
                {archMode === "longterm"
                  ? "顶栏切业务域 + 同类页面页内整合"
                  : "0 新增 / 0 删减，平滑重组线上 31 项"}
              </span>
            </div>
            <p
              className="mt-1.5 text-[13px] leading-relaxed"
              style={{ color: "var(--mp-text-secondary)" }}
            >
              {archMode === "longterm" ? (
                <>
                  将线上散落的 <strong>13 个一级菜单、26~31 个页面</strong> 按业务域解耦为顶部{" "}
                  <strong>3 大独立工作台（赛事中心 / 教务体测 / 基础管理）</strong>：办赛时左侧仅呈现{" "}
                  <strong>4 组 12 项</strong> 高频赛事流程，并将重名/割裂入口合并为页内 Tab（补齐 PC 端成绩与榜单入口）。
                </>
              ) : (
                <>
                  对标线上测试系统全部 <strong>31 项</strong> 原功能菜单（不新增也不删减），重组为{" "}
                  <strong>9 个按办赛时间线排列的业务分组</strong>，作为短期低改动成本的过渡方案。
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="mp-subtle-panel inline-flex items-center gap-1 p-1"
              title="切换查看中长期目标形态与短期过渡方案"
            >
              <button
                type="button"
                onClick={() => setArchMode("longterm")}
                className="rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors"
                style={
                  archMode === "longterm"
                    ? {
                        backgroundColor: "var(--mp-primary)",
                        color: "#ffffff",
                      }
                    : { color: "var(--mp-text-muted)" }
                }
              >
                中长期目标版
              </button>
              <button
                type="button"
                onClick={() => setArchMode("shortterm")}
                className="rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors"
                style={
                  archMode === "shortterm"
                    ? {
                        backgroundColor: "var(--mp-primary)",
                        color: "#ffffff",
                      }
                    : { color: "var(--mp-text-muted)" }
                }
              >
                短期过渡版
              </button>
            </div>

            <div className="mp-subtle-panel flex items-center gap-2.5 px-3.5 py-2">
              <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: "var(--mp-primary)" }} />
              <div className="text-[12px]">
                <div className="font-semibold" style={{ color: "var(--mp-text)" }}>
                  {currentRole.levelBadge} · {currentRole.name}
                </div>
                <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                  {archMode === "longterm"
                    ? `可见 ${visibleWorkspaces.length}/3 个工作台 · ${visibleItems.length}/${allItems.length} 项`
                    : `可见 ${visibleGroups.length} 个分组 / ${visibleItems.length} 项菜单`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 核心指标概览 */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(archMode === "longterm"
            ? [
                {
                  label: "顶栏一级工作台",
                  value: "3 大独立业务域",
                  note: "赛事中心 · 教务体测 · 基础管理（彻底解耦不串场）",
                },
                {
                  label: "办赛聚焦度提升",
                  value: "26 页 → 12 页/域",
                  note: "进入「赛事中心」后仅展示 4 组 12 个办赛核心页",
                },
                {
                  label: "冗余合并 & 能力补齐",
                  value: `${mergedCount} 处整合 · 0 单页折叠`,
                  note: "报名+名单、保单+参保、公告+审核合并；补齐 PC 榜单",
                },
                {
                  label: "多权限自适应",
                  value: `${visibleWorkspaces.length}/3 工作台可见`,
                  note: currentRole.consistencyNote,
                },
              ]
            : [
                {
                  label: "一级菜单分组",
                  value: "13 组 → 9 组",
                  note: "消除单页占一级菜单，按业务周期排序",
                },
                {
                  label: "功能叶子总数",
                  value: `${allItems.length} 项 = ${allItems.length} 项`,
                  note: "严格 1:1 映射：0 新增 / 0 删减",
                },
                {
                  label: "术语名称纠偏",
                  value: `${renamedCount} 项更名`,
                  note: "重点区分赛事管理、赛果录入与综合成绩",
                },
                {
                  label: "多权限一致性",
                  value: "5 级角色对齐",
                  note: currentRole.consistencyNote,
                },
              ]
          ).map((stat) => (
            <div key={stat.label} className="mp-subtle-panel p-3.5">
              <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                {stat.label}
              </div>
              <div className="mt-1 text-[17px] font-semibold tracking-tight">{stat.value}</div>
              <div
                className="mt-1 line-clamp-2 text-[11px]"
                style={{ color: "var(--mp-text-secondary)" }}
              >
                {stat.note}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. 中长期目标版专属：三大顶栏工作台全貌图（可点击切换或直达页面） */}
      {archMode === "longterm" && (
        <section className="mp-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LayoutGrid className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
              <h2 className="text-[14px] font-semibold">
                中长期三大工作台架构图（点击工作台切换左侧菜单，点击任意功能直达预览）
              </h2>
            </div>
            <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              当前顶栏高亮：<strong style={{ color: "var(--mp-primary)" }}>{getWorkspaceById(activeWorkspaceId).title}</strong>
            </span>
          </div>

          <div className="grid gap-3.5 lg:grid-cols-3">
            {LONGTERM_WORKSPACES.map((ws) => {
              const WsIcon = WORKSPACE_ICONS[ws.id];
              const wsGroups = getVisibleGroupsForModeAndRole("longterm", roleId, ws.id);
              const wsItemCount = wsGroups.reduce((sum, g) => sum + g.items.length, 0);
              const isSelectedWs = ws.id === activeWorkspaceId;
              const isHiddenForRole = wsItemCount === 0;

              return (
                <div
                  key={ws.id}
                  className="flex flex-col rounded-lg border p-3.5 transition-all"
                  style={{
                    backgroundColor: isHiddenForRole
                      ? "var(--mp-card-subtle)"
                      : isSelectedWs
                      ? "var(--mp-primary-soft)"
                      : "var(--mp-card-bg)",
                    borderColor: isSelectedWs && !isHiddenForRole
                      ? "var(--mp-primary)"
                      : "var(--mp-border)",
                    opacity: isHiddenForRole ? 0.65 : 1,
                  }}
                >
                  {/* 工作台卡片头 */}
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      disabled={isHiddenForRole}
                      onClick={() => setActiveWorkspaceId(ws.id)}
                      className="flex min-w-0 items-center gap-2 text-left disabled:cursor-not-allowed"
                    >
                      <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                        style={{
                          backgroundColor: isSelectedWs
                            ? "var(--mp-primary)"
                            : "var(--mp-card-subtle)",
                          color: isSelectedWs ? "#ffffff" : "var(--mp-primary)",
                        }}
                      >
                        <WsIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[14px] font-semibold">{ws.order}. {ws.title}</span>
                          {isSelectedWs && !isHiddenForRole && (
                            <span
                              className="rounded px-1.5 py-px text-[10px] font-semibold"
                              style={{
                                backgroundColor: "var(--mp-card-bg)",
                                color: "var(--mp-primary)",
                              }}
                            >
                              当前工作台
                            </span>
                          )}
                        </div>
                        <div
                          className="truncate text-[11px]"
                          style={{ color: "var(--mp-text-muted)" }}
                        >
                          {ws.subtitle}
                        </div>
                      </div>
                    </button>

                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10.5px]"
                      style={{
                        backgroundColor: "var(--mp-card-bg)",
                        color: "var(--mp-text-muted)",
                        border: "1px solid var(--mp-border)",
                      }}
                    >
                      {isHiddenForRole ? "当前权限隐藏" : `${wsGroups.length}组 · ${wsItemCount}页`}
                    </span>
                  </div>

                  <p
                    className="mt-2 text-[11.5px] leading-relaxed"
                    style={{ color: "var(--mp-text-secondary)" }}
                  >
                    {ws.description}
                  </p>

                  {/* 组与页面胶囊 */}
                  {isHiddenForRole ? (
                    <div
                      className="mt-3 flex flex-1 items-center justify-center rounded border border-dashed p-4 text-center text-[11.5px]"
                      style={{
                        borderColor: "var(--mp-border-strong)",
                        color: "var(--mp-text-muted)",
                      }}
                    >
                      在「{currentRole.name}」视角下无该域权限，顶栏自动隐藏此工作台
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {wsGroups.map(({ group, items }) => (
                        <div
                          key={group.id}
                          className="rounded-md border p-2"
                          style={{
                            backgroundColor: "var(--mp-card-bg)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold">
                            <span>{group.title}</span>
                            <span
                              className="text-[10.5px] font-normal"
                              style={{ color: "var(--mp-text-muted)" }}
                            >
                              {items.length} 页
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {items.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => navigate(`/master-platform/page/${item.id}`)}
                                className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] transition-colors hover:border-[var(--mp-primary)] hover:text-[var(--mp-primary)]"
                                style={{
                                  backgroundColor: "var(--mp-card-subtle)",
                                  borderColor: "var(--mp-border)",
                                  color: "var(--mp-text-secondary)",
                                }}
                                title={item.summary}
                              >
                                <span>{item.title}</span>
                                {item.innerTabs && (
                                  <span
                                    className="rounded px-1 text-[9.5px]"
                                    style={{
                                      backgroundColor: "var(--mp-purple-soft)",
                                      color: "var(--mp-purple)",
                                    }}
                                  >
                                    Tab
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. 权限级别快速切换与一致性对比条 */}
      <section className="mp-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
            <h2 className="text-[14px] font-semibold">
              不同权限用户体验一致性对比（点击切换工作台与左侧菜单预览）
            </h2>
          </div>
          <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
            切换角色即可实时感受顶栏工作台裁剪与左侧菜单聚焦效果
          </span>
        </div>
        <div className="grid gap-2.5 md:grid-cols-5">
          {ROLES.map((role) => {
            const active = role.id === roleId;
            const count = getVisibleItemsForModeAndRole(archMode, role.id).length;
            const wsCount = getVisibleWorkspacesForRole(role.id).length;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setRoleId(role.id)}
                className="rounded-lg border p-3 text-left transition-all"
                style={{
                  backgroundColor: active ? "var(--mp-primary-soft)" : "var(--mp-card-subtle)",
                  borderColor: active ? "var(--mp-primary)" : "var(--mp-border)",
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-mono text-[10.5px] font-semibold"
                    style={{ color: active ? "var(--mp-primary)" : "var(--mp-text-muted)" }}
                  >
                    {role.levelBadge}
                  </span>
                  <span className="font-mono text-[11px] font-semibold">
                    {archMode === "longterm"
                      ? `${wsCount}域·${count}/${allItems.length}`
                      : `${count}/${allItems.length}`}
                  </span>
                </div>
                <div className="mt-1 text-[13px] font-semibold">{role.name}</div>
                <div
                  className="mt-1 line-clamp-2 text-[11px]"
                  style={{ color: "var(--mp-text-muted)" }}
                >
                  {role.dataScope}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. 新旧菜单对照总表 */}
      <section className="mp-card overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
            <h2 className="text-[14px] font-semibold">
              {archMode === "longterm"
                ? `中长期全部 ${allItems.length} 项页面与整合清单（点击任意行进入页面定位说明）`
                : `全部 ${allItems.length} 项菜单优化对照清单（点击任意行查看页面定位说明）`}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <Filter className="h-3.5 w-3.5" style={{ color: "var(--mp-text-muted)" }} />
            {archMode === "longterm" && (
              <select
                value={workspaceFilter}
                onChange={(e) => {
                  setWorkspaceFilter(e.target.value);
                  setGroupFilter("all");
                }}
                className="rounded-md border px-2.5 py-1 text-[12px]"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderColor: "var(--mp-border-strong)",
                  color: "var(--mp-text)",
                }}
                aria-label="按工作台筛选"
              >
                <option value="all">全部 3 大工作台</option>
                {LONGTERM_WORKSPACES.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.order}. {w.title}
                  </option>
                ))}
              </select>
            )}
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="rounded-md border px-2.5 py-1 text-[12px]"
              style={{
                backgroundColor: "var(--mp-card-subtle)",
                borderColor: "var(--mp-border-strong)",
                color: "var(--mp-text)",
              }}
              aria-label="按业务分组筛选"
            >
              <option value="all">全部 {availableFilterGroups.length} 个业务分组</option>
              {availableFilterGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.order}. {g.title}
                </option>
              ))}
            </select>
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="rounded-md border px-2.5 py-1 text-[12px]"
              style={{
                backgroundColor: "var(--mp-card-subtle)",
                borderColor: "var(--mp-border-strong)",
                color: "var(--mp-text)",
              }}
              aria-label="按优化动作筛选"
            >
              <option value="all">全部优化类型</option>
              {availableTags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderBottom: "1px solid var(--mp-border)",
                  color: "var(--mp-text-muted)",
                }}
              >
                <th className="whitespace-nowrap px-4 py-2.5 font-medium">序号</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">
                  {archMode === "longterm" ? "工作台 / 分组 / 页面名" : "优化后分组 / 菜单名"}
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">原线上系统承接</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">演进类型</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">
                  当前级别（{currentRole.levelBadge.split(" · ")[0]}）
                </th>
                <th className="px-4 py-2.5 font-medium">功能定位与整合说明</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item: MenuItemDefinition) => {
                const group = allGroups.find((g) => g.id === item.groupId);
                const ws = item.workspaceId ? getWorkspaceById(item.workspaceId) : undefined;
                const roleState = item.roleAccess[roleId];
                return (
                  <tr
                    key={item.id}
                    onClick={() => navigate(`/master-platform/page/${item.id}`)}
                    className="cursor-pointer border-b transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <td
                      className="whitespace-nowrap px-4 py-2.5 font-mono text-[12px]"
                      style={{ color: "var(--mp-text-muted)" }}
                    >
                      #{String(item.order).padStart(2, "0")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="flex items-center gap-1.5 font-semibold" style={{ color: "var(--mp-primary)" }}>
                        <span>{item.title}</span>
                        {item.innerTabs && (
                          <span
                            className="rounded px-1 py-px text-[9.5px] font-medium"
                            style={{
                              backgroundColor: "var(--mp-purple-soft)",
                              color: "var(--mp-purple)",
                            }}
                          >
                            {item.innerTabs.length} Tab
                          </span>
                        )}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                        {ws ? `${ws.title} · ` : ""}
                        {group?.title}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div style={{ color: "var(--mp-text-secondary)" }}>
                        {item.originalGroup} / {item.originalTitle}
                      </div>
                      <div
                        className="font-mono text-[10.5px]"
                        style={{ color: "var(--mp-text-muted)" }}
                      >
                        {item.originalRoute}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {item.changeTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded border px-1.5 py-0.5 text-[10.5px] font-medium"
                            style={tagStyle(tag)}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {roleState.visible ? (
                        <span
                          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: "var(--mp-success-soft)",
                            color: "var(--mp-success)",
                            borderColor: "var(--mp-success-border)",
                          }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          可见
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px]"
                          style={{
                            backgroundColor: "var(--mp-card-subtle)",
                            color: "var(--mp-text-muted)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          <EyeOff className="h-3 w-3" />
                          按权限隐藏
                        </span>
                      )}
                    </td>
                    <td className="min-w-[260px] px-4 py-2.5">
                      <div className="text-[12px]" style={{ color: "var(--mp-text)" }}>
                        {item.summary}
                      </div>
                      <div className="mt-0.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                        {item.optimizationReason}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function MasterPageView() {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();
  const { roleId, setRoleId, archMode } = useMasterPlatformRole();

  const item = pageId
    ? getMenuItemByModeAndId(archMode, pageId) ?? getMenuItemById(pageId)
    : undefined;
  const currentRole = getRoleById(roleId);

  const [activeInnerTabIdx, setActiveInnerTabIdx] = React.useState(0);

  React.useEffect(() => {
    setActiveInnerTabIdx(0);
  }, [pageId]);

  if (!item) {
    return (
      <div className="mp-card p-6 text-center">
        <h1 className="text-[18px] font-semibold">未找到对应菜单页面</h1>
        <p className="mt-1.5 text-[13px]" style={{ color: "var(--mp-text-muted)" }}>
          请从左侧导航选择页面或返回架构总览。
        </p>
        <button
          type="button"
          onClick={() => navigate("/master-platform/overview")}
          className="mp-btn-primary mt-4 px-4 py-2 text-[12.5px] font-medium"
        >
          回到架构总览
        </button>
      </div>
    );
  }

  const groups = getGroupsForMode(item.workspaceId ? "longterm" : "shortterm");
  const group = groups.find((g) => g.id === item.groupId);
  const ws = item.workspaceId ? getWorkspaceById(item.workspaceId) : undefined;
  const currentAccess = item.roleAccess[roleId];
  const innerTabs = item.innerTabs ?? [];
  const activeInnerTab = innerTabs[activeInnerTabIdx] ?? innerTabs[0];

  return (
    <div className="space-y-4">
      {/* 1. 页面标题卡 */}
      <section className="mp-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {ws && (
                <span
                  className="rounded px-2 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--mp-primary)",
                    color: "#ffffff",
                  }}
                >
                  {ws.title}
                </span>
              )}
              <span
                className="rounded px-2 py-0.5 font-mono text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  color: "var(--mp-text-muted)",
                  border: "1px solid var(--mp-border)",
                }}
              >
                #{String(item.order).padStart(2, "0")} · {group?.title}
              </span>
              {item.changeTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded border px-2 py-0.5 text-[11px] font-medium"
                  style={tagStyle(tag)}
                >
                  {tag}
                </span>
              ))}
            </div>
            <h1 className="mt-2.5 text-[22px] font-semibold tracking-tight">{item.title}</h1>
            <p className="mt-1 text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
              原系统路由参考：<code className="font-mono">{item.originalRoute}</code> ·
              当前仅演示菜单与工作台架构定位，具体表单与数据表将在后续迭代接入
            </p>
          </div>

          <div
            className="mp-subtle-panel px-3.5 py-2 text-right"
            style={{
              borderColor: currentAccess.visible
                ? "var(--mp-success-border)"
                : "var(--mp-border)",
            }}
          >
            <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
              当前用户级别
            </div>
            <div className="mt-0.5 text-[12.5px] font-semibold">
              {currentRole.levelBadge} · {currentRole.name}
            </div>
          </div>
        </div>
      </section>

      {/* 2. 中长期整合页专属：页内多 Tab 整合交互体验预览 */}
      {innerTabs.length > 0 && activeInnerTab && (
        <section className="mp-card overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3"
            style={{ borderColor: "var(--mp-border)" }}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" style={{ color: "var(--mp-purple)" }} />
              <h2 className="text-[14px] font-semibold">
                中长期整合体验：页内多视角 Tab 预览（点选体验合并效果）
              </h2>
            </div>
            <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              将原本分散在多处的入口收敛为一页多视角
            </span>
          </div>

          <div className="px-5 pt-3">
            <div
              className="flex flex-wrap gap-1.5 border-b pb-3"
              style={{ borderColor: "var(--mp-border)" }}
            >
              {innerTabs.map((tab, idx) => {
                const selected = idx === activeInnerTabIdx;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setActiveInnerTabIdx(idx)}
                    className="rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                    style={
                      selected
                        ? {
                            backgroundColor: "var(--mp-primary)",
                            borderColor: "var(--mp-primary)",
                            color: "#ffffff",
                          }
                        : {
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                            color: "var(--mp-text-secondary)",
                          }
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="py-4">
              <div className="mp-subtle-panel p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[14px] font-semibold" style={{ color: "var(--mp-primary)" }}>
                    {activeInnerTab.label}
                  </div>
                  <span
                    className="rounded border px-2 py-0.5 text-[11px]"
                    style={{
                      backgroundColor: "var(--mp-purple-soft)",
                      color: "var(--mp-purple)",
                      borderColor: "var(--mp-purple-border)",
                    }}
                  >
                    {activeInnerTab.sourceHint}
                  </span>
                </div>
                <p
                  className="mt-2 text-[13px] leading-relaxed"
                  style={{ color: "var(--mp-text-secondary)" }}
                >
                  {activeInnerTab.desc}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. 页面功能简述 + 菜单优化对比 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="mp-card p-5">
          <h2 className="text-[14px] font-semibold">页面功能定位（简述）</h2>
          <p
            className="mt-2.5 text-[13.5px] leading-relaxed"
            style={{ color: "var(--mp-text-secondary)" }}
          >
            {item.summary}
          </p>
          {group && (
            <div className="mp-subtle-panel mt-4 p-3.5">
              <div className="text-[12px] font-semibold" style={{ color: "var(--mp-text)" }}>
                所属路径：
                {ws ? `${ws.title} > ` : ""}
                {group.title}（{group.subtitle}）
              </div>
              <p
                className="mt-1 text-[12px] leading-relaxed"
                style={{ color: "var(--mp-text-muted)" }}
              >
                {group.layoutRationale}
              </p>
            </div>
          )}
        </section>

        <section className="mp-card p-5">
          <h2 className="text-[14px] font-semibold">架构演进对照（优化前 → 优化后）</h2>
          <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
            <div className="mp-subtle-panel p-3">
              <div className="text-[10.5px]" style={{ color: "var(--mp-text-muted)" }}>
                优化前（线上测试系统现状）
              </div>
              <div
                className="mt-1 text-[13px] font-medium"
                style={{ color: "var(--mp-text-secondary)" }}
              >
                {item.originalGroup}
              </div>
              <div className="text-[14px] font-semibold">{item.originalTitle}</div>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0" style={{ color: "var(--mp-primary)" }} />

            <div
              className="rounded-md border p-3"
              style={{
                backgroundColor: "var(--mp-primary-soft)",
                borderColor: "var(--mp-primary-soft-border)",
              }}
            >
              <div className="text-[10.5px]" style={{ color: "var(--mp-primary)" }}>
                {ws ? `中长期目标版 · ${ws.title}` : "优化后 · 短期过渡版"}
              </div>
              <div
                className="mt-1 text-[13px] font-medium"
                style={{ color: "var(--mp-text-secondary)" }}
              >
                {group?.title}
              </div>
              <div className="text-[14px] font-semibold" style={{ color: "var(--mp-primary)" }}>
                {item.title}
              </div>
            </div>
          </div>

          <p
            className="mt-3 text-[12.5px] leading-relaxed"
            style={{ color: "var(--mp-text-secondary)" }}
          >
            <strong style={{ color: "var(--mp-text)" }}>调整依据：</strong>
            {item.optimizationReason}
          </p>
        </section>
      </div>

      {/* 4. 多权限用户体验一致性矩阵 */}
      <section className="mp-card overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div>
            <h2 className="text-[14px] font-semibold">不同权限级别用户体验一致性说明</h2>
            <p className="mt-0.5 text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              所有权限下该页面的名称、所属工作台与分组相对位置保持完全一致，仅按角色数据范围控制显隐与可操作深度（点击行可直接切换当前预览级别）
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderBottom: "1px solid var(--mp-border)",
                  color: "var(--mp-text-muted)",
                }}
              >
                <th className="whitespace-nowrap px-5 py-2.5 font-medium">权限级别</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">典型角色</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">菜单可见性</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">数据范围</th>
                <th className="px-5 py-2.5 font-medium">页面操作与一致性约束</th>
              </tr>
            </thead>
            <tbody>
              {ROLES.map((role) => {
                const detail = item.roleAccess[role.id];
                const isCurrent = role.id === roleId;
                return (
                  <tr
                    key={role.id}
                    onClick={() => setRoleId(role.id)}
                    className="cursor-pointer border-b transition-colors"
                    style={{
                      borderColor: "var(--mp-border)",
                      backgroundColor: isCurrent ? "var(--mp-primary-soft)" : undefined,
                    }}
                  >
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-[11.5px] font-semibold">
                      {role.levelBadge}
                      {isCurrent && (
                        <span
                          className="ml-2 rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white dark:text-slate-950"
                          style={{ backgroundColor: "var(--mp-primary)" }}
                        >
                          当前
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-medium">
                      <div>{role.name}</div>
                      <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                        {role.accountExample}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {detail.visible ? (
                        <span
                          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: "var(--mp-success-soft)",
                            color: "var(--mp-success)",
                            borderColor: "var(--mp-success-border)",
                          }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          可见（同域同序）
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px]"
                          style={{
                            backgroundColor: "var(--mp-card-subtle)",
                            color: "var(--mp-text-muted)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          <EyeOff className="h-3 w-3" />
                          隐藏（防越权/降噪）
                        </span>
                      )}
                    </td>
                    <td
                      className="whitespace-nowrap px-3 py-3"
                      style={{ color: "var(--mp-text-secondary)" }}
                    >
                      {detail.scope}
                    </td>
                    <td className="px-5 py-3" style={{ color: "var(--mp-text-secondary)" }}>
                      {detail.operations}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
