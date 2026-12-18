import * as React from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  BarChart3,
  Check,
  Clock,
  Minus,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { type Student } from "@/lib/data";
import {
  computePlayerPlayingTimes,
  computeScoresFromEvents,
  evaluateFifaForfeit,
  eventTotalSeconds,
  formatDurationMMSS,
  formatEventTime,
  formatMatchDisplayName,
  formatMatchEventLabel,
  getEventScoreDelta,
  getExpectedStartersCount,
  getJerseyColor,
  getMatchExecution,
  getMatchPeriodOptions,
  getMergedMatches,
  getPeriodDurationSeconds,
  getPeriodStartSeconds,
  getRosterForEntry,
  isMatchExecutable,
  isPersonalGoalEvent,
  JERSEY_COLORS,
  resetMatchExecution,
  saveMatchDraft,
  submitMatchResult,
  swapMatchHomeAway,
  updateMatchJerseys,
  updateMatchStarters,
  usePrototypeState,
  validateMatchEventTime,
  type ForfeitScoreMode,
  type JerseyColorKey,
  type MatchEventItem,
  type MatchEventType,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  useSelectedMobileMatchEntryMode,
  useSelectedMobileMatchId,
} from "../mobileSelection";
import type { MobileScreenContext } from "../types";

const SCORE_EVENTS: { type: MatchEventType; label: string }[] = [
  { type: "goal", label: "进球" },
  { type: "penalty_goal", label: "点球进" },
  { type: "free_kick_goal", label: "任意球直接破门" },
  { type: "shot_miss", label: "射偏/被扑" },
  { type: "penalty_miss", label: "点球未进" },
  { type: "own_goal", label: "乌龙球" },
];

const DISCIPLINE_EVENTS: { type: MatchEventType; label: string }[] = [
  { type: "corner", label: "角球" },
  { type: "foul", label: "犯规" },
  { type: "yellow", label: "黄牌" },
  { type: "red", label: "红牌" },
];

const EDITABLE_EVENT_OPTIONS: { value: MatchEventType; label: string }[] = [
  ...SCORE_EVENTS,
  ...DISCIPLINE_EVENTS,
].map((e) => ({ value: e.type, label: e.label }));

function playerLabel(s: Student) {
  return `${s.number}号 ${s.name}`;
}

function parseTimeInputs(minStr: string, secStr: string): { minute?: number; second?: number } {
  const mTrim = minStr.trim();
  const sTrim = secStr.trim();
  if (!mTrim && !sTrim) return { minute: undefined, second: undefined };
  const rawMin = mTrim ? Number(mTrim) : 0;
  const minute = Number.isFinite(rawMin) ? Math.max(0, Math.round(rawMin)) : 0;
  const rawSec = sTrim ? Number(sTrim) : 0;
  const second = Number.isFinite(rawSec) ? Math.min(59, Math.max(0, Math.round(rawSec))) : 0;
  return { minute, second };
}

/** 移动端统一事件图标（与 PC 端口径一致：进球用足球，红黄牌用方块） */
function MobileEventIcon({
  type,
  className = "",
  title,
}: {
  type: MatchEventType;
  className?: string;
  title?: string;
}) {
  if (type === "yellow") {
    return (
      <span
        title={title ?? "黄牌"}
        className={`inline-block h-3 w-2 shrink-0 rounded-[2px] border border-amber-500 bg-amber-400 ${className}`}
      />
    );
  }
  if (type === "red") {
    return (
      <span
        title={title ?? "红牌"}
        className={`inline-block h-3 w-2 shrink-0 rounded-[2px] border border-red-700 bg-red-600 ${className}`}
      />
    );
  }
  if (type === "sub") {
    return (
      <ArrowLeftRight
        className={`h-3.5 w-3.5 shrink-0 text-[var(--m-brand-text)] ${className}`}
      />
    );
  }
  if (type === "goal" || type === "free_kick_goal" || type === "penalty_goal") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`h-3.5 w-3.5 shrink-0 text-emerald-500 ${className}`}
        aria-label={title}
      >
        {title && <title>{title}</title>}
        <circle
          cx="12"
          cy="12"
          r="9.5"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <polygon points="12,7.5 15.8,10.3 14.3,14.8 9.7,14.8 8.2,10.3" fill="currentColor" />
        <path
          d="M12 2.8V7.5M20.7 9.2L15.8 10.3M17.5 19.6L14.3 14.8M6.5 19.6L9.7 14.8M3.3 9.2L8.2 10.3"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (type === "own_goal") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`h-3.5 w-3.5 shrink-0 text-rose-500 ${className}`}
        aria-label={title ?? "乌龙球"}
      >
        <circle
          cx="12"
          cy="12"
          r="9.5"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <polygon
          points="12,8.2 15,10.4 13.9,14 10.1,14 9,10.4"
          fill="currentColor"
          fillOpacity="0.45"
        />
        <path d="M5.5 18.5L18.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === "shot_miss") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`h-3.5 w-3.5 shrink-0 text-slate-400 ${className}`}
      >
        <circle
          cx="12"
          cy="12"
          r="8.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeDasharray="3 2.5"
        />
        <path
          d="M9 15L15 9M15 9H11M15 9V13"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (type === "corner") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`h-3.5 w-3.5 shrink-0 text-sky-500 ${className}`}
      >
        <path d="M6 20V4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M6 5L17.5 8.5L6 12Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (type === "penalty_miss") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`h-3.5 w-3.5 shrink-0 text-orange-500 ${className}`}
      >
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M9 9L15 15M15 9L9 15"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`h-3.5 w-3.5 shrink-0 text-amber-500 ${className}`}
    >
      <path
        d="M12 3.8L21 19.2H3L12 3.8Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M12 9.5V13.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="16.7" r="1" fill="currentColor" />
    </svg>
  );
}

export function MatchLiveMobileScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines, entries, closedDisciplineIds } = usePrototypeState();
  const selectedId = useSelectedMobileMatchId();
  const entryMode = useSelectedMobileMatchEntryMode();
  const allMatches = getMergedMatches().filter((m) => m.status !== "locked");
  const match =
    allMatches.find((m) => m.id === selectedId) ??
    allMatches.find((m) => isMatchExecutable(m) && getMatchExecution(m.id).state !== "FINISHED") ??
    allMatches[0];
  const executable = match ? isMatchExecutable(match) : false;
  const exec = match ? getMatchExecution(match.id) : undefined;
  const discipline = disciplines.find((d) => d.id === match?.disciplineId);

  const periods = discipline?.rules.matchDuration.periods ?? 2;
  const periodMinutes = discipline?.rules.matchDuration.periodMinutes ?? 15;
  const periodSec = periodMinutes * 60;
  const fullMatchSec = periods * periodSec;
  const isKnockout = Boolean(match?.stage.includes("淘汰") || match?.stage.includes("资格"));
  const extraRule = discipline?.rules.knockoutTieRule;
  const extraEnabledByRule = isKnockout && extraRule?.mode === "extra_time_then_penalties";
  const extraPeriods = extraEnabledByRule ? Math.max(1, extraRule?.extraPeriods ?? 2) : 0;
  const extraPeriodMinutes = extraRule?.extraPeriodMinutes ?? 5;
  const expectedStarters = getExpectedStartersCount(discipline?.format);
  const minStartPlayers = discipline?.rules.minStartPlayers ?? Math.min(expectedStarters, 3);

  const homeEntry = match
    ? entries.find((e) => e.disciplineId === match.disciplineId && e.shortName === match.home)
    : undefined;
  const awayEntry = match
    ? entries.find((e) => e.disciplineId === match.disciplineId && e.shortName === match.away)
    : undefined;

  const homeRoster = React.useMemo(
    () => (homeEntry ? getRosterForEntry(homeEntry).filter((s) => s.status !== "已驳回") : []),
    [homeEntry]
  );
  const awayRoster = React.useMemo(
    () => (awayEntry ? getRosterForEntry(awayEntry).filter((s) => s.status !== "已驳回") : []),
    [awayEntry]
  );

  const defaultStartersOf = React.useCallback(
    (roster: Student[]) => roster.slice(0, expectedStarters).map(playerLabel),
    [expectedStarters]
  );

  // 核心比赛状态
  const [resultType, setResultType] = React.useState<"normal" | "forfeit">(
    exec?.resultType ?? "normal"
  );
  const [forfeitSide, setForfeitSide] = React.useState<"home" | "away">(
    exec?.forfeitSide ?? "away"
  );
  const [forfeitScoreMode, setForfeitScoreMode] = React.useState<ForfeitScoreMode>(
    exec?.forfeitScoreMode ?? "default_penalty"
  );
  const [moreSelection, setMoreSelection] = React.useState<
    "forfeit_home" | "forfeit_away" | "swap_sides" | "clear" | null
  >(null);
  const [clearConfirmOpen, setClearConfirmOpen] = React.useState(false);
  const [homeJersey, setHomeJersey] = React.useState<JerseyColorKey>(exec?.homeJersey ?? "red");
  const [awayJersey, setAwayJersey] = React.useState<JerseyColorKey>(exec?.awayJersey ?? "blue");
  const [events, setEvents] = React.useState<MatchEventItem[]>(exec?.events ?? []);
  const [scoreMode, setScoreMode] = React.useState<"auto" | "manual">("auto");
  const [manualHome, setManualHome] = React.useState<string>(String(exec?.homeScore ?? 0));
  const [manualAway, setManualAway] = React.useState<string>(String(exec?.awayScore ?? 0));
  const [penaltyHome, setPenaltyHome] = React.useState<string>(
    exec?.penaltyHome !== undefined ? String(exec.penaltyHome) : ""
  );
  const [penaltyAway, setPenaltyAway] = React.useState<string>(
    exec?.penaltyAway !== undefined ? String(exec.penaltyAway) : ""
  );
  const [mvp, setMvp] = React.useState<string>(exec?.mvp ?? "");
  const [reason, setReason] = React.useState<string>("");

  // 首发名单
  const [homeStarters, setHomeStarters] = React.useState<string[]>(() =>
    exec?.homeStarters?.length ? exec.homeStarters : defaultStartersOf(homeRoster)
  );
  const [awayStarters, setAwayStarters] = React.useState<string[]>(() =>
    exec?.awayStarters?.length ? exec.awayStarters : defaultStartersOf(awayRoster)
  );

  // 现场计时器状态（复刻 iPhone 秒表双键操作逻辑）
  const [phase, setPhase] = React.useState<"pre" | "live" | "halftime" | "ended">(() =>
    exec?.state === "FINISHED" ? "ended" : "pre"
  );
  const [periodIdx, setPeriodIdx] = React.useState<number>(0);
  const [clockSec, setClockSec] = React.useState<number>(() =>
    exec?.state === "FINISHED" ? fullMatchSec : 0
  );
  const [timerRunning, setTimerRunning] = React.useState<boolean>(false);

  // 中场休息期间临时调整的阵容
  const [halftimeDraft, setHalftimeDraft] = React.useState<{
    home: string[] | null;
    away: string[] | null;
  }>({ home: null, away: null });

  // 主客队各自独立的首发编辑态
  const [editStartersSide, setEditStartersSide] = React.useState<"home" | "away" | null>(null);
  const [lowStartersConfirm, setLowStartersConfirm] = React.useState<{
    warnings: string[];
    sideToEdit: "home" | "away";
  } | null>(null);

  // 操场单手录分：3.5 秒浮动「撤销」轻提示条（点错 1 秒原路撤回）
  const [quickUndoToast, setQuickUndoToast] = React.useState<{
    ids: string[];
    label: string;
  } | null>(null);

  React.useEffect(() => {
    if (!quickUndoToast) return;
    const t = window.setTimeout(() => setQuickUndoToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [quickUndoToast]);

  // 抽屉控制
  const [eventSheet, setEventSheet] = React.useState<{
    side: "home" | "away";
    player?: string;
    isOnField: boolean;
    isSentOff?: boolean;
  } | null>(null);
  const [eventPeriod, setEventPeriod] = React.useState<string>("上半场");
  const [eventMinute, setEventMinute] = React.useState<string>("");
  const [eventSecond, setEventSecond] = React.useState<string>("");
  const [subSheet, setSubSheet] = React.useState<
    | { mode: "sub_out"; side: "home" | "away"; outPlayer: string }
    | { mode: "sub_in"; side: "home" | "away"; inPlayer: string }
    | null
  >(null);
  const [subPeriod, setSubPeriod] = React.useState<string>("上半场");
  const [subMinute, setSubMinute] = React.useState<string>("");
  const [subSecond, setSubSecond] = React.useState<string>("");
  const [timelineSheetOpen, setTimelineSheetOpen] = React.useState(false);
  const [statsSheetOpen, setStatsSheetOpen] = React.useState(false);
  const [jerseySheetOpen, setJerseySheetOpen] = React.useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = React.useState(false);
  const [clockAdjustOpen, setClockAdjustOpen] = React.useState(false);
  const [draftPeriodIdx, setDraftPeriodIdx] = React.useState<number>(0);
  const [draftMinStr, setDraftMinStr] = React.useState<string>("00");
  const [draftSecStr, setDraftSecStr] = React.useState<string>("00");
  const [resetClockConfirmOpen, setResetClockConfirmOpen] = React.useState(false);
  const [finishSheetOpen, setFinishSheetOpen] = React.useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = React.useState(false);
  const [revokeReason, setRevokeReason] = React.useState("");
  const [ocrBanner, setOcrBanner] = React.useState(false);
  const [isEditingFinished, setIsEditingFinished] = React.useState(
    () => exec?.state === "FINISHED" && entryMode === "ocr"
  );
  const [reportTab, setReportTab] = React.useState<"timeline" | "lineup">("timeline");

  // 时间线行内纠错编辑状态
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editPeriod, setEditPeriod] = React.useState<string>("上半场");
  const [editMinute, setEditMinute] = React.useState<string>("");
  const [editSecond, setEditSecond] = React.useState<string>("");
  const [editType, setEditType] = React.useState<MatchEventType>("goal");
  const [editPlayer, setEditPlayer] = React.useState<string>("");

  React.useEffect(() => {
    if (!exec || !match) return;
    setResultType(exec.resultType);
    setForfeitSide(exec.forfeitSide ?? "away");
    setForfeitScoreMode(exec.forfeitScoreMode ?? "default_penalty");
    setHomeJersey(exec.homeJersey ?? "red");
    setAwayJersey(exec.awayJersey ?? "blue");
    setManualHome(String(exec.homeScore ?? 0));
    setManualAway(String(exec.awayScore ?? 0));
    setPenaltyHome(exec.penaltyHome !== undefined ? String(exec.penaltyHome) : "");
    setPenaltyAway(exec.penaltyAway !== undefined ? String(exec.penaltyAway) : "");
    setMvp(exec.mvp ?? "");
    setHomeStarters(
      exec.homeStarters?.length ? exec.homeStarters : defaultStartersOf(homeRoster)
    );
    setAwayStarters(
      exec.awayStarters?.length ? exec.awayStarters : defaultStartersOf(awayRoster)
    );
    setPhase(exec.state === "FINISHED" ? "ended" : "pre");
    setPeriodIdx(0);
    setClockSec(exec.state === "FINISHED" ? fullMatchSec : 0);
    setTimerRunning(false);
    setEditStartersSide(null);
    setLowStartersConfirm(null);
    setQuickUndoToast(null);
    setHalftimeDraft({ home: null, away: null });
    setEventSheet(null);
    setSubSheet(null);
    setTimelineSheetOpen(false);
    setStatsSheetOpen(false);
    setClockAdjustOpen(false);
    setResetClockConfirmOpen(false);
    setFinishSheetOpen(false);
    setExitConfirmOpen(false);
    setClearConfirmOpen(false);
    setMoreSelection(null);
    setRevokeReason("");
    setEditingId(null);
    setIsEditingFinished(exec.state === "FINISHED" && entryMode === "ocr");
    setReportTab("timeline");

    if (entryMode === "ocr") {
      const p1 = periods === 1 ? "全场" : periods === 2 ? "上半场" : "第1节";
      const h0 = homeRoster[0] ? playerLabel(homeRoster[0]) : undefined;
      const a0 = awayRoster[0] ? playerLabel(awayRoster[0]) : undefined;
      const ocrEvents: MatchEventItem[] =
        exec.events.length > 0
          ? exec.events
          : [
              { id: `ocr-init-1-${Date.now()}`, period: p1, minute: 6, second: 10, team: "home", player: h0, type: "goal" },
              { id: `ocr-init-2-${Date.now()}`, period: p1, minute: 12, second: 30, team: "away", player: a0, type: "goal" },
            ];
      setEvents(ocrEvents);
      setScoreMode("auto");
      setOcrBanner(true);
    } else if (exec.state !== "FINISHED" && entryMode === "quick") {
      setEvents(exec.events);
      setScoreMode("manual");
      setOcrBanner(false);
    } else {
      setEvents(exec.events);
      const derived = computeScoresFromEvents(exec.events);
      const matchesDerived =
        (exec.homeScore ?? 0) === derived.home && (exec.awayScore ?? 0) === derived.away;
      setScoreMode(
        exec.resultType === "forfeit" || (exec.state === "FINISHED" && !matchesDerived)
          ? "manual"
          : "auto"
      );
      setOcrBanner(false);
    }
  }, [match?.id, entryMode]);

  // 计时器每秒推进
  React.useEffect(() => {
    if (!timerRunning || phase !== "live") return;
    const id = window.setInterval(() => {
      setClockSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, phase]);

  const autoScores = React.useMemo(() => computeScoresFromEvents(events), [events]);
  const isValidManualHome = /^\d+$/.test(manualHome.trim());
  const isValidManualAway = /^\d+$/.test(manualAway.trim());
  const hasValidScore =
    resultType !== "normal" || scoreMode === "auto" || (isValidManualHome && isValidManualAway);
  const effectiveHomeScore =
    resultType === "forfeit"
      ? isValidManualHome
        ? Number(manualHome.trim())
        : forfeitSide === "home"
          ? (discipline?.rules.forfeitRule.loserScore ?? 0)
          : (discipline?.rules.forfeitRule.winnerScore ?? 3)
      : scoreMode === "auto"
        ? autoScores.home
        : isValidManualHome
          ? Number(manualHome.trim())
          : 0;
  const effectiveAwayScore =
    resultType === "forfeit"
      ? isValidManualAway
        ? Number(manualAway.trim())
        : forfeitSide === "away"
          ? (discipline?.rules.forfeitRule.loserScore ?? 0)
          : (discipline?.rules.forfeitRule.winnerScore ?? 3)
      : scoreMode === "auto"
        ? autoScores.away
        : isValidManualAway
          ? Number(manualAway.trim())
          : 0;

  const actualHomeForForfeit =
    resultType === "forfeit"
      ? autoScores.home
      : scoreMode === "auto"
        ? autoScores.home
        : isValidManualHome
          ? Number(manualHome.trim())
          : autoScores.home;
  const actualAwayForForfeit =
    resultType === "forfeit"
      ? autoScores.away
      : scoreMode === "auto"
        ? autoScores.away
        : isValidManualAway
          ? Number(manualAway.trim())
          : autoScores.away;
  const hasActualForfeitProgress =
    phase !== "pre" ||
    clockSec > 0 ||
    events.length > 0 ||
    (resultType === "normal" &&
      scoreMode === "manual" &&
      (actualHomeForForfeit > 0 || actualAwayForForfeit > 0));
  const selectedForfeitSide =
    moreSelection === "forfeit_home"
      ? "home"
      : moreSelection === "forfeit_away"
        ? "away"
        : null;
  const draftForfeitEval = selectedForfeitSide
    ? evaluateFifaForfeit({
        forfeitSide: selectedForfeitSide,
        actualHome: actualHomeForForfeit,
        actualAway: actualAwayForForfeit,
        hasActualProgress: hasActualForfeitProgress,
        rule: discipline?.rules.forfeitRule,
      })
    : null;

  // 弃权态下仍允许补录事件；当新增/修改/删除进球或红黄牌事件时，自动按弃权规则重算大比分兜底（防止补录客队进球把 3:0 冲成 0:1）
  const forfeitEventSyncKey = `${events.length}:${autoScores.home}:${autoScores.away}`;
  const prevForfeitEventSyncKeyRef = React.useRef(forfeitEventSyncKey);
  React.useEffect(() => {
    if (prevForfeitEventSyncKeyRef.current === forfeitEventSyncKey) return;
    prevForfeitEventSyncKeyRef.current = forfeitEventSyncKey;
    if (resultType !== "forfeit") return;
    const evalRes = evaluateFifaForfeit({
      forfeitSide,
      actualHome: autoScores.home,
      actualAway: autoScores.away,
      hasActualProgress: phase !== "pre" || clockSec > 0 || events.length > 0,
      rule: discipline?.rules.forfeitRule,
    });
    setForfeitScoreMode(evalRes.mode);
    setManualHome(String(evalRes.homeScore));
    setManualAway(String(evalRes.awayScore));
  }, [
    forfeitEventSyncKey,
    resultType,
    forfeitSide,
    autoScores.home,
    autoScores.away,
    phase,
    clockSec,
    events.length,
    discipline?.rules.forfeitRule,
  ]);

  // 自动算分模式下：无计时、无事件、未指定 MVP 且未走识图导入的默认 0:0 视为“纯白板”，完赛时做二次确认防误触
  const isBlankZeroZero =
    resultType === "normal" &&
    scoreMode === "auto" &&
    exec?.state !== "FINISHED" &&
    phase === "pre" &&
    clockSec === 0 &&
    events.length === 0 &&
    !mvp &&
    !ocrBanner &&
    effectiveHomeScore === 0 &&
    effectiveAwayScore === 0;

  const needsPenaltyShootout =
    resultType === "normal" && isKnockout && effectiveHomeScore === effectiveAwayScore;
  const hasValidPenHome = /^\d+$/.test(penaltyHome.trim());
  const hasValidPenAway = /^\d+$/.test(penaltyAway.trim());
  const parsedPenHome = hasValidPenHome ? Number(penaltyHome.trim()) : 0;
  const parsedPenAway = hasValidPenAway ? Number(penaltyAway.trim()) : 0;
  const penaltyTie =
    needsPenaltyShootout && hasValidPenHome && hasValidPenAway && parsedPenHome === parsedPenAway;
  const penaltyWinnerName =
    needsPenaltyShootout && hasValidPenHome && hasValidPenAway && parsedPenHome !== parsedPenAway
      ? parsedPenHome > parsedPenAway
        ? match?.home ?? "主队"
        : match?.away ?? "客队"
      : null;
  const penaltyIncomplete = needsPenaltyShootout && !penaltyWinnerName;

  const stepPenalty = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    delta: number
  ) => {
    setter((prev) => {
      const cur = /^\d+$/.test(prev.trim()) ? Number(prev.trim()) : 0;
      return String(Math.max(0, cur + delta));
    });
  };

  const isScoreTied = effectiveHomeScore === effectiveAwayScore;
  const hasExistingExtraEvent = React.useMemo(
    () => events.some((e) => e.period.startsWith("加时")),
    [events]
  );
  const showExtraPeriods =
    extraEnabledByRule && (isScoreTied || periodIdx >= periods || hasExistingExtraEvent);
  const periodOptions = React.useMemo(
    () => getMatchPeriodOptions(periods, showExtraPeriods, extraPeriods),
    [periods, showExtraPeriods, extraPeriods]
  );

  const safePeriodIdx = Math.min(periodIdx, Math.max(0, periodOptions.length - 1));
  const currentPeriodLabel = periodOptions[safePeriodIdx] ?? "上半场";
  const currentPeriodStartSec = getPeriodStartSeconds(
    safePeriodIdx,
    periods,
    periodMinutes,
    extraPeriodMinutes
  );
  const currentPeriodDurationSec = getPeriodDurationSeconds(
    safePeriodIdx,
    periods,
    periodMinutes,
    extraPeriodMinutes
  );
  const currentPeriodMinutes = Math.round(currentPeriodDurationSec / 60);
  const periodElapsedSec = Math.max(0, clockSec - currentPeriodStartSec);
  const periodOvertime = phase === "live" && periodElapsedSec >= currentPeriodDurationSec;

  const maxEventAbsSec = React.useMemo(() => {
    let maxSec = 0;
    events.forEach((ev) => {
      if (ev.type !== "sub" && ev.type !== "red") return;
      const optIdx = periodOptions.indexOf(ev.period);
      const pIdx =
        optIdx >= 0
          ? optIdx
          : ev.period === "下半场"
            ? 1
            : ev.period.startsWith("加时")
              ? periods
              : 0;
      const baseSec = getPeriodStartSeconds(pIdx, periods, periodMinutes, extraPeriodMinutes);
      const absSec =
        ev.minute !== undefined || ev.second !== undefined
          ? baseSec + (ev.minute ?? 0) * 60 + (ev.second ?? 0)
          : pIdx > 0
            ? baseSec
            : Math.round(Math.max(1, periodMinutes || 15) * 60 * 0.5);
      if (absSec > maxSec) maxSec = absSec;
    });
    return maxSec;
  }, [events, periodOptions, periods, periodMinutes, extraPeriodMinutes]);

  const evalElapsed =
    phase === "ended"
      ? hasExistingExtraEvent
        ? fullMatchSec + extraPeriods * extraPeriodMinutes * 60
        : fullMatchSec
      : Math.max(clockSec, maxEventAbsSec);

  const homePlayInfo = React.useMemo(
    () =>
      computePlayerPlayingTimes({
        side: "home",
        starters: homeStarters,
        events,
        periods,
        periodMinutes,
        extraPeriodMinutes,
        currentElapsedSeconds: evalElapsed,
      }),
    [homeStarters, events, periods, periodMinutes, extraPeriodMinutes, evalElapsed]
  );

  const awayPlayInfo = React.useMemo(
    () =>
      computePlayerPlayingTimes({
        side: "away",
        starters: awayStarters,
        events,
        periods,
        periodMinutes,
        extraPeriodMinutes,
        currentElapsedSeconds: evalElapsed,
      }),
    [awayStarters, events, periods, periodMinutes, extraPeriodMinutes, evalElapsed]
  );

  const homeJerseyMeta = getJerseyColor(homeJersey, "red");
  const awayJerseyMeta = getJerseyColor(awayJersey, "blue");

  const canSwapHomeAway = Boolean(
    match &&
      match.status !== "locked" &&
      match.home !== "轮空" &&
      match.away !== "轮空" &&
      !closedDisciplineIds.includes(match.disciplineId)
  );

  const getEffectiveOnField = React.useCallback(
    (side: "home" | "away") => {
      if (editStartersSide === side) {
        return new Set(side === "home" ? homeStarters : awayStarters);
      }
      if (phase === "halftime" && halftimeDraft[side]) {
        return new Set(halftimeDraft[side]!);
      }
      const hasLineupChange = events.some(
        (e) => e.team === side && (e.type === "sub" || e.type === "red")
      );
      if (phase === "pre" && !hasLineupChange) {
        return new Set(side === "home" ? homeStarters : awayStarters);
      }
      return side === "home" ? homePlayInfo.onField : awayPlayInfo.onField;
    },
    [
      editStartersSide,
      phase,
      events,
      homeStarters,
      awayStarters,
      halftimeDraft,
      homePlayInfo.onField,
      awayPlayInfo.onField,
    ]
  );

  // 实时技术统计（严格 FIFA 7 项纯整数，同 PC 口径）
  const liveStats = React.useMemo(() => {
    const calc = (side: "home" | "away") => {
      const list = events.filter((e) => e.team === side);
      const count = (t: MatchEventType) => list.filter((e) => e.type === t).length;
      const goalsMade = count("goal") + count("free_kick_goal") + count("penalty_goal");
      const shotsMiss = count("shot_miss") + count("penalty_miss");
      const pkTotal = count("penalty_goal") + count("penalty_miss");
      return {
        shotsTotal: goalsMade + shotsMiss,
        pkTotal,
        corner: count("corner"),
        foul: count("foul"),
        yellow: count("yellow"),
        red: count("red"),
      };
    };
    return { home: calc("home"), away: calc("away") };
  }, [events]);

  // 时间线按场节分组 + 即时比分快照（同 PC 端 MatchDetailPage）
  const timelineGroups = React.useMemo(() => {
    const orderedPeriods = [...periodOptions];
    events.forEach((ev) => {
      if (!orderedPeriods.includes(ev.period)) orderedPeriods.push(ev.period);
    });
    let runHome = 0;
    let runAway = 0;

    return orderedPeriods
      .map((period) => {
        const list = events
          .map((ev, idx) => ({ ev, idx }))
          .filter((item) => item.ev.period === period)
          .sort((a, b) => {
            const aSec = eventTotalSeconds(a.ev);
            const bSec = eventTotalSeconds(b.ev);
            if (aSec !== undefined && bSec !== undefined) {
              return aSec - bSec || a.idx - b.idx;
            }
            if (aSec !== undefined || bSec !== undefined) return aSec !== undefined ? -1 : 1;
            return a.idx - b.idx;
          })
          .map(({ ev }) => {
            const delta = getEventScoreDelta(ev);
            runHome += delta.home;
            runAway += delta.away;
            const isScoreChange = delta.home > 0 || delta.away > 0;
            return {
              ev,
              scoreSnapshot: isScoreChange ? `${runHome} - ${runAway}` : undefined,
            };
          });
        return { period, items: list };
      })
      .filter((g) => g.items.length > 0);
  }, [events, periodOptions]);

  const appendEvents = (newItems: MatchEventItem[]) => {
    setEvents((prev) => {
      const next = [...prev, ...newItems];
      if (match && exec?.state !== "FINISHED") {
        const nextScores = computeScoresFromEvents(next);
        saveMatchDraft(match.id, {
          events: next,
          homeScore: nextScores.home,
          awayScore: nextScores.away,
        });
      }
      return next;
    });
  };

  const openEventSheet = (payload: {
    side: "home" | "away";
    player?: string;
    isOnField: boolean;
    isSentOff?: boolean;
  }) => {
    setEventPeriod(currentPeriodLabel);
    const relSec = phase === "halftime" ? 0 : periodElapsedSec;
    if (phase === "pre" && relSec === 0) {
      setEventMinute("");
      setEventSecond("");
    } else {
      setEventMinute(String(Math.floor(relSec / 60)).padStart(2, "0"));
      setEventSecond(String(relSec % 60).padStart(2, "0"));
    }
    setEventSheet(payload);
  };

  const eventSheetTimeError = validateMatchEventTime(eventMinute, eventSecond);
  const subSheetTimeError = validateMatchEventTime(subMinute, subSecond);
  const mobileEditTimeError = validateMatchEventTime(editMinute, editSecond);

  const renderMobileTimeNotice = (errorMsg: string | undefined) => {
    if (errorMsg) {
      return <div className="text-[10px] font-medium text-rose-500">{errorMsg}</div>;
    }
    return null;
  };

  const renderPeriodTimeBar = (opts: {
    periodVal: string;
    onPeriodChange: (p: string) => void;
    minVal: string;
    onMinChange: (v: string) => void;
    secVal: string;
    onSecChange: (v: string) => void;
    errorMsg?: string;
    hintLeft: string;
    hintRight: string;
    minLabel: string;
    secLabel: string;
  }) => (
    <div className="space-y-1.5 rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-2">
      <div className="flex items-center justify-between text-[10px] text-[var(--m-fg-muted)]">
        <span>{opts.hintLeft}</span>
        <span>{opts.hintRight}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-canvas)] p-0.5">
          {periodOptions.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => opts.onPeriodChange(p)}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                opts.periodVal === p
                  ? "bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                  : "text-[var(--m-fg-muted)]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] px-2 py-1 focus-within:border-[var(--m-brand)]">
          <Clock className="mr-1 h-3 w-3 shrink-0 text-[var(--m-fg-muted)]" />
          <input
            type="text"
            inputMode="numeric"
            maxLength={3}
            aria-label={opts.minLabel}
            placeholder="00"
            value={opts.minVal}
            onChange={(e) => opts.onMinChange(e.target.value.replace(/\D/g, "").slice(0, 3))}
            className="w-6 bg-transparent text-center font-mono text-[12px] font-bold tabular-nums text-[var(--m-fg)] outline-none placeholder:text-[var(--m-fg-muted)]/50"
          />
          <span className="font-mono text-[11.5px] font-bold text-[var(--m-fg-muted)]">:</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={2}
            aria-label={opts.secLabel}
            placeholder="00"
            value={opts.secVal}
            onChange={(e) => opts.onSecChange(e.target.value.replace(/\D/g, "").slice(0, 2))}
            className="w-6 bg-transparent text-center font-mono text-[12px] font-bold tabular-nums text-[var(--m-fg)] outline-none placeholder:text-[var(--m-fg-muted)]/50"
          />
        </div>
      </div>
      {renderMobileTimeNotice(opts.errorMsg)}
    </div>
  );

  const handleRecordEvent = (type: MatchEventType) => {
    if (!eventSheet || !match) return;
    if (eventSheetTimeError) {
      toast.warning(eventSheetTimeError);
      return;
    }
    const { side, player: rawPlayer } = eventSheet;
    if ((type === "yellow" || type === "red") && !rawPlayer) {
      toast.warning("红黄牌涉及个人停赛，请点击具体球员录入");
      return;
    }
    const player = type === "corner" ? undefined : rawPlayer;
    const { minute: evMin, second: evSec } = parseTimeInputs(eventMinute, eventSecond);
    const targetPeriod = eventPeriod || currentPeriodLabel;
    const items: MatchEventItem[] = [];

    const mainId = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const mainEvent: MatchEventItem = {
      id: mainId,
      period: targetPeriod,
      minute: evMin,
      second: evSec,
      team: side,
      player,
      type,
    };
    items.push(mainEvent);

    const evTimeLabel = formatEventTime(mainEvent);
    const toastSummary = `${player ?? (side === "home" ? match.home : match.away)} · ${formatMatchEventLabel(
      mainEvent
    )}${evTimeLabel ? ` (${evTimeLabel})` : ""}`;

    // FIFA 两黄变一红自动联动
    const priorYellows = player
      ? events.filter((e) => e.team === side && e.player === player && e.type === "yellow").length
      : 0;
    if (type === "yellow" && player && priorYellows >= 1) {
      items.push({
        id: `${mainId}-2y`,
        period: targetPeriod,
        minute: evMin,
        second: evSec,
        team: side,
        player,
        type: "red",
        note: "两黄变一红",
      });
      toast.warning(`${player} 本场累计第 2 张黄牌，已自动追加「两黄变一红」`);
      setQuickUndoToast({
        ids: items.map((i) => i.id),
        label: `${player} · 两黄变一红${evTimeLabel ? ` (${evTimeLabel})` : ""}`,
      });
    } else {
      setQuickUndoToast({
        ids: items.map((i) => i.id),
        label: toastSummary,
      });
    }

    appendEvents(items);
    setEventSheet(null);
  };

  const openSubSheet = (
    target:
      | { mode: "sub_out"; side: "home" | "away"; outPlayer: string }
      | { mode: "sub_in"; side: "home" | "away"; inPlayer: string },
    preset?: { period: string; minute: string; second: string }
  ) => {
    if (preset) {
      setSubPeriod(preset.period || currentPeriodLabel);
      setSubMinute(preset.minute);
      setSubSecond(preset.second);
    } else {
      setSubPeriod(currentPeriodLabel);
      const relSec = phase === "halftime" ? 0 : periodElapsedSec;
      if (phase === "pre" && relSec === 0) {
        setSubMinute("");
        setSubSecond("");
      } else {
        setSubMinute(String(Math.floor(relSec / 60)).padStart(2, "0"));
        setSubSecond(String(relSec % 60).padStart(2, "0"));
      }
    }
    setSubSheet(target);
  };

  const handleCommitSub = (outPlayer?: string, inPlayer?: string) => {
    if (!subSheet || !match) return;
    if (subSheetTimeError) {
      toast.warning(subSheetTimeError);
      return;
    }
    const { minute: min, second: sec } = parseTimeInputs(subMinute, subSecond);
    const targetPeriod = subPeriod || currentPeriodLabel;
    const subEvent: MatchEventItem = {
      id: `ev-sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      period: targetPeriod,
      minute: min,
      second: sec,
      team: subSheet.side,
      player: outPlayer,
      playerIn: inPlayer,
      type: "sub",
    };
    appendEvents([subEvent]);
    const tLabel = formatEventTime(subEvent);
    const timeSuffix = `（${targetPeriod}${tLabel ? ` ${tLabel}` : ""}）`;
    toast.success(
      outPlayer && inPlayer
        ? `⇄ ${outPlayer} 下 · ${inPlayer} 上${timeSuffix}`
        : inPlayer
          ? `↑ ${inPlayer} 替补上场${timeSuffix}`
          : `↓ ${outPlayer} 下场${timeSuffix}`
    );
    setSubSheet(null);
  };

  const toggleStarterPlayer = (side: "home" | "away", label: string) => {
    if (!match) return;
    if (phase === "pre") {
      const current = side === "home" ? homeStarters : awayStarters;
      const exists = current.includes(label);
      if (!exists && current.length >= expectedStarters) {
        toast.warning(
          `${discipline?.format ?? `${expectedStarters}人制`}首发最多 ${expectedStarters} 人`
        );
        return;
      }
      const next = exists ? current.filter((p) => p !== label) : [...current, label];
      if (side === "home") setHomeStarters(next);
      else setAwayStarters(next);
      updateMatchStarters(match.id, side, next);
      return;
    }
    const base =
      halftimeDraft[side] ??
      Array.from(side === "home" ? homePlayInfo.onField : awayPlayInfo.onField);
    const exists = base.includes(label);
    if (!exists && base.length >= expectedStarters) {
      toast.warning(
        `${discipline?.format ?? `${expectedStarters}人制`}场上最多 ${expectedStarters} 人`
      );
      return;
    }
    const next = exists ? base.filter((p) => p !== label) : [...base, label];
    setHalftimeDraft((prev) => ({ ...prev, [side]: next }));
  };

  // 计时器节次与流转（支持淘汰赛加时联动，外部展示为「场节 + 本节时间」）
  const handleStartNextPeriod = (skipMinCheck = false) => {
    const homeCount =
      phase === "pre"
        ? homeStarters.length
        : (halftimeDraft.home ?? Array.from(homePlayInfo.onField)).length;
    const awayCount =
      phase === "pre"
        ? awayStarters.length
        : (halftimeDraft.away ?? Array.from(awayPlayInfo.onField)).length;

    if (homeRoster.length > 0 && homeCount === 0) {
      toast.warning(`${match?.home ?? "主队"} 尚未选择任何场上球员，请至少选择 1 人`);
      setEditStartersSide("home");
      return;
    }
    if (awayRoster.length > 0 && awayCount === 0) {
      toast.warning(`${match?.away ?? "客队"} 尚未选择任何场上球员，请至少选择 1 人`);
      setEditStartersSide("away");
      return;
    }

    if (!skipMinCheck) {
      const warnings: string[] = [];
      let firstLowSide: "home" | "away" = "home";
      if (homeRoster.length > 0 && homeCount < minStartPlayers) {
        warnings.push(`${match?.home ?? "主队"}当前仅选 ${homeCount} 人`);
        firstLowSide = "home";
      }
      if (awayRoster.length > 0 && awayCount < minStartPlayers) {
        warnings.push(`${match?.away ?? "客队"}当前仅选 ${awayCount} 人`);
        if (warnings.length === 1) firstLowSide = "away";
      }
      if (warnings.length > 0) {
        setLowStartersConfirm({ warnings, sideToEdit: firstLowSide });
        return;
      }
    }

    const nextIdx = phase === "halftime" ? Math.min(safePeriodIdx + 1, periodOptions.length - 1) : 0;
    const nextPeriodName = periodOptions[nextIdx] ?? "下半场";
    const boundarySec = getPeriodStartSeconds(nextIdx, periods, periodMinutes, extraPeriodMinutes);

    if (phase === "pre") {
      if (match) {
        updateMatchStarters(match.id, "home", homeStarters);
        updateMatchStarters(match.id, "away", awayStarters);
      }
      setEditStartersSide(null);
      setPhase("live");
      setPeriodIdx(0);
      setClockSec(0);
      setTimerRunning(true);
      toast.success(`${periodOptions[0] ?? "上半场"}开球，开始计时`);
      return;
    }

    const batchSubs: MatchEventItem[] = [];
    (["home", "away"] as const).forEach((side) => {
      const draft = halftimeDraft[side];
      if (!draft) return;
      const prevOnField = side === "home" ? homePlayInfo.onField : awayPlayInfo.onField;
      const outs = Array.from(prevOnField).filter((p) => !draft.includes(p));
      const ins = draft.filter((p) => !prevOnField.has(p));
      const pairs = Math.max(outs.length, ins.length);
      for (let i = 0; i < pairs; i += 1) {
        batchSubs.push({
          id: `ev-ht-sub-${side}-${Date.now()}-${i}`,
          period: nextPeriodName,
          minute: 0,
          second: 0,
          team: side,
          player: outs[i],
          playerIn: ins[i],
          type: "sub",
          note: "中场换人",
        });
      }
    });

    if (batchSubs.length > 0) {
      appendEvents(batchSubs);
      toast.success(`已记录 ${batchSubs.length} 条换人，${nextPeriodName}开球`);
    } else {
      toast.success(`${nextPeriodName}开球，继续计时`);
    }
    setHalftimeDraft({ home: null, away: null });
    setEditStartersSide(null);
    setPeriodIdx(nextIdx);
    setClockSec(boundarySec);
    setPhase("live");
    setTimerRunning(true);
  };

  const handleSplitPeriod = () => {
    if (safePeriodIdx >= periodOptions.length - 1) return;
    const nextBoundarySec = getPeriodStartSeconds(
      safePeriodIdx + 1,
      periods,
      periodMinutes,
      extraPeriodMinutes
    );
    const nextPeriodName = periodOptions[safePeriodIdx + 1] ?? "下一节";
    setTimerRunning(false);
    setPhase("halftime");
    setPeriodIdx(safePeriodIdx);
    setClockSec(nextBoundarySec);
    setSubSheet(null);
    setHalftimeDraft({
      home: Array.from(homePlayInfo.onField),
      away: Array.from(awayPlayInfo.onField),
    });
    toast.info(`已进入节间休息，可调阵后点「开球」进入${nextPeriodName}`);
  };

  const executeClockReset = () => {
    setTimerRunning(false);
    setPhase("pre");
    setPeriodIdx(0);
    setClockSec(0);
    setHalftimeDraft({ home: null, away: null });
    setClockAdjustOpen(false);
    setResetClockConfirmOpen(false);
    toast.info("计时器已全部归零");
  };

  const handleStopwatchReset = () => {
    if (clockSec === 0 && phase === "pre") return;
    if (events.length > 0) {
      setClockAdjustOpen(false);
      setResetClockConfirmOpen(true);
      return;
    }
    executeClockReset();
  };

  // 打开「场节与计时调整」抽屉并载入草稿
  const setDraftFromSeconds = (totalSec: number) => {
    const safe = Math.max(0, Math.round(totalSec));
    setDraftMinStr(String(Math.floor(safe / 60)).padStart(2, "0"));
    setDraftSecStr(String(safe % 60).padStart(2, "0"));
  };

  const getDraftClockSeconds = () => {
    const m = Number(draftMinStr.trim() || "0");
    const s = Number(draftSecStr.trim() || "0");
    const safeM = Number.isFinite(m) ? Math.max(0, Math.round(m)) : 0;
    const safeS = Number.isFinite(s) ? Math.min(59, Math.max(0, Math.round(s))) : 0;
    return safeM * 60 + safeS;
  };

  const openClockAdjustSheet = () => {
    setDraftPeriodIdx(safePeriodIdx);
    setDraftFromSeconds(phase === "halftime" ? 0 : periodElapsedSec);
    setClockAdjustOpen(true);
  };

  const handleSaveClockAdjust = () => {
    const nextIdx = Math.min(draftPeriodIdx, Math.max(0, periodOptions.length - 1));
    const nextRelSec = getDraftClockSeconds();
    const nextBase = getPeriodStartSeconds(nextIdx, periods, periodMinutes, extraPeriodMinutes);
    setPeriodIdx(nextIdx);
    setClockSec(nextBase + nextRelSec);
    if (nextIdx === 0 && nextRelSec === 0) {
      setPhase("pre");
      setTimerRunning(false);
      setClockAdjustOpen(false);
      toast.success("首节已归零，已恢复等待开赛状态（可编辑首发）");
      return;
    }
    if (phase === "pre" && (nextRelSec > 0 || nextIdx > 0)) {
      setPhase("live");
    }
    setClockAdjustOpen(false);
    toast.success(
      `已更新为 ${periodOptions[nextIdx] ?? "当前节"} 本节 ${formatDurationMMSS(nextRelSec)}`
    );
  };

  const handleStopwatchPrimary = () => {
    if (phase === "pre" || phase === "halftime") {
      handleStartNextPeriod();
      return;
    }
    if (phase === "ended") {
      setPhase("live");
      setTimerRunning(false);
      toast.info("已恢复执裁计时（暂停态）");
      return;
    }
    setTimerRunning((v) => !v);
  };

  const beginEditEvent = (ev: MatchEventItem) => {
    setEditingId(ev.id);
    setEditPeriod(ev.period);
    setEditMinute(ev.minute !== undefined ? String(ev.minute) : "");
    setEditSecond(ev.second !== undefined ? String(ev.second) : "");
    setEditType(ev.type);
    setEditPlayer(ev.player ?? "");
  };

  const saveEditEvent = (evId: string) => {
    if (mobileEditTimeError) {
      toast.warning(mobileEditTimeError);
      return;
    }
    const { minute: minVal, second: secVal } = parseTimeInputs(editMinute, editSecond);
    setEvents((prev) =>
      prev.map((item) =>
        item.id === evId
          ? {
              ...item,
              period: editPeriod || item.period,
              minute: minVal,
              second: secVal,
              type: item.type === "sub" ? "sub" : editType,
              player: item.type === "sub" ? item.player : editPlayer.trim() || undefined,
            }
          : item
      )
    );
    setEditingId(null);
    toast.success("已更新该条记录");
  };

  const handleConfirm = () => {
    if (!match || !exec) return;
    if (resultType === "normal" && !hasValidScore) {
      toast.warning("无有效比分不允许保存（0:0 属于有效比分）");
      return;
    }
    if (
      resultType === "normal" &&
      isKnockout &&
      effectiveHomeScore === effectiveAwayScore
    ) {
      const ph = penaltyHome.trim();
      const pa = penaltyAway.trim();
      if (ph === "" || pa === "") {
        toast.warning("淘汰赛打平须填写点球大战比分");
        return;
      }
      if (Number(ph) === Number(pa)) {
        toast.warning("点球大战必须决出胜负");
        return;
      }
    }
    const wasFinished = exec.state === "FINISHED";
    const submitRes = submitMatchResult(match.id, {
      resultType,
      forfeitSide: resultType === "forfeit" ? forfeitSide : undefined,
      forfeitScoreMode: resultType === "forfeit" ? forfeitScoreMode : undefined,
      homeJersey,
      awayJersey,
      homeStarters,
      awayStarters,
      homeScore: effectiveHomeScore,
      awayScore: effectiveAwayScore,
      penaltyHome: needsPenaltyShootout && hasValidPenHome ? parsedPenHome : undefined,
      penaltyAway: needsPenaltyShootout && hasValidPenAway ? parsedPenAway : undefined,
      mvp: mvp || undefined,
      events,
      reason: wasFinished ? reason.trim() || "移动端现场核对更正" : undefined,
    });
    if (!submitRes.ok) {
      toast.warning(submitRes.error ?? "当前修改与下游已完赛晋级冲突，已阻断保存");
      return;
    }
    setTimerRunning(false);
    setPhase("ended");
    setFinishSheetOpen(false);
    setReason("");
    toast.success(
      wasFinished
        ? `场${match.code} 已保存更正 ${effectiveHomeScore} : ${effectiveAwayScore}`
        : `场${match.code} 已完赛 ${effectiveHomeScore} : ${effectiveAwayScore}（已同步 PC 端）`
    );
    if (wasFinished) {
      setIsEditingFinished(false);
    } else {
      ctx.goBack("F-02");
    }
  };

  const hasUnsavedWork = React.useMemo(() => {
    if (!exec || !executable) return false;
    if (exec.state !== "FINISHED") {
      return (
        phase !== "pre" ||
        clockSec > 0 ||
        timerRunning ||
        ocrBanner ||
        events.length !== exec.events.length ||
        resultType !== exec.resultType ||
        mvp !== (exec.mvp ?? "") ||
        scoreMode === "manual"
      );
    }
    return (
      events.length !== exec.events.length ||
      JSON.stringify(events) !== JSON.stringify(exec.events) ||
      resultType !== exec.resultType ||
      (resultType === "forfeit" && forfeitSide !== (exec.forfeitSide ?? "away")) ||
      effectiveHomeScore !== (exec.homeScore ?? 0) ||
      effectiveAwayScore !== (exec.awayScore ?? 0) ||
      penaltyHome !== (exec.penaltyHome !== undefined ? String(exec.penaltyHome) : "") ||
      penaltyAway !== (exec.penaltyAway !== undefined ? String(exec.penaltyAway) : "") ||
      mvp !== (exec.mvp ?? "") ||
      reason.trim() !== ""
    );
  }, [
    exec,
    executable,
    phase,
    clockSec,
    timerRunning,
    ocrBanner,
    events,
    resultType,
    forfeitSide,
    mvp,
    scoreMode,
    effectiveHomeScore,
    effectiveAwayScore,
    penaltyHome,
    penaltyAway,
    reason,
  ]);

  const showPendingSubmitBanner = Boolean(
    exec &&
      executable &&
      ((exec.state !== "FINISHED" && resultType === "forfeit") ||
        (exec.state === "FINISHED" && hasUnsavedWork))
  );

  const handleAttemptBack = () => {
    if (hasUnsavedWork) {
      setExitConfirmOpen(true);
      return;
    }
    ctx.goBack("F-02");
  };

  // 纯整数 7 项对比条（同 PC 端 MatchDetailPage）
  const renderStatBar = (label: string, hVal: number, aVal: number) => {
    const total = hVal + aVal;
    const hPct = total === 0 ? 50 : Math.round((hVal / total) * 100);
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[14px] font-bold leading-none tabular-nums text-[var(--m-fg)]">
            {hVal}
          </span>
          <span className="text-[11.5px] font-medium text-[var(--m-fg)]">{label}</span>
          <span className="font-mono text-[14px] font-bold leading-none tabular-nums text-[var(--m-fg)]">
            {aVal}
          </span>
        </div>
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--m-subtle)]">
          <div
            style={{
              width: `${hPct}%`,
              backgroundColor: total === 0 ? "transparent" : homeJerseyMeta.hex,
            }}
          />
          <div
            style={{
              width: `${100 - hPct}%`,
              backgroundColor: total === 0 ? "transparent" : awayJerseyMeta.hex,
            }}
          />
        </div>
      </div>
    );
  };

  // 单侧窄列花名册（左右镜像对称：左主队左→右，右客队右→左）
  const renderSideRosterColumn = (side: "home" | "away") => {
    if (!match) return null;
    const isHome = side === "home";
    const teamName = isHome ? match.home : match.away;
    const roster = isHome ? homeRoster : awayRoster;
    const jersey = isHome ? homeJerseyMeta : awayJerseyMeta;
    const starters = isHome ? homeStarters : awayStarters;
    const isEditingStarters = editStartersSide === side;
    const redCardedSet = new Set(
      events
        .filter((e) => e.team === side && e.type === "red" && e.player)
        .map((e) => e.player!)
    );
    const onFieldSet = getEffectiveOnField(side);
    const isGoalkeeper = (s: Student) => s.position === "门将";
    const onFieldStudents = roster
      .filter((s) => {
        const label = playerLabel(s);
        return isEditingStarters
          ? starters.includes(label)
          : !redCardedSet.has(label) && onFieldSet.has(label);
      })
      .sort((a, b) => Number(isGoalkeeper(a)) - Number(isGoalkeeper(b)));
    const benchStudents = roster.filter((s) => {
      const label = playerLabel(s);
      return isEditingStarters
        ? !starters.includes(label)
        : !redCardedSet.has(label) && !onFieldSet.has(label);
    });
    const sentOffStudents = isEditingStarters
      ? []
      : roster.filter((s) => redCardedSet.has(playerLabel(s)));

    const renderPlayerRow = (s: Student, isOnField: boolean, isSentOff = false) => {
      const label = playerLabel(s);
      const fullMvp = `${teamName} · ${label}`;
      const isMvp = mvp === fullMvp;
      const isStarter = starters.includes(label);

      // 仅汇总显示进球小足球与红黄牌方块
      const badgeEvents = events.filter(
        (e) =>
          e.team === side &&
          e.player === label &&
          (isPersonalGoalEvent(e) || e.type === "yellow" || e.type === "red")
      );

      const numBadge = isOnField ? (
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] font-bold"
          style={{
            backgroundColor: jersey.hex,
            color: jersey.textHex,
            border: `1.5px solid ${jersey.borderHex}`,
          }}
        >
          {s.number}
        </span>
      ) : (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--m-canvas)] font-mono text-[10.5px] font-semibold text-[var(--m-fg-muted)]">
          {s.number}
        </span>
      );

      const infoBlock = (
        <div className={`min-w-0 flex-1 ${!isHome ? "text-right" : ""}`}>
          <div className={`flex items-center gap-1 ${!isHome ? "flex-row-reverse" : ""}`}>
            <span className="truncate text-[11.5px] font-medium text-[var(--m-fg)]">{s.name}</span>
            {isGoalkeeper(s) && (
              <span className="shrink-0 rounded bg-[var(--m-sky-soft)] px-1 py-[1px] text-[8.5px] font-semibold leading-none text-[var(--m-sky-text)]">
                门
              </span>
            )}
            {isSentOff && (
              <span className="shrink-0 rounded bg-rose-500/15 px-1 text-[8.5px] font-semibold text-rose-500">
                罚下
              </span>
            )}
            {isMvp && <Star className="h-2.5 w-2.5 shrink-0 fill-amber-400 text-amber-500" />}
          </div>
          {badgeEvents.length > 0 && (
            <div
              className={`mt-0.5 flex flex-wrap items-center gap-0.5 ${
                !isHome ? "flex-row-reverse" : ""
              }`}
            >
              {badgeEvents.map((ev) => (
                <MobileEventIcon
                  key={ev.id}
                  type={ev.type}
                  className={ev.type === "yellow" || ev.type === "red" ? "h-2.5 w-1.5" : "h-3 w-3"}
                />
              ))}
            </div>
          )}
        </div>
      );

      const rightControl = isEditingStarters ? (
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
              isStarter
                ? "border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                : "border border-[var(--m-border)] text-[var(--m-fg-muted)]"
            }`}
          >
            {isStarter ? "首发" : "替补"}
          </span>
        ) : phase !== "pre" && isOnField && benchStudents.length > 0 ? (
          <button
            type="button"
            title="换下"
            onClick={(e) => {
              e.stopPropagation();
              openSubSheet({ mode: "sub_out", side, outPlayer: label });
            }}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg-muted)] active:bg-[var(--m-subtle)]"
          >
            <ArrowLeftRight className="h-3 w-3" />
          </button>
        ) : null;

      return (
        <div
          key={s.id}
          role="button"
          tabIndex={0}
          onClick={() => {
            if (isEditingStarters) {
              toggleStarterPlayer(side, label);
              return;
            }
            if (isSentOff) {
              openEventSheet({ side, player: label, isOnField: false, isSentOff: true });
              return;
            }
            if (!isOnField) {
              openSubSheet({ mode: "sub_in", side, inPlayer: label });
              return;
            }
            openEventSheet({ side, player: label, isOnField: true });
          }}
          className="flex cursor-pointer items-center justify-between gap-1.5 px-2 py-2 transition-colors active:bg-[var(--m-subtle)]"
        >
          {isHome ? (
            <>
              {numBadge}
              {infoBlock}
              {rightControl}
            </>
          ) : (
            <>
              {rightControl}
              {infoBlock}
              {numBadge}
            </>
          )}
        </div>
      );
    };

    const canEditStarters = phase === "pre" || phase === "halftime";

    return (
      <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
        <div className="h-1 w-full" style={{ backgroundColor: jersey.hex }} />
        <div
          className={`flex items-center justify-between gap-1.5 border-b border-[var(--m-border-subtle)] px-2 py-2 ${
            !isHome ? "flex-row-reverse" : ""
          }`}
        >
          <div
            className={`flex min-w-0 items-center gap-1.5 ${
              !isHome ? "flex-row-reverse" : ""
            }`}
          >
            <button
              type="button"
              title="添加球队事件"
              aria-label={`添加${teamName}球队事件`}
              onClick={() => openEventSheet({ side, isOnField: true })}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)] active:opacity-80"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <span className="truncate text-[12px] font-bold text-[var(--m-fg)]">
              {teamName}
            </span>
          </div>
          {canEditStarters && roster.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (isEditingStarters) {
                  if (roster.length > 0 && onFieldStudents.length === 0) {
                    toast.warning(`${teamName} 请至少选择 1 名首发球员`);
                    return;
                  }
                  if (roster.length > 0 && onFieldStudents.length < minStartPlayers) {
                    toast.info(
                      `${teamName} 当前仅选 ${onFieldStudents.length} 名首发，低于最低开赛人数（${minStartPlayers} 人）`
                    );
                  }
                  setEditStartersSide(null);
                  setSubSheet(null);
                  return;
                }
                setEditStartersSide(side);
                setSubSheet(null);
              }}
              className={`inline-flex h-6 shrink-0 items-center rounded-md px-2 text-[10.5px] font-semibold ${
                isEditingStarters
                  ? "bg-emerald-600 text-white shadow-sm active:bg-emerald-700"
                  : "border border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg-muted)] active:bg-[var(--m-subtle)]"
              }`}
            >
              {isEditingStarters ? "完成" : `首发 ${onFieldStudents.length}/${expectedStarters}`}
            </button>
          )}
        </div>

        {roster.length === 0 ? (
          <div className="space-y-1.5 px-2 py-5 text-center text-[10.5px] text-[var(--m-fg-muted)]">
            <div>未录花名册</div>
            <button
              type="button"
              onClick={() => openEventSheet({ side, isOnField: true })}
              className="rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] px-2 py-1 text-[10px] font-medium text-[var(--m-fg)]"
            >
              + 记球队事件
            </button>
          </div>
        ) : (
          <div>
            <div className="divide-y divide-[var(--m-border-subtle)]">
              {onFieldStudents.map((s) => renderPlayerRow(s, true))}
            </div>
            {benchStudents.length > 0 && (
              <>
                <div className="border-y border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--m-fg-muted)]">
                  替补 ({benchStudents.length})
                </div>
                <div className="divide-y divide-[var(--m-border-subtle)] opacity-85">
                  {benchStudents.map((s) => renderPlayerRow(s, false))}
                </div>
              </>
            )}
            {sentOffStudents.length > 0 && (
              <>
                <div className="border-y border-[var(--m-border-subtle)] bg-rose-500/5 px-2 py-0.5 text-[9.5px] font-medium text-rose-500">
                  已罚下 ({sentOffStudents.length})
                </div>
                <div className="divide-y divide-[var(--m-border-subtle)] opacity-70">
                  {sentOffStudents.map((s) => renderPlayerRow(s, false, true))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  // 底部最新一条事件
  const latestEvent = events.length > 0 ? events[events.length - 1] : null;
  const latestEventTime = latestEvent ? formatEventTime(latestEvent) : undefined;

  // 计时器左右按钮文案与状态（左键固定「切节 / 进加时」，归零收纳在时间弹窗中）
  const isFinalPeriod = safePeriodIdx >= periodOptions.length - 1;
  const nextStartsExtra = safePeriodIdx === periods - 1 && showExtraPeriods;
  const splitPeriodDisabled = phase !== "live" || isFinalPeriod;
  const splitPeriodLabel = nextStartsExtra ? "进加时" : "切节";
  const stopwatchRightLabel =
    phase === "pre"
      ? "开赛"
      : phase === "halftime"
        ? "开球"
        : phase === "ended"
          ? "继续"
          : timerRunning
            ? "暂停"
            : "继续";

  // 已完赛默认进入「只读赛果战报页」，点击右上角「更正」才切入编辑态
  const isReadOnlyReport = Boolean(
    match && exec && executable && exec.state === "FINISHED" && !isEditingFinished
  );

  const renderTimelineGroups = (readOnly: boolean, emptyText: string) => {
    if (!match) return null;
    if (timelineGroups.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-[var(--m-border)] py-8 text-center text-[11.5px] text-[var(--m-fg-muted)]">
          {emptyText}
        </div>
      );
    }
    return (
      <div className="space-y-4">
        {timelineGroups.map((grp) => (
          <div key={grp.period} className="relative">
            <div className="relative z-10 mb-2 flex justify-center">
              <span className="rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-0.5 text-[10px] font-semibold text-[var(--m-fg)]">
                {grp.period}
              </span>
            </div>

            <div className="relative space-y-1.5">
              <div className="pointer-events-none absolute bottom-1 left-1/2 top-1 w-px -translate-x-1/2 bg-[var(--m-border)]" />

              {grp.items.map(({ ev, scoreSnapshot }) => {
                const isEditing = !readOnly && editingId === ev.id;
                const sideRoster = ev.team === "home" ? homeRoster : awayRoster;
                const teamName = ev.team === "home" ? match.home : match.away;
                const t = formatEventTime(ev);

                if (isEditing) {
                  return (
                    <div
                      key={ev.id}
                      className="relative z-10 space-y-2 rounded-lg border border-[var(--m-brand)] bg-[var(--m-surface)] p-2.5 text-[11px]"
                    >
                      <div className="grid grid-cols-3 gap-1.5">
                        <select
                          value={editPeriod}
                          onChange={(e) => setEditPeriod(e.target.value)}
                          className="rounded border border-[var(--m-border)] bg-[var(--m-canvas)] px-1.5 py-1 text-[11px]"
                        >
                          {periodOptions.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                        <div className="col-span-2 flex items-center gap-1">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={3}
                            placeholder="分"
                            value={editMinute}
                            onChange={(e) =>
                              setEditMinute(e.target.value.replace(/\D/g, "").slice(0, 3))
                            }
                            className="w-full rounded border border-[var(--m-border)] bg-[var(--m-canvas)] py-1 text-center font-mono text-[11px]"
                          />
                          <span>:</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={2}
                            placeholder="秒"
                            value={editSecond}
                            onChange={(e) =>
                              setEditSecond(e.target.value.replace(/\D/g, "").slice(0, 2))
                            }
                            className="w-full rounded border border-[var(--m-border)] bg-[var(--m-canvas)] py-1 text-center font-mono text-[11px]"
                          />
                        </div>
                      </div>
                      {renderMobileTimeNotice(mobileEditTimeError)}

                      {ev.type !== "sub" && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            value={editType}
                            onChange={(e) => setEditType(e.target.value as MatchEventType)}
                            className="rounded border border-[var(--m-border)] bg-[var(--m-canvas)] px-1.5 py-1 text-[11px]"
                          >
                            {EDITABLE_EVENT_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <select
                            value={editPlayer}
                            onChange={(e) => setEditPlayer(e.target.value)}
                            className="rounded border border-[var(--m-border)] bg-[var(--m-canvas)] px-1.5 py-1 text-[11px]"
                          >
                            <option value="">球队整体</option>
                            {sideRoster.map((s) => {
                              const val = playerLabel(s);
                              return (
                                <option key={s.id} value={val}>
                                  {val}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      )}

                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-0.5 rounded border border-[var(--m-border)] px-2 py-1 text-[10.5px]"
                        >
                          <X className="h-3 w-3" />
                          取消
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEditEvent(ev.id)}
                          className="inline-flex items-center gap-0.5 rounded bg-[var(--m-brand)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--m-brand-fg)]"
                        >
                          <Check className="h-3 w-3" />
                          保存
                        </button>
                      </div>
                    </div>
                  );
                }

                const detailText =
                  ev.type === "sub"
                    ? `${ev.player ?? "—"}↓ ${ev.playerIn ?? "—"}↑`
                    : `${formatMatchEventLabel(ev)}${scoreSnapshot ? ` · ${scoreSnapshot}` : ""}`;

                const nodeBody = (
                  <div
                    className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10.5px] ${
                      ev.team === "home" ? "justify-end text-right" : "justify-start text-left"
                    } ${
                      isPersonalGoalEvent(ev)
                        ? "bg-emerald-500/10"
                        : ev.type === "own_goal"
                          ? "bg-rose-500/10"
                          : ""
                    }`}
                  >
                    {!readOnly && ev.team === "home" && (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => beginEditEvent(ev)}
                          className="p-0.5 text-[var(--m-fg-faint)]"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEvents((prev) => prev.filter((x) => x.id !== ev.id));
                            toast.info("已删除该条记录");
                          }}
                          className="p-0.5 text-[var(--m-fg-faint)]"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--m-fg)]">
                        {ev.type === "sub" ? "换人调整" : (ev.player ?? `${teamName}（球队）`)}
                      </div>
                      <div className="truncate text-[9.5px] text-[var(--m-fg-muted)]">
                        {detailText}
                      </div>
                    </div>

                    {!readOnly && ev.team === "away" && (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => beginEditEvent(ev)}
                          className="p-0.5 text-[var(--m-fg-faint)]"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEvents((prev) => prev.filter((x) => x.id !== ev.id));
                            toast.info("已删除该条记录");
                          }}
                          className="p-0.5 text-[var(--m-fg-faint)]"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );

                return (
                  <div
                    key={ev.id}
                    className="relative z-10 grid grid-cols-[1fr_44px_1fr] items-center gap-1"
                  >
                    <div className="min-w-0">{ev.team === "home" ? nodeBody : null}</div>
                    <div className="flex flex-col items-center">
                      <div className="flex items-center gap-0.5 rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[var(--m-fg)]">
                        <MobileEventIcon type={ev.type} className="h-2.5 w-2.5" />
                        <span>{t ?? "—"}</span>
                      </div>
                    </div>
                    <div className="min-w-0">{ev.team === "away" ? nodeBody : null}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderStatsComparisonCard = () => {
    if (!match) return null;
    return (
      <div className="space-y-2.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] p-3">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--m-fg)]">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: homeJerseyMeta.hex }}
            />
            {match.home}
          </span>
          <span className="text-[10.5px] text-[var(--m-fg-muted)]">技术统计对比</span>
          <span className="inline-flex items-center gap-1">
            {match.away}
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: awayJerseyMeta.hex }}
            />
          </span>
        </div>
        {renderStatBar("进球", effectiveHomeScore, effectiveAwayScore)}
        {renderStatBar("射门", liveStats.home.shotsTotal, liveStats.away.shotsTotal)}
        {renderStatBar("点球", liveStats.home.pkTotal, liveStats.away.pkTotal)}
        {renderStatBar("角球", liveStats.home.corner, liveStats.away.corner)}
        {renderStatBar("犯规", liveStats.home.foul, liveStats.away.foul)}
        {renderStatBar("黄牌", liveStats.home.yellow, liveStats.away.yellow)}
        {renderStatBar("红牌", liveStats.home.red, liveStats.away.red)}
        <div className="pt-1 text-center text-[10px] text-[var(--m-fg-faint)]">
          射门 = 己方主动进球 + 射偏/被扑 + 点球未进（不含乌龙球）
        </div>
      </div>
    );
  };

  return (
    <PhoneViewport
      platform="app"
      title={isReadOnlyReport ? "比赛战报" : exec?.state === "FINISHED" ? "赛果与更正" : "现场执裁"}
      canBack
      onBack={isReadOnlyReport ? () => ctx.goBack("F-02") : handleAttemptBack}
      rightAction={
        executable ? (
          isReadOnlyReport ? (
            <button
              type="button"
              data-hotspot="true"
              onClick={() => setIsEditingFinished(true)}
              className="flex h-7 items-center gap-1 rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-2.5 text-[11px] font-semibold text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
            >
              <Pencil className="h-3 w-3" />
              <span>更正</span>
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setStatsSheetOpen(true)}
                title="技术统计与出场时长"
                className="flex h-7 items-center gap-0.5 rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-2 text-[10px] font-medium text-[var(--m-fg)]"
              >
                <BarChart3 className="h-3 w-3" />
                <span>统计</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setClearConfirmOpen(false);
                  setMoreSelection(
                    resultType === "forfeit"
                      ? forfeitSide === "home"
                        ? "forfeit_home"
                        : "forfeit_away"
                      : null
                  );
                  setMoreSheetOpen(true);
                }}
                title="更多操作（弃权 / 重录 / 撤回）"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)]"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                data-hotspot="true"
                onClick={() => {
                  if (resultType === "normal" && !hasValidScore) {
                    toast.warning("无有效比分不允许保存（0:0 属于有效比分）");
                    return;
                  }
                  setFinishSheetOpen(true);
                }}
                className="flex h-7 items-center gap-0.5 rounded-full bg-[var(--m-brand)] px-2.5 text-[10.5px] font-semibold text-[var(--m-brand-fg)] shadow-2xs"
              >
                <Check className="h-3 w-3" />
                <span>{exec?.state === "FINISHED" ? "保存" : "完赛"}</span>
              </button>
            </div>
          )
        ) : undefined
      }
      footer={
        executable && !isReadOnlyReport ? (
          /* 底部统一保留单行只读事件播报条，点击拉起时间线回看与精准纠错 */
          <button
            type="button"
            onClick={() => setTimelineSheetOpen(true)}
            className="flex w-full items-center justify-between gap-2 rounded-lg bg-[var(--m-subtle)] px-2.5 py-1.5 text-left text-[10.5px] transition-colors active:bg-[var(--m-border-subtle)]"
          >
            {latestEvent ? (
              <>
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <MobileEventIcon type={latestEvent.type} />
                  <span className="truncate text-[var(--m-fg)]">
                    {latestEvent.period}
                    {latestEventTime ? ` ${latestEventTime}` : ""}{" "}
                    {latestEvent.type === "sub"
                      ? `${latestEvent.player ?? "—"}↓ ${latestEvent.playerIn ?? "—"}↑`
                      : `${latestEvent.player ?? (latestEvent.team === "home" ? match.home : match.away)} · ${formatMatchEventLabel(
                          latestEvent
                        )}`}
                  </span>
                </div>
                <span className="shrink-0 font-semibold text-[var(--m-brand-text)]">
                  共 {events.length} 条 ›
                </span>
              </>
            ) : (
              <>
                <span className="truncate text-[var(--m-fg-muted)]">
                  {phase === "pre"
                    ? "未开赛可点「首发」调阵，点「开赛」进入执裁"
                    : "点击左右名单球员直接记录事件或换人"}
                </span>
                <span className="shrink-0 font-semibold text-[var(--m-brand-text)]">
                  记录 0 ›
                </span>
              </>
            )}
          </button>
        ) : undefined
      }
    >
      {match && exec && !executable ? (
        <div className="p-4">
          <div className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface)] p-5 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="text-[14px] font-semibold text-[var(--m-fg)]">
              场{match.code} 对阵尚未落位
            </div>
            <div className="text-[11.5px] leading-relaxed text-[var(--m-fg-muted)]">
              当前对阵为「{match.home} vs {match.away}」，需等待上游比赛完赛或抽签落位后才可录入成绩。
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
      ) : isReadOnlyReport && match && exec ? (
        /* 已完赛默认展示：只读比赛战报（实况 / 统计 / 阵容 三分段，零计时器防误改） */
        <div className="space-y-2.5 p-2.5">
          {/* 顶部只读战报头卡 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="truncate font-semibold text-[var(--m-brand-text)]">
                {formatMatchDisplayName(match, { disciplineName: discipline?.name })}
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${
                  resultType === "forfeit"
                    ? "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                    : "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                }`}
              >
                {resultType === "forfeit" ? "弃权判负" : "已完赛"}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="flex min-w-0 items-center justify-end gap-1.5">
                {resultType === "forfeit" && forfeitSide === "home" && (
                  <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[9px] font-semibold leading-none text-[var(--m-amber-text)]">
                    弃权
                  </span>
                )}
                <span className="truncate text-[13.5px] font-bold text-[var(--m-fg)]">
                  {match.home}
                </span>
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                  style={{
                    backgroundColor: homeJerseyMeta.hex,
                    color: homeJerseyMeta.textHex,
                    border: `1.5px solid ${homeJerseyMeta.borderHex}`,
                  }}
                >
                  主
                </span>
              </div>

              <div className="px-2 text-center">
                <div className="font-mono text-[22px] font-extrabold leading-none tabular-nums text-[var(--m-fg)]">
                  {effectiveHomeScore} : {effectiveAwayScore}
                </div>
                {resultType === "normal" &&
                  isKnockout &&
                  penaltyHome.trim() !== "" &&
                  penaltyAway.trim() !== "" && (
                    <div className="mt-1 text-[10px] font-semibold text-[var(--m-amber-text)]">
                      点球 {penaltyHome} : {penaltyAway}
                    </div>
                  )}
              </div>

              <div className="flex min-w-0 items-center justify-start gap-1.5">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                  style={{
                    backgroundColor: awayJerseyMeta.hex,
                    color: awayJerseyMeta.textHex,
                    border: `1.5px solid ${awayJerseyMeta.borderHex}`,
                  }}
                >
                  客
                </span>
                <span className="truncate text-[13.5px] font-bold text-[var(--m-fg)]">
                  {match.away}
                </span>
                {resultType === "forfeit" && forfeitSide === "away" && (
                  <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[9px] font-semibold leading-none text-[var(--m-amber-text)]">
                    弃权
                  </span>
                )}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[10px] text-[var(--m-fg-muted)]">
              <span>
                {match.date ? `${match.date} ${match.time}` : "时间待排"}
                {match.venue ? ` · ${match.venue}` : ""}
              </span>
              <span>·</span>
              <span>{discipline?.format ?? "5人制"} {periods}×{periodMinutes}′</span>
            </div>

            {resultType === "forfeit" && (
              <div className="mt-2 rounded-lg border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] px-2.5 py-1.5 text-center text-[10px] text-[var(--m-amber-text)]">
                {forfeitSide === "home" ? match.home : match.away}已弃权，本场按弃权规则判负
              </div>
            )}

            {mvp && (
              <div className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-amber-400/15 px-2.5 py-1 text-[10.5px] font-semibold text-amber-600 dark:text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                <span>全场 MVP：{mvp}</span>
              </div>
            )}
          </div>

          {/* 2 分段：实况与统计 | 出场阵容 */}
          <div className="grid grid-cols-2 rounded-xl bg-[var(--m-subtle)] p-1 text-[11.5px] font-medium">
            {(
              [
                { id: "timeline", label: `实况与统计 (${events.length})` },
                { id: "lineup", label: "出场阵容" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReportTab(tab.id)}
                className={`rounded-lg py-1.5 transition-colors ${
                  reportTab === tab.id
                    ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                    : "text-[var(--m-fg-muted)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {reportTab === "timeline" && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                {renderTimelineGroups(
                  true,
                  resultType === "forfeit"
                    ? "本场按弃权判负结束，无比赛事件"
                    : "本场仅记录最终比分，未录入明细事件"
                )}
              </div>
              {resultType === "normal" && (
                <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-2.5">
                  {renderStatsComparisonCard()}
                </div>
              )}
            </div>
          )}

          {reportTab === "lineup" && (
            <div className="grid grid-cols-2 items-start gap-1.5">
              {(
                [
                  {
                    side: "home" as const,
                    teamName: match.home,
                    roster: homeRoster,
                    starters: homeStarters,
                    jersey: homeJerseyMeta,
                    info: homePlayInfo,
                  },
                  {
                    side: "away" as const,
                    teamName: match.away,
                    roster: awayRoster,
                    starters: awayStarters,
                    jersey: awayJerseyMeta,
                    info: awayPlayInfo,
                  },
                ] as const
              ).map((col) => {
                const isHomeCol = col.side === "home";
                const starterStudents = col.roster.filter((s) =>
                  col.starters.includes(playerLabel(s))
                );
                const subStudents = col.roster.filter(
                  (s) => !col.starters.includes(playerLabel(s))
                );
                const renderReadOnlyPlayer = (s: Student, isStarter: boolean) => {
                  const label = playerLabel(s);
                  const sec = col.info.secondsMap[label] ?? 0;
                  const badges = events.filter(
                    (e) =>
                      e.team === col.side &&
                      e.player === label &&
                      (isPersonalGoalEvent(e) || e.type === "yellow" || e.type === "red")
                  );
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-1 px-2 py-1.5 ${
                        !isHomeCol ? "flex-row-reverse" : ""
                      }`}
                    >
                      <div
                        className={`flex min-w-0 items-center gap-1.5 ${
                          !isHomeCol ? "flex-row-reverse text-right" : ""
                        }`}
                      >
                        {isStarter ? (
                          <span
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[9.5px] font-bold"
                            style={{
                              backgroundColor: col.jersey.hex,
                              color: col.jersey.textHex,
                              border: `1px solid ${col.jersey.borderHex}`,
                            }}
                          >
                            {s.number}
                          </span>
                        ) : (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--m-canvas)] font-mono text-[9.5px] font-semibold text-[var(--m-fg-muted)]">
                            {s.number}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-medium text-[var(--m-fg)]">
                            {s.name}
                          </div>
                          {badges.length > 0 && (
                            <div
                              className={`mt-0.5 flex flex-wrap items-center gap-0.5 ${
                                !isHomeCol ? "justify-end" : ""
                              }`}
                            >
                              {badges.map((ev) => (
                                <MobileEventIcon
                                  key={ev.id}
                                  type={ev.type}
                                  className={
                                    ev.type === "yellow" || ev.type === "red"
                                      ? "h-2.5 w-1.5"
                                      : "h-2.5 w-2.5"
                                  }
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-[var(--m-fg-muted)]">
                        {formatDurationMMSS(sec)}
                      </span>
                    </div>
                  );
                };

                return (
                  <div
                    key={col.side}
                    className="min-w-0 overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]"
                  >
                    <div className="h-1 w-full" style={{ backgroundColor: col.jersey.hex }} />
                    <div className="border-b border-[var(--m-border-subtle)] px-2 py-1.5 text-[11.5px] font-bold text-[var(--m-fg)]">
                      <span className="block truncate">{col.teamName}</span>
                    </div>
                    {col.roster.length === 0 ? (
                      <div className="px-2 py-4 text-center text-[10.5px] text-[var(--m-fg-muted)]">
                        未录花名册
                      </div>
                    ) : (
                      <div>
                        <div className="border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--m-fg-muted)]">
                          首发 ({starterStudents.length})
                        </div>
                        <div className="divide-y divide-[var(--m-border-subtle)]">
                          {starterStudents.map((s) => renderReadOnlyPlayer(s, true))}
                        </div>
                        {subStudents.length > 0 && (
                          <>
                            <div className="border-y border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--m-fg-muted)]">
                              替补 ({subStudents.length})
                            </div>
                            <div className="divide-y divide-[var(--m-border-subtle)]">
                              {subStudents.map((s) => renderReadOnlyPlayer(s, false))}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        match &&
        exec && (
          <div className="relative space-y-2.5 p-2.5">
            {/* 统一待提交顶部提示（按未完赛弃权 / 已完赛更正态区分两条固定文案，免拼接队名） */}
            {showPendingSubmitBanner && (
              <div className="rounded-xl border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] px-3 py-1.5 text-center text-[11px] font-medium text-[var(--m-amber-text)]">
                {exec.state === "FINISHED"
                  ? "记录已修改，请点击右上角「保存」生效"
                  : "已有球队弃权，比赛结束 · 请点击右上角「完赛」"}
              </div>
            )}

            {/* 拍照识图顶部提示条 */}
            {ocrBanner && !showPendingSubmitBanner && (
              <div className="rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] px-3 py-1.5 text-center text-[11px] font-medium text-[var(--m-brand-text)]">
                {exec.state === "FINISHED"
                  ? "比赛记录识别成功，请核对后点击右上角「保存」"
                  : "比赛记录识别成功，请核对后点击右上角「完赛」"}
              </div>
            )}

            {/* 1. 顶部对称记分牌 + iPhone 秒表式双控计时器 */}
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-2.5">
              <div className="flex items-center justify-between text-[10px] text-[var(--m-fg-muted)]">
                <span className="truncate font-semibold text-[var(--m-brand-text)]">
                  {formatMatchDisplayName(match, { disciplineName: discipline?.name })}
                </span>
                <span className="shrink-0">
                  {discipline?.format ?? "5人制"} {periods}×{periodMinutes}′
                </span>
              </div>

              {/* 主客比分 + 圆形「主/客」球衣图标 */}
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="flex min-w-0 items-center justify-end gap-1.5">
                  {resultType === "forfeit" && forfeitSide === "home" && (
                    <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[9px] font-semibold leading-none text-[var(--m-amber-text)]">
                      弃权
                    </span>
                  )}
                  <span className="truncate text-[13px] font-bold text-[var(--m-fg)]">
                    {match.home}
                  </span>
                  <button
                    type="button"
                    onClick={() => setJerseySheetOpen(true)}
                    title="点击修改球衣颜色"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold shadow-2xs"
                    style={{
                      backgroundColor: homeJerseyMeta.hex,
                      color: homeJerseyMeta.textHex,
                      border: `1.5px solid ${homeJerseyMeta.borderHex}`,
                    }}
                  >
                    主
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (resultType !== "normal") return;
                    if (scoreMode === "auto") {
                      setManualHome(String(effectiveHomeScore));
                      setManualAway(String(effectiveAwayScore));
                      setScoreMode("manual");
                    } else {
                      setScoreMode("auto");
                    }
                  }}
                  className="flex flex-col items-center px-1"
                >
                  <div className="flex items-center gap-1.5 font-mono text-[22px] font-bold leading-none tabular-nums text-[var(--m-fg)]">
                    <span>
                      {scoreMode === "manual" && resultType === "normal" && !isValidManualHome
                        ? "—"
                        : effectiveHomeScore}
                    </span>
                    <span className="text-[14px] text-[var(--m-fg-faint)]">:</span>
                    <span>
                      {scoreMode === "manual" && resultType === "normal" && !isValidManualAway
                        ? "—"
                        : effectiveAwayScore}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[9px] text-[var(--m-fg-muted)]">
                    {resultType === "forfeit"
                      ? "弃权判罚"
                      : scoreMode === "auto"
                        ? "点此微调"
                        : "手动·点回自动"}
                  </span>
                </button>

                <div className="flex min-w-0 items-center justify-start gap-1.5">
                  <button
                    type="button"
                    onClick={() => setJerseySheetOpen(true)}
                    title="点击修改球衣颜色"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold shadow-2xs"
                    style={{
                      backgroundColor: awayJerseyMeta.hex,
                      color: awayJerseyMeta.textHex,
                      border: `1.5px solid ${awayJerseyMeta.borderHex}`,
                    }}
                  >
                    客
                  </button>
                  <span className="truncate text-[13px] font-bold text-[var(--m-fg)]">
                    {match.away}
                  </span>
                  {resultType === "forfeit" && forfeitSide === "away" && (
                    <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[9px] font-semibold leading-none text-[var(--m-amber-text)]">
                      弃权
                    </span>
                  )}
                </div>
              </div>

              {/* 手动微调步进器（支持输入，留空不可保存） */}
              {scoreMode === "manual" && resultType === "normal" && (
                <div className="mt-2 grid gap-1">
                  <div className="flex items-center justify-between rounded-lg bg-[var(--m-subtle)] px-2.5 py-1.5 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setManualHome((v) => String(Math.max(0, (Number(v) || 0) - 1)))
                        }
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--m-border)] bg-[var(--m-surface)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="?"
                        value={manualHome}
                        onChange={(e) => setManualHome(e.target.value.replace(/\D/g, "").slice(0, 3))}
                        className="h-6 w-8 rounded border border-[var(--m-border)] bg-[var(--m-surface)] text-center font-mono text-[12px] font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setManualHome((v) => String((Number(v) || 0) + 1))}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--m-border)] bg-[var(--m-surface)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-[10px] text-[var(--m-fg-muted)]">手调比分</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setManualAway((v) => String(Math.max(0, (Number(v) || 0) - 1)))
                        }
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--m-border)] bg-[var(--m-surface)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="?"
                        value={manualAway}
                        onChange={(e) => setManualAway(e.target.value.replace(/\D/g, "").slice(0, 3))}
                        className="h-6 w-8 rounded border border-[var(--m-border)] bg-[var(--m-surface)] text-center font-mono text-[12px] font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setManualAway((v) => String((Number(v) || 0) + 1))}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--m-border)] bg-[var(--m-surface)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  {!hasValidScore && (
                    <div className="text-center text-[10px] font-medium text-[var(--m-rose-text)]">
                      无有效比分不允许保存（0:0 属于有效比分）
                    </div>
                  )}
                </div>
              )}

              {/* 淘汰赛已录点球摘要（未开赛/进行中默认收起避免占屏，统一在点击「完赛」终场抽屉录入） */}
              {needsPenaltyShootout &&
                (exec?.state === "FINISHED" ||
                  penaltyHome.trim() !== "" ||
                  penaltyAway.trim() !== "") && (
                  <button
                    type="button"
                    onClick={() => setFinishSheetOpen(true)}
                    className="mt-2 flex w-full items-center justify-between rounded-lg border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] px-2.5 py-1.5 text-[10.5px] text-[var(--m-amber-text)]"
                  >
                    <span className="font-semibold">
                      点球大战决胜：
                      {hasValidPenHome && hasValidPenAway
                        ? `${parsedPenHome} : ${parsedPenAway}${
                            penaltyWinnerName ? `（${penaltyWinnerName} 晋级）` : "（不可打平）"
                          }`
                        : "待补充点球比分"}
                    </span>
                    <span className="underline">点此修改</span>
                  </button>
                )}

              {/* 计时条（左：切节/进加时 | 中：场节+时钟，点击可调时或归零 | 右：开始/暂停/继续/开球） */}
              <div className="mt-2.5 grid grid-cols-[68px_1fr_68px] items-center gap-2 border-t border-[var(--m-border-subtle)] pt-2">
                <button
                  type="button"
                  disabled={splitPeriodDisabled}
                  onClick={handleSplitPeriod}
                  title={
                    isFinalPeriod
                      ? "已到最后一节"
                      : nextStartsExtra
                        ? "结束常规时间并进入加时赛"
                        : "结束本节并进入节间休息"
                  }
                  className={`h-7 rounded-full border text-[11px] font-semibold transition-colors disabled:opacity-35 ${
                    nextStartsExtra && !splitPeriodDisabled
                      ? "border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                      : "border-[var(--m-border)] bg-[var(--m-subtle)] text-[var(--m-fg)]"
                  }`}
                >
                  {splitPeriodLabel}
                </button>

                <button
                  type="button"
                  onClick={openClockAdjustSheet}
                  title="点击调整场节或时间"
                  className="flex items-center justify-center gap-1.5 rounded-lg py-0.5 active:bg-[var(--m-subtle)]"
                >
                  <span className="rounded bg-[var(--m-brand-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--m-brand-text)]">
                    {phase === "pre"
                      ? "未开赛"
                      : phase === "halftime"
                        ? "中场休息"
                        : phase === "ended"
                          ? "已完赛"
                          : currentPeriodLabel}
                  </span>
                  <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--m-fg)]">
                    {formatDurationMMSS(phase === "halftime" ? 0 : periodElapsedSec)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleStopwatchPrimary}
                  className={`inline-flex h-7 items-center justify-center gap-1 rounded-full text-[11px] font-semibold transition-colors ${
                    timerRunning && phase === "live"
                      ? "bg-rose-500 text-white"
                      : "bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                  }`}
                >
                  {timerRunning && phase === "live" ? (
                    <Pause className="h-3 w-3" />
                  ) : (
                    <Play className="h-3 w-3" />
                  )}
                  <span>{stopwatchRightLabel}</span>
                </button>
              </div>

              {periodOvertime && (
                <div className="mt-1.5 rounded-lg bg-[var(--m-amber-soft)] px-2 py-1 text-center text-[10px] text-[var(--m-amber-text)]">
                  {nextStartsExtra
                    ? `本节已达规定 ${currentPeriodMinutes}′（含伤停补时继续走表），当前打平可点「进加时」或右上角「完赛」`
                    : `本节已达规定 ${currentPeriodMinutes}′（含伤停补时继续走表），${
                        isFinalPeriod ? "可点右上角「完赛」" : "可点「切节」或右上角「完赛」"
                      }`}
                </div>
              )}
            </div>

            {/* 3.5 秒浮动撤销轻提示条（操场点错 1 秒原路撤回） */}
            {quickUndoToast && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] px-3 py-1.5 text-[11px] shadow-sm">
                <span className="truncate font-medium text-[var(--m-brand-text)]">
                  已记录：{quickUndoToast.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const dropSet = new Set(quickUndoToast.ids);
                    setEvents((prev) => {
                      const next = prev.filter((e) => !dropSet.has(e.id));
                      if (match && exec?.state !== "FINISHED") {
                        if (next.length === 0) {
                          saveMatchDraft(match.id, {
                            events: [],
                            homeScore: undefined,
                            awayScore: undefined,
                          });
                        } else {
                          const s = computeScoresFromEvents(next);
                          saveMatchDraft(match.id, {
                            events: next,
                            homeScore: s.home,
                            awayScore: s.away,
                          });
                        }
                      }
                      return next;
                    });
                    setQuickUndoToast(null);
                    toast.info("已撤销上一条记录");
                  }}
                  className="shrink-0 rounded-md bg-[var(--m-brand)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--m-brand-fg)] active:opacity-80"
                >
                  撤销
                </button>
              </div>
            )}

            {/* 2. 主客队左右对称双列（与正常现场录入界面完全一致） */}
            <div className="grid grid-cols-2 items-start gap-1.5">
              {renderSideRosterColumn("home")}
              {renderSideRosterColumn("away")}
            </div>
          </div>
        )
      )}

      {/* 抽屉 1：快捷事件录入（含场节/时间可编辑补录 + 10 类标准事件 + 换下 + MVP） */}
      <MobileBottomSheet
        open={Boolean(eventSheet)}
        onClose={() => setEventSheet(null)}
        title={
          eventSheet && match
            ? eventSheet.player
              ? `${eventSheet.side === "home" ? match.home : match.away} · ${eventSheet.player} · 记录事件`
              : `${eventSheet.side === "home" ? match.home : match.away}（球队）· 记录事件`
            : "添加事件"
        }
      >
        {eventSheet && match && (
          <div className="space-y-3">
            {/* 场节与本节时间设置（默认带入当前节计时，支持补录调整） */}
            {renderPeriodTimeBar({
              periodVal: eventPeriod,
              onPeriodChange: setEventPeriod,
              minVal: eventMinute,
              onMinChange: setEventMinute,
              secVal: eventSecond,
              onSecChange: setEventSecond,
              errorMsg: eventSheetTimeError,
              hintLeft: "选择场节与本节时间",
              hintRight: phase === "pre" ? "未开赛留空选填" : "按当前节起算 00:00",
              minLabel: "事件分钟",
              secLabel: "事件秒数",
            })}

            {eventSheet.isSentOff && (
              <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 px-2.5 py-1.5 text-[10.5px] text-rose-500">
                该球员本场已红牌罚下并停止计算后续出场时长，仅建议补录其罚下前的过往事件。
              </div>
            )}

            {/* 第 1 行：高频射门结果（44px 大按钮） */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleRecordEvent("goal")}
                className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[13px] font-semibold text-[var(--m-brand-text)] active:opacity-80"
              >
                <MobileEventIcon type="goal" />
                <span>进球</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecordEvent("shot_miss")}
                className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] text-[13px] font-medium text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
              >
                <MobileEventIcon type="shot_miss" />
                <span>射偏/被扑</span>
              </button>
            </div>

            {/* 第 2 行：点球与任意球（36px，点球进/未进紧邻成对） */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { type: "penalty_goal", label: "点球进" },
                  { type: "penalty_miss", label: "点球未进" },
                  { type: "free_kick_goal", label: "任意球破门" },
                ] as const
              ).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => handleRecordEvent(item.type)}
                  className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] text-[11.5px] font-medium text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                >
                  <MobileEventIcon type={item.type} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {/* 第 3 行：纪律与乌龙（4 格同位：犯规/乌龙坐标完全一致，球队模式中间 2 格合并为加宽角球） */}
            {eventSheet.player ? (
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { type: "foul", label: "犯规" },
                    { type: "yellow", label: "黄牌" },
                    { type: "red", label: "红牌" },
                    { type: "own_goal", label: "乌龙球" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleRecordEvent(item.type)}
                    className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] text-[11.5px] font-medium text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                  >
                    <MobileEventIcon type={item.type} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRecordEvent("foul")}
                    className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] text-[11.5px] font-medium text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                  >
                    <MobileEventIcon type="foul" />
                    <span>犯规</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRecordEvent("corner")}
                    className="col-span-2 flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[12px] font-semibold text-[var(--m-brand-text)] active:opacity-80"
                  >
                    <MobileEventIcon type="corner" />
                    <span>角球</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRecordEvent("own_goal")}
                    className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] text-[11.5px] font-medium text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                  >
                    <MobileEventIcon type="own_goal" />
                    <span>乌龙球</span>
                  </button>
                </div>
                <div className="text-[10px] text-[var(--m-fg-muted)]">
                  黄牌、红牌涉及个人停赛，请点击具体球员录入
                </div>
              </div>
            )}

            {eventSheet.player && (
              <div
                className={`grid gap-2 border-t border-[var(--m-border-subtle)] pt-2.5 ${
                  eventSheet.isOnField ? "grid-cols-2" : "grid-cols-1"
                }`}
              >
                {eventSheet.isOnField && (
                  <button
                    type="button"
                    onClick={() => {
                      const out = eventSheet.player!;
                      const side = eventSheet.side;
                      const preset = {
                        period: eventPeriod,
                        minute: eventMinute,
                        second: eventSecond,
                      };
                      setEventSheet(null);
                      openSubSheet({ mode: "sub_out", side, outPlayer: out }, preset);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] py-2 text-[11.5px] font-semibold text-[var(--m-amber-text)]"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    {phase === "pre" ? "补录换人" : "换下该球员"}
                  </button>
                )}
                {(() => {
                  const teamName = eventSheet.side === "home" ? match.home : match.away;
                  const fullMvp = `${teamName} · ${eventSheet.player}`;
                  const isMvp = mvp === fullMvp;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setMvp(isMvp ? "" : fullMvp);
                        setEventSheet(null);
                        toast.success(isMvp ? "已取消全场 MVP" : `已设为全场 MVP：${fullMvp}`);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[11.5px] font-semibold ${
                        eventSheet.isOnField ? "" : "col-span-2"
                      } ${
                        isMvp
                          ? "border-amber-500 bg-amber-400 text-white"
                          : "border-[var(--m-border)] bg-[var(--m-subtle)] text-[var(--m-fg)]"
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${isMvp ? "fill-white text-white" : ""}`} />
                      {isMvp ? "已选全场 MVP" : "设为全场 MVP"}
                    </button>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </MobileBottomSheet>

      {/* 抽屉 1B：统一换人抽屉（复用场节+本节时间，兼容现场 2 步换人与不开表补录） */}
      <MobileBottomSheet
        open={Boolean(subSheet)}
        onClose={() => setSubSheet(null)}
        title={
          subSheet
            ? subSheet.mode === "sub_out"
              ? `${phase === "pre" ? "补录换人 · " : ""}换下 ${subSheet.outPlayer}`
              : `${phase === "pre" ? "补录换人 · " : ""}换 ${subSheet.inPlayer} 上场`
            : "换人记录"
        }
      >
        {subSheet &&
          match &&
          (() => {
            const { side } = subSheet;
            const roster = side === "home" ? homeRoster : awayRoster;
            const jersey = side === "home" ? homeJerseyMeta : awayJerseyMeta;
            const redCardedSet = new Set(
              events
                .filter((e) => e.team === side && e.type === "red" && e.player)
                .map((e) => e.player!)
            );
            const onFieldSet = getEffectiveOnField(side);
            const onFieldStudents = roster.filter((s) => {
              const label = playerLabel(s);
              return !redCardedSet.has(label) && onFieldSet.has(label);
            });
            const benchStudents = roster.filter((s) => {
              const label = playerLabel(s);
              return !redCardedSet.has(label) && !onFieldSet.has(label);
            });
            const candidateStudents =
              subSheet.mode === "sub_out" ? benchStudents : onFieldStudents;

            return (
              <div className="space-y-3">
                {phase === "pre" && subSheet.mode === "sub_in" && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] px-2.5 py-2 text-[11px]">
                    <span className="text-[var(--m-brand-text)]">
                      若是赛前调整首发名单，不计入换人记录
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSubSheet(null);
                        setEditStartersSide(side);
                      }}
                      className="shrink-0 rounded-md bg-[var(--m-brand)] px-2 py-1 text-[10.5px] font-semibold text-[var(--m-brand-fg)]"
                    >
                      去改首发
                    </button>
                  </div>
                )}

                {renderPeriodTimeBar({
                  periodVal: subPeriod,
                  onPeriodChange: setSubPeriod,
                  minVal: subMinute,
                  onMinChange: setSubMinute,
                  secVal: subSecond,
                  onSecChange: setSubSecond,
                  errorMsg: subSheetTimeError,
                  hintLeft: "换人场节与本节时间",
                  hintRight: phase === "pre" ? "未开赛留空选填" : "默认当前节计时，可微调",
                  minLabel: "换人分钟",
                  secLabel: "换人秒数",
                })}

                <div className="text-[11px] text-[var(--m-fg-muted)]">
                  {subSheet.mode === "sub_out"
                    ? `选择替补上场球员（点选即完成 ${subSheet.outPlayer} ↓）：`
                    : `选择被换下的场上球员（点选即完成 ${subSheet.inPlayer} ↑）：`}
                </div>

                {candidateStudents.length > 0 ? (
                  <div className="divide-y divide-[var(--m-border-subtle)] overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)]">
                    {candidateStudents.map((s) => {
                      const candidateLabel = playerLabel(s);
                      const isSubOutMode = subSheet.mode === "sub_out";
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            isSubOutMode
                              ? handleCommitSub(subSheet.outPlayer, candidateLabel)
                              : handleCommitSub(candidateLabel, subSheet.inPlayer)
                          }
                          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors active:bg-[var(--m-subtle)]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] font-bold"
                              style={{
                                backgroundColor: jersey.hex,
                                color: jersey.textHex,
                                border: `1.5px solid ${jersey.borderHex}`,
                              }}
                            >
                              {s.number}
                            </span>
                            <span className="truncate text-[12.5px] font-medium text-[var(--m-fg)]">
                              {s.name}
                            </span>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                              isSubOutMode
                                ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                                : "border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                            }`}
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            {isSubOutMode ? "换上" : "换下"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[var(--m-border)] py-4 text-center text-[11px] text-[var(--m-fg-muted)]">
                    {subSheet.mode === "sub_out" ? "暂无可换上的替补球员" : "场上暂无可换下球员"}
                  </div>
                )}

                {subSheet.mode === "sub_in" && onFieldStudents.length < expectedStarters && (
                  <button
                    type="button"
                    onClick={() => handleCommitSub(undefined, subSheet.inPlayer)}
                    className="w-full rounded-xl bg-[var(--m-brand)] py-2.5 text-[12px] font-semibold text-[var(--m-brand-fg)]"
                  >
                    直接替补上场（当前场上未满 {expectedStarters} 人）
                  </button>
                )}
              </div>
            );
          })()}
      </MobileBottomSheet>

      {/* 抽屉 2：PC 同款双向时间线（回看 + 原地精准 ✎ 纠错 / 🗑 删除） */}
      <MobileBottomSheet
        open={timelineSheetOpen}
        onClose={() => {
          setTimelineSheetOpen(false);
          setEditingId(null);
        }}
        title={`比赛事件记录（${events.length}）`}
      >
        {match && (
          <div className="space-y-3">
            {events.length > 0 && (
              <div className="flex items-center justify-between text-[10.5px] text-[var(--m-fg-muted)]">
                <span>按场节与本节时间排序</span>
                <span>点 ✎ 纠错 · 🗑 删除</span>
              </div>
            )}

            {renderTimelineGroups(false, "暂无事件记录，点击左右花名册球员即可录入")}
          </div>
        )}
      </MobileBottomSheet>

      {/* 抽屉 3：技术统计（7 项纯整数）+ 球员出场时长 + MVP/更正备注 */}
      <MobileBottomSheet
        open={statsSheetOpen}
        onClose={() => setStatsSheetOpen(false)}
        title="技术统计与出场时长"
      >
        {match && exec && (
          <div className="space-y-3.5">
            {renderStatsComparisonCard()}

            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11.5px] font-semibold text-[var(--m-fg)]">
                  学生出场时长统计
                </span>
                <span className="text-[10px] text-[var(--m-fg-muted)]">由首发与换人自动累计</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                {(
                  [
                    {
                      title: match.home,
                      roster: homeRoster,
                      starters: homeStarters,
                      info: homePlayInfo,
                    },
                    {
                      title: match.away,
                      roster: awayRoster,
                      starters: awayStarters,
                      info: awayPlayInfo,
                    },
                  ] as const
                ).map((col) => (
                  <div key={col.title} className="space-y-1">
                    <div className="font-semibold text-[var(--m-fg)]">{col.title}</div>
                    {col.roster.map((s) => {
                      const label = playerLabel(s);
                      const sec = col.info.secondsMap[label] ?? 0;
                      const isStarter = col.starters.includes(label);
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded bg-[var(--m-surface)] px-2 py-1"
                        >
                          <span className="truncate text-[var(--m-fg)]">
                            {s.number} {s.name}
                            {isStarter && (
                              <span className="ml-0.5 text-[9px] text-[var(--m-brand-text)]">
                                首
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-[var(--m-fg-muted)]">
                            {formatDurationMMSS(sec)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {mvp && (
              <div className="flex items-center justify-between rounded-lg bg-amber-400/15 px-3 py-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  全场 MVP：{mvp}
                </span>
                <button
                  type="button"
                  onClick={() => setMvp("")}
                  className="text-[10.5px] text-[var(--m-fg-muted)]"
                >
                  清除
                </button>
              </div>
            )}

            {exec.state === "FINISHED" && (
              <input
                type="text"
                placeholder="更正原因（事后改分留痕）"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] px-3 py-2 text-[11.5px]"
              />
            )}
          </div>
        )}
      </MobileBottomSheet>

      {/* 抽屉 4：修改主客队球衣/背心颜色 */}
      <MobileBottomSheet
        open={jerseySheetOpen}
        onClose={() => setJerseySheetOpen(false)}
        title="主客队球衣 / 背心颜色"
      >
        <div className="space-y-3 text-[12px]">
          {(
            [
              { label: `主队 · ${match?.home ?? ""}`, value: homeJersey, setter: setHomeJersey },
              { label: `客队 · ${match?.away ?? ""}`, value: awayJersey, setter: setAwayJersey },
            ] as const
          ).map((row) => (
            <div key={row.label} className="space-y-1.5">
              <div className="font-semibold text-[var(--m-fg)]">{row.label}</div>
              <div className="grid grid-cols-4 gap-1.5">
                {JERSEY_COLORS.map((c) => {
                  const active = row.value === c.key;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => row.setter(c.key)}
                      className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] ${
                        active
                          ? "border-[var(--m-brand)] bg-[var(--m-brand-soft)] font-semibold"
                          : "border-[var(--m-border)]"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border"
                        style={{ backgroundColor: c.hex, borderColor: c.borderHex }}
                      />
                      <span>{c.label}</span>
                      {active && <Check className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              if (match) updateMatchJerseys(match.id, homeJersey, awayJersey);
              setJerseySheetOpen(false);
              toast.success("已同步保存双方球衣颜色");
            }}
            className="w-full rounded-xl bg-[var(--m-brand)] py-2 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
          >
            确认球衣颜色
          </button>
        </div>
      </MobileBottomSheet>

      {/* 抽屉 5：更多操作（主客队弃权 / 主客对调 / 清空重录 + 底部确定按钮） */}
      <MobileBottomSheet
        open={moreSheetOpen}
        onClose={() => {
          setMoreSheetOpen(false);
          setMoreSelection(null);
          setClearConfirmOpen(false);
        }}
        title="更多操作"
      >
        {match && exec && (
          <div className="space-y-3 text-[12px]">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setMoreSelection((prev) => (prev === "forfeit_home" ? null : "forfeit_home"))
                }
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11.5px] font-semibold transition-colors ${
                  moreSelection === "forfeit_home"
                    ? "border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                    : "border-[var(--m-border)] text-[var(--m-fg)]"
                }`}
              >
                {moreSelection === "forfeit_home" ? (
                  <Check className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Ban className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{match.home} 弃权</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setMoreSelection((prev) => (prev === "forfeit_away" ? null : "forfeit_away"))
                }
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11.5px] font-semibold transition-colors ${
                  moreSelection === "forfeit_away"
                    ? "border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                    : "border-[var(--m-border)] text-[var(--m-fg)]"
                }`}
              >
                {moreSelection === "forfeit_away" ? (
                  <Check className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Ban className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{match.away} 弃权</span>
              </button>
              <button
                type="button"
                disabled={!canSwapHomeAway}
                onClick={() =>
                  setMoreSelection((prev) => (prev === "swap_sides" ? null : "swap_sides"))
                }
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  moreSelection === "swap_sides"
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] text-[var(--m-fg)]"
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
                <span>主客对调</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setMoreSelection((prev) => (prev === "clear" ? null : "clear"))
                }
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11.5px] font-semibold transition-colors ${
                  moreSelection === "clear"
                    ? "border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    : "border-[var(--m-border)] text-[var(--m-fg)]"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>清空重录</span>
              </button>
            </div>

            {moreSelection === null && resultType === "forfeit" && (
              <div className="rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] px-3 py-2 text-center text-[11px] text-[var(--m-brand-text)]">
                已取消选中弃权球队，点击「确定」将恢复正常按事件计分（已录数据保留）
              </div>
            )}

            {moreSelection === "swap_sides" && (
              <div className="rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] px-3 py-2 text-center text-[11px] text-[var(--m-brand-text)]">
                {match.away}（主） vs {match.home}（客）· 已录数据同步跟随
              </div>
            )}

            {moreSelection === "clear" && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-center text-[11px] text-rose-600 dark:text-rose-400">
                选择确定后将二次确认清空本场全部已录数据{exec.state === "FINISHED" ? "（若下游淘汰赛已完赛将阻断）" : ""}
              </div>
            )}

            <div className="border-t border-[var(--m-border-subtle)] pt-2.5">
              <button
                type="button"
                data-hotspot="true"
                disabled={moreSelection === null && resultType === "normal"}
                onClick={() => {
                  if (moreSelection === "clear") {
                    setRevokeReason("");
                    setClearConfirmOpen(true);
                    return;
                  }
                  if (moreSelection === "swap_sides") {
                    const res = swapMatchHomeAway(match.id);
                    if (!res.ok) {
                      toast.warning(res.error ?? "当前状态不支持主客对调");
                      return;
                    }
                    setHomeJersey(awayJersey);
                    setAwayJersey(homeJersey);
                    setHomeStarters(awayStarters);
                    setAwayStarters(homeStarters);
                    setManualHome(manualAway);
                    setManualAway(manualHome);
                    setPenaltyHome(penaltyAway);
                    setPenaltyAway(penaltyHome);
                    setForfeitSide((prev) => (prev === "home" ? "away" : "home"));
                    setEvents((prev) =>
                      prev.map((ev) => ({ ...ev, team: ev.team === "home" ? "away" : "home" }))
                    );
                    setHalftimeDraft((prev) => ({ home: prev.away, away: prev.home }));
                    setEditStartersSide(null);
                    setQuickUndoToast(null);
                    setMoreSheetOpen(false);
                    setMoreSelection(null);
                    toast.success("已对调主客");
                    return;
                  }
                  if (selectedForfeitSide && draftForfeitEval) {
                    setResultType("forfeit");
                    setForfeitSide(selectedForfeitSide);
                    setForfeitScoreMode(draftForfeitEval.mode);
                    setScoreMode("manual");
                    setManualHome(String(draftForfeitEval.homeScore));
                    setManualAway(String(draftForfeitEval.awayScore));
                    setPenaltyHome("");
                    setPenaltyAway("");
                    setTimerRunning(false);
                    setMoreSheetOpen(false);
                    setMoreSelection(null);
                    toast.info(
                      `${selectedForfeitSide === "home" ? match.home : match.away}已弃权，请点右上角「${exec.state === "FINISHED" ? "保存" : "完赛"}」`
                    );
                    return;
                  }
                  if (moreSelection === null && resultType === "forfeit") {
                    setResultType("normal");
                    setForfeitScoreMode("default_penalty");
                    setScoreMode("auto");
                    setManualHome(String(autoScores.home));
                    setManualAway(String(autoScores.away));
                    setMoreSheetOpen(false);
                    setMoreSelection(null);
                    toast.info(`已取消弃权标记，恢复正常计分（${autoScores.home}:${autoScores.away}）`);
                  }
                }}
                className={`w-full rounded-xl py-2.5 text-[12.5px] font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${
                  moreSelection === "clear"
                    ? "bg-rose-500 text-white"
                    : "bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                }`}
              >
                确定
              </button>
            </div>
          </div>
        )}
      </MobileBottomSheet>

      {/* 二次确认弹窗：清空重录 */}
      <MobileBottomSheet
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="确认清空重录"
      >
        {match && exec && (
          <div className="space-y-3 text-[12px]">
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-center leading-relaxed text-rose-600 dark:text-rose-400">
              <div className="font-semibold">所有录入数据将会全部清空</div>
              <div className="mt-1 text-[11px] opacity-90">
                {exec.state === "FINISHED"
                  ? "清空后将撤回完赛状态并退回未开始；若与下游已完赛晋级产生矛盾将自动阻断。"
                  : "将清除本场已录事件、计时与弃权标记，恢复为未开始。"}
              </div>
            </div>

            {exec.state === "FINISHED" && (
              <input
                type="text"
                placeholder="请填写清空重录原因（必填）"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                className="w-full rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] px-3 py-2 text-[11.5px]"
              />
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setClearConfirmOpen(false)}
                className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  if (exec.state === "FINISHED") {
                    if (!revokeReason.trim()) {
                      toast.warning("请填写清空重录原因");
                      return;
                    }
                    const res = resetMatchExecution(match.id, revokeReason);
                    if (!res.ok) {
                      toast.warning(res.error ?? "与下游比赛晋级矛盾，已阻断清空");
                      return;
                    }
                    setIsEditingFinished(false);
                  }
                  setEvents([]);
                  setResultType("normal");
                  setForfeitScoreMode("default_penalty");
                  setScoreMode("auto");
                  setManualHome("0");
                  setManualAway("0");
                  setPenaltyHome("");
                  setPenaltyAway("");
                  setMvp("");
                  setPhase("pre");
                  setPeriodIdx(0);
                  setClockSec(0);
                  setTimerRunning(false);
                  setSubSheet(null);
                  setHalftimeDraft({ home: null, away: null });
                  setClearConfirmOpen(false);
                  setMoreSheetOpen(false);
                  setMoreSelection(null);
                  setRevokeReason("");
                  setOcrBanner(false);
                  toast.success(`已清空 场${match.code} 全部录入数据`);
                }}
                className="rounded-xl bg-rose-500 py-2.5 text-[12.5px] font-semibold text-white"
              >
                确认
              </button>
            </div>
          </div>
        )}
      </MobileBottomSheet>

      {/* 抽屉 6：场节与计时调整（草稿态微调 + 本节归零 + 取消/保存 + 弱化全部归零） */}
      <MobileBottomSheet
        open={clockAdjustOpen}
        onClose={() => setClockAdjustOpen(false)}
        title="场节与计时调整"
      >
        <div className="space-y-3.5 text-[12px]">
          {/* 上层：当前节本节时间编辑 + 快捷调时/本节归零 */}
          <div className="space-y-2">
            <div className="text-center text-[10.5px] text-[var(--m-fg-muted)]">
              当前编辑：{periodOptions[draftPeriodIdx] ?? "当前节"}本节时间（满 {currentPeriodMinutes} 分钟后仍可继续走表补时）
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 focus-within:border-[var(--m-brand)]">
              <Clock className="h-4.5 w-4.5 shrink-0 text-[var(--m-brand-text)]" />
              <div className="flex items-center gap-0.5 font-mono text-[22px] font-bold tabular-nums text-[var(--m-fg)]">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  aria-label="计时器分钟"
                  value={draftMinStr}
                  onChange={(e) => setDraftMinStr(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  className="w-10 bg-transparent text-center outline-none"
                />
                <span className="text-[var(--m-fg-muted)]">:</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  aria-label="计时器秒数"
                  value={draftSecStr}
                  onChange={(e) => setDraftSecStr(e.target.value.replace(/\D/g, "").slice(0, 2))}
                  className="w-10 bg-transparent text-center outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setDraftFromSeconds(getDraftClockSeconds() - 60)}
                className="rounded-lg border border-[var(--m-border)] py-1.5 text-[11.5px] font-semibold text-[var(--m-fg)]"
              >
                -1 分
              </button>
              <button
                type="button"
                onClick={() => setDraftFromSeconds(getDraftClockSeconds() + 60)}
                className="rounded-lg border border-[var(--m-border)] py-1.5 text-[11.5px] font-semibold text-[var(--m-fg)]"
              >
                +1 分
              </button>
              <button
                type="button"
                onClick={() => setDraftFromSeconds(getDraftClockSeconds() + 300)}
                className="rounded-lg border border-[var(--m-border)] py-1.5 text-[11.5px] font-semibold text-[var(--m-fg)]"
              >
                +5 分
              </button>
              <button
                type="button"
                onClick={() => setDraftFromSeconds(0)}
                className="rounded-lg border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] py-1.5 text-[11.5px] font-semibold text-[var(--m-amber-text)]"
              >
                本节归零
              </button>
            </div>
          </div>

          {/* 中层：当前场节选择 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--m-fg-muted)]">
              <span>切换当前场节</span>
              {extraEnabledByRule && !showExtraPeriods && (
                <span className="text-[10px]">淘汰赛平局自动解锁加时</span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {periodOptions.map((p, idx) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setDraftPeriodIdx(idx)}
                  className={`rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold ${
                    draftPeriodIdx === idx
                      ? "border-[var(--m-brand)] bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                      : "border-[var(--m-border)] text-[var(--m-fg)]"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* 底层主操作：取消 / 保存更改 */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setClockAdjustOpen(false)}
              className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSaveClockAdjust}
              className="rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
            >
              保存更改
            </button>
          </div>

          {/* 最底部独立弱化危险操作：全部归零 */}
          <div className="border-t border-[var(--m-border-subtle)] pt-2 text-center">
            <button
              type="button"
              disabled={clockSec === 0 && phase === "pre"}
              onClick={handleStopwatchReset}
              className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[11.5px] font-medium text-rose-500 transition-colors active:bg-rose-500/10 disabled:opacity-35"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              全部归零（回到未开赛 00:00）
            </button>
          </div>
        </div>
      </MobileBottomSheet>

      {/* 抽屉 7：已有事件时的计时器归零保护确认 */}
      <MobileBottomSheet
        open={resetClockConfirmOpen}
        onClose={() => setResetClockConfirmOpen(false)}
        title="确认归零计时器"
      >
        <div className="space-y-3 text-[12px]">
          <p className="leading-relaxed text-[var(--m-fg-muted)]">
            当前已录入 <strong className="text-[var(--m-fg)]">{events.length}</strong>{" "}
            条比赛事件，归零后计时器将回到 <strong className="font-mono">00:00</strong>
            （不会删除已录入的事件，已有事件时间可在「记录」中手动修改）。
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setResetClockConfirmOpen(false)}
              className="rounded-xl border border-[var(--m-border)] py-2 font-semibold text-[var(--m-fg)]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={executeClockReset}
              className="rounded-xl bg-rose-500 py-2 font-semibold text-white"
            >
              仅归零计时器
            </button>
          </div>
        </div>
      </MobileBottomSheet>
      {/* 抽屉 8：终场核对与完赛确认（右上角「完赛 / 保存」唯一收口，防误触提交） */}
      <MobileBottomSheet
        open={finishSheetOpen}
        onClose={() => setFinishSheetOpen(false)}
        title={exec?.state === "FINISHED" ? "核对并保存赛果更正" : "终场核对与完赛"}
      >
        {match && exec && (
          <div className="space-y-3 text-[12px]">
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] p-3 text-center">
              <div className="text-[10.5px] text-[var(--m-fg-muted)]">
                {formatMatchDisplayName(match, { disciplineName: discipline?.name })} ·{" "}
                {phase === "pre" && clockSec === 0
                  ? "未开赛"
                  : phase === "halftime"
                    ? "中场休息 00:00"
                    : `${currentPeriodLabel} ${formatDurationMMSS(periodElapsedSec)}`}
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <span className="truncate text-right text-[13px] font-bold text-[var(--m-fg)]">
                  {match.home}
                </span>
                <span className="font-mono text-[22px] font-extrabold tabular-nums text-[var(--m-brand-text)]">
                  {effectiveHomeScore} : {effectiveAwayScore}
                </span>
                <span className="truncate text-left text-[13px] font-bold text-[var(--m-fg)]">
                  {match.away}
                </span>
              </div>
              <div className="mt-1.5 text-[10.5px] text-[var(--m-fg-muted)]">
                {resultType === "forfeit"
                  ? `弃权判负（${forfeitSide === "home" ? match.home : match.away} 弃权）`
                  : `已录入 ${events.length} 条比赛事件 · ${mvp ? `MVP：${mvp}` : "暂未指定 MVP"}`}
              </div>
            </div>

            {isBlankZeroZero && (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] px-3 py-2 text-[11px] leading-relaxed text-[var(--m-amber-text)]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  当前未启动计时且无任何比赛事件，确认本场以{" "}
                  <strong className="font-mono">0 : 0</strong> 完赛吗？（若本场未开打请点「继续执裁」）
                </span>
              </div>
            )}

            {needsPenaltyShootout && (
              <div className="rounded-xl border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] p-3 text-center">
                <div className="text-[11px] font-semibold text-[var(--m-amber-text)]">
                  淘汰赛平局须分胜负 · 点球大战决胜
                </div>
                <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <div className="space-y-1">
                    <div className="truncate text-[10.5px] font-semibold text-[var(--m-fg)]">
                      {match.home}
                    </div>
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepPenalty(setPenaltyHome, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={penaltyHome}
                        onChange={(e) =>
                          setPenaltyHome(e.target.value.replace(/\D/g, "").slice(0, 2))
                        }
                        className="h-7 w-10 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-center font-mono text-[13px] font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => stepPenalty(setPenaltyHome, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <span className="mt-4 font-mono text-[14px] font-bold text-[var(--m-fg)]">:</span>
                  <div className="space-y-1">
                    <div className="truncate text-[10.5px] font-semibold text-[var(--m-fg)]">
                      {match.away}
                    </div>
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepPenalty(setPenaltyAway, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={penaltyAway}
                        onChange={(e) =>
                          setPenaltyAway(e.target.value.replace(/\D/g, "").slice(0, 2))
                        }
                        className="h-7 w-10 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-center font-mono text-[13px] font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => stepPenalty(setPenaltyAway, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
                <div className="mt-2 text-[10.5px] font-medium">
                  {penaltyWinnerName ? (
                    <span className="text-[var(--m-brand-text)]">
                      胜方：{penaltyWinnerName}（点球 {parsedPenHome}:{parsedPenAway} 晋级）
                    </span>
                  ) : penaltyTie ? (
                    <span className="text-[var(--m-rose-text)]">
                      点球大战必须决出胜负，不能打平
                    </span>
                  ) : (
                    <span className="text-[var(--m-amber-text)]">
                      仅录点球总比分决胜，不计入射手榜
                    </span>
                  )}
                </div>
              </div>
            )}

            {exec.state === "FINISHED" && (
              <input
                type="text"
                placeholder="更正原因（选填，事后改分留痕）"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-[var(--m-border)] bg-[var(--m-canvas)] px-3 py-2 text-[11.5px]"
              />
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFinishSheetOpen(false)}
                className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
              >
                继续执裁
              </button>
              <button
                type="button"
                data-hotspot="true"
                disabled={penaltyIncomplete || (resultType === "normal" && !hasValidScore)}
                onClick={handleConfirm}
                className="rounded-xl bg-[var(--m-brand)] px-2 py-2.5 text-[12px] font-semibold text-[var(--m-brand-fg)] transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
              >
                {penaltyIncomplete
                  ? "请填写点球分出胜负"
                  : exec.state === "FINISHED"
                    ? penaltyWinnerName
                      ? `保存更正 · ${penaltyWinnerName} 晋级`
                      : "确认保存更正"
                    : penaltyWinnerName
                      ? `确认完赛 · ${penaltyWinnerName} 晋级`
                      : isBlankZeroZero
                        ? "确认 0 : 0 完赛"
                        : "确认完赛"}
              </button>
            </div>
          </div>
        )}
      </MobileBottomSheet>

      {/* 抽屉 9：离开现场执裁防误触拦截 */}
      <MobileBottomSheet
        open={exitConfirmOpen}
        onClose={() => setExitConfirmOpen(false)}
        title="确认离开现场执裁"
      >
        <div className="space-y-3 text-[12px]">
          <div className="rounded-xl border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] p-3 leading-relaxed text-[var(--m-amber-text)]">
            当前比赛{timerRunning ? "正在计时中" : "尚有未提交的记录"}（{currentPeriodLabel}{" "}
            <span className="font-mono font-bold">{formatDurationMMSS(clockSec)}</span> ·{" "}
            {events.length} 条事件）。真机端进行中将同步禁用系统侧滑返回并本地暂存草稿，确认现在退出吗？
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setExitConfirmOpen(false);
                ctx.goBack("F-02");
              }}
              className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
            >
              暂停并返回
            </button>
            <button
              type="button"
              onClick={() => setExitConfirmOpen(false)}
              className="rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
            >
              继续执裁
            </button>
          </div>
        </div>
      </MobileBottomSheet>
      {/* 抽屉 10：首发人数低于最低开赛标准确认 */}
      <MobileBottomSheet
        open={Boolean(lowStartersConfirm)}
        onClose={() => setLowStartersConfirm(null)}
        title="人数低于最低开赛标准"
      >
        {lowStartersConfirm && (
          <div className="space-y-3 text-[12px]">
            <div className="rounded-xl border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] p-3 leading-relaxed text-[var(--m-amber-text)]">
              {lowStartersConfirm.warnings.join("，")}，低于本设项最低开赛人数（{minStartPlayers}{" "}
              人）。若实际少打一人照常比赛，可点击继续。
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditStartersSide(lowStartersConfirm.sideToEdit);
                  setLowStartersConfirm(null);
                }}
                className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
              >
                去调整
              </button>
              <button
                type="button"
                onClick={() => {
                  setLowStartersConfirm(null);
                  handleStartNextPeriod(true);
                }}
                className="rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
              >
                {phase === "pre" ? "仍要开赛" : "仍要开球"}
              </button>
            </div>
          </div>
        )}
      </MobileBottomSheet>
    </PhoneViewport>
  );
}
