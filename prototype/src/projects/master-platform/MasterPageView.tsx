import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  EyeOff,
  Filter,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useMasterPlatformRole } from "./MasterRoleContext";
import {
  MENU_GROUPS,
  MENU_ITEMS,
  ROLES,
  getMenuItemById,
  getRoleById,
  getVisibleGroupsForRole,
  getVisibleItemsForRole,
  type ChangeTag,
  type MenuItemDefinition,
} from "./menuData";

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
      return {
        backgroundColor: "var(--mp-purple-soft)",
        color: "var(--mp-purple)",
        borderColor: "var(--mp-purple-border)",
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
  const { roleId, setRoleId } = useMasterPlatformRole();
  const currentRole = getRoleById(roleId);
  const visibleGroups = getVisibleGroupsForRole(roleId);
  const visibleItems = getVisibleItemsForRole(roleId);

  const [groupFilter, setGroupFilter] = React.useState<string>("all");
  const [tagFilter, setTagFilter] = React.useState<string>("all");

  const filteredItems = React.useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      if (groupFilter !== "all" && item.groupId !== groupFilter) return false;
      if (tagFilter !== "all" && !item.changeTags.includes(tagFilter as ChangeTag)) return false;
      return true;
    });
  }, [groupFilter, tagFilter]);

  const renamedCount = MENU_ITEMS.filter((i) => i.title !== i.originalTitle).length;

  return (
    <div className="space-y-4">
      {/* 顶部标题卡片 */}
      <section className="mp-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[20px] font-semibold tracking-tight">
                赛事总平台原型设计 · 菜单结构与权限一致性总览
              </h1>
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--mp-primary-soft)",
                  color: "var(--mp-primary)",
                  borderColor: "var(--mp-primary-soft-border)",
                }}
              >
                当前仅梳理菜单架构 · 暂不搭建业务功能
              </span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--mp-text-secondary)" }}>
              对标线上测试系统全部 <strong>31 项</strong> 原功能菜单（不新增也不删减），从原 12 个分散一级菜单重组为{" "}
              <strong>9 个按办赛时间线排列的业务分组</strong>，并保证从全国总控到学校教师 5 级权限下的菜单命名、层级与排序完全一致。
            </p>
          </div>

          <div
            className="mp-subtle-panel flex items-center gap-2.5 px-3.5 py-2"
            title="可在右上角顶栏或下方卡片随时切换角色"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: "var(--mp-primary)" }} />
            <div className="text-[12px]">
              <div className="font-semibold" style={{ color: "var(--mp-text)" }}>
                当前级别：{currentRole.levelBadge} · {currentRole.name}
              </div>
              <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                可见 {visibleGroups.length} 个分组 / {visibleItems.length} 项菜单（共 31 项）
              </div>
            </div>
          </div>
        </div>

        {/* 核心指标概览 */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "一级菜单分组", value: "12 组 → 9 组", note: "消除单页占一级菜单，按业务周期排序" },
            { label: "功能叶子总数", value: `${MENU_ITEMS.length} 项 = ${MENU_ITEMS.length} 项`, note: "严格 1:1 映射：0 新增 / 0 删减" },
            { label: "术语名称纠偏", value: `${renamedCount} 项更名`, note: "重点区分赛事管理、赛果录入与综合成绩" },
            { label: "多权限一致性", value: "5 级角色对齐", note: currentRole.consistencyNote },
          ].map((stat) => (
            <div key={stat.label} className="mp-subtle-panel p-3.5">
              <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                {stat.label}
              </div>
              <div className="mt-1 text-[17px] font-semibold tracking-tight">{stat.value}</div>
              <div className="mt-1 line-clamp-2 text-[11px]" style={{ color: "var(--mp-text-secondary)" }}>
                {stat.note}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 权限级别快速切换与一致性对比条 */}
      <section className="mp-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
            <h2 className="text-[14px] font-semibold">不同权限用户体验一致性对比（点击切换左侧菜单预览）</h2>
          </div>
          <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
            默认按最高权限（L1）展示全量菜单
          </span>
        </div>
        <div className="grid gap-2.5 md:grid-cols-5">
          {ROLES.map((role) => {
            const active = role.id === roleId;
            const count = getVisibleItemsForRole(role.id).length;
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
                  <span className="font-mono text-[11px] font-semibold">{count}/31</span>
                </div>
                <div className="mt-1 text-[13px] font-semibold">{role.name}</div>
                <div className="mt-1 line-clamp-2 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                  {role.dataScope}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 31 项新旧菜单 1:1 对照总表 */}
      <section className="mp-card overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
            <h2 className="text-[14px] font-semibold">
              全部 31 项菜单优化对照清单（点击任意行查看页面定位说明）
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <Filter className="h-3.5 w-3.5" style={{ color: "var(--mp-text-muted)" }} />
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="rounded-md border px-2.5 py-1 text-[12px]"
              style={{
                backgroundColor: "var(--mp-card-subtle)",
                borderColor: "var(--mp-border-strong)",
                color: "var(--mp-text)",
              }}
              aria-label="按优化后一级分组筛选"
            >
              <option value="all">全部 9 个一级分组</option>
              {MENU_GROUPS.map((g) => (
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
              {(["名称纠偏", "层级归并", "排序前置", "沉底归库", "保持原位"] as ChangeTag[]).map(
                (t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                )
              )}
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
                <th className="whitespace-nowrap px-4 py-2.5 font-medium">新序号</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">优化后分组 / 菜单名</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">原系统位置（优化前）</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">优化类型</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">当前级别（{currentRole.levelBadge.split(" · ")[0]}）</th>
                <th className="px-4 py-2.5 font-medium">功能简述与调整说明</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item: MenuItemDefinition) => {
                const group = MENU_GROUPS.find((g) => g.id === item.groupId);
                const roleState = item.roleAccess[roleId];
                return (
                  <tr
                    key={item.id}
                    onClick={() => navigate(`/master-platform/page/${item.id}`)}
                    className="cursor-pointer border-b transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                      #{String(item.order).padStart(2, "0")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="font-semibold" style={{ color: "var(--mp-primary)" }}>
                        {item.title}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                        {group?.order}. {group?.title}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div style={{ color: "var(--mp-text-secondary)" }}>
                        {item.originalGroup} / {item.originalTitle}
                      </div>
                      <div className="font-mono text-[10.5px]" style={{ color: "var(--mp-text-muted)" }}>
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
  const { roleId, setRoleId } = useMasterPlatformRole();

  const item = pageId ? getMenuItemById(pageId) : undefined;
  const currentRole = getRoleById(roleId);

  if (!item) {
    return (
      <div className="mp-card p-6 text-center">
        <h1 className="text-[18px] font-semibold">未找到对应菜单页面</h1>
        <p className="mt-1.5 text-[13px]" style={{ color: "var(--mp-text-muted)" }}>
          请从左侧导航选择页面或返回菜单结构总览。
        </p>
        <button
          type="button"
          onClick={() => navigate("/master-platform/overview")}
          className="mp-btn-primary mt-4 px-4 py-2 text-[12.5px] font-medium"
        >
          回到总览对照
        </button>
      </div>
    );
  }

  const group = MENU_GROUPS.find((g) => g.id === item.groupId);
  const currentAccess = item.roleAccess[roleId];

  return (
    <div className="space-y-4">
      {/* 1. 页面标题卡（仅标题、位置标识与功能简述，不做业务功能） */}
      <section className="mp-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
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
              当前仅梳理菜单定位与权限结构，具体表单与列表功能将在后续迭代中陆续接入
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

      {/* 2. 页面功能简述 + 菜单优化对比 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="mp-card p-5">
          <h2 className="text-[14px] font-semibold">页面功能定位（简述）</h2>
          <p className="mt-2.5 text-[13.5px] leading-relaxed" style={{ color: "var(--mp-text-secondary)" }}>
            {item.summary}
          </p>
          {group && (
            <div className="mp-subtle-panel mt-4 p-3.5">
              <div className="text-[12px] font-semibold" style={{ color: "var(--mp-text)" }}>
                所属一级分组：{group.order}. {group.title}（{group.subtitle}）
              </div>
              <p className="mt-1 text-[12px] leading-relaxed" style={{ color: "var(--mp-text-muted)" }}>
                {group.layoutRationale}
              </p>
            </div>
          )}
        </section>

        <section className="mp-card p-5">
          <h2 className="text-[14px] font-semibold">菜单优化结果（名称 / 层级 / 排序）</h2>
          <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
            <div className="mp-subtle-panel p-3">
              <div className="text-[10.5px]" style={{ color: "var(--mp-text-muted)" }}>
                优化前（测试系统现状）
              </div>
              <div className="mt-1 text-[13px] font-medium" style={{ color: "var(--mp-text-secondary)" }}>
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
                优化后（总平台标准菜单）
              </div>
              <div className="mt-1 text-[13px] font-medium" style={{ color: "var(--mp-text-secondary)" }}>
                {group?.order}. {group?.title}
              </div>
              <div className="text-[14px] font-semibold" style={{ color: "var(--mp-primary)" }}>
                {item.title}
              </div>
            </div>
          </div>

          <p className="mt-3 text-[12.5px] leading-relaxed" style={{ color: "var(--mp-text-secondary)" }}>
            <strong style={{ color: "var(--mp-text)" }}>调整依据：</strong>
            {item.optimizationReason}
          </p>
        </section>
      </div>

      {/* 3. 多权限用户体验一致性矩阵 */}
      <section className="mp-card overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div>
            <h2 className="text-[14px] font-semibold">不同权限级别用户体验一致性说明</h2>
            <p className="mt-0.5 text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              所有权限下该页面的名称、所属分组与相对位置保持完全一致，仅按角色数据范围控制显隐与可操作深度（点击行可直接切换当前预览级别）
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
                          可见（同组同序）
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
                    <td className="whitespace-nowrap px-3 py-3" style={{ color: "var(--mp-text-secondary)" }}>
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
