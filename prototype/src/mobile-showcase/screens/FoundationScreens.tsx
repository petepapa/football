import * as React from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarRange,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  GitBranch,
  Globe,
  Lock,
  MapPin,
  Minus,
  Moon,
  Plus,
  ScanLine,
  ShieldAlert,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { competition, season } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  formatEventTime,
  formatMatchEventLabel,
  getMatchExecution,
  getMergedMatches,
  submitMatchResult,
  toggleMatchCheckIn,
  usePrototypeState,
  type MatchEventItem,
} from "@/lib/prototypeStore";
import { getWeekdayLabel } from "@/lib/scheduleEngine";
import { toast } from "@/lib/toast";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  setSelectedMobileMatchId,
  useSelectedMobileMatchId,
} from "../mobileSelection";
import type { MobileScreenContext, MobileScreenDef } from "../types";

/** F-01 首页：直连 PC prototypeStore 实时数据 */
function HomeFoundationScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines, entries, closedDisciplineIds } = usePrototypeState();
  const { drawnStages } = useDrawState();

  const allMatches = getMergedMatches().filter((m) => m.status !== "locked");
  const scheduledMatches = allMatches.filter((m) => m.date && m.time && m.venue);
  const unscheduledCount = allMatches.length - scheduledMatches.length;
  const finishedMatches = allMatches.filter(
    (m) => getMatchExecution(m.id).state === "FINISHED"
  );
  const pendingScoreMatches = scheduledMatches.filter(
    (m) => getMatchExecution(m.id).state !== "FINISHED"
  );
  const lockedEntries = entries.filter((e) => e.rosterStatus === "locked").length;
  const unlockedEntries = entries.length - lockedEntries;
  const totalPlayers = entries.reduce((sum, e) => sum + e.rosterCount, 0);

  const readyToCloseDisciplines = disciplines.filter((d) => {
    const dm = allMatches.filter((m) => m.disciplineId === d.id);
    const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
    return dm.length > 0 && df === dm.length && !closedDisciplineIds.includes(d.id);
  });

  const disciplineStats = disciplines.reduce(
    (acc, d) => {
      const dm = allMatches.filter((m) => m.disciplineId === d.id);
      const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
      if (dm.length === 0) acc.unplanned += 1;
      else if (df === dm.length) acc.completed += 1;
      else acc.ongoing += 1;
      return acc;
    },
    { unplanned: 0, ongoing: 0, completed: 0 }
  );

  const disciplineSub = (() => {
    if (disciplines.length === 0) return "暂无设项";
    if (disciplineStats.completed === disciplines.length) return "全部已完赛";
    const parts: string[] = [];
    if (disciplineStats.unplanned > 0) parts.push(`待编排 ${disciplineStats.unplanned}`);
    if (disciplineStats.ongoing > 0) parts.push(`进行中 ${disciplineStats.ongoing}`);
    if (disciplineStats.completed > 0) parts.push(`已完赛 ${disciplineStats.completed}`);
    return parts.join(" · ");
  })();

  const matchSub = (() => {
    if (allMatches.length === 0) return "暂无比赛";
    if (finishedMatches.length === allMatches.length) return "全部已完赛";
    if (finishedMatches.length === 0 && unscheduledCount > 0) {
      return `待排 ${unscheduledCount} 场`;
    }
    if (unscheduledCount > 0) {
      return `已完赛 ${finishedMatches.length} · 待排 ${unscheduledCount}`;
    }
    return `已完赛 ${finishedMatches.length} 场`;
  })();

  const allDisciplinesClosed =
    disciplines.length > 0 && closedDisciplineIds.length === disciplines.length;
  const awardSub = allDisciplinesClosed
    ? "全部已颁"
    : readyToCloseDisciplines.length > 0
      ? `${readyToCloseDisciplines.length} 项可颁`
      : "可颁 0 项";

  const statCards: {
    label: string;
    value: string;
    valueSuffix?: string;
    sub: string;
    subHighlight?: boolean;
    icon: React.ElementType;
    to: string;
    transition: "tab" | "push";
  }[] = [
    {
      label: "设项",
      value: `${disciplines.length} 项`,
      sub: disciplineSub,
      icon: Trophy,
      to: "F-04",
      transition: "tab",
    },
    {
      label: "参赛",
      value: `${entries.length} 队`,
      sub: `${totalPlayers} 名球员`,
      icon: Users,
      to: "F-04",
      transition: "tab",
    },
    {
      label: "比赛",
      value: `${allMatches.length} 场`,
      sub: matchSub,
      icon: CalendarRange,
      to: "F-02",
      transition: "tab",
    },
    {
      label: "表彰",
      value: `${closedDisciplineIds.length}/${disciplines.length}`,
      valueSuffix: "已颁",
      sub: awardSub,
      subHighlight: readyToCloseDisciplines.length > 0,
      icon: Award,
      to: "F-03",
      transition: "tab",
    },
  ];

  // 与 PC DashboardPage 一致的客观待办
  const objectiveTodos: {
    tag: string;
    cls: string;
    text: string;
    action: string;
    to: string;
    transition: "tab" | "push";
  }[] = [];

  if (unscheduledCount > 0) {
    objectiveTodos.push({
      tag: "待排期",
      cls: "bg-[var(--m-sky-soft)] text-[var(--m-sky-text)]",
      text: `${unscheduledCount} 场比赛待排期`,
      action: "去排期",
      to: "F-02A",
      transition: "push",
    });
  }
  if (pendingScoreMatches.length > 0) {
    objectiveTodos.push({
      tag: "待录入",
      cls: "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]",
      text: `${pendingScoreMatches.length} 场已排比赛待录成绩`,
      action: "看比赛",
      to: "F-02",
      transition: "tab",
    });
  }
  if (unlockedEntries > 0) {
    objectiveTodos.push({
      tag: "待审核",
      cls: "bg-[var(--m-rose-soft)] text-[var(--m-rose-text)]",
      text: `${unlockedEntries} 支球队名单待审核锁定`,
      action: "去审核",
      to: "F-04",
      transition: "tab",
    });
  }
  if (!drawnStages.has("s4")) {
    objectiveTodos.push({
      tag: "阶段编排",
      cls: "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]",
      text: "六年级淘汰赛待抽签落位",
      action: "去查看",
      to: "F-04",
      transition: "tab",
    });
  }
  readyToCloseDisciplines.forEach((d) => {
    objectiveTodos.push({
      tag: "可表彰",
      cls: "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]",
      text: `${d.name} 已全部完赛`,
      action: "去表彰",
      to: "F-04",
      transition: "tab",
    });
  });

  return (
    <PhoneViewport
      platform="app"
      title="校长杯足球联赛"
      activeTab="home"
      onNavigate={ctx.navigate}
      rightAction={
        <button
          type="button"
          data-hotspot="true"
          aria-label="扫码"
          onClick={() => ctx.navigate("F-05", "push")}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
        >
          <ScanLine className="h-[18px] w-[18px]" />
        </button>
      }
    >
      <div className="space-y-3 p-3.5">
        <div className="rounded-2xl bg-gradient-to-br from-[#0F3D2E] to-[#165942] px-3.5 py-3 text-white shadow-sm">
          <div className="flex items-center justify-between text-[10.5px] text-emerald-200/90">
            <span>{season.school}</span>
            <span>{competition.period}</span>
          </div>
          <div className="mt-1 text-[14.5px] font-semibold leading-snug">
            {competition.name}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                data-hotspot="true"
                onClick={() => ctx.navigate(card.to, card.transition)}
                className="flex items-start justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3 text-left transition-colors active:bg-[var(--m-subtle)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium text-[var(--m-fg-muted)]">
                    {card.label}
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="font-mono text-[18px] font-bold leading-none text-[var(--m-fg)]">
                      {card.value}
                    </span>
                    {card.valueSuffix && (
                      <span className="text-[10.5px] font-medium text-[var(--m-fg-muted)]">
                        {card.valueSuffix}
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-1.5 truncate text-[10.5px] ${
                      card.subHighlight
                        ? "font-semibold text-[var(--m-brand-text)]"
                        : "text-[var(--m-fg-muted)]"
                    }`}
                  >
                    {card.sub}
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between self-stretch">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--m-fg-faint)]" />
                </div>
              </button>
            );
          })}
        </div>

        {/* 待处理 */}
        <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">待处理</span>
            <span className="text-[10.5px] text-[var(--m-fg-faint)]">
              {objectiveTodos.length} 项
            </span>
          </div>

          <div className="mt-2 space-y-2">
            {objectiveTodos.map((item) => (
              <button
                key={item.text}
                type="button"
                data-hotspot="true"
                onClick={() => ctx.navigate(item.to, item.transition)}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-canvas)] px-2.5 py-2 text-left"
              >
                <div className="min-w-0 flex-1">
                  <span
                    className={`inline-block rounded px-1.5 py-0.5 text-[9.5px] font-medium ${item.cls}`}
                  >
                    {item.tag}
                  </span>
                  <div className="mt-1 truncate text-[11.5px] font-medium text-[var(--m-fg)]">
                    {item.text}
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-[var(--m-brand-text)]">
                  {item.action}
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 各设项进度 */}
        <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
              各设项进度
            </span>
            <button
              type="button"
              data-hotspot="true"
              onClick={() => ctx.navigate("F-04", "tab")}
              className="text-[11px] font-medium text-[var(--m-brand-text)]"
            >
              管理
            </button>
          </div>
          <div className="space-y-2">
            {disciplines.map((d) => {
              const dEntries = entries.filter((e) => e.disciplineId === d.id);
              const dLocked = dEntries.filter((e) => e.rosterStatus === "locked").length;
              const dMatches = allMatches.filter((m) => m.disciplineId === d.id);
              const dScheduled = dMatches.filter((m) => m.date && m.time && m.venue).length;
              const dFinished = dMatches.filter(
                (m) => getMatchExecution(m.id).state === "FINISHED"
              ).length;
              return (
                <button
                  key={d.id}
                  type="button"
                  data-hotspot="true"
                  onClick={() => ctx.navigate("F-02", "tab")}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-canvas)] px-2.5 py-2 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[var(--m-fg)]">
                      {d.name}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--m-fg-muted)]">
                      {dEntries.length} 队 · 已排 {dScheduled}/{dMatches.length} · 完赛{" "}
                      {dFinished}/{dMatches.length} · 锁班 {dLocked}/{dEntries.length}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-fg-faint)]" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </PhoneViewport>
  );
}

type MatchCardStatus = "unscheduled" | "pending" | "finished";

const MATCH_STATUS_STYLE: Record<
  MatchCardStatus,
  { label: string; badgeCls: string }
> = {
  unscheduled: {
    label: "待排期",
    badgeCls: "bg-[var(--m-sky-soft)] text-[var(--m-sky-text)]",
  },
  pending: {
    label: "待录入",
    badgeCls: "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]",
  },
  finished: {
    label: "已完赛",
    badgeCls: "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]",
  },
};

/** F-02 比赛：完全直连 PC 端 prototypeStore + drawStore 实时数据 */
function MatchesFoundationScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments } = useDrawState();

  const [disciplineId, setDisciplineId] = React.useState<string>("all");
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);
  const [bucket, setBucket] = React.useState<"byDay" | "pending" | "finished">("byDay");
  const [selectedDay, setSelectedDay] = React.useState<string>("all");

  const disciplineFullNameMap = React.useMemo(
    () => Object.fromEntries(disciplines.map((d) => [d.id, d.name])),
    [disciplines]
  );

  // 读取真实合并数据（含抽签落位、排期调整、完赛比分）
  const allRealMatches = getMergedMatches()
    .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
    .filter((m) => m.status !== "locked")
    .map((m) => {
      const rec = getMatchExecution(m.id);
      let status: MatchCardStatus = "pending";
      if (rec.state === "FINISHED") {
        status = "finished";
      } else if (!m.date || !m.time || !m.venue) {
        status = "unscheduled";
      }
      return {
        ...m,
        cardStatus: status,
        homeScore: rec.homeScore,
        awayScore: rec.awayScore,
      };
    });

  const scopedMatches =
    disciplineId === "all"
      ? allRealMatches
      : allRealMatches.filter((m) => m.disciplineId === disciplineId);

  const unscheduledCount = scopedMatches.filter(
    (m) => m.cardStatus === "unscheduled"
  ).length;
  const pendingMatches = scopedMatches.filter((m) => m.cardStatus === "pending");
  const finishedMatches = scopedMatches.filter((m) => m.cardStatus === "finished");

  const availableDays = Array.from(
    new Set(scopedMatches.map((m) => m.date).filter(Boolean) as string[])
  ).sort();

  React.useEffect(() => {
    if (selectedDay !== "all" && !availableDays.includes(selectedDay)) {
      setSelectedDay("all");
    }
  }, [availableDays, selectedDay]);

  const displayedMatches =
    bucket === "pending"
      ? pendingMatches
      : bucket === "finished"
      ? finishedMatches
      : selectedDay === "all"
      ? scopedMatches
      : scopedMatches.filter((m) => m.date === selectedDay);

  const currentDisciplineLabel =
    disciplineId === "all"
      ? `全部设项 (${allRealMatches.length})`
      : disciplineFullNameMap[disciplineId] ?? "全部设项";

  return (
    <PhoneViewport
      platform="app"
      title="比赛"
      activeTab="matches"
      onNavigate={ctx.navigate}
      rightAction={
        <button
          type="button"
          data-hotspot="true"
          aria-label="扫码"
          onClick={() => ctx.navigate("F-05", "push")}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
        >
          <ScanLine className="h-[18px] w-[18px]" />
        </button>
      }
    >
      <div className="space-y-3 p-3.5">
        {/* 第 1 行：设项下拉触发（适配长名称） + 待排期进入排期页 */}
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

          {unscheduledCount > 0 && (
            <button
              type="button"
              data-hotspot="true"
              onClick={() => ctx.navigate("F-02A", "push")}
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--m-sky-soft)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--m-sky-text)]"
            >
              <span>待排期 {unscheduledCount}</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* 分栏从左到右：按日场次 | 待录入 | 已完赛 */}
        <div className="grid grid-cols-3 rounded-xl bg-[var(--m-subtle)] p-1 text-[11.5px] font-medium">
          <button
            type="button"
            onClick={() => setBucket("byDay")}
            className={`rounded-lg py-1.5 transition-colors ${
              bucket === "byDay"
                ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                : "text-[var(--m-fg-muted)]"
            }`}
          >
            按日场次
          </button>
          <button
            type="button"
            onClick={() => setBucket("pending")}
            className={`rounded-lg py-1.5 transition-colors ${
              bucket === "pending"
                ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                : "text-[var(--m-fg-muted)]"
            }`}
          >
            待录入 ({pendingMatches.length})
          </button>
          <button
            type="button"
            onClick={() => setBucket("finished")}
            className={`rounded-lg py-1.5 transition-colors ${
              bucket === "finished"
                ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                : "text-[var(--m-fg-muted)]"
            }`}
          >
            已完赛 ({finishedMatches.length})
          </button>
        </div>

        {/* 上周几下日期双行横滑条 */}
        {bucket === "byDay" && (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedDay("all")}
              className={`flex min-w-[54px] shrink-0 flex-col items-center justify-center rounded-xl border py-1.5 ${
                selectedDay === "all"
                  ? "border-transparent bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                  : "border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)]"
              }`}
            >
              <span className="text-[9.5px] opacity-80">全部</span>
              <span className="text-[11.5px] font-semibold">{scopedMatches.length}场</span>
            </button>
            {availableDays.map((day) => {
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`flex min-w-[54px] shrink-0 flex-col items-center justify-center rounded-xl border py-1.5 ${
                    active
                      ? "border-transparent bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                      : "border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)]"
                  }`}
                >
                  <span className="text-[9.5px] opacity-80">{getWeekdayLabel(day)}</span>
                  <span className="text-[11.5px] font-semibold">{day}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 整卡可点击比赛列表：左设项右时间场地；左对阵右状态与箭头 */}
        {displayedMatches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--m-border)] bg-[var(--m-surface)] py-10 text-center">
            <ClipboardCheck className="mx-auto h-7 w-7 text-[var(--m-brand-text)] opacity-80" />
            <div className="mt-2 text-[12.5px] font-medium text-[var(--m-fg-muted)]">
              暂无比赛场次
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {displayedMatches.map((m) => {
              const st = MATCH_STATUS_STYLE[m.cardStatus];
              return (
                <button
                  key={m.id}
                  type="button"
                  data-hotspot="true"
                  onClick={() => {
                    setSelectedMobileMatchId(m.id);
                    ctx.navigate(m.cardStatus === "unscheduled" ? "F-02B" : "F-05", "push");
                  }}
                  className="flex w-full flex-col gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-left transition-colors active:bg-[var(--m-subtle)]"
                >
                  <div className="flex w-full items-center justify-between gap-2 text-[10.5px]">
                    <span className="truncate font-semibold text-[var(--m-brand-text)]">
                      {disciplineId === "all"
                        ? `${disciplineFullNameMap[m.disciplineId]} · 场${m.code}`
                        : `${m.stage} · ${m.round} 场${m.code}`}
                    </span>
                    <span className="shrink-0 text-[var(--m-fg-muted)]">
                      {m.date ? `${m.date} ${m.time} · ${m.venue}` : "时间待排"}
                    </span>
                  </div>

                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-semibold text-[var(--m-fg)]">
                      <span className="truncate">{m.home}</span>
                      <span className="shrink-0 font-mono text-[12.5px] text-[var(--m-brand-text)]">
                        {m.cardStatus === "finished"
                          ? `${m.homeScore ?? 0} : ${m.awayScore ?? 0}`
                          : "vs"}
                      </span>
                      <span className="truncate">{m.away}</span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${st.badgeCls}`}
                      >
                        {st.label}
                      </span>
                      <ChevronRight className="h-4 w-4 text-[var(--m-fg-faint)]" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 长设项名称选择底部抽屉 */}
      <MobileBottomSheet
        open={showDisciplineSheet}
        onClose={() => setShowDisciplineSheet(false)}
        title="选择设项"
      >
        <div className="space-y-2 text-[12.5px]">
          <button
            type="button"
            onClick={() => {
              setDisciplineId("all");
              setShowDisciplineSheet(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
              disciplineId === "all"
                ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
            }`}
          >
            <div>
              <div className="font-semibold">全部设项</div>
              <div className="mt-0.5 text-[10.5px] opacity-80">
                共 {allRealMatches.length} 场比赛
              </div>
            </div>
            {disciplineId === "all" && <Check className="h-4 w-4 shrink-0" />}
          </button>

          {disciplines.map((d) => {
            const list = allRealMatches.filter((m) => m.disciplineId === d.id);
            const todo = list.filter((m) => m.cardStatus === "pending").length;
            const active = disciplineId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDisciplineId(d.id);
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
                    共 {list.length} 场 · 待录入 {todo} 场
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

/** F-03 数据：暂保持占位结构，后续专门细化 */
function DataFoundationScreen({ ctx }: { ctx: MobileScreenContext }) {
  const [seg, setSeg] = React.useState<"standings" | "bracket" | "outputs">("standings");

  return (
    <PhoneViewport
      platform="app"
      title="数据"
      activeTab="data"
      onNavigate={ctx.navigate}
    >
      <div className="space-y-3 p-3.5">
        <div className="grid grid-cols-3 rounded-xl bg-[var(--m-subtle)] p-1 text-[11.5px] font-medium">
          {[
            { id: "standings" as const, label: "榜单" },
            { id: "bracket" as const, label: "对阵图" },
            { id: "outputs" as const, label: "产物" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSeg(t.id)}
              className={`rounded-lg py-1.5 transition-colors ${
                seg === t.id
                  ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                  : "text-[var(--m-fg-muted)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {seg === "standings" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                  三年级 A 组积分榜
                </span>
                <span className="text-[10.5px] text-[var(--m-fg-muted)]">实时</span>
              </div>
              <div className="space-y-1.5 text-[11.5px]">
                {[
                  { rank: 1, team: "三1班", wdl: "2/0/0", gd: "+4", pts: 6 },
                  { rank: 2, team: "三3班", wdl: "1/0/1", gd: "+1", pts: 3 },
                  { rank: 3, team: "三2班", wdl: "0/0/1", gd: "-2", pts: 0 },
                ].map((row) => (
                  <div
                    key={row.team}
                    className="flex items-center justify-between rounded-lg bg-[var(--m-canvas)] px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--m-brand-soft)] text-[10px] font-bold text-[var(--m-brand-text)]">
                        {row.rank}
                      </span>
                      <span className="font-semibold text-[var(--m-fg)]">{row.team}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[var(--m-fg-muted)]">
                      <span>{row.wdl}</span>
                      <span>{row.gd}</span>
                      <span className="font-bold text-[var(--m-fg)]">{row.pts}分</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[var(--m-rose-border)] bg-[var(--m-rose-soft)] p-3 text-[11px] text-[var(--m-rose-text)]">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>停赛：三2班 7号 张子涵（累计 3 黄）</span>
            </div>
          </div>
        )}

        {seg === "bracket" && (
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                四年级淘汰赛 · 8 进 4
              </span>
            </div>
            <div className="mt-2.5 space-y-2 text-[12px]">
              <div className="rounded-lg bg-[var(--m-canvas)] p-2.5">
                <div className="text-[10px] text-[var(--m-fg-muted)]">11-25 11:20 · 东场地</div>
                <div className="mt-1 flex justify-between font-semibold text-[var(--m-fg)]">
                  <span>四9 vs 四5</span>
                  <span className="text-[var(--m-brand-text)]">vs</span>
                </div>
              </div>
              <div className="rounded-lg bg-[var(--m-canvas)] p-2.5">
                <div className="text-[10px] text-[var(--m-fg-muted)]">11-25 11:20 · 西场地</div>
                <div className="mt-1 flex justify-between font-semibold text-[var(--m-fg)]">
                  <span>四7 vs 四6</span>
                  <span className="text-[var(--m-fg-muted)]">vs</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {seg === "outputs" && (
          <div className="space-y-2.5">
            {[
              { title: "秩序册", meta: "草稿 v1.2", icon: BookOpen },
              { title: "赛事报告与奖状", meta: "未生成", icon: Award },
              { title: "学生档案", meta: "248 人", icon: Users },
              { title: "展示站", meta: "公开页面", icon: Globe },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  data-hotspot="true"
                  onClick={() => ctx.navigate("F-05", "push")}
                  className="flex w-full items-center gap-3 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3 text-left"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                      {card.title}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-[var(--m-fg-muted)]">
                      {card.meta}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-fg-faint)]" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </PhoneViewport>
  );
}

/** F-04 管理：暂保持占位结构，后续专门细化 */
function ManageFoundationScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { phoneTheme } = ctx;
  const { disciplines, entries, venues, timeSlots, closedDisciplineIds } = usePrototypeState();
  const [showEndModal, setShowEndModal] = React.useState(false);

  const allReal = getMergedMatches().filter((m) => m.status !== "locked");
  const pendingScheduleCount = allReal.filter((m) => !m.date || !m.time || !m.venue).length;
  const lockedEntries = entries.filter((e) => e.rosterStatus === "locked").length;

  const groups = [
    {
      title: "赛程排期",
      items: [
        {
          label: "赛程排期与顺延",
          meta: pendingScheduleCount > 0 ? `${pendingScheduleCount} 场待排` : `${allReal.length} 场已排`,
          icon: CalendarRange,
          badge: pendingScheduleCount > 0 ? `待排 ${pendingScheduleCount}` : undefined,
          target: "F-02A",
        },
        {
          label: "场地与时段",
          meta: `${venues.length} 块场地 · ${timeSlots.length} 时段`,
          icon: MapPin,
          target: "F-05",
        },
      ],
    },
    {
      title: "竞赛组织",
      items: [
        { label: "比赛设项", meta: `${disciplines.length} 项`, icon: Trophy, target: "F-05" },
        { label: "参赛球队", meta: `${entries.length} 队`, icon: Users, target: "F-05" },
        { label: "阶段与编排", meta: "7 阶段", icon: GitBranch, target: "F-05" },
      ],
    },
    {
      title: "名单与执裁",
      items: [
        { label: "名单审核与截止", meta: `已锁 ${lockedEntries}/${entries.length} 班`, icon: ClipboardCheck, target: "F-05" },
        { label: "裁判与记录员", meta: "8 人", icon: UserCheck, target: "F-05" },
      ],
    },
    {
      title: "偏好设置",
      items: [
        {
          label: "深色模式",
          meta: phoneTheme === "dark" ? "已开启" : "已关闭",
          icon: Moon,
          target: "F-05",
        },
      ],
    },
  ];

  const disciplineCloseRows = disciplines.slice(0, 2).map((d) => {
    const dm = allReal.filter((m) => m.disciplineId === d.id);
    const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
    return {
      name: d.name,
      progress: `${df}/${dm.length} 已完赛`,
      ready: dm.length > 0 && df === dm.length && !closedDisciplineIds.includes(d.id),
    };
  });

  return (
    <PhoneViewport
      platform="app"
      title="管理"
      activeTab="manage"
      onNavigate={ctx.navigate}
    >
      <div className="space-y-3 p-3.5">
        {groups.map((group) => (
          <div
            key={group.title}
            className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]"
          >
            <div className="border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--m-fg-muted)]">
              {group.title}
            </div>
            <div className="divide-y divide-[var(--m-border-subtle)]">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    data-hotspot="true"
                    onClick={() => ctx.navigate(item.target, "push")}
                    className="flex w-full items-center justify-between gap-2.5 px-3 py-2.5 text-left active:bg-[var(--m-subtle)]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0 text-[var(--m-brand-text)]" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[12.5px] font-medium text-[var(--m-fg)]">
                            {item.label}
                          </span>
                          {"badge" in item && item.badge && (
                            <span className="shrink-0 rounded-full bg-[var(--m-sky-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--m-sky-text)]">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[10px] text-[var(--m-fg-muted)]">
                          {item.meta}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-fg-faint)]" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[12.5px] font-semibold text-[var(--m-fg)]">
              设项结项与表彰
            </div>
            <button
              type="button"
              data-hotspot="true"
              onClick={() => setShowEndModal(true)}
              className="shrink-0 rounded-lg bg-[var(--m-brand)] px-3 py-1.5 text-[11px] font-semibold text-[var(--m-brand-fg)]"
            >
              去处理
            </button>
          </div>
        </div>
      </div>

      <MobileBottomSheet
        open={showEndModal}
        onClose={() => setShowEndModal(false)}
        title="设项结项"
      >
        <div className="space-y-2.5 text-[12px]">
          {disciplineCloseRows.map((row) => (
            <div
              key={row.name}
              className={`rounded-xl border p-3 ${
                row.ready
                  ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)]"
                  : "border-[var(--m-rose-border)] bg-[var(--m-rose-soft)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-[var(--m-fg)]">{row.name}</div>
                  <div
                    className={`mt-0.5 text-[11px] ${
                      row.ready ? "text-[var(--m-brand-text)]" : "text-[var(--m-rose-text)]"
                    }`}
                  >
                    {row.progress}
                  </div>
                </div>
                {row.ready ? (
                  <button
                    type="button"
                    onClick={() => {
                      toast.success(`${row.name} 已结束并发布表彰`);
                      setShowEndModal(false);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--m-brand)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--m-brand-fg)]"
                  >
                    <Lock className="h-3 w-3" />
                    结束并颁奖
                  </button>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold text-[var(--m-rose-text)]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    未完赛
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </MobileBottomSheet>
    </PhoneViewport>
  );
}

/** F-05 录入成绩（直连 prototypeStore 真实比赛与提交完赛） */
function SubpageDemoScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments } = useDrawState();
  const selectedId = useSelectedMobileMatchId();

  const realMatches = getMergedMatches()
    .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
    .filter((m) => m.status !== "locked");

  const match =
    realMatches.find((m) => m.id === selectedId) ??
    realMatches.find((m) => getMatchExecution(m.id).state !== "FINISHED" && m.date) ??
    realMatches[0];

  const exec = match ? getMatchExecution(match.id) : undefined;
  const disciplineName =
    disciplines.find((d) => d.id === match?.disciplineId)?.name ?? "";

  const [resultType, setResultType] = React.useState<"normal" | "forfeit">(
    exec?.resultType ?? "normal"
  );
  const [homeScore, setHomeScore] = React.useState<number>(exec?.homeScore ?? 0);
  const [awayScore, setAwayScore] = React.useState<number>(exec?.awayScore ?? 0);
  const [events, setEvents] = React.useState<MatchEventItem[]>(exec?.events ?? []);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  React.useEffect(() => {
    if (!exec) return;
    setResultType(exec.resultType);
    setHomeScore(exec.homeScore ?? 0);
    setAwayScore(exec.awayScore ?? 0);
    setEvents(exec.events);
  }, [match?.id, exec?.state, exec?.homeScore, exec?.awayScore, exec?.events.length]);

  const handleConfirm = () => {
    if (!match || !exec) return;
    submitMatchResult(match.id, {
      resultType,
      homeScore,
      awayScore,
      events,
      reason: exec.state === "FINISHED" ? "移动端核对更正" : undefined,
    });
    toast.success(
      exec.state === "FINISHED"
        ? `场${match.code} 已保存更正 ${homeScore} : ${awayScore}`
        : `场${match.code} 已确认完赛 ${homeScore} : ${awayScore}`
    );
    ctx.goBack("F-02");
  };

  return (
    <PhoneViewport
      platform="app"
      title={exec?.state === "FINISHED" ? "赛果与更正" : "录入成绩"}
      canBack
      onBack={() => ctx.goBack("F-02")}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-hotspot="true"
            onClick={() => ctx.goBack("F-02")}
            className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
          >
            取消
          </button>
          <button
            type="button"
            data-hotspot="true"
            onClick={handleConfirm}
            className="rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
          >
            {exec?.state === "FINISHED" ? "保存更正" : "确认完赛"}
          </button>
        </div>
      }
    >
      {match && exec && (
        <div className="space-y-3 p-3.5">
          {/* 检录开关 */}
          <div className="flex items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3.5 py-2.5">
            <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
              赛前检录确认
            </span>
            <button
              type="button"
              onClick={() => {
                toggleMatchCheckIn(match.id, !exec.checkedIn);
                toast.success(!exec.checkedIn ? "已完成检录" : "已取消检录");
              }}
              className={`h-6 w-10 rounded-full p-0.5 transition-colors ${
                exec.checkedIn ? "bg-[var(--m-brand)]" : "bg-[var(--m-border)]"
              }`}
            >
              <div
                className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  exec.checkedIn ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* 对阵与比分 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="flex items-center justify-between text-[10.5px] text-[var(--m-fg-muted)]">
              <span className="truncate font-semibold text-[var(--m-brand-text)]">
                {disciplineName} · {match.round} 场{match.code}
              </span>
              <span className="shrink-0">
                {match.date ? `${match.date} ${match.time}` : "未排期"}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 items-center text-center">
              <div>
                <div className="text-[14px] font-bold text-[var(--m-fg)]">{match.home}</div>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHomeScore((v) => Math.max(0, v - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-subtle)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 font-mono text-[18px] font-bold text-[var(--m-fg)]">
                    {homeScore}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHomeScore((v) => v + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-subtle)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-[13px] font-semibold text-[var(--m-fg-faint)]">VS</div>
              <div>
                <div className="text-[14px] font-bold text-[var(--m-fg)]">{match.away}</div>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAwayScore((v) => Math.max(0, v - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-subtle)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 font-mono text-[18px] font-bold text-[var(--m-fg)]">
                    {awayScore}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAwayScore((v) => v + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-subtle)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--m-border-subtle)] pt-2.5 text-[11.5px]">
              <button
                type="button"
                onClick={() => setResultType("normal")}
                className={`rounded-lg border py-1.5 font-medium ${
                  resultType === "normal"
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] text-[var(--m-fg-muted)]"
                }`}
              >
                正常完赛
              </button>
              <button
                type="button"
                onClick={() => {
                  setResultType("forfeit");
                  setHomeScore(3);
                  setAwayScore(0);
                }}
                className={`rounded-lg border py-1.5 font-medium ${
                  resultType === "forfeit"
                    ? "border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                    : "border-[var(--m-border)] text-[var(--m-fg-muted)]"
                }`}
              >
                弃权判负 (3:0)
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setHomeScore(2);
              setAwayScore(1);
              toast.info("已模拟拍照识别记录单并填入比分");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] py-2.5 text-[12px] font-semibold text-[var(--m-brand-text)]"
          >
            <Camera className="h-4 w-4" />
            拍照识别记录单
          </button>

          <button
            type="button"
            data-hotspot="true"
            onClick={() => setSheetOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5 text-left"
          >
            <div>
              <div className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                进球与红黄牌事件
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--m-fg-muted)]">
                {events.length} 条事件
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--m-fg-faint)]" />
          </button>
        </div>
      )}

      <MobileBottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="比赛事件"
      >
        <div className="space-y-2 text-[11.5px]">
          {events.length === 0 ? (
            <div className="py-6 text-center text-[var(--m-fg-muted)]">暂无事件记录</div>
          ) : (
            events.map((ev) => {
              const t = formatEventTime(ev);
              return (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-canvas)] px-3 py-2 text-[var(--m-fg)]"
                >
                  <span>
                    {ev.period}
                    {t ? ` ${t}` : ""} {ev.team === "home" ? match?.home : match?.away}{" "}
                    {ev.player ?? "球队"}
                  </span>
                  <span className="text-[10.5px] font-semibold text-[var(--m-brand-text)]">
                    {formatMatchEventLabel(ev)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </MobileBottomSheet>
    </PhoneViewport>
  );
}

export const foundationScreens: MobileScreenDef[] = [
  {
    id: "F-01",
    code: "F-01",
    flowId: "flow-app-tabs",
    platform: "app",
    title: "首页（总览与待办）",
    shortDesc: "直连 PC 实时数据 · 右上角扫码 + 4 项直达统计 + 客观待办",
    render: (ctx) => <HomeFoundationScreen ctx={ctx} />,
    spec: {
      goal: "与 PC 端工作台完全共享同一份 prototypeStore 实时数据，展示「设项 / 参赛 / 比赛 / 表彰」核心数字并可点击直达处理。",
      pcCounterpart: "工作台（DashboardPage.tsx）",
      mobileOptimization: [
        "顶栏右上角放纯图标扫码按钮；手机界面内不放任何流程说明文字和副标题。",
        "顶部 4 张 2×2 可点击统计卡串联四大核心模块，数据直接来自 prototypeStore 与 drawStore。",
      ],
      phaseEvolution: [
        "在 PC 端或移动端执行排期、录分或审名单后，首页数字与待办实时联动更新。",
      ],
      entryAndCarrier: [
        "APP 稳态底部 4 Tab 第 1 项「首页」，纯赛事内管理，无前置赛事列表。",
      ],
      interactions: [
        {
          trigger: "点击「待排期」待办",
          action: "向左滑入待排期比赛列表",
          transition: "push",
          targetScreenId: "F-02A",
          targetLabel: "F-02A 待排期列表",
        },
        {
          trigger: "点击右上角「扫码」图标",
          action: "扫描《比赛记录单》二维码进入单场录分",
          transition: "push",
          targetScreenId: "F-05",
          targetLabel: "F-05 录入成绩",
        },
        {
          trigger: "点击「比赛」统计卡",
          action: "直达「比赛」Tab",
          transition: "tab",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛",
        },
      ],
      dataRules: [
        "设项卡：主数字为设项总数，副文案按各设项实时赛程推导「待编排 / 进行中 / 已完赛」；参赛卡：总队数与总球员数。",
        "比赛卡：主数字为总场次，副文案以「已完赛」为主轴并在有待排期时附带「待排 N」；表彰卡：主数字明确标注「已颁」，副文案显示可颁项数或「全部已颁」。",
      ],
      edgeCases: [
        "多设项进度各自独立计算，互不阻塞。",
      ],
    },
  },
  {
    id: "F-02",
    code: "F-02",
    flowId: "flow-app-tabs",
    platform: "app",
    title: "比赛（执裁与赛果）",
    shortDesc: "实时对齐 PC 数据 · 设项抽屉 + 按日/待录入/已完赛 + 待排期入口",
    render: (ctx) => <MatchesFoundationScreen ctx={ctx} />,
    spec: {
      goal: "默认展示全赛事比赛（与 PC 赛程排期及比赛与赛果实时同步），支持设项抽屉筛选、点击「待排期」进入排期流程、整卡点击进入录分或编辑排期。",
      pcCounterpart: "比赛与赛果（MatchResultsPage.tsx）",
      mobileOptimization: [
        "顶部用「下拉触发 + 底部抽屉」完整兼容长设项名称；分栏顺序为「按日场次 | 待录入 | 已完赛」。",
        "日期条采用「上行周几 + 下行日期」双行卡片；列表卡片左设项右时间场地、左对阵右状态与箭头同线对齐。",
      ],
      phaseEvolution: [
        "初始同步 PC 端数据：2 场五年级半决赛为「待排期」（m19/m20）、4 场已完赛（m13/m14/m15/m1），其余为「待录入」。",
      ],
      entryAndCarrier: [
        "APP 稳态底部 4 Tab 第 2 项「比赛」。",
      ],
      interactions: [
        {
          trigger: "点击右上角「待排期 N ›」",
          action: "向左滑入待排期比赛列表，可单场定时间场地或自动排期",
          transition: "push",
          targetScreenId: "F-02A",
          targetLabel: "F-02A 待排期列表",
        },
        {
          trigger: "点击「待排期」卡片",
          action: "直接进入该场「编辑时间与场地」",
          transition: "push",
          targetScreenId: "F-02B",
          targetLabel: "F-02B 编辑时间与场地",
        },
        {
          trigger: "点击「待录入 / 已完赛」卡片或右上角「扫码」",
          action: "带着当前 matchId 向左滑入录入成绩/更正页",
          transition: "push",
          targetScreenId: "F-05",
          targetLabel: "F-05 录入成绩",
        },
      ],
      dataRules: [
        "列表数据由 getMergedMatches() 与 getMatchExecution() 实时计算，手机端操作完 PC 端立即同步。",
      ],
      edgeCases: [
        "全部排完后，「待排期 N ›」自动隐藏。",
      ],
    },
  },
  {
    id: "F-03",
    code: "F-03",
    flowId: "flow-app-tabs",
    platform: "app",
    title: "数据（榜单与产物）",
    shortDesc: "占位骨架（后续专门细化）",
    render: (ctx) => <DataFoundationScreen ctx={ctx} />,
    spec: {
      goal: "占位保留一级「数据」Tab 位置，后续单独轮次细化。",
      pcCounterpart: "榜单与表彰（StatsAwardsPage.tsx）+ 对阵图 + 秩序册",
      mobileOptimization: ["暂保留 3 段占位骨架。"],
      phaseEvolution: ["后续轮次按真实数据展开细节设计。"],
      entryAndCarrier: ["APP 稳态底部 4 Tab 第 3 项「数据」。"],
      interactions: [
        {
          trigger: "点击底部 Tab「比赛」",
          action: "同级切回比赛 Tab",
          transition: "tab",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛",
        },
      ],
      dataRules: ["暂为占位。"],
      edgeCases: ["后续轮次细化。"],
    },
  },
  {
    id: "F-04",
    code: "F-04",
    flowId: "flow-app-tabs",
    platform: "app",
    title: "管理（配置与资源）",
    shortDesc: "占位骨架（后续专门细化）",
    render: (ctx) => <ManageFoundationScreen ctx={ctx} />,
    spec: {
      goal: "占位保留一级「管理」Tab 位置，后续单独轮次细化。",
      pcCounterpart: "赛事建项 + 场地与时段 + 报名管理",
      mobileOptimization: ["暂保留分组列表骨架，「赛程排期与顺延」已可进入待排期列表。"],
      phaseEvolution: ["后续轮次展开各配置页细节设计。"],
      entryAndCarrier: ["APP 稳态底部 4 Tab 第 4 项「管理」。"],
      interactions: [
        {
          trigger: "点击「赛程排期与顺延」",
          action: "向左滑入待排期列表",
          transition: "push",
          targetScreenId: "F-02A",
          targetLabel: "F-02A 待排期列表",
        },
      ],
      dataRules: ["待排期数与锁班数同步自 prototypeStore。"],
      edgeCases: ["后续轮次细化。"],
    },
  },
  {
    id: "F-05",
    code: "F-05",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "录入成绩",
    shortDesc: "单场检录、正常/弃权比分录入、拍照识图与提交完赛（同步 PC）",
    render: (ctx) => <SubpageDemoScreen ctx={ctx} />,
    spec: {
      goal: "承载单场比赛的赛前检录、比分录入与事后更正，提交后实时写入 prototypeStore 并同步 PC「比赛与赛果」及「榜单」。",
      pcCounterpart: "比赛与赛果（右侧单场执裁工作台）",
      mobileOptimization: [
        "隐藏底部 TabBar，左上角纯 `<` 图标返回；操作提交直接回写共享仓库。",
      ],
      phaseEvolution: [
        "未开始场次主按钮为「确认完赛」；已完赛场次进入显示「保存更正」。",
      ],
      entryAndCarrier: [
        "从「比赛」Tab 点击待录入/已完赛卡片，或点击右上角扫码图标进入。",
      ],
      interactions: [
        {
          trigger: "点击「确认完赛 / 保存更正」或左上角「‹」",
          action: "提交数据并返回上一页",
          transition: "pop",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛",
        },
        {
          trigger: "点击「进球与红黄牌事件」",
          action: "底部弹起比赛事件明细抽屉",
          transition: "modal",
          targetLabel: "底部抽屉：比赛事件",
        },
      ],
      dataRules: [
        "调用 submitMatchResult(...) 写入，PC 端工作台、比赛与赛果、榜单与表彰立即同步重算。",
      ],
      edgeCases: [
        "选「弃权判负」自动填充 3:0。",
      ],
    },
  },
];
