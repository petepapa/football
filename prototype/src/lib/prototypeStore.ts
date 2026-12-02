import * as React from "react";
import {
  disciplines as initialDisciplines,
  entries as initialEntries,
  matches as initialMatches,
  rosterOf,
  type Discipline,
  type Entry,
  type MatchItem,
  type Student,
} from "@/lib/data";

export interface RosterLogItem {
  time: string;
  who: string;
  text: string;
}

export type MatchEventType =
  | "goal"
  | "shot_miss"
  | "own_goal"
  | "free_kick_goal"
  | "penalty_goal"
  | "penalty_miss"
  | "corner"
  | "foul"
  | "yellow"
  | "red"
  | "sub";

export type JerseyColorKey =
  | "red"
  | "blue"
  | "yellow"
  | "green"
  | "orange"
  | "white"
  | "black"
  | "purple";

export interface JerseyColorMeta {
  key: JerseyColorKey;
  label: string;
  hex: string;
  textHex: string;
  borderHex: string;
  softBg: string;
}

export const JERSEY_COLORS: JerseyColorMeta[] = [
  {
    key: "red",
    label: "红色",
    hex: "#DC2626",
    textHex: "#FFFFFF",
    borderHex: "#DC2626",
    softBg: "rgba(220, 38, 38, 0.10)",
  },
  {
    key: "blue",
    label: "蓝色",
    hex: "#2563EB",
    textHex: "#FFFFFF",
    borderHex: "#2563EB",
    softBg: "rgba(37, 99, 235, 0.10)",
  },
  {
    key: "yellow",
    label: "黄色",
    hex: "#EAB308",
    textHex: "#1F2937",
    borderHex: "#CA8A04",
    softBg: "rgba(234, 179, 8, 0.14)",
  },
  {
    key: "green",
    label: "绿色",
    hex: "#16A34A",
    textHex: "#FFFFFF",
    borderHex: "#16A34A",
    softBg: "rgba(22, 163, 74, 0.10)",
  },
  {
    key: "orange",
    label: "橙色",
    hex: "#EA580C",
    textHex: "#FFFFFF",
    borderHex: "#EA580C",
    softBg: "rgba(234, 88, 12, 0.10)",
  },
  {
    key: "white",
    label: "白色",
    hex: "#F8FAFC",
    textHex: "#0F172A",
    borderHex: "#94A3B8",
    softBg: "rgba(148, 163, 184, 0.14)",
  },
  {
    key: "black",
    label: "黑色",
    hex: "#1E293B",
    textHex: "#FFFFFF",
    borderHex: "#475569",
    softBg: "rgba(30, 41, 59, 0.12)",
  },
  {
    key: "purple",
    label: "紫色",
    hex: "#9333EA",
    textHex: "#FFFFFF",
    borderHex: "#9333EA",
    softBg: "rgba(147, 51, 234, 0.10)",
  },
];

export function getJerseyColor(key?: JerseyColorKey, fallback: JerseyColorKey = "red"): JerseyColorMeta {
  return JERSEY_COLORS.find((c) => c.key === key) ?? JERSEY_COLORS.find((c) => c.key === fallback)!;
}

export interface MatchEventItem {
  id: string;
  /** 场节（如 上半场 / 下半场 / 加时 / 第1节） */
  period: string;
  /** 选填分钟，允许后期补填 */
  minute?: number;
  /** 选填秒（0~59），允许后期补填 */
  second?: number;
  team: "home" | "away";
  /** 选填球员，球队级事件可免选人先归属球队；换人事件时为下场球员 */
  player?: string;
  /** 换人事件（type === "sub"）的上场球员 */
  playerIn?: string;
  type: MatchEventType;
  /** 补充备注（如 两黄变一红） */
  note?: string;
}

export function formatEventTime(ev: Pick<MatchEventItem, "minute" | "second">): string | undefined {
  if (ev.minute === undefined && ev.second === undefined) return undefined;
  const m = Math.max(0, ev.minute ?? 0);
  const s = Math.min(59, Math.max(0, ev.second ?? 0));
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function eventTotalSeconds(ev: Pick<MatchEventItem, "minute" | "second">): number | undefined {
  if (ev.minute === undefined && ev.second === undefined) return undefined;
  return (ev.minute ?? 0) * 60 + (ev.second ?? 0);
}

export function isPersonalGoalEvent(ev: MatchEventItem): boolean {
  return (
    ev.type === "goal" ||
    ev.type === "free_kick_goal" ||
    ev.type === "penalty_goal"
  );
}

export function getEventScoreDelta(ev: MatchEventItem): { home: number; away: number } {
  if (isPersonalGoalEvent(ev)) {
    return ev.team === "home" ? { home: 1, away: 0 } : { home: 0, away: 1 };
  }
  if (ev.type === "own_goal") {
    return ev.team === "home" ? { home: 0, away: 1 } : { home: 1, away: 0 };
  }
  return { home: 0, away: 0 };
}

export function computeScoresFromEvents(events: MatchEventItem[]): { home: number; away: number } {
  return events.reduce(
    (acc, ev) => {
      const d = getEventScoreDelta(ev);
      return { home: acc.home + d.home, away: acc.away + d.away };
    },
    { home: 0, away: 0 }
  );
}

export function formatMatchEventLabel(ev: MatchEventItem): string {
  switch (ev.type) {
    case "goal":
      return "进球";
    case "shot_miss":
      return "射门未进";
    case "own_goal":
      return "乌龙球";
    case "free_kick_goal":
      return "任意球直接破门";
    case "penalty_goal":
      return "点球进";
    case "penalty_miss":
      return "点球未进";
    case "corner":
      return "角球";
    case "foul":
      return "犯规";
    case "yellow":
      return "黄牌";
    case "red":
      return "红牌";
    case "sub":
      return "换人";
  }
}

export function getExpectedStartersCount(format?: string): number {
  const m = format?.match(/(\d+)/);
  if (m) {
    const n = Number(m[1]);
    if (n >= 3 && n <= 11) return n;
  }
  return 5;
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function resolvePeriodIndex(period: string, periods: number): number {
  if (period === "上半场") return 0;
  if (period === "下半场") return 1;
  if (period === "加时" || period === "加时赛" || period === "加时上半场") return periods;
  if (period === "加时下半场") return periods + 1;
  const extraMatched = period.match(/加时第(\d+)节/);
  if (extraMatched) return periods + Math.max(0, Number(extraMatched[1]) - 1);
  const matched = period.match(/第(\d+)节/);
  if (matched) return Math.max(0, Number(matched[1]) - 1);
  return 0;
}

/** 计算指定场节在全场累计计时口径下的起点秒数 */
export function getPeriodStartSeconds(
  periodIdx: number,
  periods: number,
  periodMinutes: number,
  extraPeriodMinutes = 5
): number {
  const safeIdx = Math.max(0, periodIdx);
  const regPeriods = Math.max(1, periods || 2);
  const regPeriodSec = Math.max(1, periodMinutes || 15) * 60;
  const extraSec = Math.max(1, extraPeriodMinutes || 5) * 60;
  if (safeIdx <= regPeriods) {
    return safeIdx * regPeriodSec;
  }
  return regPeriods * regPeriodSec + (safeIdx - regPeriods) * extraSec;
}

/** 计算指定场节的单节规定时长（秒） */
export function getPeriodDurationSeconds(
  periodIdx: number,
  periods: number,
  periodMinutes: number,
  extraPeriodMinutes = 5
): number {
  const regPeriods = Math.max(1, periods || 2);
  if (periodIdx < regPeriods) {
    return Math.max(1, periodMinutes || 15) * 60;
  }
  return Math.max(1, extraPeriodMinutes || 5) * 60;
}

export interface EventTimeValidationResult {
  periodStartMinute: number;
  periodEndMinute: number;
  hardMaxMinute: number;
  error?: string;
  overtimeHint?: string;
  suggestedCumulativeMinute?: number;
}

/** 校验比赛事件输入时间（秒锁 00–59、分支持 2–3 位、伤停补时软提醒 + 离谱值硬拦截 + 累计时间一键换算） */
export function validateMatchEventTime(params: {
  period: string;
  minStr: string;
  secStr: string;
  periods: number;
  periodMinutes: number;
  extraPeriods?: number;
  extraPeriodMinutes?: number;
}): EventTimeValidationResult {
  const {
    period,
    minStr,
    secStr,
    periods,
    periodMinutes,
    extraPeriods = 0,
    extraPeriodMinutes = 5,
  } = params;
  const regPeriods = Math.max(1, periods || 2);
  const regMin = Math.max(1, periodMinutes || 15);
  const extraMin = Math.max(1, extraPeriodMinutes || 5);
  const pIdx = resolvePeriodIndex(period, regPeriods);

  const periodStartMinute = Math.round(
    getPeriodStartSeconds(pIdx, regPeriods, regMin, extraMin) / 60
  );
  const periodDurationMinute = Math.round(
    getPeriodDurationSeconds(pIdx, regPeriods, regMin, extraMin) / 60
  );
  const periodEndMinute = periodStartMinute + periodDurationMinute;
  const totalMaxMinutes =
    regPeriods * regMin + Math.max(0, extraPeriods) * extraMin;
  const hardMaxMinute = Math.max(periodEndMinute, totalMaxMinutes) + 15;

  const mTrim = minStr.trim();
  const sTrim = secStr.trim();
  if (!mTrim && !sTrim) {
    return { periodStartMinute, periodEndMinute, hardMaxMinute };
  }

  if (sTrim) {
    const rawSec = Number(sTrim);
    if (!Number.isFinite(rawSec) || rawSec < 0 || rawSec > 59 || !Number.isInteger(rawSec)) {
      return {
        periodStartMinute,
        periodEndMinute,
        hardMaxMinute,
        error: "秒数须在 00–59 之间",
      };
    }
  }

  const rawMin = mTrim ? Number(mTrim) : 0;
  if (!Number.isFinite(rawMin) || rawMin < 0 || !Number.isInteger(rawMin)) {
    return {
      periodStartMinute,
      periodEndMinute,
      hardMaxMinute,
      error: "分钟须为非负整数",
    };
  }

  if (rawMin > hardMaxMinute) {
    return {
      periodStartMinute,
      periodEndMinute,
      hardMaxMinute,
      error: `超出本场最大允许时间（上限 ${hardMaxMinute}′，含伤停补时冗余）`,
    };
  }

  let suggestedCumulativeMinute: number | undefined;
  if (pIdx > 0 && mTrim && rawMin < periodStartMinute) {
    const candidate = periodStartMinute + rawMin;
    if (candidate <= hardMaxMinute) {
      suggestedCumulativeMinute = candidate;
    }
  }

  const secVal = sTrim ? Number(sTrim) : 0;
  const isOverPeriodEnd =
    rawMin > periodEndMinute || (rawMin === periodEndMinute && secVal > 0);
  const overtimeHint = isOverPeriodEnd
    ? `超出${period}常规节点 ${periodEndMinute}:00，将按伤停补时记录`
    : undefined;

  return {
    periodStartMinute,
    periodEndMinute,
    hardMaxMinute,
    overtimeHint,
    suggestedCumulativeMinute,
  };
}

/** 根据首发名单与换人/红牌时间线自动计算每位学生的实际出场时长（支持重复上下场） */
export function computePlayerPlayingTimes(params: {
  side: "home" | "away";
  starters: string[];
  events: MatchEventItem[];
  periods: number;
  periodMinutes: number;
  extraPeriodMinutes?: number;
  currentElapsedSeconds?: number;
}): { onField: Set<string>; secondsMap: Record<string, number> } {
  const {
    side,
    starters,
    events,
    periods,
    periodMinutes,
    extraPeriodMinutes = 5,
    currentElapsedSeconds,
  } = params;
  const periodSec = Math.max(1, periodMinutes || 15) * 60;
  const fullSec = Math.max(1, periods || 2) * periodSec;
  const endSec =
    currentElapsedSeconds !== undefined ? Math.max(0, currentElapsedSeconds) : fullSec;

  const enteredAt = new Map<string, number>();
  const secondsMap: Record<string, number> = {};
  starters.forEach((p) => {
    enteredAt.set(p, 0);
    secondsMap[p] = 0;
  });

  const relevant = events
    .filter((ev) => ev.team === side && (ev.type === "sub" || ev.type === "red"))
    .map((ev, idx) => {
      const pIdx = resolvePeriodIndex(ev.period, periods || 2);
      const baseSec = getPeriodStartSeconds(pIdx, periods || 2, periodMinutes, extraPeriodMinutes);
      let absSec: number;
      if (ev.minute !== undefined || ev.second !== undefined) {
        const raw = (ev.minute ?? 0) * 60 + (ev.second ?? 0);
        // 兼容累计时间（如 18:00）与单节相对时间（如下半场 03:00）
        absSec = pIdx > 0 && raw < baseSec ? baseSec + raw : raw;
      } else {
        // 未填具体时间：中场/节间换人默认按该节开球时刻，否则按该节中点估算
        absSec = pIdx > 0 ? baseSec : Math.round(periodSec * 0.5);
      }
      return { ev, absSec: Math.min(endSec, Math.max(0, absSec)), idx };
    })
    .filter((item) => item.absSec <= endSec)
    .sort((a, b) => a.absSec - b.absSec || a.idx - b.idx);

  relevant.forEach(({ ev, absSec }) => {
    if (ev.type === "sub") {
      if (ev.player && enteredAt.has(ev.player)) {
        const startT = enteredAt.get(ev.player)!;
        secondsMap[ev.player] = (secondsMap[ev.player] ?? 0) + Math.max(0, absSec - startT);
        enteredAt.delete(ev.player);
      }
      if (ev.playerIn && !enteredAt.has(ev.playerIn)) {
        enteredAt.set(ev.playerIn, absSec);
        if (secondsMap[ev.playerIn] === undefined) secondsMap[ev.playerIn] = 0;
      }
    } else if (ev.type === "red") {
      if (ev.player && enteredAt.has(ev.player)) {
        const startT = enteredAt.get(ev.player)!;
        secondsMap[ev.player] = (secondsMap[ev.player] ?? 0) + Math.max(0, absSec - startT);
        enteredAt.delete(ev.player);
      }
    }
  });

  enteredAt.forEach((startT, player) => {
    secondsMap[player] = (secondsMap[player] ?? 0) + Math.max(0, endSec - startT);
  });

  return {
    onField: new Set(enteredAt.keys()),
    secondsMap,
  };
}

export function getMatchPeriodOptions(
  periods: number,
  hasExtraTime = false,
  extraPeriods = 2
): string[] {
  const count = Math.max(1, periods || 2);
  const base =
    count === 2
      ? ["上半场", "下半场"]
      : Array.from({ length: count }, (_, idx) => `第${idx + 1}节`);
  if (!hasExtraTime) return base;
  const extraCount = Math.max(1, extraPeriods || 2);
  const extra =
    extraCount === 1
      ? ["加时赛"]
      : extraCount === 2
        ? ["加时上半场", "加时下半场"]
        : Array.from({ length: extraCount }, (_, idx) => `加时第${idx + 1}节`);
  return [...base, ...extra];
}

export interface MatchExecutionRecord {
  state: "NOT_STARTED" | "FINISHED";
  checkedIn: boolean;
  resultType: "normal" | "forfeit";
  /** 弃权方（仅 resultType === "forfeit" 时有意义） */
  forfeitSide?: "home" | "away";
  /** 主客队球衣/分队背心颜色（默认主红客蓝） */
  homeJersey?: JerseyColorKey;
  awayJersey?: JerseyColorKey;
  /** 主客队首发名单（球员标签如 "7号 张三"，用于计算精确出场时长） */
  homeStarters?: string[];
  awayStarters?: string[];
  homeScore?: number;
  awayScore?: number;
  /** 淘汰赛点球大战比分（常规时间打平时使用） */
  penaltyHome?: number;
  penaltyAway?: number;
  /** 全场 MVP（来自双方真实花名册） */
  mvp?: string;
  events: MatchEventItem[];
  submittedBy?: string;
  submittedAt?: string;
  sheetImageNote?: string;
  logs: { time: string; who: string; text: string }[];
}

export interface HandbookExportRecord {
  id: string;
  fileName: string;
  time: string;
  scope: string;
  format: string;
  note: string;
}

/** 严谨场地模型：支持多选兼容人制 */
export interface VenueItem {
  id: string;
  name: string;
  supportedFormats: string[];
  status: "可用" | "停用";
  note?: string;
}

/** 严谨时段模型：结构化起止时间 + 显式绑定适用星期与开放场地 */
export interface TimeSlotItem {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  weekdays: string[];
  venueIds: string[];
}

/** 严谨禁赛日模型：仅存特殊例外日期区间，与常规每周比赛日解耦 */
export interface BlackoutItem {
  id: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export function calcDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

export function formatBlackoutRange(b: BlackoutItem): string {
  return b.startDate === b.endDate ? b.startDate : `${b.startDate} 至 ${b.endDate}`;
}

export function isDateInBlackout(dateShort: string, b: BlackoutItem): boolean {
  const norm = (s: string) => (s.length === 10 ? s.slice(5) : s);
  const d = norm(dateShort);
  const start = norm(b.startDate);
  const end = norm(b.endDate);
  return d >= start && d <= end;
}

export type TieBreakerKey = "head_to_head" | "goal_diff" | "goals_for" | "fair_play" | "draw";

/** 设项竞赛规则结构化参数模型（覆盖通用 / 循环与小组循环 / 淘汰赛） */
export interface DisciplineRules {
  /** 通用规则（所有赛制生效） */
  matchDuration: {
    periods: number;
    periodMinutes: number;
    breakMinutes: number;
  };
  minStartPlayers: number;
  forfeitRule: {
    winnerScore: number;
    loserScore: number;
    keepLargerActual: boolean;
  };
  suspensionRule: {
    yellowCardThreshold: number;
    yellowBanMatches: number;
    redBanMatches: number;
    resetYellowAcrossStage: boolean;
  };
  /** 循环与小组循环规则（循环赛 / 分组循环生效） */
  pointsRule: {
    win: number;
    draw: number;
    loss: number;
  };
  tieBreakers: TieBreakerKey[];
  /** 淘汰赛规则（淘汰赛生效） */
  knockoutTieRule: {
    mode: "penalties" | "extra_time_then_penalties";
    extraPeriods: number;
    extraPeriodMinutes: number;
    penaltyRounds: number;
  };
}

export function defaultMinPlayersForFormat(format: string): number {
  if (format === "五人制") return 3;
  if (format === "七人制" || format === "八人制") return 5;
  if (format === "十一人制") return 7;
  return 3;
}

export function defaultRulesForFormat(format: string): DisciplineRules {
  return {
    matchDuration: {
      periods: 2,
      periodMinutes: format === "五人制" ? 12 : format === "七人制" ? 15 : 20,
      breakMinutes: 5,
    },
    minStartPlayers: defaultMinPlayersForFormat(format),
    forfeitRule: {
      winnerScore: 3,
      loserScore: 0,
      keepLargerActual: true,
    },
    suspensionRule: {
      yellowCardThreshold: 3,
      yellowBanMatches: 1,
      redBanMatches: 1,
      resetYellowAcrossStage: true,
    },
    pointsRule: {
      win: 3,
      draw: 1,
      loss: 0,
    },
    tieBreakers: ["head_to_head", "goal_diff", "goals_for", "fair_play", "draw"],
    knockoutTieRule: {
      mode: "penalties",
      extraPeriods: 2,
      extraPeriodMinutes: 5,
      penaltyRounds: format === "五人制" ? 3 : 5,
    },
  };
}

export type PrototypeDiscipline = Discipline & {
  allowMulti?: boolean;
  registrationClosed?: boolean;
  minTeams?: number;
  maxTeams?: number;
  rules: DisciplineRules;
};

interface PrototypeState {
  disciplines: PrototypeDiscipline[];
  entries: Entry[];
  rosters: Record<string, Student[]>;
  rosterLogs: Record<string, RosterLogItem[]>;
  matchSchedules: Record<string, { date?: string; time?: string; venue?: string; manual?: boolean }>;
  handbookExports: HandbookExportRecord[];
  regularWeekdays: string[];
  venues: VenueItem[];
  timeSlots: TimeSlotItem[];
  blackouts: BlackoutItem[];
  matchRecords: Record<string, MatchExecutionRecord>;
  closedDisciplineIds: string[];
}

const defaultLogs: RosterLogItem[] = [
  { time: "11-20 09:12", who: "王敏（领队）", text: "确认并提交本班家长 H5 收集名单（4 人）" },
  { time: "11-19 16:40", who: "王老师", text: "驳回 刘思远，原因：学号不匹配" },
  { time: "11-18 10:20", who: "驻校专员", text: "Excel 模板导入 6 人" },
];

const initialHandbookExports: HandbookExportRecord[] = [
  { id: "h3", fileName: "四年级秩序册_1120_0912.pdf", time: "11-20 09:12", scope: "设项：四年级", format: "PDF", note: "4 支球队待审" },
  { id: "h2", fileName: "校长杯全赛季秩序册_1118_1640.pdf", time: "11-18 16:40", scope: "赛季：全部设项", format: "PDF", note: "含 4 个设项" },
  { id: "h1", fileName: "三年级秩序册_1115_1005.docx", time: "11-15 10:05", scope: "设项：三年级", format: "Word", note: "资料齐全" },
];

const initialRigorousVenues: VenueItem[] = [
  { id: "east", name: "东场地", supportedFormats: ["五人制", "七人制"], status: "可用", note: "靠近教学楼东侧" },
  { id: "west", name: "西场地", supportedFormats: ["五人制"], status: "可用", note: "西侧笼式球场" },
];

const initialRigorousSlots: TimeSlotItem[] = [
  {
    id: "noon",
    name: "午间时段",
    startTime: "11:20",
    endTime: "11:45",
    weekdays: ["周一", "周二", "周三", "周四", "周五"],
    venueIds: ["east", "west"],
  },
  {
    id: "evening",
    name: "放学后时段",
    startTime: "16:50",
    endTime: "17:15",
    weekdays: ["周一", "周二", "周三", "周四", "周五"],
    venueIds: ["east", "west"],
  },
];

const initialRigorousBlackouts: BlackoutItem[] = [
  { id: "b1", startDate: "2026-12-05", endDate: "2026-12-05", reason: "校级教研活动" },
];

function seedPlayer(disciplineId: string, shortName: string, number: number): string {
  const entry = initialEntries.find(
    (e) => e.disciplineId === disciplineId && e.shortName === shortName
  );
  if (!entry) return `${number}号`;
  const roster = rosterOf(entry).filter((s) => s.status !== "已驳回");
  const student = roster.find((s) => s.number === number) ?? roster[roster.length - 1];
  return student ? `${student.number}号 ${student.name}` : `${number}号`;
}

let state: PrototypeState = {
  disciplines: initialDisciplines.map((d) => ({
    ...d,
    allowMulti: false,
    registrationClosed: d.status === "ready",
    minTeams: 4,
    maxTeams: 12,
    rules: defaultRulesForFormat(d.format),
  })),
  entries: initialEntries.map((e, idx) => ({
    ...e,
    coach: idx % 3 === 0 ? "" : e.coach,
  })),
  rosters: {},
  rosterLogs: {},
  matchSchedules: Object.fromEntries(
    initialMatches
      .filter((m) => m.date && m.date >= "11-26" && m.time && m.venue)
      .slice(0, 2)
      .map((m) => [m.id, { date: m.date, time: m.time, venue: m.venue, manual: true }])
  ),
  handbookExports: initialHandbookExports,
  regularWeekdays: ["周一", "周二", "周三", "周四", "周五"],
  venues: initialRigorousVenues,
  timeSlots: initialRigorousSlots,
  blackouts: initialRigorousBlackouts,
  matchRecords: {
    m13: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeScore: 3,
      awayScore: 1,
      events: [
        { id: "ev-13-1", period: "上半场", minute: 6, team: "home", player: seedPlayer("d1", "三1", 7), type: "goal" },
        { id: "ev-13-1b", period: "上半场", minute: 8, team: "away", player: seedPlayer("d1", "三2", 9), type: "shot_miss" },
        { id: "ev-13-2", period: "上半场", minute: 11, team: "away", player: seedPlayer("d1", "三2", 9), type: "goal" },
        { id: "ev-13-2b", period: "上半场", team: "home", type: "corner" },
        { id: "ev-13-3", period: "下半场", minute: 15, team: "home", player: seedPlayer("d1", "三1", 4), type: "goal" },
        { id: "ev-13-3b", period: "下半场", minute: 17, team: "away", player: seedPlayer("d1", "三2", 4), type: "foul" },
        { id: "ev-13-4", period: "下半场", minute: 20, team: "home", player: seedPlayer("d1", "三1", 7), type: "free_kick_goal" },
        { id: "ev-13-5", period: "下半场", minute: 22, team: "away", player: seedPlayer("d1", "三2", 4), type: "yellow" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-27 12:05",
      sheetImageNote: "记录单原图已归档（扫码识别核对通过）",
      logs: [
        { time: "11-27 12:05", who: "张裁判", text: "扫码提交赛果 3 : 1，比赛转为已完赛" },
        { time: "11-27 11:12", who: "张裁判", text: "完成双方赛前检录并锁定本场阵容" },
      ],
    },
    m14: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeScore: 2,
      awayScore: 0,
      events: [
        { id: "ev-14-1", period: "上半场", minute: 8, team: "home", player: seedPlayer("d1", "三3", 5), type: "goal" },
        { id: "ev-14-2", period: "下半场", minute: 18, team: "home", player: seedPlayer("d1", "三3", 8), type: "goal" },
      ],
      submittedBy: "李裁判",
      submittedAt: "11-27 12:02",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-27 12:02", who: "李裁判", text: "提交赛果 2 : 0，比赛转为已完赛" },
      ],
    },
    m15: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeScore: 1,
      awayScore: 1,
      events: [
        { id: "ev-15-1", period: "上半场", minute: 9, team: "home", player: seedPlayer("d1", "三1", 7), type: "goal" },
        { id: "ev-15-2", period: "下半场", minute: 17, team: "away", player: seedPlayer("d1", "三3", 5), type: "goal" },
        { id: "ev-15-3", period: "下半场", minute: 21, team: "away", player: seedPlayer("d1", "三3", 2), type: "yellow" },
      ],
      submittedBy: "王老师（管理员）",
      submittedAt: "11-27 17:30",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-27 17:30", who: "王老师（管理员）", text: "代录赛果 1 : 1，比赛转为已完赛" },
      ],
    },
    m1: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeScore: 2,
      awayScore: 1,
      events: [
        { id: "ev-1-1", period: "上半场", minute: 5, team: "home", player: seedPlayer("d2", "四7", 8), type: "goal" },
        { id: "ev-1-2", period: "下半场", minute: 12, team: "away", player: seedPlayer("d2", "四8", 6), type: "goal" },
        { id: "ev-1-3", period: "下半场", minute: 23, team: "home", player: seedPlayer("d2", "四7", 8), type: "goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-24 12:01",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-24 12:01", who: "张裁判", text: "提交资格赛赛果 2 : 1，四7 晋级 8 强" },
      ],
    },
  },
  closedDisciplineIds: [],
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

function nowLabel() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${mm}-${dd} ${hh}:${mi}`;
}

export function getRosterForEntry(entry: Entry): Student[] {
  if (!state.rosters[entry.id]) {
    state.rosters[entry.id] = rosterOf(entry);
  }
  return state.rosters[entry.id];
}

export function getLogsForEntry(entryId: string): RosterLogItem[] {
  return state.rosterLogs[entryId] ?? defaultLogs;
}

function pushLog(entryId: string, who: string, text: string) {
  const prev = state.rosterLogs[entryId] ?? defaultLogs;
  state.rosterLogs = {
    ...state.rosterLogs,
    [entryId]: [{ time: nowLabel(), who, text }, ...prev],
  };
}

function syncDisciplineCounts(disciplineId: string) {
  const list = state.entries.filter((e) => e.disciplineId === disciplineId);
  const lockedTeams = list.filter((e) => e.rosterStatus === "locked").length;
  const seeds = list
    .filter((e) => e.seed)
    .sort((a, b) => (a.seed ?? 99) - (b.seed ?? 99))
    .map((e) => e.shortName);
  state.disciplines = state.disciplines.map((d) => {
    if (d.id !== disciplineId) return d;
    const status =
      list.length > 0 && lockedTeams === list.length
        ? "ready"
        : lockedTeams > 0
          ? "reviewing"
          : d.status;
    return { ...d, teams: list.length, lockedTeams, seeds, status };
  });
}

export function addDiscipline(payload: {
  name: string;
  grades: string[];
  gender: "男子" | "女子" | "混合";
  format: string;
}): Discipline {
  const id = `d${state.disciplines.length + 1}`;
  const created: PrototypeDiscipline = {
    id,
    name: payload.name,
    grades: payload.grades,
    gender: payload.gender,
    format: payload.format,
    teams: 0,
    seeds: [],
    stages: "待配置阶段",
    status: "draft",
    lockedTeams: 0,
    matches: 0,
    allowMulti: false,
    registrationClosed: false,
    minTeams: 4,
    maxTeams: 12,
    rules: defaultRulesForFormat(payload.format),
  };
  state = { ...state, disciplines: [...state.disciplines, created] };
  emit();
  return created;
}

export function updateDiscipline(disciplineId: string, patch: Partial<PrototypeDiscipline>) {
  state = {
    ...state,
    disciplines: state.disciplines.map((d) => (d.id === disciplineId ? { ...d, ...patch } : d)),
  };
  emit();
}

export function setDisciplineSeedEntries(disciplineId: string, seedEntryIds: string[]) {
  const orderMap = new Map(seedEntryIds.map((id, idx) => [id, idx + 1]));
  state = {
    ...state,
    entries: state.entries.map((e) =>
      e.disciplineId === disciplineId
        ? { ...e, seed: orderMap.get(e.id) }
        : e
    ),
  };
  syncDisciplineCounts(disciplineId);
  emit();
}

export function registerEntries(disciplineId: string, classNames: string[], grade: string) {
  const existing = new Set(
    state.entries
      .filter((e) => e.disciplineId === disciplineId && e.teamNo === 1)
      .map((e) => e.className)
  );
  const prefix = grade.replace("年级", "");
  const added: Entry[] = [];
  classNames.forEach((className) => {
    if (existing.has(className)) return;
    const num = className.match(/\d+/)?.[0] ?? String(state.entries.length + 1);
    const id = `e-${disciplineId}-${num}-${Date.now().toString(36).slice(-3)}`;
    added.push({
      id,
      disciplineId,
      className,
      shortName: `${prefix}${num}`,
      grade,
      teamNo: 1,
      leader: "王敏",
      coach: "",
      rosterCount: 0,
      rosterStatus: "pending",
    });
  });
  if (added.length === 0) return 0;
  state = { ...state, entries: [...state.entries, ...added] };
  syncDisciplineCounts(disciplineId);
  emit();
  return added.length;
}

export function addSubTeamForEntry(baseEntryId: string): Entry | null {
  const base = state.entries.find((e) => e.id === baseEntryId);
  if (!base) return null;
  const siblings = state.entries.filter(
    (e) => e.disciplineId === base.disciplineId && e.className === base.className
  );
  const nextNo = Math.max(...siblings.map((s) => s.teamNo)) + 1;
  const letter = String.fromCharCode(64 + nextNo);
  const baseShort = base.shortName.replace(/[A-Z]$/, "");

  const updatedEntries = state.entries.map((e) =>
    e.id === base.id && !/[A-Z]$/.test(e.shortName)
      ? { ...e, shortName: `${baseShort}A` }
      : e
  );

  const created: Entry = {
    ...base,
    id: `${base.id}-t${nextNo}`,
    teamNo: nextNo,
    shortName: `${baseShort}${letter}`,
    rosterCount: 0,
    rosterStatus: "pending",
    seed: undefined,
  };

  state = { ...state, entries: [...updatedEntries, created] };
  state.rosters[created.id] = [];
  syncDisciplineCounts(base.disciplineId);
  emit();
  return created;
}

export function toggleEntrySeed(entryId: string) {
  const target = state.entries.find((e) => e.id === entryId);
  if (!target) return;
  const sameDiscipline = state.entries.filter((e) => e.disciplineId === target.disciplineId);
  const maxSeed = sameDiscipline.reduce((acc, e) => Math.max(acc, e.seed ?? 0), 0);
  state = {
    ...state,
    entries: state.entries.map((e) =>
      e.id === entryId ? { ...e, seed: e.seed ? undefined : maxSeed + 1 } : e
    ),
  };
  syncDisciplineCounts(target.disciplineId);
  emit();
}

export function updateStudentStatus(
  entryId: string,
  studentId: string,
  status: Student["status"],
  reason?: string
) {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) return;
  const current = getRosterForEntry(entry);
  const target = current.find((s) => s.id === studentId);
  state.rosters = {
    ...state.rosters,
    [entryId]: current.map((s) => (s.id === studentId ? { ...s, status } : s)),
  };
  if (target) {
    pushLog(
      entryId,
      "王老师",
      status === "已通过"
        ? `审核通过 ${target.name}（${target.number} 号）`
        : `驳回 ${target.name}${reason ? `，原因：${reason}` : ""}`
    );
  }
  emit();
}

export function batchApproveRoster(entryId: string) {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) return 0;
  const current = getRosterForEntry(entry);
  const pendingCount = current.filter((s) => s.status === "待审核").length;
  if (pendingCount === 0) return 0;
  state.rosters = {
    ...state.rosters,
    [entryId]: current.map((s) => (s.status === "待审核" ? { ...s, status: "已通过" } : s)),
  };
  pushLog(entryId, "王老师", `批量通过 ${pendingCount} 名待审核学生`);
  emit();
  return pendingCount;
}

/** 赛期结束日：用于实时派生保单是否覆盖赛期 */
export const DISCIPLINE_END_DATE = "2026-12-04";

export function getInsuranceStatus(s: Student): "有效" | "已过期" | "未填" {
  if (!s.policyValidTo) return "未填";
  return s.policyValidTo >= DISCIPLINE_END_DATE ? "有效" : "已过期";
}

export function addStudentToRoster(entryId: string, student: Student) {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) return;
  const current = getRosterForEntry(entry);
  const normalized: Student = {
    ...student,
    insured: getInsuranceStatus(student) === "有效",
  };
  const next = [...current, normalized];
  state.rosters = { ...state.rosters, [entryId]: next };
  state = {
    ...state,
    entries: state.entries.map((e) =>
      e.id === entryId
        ? { ...e, rosterCount: next.length, rosterStatus: e.rosterStatus === "pending" ? "reviewing" : e.rosterStatus }
        : e
    ),
  };
  pushLog(entryId, "王老师", `逐个添加 ${student.name}（${student.number} 号 · ${student.position}）`);
  syncDisciplineCounts(entry.disciplineId);
  emit();
}

export function updateStudentInRoster(
  entryId: string,
  studentId: string,
  patch: Partial<Pick<Student, "name" | "number" | "position" | "captain" | "policyNo" | "policyValidTo">>
) {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) return;
  const current = getRosterForEntry(entry);
  const next = current.map((s) => {
    if (s.id === studentId) {
      const merged: Student = { ...s, ...patch };
      return { ...merged, insured: getInsuranceStatus(merged) === "有效" };
    }
    // 保证每支球队最多 1 名队长
    if (patch.captain && s.captain) {
      return { ...s, captain: false };
    }
    return s;
  });
  const target = next.find((s) => s.id === studentId);
  state.rosters = { ...state.rosters, [entryId]: next };
  if (target) {
    pushLog(
      entryId,
      "王老师",
      `编辑 ${target.name}（${target.number} 号 · ${target.position}${target.captain ? " · 队长" : ""}）`
    );
  }
  emit();
}

export function removeStudentFromRoster(entryId: string, studentId: string) {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) return;
  const current = getRosterForEntry(entry);
  const target = current.find((s) => s.id === studentId);
  const next = current.filter((s) => s.id !== studentId);
  state.rosters = { ...state.rosters, [entryId]: next };
  state = {
    ...state,
    entries: state.entries.map((e) =>
      e.id === entryId
        ? { ...e, rosterCount: next.length, rosterStatus: next.length === 0 ? "pending" : e.rosterStatus }
        : e
    ),
  };
  if (target) {
    pushLog(entryId, "王老师", `赛前移除队员 ${target.name}（${target.number} 号）`);
  }
  syncDisciplineCounts(entry.disciplineId);
  emit();
}

export function importStudentsToRoster(entryId: string, students: Student[]) {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) return;
  const current = getRosterForEntry(entry);
  const next = [...current, ...students];
  state.rosters = { ...state.rosters, [entryId]: next };
  state = {
    ...state,
    entries: state.entries.map((e) =>
      e.id === entryId
        ? { ...e, rosterCount: next.length, rosterStatus: e.rosterStatus === "pending" ? "reviewing" : e.rosterStatus }
        : e
    ),
  };
  pushLog(entryId, "驻校专员", `Excel 模板校验导入 ${students.length} 名学生`);
  syncDisciplineCounts(entry.disciplineId);
  emit();
}

export function updateMatchSchedule(
  matchId: string,
  schedule: { date?: string; time?: string; venue?: string; manual?: boolean }
) {
  state = {
    ...state,
    matchSchedules: {
      ...state.matchSchedules,
      [matchId]: schedule,
    },
  };
  emit();
}

export function clearMatchSchedule(matchId: string) {
  state = {
    ...state,
    matchSchedules: {
      ...state.matchSchedules,
      [matchId]: { date: undefined, time: undefined, venue: undefined, manual: false },
    },
  };
  emit();
}

export function batchUpdateMatchSchedules(
  updates: Record<string, { date?: string; time?: string; venue?: string; manual?: boolean }>
) {
  state = {
    ...state,
    matchSchedules: {
      ...state.matchSchedules,
      ...updates,
    },
  };
  emit();
}

export function isPlaceholderTeamName(name: string): boolean {
  return (
    name.includes("胜") ||
    name.includes("负") ||
    name === "轮空" ||
    name.includes("签位") ||
    name.includes("组第") ||
    name.includes("积分第")
  );
}

export function isMatchExecutable(m: MatchItem): boolean {
  return m.status !== "locked" && !isPlaceholderTeamName(m.home) && !isPlaceholderTeamName(m.away);
}

export function isMatchLockedForSchedule(matchId: string): boolean {
  const rec = getMatchExecution(matchId);
  return rec.state === "FINISHED" || rec.checkedIn;
}

export function getMatchWinnerLoser(
  m: MatchItem,
  rec: MatchExecutionRecord
): { winner?: string; loser?: string } {
  if (rec.state !== "FINISHED") return {};
  const hs = rec.homeScore ?? 0;
  const as = rec.awayScore ?? 0;
  if (hs > as) return { winner: m.home, loser: m.away };
  if (as > hs) return { winner: m.away, loser: m.home };
  const ph = rec.penaltyHome ?? 0;
  const pa = rec.penaltyAway ?? 0;
  if (ph > pa) return { winner: m.home, loser: m.away };
  if (pa > ph) return { winner: m.away, loser: m.home };
  return {};
}

export function getMergedMatches(): MatchItem[] {
  let list: MatchItem[] = initialMatches.map((m) => {
    const override = state.matchSchedules[m.id];
    if (!override) return { ...m };
    return {
      ...m,
      date: override.date,
      time: override.time,
      venue: override.venue,
    };
  });

  // 多轮自动解析上游完赛结果到下游占位（场N胜者 / 场N负者 及分组全组完赛后的 X组第K）
  for (let pass = 0; pass < 3; pass += 1) {
    const resolveMap = new Map<string, string>();
    // 1. 单场胜/负者占位解析
    list.forEach((m) => {
      const rec = state.matchRecords[m.id];
      if (!rec || rec.state !== "FINISHED") return;
      const { winner, loser } = getMatchWinnerLoser(m, rec);
      if (winner) resolveMap.set(`${m.disciplineId}|场${m.code}胜者`, winner);
      if (loser) resolveMap.set(`${m.disciplineId}|场${m.code}负者`, loser);
    });

    // 2. 小组赛全组完赛后解析「A组第1」「B组第2」等占位
    const groupsByDisc = new Map<string, MatchItem[]>();
    list.forEach((m) => {
      if (!m.group) return;
      const key = `${m.disciplineId}|${m.group}`;
      const arr = groupsByDisc.get(key) ?? [];
      arr.push(m);
      groupsByDisc.set(key, arr);
    });
    groupsByDisc.forEach((gMatches, key) => {
      const [discId, groupLabel] = key.split("|");
      const allDone = gMatches.every((gm) => state.matchRecords[gm.id]?.state === "FINISHED");
      if (!allDone) return;
      const disc = state.disciplines.find((d) => d.id === discId);
      const ptsRule = disc?.rules.pointsRule ?? { win: 3, draw: 1, loss: 0 };
      const table = new Map<string, { team: string; pts: number; gd: number; gf: number }>();
      gMatches.forEach((gm) => {
        if (!table.has(gm.home)) table.set(gm.home, { team: gm.home, pts: 0, gd: 0, gf: 0 });
        if (!table.has(gm.away)) table.set(gm.away, { team: gm.away, pts: 0, gd: 0, gf: 0 });
        const rec = state.matchRecords[gm.id];
        const hs = rec?.homeScore ?? 0;
        const as = rec?.awayScore ?? 0;
        const h = table.get(gm.home)!;
        const a = table.get(gm.away)!;
        h.gf += hs;
        h.gd += hs - as;
        a.gf += as;
        a.gd += as - hs;
        if (hs > as) {
          h.pts += ptsRule.win;
          a.pts += ptsRule.loss;
        } else if (hs < as) {
          a.pts += ptsRule.win;
          h.pts += ptsRule.loss;
        } else {
          h.pts += ptsRule.draw;
          a.pts += ptsRule.draw;
        }
      });
      const ranked = Array.from(table.values()).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
      const compactGroup = groupLabel.replace(/\s+/g, "");
      ranked.forEach((row, idx) => {
        resolveMap.set(`${discId}|${compactGroup}第${idx + 1}`, row.team);
      });
    });

    if (resolveMap.size === 0) break;
    list = list.map((m) => {
      const nextHome = resolveMap.get(`${m.disciplineId}|${m.home}`) ?? m.home;
      const nextAway = resolveMap.get(`${m.disciplineId}|${m.away}`) ?? m.away;
      if (nextHome === m.home && nextAway === m.away) return m;
      const resolved = !isPlaceholderTeamName(nextHome) && !isPlaceholderTeamName(nextAway);
      return {
        ...m,
        home: nextHome,
        away: nextAway,
        status: m.status === "locked" ? "locked" : resolved ? "scheduled" : "placeholder",
      };
    });
  }

  return list;
}

export function addHandbookExport(record: HandbookExportRecord) {
  state = {
    ...state,
    handbookExports: [record, ...state.handbookExports].slice(0, 8),
  };
  emit();
}

export function toggleDisciplineRegistration(disciplineId: string, closed: boolean) {
  state = {
    ...state,
    disciplines: state.disciplines.map((d) =>
      d.id === disciplineId
        ? { ...d, registrationClosed: closed, status: closed ? "ready" : "registering" }
        : d
    ),
  };
  emit();
}

// 赛季共享「场地与时段」操作（修改不删除已排比赛，由排期页冲突检查标出异常）
export function setRegularWeekdays(days: string[]) {
  state = { ...state, regularWeekdays: days };
  emit();
}

export function upsertVenue(venue: VenueItem) {
  const exists = state.venues.some((v) => v.id === venue.id);
  state = {
    ...state,
    venues: exists ? state.venues.map((v) => (v.id === venue.id ? venue : v)) : [...state.venues, venue],
  };
  emit();
}

export function upsertTimeSlot(slot: TimeSlotItem) {
  const exists = state.timeSlots.some((s) => s.id === slot.id);
  state = {
    ...state,
    timeSlots: exists ? state.timeSlots.map((s) => (s.id === slot.id ? slot : s)) : [...state.timeSlots, slot],
  };
  emit();
}

export function removeTimeSlot(id: string) {
  state = {
    ...state,
    timeSlots: state.timeSlots.filter((s) => s.id !== id),
  };
  emit();
}

export function upsertBlackout(item: BlackoutItem) {
  const exists = state.blackouts.some((b) => b.id === item.id);
  state = {
    ...state,
    blackouts: exists ? state.blackouts.map((b) => (b.id === item.id ? item : b)) : [...state.blackouts, item],
  };
  emit();
}

export function removeBlackout(id: string) {
  state = {
    ...state,
    blackouts: state.blackouts.filter((b) => b.id !== id),
  };
  emit();
}

const DEFAULT_MATCH_EXECUTION: MatchExecutionRecord = {
  state: "NOT_STARTED",
  checkedIn: false,
  resultType: "normal",
  homeJersey: "red",
  awayJersey: "blue",
  events: [],
  logs: [],
};

export function getMatchExecution(matchId: string): MatchExecutionRecord {
  return state.matchRecords[matchId] ?? DEFAULT_MATCH_EXECUTION;
}

export function updateMatchJerseys(
  matchId: string,
  homeJersey: JerseyColorKey,
  awayJersey: JerseyColorKey
) {
  const prev = getMatchExecution(matchId);
  state = {
    ...state,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: {
        ...prev,
        homeJersey,
        awayJersey,
      },
    },
  };
  emit();
}

export function updateMatchStarters(
  matchId: string,
  side: "home" | "away",
  starters: string[]
) {
  const prev = getMatchExecution(matchId);
  state = {
    ...state,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: {
        ...prev,
        ...(side === "home" ? { homeStarters: starters } : { awayStarters: starters }),
      },
    },
  };
  emit();
}

export function toggleMatchCheckIn(matchId: string, checkedIn: boolean) {
  const prev = getMatchExecution(matchId);
  const time = nowLabel();
  state = {
    ...state,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: {
        ...prev,
        checkedIn,
        logs: [
          {
            time,
            who: "王老师（管理员）",
            text: checkedIn ? "完成赛前检录并锁定本场阵容" : "取消检录锁定状态",
          },
          ...prev.logs,
        ],
      },
    },
  };
  emit();
}

export function submitMatchResult(
  matchId: string,
  payload: {
    resultType: "normal" | "forfeit";
    forfeitSide?: "home" | "away";
    homeJersey?: JerseyColorKey;
    awayJersey?: JerseyColorKey;
    homeStarters?: string[];
    awayStarters?: string[];
    homeScore: number;
    awayScore: number;
    penaltyHome?: number;
    penaltyAway?: number;
    mvp?: string;
    events: MatchEventItem[];
    sheetImageNote?: string;
    reason?: string;
  }
) {
  const prev = getMatchExecution(matchId);
  const time = nowLabel();
  const wasFinished = prev.state === "FINISHED";
  const penText =
    payload.penaltyHome !== undefined && payload.penaltyAway !== undefined
      ? `（点球 ${payload.penaltyHome} : ${payload.penaltyAway}）`
      : "";
  const scoreText = `${payload.homeScore} : ${payload.awayScore}${penText}`;
  const typeTag =
    payload.resultType === "forfeit"
      ? `（弃权判负 · ${payload.forfeitSide === "home" ? "主队弃权" : "客队弃权"}）`
      : "";
  const logText = wasFinished
    ? `更正赛果为 ${scoreText}${typeTag}（原 ${prev.homeScore ?? 0} : ${prev.awayScore ?? 0}）${
        payload.reason ? `，原因：${payload.reason}` : ""
      }`
    : `确认提交赛果 ${scoreText}${typeTag}，比赛转为已完赛`;

  state = {
    ...state,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: {
        ...prev,
        state: "FINISHED",
        resultType: payload.resultType,
        forfeitSide: payload.resultType === "forfeit" ? payload.forfeitSide : undefined,
        homeJersey: payload.homeJersey ?? prev.homeJersey ?? "red",
        awayJersey: payload.awayJersey ?? prev.awayJersey ?? "blue",
        homeStarters: payload.homeStarters ?? prev.homeStarters,
        awayStarters: payload.awayStarters ?? prev.awayStarters,
        homeScore: payload.homeScore,
        awayScore: payload.awayScore,
        penaltyHome: payload.penaltyHome,
        penaltyAway: payload.penaltyAway,
        mvp: payload.mvp,
        events: payload.resultType === "forfeit" ? [] : payload.events,
        submittedBy: "王老师（管理员）",
        submittedAt: time,
        sheetImageNote: payload.sheetImageNote ?? prev.sheetImageNote ?? "记录单原图已归档",
        logs: [{ time, who: "王老师（管理员）", text: logText }, ...prev.logs],
      },
    },
  };
  emit();
}

export function resetMatchExecution(
  matchId: string,
  reason: string
): { ok: boolean; error?: string } {
  const target = getMergedMatches().find((m) => m.id === matchId);
  if (!target) return { ok: false, error: "未找到对应比赛场次" };

  if (state.closedDisciplineIds.includes(target.disciplineId)) {
    return { ok: false, error: "该设项已结项封榜，禁止撤回完赛记录" };
  }

  // 校验是否存在引用本场胜者/负者且已完赛的下游淘汰赛
  const refPrefix = `场${target.code}`;
  const finishedDownstream = initialMatches.find(
    (m) =>
      m.disciplineId === target.disciplineId &&
      m.id !== target.id &&
      (m.home.includes(refPrefix) || m.away.includes(refPrefix)) &&
      getMatchExecution(m.id).state === "FINISHED"
  );
  if (finishedDownstream) {
    return {
      ok: false,
      error: `下游场次（场${finishedDownstream.code}）已完赛，无法撤回本场赛果`,
    };
  }

  const prev = getMatchExecution(matchId);
  const time = nowLabel();
  state = {
    ...state,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: {
        ...prev,
        state: "NOT_STARTED",
        resultType: "normal",
        forfeitSide: undefined,
        homeScore: undefined,
        awayScore: undefined,
        penaltyHome: undefined,
        penaltyAway: undefined,
        mvp: undefined,
        events: [],
        submittedBy: undefined,
        submittedAt: undefined,
        logs: [
          {
            time,
            who: "王老师（管理员）",
            text: `撤回完赛并清空本场记录，原因：${reason.trim() || "需重新录入"}`,
          },
          ...prev.logs,
        ],
      },
    },
  };
  emit();
  return { ok: true };
}

export function closeDisciplineAwards(disciplineId: string): { ok: boolean; unfinishedCount: number } {
  const dMatches = getMergedMatches().filter(
    (m) => m.disciplineId === disciplineId && m.status !== "locked"
  );
  const unfinishedCount = dMatches.filter((m) => getMatchExecution(m.id).state !== "FINISHED").length;
  if (unfinishedCount > 0) {
    return { ok: false, unfinishedCount };
  }
  if (!state.closedDisciplineIds.includes(disciplineId)) {
    state = {
      ...state,
      closedDisciplineIds: [...state.closedDisciplineIds, disciplineId],
    };
    emit();
  }
  return { ok: true, unfinishedCount: 0 };
}

export function usePrototypeState() {
  const [, force] = React.useState(0);
  React.useEffect(() => {
    const fn = () => force((v) => v + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return state;
}
