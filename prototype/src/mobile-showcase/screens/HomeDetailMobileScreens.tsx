import * as React from "react";
import {
  BarChart3,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Search,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import { stages, type Entry, type MatchItem } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  getJerseyColor,
  getMatchExecution,
  getMergedMatches,
  getRosterForEntry,
  usePrototypeState,
  type JerseyColorKey,
  type JerseyColorMeta,
} from "@/lib/prototypeStore";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  setSelectedMobileDataTarget,
  setSelectedMobileMatchesTarget,
  setSelectedMobileTeamId,
  setSelectedMobileTeamsDisciplineId,
  useSelectedMobileTeamId,
  useSelectedMobileTeamsDisciplineId,
} from "../mobileSelection";
import type { MobileScreenContext, MobileScreenDef } from "../types";

const SHIELD_COLOR_KEYS: JerseyColorKey[] = [
  "red",
  "blue",
  "green",
  "orange",
  "purple",
  "yellow",
  "black",
  "white",
];

/** 推导球队盾牌颜色：优先采用比赛录入中手动设置过的球衣色，否则按比赛球衣色盘稳定映射 */
function resolveTeamJersey(
  entry: Entry,
  teamIndexInDiscipline: number,
  allMatches: MatchItem[]
): JerseyColorMeta {
  for (const m of allMatches) {
    if (m.disciplineId !== entry.disciplineId) continue;
    if (m.home !== entry.shortName && m.away !== entry.shortName) continue;
    const exec = getMatchExecution(m.id);
    if (m.home === entry.shortName && exec.homeJersey && exec.homeJersey !== "red") {
      return getJerseyColor(exec.homeJersey, "red");
    }
    if (m.away === entry.shortName && exec.awayJersey && exec.awayJersey !== "blue") {
      return getJerseyColor(exec.awayJersey, "blue");
    }
  }
  const fallbackKey =
    SHIELD_COLOR_KEYS[Math.max(0, teamIndexInDiscipline) % SHIELD_COLOR_KEYS.length];
  return getJerseyColor(fallbackKey, "red");
}

function TeamShieldBadge({
  jersey,
  size = "sm",
}: {
  jersey: JerseyColorMeta;
  size?: "sm" | "md";
}) {
  const dim = size === "md" ? 40 : 32;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: dim, height: dim }}
    >
      <svg
        viewBox="0 0 36 40"
        className="h-full w-full drop-shadow-2xs"
        aria-hidden="true"
      >
        <path
          d="M18 2L32 7V18.5C32 27.6 26.1 34.8 18 38C9.9 34.8 4 27.6 4 18.5V7L18 2Z"
          fill={jersey.hex}
          stroke={jersey.borderHex}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M18 3.2L31 7.8V18.5C31 27 25.5 33.8 18 36.8V3.2Z"
          fill="#FFFFFF"
          fillOpacity="0.1"
        />
        <path
          d="M18 5.2L29 9.1V18.5C29 25.8 24.3 31.8 18 34.7C11.7 31.8 7 25.8 7 18.5V9.1L18 5.2Z"
          fill="none"
          stroke={jersey.textHex}
          strokeOpacity="0.24"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** F-01A 赛事设项：精简展示全部设项及阶段设置，底部提供看比赛 / 看赛况直达入口 */
function HomeDisciplinesMobileScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments } = useDrawState();

  const allRealMatches = React.useMemo(
    () =>
      getMergedMatches()
        .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
        .filter((m) => m.status !== "locked"),
    [assignments]
  );

  return (
    <PhoneViewport
      platform="app"
      title="赛事设项"
      canBack
      onBack={() => ctx.goBack("F-01")}
    >
      <div className="space-y-3 p-3.5">
        {disciplines.map((d) => {
          const dMatches = allRealMatches.filter((m) => m.disciplineId === d.id);
          const dFinished = dMatches.filter(
            (m) => getMatchExecution(m.id).state === "FINISHED"
          ).length;
          const dStages = stages
            .filter((s) => s.disciplineId === d.id)
            .sort((a, b) => a.seq - b.seq);

          const statusMeta =
            dMatches.length === 0
              ? { label: "待编排", cls: "bg-[var(--m-subtle)] text-[var(--m-fg-muted)]" }
              : dFinished === dMatches.length
                ? { label: "已完赛", cls: "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]" }
                : { label: "进行中", cls: "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]" };

          return (
            <div
              key={d.id}
              className="overflow-hidden rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)]"
            >
              {/* 1. 设项头部 */}
              <div className="flex items-start justify-between gap-2 px-3.5 pt-3.5 pb-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-[var(--m-brand-text)]" />
                    <span className="truncate text-[13.5px] font-bold text-[var(--m-fg)]">
                      {d.name}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--m-fg-muted)]">
                    {d.format} · {d.gender} · {d.rules.matchDuration.periods}×
                    {d.rules.matchDuration.periodMinutes}′
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMeta.cls}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              {/* 2. 阶段设置（纯展示，简洁紧凑） */}
              <div className="space-y-1.5 px-3.5 pb-3">
                {dStages.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--m-border)] px-3 py-2 text-center text-[11px] text-[var(--m-fg-faint)]">
                    暂未配置阶段
                  </div>
                ) : (
                  dStages.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl bg-[var(--m-canvas)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-semibold text-[var(--m-fg)]">
                          阶段{s.seq} · {s.name}
                        </span>
                        <span className="shrink-0 rounded bg-[var(--m-subtle)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--m-fg-muted)]">
                          {s.format}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10.5px] leading-snug text-[var(--m-fg-muted)]">
                        {s.config}
                        {s.advance ? ` · 晋级 ${s.advance}` : ""}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* 3. 底部直达链接：看比赛 / 看赛况 */}
              <div className="grid grid-cols-2 divide-x divide-[var(--m-border-subtle)] border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)]/60">
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => {
                    setSelectedMobileMatchesTarget(d.id, "byDay");
                    ctx.navigate("F-02", "tab");
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 text-[11.5px] font-semibold text-[var(--m-fg)] transition-colors active:bg-[var(--m-subtle)]"
                >
                  <CalendarRange className="h-3.5 w-3.5 text-[var(--m-brand-text)]" />
                  <span>看比赛</span>
                </button>
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => {
                    setSelectedMobileDataTarget(d.id, "stage");
                    ctx.navigate("F-03", "tab");
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 text-[11.5px] font-semibold text-[var(--m-brand-text)] transition-colors active:bg-[var(--m-subtle)]"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>看赛况</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </PhoneViewport>
  );
}

/** F-01B 球队与运动员：设项下拉抽屉统一筛选 + 盾牌球队徽标 */
function HomeTeamsMobileScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines, entries } = usePrototypeState();
  const { assignments } = useDrawState();
  const externalDisciplineId = useSelectedMobileTeamsDisciplineId();

  const [selectedDisciplineId, setSelectedDisciplineId] = React.useState<string>(
    externalDisciplineId || "all"
  );
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    setSelectedDisciplineId(externalDisciplineId || "all");
  }, [externalDisciplineId]);

  const allRealMatches = React.useMemo(
    () =>
      getMergedMatches()
        .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
        .filter((m) => m.status !== "locked"),
    [assignments]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const entryIndexMap = React.useMemo(() => {
    const map = new Map<string, number>();
    disciplines.forEach((d) => {
      entries
        .filter((e) => e.disciplineId === d.id)
        .forEach((e, idx) => map.set(e.id, idx));
    });
    return map;
  }, [disciplines, entries]);

  const disciplineGroups = React.useMemo(() => {
    const visibleDisciplines =
      selectedDisciplineId === "all"
        ? disciplines
        : disciplines.filter((d) => d.id === selectedDisciplineId);

    return visibleDisciplines
      .map((d) => {
        const dEntries = entries.filter((e) => e.disciplineId === d.id);
        const filteredEntries = dEntries.filter((e) => {
          if (!normalizedQuery) return true;
          const roster = getRosterForEntry(e);
          const hitTeam =
            e.className.toLowerCase().includes(normalizedQuery) ||
            e.shortName.toLowerCase().includes(normalizedQuery) ||
            e.leader.toLowerCase().includes(normalizedQuery) ||
            e.coach.toLowerCase().includes(normalizedQuery);
          const hitPlayer = roster.some(
            (p) =>
              p.name.toLowerCase().includes(normalizedQuery) ||
              String(p.number) === normalizedQuery
          );
          return hitTeam || hitPlayer;
        });

        const totalPlayers = filteredEntries.reduce(
          (sum, e) =>
            sum + getRosterForEntry(e).filter((s) => s.status !== "已驳回").length,
          0
        );

        return {
          discipline: d,
          entries: filteredEntries,
          totalPlayers,
        };
      })
      .filter((g) => g.entries.length > 0);
  }, [disciplines, entries, selectedDisciplineId, normalizedQuery]);

  const totalShownTeams = disciplineGroups.reduce((s, g) => s + g.entries.length, 0);
  const totalShownPlayers = disciplineGroups.reduce((s, g) => s + g.totalPlayers, 0);

  const currentDisciplineLabel =
    selectedDisciplineId === "all"
      ? `全部设项 (${entries.length}队)`
      : disciplines.find((d) => d.id === selectedDisciplineId)?.name ?? "全部设项";

  return (
    <PhoneViewport
      platform="app"
      title="球队与运动员"
      canBack
      onBack={() => ctx.goBack("F-01")}
    >
      <div className="space-y-3 p-3.5">
        {/* 第 1 行：设项下拉触发（与其他页面统一完整设项名称）+ 统计摘要 */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-hotspot="true"
            onClick={() => setShowDisciplineSheet(true)}
            className="flex min-w-0 max-w-[235px] items-center gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-1.5 text-left text-[12px] font-semibold text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
          >
            <span className="truncate">{currentDisciplineLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--m-fg-muted)]" />
          </button>

          <span className="shrink-0 text-[10.5px] text-[var(--m-fg-muted)]">
            {totalShownTeams} 队 · {totalShownPlayers} 人
          </span>
        </div>

        {/* 搜索栏 */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--m-fg-faint)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索球队、领队、教练或球员"
            className="w-full rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] py-2 pl-8 pr-8 text-[12px] text-[var(--m-fg)] placeholder:text-[var(--m-fg-faint)] focus:border-[var(--m-brand)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="清除搜索"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--m-fg-muted)] active:bg-[var(--m-subtle)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 球队列表（全部设项下按设项名分组） */}
        {disciplineGroups.length === 0 ? (
          <div className="space-y-2.5 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-6 text-center">
            <div className="text-[12.5px] font-semibold text-[var(--m-fg)]">
              未找到匹配的球队或球员
            </div>
            <div className="text-[11px] text-[var(--m-fg-muted)]">
              可更换关键词或切换设项查看全部参赛球队
            </div>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedDisciplineId("all");
                setSelectedMobileTeamsDisciplineId("all");
              }}
              className="rounded-xl bg-[var(--m-brand-soft)] px-4 py-1.5 text-[11.5px] font-semibold text-[var(--m-brand-text)]"
            >
              重置筛选
            </button>
          </div>
        ) : (
          disciplineGroups.map((group) => (
            <div key={group.discipline.id} className="space-y-2">
              {selectedDisciplineId === "all" && (
                <div className="flex items-center justify-between px-0.5">
                  <span className="truncate text-[12px] font-bold text-[var(--m-fg)]">
                    {group.discipline.name}
                  </span>
                  <span className="shrink-0 text-[10.5px] text-[var(--m-fg-muted)]">
                    {group.entries.length} 队
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                {group.entries.map((entry) => {
                  const roster = getRosterForEntry(entry);
                  const activeCount = roster.filter((s) => s.status !== "已驳回").length;
                  const jersey = resolveTeamJersey(
                    entry,
                    entryIndexMap.get(entry.id) ?? 0,
                    allRealMatches
                  );

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      data-hotspot="true"
                      onClick={() => {
                        setSelectedMobileTeamId(entry.id);
                        ctx.navigate("F-01C", "push");
                      }}
                      className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-left transition-colors active:bg-[var(--m-subtle)]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <TeamShieldBadge
                          jersey={jersey}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[12.5px] font-semibold text-[var(--m-fg)]">
                              {entry.className}
                            </span>
                            {entry.seed && (
                              <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--m-amber-text)]">
                                种子 #{entry.seed}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-[var(--m-fg-muted)]">
                            领队：{entry.leader} · 教练：{entry.coach}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-[var(--m-fg-muted)]">
                          {activeCount} 人
                        </span>
                        <ChevronRight className="h-4 w-4 text-[var(--m-fg-faint)]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* 设项选择底部抽屉 */}
      <MobileBottomSheet
        open={showDisciplineSheet}
        onClose={() => setShowDisciplineSheet(false)}
        title="选择设项"
      >
        <div className="space-y-2 text-[12.5px]">
          <button
            type="button"
            onClick={() => {
              setSelectedDisciplineId("all");
              setSelectedMobileTeamsDisciplineId("all");
              setShowDisciplineSheet(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
              selectedDisciplineId === "all"
                ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
            }`}
          >
            <div>
              <div className="font-semibold">全部设项</div>
              <div className="mt-0.5 text-[10.5px] opacity-80">
                共 {entries.length} 支球队
              </div>
            </div>
            {selectedDisciplineId === "all" && <Check className="h-4 w-4 shrink-0" />}
          </button>

          {disciplines.map((d) => {
            const dEntries = entries.filter((e) => e.disciplineId === d.id);
            const dPlayers = dEntries.reduce(
              (sum, e) =>
                sum + getRosterForEntry(e).filter((s) => s.status !== "已驳回").length,
              0
            );
            const active = selectedDisciplineId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelectedDisciplineId(d.id);
                  setSelectedMobileTeamsDisciplineId(d.id);
                  setShowDisciplineSheet(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                  active
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="truncate font-semibold">{d.name}</div>
                  <div className="mt-0.5 text-[10.5px] opacity-80">
                    {dEntries.length} 队 · {dPlayers} 名球员
                  </div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>
    </PhoneViewport>
  );
}

/** F-01C 球队阵容：盾牌徽标 + 简洁领队教练 + 极简运动员名单（无学号/保险/底部入口） */
function HomeTeamDetailMobileScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines, entries } = usePrototypeState();
  const { assignments } = useDrawState();
  const teamId = useSelectedMobileTeamId();

  const entry = entries.find((e) => e.id === teamId) ?? entries[0];
  const discipline = disciplines.find((d) => d.id === entry?.disciplineId);

  const allRealMatches = React.useMemo(
    () =>
      getMergedMatches()
        .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
        .filter((m) => m.status !== "locked"),
    [assignments]
  );

  const teamIndexInDiscipline = React.useMemo(() => {
    if (!entry) return 0;
    const list = entries.filter((e) => e.disciplineId === entry.disciplineId);
    return Math.max(0, list.findIndex((e) => e.id === entry.id));
  }, [entries, entry]);

  const roster = React.useMemo(() => {
    if (!entry) return [];
    return [...getRosterForEntry(entry)].sort((a, b) => a.number - b.number);
  }, [entry]);

  const activePlayers = roster.filter((s) => s.status !== "已驳回");
  const pendingCount = roster.filter((s) => s.status === "待审核").length;

  const posCounts = {
    门将: activePlayers.filter((s) => s.position === "门将").length,
    后卫: activePlayers.filter((s) => s.position === "后卫").length,
    中场: activePlayers.filter((s) => s.position === "中场").length,
    前锋: activePlayers.filter((s) => s.position === "前锋").length,
  };

  if (!entry) {
    return (
      <PhoneViewport
        platform="app"
        title="球队阵容"
        canBack
        onBack={() => ctx.goBack("F-01B")}
      >
        <div className="p-6 text-center text-[12px] text-[var(--m-fg-muted)]">
          暂无球队数据
        </div>
      </PhoneViewport>
    );
  }

  const jersey = resolveTeamJersey(entry, teamIndexInDiscipline, allRealMatches);
  const isLocked = entry.rosterStatus === "locked";

  return (
    <PhoneViewport
      platform="app"
      title="球队阵容"
      canBack
      onBack={() => ctx.goBack("F-01B")}
    >
      <div className="space-y-3 p-3.5">
        {/* 球队概览头卡 */}
        <div className="space-y-2.5 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <TeamShieldBadge
                jersey={jersey}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[14.5px] font-bold text-[var(--m-fg)]">
                    {entry.className}
                  </span>
                  {entry.seed && (
                    <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--m-amber-text)]">
                      种子 #{entry.seed}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[var(--m-fg-muted)]">
                  {discipline?.name ?? entry.grade}
                </div>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                isLocked
                  ? "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                  : "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
              }`}
            >
              {isLocked ? "已锁班" : "审核中"}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[10px]">
            {(["门将", "后卫", "中场", "前锋"] as const).map((pos) => (
              <span
                key={pos}
                className="rounded-lg bg-[var(--m-canvas)] px-2 py-1 text-[var(--m-fg-muted)]"
              >
                {pos} {posCounts[pos]}
              </span>
            ))}
          </div>
        </div>

        {/* 领队与教练信息（无重复文案） */}
        <div className="grid grid-cols-2 divide-x divide-[var(--m-border-subtle)] rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] py-2.5">
          <div className="px-3">
            <div className="flex items-center gap-1 text-[10.5px] text-[var(--m-fg-muted)]">
              <UserCheck className="h-3.5 w-3.5 text-[var(--m-brand-text)]" />
              <span>领队</span>
            </div>
            <div className="mt-1 truncate text-[13px] font-bold text-[var(--m-fg)]">
              {entry.leader}
            </div>
          </div>
          <div className="px-3">
            <div className="flex items-center gap-1 text-[10.5px] text-[var(--m-fg-muted)]">
              <ClipboardCheck className="h-3.5 w-3.5 text-[var(--m-brand-text)]" />
              <span>教练</span>
            </div>
            <div className="mt-1 truncate text-[13px] font-bold text-[var(--m-fg)]">
              {entry.coach}
            </div>
          </div>
        </div>

        {/* 运动员列表（精简展示：号 + 姓名 + 队长 + 位置） */}
        <div className="rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
              运动员名单（{activePlayers.length} 人）
            </span>
            {pendingCount > 0 && (
              <span className="text-[10.5px] text-[var(--m-amber-text)]">
                待审核 {pendingCount}
              </span>
            )}
          </div>

          <div className="divide-y divide-[var(--m-border-subtle)]">
            {roster.map((player) => {
              const rejected = player.status === "已驳回";
              const isGk = player.position === "门将";
              const numBadgeCls = rejected
                ? "bg-[var(--m-subtle)] text-[var(--m-fg-faint)]"
                : isGk
                  ? "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                  : "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]";

              return (
                <div
                  key={player.id}
                  className={`flex items-center justify-between gap-2.5 py-2 first:pt-1 last:pb-1 ${
                    rejected ? "opacity-55" : ""
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11.5px] font-bold ${numBadgeCls}`}
                    >
                      {player.number}
                    </div>
                    <span className="truncate text-[12.5px] font-semibold text-[var(--m-fg)]">
                      {player.name}
                    </span>
                    {player.captain && (
                      <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--m-amber-text)]">
                        队长
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded bg-[var(--m-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                      {player.position}
                    </span>
                    {player.status === "待审核" && (
                      <span className="rounded-full bg-[var(--m-amber-soft)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--m-amber-text)]">
                        待审
                      </span>
                    )}
                    {player.status === "已驳回" && (
                      <span className="rounded-full bg-[var(--m-rose-soft)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--m-rose-text)]">
                        已驳回
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </PhoneViewport>
  );
}

export const homeDetailMobileScreens: MobileScreenDef[] = [
  {
    id: "F-01A",
    code: "F-01A",
    flowId: "flow-home-drilldown",
    platform: "app",
    title: "赛事设项",
    shortDesc: "点击首页「设项」进入 · 精简设项与阶段配置、直达看比赛与看赛况",
    render: (ctx) => <HomeDisciplinesMobileScreen ctx={ctx} />,
    spec: {
      goal: "承载首页「设项」统计卡钻取：精简总览全部设项的赛制与阶段设置，去除首页已汇总的冗余统计，仅保留「看比赛 / 看赛况」直达入口。",
      pcCounterpart: "赛事概览 · 设项总览 & 阶段编排",
      mobileOptimization: [
        "每张设项卡精简为三层：顶部设项名称与状态标 → 中间阶段设置列表（仅展示阶段名、赛制、核心配置与晋级去向） → 底部「看比赛 / 看赛况」双直达按钮。",
        "去除页面顶部全赛统计条、球队/锁班计数和阶段内冗余子链接，降低阅读负担。",
      ],
      phaseEvolution: [
        "在 PC 端调整设项配置或赛程完赛后，设项状态标与阶段设置实时同步。",
      ],
      entryAndCarrier: [
        "由 F-01 首页点击「设项」统计卡向左侧滑推入，支持二级返回 F-01。",
      ],
      interactions: [
        {
          trigger: "点击「看比赛」",
          action: "携带设项 ID 切换至 F-02 比赛 Tab 并自动筛选该设项",
          transition: "tab",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛（该设项）",
        },
        {
          trigger: "点击「看赛况」",
          action: "携带设项 ID 切换至 F-03 数据 Tab 并定位该设项赛况",
          transition: "tab",
          targetScreenId: "F-03",
          targetLabel: "F-03 数据（该设项）",
        },
      ],
      dataRules: [
        "设项规格与单节时长读取自 prototypeStore.disciplines；阶段明细读取自 stages（按 seq 升序）。",
      ],
      edgeCases: [
        "尚未配置阶段的设项展示「暂未配置阶段」占位提示，仍保留「看比赛 / 看赛况」入口。",
      ],
    },
  },
  {
    id: "F-01B",
    code: "F-01B",
    flowId: "flow-home-drilldown",
    platform: "app",
    title: "球队与运动员",
    shortDesc: "点击首页「球队/运动员」进入 · 设项下拉抽屉（完整设项名）+ 盾牌球队徽标",
    render: (ctx) => <HomeTeamsMobileScreen ctx={ctx} />,
    spec: {
      goal: "承载首页「球队/运动员」统计卡钻取：采用全端统一的设项下拉抽屉筛选完整设项名称，展示分设项球队（足球盾牌徽标）与领队/教练摘要。",
      pcCounterpart: "报名与花名册（RegistrationPage.tsx）",
      mobileOptimization: [
        "与 F-02 比赛 / F-03 数据完全统一，采用「长设项下拉触发 + 底部抽屉」展示完整设项名称，避免短标签截断或开发难以映射设项名。",
        "球队徽标采用纯足球盾牌造型（不带简短文字），配色复用比赛录入时主客队球衣色板（JERSEY_COLORS），并与赛中调整过的球衣颜色联动。",
      ],
      phaseEvolution: [
        "在比赛录入调整主客队球衣颜色后，此处球队盾牌色同步反映。",
      ],
      entryAndCarrier: [
        "由 F-01 首页点击「球队/运动员」统计卡向左侧滑推入，返回 F-01。",
      ],
      interactions: [
        {
          trigger: "点击设项下拉条",
          action: "弹出「选择设项」底部抽屉，展示全部完整设项名称供切换筛选",
          transition: "modal",
          targetLabel: "底部抽屉：选择设项",
        },
        {
          trigger: "点击任意球队卡片",
          action: "记录 teamId 并向左滑入 F-01C 查看该球队领队/教练与运动员名单",
          transition: "push",
          targetScreenId: "F-01C",
          targetLabel: "F-01C 球队阵容",
        },
      ],
      dataRules: [
        "球队列表与领队/教练字段读取自 prototypeStore.entries；各队有效人数过滤掉已驳回球员。",
      ],
      edgeCases: [
        "选中单个设项时自动隐藏列表内重复的设项分组标题；搜索无结果时提供「重置筛选」。",
      ],
    },
  },
  {
    id: "F-01C",
    code: "F-01C",
    flowId: "flow-home-drilldown",
    platform: "app",
    title: "球队阵容",
    shortDesc: "点击球队进入 · 盾牌徽标 + 简洁领队/教练 + 运动员（号/姓名/队长/位置）",
    render: (ctx) => <HomeTeamDetailMobileScreen ctx={ctx} />,
    spec: {
      goal: "清晰展示单支球队的阵容核心信息：盾牌队徽、位置人数、领队与教练姓名，以及极简可读的运动员名单。",
      pcCounterpart: "报名与花名册抽屉（球队详情）",
      mobileOptimization: [
        "去除学号、保险状态、报名来源等后台字段及「班级领队 / 带队教练 / 已通过」等重复文案，仅保留现场最关心的号、名、队长、位置。",
        "去除底部跳转比赛与数据的多余入口，专注信息浏览，左上角返回球队列表。",
      ],
      phaseEvolution: [
        "名单成员与球衣配色实时读取自 prototypeStore。",
      ],
      entryAndCarrier: [
        "由 F-01B 球队与运动员列表点击任意球队卡片推入，左上角返回 F-01B。",
      ],
      interactions: [
        {
          trigger: "点击左上角「‹」",
          action: "返回 F-01B 球队与运动员列表",
          transition: "pop",
          targetScreenId: "F-01B",
          targetLabel: "F-01B 球队与运动员",
        },
      ],
      dataRules: [
        "球员列表按球衣号升序排列；标题统计不含「已驳回」球员。",
      ],
      edgeCases: [
        "门将球衣号采用琥珀浅底区分；「待审 / 已驳回」成员仍保留轻状态标记提示。",
      ],
    },
  },
];
