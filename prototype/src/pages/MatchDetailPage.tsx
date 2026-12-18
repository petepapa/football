import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  MapPin,
  Minus,
  Network,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  ShieldAlert,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { stages, type Student } from "@/lib/data";
import { MatchRecordSheetDialog } from "@/components/MatchRecordSheetDialog";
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
  getRosterForEntry,
  isMatchExecutable,
  isPersonalGoalEvent,
  JERSEY_COLORS,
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

function parseTimeFields(
  minStr: string,
  secStr: string
): { minute?: number; second?: number } {
  const mTrim = minStr.trim();
  const sTrim = secStr.trim();
  if (!mTrim && !sTrim) return { minute: undefined, second: undefined };
  const rawMin = mTrim ? Number(mTrim) : 0;
  const minute = Number.isFinite(rawMin) ? Math.max(0, Math.round(rawMin)) : 0;
  const rawSec = sTrim ? Number(sTrim) : 0;
  const second = Number.isFinite(rawSec) ? Math.min(59, Math.max(0, Math.round(rawSec))) : 0;
  return { minute, second };
}
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const EVENT_TYPE_OPTIONS: { value: MatchEventType; label: string }[] = [
  { value: "goal", label: "进球" },
  { value: "penalty_goal", label: "点球进" },
  { value: "free_kick_goal", label: "任意球直接破门" },
  { value: "shot_miss", label: "射偏/被扑" },
  { value: "penalty_miss", label: "点球未进" },
  { value: "own_goal", label: "乌龙球（对方+1）" },
  { value: "corner", label: "角球" },
  { value: "foul", label: "犯规" },
  { value: "yellow", label: "黄牌" },
  { value: "red", label: "红牌" },
];

/** 统一比赛事件图标（进球类均用足球，红黄牌用方块，其余匹配专属图形） */
function EventIcon({
  type,
  className,
  title,
}: {
  type: MatchEventType;
  className?: string;
  title?: string;
}) {
  // 1. 黄色 / 红色方块牌
  if (type === "yellow") {
    return (
      <span
        title={title ?? "黄牌"}
        aria-label={title ?? "黄牌"}
        className={cn(
          "inline-block h-3.5 w-2.5 shrink-0 rounded-[2px] border border-amber-500 bg-amber-400 shadow-2xs",
          className
        )}
      />
    );
  }
  if (type === "red") {
    return (
      <span
        title={title ?? "红牌"}
        aria-label={title ?? "红牌"}
        className={cn(
          "inline-block h-3.5 w-2.5 shrink-0 rounded-[2px] border border-red-700 bg-red-600 shadow-2xs",
          className
        )}
      />
    );
  }

  // 2. 所有进球（运动战 / 任意球直接破门 / 点球进）统一使用足球图标
  if (type === "goal" || type === "free_kick_goal" || type === "penalty_goal") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn("h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400", className)}
        aria-label={title}
      >
        {title && <title>{title}</title>}
        <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.75" />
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

  // 3. 乌龙球：红色警示足球 + 反向斜杠
  if (type === "own_goal") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn("h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400", className)}
        aria-label={title ?? "乌龙球"}
      >
        {title && <title>{title}</title>}
        <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
        <polygon points="12,8.2 15,10.4 13.9,14 10.1,14 9,10.4" fill="currentColor" fillOpacity="0.45" />
        <path d="M5.5 18.5L18.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 4. 射门未进：虚线门框/偏出靶心
  if (type === "shot_miss") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn("h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400", className)}
        aria-label={title ?? "射门未进"}
      >
        {title && <title>{title}</title>}
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2.5" />
        <path d="M9 15L15 9M15 9H11M15 9V13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // 5. 角球：角旗图标
  if (type === "corner") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn("h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400", className)}
        aria-label={title ?? "角球"}
      >
        {title && <title>{title}</title>}
        <path d="M6 20V4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6 5L17.5 8.5L6 12Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M3.5 20A5 5 0 0 1 8.5 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 7. 点球未进：点球圆叉
  if (type === "penalty_miss") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn("h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400", className)}
        aria-label={title ?? "点球未进"}
      >
        {title && <title>{title}</title>}
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.75" />
        <path d="M9 9L15 15M15 9L9 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // 7b. 换人：双向箭头
  if (type === "sub") {
    return (
      <ArrowLeftRight
        className={cn("h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400", className)}
        aria-label={title ?? "换人"}
      />
    );
  }

  // 8. 犯规：三角警示标识
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400", className)}
      aria-label={title ?? "犯规"}
    >
      {title && <title>{title}</title>}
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

export function MatchDetailPage() {
  const navigate = useNavigate();
  const { matchId = "" } = useParams();
  const { disciplines, entries, closedDisciplineIds } = usePrototypeState();

  const allMatches = getMergedMatches();
  const match = allMatches.find((m) => m.id === matchId);
  const discipline = match ? disciplines.find((d) => d.id === match.disciplineId) : undefined;
  const stage = match ? stages.find((s) => s.id === match.stageId) : undefined;
  const exec = match ? getMatchExecution(match.id) : undefined;
  const executable = match ? isMatchExecutable(match) : false;
  const isKnockout = stage?.format === "淘汰赛";
  const periodsCount = discipline?.rules.matchDuration.periods ?? 2;
  const periodMinutes = discipline?.rules.matchDuration.periodMinutes ?? 15;
  const extraRule = discipline?.rules.knockoutTieRule;
  const hasExtraTimeRule = isKnockout && extraRule?.mode === "extra_time_then_penalties";
  const extraPeriodsCount = hasExtraTimeRule ? Math.max(1, extraRule?.extraPeriods ?? 2) : 0;
  const extraPeriodMinutes = extraRule?.extraPeriodMinutes ?? 5;

  const periodOptions = React.useMemo(
    () => getMatchPeriodOptions(periodsCount, hasExtraTimeRule, extraPeriodsCount),
    [periodsCount, hasExtraTimeRule, extraPeriodsCount]
  );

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

  // 同设项其他已完赛场次红黄牌统计（停赛预警）
  const suspensionStats = React.useMemo(() => {
    const map = new Map<string, { yellow: number; red: number }>();
    if (!match) return map;
    allMatches
      .filter((m) => m.disciplineId === match.disciplineId && m.id !== match.id)
      .forEach((m) => {
        const rec = getMatchExecution(m.id);
        if (rec.state !== "FINISHED") return;
        rec.events.forEach((ev) => {
          if ((ev.type !== "yellow" && ev.type !== "red") || !ev.player) return;
          const teamName = ev.team === "home" ? m.home : m.away;
          const key = `${teamName}|${ev.player}`;
          const prev = map.get(key) ?? { yellow: 0, red: 0 };
          if (ev.type === "yellow") prev.yellow += 1;
          if (ev.type === "red") prev.red += 1;
          map.set(key, prev);
        });
      });
    return map;
  }, [allMatches, match]);

  const [resultType, setResultType] = React.useState<"normal" | "forfeit">("normal");
  const [forfeitSide, setForfeitSide] = React.useState<"home" | "away">("away");
  const [forfeitScoreMode, setForfeitScoreMode] =
    React.useState<ForfeitScoreMode>("default_penalty");
  const [homeJersey, setHomeJersey] = React.useState<JerseyColorKey>("red");
  const [awayJersey, setAwayJersey] = React.useState<JerseyColorKey>("blue");

  // 球衣修改弹窗状态
  const [jerseyModalSide, setJerseyModalSide] = React.useState<"home" | "away" | null>(null);
  const [draftJersey, setDraftJersey] = React.useState<JerseyColorKey>("red");

  const [scoreMode, setScoreMode] = React.useState<"auto" | "manual">("auto");
  const [homeScore, setHomeScore] = React.useState<string>("0");
  const [awayScore, setAwayScore] = React.useState<string>("0");
  const [penaltyHome, setPenaltyHome] = React.useState<string>("");
  const [penaltyAway, setPenaltyAway] = React.useState<string>("");
  const [mvp, setMvp] = React.useState<string>("");
  const [events, setEvents] = React.useState<MatchEventItem[]>([]);
  const [homeStarters, setHomeStarters] = React.useState<string[]>([]);
  const [awayStarters, setAwayStarters] = React.useState<string[]>([]);
  const [editStartersSide, setEditStartersSide] = React.useState<"home" | "away" | null>(null);
  const [pcSwapState, setPcSwapState] = React.useState<{
    side: "home" | "away";
    outPlayer: string;
  } | null>(null);
  const [pcSwapPeriod, setPcSwapPeriod] = React.useState<string>("下半场");
  const [pcSwapMinute, setPcSwapMinute] = React.useState<string>("15");
  const [pcSwapSecond, setPcSwapSecond] = React.useState<string>("00");
  const [reason, setReason] = React.useState<string>("");
  const [ocrHint, setOcrHint] = React.useState<boolean>(false);
  const [sheetPreviewOpen, setSheetPreviewOpen] = React.useState<boolean>(false);

  // 弹出式事件录入弹窗状态
  const [eventModalOpen, setEventModalOpen] = React.useState<boolean>(false);
  const [modalTeam, setModalTeam] = React.useState<"home" | "away">("home");
  const [modalPlayer, setModalPlayer] = React.useState<string>("");
  const [modalPeriod, setModalPeriod] = React.useState<string>("上半场");
  const [modalMinute, setModalMinute] = React.useState<string>("");
  const [modalSecond, setModalSecond] = React.useState<string>("");
  const [keepModalOpen, setKeepModalOpen] = React.useState<boolean>(false);

  // 行内编辑时间线事件状态
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editPeriod, setEditPeriod] = React.useState<string>("上半场");
  const [editMinute, setEditMinute] = React.useState<string>("");
  const [editSecond, setEditSecond] = React.useState<string>("");
  const [editType, setEditType] = React.useState<MatchEventType>("goal");
  const [editPlayer, setEditPlayer] = React.useState<string>("");
  const [editPlayerIn, setEditPlayerIn] = React.useState<string>("");

  const skipNextSyncRef = React.useRef(false);

  React.useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    if (!match || !exec) return;
    setResultType(exec.resultType);
    setForfeitSide(exec.forfeitSide ?? "away");
    setForfeitScoreMode(exec.forfeitScoreMode ?? "default_penalty");
    setHomeJersey(exec.homeJersey ?? "red");
    setAwayJersey(exec.awayJersey ?? "blue");
    setJerseyModalSide(null);

    const derived = computeScoresFromEvents(exec.events);
    const matchesDerived =
      (exec.homeScore ?? 0) === derived.home && (exec.awayScore ?? 0) === derived.away;
    setScoreMode(
      exec.resultType === "forfeit" || (exec.state === "FINISHED" && !matchesDerived)
        ? "manual"
        : "auto"
    );
    setHomeScore(String(exec.homeScore ?? 0));
    setAwayScore(String(exec.awayScore ?? 0));
    setPenaltyHome(exec.penaltyHome !== undefined ? String(exec.penaltyHome) : "");
    setPenaltyAway(exec.penaltyAway !== undefined ? String(exec.penaltyAway) : "");
    setMvp(exec.mvp ?? "");
    setEvents(exec.events);
    const expected = getExpectedStartersCount(discipline?.format);
    setHomeStarters(
      exec.homeStarters?.length
        ? exec.homeStarters
        : homeRoster.slice(0, expected).map((s) => `${s.number}号 ${s.name}`)
    );
    setAwayStarters(
      exec.awayStarters?.length
        ? exec.awayStarters
        : awayRoster.slice(0, expected).map((s) => `${s.number}号 ${s.name}`)
    );
    setEditStartersSide(null);
    setPcSwapState(null);
    setReason("");
    setOcrHint(false);
    setEditingId(null);
    setEventModalOpen(false);
    setModalPeriod(periodOptions[0] ?? "上半场");
    setModalMinute("");
    setModalSecond("");
  }, [match?.id, exec?.state, exec?.homeScore, exec?.awayScore, exec?.events.length]);

  const eventDerivedScores = React.useMemo(() => computeScoresFromEvents(events), [events]);

  React.useEffect(() => {
    if (resultType === "normal" && scoreMode === "auto") {
      setHomeScore(String(eventDerivedScores.home));
      setAwayScore(String(eventDerivedScores.away));
    }
  }, [eventDerivedScores.home, eventDerivedScores.away, resultType, scoreMode]);

  const forfeitEventSyncKey = `${events.length}:${eventDerivedScores.home}:${eventDerivedScores.away}`;
  const prevForfeitEventSyncKeyRef = React.useRef(forfeitEventSyncKey);
  React.useEffect(() => {
    if (prevForfeitEventSyncKeyRef.current === forfeitEventSyncKey) return;
    prevForfeitEventSyncKeyRef.current = forfeitEventSyncKey;
    if (resultType !== "forfeit") return;
    const evalRes = evaluateFifaForfeit({
      forfeitSide,
      actualHome: eventDerivedScores.home,
      actualAway: eventDerivedScores.away,
      hasActualProgress: events.length > 0,
      rule: discipline?.rules.forfeitRule,
    });
    setForfeitScoreMode(evalRes.mode);
    setHomeScore(String(evalRes.homeScore));
    setAwayScore(String(evalRes.awayScore));
  }, [
    forfeitEventSyncKey,
    resultType,
    forfeitSide,
    eventDerivedScores.home,
    eventDerivedScores.away,
    events.length,
    discipline?.rules.forfeitRule,
  ]);

  if (!match || !exec) {
    return (
      <Card className="surface mx-auto max-w-xl p-8 text-center">
        <CardContent className="grid gap-3 pt-4">
          <div className="text-[15px] font-semibold">未找到对应比赛场次</div>
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => navigate("/football/matches")}>
              <ArrowLeft className="h-4 w-4" />
              返回比赛列表
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!executable) {
    return (
      <Card className="surface mx-auto max-w-xl p-8 text-center">
        <CardContent className="grid gap-4 pt-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="text-[15px] font-semibold">
            {formatMatchDisplayName(match, { disciplineName: discipline?.name })} · 对阵尚未落位（
            {match.home} vs {match.away}）
          </div>
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            只有双方真实球队均已落位的比赛才允许赛果录入。请等待上游比赛完赛自动回填，或前往对阵图完成抽签落位。
          </p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => navigate("/football/matches")}>
              <ArrowLeft className="h-4 w-4" />
              返回比赛列表
            </Button>
            <Button onClick={() => navigate(`/football/bracket/${match.disciplineId}`)}>
              <Network className="h-4 w-4" />
              查看对阵图
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const homeJerseyMeta = getJerseyColor(homeJersey, "red");
  const awayJerseyMeta = getJerseyColor(awayJersey, "blue");

  const openJerseyDialog = (side: "home" | "away") => {
    setJerseyModalSide(side);
    setDraftJersey(side === "home" ? homeJersey : awayJersey);
  };

  const confirmJerseyChange = () => {
    if (!jerseyModalSide) return;
    const nextHome = jerseyModalSide === "home" ? draftJersey : homeJersey;
    const nextAway = jerseyModalSide === "away" ? draftJersey : awayJersey;
    setHomeJersey(nextHome);
    setAwayJersey(nextAway);
    updateMatchJerseys(match.id, nextHome, nextAway);
    const chosen = getJerseyColor(draftJersey);
    toast.success(
      `已将${jerseyModalSide === "home" ? "主队" : "客队"}球衣颜色修改为「${chosen.label}」并保存`
    );
    setJerseyModalSide(null);
  };

  const canSwapHomeAway = Boolean(
    match &&
      match.status !== "locked" &&
      match.home !== "轮空" &&
      match.away !== "轮空" &&
      !closedDisciplineIds.includes(match.disciplineId)
  );

  const handleSwapMatchHomeAway = () => {
    if (!match || !exec) return;
    if (exec.homeScore !== exec.awayScore) {
      skipNextSyncRef.current = true;
    }
    const res = swapMatchHomeAway(match.id);
    if (!res.ok) {
      skipNextSyncRef.current = false;
      toast.warning(res.error ?? "当前状态不支持主客对调");
      return;
    }
    setHomeJersey(awayJersey);
    setAwayJersey(homeJersey);
    setHomeStarters(awayStarters);
    setAwayStarters(homeStarters);
    setHomeScore(awayScore);
    setAwayScore(homeScore);
    setPenaltyHome(penaltyAway);
    setPenaltyAway(penaltyHome);
    setForfeitSide((prev) => (prev === "home" ? "away" : "home"));
    setEvents((prev) =>
      prev.map((ev) => ({ ...ev, team: ev.team === "home" ? "away" : "home" }))
    );
    setEditStartersSide(null);
    setPcSwapState(null);
    setEditingId(null);
    toast.success("已对调主客");
  };

  const applyForfeitPreset = (side: "home" | "away") => {
    const curActualHome =
      resultType === "normal"
        ? scoreMode === "auto"
          ? eventDerivedScores.home
          : /^\d+$/.test(homeScore.trim())
            ? Number(homeScore.trim())
            : eventDerivedScores.home
        : eventDerivedScores.home;
    const curActualAway =
      resultType === "normal"
        ? scoreMode === "auto"
          ? eventDerivedScores.away
          : /^\d+$/.test(awayScore.trim())
            ? Number(awayScore.trim())
            : eventDerivedScores.away
        : eventDerivedScores.away;
    const hasProgress =
      events.length > 0 ||
      (resultType === "normal" && (curActualHome > 0 || curActualAway > 0));
    const evalRes = evaluateFifaForfeit({
      forfeitSide: side,
      actualHome: curActualHome,
      actualAway: curActualAway,
      hasActualProgress: hasProgress,
      rule: discipline?.rules.forfeitRule,
    });
    setResultType("forfeit");
    setForfeitSide(side);
    setForfeitScoreMode(evalRes.mode);
    setScoreMode("manual");
    setPenaltyHome("");
    setPenaltyAway("");
    setHomeScore(String(evalRes.homeScore));
    setAwayScore(String(evalRes.awayScore));
  };

  const toggleForfeitSide = (side: "home" | "away") => {
    if (resultType === "forfeit" && forfeitSide === side) {
      setResultType("normal");
      setForfeitScoreMode("default_penalty");
      setScoreMode("auto");
      return;
    }
    applyForfeitPreset(side);
  };

  // 全端统一比赛名称：设项名 · 阶段名(阶段赛制) · [小组] · 轮次 · 场N（自动去重）
  const stageName = stage?.name ?? match.stage;
  const stageLabel =
    stage?.format && stage.format !== stageName ? `${stageName}（${stage.format}）` : stageName;
  const matchHeadline = formatMatchDisplayName(match, {
    disciplineName: discipline?.name ?? match.disciplineId,
    stageLabel,
  });

  const openEventModal = (team: "home" | "away", playerLabel = "") => {
    setModalTeam(team);
    setModalPlayer(playerLabel);
    setModalMinute("");
    setModalSecond("");
    if (!periodOptions.includes(modalPeriod)) {
      setModalPeriod(periodOptions[0] ?? "上半场");
    }
    setEventModalOpen(true);
  };

  const modalTimeError = validateMatchEventTime(modalMinute, modalSecond);
  const editTimeError = validateMatchEventTime(editMinute, editSecond);

  const renderEventTimeNotice = (errorMsg: string | undefined) => {
    if (errorMsg) {
      return <div className="text-[11px] font-medium text-destructive">{errorMsg}</div>;
    }
    return (
      <div className="text-[10.5px] text-muted-foreground">
        选填 · 填写对应场节内的本节时间（只填分则秒默认 00，分 0–150 · 秒 00–59，兼容伤停补时）
      </div>
    );
  };

  const recordModalEvent = (type: MatchEventType) => {
    if (modalTimeError) {
      toast.warning(modalTimeError);
      return;
    }
    const team = modalTeam;
    const rawPlayer = modalPlayer.trim() || undefined;
    if ((type === "yellow" || type === "red") && !rawPlayer) {
      toast.warning("红黄牌涉及个人停赛，请点击具体球员录入");
      return;
    }
    const trimmedPlayer = type === "corner" ? undefined : rawPlayer;
    const { minute: min, second: sec } = parseTimeFields(modalMinute, modalSecond);
    const baseId = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    const priorYellowCount = trimmedPlayer
      ? events.filter((e) => e.team === team && e.player === trimmedPlayer && e.type === "yellow")
          .length
      : 0;

    const newItem: MatchEventItem = {
      id: baseId,
      period: modalPeriod || (periodOptions[0] ?? "上半场"),
      minute: min,
      second: sec,
      team,
      player: trimmedPlayer,
      type,
    };

    const added = [newItem];
    if (type === "yellow" && trimmedPlayer && priorYellowCount >= 1) {
      const redId = `${baseId}-2y`;
      const autoRed: MatchEventItem = {
        id: redId,
        period: modalPeriod || (periodOptions[0] ?? "上半场"),
        minute: min,
        second: sec,
        team,
        player: trimmedPlayer,
        type: "red",
        note: "两黄变一红",
      };
      added.push(autoRed);
      toast.warning(`${trimmedPlayer} 本场累计第 2 张黄牌，已自动触发「两黄变一红」罚下`);
    } else if (type === "own_goal") {
      const benefitTeam = team === "home" ? match.away : match.home;
      toast.info(`已记录乌龙球，${benefitTeam} 比分自动 +1`);
    }
    setEvents((prev) => {
      const next = [...prev, ...added];
      if (exec?.state !== "FINISHED") {
        const s = computeScoresFromEvents(next);
        saveMatchDraft(match.id, { events: next, homeScore: s.home, awayScore: s.away });
      }
      return next;
    });

    setModalMinute("");
    setModalSecond("");
    if (!keepModalOpen) {
      setEventModalOpen(false);
    }
  };

  const beginEditEvent = (ev: MatchEventItem) => {
    setEditingId(ev.id);
    setEditPeriod(ev.period);
    setEditMinute(ev.minute !== undefined ? String(ev.minute) : "");
    setEditSecond(ev.second !== undefined ? String(ev.second) : "");
    setEditType(ev.type);
    setEditPlayer(ev.player ?? "");
    setEditPlayerIn(ev.playerIn ?? "");
  };

  const saveEditEvent = (evId: string) => {
    const targetEv = events.find((e) => e.id === evId);
    if (targetEv?.type === "sub") {
      if (!editPlayer.trim() && !editPlayerIn.trim()) {
        toast.warning("请至少选择一位下场或上场球员");
        return;
      }
      if (editPlayer.trim() && editPlayerIn.trim() && editPlayer.trim() === editPlayerIn.trim()) {
        toast.warning("下场球员与上场球员不能为同一人");
        return;
      }
    }
    if (targetEv?.type !== "sub" && (editType === "yellow" || editType === "red") && !editPlayer.trim()) {
      toast.warning("红黄牌涉及个人停赛，必须关联具体球员");
      return;
    }
    if (editTimeError) {
      toast.warning(editTimeError);
      return;
    }
    const { minute: minVal, second: secVal } = parseTimeFields(editMinute, editSecond);
    const nextType = targetEv?.type === "sub" ? "sub" : editType;
    setEvents((prev) =>
      prev.map((item) =>
        item.id === evId
          ? {
              ...item,
              period: editPeriod || item.period,
              minute: minVal,
              second: secVal,
              type: nextType,
              player: nextType === "corner" ? undefined : editPlayer.trim() || undefined,
              ...(item.type === "sub" ? { playerIn: editPlayerIn.trim() || undefined } : {}),
            }
          : item
      )
    );
    setEditingId(null);
    toast.success("已更新该条事件");
  };

  const isValidHomeScore = /^\d+$/.test(homeScore.trim());
  const isValidAwayScore = /^\d+$/.test(awayScore.trim());
  const hasValidManualScore =
    resultType !== "normal" || scoreMode === "auto" || (isValidHomeScore && isValidAwayScore);

  const parsedHome = isValidHomeScore ? Math.max(0, Number(homeScore.trim())) : 0;
  const parsedAway = isValidAwayScore ? Math.max(0, Number(awayScore.trim())) : 0;
  const hasGoalMismatch =
    resultType === "normal" &&
    scoreMode === "manual" &&
    hasValidManualScore &&
    (eventDerivedScores.home !== parsedHome || eventDerivedScores.away !== parsedAway) &&
    (events.some((e) => isPersonalGoalEvent(e) || e.type === "own_goal") ||
      exec.state === "FINISHED");

  const needsKnockoutTieBreaker =
    resultType === "normal" && isKnockout && hasValidManualScore && parsedHome === parsedAway;

  const hasValidPenHome = /^\d+$/.test(penaltyHome.trim());
  const hasValidPenAway = /^\d+$/.test(penaltyAway.trim());
  const parsedPenHome = hasValidPenHome ? Math.max(0, Number(penaltyHome.trim())) : 0;
  const parsedPenAway = hasValidPenAway ? Math.max(0, Number(penaltyAway.trim())) : 0;
  const penaltyTie =
    needsKnockoutTieBreaker && hasValidPenHome && hasValidPenAway && parsedPenHome === parsedPenAway;
  const penaltyWinnerName =
    needsKnockoutTieBreaker && hasValidPenHome && hasValidPenAway && parsedPenHome !== parsedPenAway
      ? parsedPenHome > parsedPenAway
        ? match?.home ?? "主队"
        : match?.away ?? "客队"
      : null;
  const penaltyIncomplete = needsKnockoutTieBreaker && !penaltyWinnerName;
  const canSubmit = !(resultType === "normal" && !hasValidManualScore) && !penaltyIncomplete;

  const stepPenalty = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    delta: number
  ) => {
    setter((prev) => {
      const cur = /^\d+$/.test(prev.trim()) ? Number(prev.trim()) : 0;
      return String(Math.max(0, cur + delta));
    });
  };

  const submitForm = () => {
    if (resultType === "normal" && !hasValidManualScore) {
      toast.warning("无有效比分不允许保存，请填写完整比分（0:0 属于有效比分）");
      return;
    }

    if (exec.state === "FINISHED" && !reason.trim()) {
      toast.warning("已完赛场次更正成绩请填写更正原因以留痕");
      return;
    }

    let pHome: number | undefined;
    let pAway: number | undefined;
    if (needsKnockoutTieBreaker) {
      if (penaltyHome.trim() === "" || penaltyAway.trim() === "") {
        toast.warning("淘汰赛常规时间打平，请填写点球大战比分以决出晋级球队");
        return;
      }
      pHome = Math.max(0, Number(penaltyHome) || 0);
      pAway = Math.max(0, Number(penaltyAway) || 0);
      if (pHome === pAway) {
        toast.warning("点球大战必须决出胜负，不能再次打平");
        return;
      }
    }

    const submitRes = submitMatchResult(match.id, {
      resultType,
      forfeitSide: resultType === "forfeit" ? forfeitSide : undefined,
      forfeitScoreMode: resultType === "forfeit" ? forfeitScoreMode : undefined,
      homeJersey,
      awayJersey,
      homeStarters,
      awayStarters,
      homeScore: parsedHome,
      awayScore: parsedAway,
      penaltyHome: pHome,
      penaltyAway: pAway,
      mvp: mvp || undefined,
      events,
      sheetImageNote: ocrHint ? "拍照识图复核提交 · 原图已归档" : "记录单人工核对归档",
      reason: reason.trim() || undefined,
    });
    if (!submitRes.ok) {
      toast.warning(submitRes.error ?? "当前修改与下游已完赛晋级冲突，已阻断保存");
      return;
    }
    toast.success(
      exec.state === "FINISHED"
        ? `已保存 场${match.code} 成绩更正并重算榜单`
        : `场${match.code} 已确认完赛，榜单与下游晋级已实时更新`
    );
    setReason("");
    setOcrHint(false);
  };

  // 按场节分组并计算进球后的即时比分快照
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

  // 实时技术统计（严格 FIFA 口径：7 项纯整数对比，射门仅计真攻门，不计角球与乌龙球）
  const liveStats = React.useMemo(() => {
    const calcSide = (side: "home" | "away") => {
      const sideEvs = events.filter((e) => e.team === side);
      const count = (t: MatchEventType) => sideEvs.filter((e) => e.type === t).length;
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
    return { home: calcSide("home"), away: calcSide("away") };
  }, [events]);

  const yellowThreshold = discipline?.rules.suspensionRule.yellowCardThreshold ?? 2;
  const expectedStarters = getExpectedStartersCount(discipline?.format);
  const minStartPlayers = discipline?.rules.minStartPlayers ?? Math.min(expectedStarters, 3);

  const homePlayInfo = React.useMemo(
    () =>
      computePlayerPlayingTimes({
        side: "home",
        starters: homeStarters,
        events,
        periods: periodsCount,
        periodMinutes,
        extraPeriodMinutes,
      }),
    [homeStarters, events, periodsCount, periodMinutes, extraPeriodMinutes]
  );

  const awayPlayInfo = React.useMemo(
    () =>
      computePlayerPlayingTimes({
        side: "away",
        starters: awayStarters,
        events,
        periods: periodsCount,
        periodMinutes,
        extraPeriodMinutes,
      }),
    [awayStarters, events, periodsCount, periodMinutes, extraPeriodMinutes]
  );

  const togglePcStarter = (side: "home" | "away", label: string) => {
    const current = side === "home" ? homeStarters : awayStarters;
    const exists = current.includes(label);
    if (!exists && current.length >= expectedStarters) {
      toast.warning(
        `${discipline?.format ?? `${expectedStarters}人制`}首发最多 ${expectedStarters} 人，请先取消一位再选`
      );
      return;
    }
    const next = exists ? current.filter((p) => p !== label) : [...current, label];
    if (side === "home") setHomeStarters(next);
    else setAwayStarters(next);
    updateMatchStarters(match.id, side, next);
  };

  const startPcSwap = (side: "home" | "away", outPlayer: string) => {
    if (pcSwapState?.side === side && pcSwapState.outPlayer === outPlayer) {
      setPcSwapState(null);
      return;
    }
    setPcSwapPeriod(periodOptions[1] ?? periodOptions[0] ?? "下半场");
    setPcSwapMinute("00");
    setPcSwapSecond("00");
    setPcSwapState({ side, outPlayer });
  };

  const completePcSwap = (side: "home" | "away", outPlayer: string, inPlayer: string) => {
    const { minute: minVal, second: secVal } = parseTimeFields(pcSwapMinute, pcSwapSecond);
    const subEvent: MatchEventItem = {
      id: `ev-sub-pc-${Date.now()}`,
      period: pcSwapPeriod || periodOptions[1] || periodOptions[0] || "下半场",
      minute: minVal,
      second: secVal,
      team: side,
      player: outPlayer,
      playerIn: inPlayer,
      type: "sub",
    };
    setEvents((prev) => [...prev, subEvent]);
    setPcSwapState(null);
    const tLabel = formatEventTime(subEvent);
    toast.success(`已记录换人：${outPlayer} ↓ / ${inPlayer} ↑${tLabel ? `（${subEvent.period} ${tLabel}）` : ""}`);
  };

  // 对称花名册渲染（单行标题 + 首发/替补分组 + 实时出场时长 + 2步换人）
  const renderRosterColumn = (side: "home" | "away", teamName: string, roster: Student[]) => {
    const isHome = side === "home";
    const jersey = isHome ? homeJerseyMeta : awayJerseyMeta;
    const playInfo = isHome ? homePlayInfo : awayPlayInfo;
    const startersList = isHome ? homeStarters : awayStarters;
    const isEditingStarters = editStartersSide === side;
    const isSwappingThisSide = pcSwapState?.side === side;

    const redCardedSet = new Set(
      events
        .filter((e) => e.team === side && e.type === "red" && e.player)
        .map((e) => e.player!)
    );

    const onFieldStudents = roster.filter((s) => {
      const label = `${s.number}号 ${s.name}`;
      return isEditingStarters
        ? startersList.includes(label)
        : !redCardedSet.has(label) && playInfo.onField.has(label);
    });
    const benchStudents = roster.filter((s) => {
      const label = `${s.number}号 ${s.name}`;
      return isEditingStarters
        ? !startersList.includes(label)
        : !redCardedSet.has(label) && !playInfo.onField.has(label);
    });
    const sentOffStudents = isEditingStarters
      ? []
      : roster.filter((s) => redCardedSet.has(`${s.number}号 ${s.name}`));

    const renderStudentRow = (s: Student, isOnField: boolean, isSentOff = false) => {
      const label = `${s.number}号 ${s.name}`;
      const fullMvp = `${teamName} · ${label}`;
      const cardStat = suspensionStats.get(`${teamName}|${label}`);
      const banned = cardStat && (cardStat.red >= 1 || cardStat.yellow >= yellowThreshold);
      const isMvp = mvp === fullMvp;
      const isStarter = startersList.includes(label);
      const playedSec = playInfo.secondsMap[label] ?? 0;
      const isSwapSource = isSwappingThisSide && pcSwapState?.outPlayer === label;
      const canSwapIn = isSwappingThisSide && !isOnField && !isSentOff;

      const playerBadgeEvents = events.filter(
        (e) =>
          e.team === side &&
          e.player === label &&
          (isPersonalGoalEvent(e) || e.type === "yellow" || e.type === "red")
      );

      const numberCircle = (
        <button
          type="button"
          disabled={!isEditingStarters}
          onClick={() => isEditingStarters && togglePcStarter(side, label)}
          title={isEditingStarters ? "点击切换首发/替补" : undefined}
          className={cn(
            "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11.5px] font-bold shadow-xs transition-transform",
            isEditingStarters && "cursor-pointer hover:scale-105 ring-2 ring-primary/40"
          )}
          style={
            isOnField
              ? {
                  backgroundColor: jersey.hex,
                  color: jersey.textHex,
                  border: `1.5px solid ${jersey.borderHex}`,
                }
              : undefined
          }
        >
          {s.number}
        </button>
      );

      const playerInfo = (
        <div className={cn("min-w-0 flex-1", !isHome && "text-right")}>
          <div
            className={cn(
              "flex flex-wrap items-center gap-1",
              !isHome && "flex-row-reverse"
            )}
          >
            <span className="truncate text-[12.5px] font-medium">{s.name}</span>
            {isStarter && (
              <span className="rounded bg-primary/10 px-1 py-0.2 text-[9.5px] font-medium text-primary">
                首
              </span>
            )}
            {isSentOff && (
              <span className="rounded bg-red-600/15 px-1.5 py-0.2 text-[9.5px] font-semibold text-red-700 dark:text-red-300">
                已罚下
              </span>
            )}
            {s.captain && (
              <Badge variant="outline" className="h-4 px-1 text-[9.5px]">
                队
              </Badge>
            )}
            {banned && (
              <Badge variant="destructive" className="h-4 gap-0.5 px-1 text-[9.5px]">
                <ShieldAlert className="h-2.5 w-2.5" />
                停赛
              </Badge>
            )}
          </div>
          <div
            className={cn(
              "mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground",
              !isHome && "flex-row-reverse"
            )}
          >
            <span>{s.position}</span>
            <span className="font-mono text-[10px] tabular-nums text-primary/80">
              {formatDurationMMSS(playedSec)}
            </span>
            {playerBadgeEvents.length > 0 && (
              <span
                className={cn(
                  "inline-flex flex-wrap items-center gap-1",
                  !isHome && "flex-row-reverse"
                )}
              >
                {playerBadgeEvents.map((ev) => {
                  const t = formatEventTime(ev);
                  return (
                    <EventIcon
                      key={ev.id}
                      type={ev.type}
                      className={
                        ev.type === "yellow" || ev.type === "red"
                          ? "h-3 w-2"
                          : "h-3.5 w-3.5"
                      }
                      title={`${formatMatchEventLabel(ev)}${t ? ` ${t}` : ""}`}
                    />
                  );
                })}
              </span>
            )}
          </div>
        </div>
      );

      const actionButtons = (
        <div
          className={cn(
            "flex shrink-0 items-center gap-1",
            !isHome && "flex-row-reverse"
          )}
        >
            {isEditingStarters ? (
              <Button
                size="sm"
                variant={isStarter ? "default" : "outline"}
                disabled={!isStarter && startersList.length >= expectedStarters}
                className="h-6 px-2 text-[10.5px]"
                onClick={() => togglePcStarter(side, label)}
              >
                {isStarter ? "首发" : "设为首发"}
              </Button>
            ) : canSwapIn ? (
              <Button
                size="sm"
                className="h-6 px-2 text-[10.5px]"
                onClick={() => completePcSwap(side, pcSwapState!.outPlayer, label)}
              >
                换上
              </Button>
            ) : (
              <>
                {isOnField && benchStudents.length > 0 && (
                  <button
                    type="button"
                    title={isSwapSource ? "取消换人" : `换下 ${label}`}
                    onClick={() => startPcSwap(side, label)}
                    className={cn(
                      "inline-flex h-7 w-7 items-center justify-center rounded-full border transition-colors",
                      isSwapSource
                        ? "border-amber-500 bg-amber-500/15 text-amber-600"
                        : "border-transparent text-muted-foreground hover:border-border hover:bg-muted"
                    )}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  title={isMvp ? "取消全场 MVP" : "设为全场 MVP"}
                  onClick={() => setMvp(isMvp ? "" : fullMvp)}
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-full border transition-colors",
                    isMvp
                      ? "border-amber-500 bg-amber-400 text-white shadow-xs hover:bg-amber-500"
                      : "border-transparent text-muted-foreground hover:border-border hover:bg-muted"
                  )}
                >
                  <Star className={cn("h-3.5 w-3.5", isMvp && "fill-white text-white")} />
                </button>
                <button
                  type="button"
                  title={`为 ${label} 添加事件`}
                  onClick={() => openEventModal(side, label)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border bg-card text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        );

      return (
        <div
          key={s.id}
          className={cn(
            "flex items-center justify-between gap-2 px-3 py-2 transition-colors hover:bg-muted/30",
            banned && "bg-destructive/5",
            isSwapSource && "bg-amber-500/10",
            canSwapIn && "bg-primary/5"
          )}
        >
          {isHome ? (
            <>
              {numberCircle}
              {playerInfo}
              {actionButtons}
            </>
          ) : (
            <>
              {actionButtons}
              {playerInfo}
              {numberCircle}
            </>
          )}
        </div>
      );
    };

    return (
      <Card className="surface overflow-hidden">
        <div className="h-1 w-full" style={{ backgroundColor: jersey.hex }} />
        <CardHeader
          className={cn(
            "flex-row items-center justify-between gap-2 space-y-0 border-b px-3.5 py-2.5",
            !isHome && "flex-row-reverse"
          )}
        >
          <CardTitle className="min-w-0 truncate text-[14px]">{teamName}</CardTitle>
          {roster.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (isEditingStarters) {
                  if (roster.length > 0 && startersList.length === 0) {
                    toast.warning(`${teamName} 请至少选择 1 名首发球员`);
                    return;
                  }
                  setEditStartersSide(null);
                  setPcSwapState(null);
                  return;
                }
                setEditStartersSide(side);
                setPcSwapState(null);
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                isEditingStarters
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Users className="h-3 w-3" />
              {isEditingStarters ? "完成首发" : `编辑首发 (${startersList.length}/${expectedStarters})`}
            </button>
          )}
        </CardHeader>

        {isEditingStarters && startersList.length < expectedStarters && (
          <div
            className={cn(
              "border-b px-3 py-1.5 text-[11px]",
              startersList.length === 0
                ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
            )}
          >
            {startersList.length === 0
              ? "当前未选择任何首发，请至少选择 1 名首发球员后再点击「完成首发」。"
              : startersList.length < minStartPlayers
                ? `当前仅选 ${startersList.length}/${expectedStarters} 人，低于最低开赛人数（${minStartPlayers} 人）；若实际少人照常比赛可直接完成。`
                : `当前已选 ${startersList.length}/${expectedStarters} 人，少于常规首发人数（若实际少打一人可直接完成）`}
          </div>
        )}

        {isSwappingThisSide && (
          <div className="grid gap-1.5 border-b bg-amber-500/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">
                换下「{pcSwapState?.outPlayer}」→ 点下方替补「换上」
              </span>
              <button
                type="button"
                onClick={() => setPcSwapState(null)}
                className="shrink-0 underline"
              >
                取消
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 text-[10.5px] opacity-85">换人时间</span>
              <Select
                value={pcSwapPeriod}
                onChange={(e) => setPcSwapPeriod(e.target.value)}
                className="h-6 flex-1 px-1 text-[10.5px]"
              >
                {periodOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
              <Input
                type="number"
                min={0}
                placeholder="分"
                value={pcSwapMinute}
                onChange={(e) => setPcSwapMinute(e.target.value)}
                className="h-6 w-11 px-1 text-center font-mono text-[10.5px]"
              />
              <span>:</span>
              <Input
                type="number"
                min={0}
                max={59}
                placeholder="秒"
                value={pcSwapSecond}
                onChange={(e) => setPcSwapSecond(e.target.value)}
                className="h-6 w-11 px-1 text-center font-mono text-[10.5px]"
              />
            </div>
          </div>
        )}

        <CardContent className="p-0">
          {roster.length === 0 ? (
            <div className="grid gap-2 px-4 py-6 text-center text-[11.5px] text-muted-foreground">
              <span>该队暂未录入报名花名册</span>
              <div>
                <Button size="sm" variant="outline" onClick={() => openEventModal(side, "")}>
                  <Plus className="h-3.5 w-3.5" />
                  补录球队事件
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <div className="divide-y">
                {onFieldStudents.map((s) => renderStudentRow(s, true))}
              </div>
              {benchStudents.length > 0 && (
                <>
                  <div className="border-y bg-muted/30 px-3 py-1 text-[10.5px] font-medium text-muted-foreground">
                    替补席（{benchStudents.length} 人）
                  </div>
                  <div className="divide-y opacity-85">
                    {benchStudents.map((s) => renderStudentRow(s, false))}
                  </div>
                </>
              )}
              {sentOffStudents.length > 0 && (
                <>
                  <div className="border-y bg-red-500/5 px-3 py-1 text-[10.5px] font-medium text-red-700 dark:text-red-300">
                    已罚下（{sentOffStudents.length} 人 · 停表且不可换上，点 + 仍可补录罚下前事件）
                  </div>
                  <div className="divide-y opacity-75">
                    {sentOffStudents.map((s) => renderStudentRow(s, false, true))}
                  </div>
                </>
              )}
              <div className="border-t bg-muted/20 px-3 py-2">
                <button
                  type="button"
                  onClick={() => openEventModal(side, "")}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border bg-background/70 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted/50 hover:text-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                  记球队事件（角球 / 未关联球员）
                </button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderStatBarRow = (label: string, homeVal: number, awayVal: number) => {
    const total = homeVal + awayVal;
    const homePct = total === 0 ? 50 : Math.round((homeVal / total) * 100);
    return (
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[15px] font-bold leading-none tabular-nums">
            {homeVal}
          </span>
          <span className="text-[12px] font-medium text-foreground">{label}</span>
          <span className="font-mono text-[15px] font-bold leading-none tabular-nums">
            {awayVal}
          </span>
        </div>
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full transition-all"
            style={{
              width: `${homePct}%`,
              backgroundColor: total === 0 ? "transparent" : homeJerseyMeta.hex,
            }}
          />
          <div
            className="h-full transition-all"
            style={{
              width: `${100 - homePct}%`,
              backgroundColor: total === 0 ? "transparent" : awayJerseyMeta.hex,
            }}
          />
        </div>
      </div>
    );
  };

  const modalRoster = modalTeam === "home" ? homeRoster : awayRoster;
  const modalJerseyMeta = modalTeam === "home" ? homeJerseyMeta : awayJerseyMeta;
  const modalTeamName = modalTeam === "home" ? match.home : match.away;

  return (
    <div className="grid gap-4">
      {/* 1. 单一整合标题栏（上方轻量面包屑返回，对齐下方记分牌左边缘） */}
      <div className="grid gap-1.5">
        <div>
          <button
            type="button"
            onClick={() => navigate("/football/matches")}
            className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回赛果录入
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[18px] font-semibold leading-tight tracking-tight">
                {matchHeadline}
              </h1>
              <Badge variant={exec.state === "FINISHED" ? "success" : "muted"}>
                {exec.state === "FINISHED" ? "已完赛" : "未开始"}
              </Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <CalendarDays className="h-3.5 w-3.5" />
                {match.date ? `${match.date} ${match.time}` : "未排期"}
              </span>
              {match.venue && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {match.venue}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!canSwapHomeAway}
              title={
                canSwapHomeAway
                  ? "主客对调（已录数据同步跟随）"
                  : "当前场次不可对调"
              }
              className="gap-1.5"
              onClick={handleSwapMatchHomeAway}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              主客对调
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setSheetPreviewOpen(true)}
            >
              <Printer className="h-3.5 w-3.5" />
              打印记录单
            </Button>
          </div>
        </div>
      </div>

      {/* 2. 顶部全宽记分牌（两侧对称弃权按钮 + 正下方微调比分 + 居中点球大战） */}
      <Card className="surface">
        <CardContent className="grid gap-3 p-4">
          <div className="rounded-xl border bg-muted/20 px-5 py-4">
            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
              {/* 左侧主队：外侧弃权开关 + 队名 + 大圆形「主」球衣icon + 比分 */}
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => toggleForfeitSide("home")}
                  title="点亮表示主队弃权，再次点击恢复正常完赛"
                  className={cn(
                    "h-8 shrink-0 gap-1.5 px-2.5 text-[11.5px]",
                    resultType === "forfeit" && forfeitSide === "home"
                      ? "border-amber-600 bg-amber-600 text-white hover:bg-amber-700 hover:text-white"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Ban className="h-3.5 w-3.5" />
                  {resultType === "forfeit" && forfeitSide === "home" ? "已弃权" : "弃权"}
                </Button>

                <div className="flex items-center gap-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="text-right text-[19px] font-bold leading-tight">
                      {match.home}
                    </div>
                    <button
                      type="button"
                      onClick={() => openJerseyDialog("home")}
                      title={`主队球衣颜色：${homeJerseyMeta.label}（点击修改）`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-[14px] font-bold shadow-xs transition-transform hover:scale-105"
                      style={{
                        backgroundColor: homeJerseyMeta.hex,
                        color: homeJerseyMeta.textHex,
                        borderColor: homeJerseyMeta.borderHex,
                      }}
                    >
                      主
                    </button>
                  </div>

                  {resultType === "normal" && scoreMode === "auto" ? (
                    <div className="flex h-14 w-24 items-center justify-center rounded-lg border bg-card font-mono text-[28px] font-bold tabular-nums shadow-sm">
                      {parsedHome}
                    </div>
                  ) : (
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="?"
                      value={homeScore}
                      onChange={(e) => setHomeScore(e.target.value.replace(/\D/g, "").slice(0, 3))}
                      className={cn(
                        "h-14 w-24 text-center font-mono text-[26px] font-bold",
                        !isValidHomeScore && "border-destructive ring-1 ring-destructive/40"
                      )}
                    />
                  )}
                </div>
              </div>

              <div className="text-center font-mono text-[24px] font-bold text-muted-foreground">
                :
              </div>

              {/* 右侧客队：比分 + 大圆形「客」球衣icon + 队名 + 外侧弃权开关 */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  {resultType === "normal" && scoreMode === "auto" ? (
                    <div className="flex h-14 w-24 items-center justify-center rounded-lg border bg-card font-mono text-[28px] font-bold tabular-nums shadow-sm">
                      {parsedAway}
                    </div>
                  ) : (
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="?"
                      value={awayScore}
                      onChange={(e) => setAwayScore(e.target.value.replace(/\D/g, "").slice(0, 3))}
                      className={cn(
                        "h-14 w-24 text-center font-mono text-[26px] font-bold",
                        !isValidAwayScore && "border-destructive ring-1 ring-destructive/40"
                      )}
                    />
                  )}

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openJerseyDialog("away")}
                      title={`客队球衣颜色：${awayJerseyMeta.label}（点击修改）`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-[14px] font-bold shadow-xs transition-transform hover:scale-105"
                      style={{
                        backgroundColor: awayJerseyMeta.hex,
                        color: awayJerseyMeta.textHex,
                        borderColor: awayJerseyMeta.borderHex,
                      }}
                    >
                      客
                    </button>
                    <div className="text-left text-[19px] font-bold leading-tight">
                      {match.away}
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => toggleForfeitSide("away")}
                  title="点亮表示客队弃权，再次点击恢复正常完赛"
                  className={cn(
                    "h-8 shrink-0 gap-1.5 px-2.5 text-[11.5px]",
                    resultType === "forfeit" && forfeitSide === "away"
                      ? "border-amber-600 bg-amber-600 text-white hover:bg-amber-700 hover:text-white"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Ban className="h-3.5 w-3.5" />
                  {resultType === "forfeit" && forfeitSide === "away" ? "已弃权" : "弃权"}
                </Button>
              </div>
            </div>

            {/* 比分正下方居中微调按钮 */}
            {resultType === "normal" && (
              <div className="mt-2.5 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    if (scoreMode === "auto") {
                      setScoreMode("manual");
                    } else {
                      setScoreMode("auto");
                      setHomeScore(String(eventDerivedScores.home));
                      setAwayScore(String(eventDerivedScores.away));
                    }
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                    scoreMode === "auto"
                      ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                      : "bg-amber-50 font-medium text-amber-800 hover:opacity-90"
                  )}
                >
                  {scoreMode === "auto" ? (
                    <>
                      <Pencil className="h-3 w-3" />
                      手动微调比分
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3 w-3" />
                      恢复按事件自动算分
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {resultType === "normal" && !hasValidManualScore && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-center text-[12px] font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              当前主队或客队比分为空：无有效比分不允许保存（0:0 属于有效比分）
            </div>
          )}

          {homeJersey === awayJersey && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-[12px] text-amber-800">
              <span>
                主客队球衣/背心颜色相同（均设为「{homeJerseyMeta.label}」），建议切换背心颜色以免混淆。
              </span>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[11px]"
                onClick={() => {
                  const next = homeJersey === "blue" ? "red" : "blue";
                  setAwayJersey(next);
                  updateMatchJerseys(match.id, homeJersey, next);
                }}
              >
                客队一键切为{homeJersey === "blue" ? "红色" : "蓝色"}
              </Button>
            </div>
          )}

          {resultType === "forfeit" && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-center text-[12px] text-amber-800">
              <span className="font-semibold">
                {forfeitSide === "home" ? match.home : match.away}已弃权，比赛结束
              </span>
              <span className="ml-2 text-[11.5px]">
                · 仍可继续补录红黄牌或进球（比分按弃权规则自动兜底，再点「已弃权」可取消）
              </span>
            </div>
          )}

          {ocrHint && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-[12px] text-amber-800">
              识别草稿已填入：含 1 条低置信度球员记录，请核对中栏时间线后确认提交。
            </div>
          )}

          {needsKnockoutTieBreaker && discipline && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-5 py-3 text-[12px] text-amber-800">
              <div className="text-center">
                <span className="font-semibold">淘汰赛常规时间打平 · 点球大战决胜</span>
                <span className="ml-2 text-[11px]">
                  （
                  {discipline.rules.knockoutTieRule.mode === "penalties"
                    ? `直接 ${discipline.rules.knockoutTieRule.penaltyRounds} 罚点球决胜`
                    : `加时 ${discipline.rules.knockoutTieRule.extraPeriods}×${discipline.rules.knockoutTieRule.extraPeriodMinutes}′ + ${discipline.rules.knockoutTieRule.penaltyRounds} 罚点球`}
                  ）
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-[12.5px] font-semibold">{match.home}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 bg-background"
                      onClick={() => stepPenalty(setPenaltyHome, -1)}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={penaltyHome}
                      onChange={(e) =>
                        setPenaltyHome(e.target.value.replace(/\D/g, "").slice(0, 2))
                      }
                      className="h-9 w-16 bg-background text-center font-mono text-[16px] font-bold"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 bg-background"
                      onClick={() => stepPenalty(setPenaltyHome, 1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <span className="text-center font-mono text-[18px] font-bold">:</span>
                <div className="flex items-center justify-start gap-2">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 bg-background"
                      onClick={() => stepPenalty(setPenaltyAway, -1)}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={penaltyAway}
                      onChange={(e) =>
                        setPenaltyAway(e.target.value.replace(/\D/g, "").slice(0, 2))
                      }
                      className="h-9 w-16 bg-background text-center font-mono text-[16px] font-bold"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 bg-background"
                      onClick={() => stepPenalty(setPenaltyAway, 1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <span className="text-[12.5px] font-semibold">{match.away}</span>
                </div>
              </div>
              <div className="mt-2 text-center text-[11.5px] font-medium">
                {penaltyWinnerName ? (
                  <span className="text-emerald-700">
                    胜方：{penaltyWinnerName}（点球 {parsedPenHome} : {parsedPenAway} 晋级）
                  </span>
                ) : penaltyTie ? (
                  <span className="text-rose-600">点球大战必须决出胜负，不能再次打平</span>
                ) : (
                  <span className="text-amber-700">仅录点球大战总比分，不计入射手榜</span>
                )}
              </div>
            </div>
          )}

          {hasGoalMismatch && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-[12px] text-amber-800">
              <span>
                事件统计得分为{" "}
                <strong>
                  {eventDerivedScores.home} : {eventDerivedScores.away}
                </strong>
                ，与当前手动比分{" "}
                <strong>
                  {parsedHome} : {parsedAway}
                </strong>{" "}
                不一致（如仅为无明细补录可忽略）
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setScoreMode("auto");
                  setHomeScore(String(eventDerivedScores.home));
                  setAwayScore(String(eventDerivedScores.away));
                }}
              >
                按事件同步比分
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. 核心三栏对称工作台 */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[270px_1fr_270px] 2xl:grid-cols-[290px_1fr_290px]">
        {/* 左栏：主队花名册 */}
        <div>{renderRosterColumn("home", match.home, homeRoster)}</div>

        {/* 中栏：纵向中轴对称时间线 + 技术统计 + 提交与留痕 */}
        <div className="grid content-start gap-4">
          <Card className="surface">
            <CardHeader className="border-b px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-[13.5px]">比赛事件时间线</CardTitle>
                  <span className="text-[11px] text-muted-foreground">{events.length} 条</span>
                </div>

                {events.length > 0 && (
                  <span className="text-[11px] text-muted-foreground">
                    点事件行旁 ✎ 纠错 · 🗑 删除
                  </span>
                )}
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 p-4">
              {timelineGroups.length === 0 ? (
                <div className="rounded-lg border border-dashed px-5 py-6 text-[12px] text-muted-foreground">
                  <div className="mb-2.5 text-center font-medium text-foreground">
                    尚未录入本场赛事数据，按以下三步快速操作
                  </div>
                  <div className="mx-auto grid max-w-md gap-1.5 text-[11.5px] leading-relaxed">
                    <div>
                      <span className="font-semibold text-foreground">1. 调整首发：</span>
                      点击两侧阵容标题栏「编辑首发」勾选开场上场球员。
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">2. 录入事件：</span>
                      点击任意球员行内「+」录入进球、红黄牌及技术统计。
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">3. 记录换人：</span>
                      点击场上球员「⇄」设定换人时间，再点替补「换上」，系统自动统计出场时长。
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid gap-5">
                  {timelineGroups.map((grp) => (
                    <div key={grp.period} className="relative">
                      {/* 场节胶囊（顶部居中） */}
                      <div className="relative z-10 mb-3 flex justify-center">
                        <span className="rounded-full border bg-card px-3.5 py-0.5 text-[11px] font-semibold text-foreground shadow-2xs">
                          {grp.period}
                        </span>
                      </div>

                      {/* 纵向中轴线 */}
                      <div className="relative grid gap-2 pb-1">
                        <div className="pointer-events-none absolute bottom-1 left-1/2 top-1 w-px -translate-x-1/2 bg-border" />

                        {grp.items.map(({ ev, scoreSnapshot }) => {
                          const isEditing = editingId === ev.id;
                          const teamName = ev.team === "home" ? match.home : match.away;
                          const sideRoster = ev.team === "home" ? homeRoster : awayRoster;
                          const isGoal = isPersonalGoalEvent(ev);
                          const isOwnGoal = ev.type === "own_goal";

                          if (isEditing) {
                            if (ev.type === "sub") {
                              return (
                                <div
                                  key={ev.id}
                                  className="relative z-10 grid gap-2 rounded-lg border border-primary/50 bg-card p-2.5 text-[11.5px] shadow-sm"
                                >
                                  <div className="flex items-center justify-between text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                    <span className="inline-flex items-center gap-1">
                                      <ArrowLeftRight className="h-3.5 w-3.5" />
                                      编辑换人记录（{teamName}）
                                    </span>
                                    <span className="text-[10.5px] font-normal text-muted-foreground">
                                      修改时间后将自动重算双方出场时长
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    <Select
                                      value={editPeriod}
                                      onChange={(e) => setEditPeriod(e.target.value)}
                                      className="h-8 px-1.5 text-[11.5px]"
                                    >
                                      {periodOptions.map((p) => (
                                        <option key={p} value={p}>
                                          {p}
                                        </option>
                                      ))}
                                    </Select>
                                    <div className="flex items-center gap-1">
                                      <Input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={3}
                                        placeholder="分"
                                        value={editMinute}
                                        onChange={(e) =>
                                          setEditMinute(e.target.value.replace(/\D/g, "").slice(0, 3))
                                        }
                                        className="h-8 px-1.5 text-center font-mono text-[11.5px]"
                                      />
                                      <span className="text-muted-foreground">:</span>
                                      <Input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={2}
                                        placeholder="秒"
                                        value={editSecond}
                                        onChange={(e) =>
                                          setEditSecond(e.target.value.replace(/\D/g, "").slice(0, 2))
                                        }
                                        className="h-8 px-1.5 text-center font-mono text-[11.5px]"
                                      />
                                    </div>
                                    <Select
                                      value={editPlayer}
                                      onChange={(e) => setEditPlayer(e.target.value)}
                                      className="h-8 px-1.5 text-[11.5px]"
                                    >
                                      <option value="">↓ 下场球员（无）</option>
                                      {sideRoster.map((s) => {
                                        const val = `${s.number}号 ${s.name}`;
                                        return (
                                          <option key={s.id} value={val}>
                                            ↓ {val}
                                          </option>
                                        );
                                      })}
                                    </Select>
                                    <Select
                                      value={editPlayerIn}
                                      onChange={(e) => setEditPlayerIn(e.target.value)}
                                      className="h-8 px-1.5 text-[11.5px]"
                                    >
                                      <option value="">↑ 上场球员（无）</option>
                                      {sideRoster.map((s) => {
                                        const val = `${s.number}号 ${s.name}`;
                                        return (
                                          <option key={s.id} value={val}>
                                            ↑ {val}
                                          </option>
                                        );
                                      })}
                                    </Select>
                                  </div>
                                  {renderEventTimeNotice(editTimeError)}
                                  <div className="flex items-center justify-end gap-1">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 px-2 text-[11px]"
                                      onClick={() => setEditingId(null)}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                      取消
                                    </Button>
                                    <Button
                                      size="sm"
                                      className="h-7 gap-1 px-2.5 text-[11px]"
                                      onClick={() => saveEditEvent(ev.id)}
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      保存
                                    </Button>
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={ev.id}
                                className="relative z-10 grid gap-2 rounded-lg border border-primary/50 bg-card p-2.5 text-[11.5px] shadow-sm"
                              >
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                  <Select
                                    value={editPeriod}
                                    onChange={(e) => setEditPeriod(e.target.value)}
                                    className="h-8 px-1.5 text-[11.5px]"
                                  >
                                    {periodOptions.map((p) => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </Select>
                                  <div className="flex items-center gap-1">
                                    <Input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={3}
                                      placeholder="分"
                                      value={editMinute}
                                      onChange={(e) =>
                                        setEditMinute(e.target.value.replace(/\D/g, "").slice(0, 3))
                                      }
                                      className="h-8 px-1.5 text-center font-mono text-[11.5px]"
                                    />
                                    <span className="text-muted-foreground">:</span>
                                    <Input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={2}
                                      placeholder="秒"
                                      value={editSecond}
                                      onChange={(e) =>
                                        setEditSecond(e.target.value.replace(/\D/g, "").slice(0, 2))
                                      }
                                      className="h-8 px-1.5 text-center font-mono text-[11.5px]"
                                    />
                                  </div>
                                  <Select
                                    value={editType}
                                    onChange={(e) => setEditType(e.target.value as MatchEventType)}
                                    className="h-8 px-1.5 text-[11.5px]"
                                  >
                                    {EVENT_TYPE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </Select>
                                  <Select
                                    value={
                                      sideRoster.some((s) => `${s.number}号 ${s.name}` === editPlayer) ||
                                      editPlayer === ""
                                        ? editPlayer
                                        : "__custom__"
                                    }
                                    onChange={(e) => {
                                      if (e.target.value !== "__custom__") {
                                        setEditPlayer(e.target.value);
                                      }
                                    }}
                                    className="h-8 px-1.5 text-[11.5px]"
                                  >
                                    <option value="">球队整体（未指定球员）</option>
                                    {sideRoster.map((s) => {
                                      const val = `${s.number}号 ${s.name}`;
                                      return (
                                        <option key={s.id} value={val}>
                                          {val}
                                        </option>
                                      );
                                    })}
                                    {editPlayer !== "" &&
                                      !sideRoster.some((s) => `${s.number}号 ${s.name}` === editPlayer) && (
                                        <option value="__custom__">{editPlayer}</option>
                                      )}
                                  </Select>
                                </div>
                                {renderEventTimeNotice(editTimeError)}
                                <div className="flex items-center justify-between gap-2">
                                  <Input
                                    value={editPlayer}
                                    onChange={(e) => setEditPlayer(e.target.value)}
                                    placeholder="也可直接输入球员号码姓名（留空即记球队整体）"
                                    className="h-7 flex-1 px-2 text-[11px]"
                                  />
                                  <div className="flex items-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 px-2 text-[11px]"
                                      onClick={() => setEditingId(null)}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                      取消
                                    </Button>
                                    <Button
                                      size="sm"
                                      className="h-7 gap-1 px-2.5 text-[11px]"
                                      onClick={() => saveEditEvent(ev.id)}
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      保存
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          const detailLabel = formatMatchEventLabel(ev);
                          const rowActions = (
                            <div className="flex shrink-0 items-center gap-0.5 opacity-45 transition-opacity group-hover:opacity-100">
                              <button
                                type="button"
                                title="补填时间或修改事件"
                                onClick={() => beginEditEvent(ev)}
                                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                title="删除该条事件"
                                onClick={() => {
                                  setEvents((prev) => prev.filter((x) => x.id !== ev.id));
                                  toast.info("已删除该条事件");
                                }}
                                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          );

                          const homeNode = (
                            <div
                              className={cn(
                                "group flex items-center justify-end gap-2 rounded-lg px-2.5 py-1.5 text-right text-[12px] transition-colors",
                                isGoal
                                  ? "bg-emerald-500/8"
                                  : isOwnGoal
                                    ? "bg-rose-500/8"
                                    : "hover:bg-muted/40",
                                ev.player?.includes("置信度") && "border border-amber-300 bg-amber-50"
                              )}
                            >
                              {rowActions}
                              <div className="min-w-0">
                                <div className="truncate font-medium">
                                  {ev.type === "sub"
                                    ? `${ev.player ?? "—"} ↓ · ${ev.playerIn ?? "—"} ↑`
                                    : ev.player
                                      ? ev.player
                                      : `${teamName}（球队）`}
                                </div>
                                <div className="text-[10.5px] text-muted-foreground">
                                  {detailLabel}
                                  {scoreSnapshot ? ` · ${scoreSnapshot}` : ""}
                                  {ev.note ? ` · ${ev.note}` : ""}
                                </div>
                              </div>
                              <EventIcon type={ev.type} title={detailLabel} />
                            </div>
                          );

                          const awayNode = (
                            <div
                              className={cn(
                                "group flex items-center justify-start gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors",
                                isGoal
                                  ? "bg-emerald-500/8"
                                  : isOwnGoal
                                    ? "bg-rose-500/8"
                                    : "hover:bg-muted/40",
                                ev.player?.includes("置信度") && "border border-amber-300 bg-amber-50"
                              )}
                            >
                              <EventIcon type={ev.type} title={detailLabel} />
                              <div className="min-w-0">
                                <div className="truncate font-medium">
                                  {ev.type === "sub"
                                    ? `${ev.player ?? "—"} ↓ · ${ev.playerIn ?? "—"} ↑`
                                    : ev.player
                                      ? ev.player
                                      : `${teamName}（球队）`}
                                </div>
                                <div className="text-[10.5px] text-muted-foreground">
                                  {detailLabel}
                                  {scoreSnapshot ? ` · ${scoreSnapshot}` : ""}
                                  {ev.note ? ` · ${ev.note}` : ""}
                                </div>
                              </div>
                              {rowActions}
                            </div>
                          );

                          const timeLabel = formatEventTime(ev);

                          return (
                            <div
                              key={ev.id}
                              className="relative z-10 grid grid-cols-[1fr_56px_1fr] items-center gap-1.5"
                            >
                              <div>{ev.team === "home" ? homeNode : null}</div>

                              {/* 中轴时间节点 */}
                              <div className="flex justify-center">
                                {timeLabel ? (
                                  <span
                                    className={cn(
                                      "whitespace-nowrap rounded-full border bg-card px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums shadow-2xs",
                                      isGoal
                                        ? "border-emerald-500/60 text-emerald-700 dark:text-emerald-400"
                                        : isOwnGoal
                                          ? "border-rose-400 text-rose-600"
                                          : "text-foreground"
                                    )}
                                  >
                                    {timeLabel}
                                  </span>
                                ) : (
                                  <span
                                    title="未填具体时间（可点铅笔补填）"
                                    className={cn(
                                      "h-2.5 w-2.5 rounded-full border-2 bg-card",
                                      isGoal
                                        ? "border-emerald-500"
                                        : isOwnGoal
                                          ? "border-rose-500"
                                          : "border-muted-foreground/50"
                                    )}
                                  />
                                )}
                              </div>

                              <div>{ev.team === "away" ? awayNode : null}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 实时技术统计对比条 */}
          <Card className="surface">
            <CardHeader className="border-b px-4 py-2.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border"
                    style={{
                      backgroundColor: homeJerseyMeta.hex,
                      borderColor: homeJerseyMeta.borderHex,
                    }}
                  />
                  {match.home}
                </span>
                <CardTitle className="text-[12.5px] text-muted-foreground">
                  实时技术统计对比
                </CardTitle>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  {match.away}
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border"
                    style={{
                      backgroundColor: awayJerseyMeta.hex,
                      borderColor: awayJerseyMeta.borderHex,
                    }}
                  />
                </span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3.5 p-4">
              {renderStatBarRow("进球", parsedHome, parsedAway)}
              {renderStatBarRow("射门", liveStats.home.shotsTotal, liveStats.away.shotsTotal)}
              {renderStatBarRow("点球", liveStats.home.pkTotal, liveStats.away.pkTotal)}
              {renderStatBarRow("角球", liveStats.home.corner, liveStats.away.corner)}
              {renderStatBarRow("犯规", liveStats.home.foul, liveStats.away.foul)}
              {renderStatBarRow("黄牌", liveStats.home.yellow, liveStats.away.yellow)}
              {renderStatBarRow("红牌", liveStats.home.red, liveStats.away.red)}
              <p className="border-t pt-2 text-[11px] text-muted-foreground">
                口径：射门 = 己方主动进球 + 射偏/被扑 + 点球未进（不含乌龙球）；角球仅作球队统计。
              </p>
            </CardContent>
          </Card>

          {/* MVP、更正原因与确认提交 */}
          <Card className="surface">
            <CardContent className="grid gap-3.5 p-4">
              <div className="grid gap-1.5">
                  <Label className="text-[12px]">全场 MVP（选填，也可在两侧名单点 ⭐ 指定）</Label>
                  <Select value={mvp} onChange={(e) => setMvp(e.target.value)} className="h-9 text-[12px]">
                    <option value="">暂不指定 MVP</option>
                    {homeRoster.map((s) => {
                      const val = `${match.home} · ${s.number}号 ${s.name}`;
                      return (
                        <option key={s.id} value={val}>
                          {val}
                        </option>
                      );
                    })}
                    {awayRoster.map((s) => {
                      const val = `${match.away} · ${s.number}号 ${s.name}`;
                      return (
                        <option key={s.id} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </Select>
                </div>

              {exec.state === "FINISHED" && (
                <div className="grid gap-1.5">
                  <Label className="text-[12px]">成绩更正原因（事后改分必填留痕）</Label>
                  <Input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="如：核对纸质记录单补充下半场任意球破门归属"
                    className="text-[12px]"
                  />
                </div>
              )}

              <div className="pt-1">
                <Button className="w-full gap-1.5" disabled={!canSubmit} onClick={submitForm}>
                  {resultType === "normal" && !hasValidManualScore ? (
                    <>请先填写完整比分（0:0 有效）</>
                  ) : penaltyIncomplete ? (
                    <>请填写点球比分以决出胜负</>
                  ) : exec.state === "FINISHED" ? (
                    <>
                      <FileCheck2 className="h-4 w-4" />
                      {penaltyWinnerName
                        ? `保存更正 · ${penaltyWinnerName} 点球晋级`
                        : "保存更正并重算榜单"}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      {penaltyWinnerName
                        ? `确认提交 · ${penaltyWinnerName} 点球晋级`
                        : "确认提交（立即完赛生效）"}
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 操作留痕 */}
          <Card className="surface">
            <CardHeader className="border-b px-4 py-2.5">
              <CardTitle className="flex items-center gap-1.5 text-[13px]">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                本场操作与更正留痕
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 p-4">
              <div className="rounded-md bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
                凭证状态：{exec.sheetImageNote ?? "尚未上传记录单原图"} · 队服：{homeJerseyMeta.label} vs {awayJerseyMeta.label}
              </div>
              {exec.logs.length === 0 ? (
                <div className="py-3 text-center text-[11.5px] text-muted-foreground">暂无操作记录</div>
              ) : (
                <div className="grid gap-1.5">
                  {exec.logs.map((log, idx) => (
                    <div key={idx} className="rounded-md bg-muted/40 px-3 py-2 text-[11.5px]">
                      <span className="font-mono text-muted-foreground">{log.time}</span>{" "}
                      <span className="font-medium">{log.who}</span>：{log.text}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 右栏：客队花名册 */}
        <div>{renderRosterColumn("away", match.away, awayRoster)}</div>
      </div>

      {/* 弹窗 1：修改球衣/分队背心颜色（确认即保存） */}
      <Dialog
        open={jerseyModalSide !== null}
        onOpenChange={(open) => {
          if (!open) setJerseyModalSide(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              修改{jerseyModalSide === "home" ? `主队（${match.home}）` : `客队（${match.away}）`}
              球衣颜色
            </DialogTitle>
            <DialogDescription>
              同步标识现场分队背心与双方名单圆形背号颜色，点击确认后立即保存。
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-4 gap-3 py-2">
            {JERSEY_COLORS.map((c) => {
              const selected = draftJersey === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setDraftJersey(c.key)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-[12px] transition-all",
                    selected
                      ? "border-primary bg-primary/5 font-semibold shadow-xs"
                      : "border-border hover:bg-muted/50"
                  )}
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-xs"
                    style={{
                      backgroundColor: c.hex,
                      borderColor: c.borderHex,
                      color: c.textHex,
                    }}
                  >
                    {selected && <Check className="h-4 w-4" />}
                  </span>
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setJerseyModalSide(null)}>
              取消
            </Button>
            <Button onClick={confirmJerseyChange}>确认保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 2：添加参赛事件（全部按钮视觉均衡中性，避免默认选中错觉） */}
      <Dialog open={eventModalOpen} onOpenChange={setEventModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold"
                style={{
                  backgroundColor: modalJerseyMeta.hex,
                  color: modalJerseyMeta.textHex,
                  borderColor: modalJerseyMeta.borderHex,
                }}
              >
                {modalTeam === "home" ? "主" : "客"}
              </span>
              添加比赛事件 · {modalTeamName}
              {modalPlayer.trim() ? ` · ${modalPlayer.trim()}` : "（球队）"}
            </DialogTitle>
            <DialogDescription>
              选择场节并点按下方事件按钮即可立即录入（时间选填，后期可在时间线补改）。
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2 sm:grid-cols-[140px_1fr]">
              <div className="grid gap-1">
                <Label className="text-[11.5px]">所属球队</Label>
                <Select
                  value={modalTeam}
                  onChange={(e) => {
                    const nextTeam = e.target.value as "home" | "away";
                    setModalTeam(nextTeam);
                    setModalPlayer("");
                  }}
                  className="h-9 text-[12px]"
                >
                  <option value="home">主队 · {match.home}</option>
                  <option value="away">客队 · {match.away}</option>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label className="text-[11.5px]">关联球员（选填，留空记到球队整体）</Label>
                {modalRoster.length > 0 ? (
                  <Select
                    value={
                      modalRoster.some((s) => `${s.number}号 ${s.name}` === modalPlayer) ||
                      modalPlayer === ""
                        ? modalPlayer
                        : "__custom__"
                    }
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") {
                        setModalPlayer(e.target.value);
                      }
                    }}
                    className="h-9 text-[12px]"
                  >
                    <option value="">球队整体（免选人）</option>
                    {modalRoster.map((s) => {
                      const val = `${s.number}号 ${s.name}`;
                      return (
                        <option key={s.id} value={val}>
                          {val}（{s.position}）
                        </option>
                      );
                    })}
                    {modalPlayer !== "" &&
                      !modalRoster.some((s) => `${s.number}号 ${s.name}` === modalPlayer) && (
                        <option value="__custom__">{modalPlayer}</option>
                      )}
                  </Select>
                ) : (
                  <Input
                    value={modalPlayer}
                    onChange={(e) => setModalPlayer(e.target.value)}
                    placeholder="号码 姓名（可留空直接记球队）"
                    className="h-9 text-[12px]"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border bg-muted/30 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11.5px] text-muted-foreground">场节：</span>
                  {periodOptions.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setModalPeriod(p)}
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-[11.5px] transition-colors",
                        modalPeriod === p
                          ? "border-primary bg-primary font-medium text-primary-foreground"
                          : "bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-[11.5px]">
                  <span className="text-muted-foreground">本节时间：</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    placeholder="00"
                    value={modalMinute}
                    onChange={(e) =>
                      setModalMinute(e.target.value.replace(/\D/g, "").slice(0, 3))
                    }
                    className="h-7 w-14 px-1.5 text-center font-mono text-[11.5px]"
                  />
                  <span className="text-muted-foreground">分</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    placeholder="00"
                    value={modalSecond}
                    onChange={(e) =>
                      setModalSecond(e.target.value.replace(/\D/g, "").slice(0, 2))
                    }
                    className="h-7 w-12 px-1.5 text-center font-mono text-[11.5px]"
                  />
                  <span className="text-muted-foreground">秒</span>
                </div>
              </div>
              {renderEventTimeNotice(modalTimeError)}
            </div>

            {modalPlayer.trim() &&
              events.some(
                (e) => e.team === modalTeam && e.player === modalPlayer.trim() && e.type === "red"
              ) && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                  该球员本场已红牌罚下并停止计算后续出场时长，当前仅建议补录其罚下前的历史事件。
                </div>
              )}

            {/* 第 1 行：高频射门结果 */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-11 justify-center gap-2 border-primary/40 bg-primary/10 px-3 text-[13px] font-semibold text-primary hover:bg-primary/15"
                onClick={() => recordModalEvent("goal")}
              >
                <EventIcon type="goal" />
                <span>进球</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-11 justify-center gap-2 px-3 text-[13px] font-medium hover:bg-muted/60"
                onClick={() => recordModalEvent("shot_miss")}
              >
                <EventIcon type="shot_miss" />
                <span>射偏/被扑</span>
              </Button>
            </div>

            {/* 第 2 行：点球与任意球 */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { type: "penalty_goal", label: "点球进" },
                  { type: "penalty_miss", label: "点球未进" },
                  { type: "free_kick_goal", label: "任意球破门" },
                ] as const
              ).map((item) => (
                <Button
                  key={item.type}
                  size="sm"
                  variant="outline"
                  className="h-9 justify-center gap-1.5 px-2 text-[12px] font-medium hover:bg-muted/60"
                  onClick={() => recordModalEvent(item.type)}
                >
                  <EventIcon type={item.type} />
                  <span>{item.label}</span>
                </Button>
              ))}
            </div>

            {/* 第 3 行：纪律与乌龙（与移动端 4 格同位对齐，球队模式中间 2 格合并为角球） */}
            {modalPlayer.trim() ? (
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { type: "foul", label: "犯规" },
                    { type: "yellow", label: "黄牌" },
                    { type: "red", label: "红牌" },
                    { type: "own_goal", label: "乌龙球" },
                  ] as const
                ).map((item) => (
                  <Button
                    key={item.type}
                    size="sm"
                    variant="outline"
                    className="h-9 justify-center gap-1.5 px-2 text-[12px] font-medium hover:bg-muted/60"
                    onClick={() => recordModalEvent(item.type)}
                  >
                    <EventIcon type={item.type} />
                    <span>{item.label}</span>
                  </Button>
                ))}
              </div>
            ) : (
              <div className="grid gap-1.5">
                <div className="grid grid-cols-4 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 justify-center gap-1.5 px-2 text-[12px] font-medium hover:bg-muted/60"
                    onClick={() => recordModalEvent("foul")}
                  >
                    <EventIcon type="foul" />
                    <span>犯规</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="col-span-2 h-9 justify-center gap-2 border-primary/40 bg-primary/10 px-3 text-[12px] font-semibold text-primary hover:bg-primary/15"
                    onClick={() => recordModalEvent("corner")}
                  >
                    <EventIcon type="corner" />
                    <span>角球</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 justify-center gap-1.5 px-2 text-[12px] font-medium hover:bg-muted/60"
                    onClick={() => recordModalEvent("own_goal")}
                  >
                    <EventIcon type="own_goal" />
                    <span>乌龙球</span>
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  黄牌、红牌涉及个人停赛，请点击具体球员录入。
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="flex-row items-center justify-between sm:justify-between">
            <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground">
              <input
                type="checkbox"
                checked={keepModalOpen}
                onChange={(e) => setKeepModalOpen(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#12664F]"
              />
              <span>连续录入（添加后不关闭弹窗）</span>
            </label>
            <Button variant="outline" size="sm" onClick={() => setEventModalOpen(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MatchRecordSheetDialog
        open={sheetPreviewOpen}
        onOpenChange={setSheetPreviewOpen}
        match={match}
        disciplineName={discipline?.name ?? match.disciplineId}
        formatLabel={discipline?.format ?? "五人制"}
        durationLabel={`${periodsCount}×${periodMinutes}′`}
        periodsCount={periodsCount}
        periodMinutes={periodMinutes}
        knockoutTieRule={discipline?.rules.knockoutTieRule}
        homeRoster={homeRoster}
        awayRoster={awayRoster}
        homeJersey={homeJerseyMeta}
        awayJersey={awayJerseyMeta}
        isKnockout={isKnockout}
      />
    </div>
  );
}
