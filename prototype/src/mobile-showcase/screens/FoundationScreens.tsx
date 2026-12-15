import * as React from "react";
import {
  AlertTriangle,
  Award,
  CalendarRange,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  GitBranch,
  Lock,
  MapPin,
  Minus,
  Moon,
  Plus,
  ScanLine,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { competition, season } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  formatEventTime,
  formatMatchDisplayName,
  formatMatchEventLabel,
  getMatchExecution,
  getMergedMatches,
  isMatchExecutable,
  isMatchToFinish,
  submitMatchResult,
  toggleMatchCheckIn,
  usePrototypeState,
  type MatchEventItem,
} from "@/lib/prototypeStore";
import { getWeekdayLabel } from "@/lib/scheduleEngine";
import { toast } from "@/lib/toast";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  getSelectedMobileMatchesTarget,
  setSelectedMobileDataTarget,
  setSelectedMobileMatchEntryMode,
  setSelectedMobileMatchId,
  setSelectedMobileMatchesTarget,
  setSelectedMobileTeamsDisciplineId,
  useSelectedMobileMatchId,
  useSelectedMobileMatchesTarget,
} from "../mobileSelection";
import { DataFoundationScreen, MatchBracketMobileScreen } from "./DataMobileScreen";
import type { MobileScreenContext, MobileScreenDef } from "../types";
import { MatchLiveMobileScreen } from "./MatchLiveMobileScreen";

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
    onSelect?: () => void;
  }[] = [
    {
      label: "设项",
      value: `${disciplines.length} 项`,
      sub: disciplineSub,
      icon: Trophy,
      to: "F-01A",
      transition: "push",
    },
    {
      label: "球队/运动员",
      value: `${entries.length} 队`,
      sub: `${totalPlayers} 名球员`,
      icon: Users,
      to: "F-01B",
      transition: "push",
      onSelect: () => setSelectedMobileTeamsDisciplineId("all"),
    },
    {
      label: "比赛",
      value: `${allMatches.length} 场`,
      sub: matchSub,
      icon: CalendarRange,
      to: "F-02",
      transition: "tab",
      onSelect: () => setSelectedMobileMatchesTarget("all", "byDay"),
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
      title="第四届校长杯联赛"
      activeTab="home"
      onNavigate={ctx.navigate}
      rightAction={
        <button
          type="button"
          data-hotspot="true"
          aria-label="扫码录入"
          onClick={() => {
            const target =
              pendingScoreMatches.find((m) => isMatchExecutable(m)) ??
              allMatches.find((m) => isMatchExecutable(m) && getMatchExecution(m.id).state !== "FINISHED") ??
              allMatches.find((m) => isMatchExecutable(m));
            if (target) setSelectedMobileMatchId(target.id);
            ctx.navigate("F-05A", "push");
          }}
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
                onClick={() => {
                  card.onSelect?.();
                  ctx.navigate(card.to, card.transition);
                }}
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
                  onClick={() => {
                    setSelectedMobileMatchesTarget(d.id, "byDay");
                    ctx.navigate("F-02", "tab");
                  }}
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

type MatchCardStatus = "unscheduled" | "pending" | "toFinish" | "finished";

const MATCH_STATUS_STYLE: Record<
  MatchCardStatus,
  { label: string; badgeCls: string }
> = {
  unscheduled: {
    label: "排期",
    badgeCls: "bg-[var(--m-sky-soft)] text-[var(--m-sky-text)]",
  },
  pending: {
    label: "录入",
    badgeCls: "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]",
  },
  toFinish: {
    label: "待完赛",
    badgeCls:
      "border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] font-semibold text-[var(--m-amber-text)]",
  },
  finished: {
    label: "查看",
    badgeCls: "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]",
  },
};

/** F-02 比赛：完全直连 PC 端 prototypeStore + drawStore 实时数据 */
function MatchesFoundationScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments } = useDrawState();

  const [disciplineId, setDisciplineId] = React.useState<string>(
    () => getSelectedMobileMatchesTarget()?.disciplineId ?? "all"
  );
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);
  const [bucket, setBucket] = React.useState<"byDay" | "pending" | "toFinish" | "finished">("byDay");
  const [selectedDay, setSelectedDay] = React.useState<string>("all");

  const matchesTarget = useSelectedMobileMatchesTarget();
  React.useEffect(() => {
    if (!matchesTarget) return;
    setDisciplineId(matchesTarget.disciplineId);
    setSelectedDay("all");
    if (matchesTarget.bucket) {
      setBucket(matchesTarget.bucket);
    }
  }, [matchesTarget?.nonce]);

  const disciplineFullNameMap = React.useMemo(
    () => Object.fromEntries(disciplines.map((d) => [d.id, d.name])),
    [disciplines]
  );

  // 读取真实合并数据（含抽签落位、排期调整、草稿录入中与完赛比分）
  const allRealMatches = getMergedMatches()
    .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
    .filter((m) => m.status !== "locked")
    .map((m) => {
      const rec = getMatchExecution(m.id);
      let status: MatchCardStatus = "pending";
      if (rec.state === "FINISHED") {
        status = "finished";
      } else if (isMatchToFinish(rec)) {
        status = "toFinish";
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
  const toFinishMatches = scopedMatches.filter((m) => m.cardStatus === "toFinish");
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
      : bucket === "toFinish"
      ? toFinishMatches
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
          aria-label="扫码录入"
          onClick={() => {
            const target =
              pendingMatches.find((m) => isMatchExecutable(m)) ??
              allRealMatches.find((m) => isMatchExecutable(m) && m.cardStatus !== "finished") ??
              allRealMatches.find((m) => isMatchExecutable(m));
            if (target) setSelectedMobileMatchId(target.id);
            ctx.navigate("F-05A", "push");
          }}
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

        {/* 分栏从左到右：按日 | 待录入 | 待完赛 | 已完赛 */}
        <div className="grid grid-cols-4 rounded-xl bg-[var(--m-subtle)] p-1 text-[10.5px] font-medium">
          <button
            type="button"
            onClick={() => setBucket("byDay")}
            className={`rounded-lg py-1.5 transition-colors ${
              bucket === "byDay"
                ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                : "text-[var(--m-fg-muted)]"
            }`}
          >
            按日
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
            待录入({pendingMatches.length})
          </button>
          <button
            type="button"
            onClick={() => setBucket("toFinish")}
            className={`rounded-lg py-1.5 transition-colors ${
              bucket === "toFinish"
                ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                : "text-[var(--m-fg-muted)]"
            }`}
          >
            待完赛({toFinishMatches.length})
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
            已完赛({finishedMatches.length})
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
              const executable = isMatchExecutable(m);
              return (
                <button
                  key={m.id}
                  type="button"
                  data-hotspot="true"
                  onClick={() => {
                    setSelectedMobileMatchId(m.id);
                    if (m.cardStatus === "unscheduled") {
                      ctx.navigate("F-02B", "push");
                      return;
                    }
                    if (!executable) {
                      setSelectedMobileDataTarget(m.disciplineId, "bracket");
                      ctx.navigate("F-02D", "push");
                      return;
                    }
                    if (m.cardStatus === "finished" || m.cardStatus === "toFinish") {
                      setSelectedMobileMatchEntryMode("live");
                      ctx.navigate("F-05", "push");
                      return;
                    }
                    ctx.navigate("F-05A", "push");
                  }}
                  className={`flex w-full flex-col gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-left transition-colors active:bg-[var(--m-subtle)] ${
                    !executable && m.cardStatus !== "unscheduled" ? "opacity-65" : ""
                  }`}
                >
                  <div className="w-full truncate text-[10.5px] font-semibold text-[var(--m-brand-text)]">
                    {formatMatchDisplayName(m, {
                      disciplineName: disciplineFullNameMap[m.disciplineId],
                    })}
                  </div>

                  <div className="flex w-full items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-semibold text-[var(--m-fg)]">
                        <span className="truncate">{m.home}</span>
                        <TeamSideBadge side="home" matchId={m.id} size="xs" />
                        <span
                          className={`shrink-0 font-mono text-[12.5px] ${
                            m.cardStatus === "toFinish"
                              ? "text-[var(--m-amber-text)]"
                              : "text-[var(--m-brand-text)]"
                          }`}
                        >
                          {m.cardStatus === "finished" || m.cardStatus === "toFinish"
                            ? `${m.homeScore ?? 0} : ${m.awayScore ?? 0}`
                            : "vs"}
                        </span>
                        <TeamSideBadge side="away" matchId={m.id} size="xs" />
                        <span className="truncate">{m.away}</span>
                      </div>
                      <div className="truncate text-[10.5px] text-[var(--m-fg-muted)]">
                        {m.date ? `${m.date} ${m.time ?? ""} · ${m.venue ?? ""}` : "时间待排"}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {!executable && m.cardStatus !== "unscheduled" ? (
                        <span className="inline-flex min-w-[44px] items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--m-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                          赛况
                        </span>
                      ) : (
                        <span
                          className={`inline-flex min-w-[44px] items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-medium ${st.badgeCls}`}
                        >
                          {st.label}
                        </span>
                      )}
                      <ChevronRight className="h-[18px] w-[18px] text-[var(--m-fg-faint)]" />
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

/** F-05A 比赛录入入口页（待录入点击卡片或扫码纸质《比赛记录单》二维码直接落地此页） */
function MatchEntryHubScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments } = useDrawState();
  const selectedId = useSelectedMobileMatchId();

  const allRealMatches = getMergedMatches()
    .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
    .filter((m) => m.status !== "locked");

  const match =
    allRealMatches.find((m) => m.id === selectedId) ??
    allRealMatches.find((m) => isMatchExecutable(m) && getMatchExecution(m.id).state !== "FINISHED") ??
    allRealMatches[0];

  const discipline = disciplines.find((d) => d.id === match?.disciplineId);
  const executable = match ? isMatchExecutable(match) : false;
  const exec = match ? getMatchExecution(match.id) : undefined;
  const isFinished = exec?.state === "FINISHED";
  const periods = discipline?.rules.matchDuration.periods ?? 2;
  const periodMinutes = discipline?.rules.matchDuration.periodMinutes ?? 15;

  const handleStartOcrImport = () => {
    if (!match) return;
    setSelectedMobileMatchId(match.id);
    setSelectedMobileMatchEntryMode("ocr");
    ctx.navigate("F-05", "push");
  };

  return (
    <PhoneViewport
      platform="app"
      title="比赛录入入口"
      canBack
      onBack={() => ctx.goBack("F-02")}
    >
      {!match ? (
        <div className="p-4 text-center text-[12px] text-[var(--m-fg-muted)]">暂无可录入场次</div>
      ) : !executable ? (
        <div className="p-4">
          <div className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-5 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="text-[14px] font-semibold text-[var(--m-fg)]">
              场{match.code} 对阵尚未落位
            </div>
            <div className="text-[11.5px] leading-relaxed text-[var(--m-fg-muted)]">
              当前对阵为「{match.home} vs {match.away}」，需等待上游比赛完赛或抽签落位后才可录入。
            </div>
            <button
              type="button"
              onClick={() => ctx.goBack("F-02")}
              className="w-full rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
            >
              返回比赛列表
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5 p-3.5">
          {/* 顶部场次核对头卡（扫码直达时先确认未扫错场次） */}
          <div className="rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="truncate font-semibold text-[var(--m-brand-text)]">
                {formatMatchDisplayName(match, {
                  disciplineName: discipline?.name ?? match.disciplineId,
                })}
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  isFinished
                    ? "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                }`}
              >
                {isFinished ? "已完赛" : "待录入"}
              </span>
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-2 text-[16px] font-bold text-[var(--m-fg)]">
              <span className="truncate">{match.home}</span>
              <TeamSideBadge side="home" matchId={match.id} size="sm" />
              <span className="shrink-0 font-mono text-[14px] text-[var(--m-brand-text)]">
                {isFinished ? `${exec?.homeScore ?? 0} : ${exec?.awayScore ?? 0}` : "vs"}
              </span>
              <TeamSideBadge side="away" matchId={match.id} size="sm" />
              <span className="truncate">{match.away}</span>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] text-[var(--m-fg-muted)]">
              <span>{match.stage}{match.round !== match.stage ? ` · ${match.round}` : ""}</span>
              <span>·</span>
              <span>{match.date ? `${match.date} ${match.time}` : "时间待排"}</span>
              {match.venue && (
                <>
                  <span>·</span>
                  <span>{match.venue}</span>
                </>
              )}
              <span>·</span>
              <span>{discipline?.format ?? "5人制"} {periods}×{periodMinutes}′</span>
            </div>
          </div>

          {isFinished ? (
            <div className="space-y-2.5">
              <button
                type="button"
                data-hotspot="true"
                onClick={() => {
                  setSelectedMobileMatchId(match.id);
                  setSelectedMobileMatchEntryMode("live");
                  ctx.navigate("F-05", "push");
                }}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] p-4 text-left transition-colors active:opacity-85"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--m-brand)] text-[var(--m-brand-fg)]">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[var(--m-fg)]">
                      查看与更正赛果
                    </div>
                    <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--m-fg-muted)]">
                      本场已完赛，可直接进入查看时间线、技术统计或更正比分留痕
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[var(--m-brand-text)]" />
              </button>

              <button
                type="button"
                data-hotspot="true"
                onClick={handleStartOcrImport}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-4 text-left transition-colors active:bg-[var(--m-subtle)]"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]">
                    <Camera className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[var(--m-fg)]">
                      重拍记录单核对
                    </div>
                    <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--m-fg-muted)]">
                      对照纸质《比赛记录单》重新拍照核对并覆盖赛果
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[var(--m-fg-faint)]" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="px-0.5 text-[11px] font-medium text-[var(--m-fg-muted)]">
                请选择本场比赛的录入方式
              </div>

              {/* 入口卡片 1：现场录入 */}
              <button
                type="button"
                data-hotspot="true"
                onClick={() => {
                  setSelectedMobileMatchId(match.id);
                  setSelectedMobileMatchEntryMode("live");
                  ctx.navigate("F-05", "push");
                }}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] p-4 text-left transition-colors active:opacity-85"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--m-brand)] text-[var(--m-brand-fg)]">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold text-[var(--m-fg)]">
                      现场实时录入
                    </div>
                    <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--m-fg-muted)]">
                      场边开球计时、主客双列一键记进球与红黄牌、换人并自动统计出场时长
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[var(--m-brand-text)]" />
              </button>

              {/* 入口卡片 2：拍照识别录入 */}
              <button
                type="button"
                data-hotspot="true"
                onClick={handleStartOcrImport}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-4 text-left transition-colors active:bg-[var(--m-subtle)]"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-brand-text)]">
                    <Camera className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold text-[var(--m-fg)]">
                      拍照识别录入
                    </div>
                    <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--m-fg-muted)]">
                      扫描或拍摄纸质《比赛记录单》，自动提取比分与事件草稿，复核后直接完赛
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[var(--m-fg-faint)]" />
              </button>
            </div>
          )}
        </div>
      )}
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
                {formatMatchDisplayName(match, { disciplineName })}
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
      goal: "与 PC 端「赛事概览」完全共享同一份 prototypeStore 实时数据，展示「设项 / 球队/运动员 / 比赛 / 表彰」核心数字并可点击钻取查看明细或直达处理。",
      pcCounterpart: "赛事概览（DashboardPage.tsx）",
      mobileOptimization: [
        "顶栏右上角放纯图标扫码按钮；手机界面内不放任何流程说明文字和副标题。",
        "顶部 4 张 2×2 可点击统计卡串联四大核心模块：「设项」进入设项与阶段页、「球队/运动员」进入分设项球队与阵容列表，数据直接来自 prototypeStore 与 drawStore。",
      ],
      phaseEvolution: [
        "在 PC 端或移动端执行排期、录分或审名单后，首页数字与待办实时联动更新。",
      ],
      entryAndCarrier: [
        "APP 稳态底部 4 Tab 第 1 项「首页」，纯赛事内管理，无前置赛事列表。",
      ],
      interactions: [
        {
          trigger: "点击「设项」统计卡",
          action: "向左滑入赛事设项总览页（查看全部设项、阶段设置并直达对应比赛与数据）",
          transition: "push",
          targetScreenId: "F-01A",
          targetLabel: "F-01A 赛事设项",
        },
        {
          trigger: "点击「球队/运动员」统计卡",
          action: "向左滑入分设项球队列表，点击球队查看运动员名单与领队/教练信息",
          transition: "push",
          targetScreenId: "F-01B",
          targetLabel: "F-01B 球队与运动员",
        },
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
        "设项卡：主数字为设项总数，副文案按各设项实时赛程推导「待编排 / 进行中 / 已完赛」；球队/运动员卡：总队数与总球员数。",
        "比赛卡：主数字为总场次，副文案以「已完赛」为主轴并在有待排期时附带「待排 N」；表彰卡：主数字明确标注「已颁」，副文案显示可颁项数或「全部已颁」。",
      ],
      edgeCases: [
        "多设项进度各自独立计算，互不阻塞。",
        "「表彰」卡片当前先跳转 F-03 数据统计页，「设项」与「球队/运动员」已实装钻取页（F-01A / F-01B / F-01C）。",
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
        "日期条采用「上行周几 + 下行日期」双行卡片；列表卡片左设项右时间场地、左对阵右 2 字精简状态按钮（待录入「录入」、待排期「排期」、已完赛「查看」、未落位占位「赛况」）与箭头同线对齐。",
        "点击「赛况」直接向左滑入该设项的独立对阵图二级页（F-02D），零中间弹窗与分支判断，看完点左上角 ‹ 无损回到列表原位置。",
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
          trigger: "点击「待录入」卡片或右上角「扫码」",
          action: "带着 matchId 向左滑入独立的「比赛录入入口页」，核对场次后选现场录入或拍照识别",
          transition: "push",
          targetScreenId: "F-05A",
          targetLabel: "F-05A 比赛录入入口",
        },
        {
          trigger: "点击「已完赛」卡片",
          action: "直接向左滑入「只读比赛战报页」（默认展示实况/统计/阵容，右上角点「更正」切入编辑态）",
          transition: "push",
          targetScreenId: "F-05",
          targetLabel: "F-05 只读战报 / 更正",
        },
        {
          trigger: "点击「赛况」占位卡片",
          action: "直接带着该设项向左滑入「对阵图」二级页（树图/轮次切换），点左上角 ‹ 返回比赛列表",
          transition: "push",
          targetScreenId: "F-02D",
          targetLabel: "F-02D 设项对阵图",
        },
      ],
      dataRules: [
        "列表数据由 getMergedMatches() 与 getMatchExecution() 实时计算，遵循「三态展示（未开始 / 录入中 / 已完赛）、两态结算（仅已完赛计入榜单与晋级）」，手机端操作完 PC 端立即同步。",
        "比赛名称全端统一为「设项名 · 阶段名 · [小组] · 轮次 · 场N」（设项内递增编号），避免跨设项重排打乱纸质记录单编号。",
      ],
      edgeCases: [
        "全部排完后，「待排期 N ›」自动隐藏。",
        "处于「录入中」的场次继续录入时不再提供 OCR 拍照入口，须先「清空重录」恢复待录入状态后再重扫。",
      ],
    },
  },
  {
    id: "F-03",
    code: "F-03",
    flowId: "flow-app-tabs",
    platform: "app",
    title: "数据（榜单与对阵）",
    shortDesc: "分设项实时计算积分榜、SVG 淘汰对阵树、球员榜（射手/MVP）及攻防纪律统计",
    render: (ctx) => <DataFoundationScreen ctx={ctx} />,
    spec: {
      goal: "按所选设项的真实赛制阶段，直连 prototypeStore / drawStore 实时展示赛况（循环赛积分榜 / 淘汰赛对阵图）、球员榜（射手榜 + 全场 MVP 榜）、红黄牌停赛预警与球队攻防纪律统计。",
      pcCounterpart: "数据统计（StatsAwardsPage.tsx）+ 淘汰赛对阵图（BracketPage.tsx）",
      mobileOptimization: [
        "顶部复用「长设项下拉触发 + 底部抽屉」切换 4 个设项，一级分栏固定为「赛况 | 球员榜 | 统计」，多阶段设项在赛况顶部配自适应下划线阶段切换栏，阶段参数说明收敛至底部。",
        "「球员榜」整合「射手榜」与「MVP 榜」并完全统一样式（榜首并列左亮绿条 + 排名圆标 + 出场场次副标题 + 默认 Top 10 可展开），其余榜单支持 Top 5~6 原地展开。",
        "淘汰赛对阵图在手机内提供可横滑 SVG 晋级树（实线晋级 + 虚线季军赛 + 最右侧最终名次结果列），并支持切换为轮次列表。",
      ],
      phaseEvolution: [
        "在「比赛」或「现场执裁」提交赛果后，积分榜排名、晋级落位、射手榜、停赛预警与球队射门/角球/犯规统计即时联动更新。",
      ],
      entryAndCarrier: ["APP 稳态底部 4 Tab 第 3 项「数据」。"],
      interactions: [
        {
          trigger: "点击顶部设项下拉条",
          action: "弹出设项选择抽屉，切换查看不同年级/组别的榜单与对阵",
          transition: "modal",
          targetLabel: "底部抽屉：选择设项",
        },
        {
          trigger: "点击对阵图中的已落位场次",
          action: "带着 matchId 向左滑入「现场执裁录分」查看详情或录入赛果",
          transition: "push",
          targetScreenId: "F-05",
          targetLabel: "F-05 现场执裁录分",
        },
      ],
      dataRules: [
        "顶部固定 3 栏：「赛况」按阶段切换并严格匹配该阶段真实赛制（淘汰展对阵树、循环展积分榜），「球员榜（射手/MVP）」与「统计（停赛红黄牌/球队榜）」按全设项汇总并隐藏阶段条。",
        "积分榜按设项 rules.pointsRule 计算，左侧绿条严禁写死第 1 行（积分榜按 rank <= 晋级数、射手/MVP 按 rank === 1 并列全亮）。",
        "射手榜不含乌龙与点球大战，MVP 按累计次数降序严格并列（不用场均）；停赛规则默认 2 黄停 1 场 / 1 红停 1 场（两黄变一红去除 2 黄只计 1 红，一黄一红均计），下场完赛自动核销，彻底移除「差 1 黄停赛」标签且 APP 不暴露放行次数。",
      ],
      edgeCases: [
        "未开打的后续循环阶段或待落位淘汰对阵明确显示待落位来源，避免空表误导。",
      ],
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
    id: "F-02D",
    code: "F-02D",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "设项对阵图",
    shortDesc: "点击「赛况」卡片直达 · 复用树图与轮次列表查看签位与晋级关系",
    render: (ctx) => <MatchBracketMobileScreen ctx={ctx} />,
    spec: {
      goal: "承载从比赛列表点击待落位（赛况）卡片后的轻量浏览页：直接展示当前设项的淘汰赛树图与轮次对阵，不写繁琐弹窗分支、不跳走底部 Tab。",
      pcCounterpart: "淘汰赛对阵图（BracketPage.tsx）",
      mobileOptimization: [
        "100% 复用「数据」模块的对阵树图与轮次列表组件，无论是未抽签的签位占位还是等待上游晋级，都能在树图里一目了然。",
        "保留顶部二级返回，看完点左上角 ‹ 秒回比赛列表原位置；对阵图内点击已落位场次也可直接去录入或查看战报。",
      ],
      phaseEvolution: ["待抽签阶段带「待抽签」标牌并提示在 PC 端落位；落位后自动解锁节点点击。"],
      entryAndCarrier: ["由 F-02 比赛列表点击任意「赛况」占位卡片直接推入。"],
      interactions: [
        {
          trigger: "点击树图或轮次中的已落位比赛",
          action: "待录入跳入 F-05A 录入入口，已完赛跳入 F-05 只读战报页",
          transition: "push",
          targetScreenId: "F-05A",
          targetLabel: "F-05A / F-05",
        },
        {
          trigger: "点击左上角「‹」",
          action: "无损返回 F-02 比赛列表",
          transition: "pop",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛",
        },
      ],
      dataRules: ["通过 selectedMobileDataTarget.disciplineId 锁定当前设项并订阅 drawStore 实时刷新。"],
      edgeCases: ["未落位节点点击时仅轻提示等待落位，不套娃弹窗。"],
    },
  },
  {
    id: "F-05A",
    code: "F-05A",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "比赛录入入口",
    shortDesc: "点击待录入或扫纸质记录单二维码落地 · 场次核对 + 现场/拍照双入口卡片",
    render: (ctx) => <MatchEntryHubScreen ctx={ctx} />,
    spec: {
      goal: "作为「待录入」点击卡片与扫码纸质《比赛记录单》二维码的统一落地页：首屏确认场次与对阵无误，再由「现场实时录入 / 拍照识别录入」两张独立大卡片清晰分流。",
      pcCounterpart: "比赛与赛果 / 比赛记录单扫码直达",
      mobileOptimization: [
        "用独立页面替代底部弹窗，承载扫码直达落地，顶部先展示设项、场次号、时间场地、人制与对阵核对卡，避免扫错场次。",
        "待录入场次呈现两张独立大卡片：「现场实时录入」与「拍照识别录入」，点击直接带着 entryMode 进入 F-05；已完赛场次进入则优先展示「查看与更正赛果」，少一步冗余选择。",
      ],
      phaseEvolution: [
        "待录入态：展示双卡片分流；已完赛态：优先引导进入赛果核对与更正；未落位占位场次：直接阻断并提示返回。",
      ],
      entryAndCarrier: [
        "点击 F-02 列表中的「待录入」卡片，或点击「首页 / 比赛」右上角扫码图标进入。",
      ],
      interactions: [
        {
          trigger: "点击「现场实时录入」卡片",
          action: "写入 entryMode='live' 并向左滑入 F-05 现场执裁控制台",
          transition: "push",
          targetScreenId: "F-05",
          targetLabel: "F-05 现场执裁录分",
        },
        {
          trigger: "点击「拍照识别录入」卡片",
          action: "拍照识别后直接导入数据进入 F-05 现场录入页，顶部提示识别成功并引导核对完赛",
          transition: "push",
          targetScreenId: "F-05",
          targetLabel: "F-05 现场执裁录分",
        },
      ],
      dataRules: [
        "通过 selectedMobileMatchId 读取当前比赛，并写入 selectedMobileMatchEntryMode='ocr' 直达 F-05；仅待录入态提供 OCR 入口（录入中须先清空回退）。",
        "服务端按清洗规则分离出 100% 合法的 validData 直通导入 F-05（首发超额按置信度优先截断，问题行跳过不污染现场记录）；原图随赛果永久归档。",
      ],
      edgeCases: [
        "未落位占位场次（TBC）展示上游未落位阻断说明并返回列表。",
      ],
    },
  },
  {
    id: "F-05",
    code: "F-05",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "现场执裁录分",
    shortDesc: "主客左右对称花名册 + 阶梯计时与防误触返回 + 顶部完赛核对抽屉（直连 PC）",
    render: (ctx) => <MatchLiveMobileScreen ctx={ctx} />,
    spec: {
      goal: "承载场边单手实时执裁与赛后更正：主客对称花名册免切换录事件、阶梯式防误触计时与随时归零、首发锁定与替补极简换上、可编辑场节/时间的快捷补录、防误触退出护栏、以及顶部完赛核对抽屉（直连 PC 比赛记录单与榜单）。",
      pcCounterpart: "单场《比赛记录单》（MatchDetailPage.tsx）",
      mobileOptimization: [
        "主客左右对称双列花名册 + 球衣视觉口径：左主右客镜像排版（主队号在左、客队号在右）避免来回切换队伍；场上球员使用对应队服色实心圆号码，替补席统一使用无色灰底空心圆号码（沿用 PC 口径）以清晰区隔；点顶部「主 / 客」圆形色标可随时修改双方球衣色。",
        "阶梯式计时控制与加时规则联动（暂停 < 切节/进加时 < 本节归零 < 全部归零）：右键承接高频「开始 / 暂停 / 继续 / 开球」；左键平时为「切节」，仅当「淘汰赛 + 设项选先加时再点球 + 常规打平」时才解锁加时节次（按 extraPeriods 展开）并在末节显示「进加时」（伤停补时归属对应半场延续走表，不单设场节）。高危操作收纳至点击时钟打开的「场节与计时调整」抽屉：抽屉内全部为草稿态，可编辑 MM:SS、±1/+5 分与「本节归零」，底部明确「取消 / 保存更改」双主键，最底部独立弱化「全部归零（回到 00:00）」且有事件时二次确认仅清时钟。",
        "替补席「极简换上」防脏数据机制 + 红牌独立分区：点场上球员打开 10 类快捷事件抽屉；点替补席球员不会进入记事件，而是打开极简「换 {球员} 上场」抽屉完成 1 步换人（场上不强制满员，允许缺人少打或替补未满直接上场）。收到红牌的球员自动停止计算出场时长，并移入「已罚下」独立分区防止误换上，同时仍可点击补录罚下前的过往事件；保留场上球员行内「⇄」双向换人。",
        "个人事件抽屉支持场节与时间编辑（随时补录过往事件）：抽屉顶部为单行紧凑区（左侧分段式场节选择器 + 右侧无箭头纯数字 MM:SS 时钟胶囊），默认带入当前计时器场节与两位补零时间；裁判可在不离开弹窗的情况下直接改选场节或手动输入分:秒，灵活实现过往遗漏事件的即时补录。",
        "释放花名册视口 + 防误触完赛与退出保护：撤销底部占用空间且整场仅用一次的「取消 / 确认完赛」大按钮栏，底部仅保留单行只读最新事件播报条直达「记录」双向时间线（去除外露撤销防误触）；顶部精简为「统计 / ••• / 完赛（或保存）」，点击「完赛」弹出终场核对抽屉二次确认（含点球大战/MVP/更正原因）；保留左上角「<」返回键但若已开赛或有未提交改动必弹拦截抽屉（真机直播中禁用系统侧滑返回并支持本地草稿断点续记）；「•••」已移除检录锁定开关，仅留主客弃权与草稿清空/撤回完赛。",
      ],
      phaseEvolution: [
        "未开赛（pre）：主客列头可各自点「首发」勾选本场首发（受设项人制上限校验）并同步持久化；无改动时点左上角「<」可直接返回。",
        "进行中 / 中场休息（live / halftime）：主客双列分「场上 / 替补」两区，支持双向换人并按秒计算累计出场时长；点「切节」暂停进入节间休息，支持无痛批量勾选调阵，再点「开球」时自动在下一节 00:00 合并生成换人事件；点返回需经确认抽屉。",
        "已完赛默认只读战报 + 右上角显式「更正」：由 F-02 点击「查看」卡片进入时，默认展示「比赛战报」只读页（隐藏计时器防误改，平铺「实况 / 统计 / 阵容」三分段，支持直接浏览双向中心轴时间线、7 项统计与首发/替补出场时长）；确需改分或改事件时点击右上角「更正」即切入编辑态，保存时留痕；也可在「••• → 撤回完赛」带原因撤回。",
      ],
      entryAndCarrier: [
        "由 F-05A「比赛录入入口」选择「现场实时录入 / 拍照识别录入」，或由 F-02 点击「已完赛（查看）」卡片直达进入。",
      ],
      interactions: [
        {
          trigger: "点击主/客「场上」球员行",
          action: "打开个人快捷事件抽屉（顶部可改场节与分:秒以补录，下方含 10 类事件、换下该球员、设为全场 MVP）",
          transition: "modal",
          targetLabel: "抽屉：快捷事件录入与补录",
        },
        {
          trigger: "点击「替补」球员行（或场上「⇄」）",
          action: "打开极简「换 XX 上场」抽屉（或行内点选替补），1 步完成换人并写入时间线与出场时长",
          transition: "modal",
          targetLabel: "抽屉：替补换上 / 双向换人",
        },
        {
          trigger: "点击计时条中间「场节 + 时钟」",
          action: "打开草稿态「场节与计时调整」抽屉，支持编辑 MM:SS、±1/+5 分钟、「本节归零」、切换合法场节及「取消 / 保存更改」，底部独立弱化「全部归零」",
          transition: "modal",
          targetLabel: "抽屉：草稿调时与分级归零",
        },
        {
          trigger: "点击底部只读播报条",
          action: "拉起 PC 同款双向时间线抽屉，统一用于回看与精准纠错（单条 ✎ 分:秒/类型改写及 🗑 删除）",
          transition: "modal",
          targetLabel: "抽屉：双向时间线（只读回看与纠错）",
        },
        {
          trigger: "点击顶部「统计 / ••• / 主客球衣圆点」",
          action: "分别打开 7 项技术统计与出场时长抽屉、弃权/清空/撤回完赛抽屉、双方球衣配色抽屉",
          transition: "modal",
          targetLabel: "抽屉：统计 / 更多 / 球衣设置",
        },
        {
          trigger: "点击顶部右上角「完赛 / 保存」",
          action: "打开「终场核对与完赛」抽屉汇总比分/点球大战/MVP，确认后调用 submitMatchResult 同步 PC 并返回",
          transition: "modal",
          targetLabel: "抽屉：终场核对与提交",
        },
        {
          trigger: "点击左上角「‹」",
          action: "未开赛且无改动直接返回；已开赛或有未提交改动弹出防误触确认抽屉（「继续执裁」为主操作）",
          transition: "pop",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛",
        },
      ],
      dataRules: [
        "事件写入 exact 分:秒（minute + second）与所属场节（period），全端统一采用「场节 + 本节时间」（每节从 00:00 开始，如「下半场 04:23」；仅内部算出场时长时按前序节次累加）。时间选填，秒可编辑且默认 00（只填分记为 MM:00），分 0–150、秒 00–59。",
        "事件与阵容边界：无需「任意球未进」，任意球只统计直接破门「任意球进」；APP 场上最少必须保留 1 名球员防止全员换下无法开赛；赛果更正允许修改首发；单场两黄变一红只计 1 红，一黄一红则黄红均计；红牌入「已罚下」若有准确时间仅允许罚下前补录非红黄牌事件、若无时间则全场可补录非红黄牌事件。",
        "归零保护：若 events.length > 0，点全部归零会关闭调时抽屉并弹确认框，确认后仅重置计时器为未开赛 00:00，不清空已录入事件。",
      ],
      edgeCases: [
        "空白默认 0:0 点完赛弹出二次确认（启动过计时或有任意事件直接放行）；淘汰赛禁止平局完赛，点球大战只填总比分且只拦截平局，不计入射手榜；12.11 版本下一轮/下一阶段已落位暂禁改分更正。",
        "弃权场次完整保留全部已录及补录的真实个人事件（不锁定花名册），系统自动按弃权规则兜底官方裁定比分（开启保留大比分且胜方净胜 > 3 球保留实际比分，其余一律兜底 0:3/3:0）。",
        "当某节运行超过单节规定时长（常规 periodMinutes / 加时 extraPeriodMinutes），视作含伤停补时继续走表并在计时条下方给出温馨提示，不强制锁死计时。",
        "对阵未落位占位场次（TBC）进入时展示拦截说明卡片，阻止误录。",
      ],
    },
  },
];
