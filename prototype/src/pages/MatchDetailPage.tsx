import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  MapPin,
  Network,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  ShieldAlert,
  Star,
  Trash2,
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
import {
  computeScoresFromEvents,
  eventTotalSeconds,
  formatEventTime,
  formatMatchEventLabel,
  getEventScoreDelta,
  getJerseyColor,
  getMatchExecution,
  getMatchPeriodOptions,
  getMergedMatches,
  getRosterForEntry,
  isMatchExecutable,
  isPersonalGoalEvent,
  JERSEY_COLORS,
  submitMatchResult,
  updateMatchJerseys,
  usePrototypeState,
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
  const rawSec = sTrim ? Number(sTrim) : undefined;
  const second =
    rawSec !== undefined && Number.isFinite(rawSec)
      ? Math.min(59, Math.max(0, Math.round(rawSec)))
      : undefined;
  return { minute, second };
}
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const EVENT_TYPE_OPTIONS: { value: MatchEventType; label: string }[] = [
  { value: "goal", label: "进球" },
  { value: "shot_miss", label: "射门未进" },
  { value: "own_goal", label: "乌龙球（对方+1）" },
  { value: "free_kick_goal", label: "任意球进" },
  { value: "free_kick_miss", label: "任意球未进" },
  { value: "corner_goal", label: "角球进" },
  { value: "corner_miss", label: "角球未进" },
  { value: "penalty_goal", label: "点球进" },
  { value: "penalty_miss", label: "点球未进" },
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

  // 2. 所有进球（运动战 / 任意球进 / 角球进 / 点球进）统一使用足球图标
  if (
    type === "goal" ||
    type === "free_kick_goal" ||
    type === "corner_goal" ||
    type === "penalty_goal"
  ) {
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

  // 5. 任意球未进：弧线定位球偏出
  if (type === "free_kick_miss") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn("h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400", className)}
        aria-label={title ?? "任意球未进"}
      >
        {title && <title>{title}</title>}
        <circle cx="6.5" cy="17.5" r="2.3" fill="currentColor" />
        <path d="M8.5 15.5C10.5 10 14 7 19 6.5" stroke="currentColor" strokeWidth="1.75" strokeDasharray="2.5 2" strokeLinecap="round" />
        <path d="M16.5 4.5L19.5 6.5L17 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // 6. 角球未进：角旗图标
  if (type === "corner_miss") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn("h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400", className)}
        aria-label={title ?? "角球未进"}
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
  const { disciplines, entries } = usePrototypeState();

  const allMatches = getMergedMatches();
  const match = allMatches.find((m) => m.id === matchId);
  const discipline = match ? disciplines.find((d) => d.id === match.disciplineId) : undefined;
  const stage = match ? stages.find((s) => s.id === match.stageId) : undefined;
  const exec = match ? getMatchExecution(match.id) : undefined;
  const executable = match ? isMatchExecutable(match) : false;
  const isKnockout = stage?.format === "淘汰赛";

  const periodOptions = React.useMemo(() => {
    const periods = discipline?.rules.matchDuration.periods ?? 2;
    const hasExtra =
      isKnockout && discipline?.rules.knockoutTieRule.mode === "extra_time_then_penalties";
    return getMatchPeriodOptions(periods, hasExtra);
  }, [discipline, isKnockout]);

  const nextPendingMatch = React.useMemo(() => {
    if (!match) return undefined;
    const candidates = allMatches.filter(
      (m) =>
        m.id !== match.id &&
        isMatchExecutable(m) &&
        getMatchExecution(m.id).state !== "FINISHED"
    );
    return candidates.find((m) => m.disciplineId === match.disciplineId) ?? candidates[0];
  }, [allMatches, match]);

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
  const [undoIds, setUndoIds] = React.useState<string[]>([]);
  const [reason, setReason] = React.useState<string>("");
  const [ocrHint, setOcrHint] = React.useState<boolean>(false);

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

  React.useEffect(() => {
    if (!match || !exec) return;
    setResultType(exec.resultType);
    setForfeitSide(exec.forfeitSide ?? "away");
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
    setUndoIds([]);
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

  if (!match || !exec) {
    return (
      <Card className="surface mx-auto max-w-xl p-8 text-center">
        <CardContent className="grid gap-3 pt-4">
          <div className="text-[15px] font-semibold">未找到对应比赛场次</div>
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => navigate("/matches")}>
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
            场{match.code} 对阵尚未落位（{match.home} vs {match.away}）
          </div>
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            只有双方真实球队均已落位的比赛才允许赛果录入。请等待上游比赛完赛自动回填，或前往对阵图完成抽签落位。
          </p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => navigate("/matches")}>
              <ArrowLeft className="h-4 w-4" />
              返回比赛列表
            </Button>
            <Button onClick={() => navigate(`/bracket/${match.disciplineId}`)}>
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

  const applyForfeitPreset = (side: "home" | "away") => {
    const rule = discipline?.rules.forfeitRule ?? {
      winnerScore: 3,
      loserScore: 0,
      keepLargerActual: true,
    };
    setResultType("forfeit");
    setForfeitSide(side);
    setScoreMode("manual");
    setPenaltyHome("");
    setPenaltyAway("");
    if (side === "away") {
      setHomeScore(String(rule.winnerScore));
      setAwayScore(String(rule.loserScore));
    } else {
      setHomeScore(String(rule.loserScore));
      setAwayScore(String(rule.winnerScore));
    }
  };

  const handleSimulateOcr = () => {
    const h0 = homeRoster[0] ? `${homeRoster[0].number}号 ${homeRoster[0].name}` : "7号";
    const h1 = homeRoster[1] ? `${homeRoster[1].number}号 ${homeRoster[1].name}` : "10号";
    const a0 = awayRoster[0] ? `${awayRoster[0].number}号 ${awayRoster[0].name}` : "9号";
    const p1 = periodOptions[0] ?? "上半场";
    const p2 = periodOptions[1] ?? p1;
    const sampleEvents: MatchEventItem[] = [
      { id: `ocr-${Date.now()}-1`, period: p1, minute: 6, team: "home", player: `${h0}（置信度偏低，请核对）`, type: "goal" },
      { id: `ocr-${Date.now()}-2`, period: p1, minute: 11, team: "away", player: a0, type: "goal" },
      { id: `ocr-${Date.now()}-3`, period: p2, team: "home", type: "corner_miss" },
      { id: `ocr-${Date.now()}-4`, period: p2, minute: 19, team: "home", player: h1, type: "goal" },
    ];
    setResultType("normal");
    setScoreMode("auto");
    setPenaltyHome("");
    setPenaltyAway("");
    setMvp(`${match.home} · ${h0}`);
    setEvents(sampleEvents);
    setUndoIds(sampleEvents.map((e) => e.id));
    setOcrHint(true);
    toast.info("已模拟《比赛记录单》拍照识别：比分已随识别事件自动算出，低置信度项已高亮");
  };

  const openEventModal = (team: "home" | "away", playerLabel = "") => {
    if (resultType === "forfeit") return;
    setModalTeam(team);
    setModalPlayer(playerLabel);
    setModalMinute("");
    setModalSecond("");
    if (!periodOptions.includes(modalPeriod)) {
      setModalPeriod(periodOptions[0] ?? "上半场");
    }
    setEventModalOpen(true);
  };

  const recordModalEvent = (type: MatchEventType) => {
    const team = modalTeam;
    const trimmedPlayer = modalPlayer.trim() || undefined;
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
      setEvents((prev) => [...prev, newItem, autoRed]);
      setUndoIds((prev) => [...prev, baseId, redId]);
      toast.warning(`${trimmedPlayer} 本场累计第 2 张黄牌，已自动触发「两黄变一红」罚下`);
    } else {
      setEvents((prev) => [...prev, newItem]);
      setUndoIds((prev) => [...prev, baseId]);
      if (type === "own_goal") {
        const benefitTeam = team === "home" ? match.away : match.home;
        toast.info(`已记录乌龙球，${benefitTeam} 比分自动 +1`);
      }
    }

    setModalMinute("");
    setModalSecond("");
    if (!keepModalOpen) {
      setEventModalOpen(false);
    }
  };

  const handleUndoLast = () => {
    if (events.length === 0) return;
    const lastUndo = undoIds[undoIds.length - 1];
    const removeId =
      lastUndo && events.some((e) => e.id === lastUndo) ? lastUndo : events[events.length - 1].id;
    setEvents((prev) => prev.filter((e) => e.id !== removeId));
    setUndoIds((prev) => prev.filter((id) => id !== removeId));
    if (editingId === removeId) setEditingId(null);
    toast.info("已撤销上一条比赛事件");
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
    const { minute: minVal, second: secVal } = parseTimeFields(editMinute, editSecond);
    setEvents((prev) =>
      prev.map((item) =>
        item.id === evId
          ? {
              ...item,
              period: editPeriod || item.period,
              minute: minVal,
              second: secVal,
              type: editType,
              player: editPlayer.trim() || undefined,
            }
          : item
      )
    );
    setEditingId(null);
    toast.success("已更新该条事件");
  };

  const parsedHome = Math.max(0, Number(homeScore) || 0);
  const parsedAway = Math.max(0, Number(awayScore) || 0);
  const hasGoalMismatch =
    resultType === "normal" &&
    scoreMode === "manual" &&
    (eventDerivedScores.home !== parsedHome || eventDerivedScores.away !== parsedAway) &&
    (events.some((e) => isPersonalGoalEvent(e) || e.type === "own_goal") ||
      exec.state === "FINISHED");

  const needsKnockoutTieBreaker =
    resultType === "normal" && isKnockout && parsedHome === parsedAway;

  const submitForm = (goNext?: boolean) => {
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

    submitMatchResult(match.id, {
      resultType,
      forfeitSide: resultType === "forfeit" ? forfeitSide : undefined,
      homeJersey,
      awayJersey,
      homeScore: parsedHome,
      awayScore: parsedAway,
      penaltyHome: pHome,
      penaltyAway: pAway,
      mvp: resultType === "forfeit" ? undefined : mvp || undefined,
      events: resultType === "forfeit" ? [] : events,
      sheetImageNote: ocrHint ? "拍照识图复核提交 · 原图已归档" : "记录单人工核对归档",
      reason: reason.trim() || undefined,
    });
    toast.success(
      exec.state === "FINISHED"
        ? `已保存 场${match.code} 成绩更正并重算榜单`
        : `场${match.code} 已确认完赛，榜单与下游晋级已实时更新`
    );
    setReason("");
    setOcrHint(false);

    if (goNext && nextPendingMatch) {
      navigate(`/matches/${nextPendingMatch.id}`);
    }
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

  // 实时技术统计
  const liveStats = React.useMemo(() => {
    const calcSide = (side: "home" | "away") => {
      const sideEvs = events.filter((e) => e.team === side);
      const count = (t: MatchEventType) => sideEvs.filter((e) => e.type === t).length;
      const goalsMade =
        count("goal") + count("free_kick_goal") + count("corner_goal") + count("penalty_goal");
      const shotsMiss =
        count("shot_miss") + count("free_kick_miss") + count("corner_miss") + count("penalty_miss");
      const fkGoal = count("free_kick_goal");
      const fkTotal = fkGoal + count("free_kick_miss");
      const ckGoal = count("corner_goal");
      const ckTotal = ckGoal + count("corner_miss");
      const pkGoal = count("penalty_goal");
      const pkTotal = pkGoal + count("penalty_miss");
      return {
        goalsMade,
        shotsTotal: goalsMade + shotsMiss,
        fkGoal,
        fkTotal,
        ckGoal,
        ckTotal,
        pkGoal,
        pkTotal,
        foul: count("foul"),
        yellow: count("yellow"),
        red: count("red"),
        ownGoal: count("own_goal"),
      };
    };
    return { home: calcSide("home"), away: calcSide("away") };
  }, [events]);

  const yellowThreshold = discipline?.rules.suspensionRule.yellowCardThreshold ?? 3;

  // 对称花名册渲染（标题精简为球队名 + 提示「点击 + 添加数据」，名字下方纯图标统计）
  const renderRosterColumn = (side: "home" | "away", teamName: string, roster: Student[]) => {
    const isHome = side === "home";
    const jersey = isHome ? homeJerseyMeta : awayJerseyMeta;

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
          <span className="shrink-0 text-[11px] text-muted-foreground">点击 + 添加数据</span>
        </CardHeader>

        <CardContent className="p-0">
          {roster.length === 0 ? (
            <div className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">
              该队暂未录入报名花名册（可在中栏点「+ 添加事件」补录）
            </div>
          ) : (
            <div className="divide-y">
              {roster.map((s) => {
                const label = `${s.number}号 ${s.name}`;
                const fullMvp = `${teamName} · ${label}`;
                const cardStat = suspensionStats.get(`${teamName}|${label}`);
                const banned = cardStat && (cardStat.red >= 1 || cardStat.yellow >= yellowThreshold);
                const isMvp = mvp === fullMvp;
                // 名单行仅统计进球与红黄牌，图标紧邻位置展示
                const playerBadgeEvents = events.filter(
                  (e) =>
                    e.team === side &&
                    e.player === label &&
                    (isPersonalGoalEvent(e) || e.type === "yellow" || e.type === "red")
                );

                const numberCircle = (
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11.5px] font-bold shadow-xs"
                    style={{
                      backgroundColor: jersey.hex,
                      color: jersey.textHex,
                      border: `1.5px solid ${jersey.borderHex}`,
                    }}
                  >
                    {s.number}
                  </span>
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

                const actionButtons =
                  resultType === "normal" ? (
                    <div
                      className={cn(
                        "flex shrink-0 items-center gap-1",
                        !isHome && "flex-row-reverse"
                      )}
                    >
                      <button
                        type="button"
                        title={isMvp ? "取消全场 MVP" : "设为全场 MVP"}
                        onClick={() => setMvp(isMvp ? "" : fullMvp)}
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors",
                          isMvp
                            ? "border-amber-400 bg-amber-50 text-amber-600"
                            : "border-transparent text-muted-foreground hover:border-border hover:bg-muted"
                        )}
                      >
                        <Star className={cn("h-3.5 w-3.5", isMvp && "fill-amber-500")} />
                      </button>
                      <button
                        type="button"
                        title={`为 ${label} 添加事件`}
                        onClick={() => openEventModal(side, label)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border bg-card text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null;

                return (
                  <div
                    key={s.id}
                    className={cn(
                      "flex items-center justify-between gap-2 px-3 py-2 transition-colors hover:bg-muted/30",
                      banned && "bg-destructive/5"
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
              })}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderStatBarRow = (
    label: string,
    homeVal: number,
    awayVal: number,
    homeDisplay?: string,
    awayDisplay?: string,
    sublabel?: string
  ) => {
    const total = homeVal + awayVal;
    const homePct = total === 0 ? 50 : Math.round((homeVal / total) * 100);
    return (
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[16px] font-bold leading-none tabular-nums">
            {homeDisplay ?? homeVal}
          </span>
          <div className="flex flex-col items-center text-center leading-tight">
            <span className="text-[12px] font-medium text-foreground">{label}</span>
            {sublabel && (
              <span className="mt-0.5 text-[10px] text-muted-foreground">{sublabel}</span>
            )}
          </div>
          <span className="font-mono text-[16px] font-bold leading-none tabular-nums">
            {awayDisplay ?? awayVal}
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
      {/* 1. 单一整合标题栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button
            size="sm"
            variant="outline"
            className="mt-0.5 h-8 w-8 shrink-0 p-0"
            onClick={() => navigate("/matches")}
            title="返回比赛列表"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[18px] font-semibold leading-tight tracking-tight">
                场{match.code} · {discipline?.name ?? match.disciplineId}
              </h1>
              <Badge variant={exec.state === "FINISHED" ? "success" : "muted"}>
                {exec.state === "FINISHED" ? "已完赛" : "未开始"}
              </Badge>
              {isKnockout && <Badge variant="secondary">淘汰赛 · 须决出胜者</Badge>}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
              <span>
                {match.stage}
                {match.group ? ` · ${match.group}` : ""} · {match.round}
              </span>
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
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() =>
              toast.info(
                `已生成 场${match.code}《比赛记录单》PDF（主队${homeJerseyMeta.label} vs 客队${awayJerseyMeta.label}）`
              )
            }
          >
            <Printer className="h-3.5 w-3.5" />
            打印记录单
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={handleSimulateOcr}>
            <Camera className="h-3.5 w-3.5 text-primary" />
            扫码识图填充
          </Button>
        </div>
      </div>

      {/* 2. 顶部全宽记分牌（队名在外侧，大圆形「主/客」球衣图标在内侧） */}
      <Card className="surface">
        <CardContent className="grid gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-lg border p-0.5 text-[12px]">
              <button
                type="button"
                onClick={() => setResultType("normal")}
                className={cn(
                  "rounded-md px-3 py-1 font-medium transition-colors",
                  resultType === "normal"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                正常完赛
              </button>
              <button
                type="button"
                onClick={() => applyForfeitPreset("away")}
                className={cn(
                  "rounded-md px-3 py-1 font-medium transition-colors",
                  resultType === "forfeit" && forfeitSide === "away"
                    ? "bg-amber-600 text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                客队弃权
              </button>
              <button
                type="button"
                onClick={() => applyForfeitPreset("home")}
                className={cn(
                  "rounded-md px-3 py-1 font-medium transition-colors",
                  resultType === "forfeit" && forfeitSide === "home"
                    ? "bg-amber-600 text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                主队弃权
              </button>
            </div>

            {resultType === "normal" && (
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
                  "rounded-full border px-2.5 py-0.5 text-[11px] transition-colors",
                  scoreMode === "auto"
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-amber-400 bg-amber-50 text-amber-800"
                )}
              >
                {scoreMode === "auto" ? "事件自动算分 · 点此手调比分" : "手动改分中 · 点此切回自动"}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 items-center gap-4 rounded-xl border bg-muted/20 px-6 py-4 md:grid-cols-[1fr_auto_1fr]">
            {/* 左侧主队：外侧队名 + 内侧大圆形「主」球衣icon + 比分 */}
            <div className="flex items-center justify-between gap-4 md:justify-end">
              <div className="flex items-center gap-3">
                <div className="text-left md:text-right">
                  <div className="text-[19px] font-bold leading-tight">{match.home}</div>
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
                  type="number"
                  min={0}
                  value={homeScore}
                  onChange={(e) => setHomeScore(e.target.value)}
                  className="h-14 w-24 text-center font-mono text-[26px] font-bold"
                />
              )}
            </div>

            <div className="text-center font-mono text-[24px] font-bold text-muted-foreground">:</div>

            {/* 右侧客队：比分 + 内侧大圆形「客」球衣icon + 外侧队名 */}
            <div className="flex items-center justify-between gap-4 md:justify-start">
              {resultType === "normal" && scoreMode === "auto" ? (
                <div className="flex h-14 w-24 items-center justify-center rounded-lg border bg-card font-mono text-[28px] font-bold tabular-nums shadow-sm">
                  {parsedAway}
                </div>
              ) : (
                <Input
                  type="number"
                  min={0}
                  value={awayScore}
                  onChange={(e) => setAwayScore(e.target.value)}
                  className="h-14 w-24 text-center font-mono text-[26px] font-bold"
                />
              )}

              <div className="flex items-center gap-3">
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
                <div className="text-right md:text-left">
                  <div className="text-[19px] font-bold leading-tight">{match.away}</div>
                </div>
              </div>
            </div>
          </div>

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

          {resultType === "forfeit" && discipline && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[12px] text-amber-800">
              已按设项弃权规则预设判罚比分 {discipline.rules.forfeitRule.loserScore} :{" "}
              {discipline.rules.forfeitRule.winnerScore}
              {discipline.rules.forfeitRule.keepLargerActual
                ? "（若弃权前实际领先分差更大，可直接修改为实际比分）"
                : ""}
              ；弃权场次计入战绩，不录入个人进球。
            </div>
          )}

          {ocrHint && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-[12px] text-amber-800">
              识别草稿已填入：含 1 条低置信度球员记录，请核对中栏时间线后确认提交。
            </div>
          )}

          {needsKnockoutTieBreaker && discipline && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-[12px] text-amber-800">
              <div>
                <div className="font-semibold">淘汰赛常规时间打平 · 须录入点球大战决出胜者</div>
                <div className="mt-0.5 text-[11px]">
                  当前设项配置：
                  {discipline.rules.knockoutTieRule.mode === "penalties"
                    ? `直接 ${discipline.rules.knockoutTieRule.penaltyRounds} 罚点球决胜`
                    : `加时 ${discipline.rules.knockoutTieRule.extraPeriods}×${discipline.rules.knockoutTieRule.extraPeriodMinutes}′ + ${discipline.rules.knockoutTieRule.penaltyRounds} 罚点球`}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11.5px] font-medium">{match.home}</span>
                <Input
                  type="number"
                  min={0}
                  placeholder="点球"
                  value={penaltyHome}
                  onChange={(e) => setPenaltyHome(e.target.value)}
                  className="h-9 w-20 text-center font-mono text-[15px] font-semibold"
                />
                <span className="font-mono font-bold">:</span>
                <Input
                  type="number"
                  min={0}
                  placeholder="点球"
                  value={penaltyAway}
                  onChange={(e) => setPenaltyAway(e.target.value)}
                  className="h-9 w-20 text-center font-mono text-[15px] font-semibold"
                />
                <span className="text-[11.5px] font-medium">{match.away}</span>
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
                  <span className="text-[11px] text-muted-foreground">
                    {resultType === "forfeit" ? "弃权不计明细" : `${events.length} 条`}
                  </span>
                </div>

                {resultType === "normal" && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={events.length === 0}
                      className="h-7 gap-1 px-2 text-[11px]"
                      onClick={handleUndoLast}
                    >
                      <RotateCcw className="h-3 w-3" />
                      撤销上条
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 px-2.5 text-[11px]"
                      onClick={() => openEventModal("home", "")}
                    >
                      <Plus className="h-3 w-3" />
                      添加事件
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 p-4">
              {resultType === "forfeit" ? (
                <div className="rounded-lg border border-dashed py-6 text-center text-[12px] text-muted-foreground">
                  当前为弃权判负模式，不录入个人与技术事件明细
                </div>
              ) : timelineGroups.length === 0 ? (
                <div className="rounded-lg border border-dashed py-8 text-center text-[12px] text-muted-foreground">
                  暂无比赛事件：点击两侧名单「+」或右上角「+ 添加事件」即可实时生成时间线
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
                                      type="number"
                                      min={0}
                                      placeholder="分"
                                      value={editMinute}
                                      onChange={(e) => setEditMinute(e.target.value)}
                                      className="h-8 px-1.5 text-center font-mono text-[11.5px]"
                                    />
                                    <span className="text-muted-foreground">:</span>
                                    <Input
                                      type="number"
                                      min={0}
                                      max={59}
                                      placeholder="秒"
                                      value={editSecond}
                                      onChange={(e) => setEditSecond(e.target.value)}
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
                                onClick={() =>
                                  setEvents((prev) => prev.filter((x) => x.id !== ev.id))
                                }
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
                                  {ev.player ? ev.player : `${teamName}（球队）`}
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
                                  {ev.player ? ev.player : `${teamName}（球队）`}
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
          {resultType === "normal" && (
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
                {renderStatBarRow(
                  "射门",
                  liveStats.home.shotsTotal,
                  liveStats.away.shotsTotal,
                  `${liveStats.home.goalsMade}/${liveStats.home.shotsTotal}`,
                  `${liveStats.away.goalsMade}/${liveStats.away.shotsTotal}`,
                  "射进 / 总射门"
                )}
                {renderStatBarRow(
                  "任意球",
                  liveStats.home.fkTotal,
                  liveStats.away.fkTotal,
                  `${liveStats.home.fkGoal}/${liveStats.home.fkTotal}`,
                  `${liveStats.away.fkGoal}/${liveStats.away.fkTotal}`,
                  "破门 / 总数"
                )}
                {renderStatBarRow(
                  "角球",
                  liveStats.home.ckTotal,
                  liveStats.away.ckTotal,
                  `${liveStats.home.ckGoal}/${liveStats.home.ckTotal}`,
                  `${liveStats.away.ckGoal}/${liveStats.away.ckTotal}`,
                  "破门 / 总数"
                )}
                {renderStatBarRow(
                  "点球",
                  liveStats.home.pkTotal,
                  liveStats.away.pkTotal,
                  `${liveStats.home.pkGoal}/${liveStats.home.pkTotal}`,
                  `${liveStats.away.pkGoal}/${liveStats.away.pkTotal}`,
                  "罚进 / 总数"
                )}
                {renderStatBarRow("犯规", liveStats.home.foul, liveStats.away.foul)}
                {renderStatBarRow("黄牌", liveStats.home.yellow, liveStats.away.yellow)}
                {renderStatBarRow("红牌", liveStats.home.red, liveStats.away.red)}
                {(liveStats.home.ownGoal > 0 || liveStats.away.ownGoal > 0) &&
                  renderStatBarRow("乌龙球", liveStats.home.ownGoal, liveStats.away.ownGoal, undefined, undefined, "送分")}
              </CardContent>
            </Card>
          )}

          {/* MVP、更正原因与确认提交 */}
          <Card className="surface">
            <CardContent className="grid gap-3.5 p-4">
              {resultType === "normal" && (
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
              )}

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

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                {nextPendingMatch && exec.state !== "FINISHED" && (
                  <Button variant="outline" className="gap-1.5" onClick={() => submitForm(true)}>
                    保存并录下一场（场{nextPendingMatch.code}）
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button className="flex-1 gap-1.5" onClick={() => submitForm(false)}>
                  {exec.state === "FINISHED" ? (
                    <>
                      <FileCheck2 className="h-4 w-4" />
                      保存更正并重算榜单
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      确认提交（立即完赛生效）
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

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2">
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
                <span className="text-muted-foreground">时间：</span>
                <Input
                  type="number"
                  min={0}
                  placeholder="分"
                  value={modalMinute}
                  onChange={(e) => setModalMinute(e.target.value)}
                  className="h-7 w-14 px-1.5 text-center font-mono text-[11.5px]"
                />
                <span className="text-muted-foreground">分</span>
                <Input
                  type="number"
                  min={0}
                  max={59}
                  placeholder="秒"
                  value={modalSecond}
                  onChange={(e) => setModalSecond(e.target.value)}
                  className="h-7 w-14 px-1.5 text-center font-mono text-[11.5px]"
                />
                <span className="text-muted-foreground">秒</span>
              </div>
            </div>

            {/* 第 1 排：统一中性风格，避免“进球”像已选中状态 */}
            <div className="grid gap-1.5">
              <Label className="text-[11.5px] text-muted-foreground">点击直接录入事件</Label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { type: "goal", label: "进球" },
                    { type: "shot_miss", label: "射门未进" },
                    { type: "own_goal", label: "乌龙球" },
                    { type: "foul", label: "犯规" },
                    { type: "yellow", label: "黄牌" },
                    { type: "red", label: "红牌" },
                  ] as const
                ).map((item) => (
                  <Button
                    key={item.type}
                    size="sm"
                    variant="outline"
                    className="h-9 justify-start gap-2 px-3 text-[12px] font-medium hover:bg-muted/60"
                    onClick={() => recordModalEvent(item.type)}
                  >
                    <EventIcon type={item.type} />
                    <span>{item.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* 第 2 排：定位球（名称放上方，下方提供更大尺寸的未进 / 进按钮） */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { label: "任意球", miss: "free_kick_miss", goal: "free_kick_goal" },
                  { label: "角球", miss: "corner_miss", goal: "corner_goal" },
                  { label: "点球", miss: "penalty_miss", goal: "penalty_goal" },
                ] as const
              ).map((sp) => (
                <div key={sp.label} className="grid gap-1.5 rounded-lg border bg-muted/20 p-2.5">
                  <div className="text-[11.5px] font-medium text-muted-foreground">{sp.label}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 px-2 text-[11.5px] font-normal hover:bg-muted/60"
                      onClick={() => recordModalEvent(sp.miss)}
                    >
                      <EventIcon type={sp.miss} className="h-3.5 w-3.5" />
                      <span>未进</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 px-2 text-[11.5px] font-medium hover:bg-muted/60"
                      onClick={() => recordModalEvent(sp.goal)}
                    >
                      <EventIcon type={sp.goal} className="h-3.5 w-3.5" />
                      <span>进</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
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
    </div>
  );
}
