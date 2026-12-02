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
  formatMatchEventLabel,
  getMatchExecution,
  getMergedMatches,
  isMatchExecutable,
  submitMatchResult,
  toggleMatchCheckIn,
  usePrototypeState,
  type MatchEventItem,
} from "@/lib/prototypeStore";
import { getWeekdayLabel } from "@/lib/scheduleEngine";
import { toast } from "@/lib/toast";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  setSelectedMobileMatchEntryMode,
  setSelectedMobileMatchId,
  useSelectedMobileMatchId,
} from "../mobileSelection";
import { DataFoundationScreen } from "./DataMobileScreen";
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
      title="第四届校长杯联赛"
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
    label: "排期",
    badgeCls: "bg-[var(--m-sky-soft)] text-[var(--m-sky-text)]",
  },
  pending: {
    label: "录入",
    badgeCls: "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]",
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

  const [disciplineId, setDisciplineId] = React.useState<string>("all");
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);
  const [entryChoiceMatch, setEntryChoiceMatch] = React.useState<{
    id: string;
    code: string;
    home: string;
    away: string;
  } | null>(null);
  const [bracketPreviewMatch, setBracketPreviewMatch] = React.useState<{
    disciplineName: string;
    stage: string;
    round: string;
    code: string;
    home: string;
    away: string;
  } | null>(null);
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
                      setBracketPreviewMatch({
                        disciplineName: disciplineFullNameMap[m.disciplineId] ?? m.disciplineId,
                        stage: m.stage,
                        round: m.round,
                        code: m.code,
                        home: m.home,
                        away: m.away,
                      });
                      return;
                    }
                    if (m.cardStatus === "finished") {
                      setSelectedMobileMatchEntryMode("live");
                      ctx.navigate("F-05", "push");
                      return;
                    }
                    setEntryChoiceMatch({
                      id: m.id,
                      code: m.code,
                      home: m.home,
                      away: m.away,
                    });
                  }}
                  className={`flex w-full flex-col gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-left transition-colors active:bg-[var(--m-subtle)] ${
                    !executable && m.cardStatus !== "unscheduled" ? "opacity-65" : ""
                  }`}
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
                      {!executable && m.cardStatus !== "unscheduled" ? (
                        <span className="inline-flex min-w-[44px] items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--m-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                          对阵
                        </span>
                      ) : (
                        <span
                          className={`inline-flex min-w-[44px] items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-medium ${st.badgeCls}`}
                        >
                          {st.label}
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 text-[var(--m-fg-faint)]" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 待落位场次：查看对阵来源底部抽屉 */}
      <MobileBottomSheet
        open={Boolean(bracketPreviewMatch)}
        onClose={() => setBracketPreviewMatch(null)}
        title={
          bracketPreviewMatch
            ? `场${bracketPreviewMatch.code} · 对阵落位说明`
            : "查看对阵"
        }
      >
        {bracketPreviewMatch && (
          <div className="space-y-3 text-[12px]">
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--m-brand-text)]">
                {bracketPreviewMatch.disciplineName} · {bracketPreviewMatch.stage}
                {bracketPreviewMatch.round !== bracketPreviewMatch.stage
                  ? ` · ${bracketPreviewMatch.round}`
                  : ""}
              </div>
              <div className="mt-2 flex items-center justify-center gap-2 text-[14px] font-bold text-[var(--m-fg)]">
                <span>{bracketPreviewMatch.home}</span>
                <span className="text-[11.5px] font-normal text-[var(--m-fg-muted)]">vs</span>
                <span>{bracketPreviewMatch.away}</span>
              </div>
              <p className="mt-2 text-center text-[11px] text-[var(--m-fg-muted)]">
                当前对阵仍在等待上游比赛完赛或阶段抽签落位，落位后自动开放录分。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBracketPreviewMatch(null)}
              className="w-full rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
            >
              知道了
            </button>
          </div>
        )}
      </MobileBottomSheet>

      {/* 录入方式分流抽屉：现场实时记录 / 拍照识别补录 */}
      <MobileBottomSheet
        open={Boolean(entryChoiceMatch)}
        onClose={() => setEntryChoiceMatch(null)}
        title={
          entryChoiceMatch
            ? `场${entryChoiceMatch.code} · ${entryChoiceMatch.home} vs ${entryChoiceMatch.away}`
            : "选择录入方式"
        }
      >
        {entryChoiceMatch && (
          <div className="space-y-2.5 text-[12.5px]">
            <button
              type="button"
              onClick={() => {
                setSelectedMobileMatchId(entryChoiceMatch.id);
                setSelectedMobileMatchEntryMode("live");
                setEntryChoiceMatch(null);
                ctx.navigate("F-05", "push");
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] px-3.5 py-3 text-left"
            >
              <div>
                <div className="font-semibold text-[var(--m-brand-text)]">现场实时记录</div>
                <div className="mt-0.5 text-[11px] text-[var(--m-fg-muted)]">
                  开球计时 · 首发与两步换人 · 点背号快录事件并统计出场时长
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-brand-text)]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedMobileMatchId(entryChoiceMatch.id);
                setSelectedMobileMatchEntryMode("ocr");
                setEntryChoiceMatch(null);
                ctx.navigate("F-05", "push");
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3.5 py-3 text-left"
            >
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-[var(--m-fg)]">
                  <Camera className="h-3.5 w-3.5 text-[var(--m-brand-text)]" />
                  拍照识别补录
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--m-fg-muted)]">
                  拍纸质《比赛记录单》自动识别比分与明细，核对后直接完赛
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-fg-faint)]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedMobileMatchId(entryChoiceMatch.id);
                setSelectedMobileMatchEntryMode("quick");
                setEntryChoiceMatch(null);
                ctx.navigate("F-05", "push");
              }}
              className="w-full py-1.5 text-center text-[11.5px] text-[var(--m-fg-muted)] underline decoration-dotted"
            >
              直接填最终比分 / 弃权判负
            </button>
          </div>
        )}
      </MobileBottomSheet>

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
      goal: "与 PC 端「赛事概览」完全共享同一份 prototypeStore 实时数据，展示「设项 / 参赛 / 比赛 / 表彰」核心数字并可点击直达处理。",
      pcCounterpart: "赛事概览（DashboardPage.tsx）",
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
        "日期条采用「上行周几 + 下行日期」双行卡片；列表卡片左设项右时间场地、左对阵右 2 字精简状态按钮（待录入「录入」、待排期「排期」、已完赛「查看」、未落位占位「对阵」）与箭头同线对齐。",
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
    title: "数据（榜单与对阵）",
    shortDesc: "分设项实时计算积分榜、SVG 淘汰对阵树、射手榜及攻防纪律统计",
    render: (ctx) => <DataFoundationScreen ctx={ctx} />,
    spec: {
      goal: "按所选设项的真实赛制阶段，直连 prototypeStore / drawStore 实时展示循环赛积分榜、淘汰赛对阵图、射手榜、红黄牌停赛预警、球队攻防纪律统计、MVP 榜与设项表彰闭环。",
      pcCounterpart: "榜单与表彰（StatsAwardsPage.tsx）+ 淘汰赛对阵图（BracketPage.tsx）",
      mobileOptimization: [
        "顶部复用「长设项下拉触发 + 底部抽屉」切换 4 个设项，二级分栏按设项真实阶段动态显隐（无循环赛不显积分榜，无淘汰赛不显对阵图）。",
        "截断策略因榜而异：积分榜全量展示不截断并高亮晋级区；射手榜采用标准竞技并列排名默认 Top 10，超 10 人支持原地展开；红黄牌/MVP/球队统计默认展示 Top 5~6 并支持原地展开。",
        "淘汰赛对阵图在手机内提供可横滑 SVG 晋级树（实线晋级+虚线季军赛+轮次快跳），并支持切换为轮次列表。",
      ],
      phaseEvolution: [
        "在「比赛」或「现场执裁」提交赛果后，积分榜排名、晋级落位、射手榜、停赛预警与球队射门/角球/犯规统计即时联动更新；全设项完赛后可在「统计 → 表彰与奖项预览」直接结项颁榜。",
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
        {
          trigger: "点击统计页底部「表彰与奖项预览」",
          action: "弹出本设项实时奖项抽屉，全部完赛后可直接确认结项",
          transition: "modal",
          targetLabel: "底部抽屉：设项表彰预览",
        },
      ],
      dataRules: [
        "积分榜按设项 rules.pointsRule 计算，排序依次为积分、净胜球、进球数。",
        "射手榜遵循零值隐藏且过滤弃权比分；红黄牌停赛按设项 suspensionRule（如 3 黄停 1 场 / 1 红停 1 场）实时标红预警。",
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
    id: "F-05",
    code: "F-05",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "现场执裁录分",
    shortDesc: "主客左右对称花名册 + 阶梯式计时控制 + 抽屉式时间线纠错与技术统计（直连 PC）",
    render: (ctx) => <MatchLiveMobileScreen ctx={ctx} />,
    spec: {
      goal: "承载场边单手实时执裁与赛后更正：主客对称花名册免切换录事件、阶梯式防误触计时与随时归零、首发锁定与替补极简换上、可编辑场节/时间的快捷补录、双向时间线纠错与技术统计（直连 PC 比赛记录单与榜单）。",
      pcCounterpart: "单场《比赛记录单》（MatchDetailPage.tsx）",
      mobileOptimization: [
        "主客左右对称双列花名册 + 球衣视觉口径：左主右客镜像排版（主队号在左、客队号在右）避免来回切换队伍；场上球员使用对应队服色实心圆号码，替补席统一使用无色灰底空心圆号码（沿用 PC 口径）以清晰区隔；点顶部「主 / 客」圆形色标可随时修改双方球衣色。",
        "阶梯式计时控制（暂停 < 切节 < 归零）：右键承接高频「开始 / 暂停 / 继续 / 开球」；左键固定为「切节」（仅进行中且非末节可用，永不变身归零）；高危「归零计时器」收纳至点击中间时钟弹出的「场节与计时调整」抽屉底部——无需等到小节结束，进行中、暂停或中场休息时随时可归零；已有事件时先弹二次确认且仅归零时钟不删事件；计时器采用足球全场累计口径（如 2×12′ 切节后下半场从 12:00 继续累计）。",
        "替补席「极简换上」防脏数据机制：点场上球员打开 10 类快捷事件抽屉；点替补席球员不会进入记事件，而是直接打开极简「换 {球员} 上场」抽屉，点选本队任一场上球员即完成 1 步换人（场上未满编制时支持直接替补上场），彻底防止未登场球员挂统计；同时保留场上球员行内「⇄」发起向下的双向换人操作。",
        "个人事件抽屉支持场节与时间编辑（随时补录过往事件）：抽屉顶部为单行紧凑区（左侧分段式场节选择器 + 右侧无箭头纯数字 MM:SS 时钟胶囊），默认带入当前计时器场节与两位补零时间；裁判可在不离开弹窗的情况下直接改选场节或手动输入分:秒，灵活实现过往遗漏事件的即时补录。",
        "播报、时间线与统计职责分离：底部最新事件条整条只读，取消裸露的「撤销」与「+ 球队事件」以防误触，点击播报条或右上「记录」拉起 PC 同款双向时间线专注回看、撤销/恢复、行内 ✎ 纠错与 🗑 删除（时间线内不放补录入口，仅队伍未录花名册时在列内保留「+ 记球队事件」兜底）；7 项纯整数技术统计与出场时长自动累计收进顶部「统计」抽屉，弃权/识图草稿/清空/撤回完赛收进「•••」。",
      ],
      phaseEvolution: [
        "未开赛（pre）：主客列头可各自点「首发」勾选本场首发（受设项人制上限校验）并同步持久化；此时点记录事件默认不填时间，亦可手填分:秒。",
        "进行中 / 中场休息（live / halftime）：主客双列分「场上 / 替补」两区，支持双向换人并按秒计算累计出场时长；点「切节」暂停进入节间休息，支持无痛批量勾选调阵，再点「开球」时自动在下一节 00:00 合并生成换人事件。",
        "已完赛（FINISHED）：支持重新进入更正比分、增删改时间线事件、改期换人或调整 MVP；也可在「••• → 撤回完赛并清空重录」带原因撤回（受下游淘汰赛完赛与设项封榜拦截）。",
      ],
      entryAndCarrier: [
        "从「比赛」Tab 点击「录入 / 查看」卡片，或点击右上角扫码图标直接进入。",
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
          action: "打开场节与计时调整抽屉，可 ±1/+5 分钟微调、切换场节或随时点底部「归零计时器」",
          transition: "modal",
          targetLabel: "抽屉：调时与随时归零",
        },
        {
          trigger: "点击底部播报条或顶部「记录」按钮",
          action: "拉起 PC 同款双向时间线抽屉，统一执行撤销、恢复、行内 ✎ 分:秒/类型改写及 🗑 删除",
          transition: "modal",
          targetLabel: "抽屉：双向时间线（只读回看与纠错）",
        },
        {
          trigger: "点击顶部「统计 / ••• / 主客球衣圆点」",
          action: "分别打开 7 项技术统计与出场时长抽屉、弃权/识图/撤回抽屉、双方球衣配色抽屉",
          transition: "modal",
          targetLabel: "抽屉：统计 / 更多 / 球衣设置",
        },
        {
          trigger: "点击「确认完赛 / 保存更正」或左上角「‹」",
          action: "调用 submitMatchResult 同步比分、首发、事件时间线与出场时长并返回比赛列表",
          transition: "pop",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛",
        },
      ],
      dataRules: [
        "事件写入 exact 分:秒（minute + second）与所属场节（period）；同场第 2 张黄牌自动追加 note=\"两黄变一红\" 的红牌事件；常规赛手动改比分时记为「仅比分」兜底。",
        "归零保护：若 events.length > 0，点归零会关闭调时抽屉并弹确认框，确认后仅重置计时器为未开赛 00:00，不清空已录入事件。",
      ],
      edgeCases: [
        "淘汰赛常规打平须填写点球大战比分；选主/客「弃权判负」自动按设项规则预设 3:0。",
        "当某节运行超过单节规定时长（periodMinutes），计时条下方弹出温馨提示（不强制锁死计时），方便裁判补时后手点「切节」或「确认完赛」。",
        "对阵未落位占位场次（TBC）进入时展示拦截说明卡片，阻止误录。",
      ],
    },
  },
];
