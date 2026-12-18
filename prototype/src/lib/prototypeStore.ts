import * as React from "react";
import {
  disciplines as initialDisciplines,
  entries as initialEntries,
  matches as initialMatches,
  rosterOf,
  stages as initialStages,
  type Discipline,
  type Entry,
  type MatchItem,
  type Student,
} from "@/lib/data";
import { swapDrawAssignment } from "@/lib/drawStore";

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
      return "射偏/被扑";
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
  if (period === "全场" || period === "上半场") return 0;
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

/** 校验比赛事件输入时间（极简防手抖兜底：秒锁 00–59、分允许 0–150、全留空合法） */
export function validateMatchEventTime(
  minStr: string,
  secStr: string
): string | undefined {
  const mTrim = minStr.trim();
  const sTrim = secStr.trim();
  if (!mTrim && !sTrim) return undefined;

  if (sTrim) {
    const rawSec = Number(sTrim);
    if (!Number.isFinite(rawSec) || rawSec < 0 || rawSec > 59 || !Number.isInteger(rawSec)) {
      return "秒数须在 00–59 之间";
    }
  }

  if (mTrim) {
    const rawMin = Number(mTrim);
    if (!Number.isFinite(rawMin) || rawMin < 0 || rawMin > 150 || !Number.isInteger(rawMin)) {
      return "分钟须在 0–150 之间";
    }
  }

  return undefined;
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
        // 统一按「场节 + 本节时间」推算整场绝对秒数，避免伤停补时跨越单节时长引发歧义
        const raw = (ev.minute ?? 0) * 60 + (ev.second ?? 0);
        absSec = baseSec + raw;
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
    count === 1
      ? ["全场"]
      : count === 2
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

export type ForfeitScoreMode = "default_penalty" | "keep_actual";

export interface MatchExecutionRecord {
  state: "NOT_STARTED" | "FINISHED";
  checkedIn: boolean;
  resultType: "normal" | "forfeit";
  /** 弃权方（仅 resultType === "forfeit" 时有意义） */
  forfeitSide?: "home" | "away";
  /** 弃权判罚口径：改判默认罚分（0:3）vs 保留更大实际比分（如 0:4） */
  forfeitScoreMode?: ForfeitScoreMode;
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
      yellowCardThreshold: 2,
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

export type AwardRecipientKind = "team" | "player" | "staff";

export interface AwardRecipient {
  id: string;
  label: string;
  subLabel?: string;
  metric?: string;
}

export interface TeamRankAwardItem {
  id: string;
  title: string;
  ranks: number[];
  enabled: boolean;
}

export interface DataAwardItem {
  id: string;
  metricKey: "goals" | "mvp" | "goalkeeper";
  title: string;
  enabled: boolean;
  recipients: AwardRecipient[];
  isManualOverride: boolean;
  note?: string;
}

export interface CustomAwardItem {
  id: string;
  title: string;
  kind: AwardRecipientKind;
  recipients: AwardRecipient[];
}

export interface DisciplineAwardPlan {
  disciplineId: string;
  status: "draft" | "published";
  version: number;
  updatedAt?: string;
  publishedAt?: string;
  teamAwards: TeamRankAwardItem[];
  dataAwards: DataAwardItem[];
  customAwards: CustomAwardItem[];
  logs: { time: string; who: string; text: string }[];
}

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
  awardPlans: Record<string, DisciplineAwardPlan>;
  drawSlotOverrides: Record<string, string>;
  swappedHomeAwayMatchIds: string[];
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

function seedStarters(
  disciplineId: string,
  shortName: string,
  numbers: number[] = [1, 2, 4, 5, 7]
): string[] {
  return numbers.map((n) => seedPlayer(disciplineId, shortName, n));
}

function seedMvp(disciplineId: string, shortName: string, number: number): string {
  return `${shortName} · ${seedPlayer(disciplineId, shortName, number)}`;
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
    /* ========= d1 三年级混合五人制（A组 6/6 全完赛，B组 4/6 进行中，m38/m39 待打） ========= */
    m13: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三1", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d1", "三2", [1, 2, 4, 6, 8]),
      homeScore: 3,
      awayScore: 1,
      mvp: seedMvp("d1", "三1", 7),
      events: [
        { id: "ev-13-1", period: "上半场", minute: 6, team: "home", player: seedPlayer("d1", "三1", 7), type: "goal" },
        { id: "ev-13-1b", period: "上半场", minute: 8, team: "away", player: seedPlayer("d1", "三2", 8), type: "shot_miss" },
        { id: "ev-13-2", period: "上半场", minute: 11, team: "away", player: seedPlayer("d1", "三2", 8), type: "goal" },
        { id: "ev-13-2b", period: "上半场", team: "home", type: "corner" },
        { id: "ev-13-2c", period: "下半场", minute: 2, team: "home", player: seedPlayer("d1", "三1", 5), type: "shot_miss" },
        { id: "ev-13-3", period: "下半场", minute: 3, team: "home", player: seedPlayer("d1", "三1", 4), type: "goal" },
        { id: "ev-13-3b", period: "下半场", minute: 5, team: "away", player: seedPlayer("d1", "三2", 4), type: "foul" },
        { id: "ev-13-4", period: "下半场", minute: 8, team: "home", player: seedPlayer("d1", "三1", 7), type: "free_kick_goal" },
        { id: "ev-13-5", period: "下半场", minute: 10, team: "away", player: seedPlayer("d1", "三2", 4), type: "yellow" },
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
      homeStarters: seedStarters("d1", "三3", [1, 2, 3, 5, 8]),
      awayStarters: seedStarters("d1", "三4", [1, 2, 3, 6, 7]),
      homeScore: 2,
      awayScore: 0,
      mvp: seedMvp("d1", "三3", 5),
      events: [
        { id: "ev-14-1", period: "上半场", minute: 8, team: "home", player: seedPlayer("d1", "三3", 5), type: "goal" },
        { id: "ev-14-1b", period: "上半场", team: "home", type: "corner" },
        { id: "ev-14-1c", period: "下半场", minute: 2, team: "away", player: seedPlayer("d1", "三4", 6), type: "foul" },
        { id: "ev-14-1d", period: "下半场", minute: 4, team: "away", player: seedPlayer("d1", "三4", 6), type: "shot_miss" },
        { id: "ev-14-2", period: "下半场", minute: 6, team: "home", player: seedPlayer("d1", "三3", 8), type: "goal" },
        { id: "ev-14-3", period: "下半场", minute: 9, team: "home", player: seedPlayer("d1", "三3", 5), type: "shot_miss" },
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
      homeStarters: seedStarters("d1", "三1", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d1", "三3", [1, 2, 3, 5, 8]),
      homeScore: 1,
      awayScore: 1,
      mvp: seedMvp("d1", "三1", 7),
      events: [
        { id: "ev-15-1", period: "上半场", minute: 9, team: "home", player: seedPlayer("d1", "三1", 7), type: "goal" },
        { id: "ev-15-1b", period: "上半场", team: "home", type: "corner" },
        { id: "ev-15-2", period: "下半场", minute: 5, team: "away", player: seedPlayer("d1", "三3", 5), type: "goal" },
        { id: "ev-15-3", period: "下半场", minute: 9, team: "away", player: seedPlayer("d1", "三3", 2), type: "foul" },
      ],
      submittedBy: "王老师（管理员）",
      submittedAt: "11-27 17:30",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-27 17:30", who: "王老师（管理员）", text: "代录赛果 1 : 1，比赛转为已完赛" },
      ],
    },
    m16: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三2", [1, 2, 4, 6, 8]),
      awayStarters: seedStarters("d1", "三4", [1, 2, 3, 6, 7]),
      homeScore: 2,
      awayScore: 0,
      mvp: seedMvp("d1", "三2", 8),
      events: [
        { id: "ev-16-1", period: "上半场", minute: 7, team: "home", player: seedPlayer("d1", "三2", 8), type: "penalty_goal" },
        { id: "ev-16-2", period: "上半场", minute: 10, team: "away", player: seedPlayer("d1", "三4", 3), type: "yellow" },
        { id: "ev-16-3", period: "上半场", team: "home", type: "corner" },
        { id: "ev-16-4", period: "下半场", minute: 4, team: "home", player: seedPlayer("d1", "三2", 6), type: "goal" },
        { id: "ev-16-5", period: "下半场", minute: 7, team: "home", player: seedPlayer("d1", "三2", 4), type: "yellow" },
        { id: "ev-16-6", period: "下半场", minute: 10, team: "away", player: seedPlayer("d1", "三4", 3), type: "yellow" },
        { id: "ev-16-7", period: "下半场", minute: 10, team: "away", player: seedPlayer("d1", "三4", 3), type: "red", note: "两黄变一红（自动罚下）" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-27 17:32",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-27 17:32", who: "张裁判", text: "提交赛果 2 : 0（三4 3号两黄变一红罚下）" },
      ],
    },
    m32: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三1", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d1", "三4", [1, 2, 4, 6, 7]),
      homeScore: 2,
      awayScore: 0,
      mvp: seedMvp("d1", "三1", 5),
      events: [
        { id: "ev-32-1", period: "上半场", minute: 5, team: "home", player: seedPlayer("d1", "三1", 7), type: "goal" },
        { id: "ev-32-2", period: "上半场", minute: 11, team: "home", player: seedPlayer("d1", "三1", 2), type: "shot_miss" },
        { id: "ev-32-3", period: "下半场", minute: 3, team: "away", player: seedPlayer("d1", "三4", 7), type: "foul" },
        { id: "ev-32-4", period: "下半场", minute: 6, team: "home", player: seedPlayer("d1", "三1", 5), type: "goal" },
        { id: "ev-32-5", period: "下半场", minute: 9, team: "away", player: seedPlayer("d1", "三4", 7), type: "yellow" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-30 17:30",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-30 17:30", who: "张裁判", text: "提交赛果 2 : 0，三1 锁定 A 组头名" },
      ],
    },
    m33: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三2", [1, 2, 4, 6, 8]),
      awayStarters: seedStarters("d1", "三3", [1, 2, 3, 5, 8]),
      homeScore: 0,
      awayScore: 1,
      mvp: seedMvp("d1", "三3", 1),
      events: [
        { id: "ev-33-1", period: "上半场", minute: 9, team: "home", player: seedPlayer("d1", "三2", 6), type: "shot_miss" },
        { id: "ev-33-2", period: "下半场", minute: 4, team: "away", player: seedPlayer("d1", "三3", 5), type: "goal" },
        { id: "ev-33-3", period: "下半场", team: "away", type: "corner" },
      ],
      submittedBy: "李裁判",
      submittedAt: "11-30 17:28",
      sheetImageNote: "记录单原图已归档（含 1 条停赛放行留痕）",
      logs: [
        { time: "11-30 17:28", who: "李裁判", text: "提交赛果 0 : 1，三3 锁定 A 组第 2 晋级" },
      ],
    },
    m34: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三5", [1, 2, 3, 4, 7]),
      awayStarters: seedStarters("d1", "三6", [1, 2, 4, 5, 8]),
      homeScore: 3,
      awayScore: 0,
      mvp: seedMvp("d1", "三5", 7),
      events: [
        { id: "ev-34-1", period: "上半场", minute: 4, team: "home", player: seedPlayer("d1", "三5", 7), type: "goal" },
        { id: "ev-34-2", period: "上半场", minute: 10, team: "home", player: seedPlayer("d1", "三5", 7), type: "penalty_goal" },
        { id: "ev-34-3", period: "上半场", team: "home", type: "corner" },
        { id: "ev-34-4", period: "下半场", minute: 3, team: "away", player: seedPlayer("d1", "三6", 5), type: "foul" },
        { id: "ev-34-5", period: "下半场", minute: 5, team: "away", player: seedPlayer("d1", "三6", 5), type: "yellow" },
        { id: "ev-34-6", period: "下半场", minute: 8, team: "home", player: seedPlayer("d1", "三5", 4), type: "goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "12-01 12:04",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "12-01 12:04", who: "张裁判", text: "提交赛果 3 : 0，比赛转为已完赛" },
      ],
    },
    m35: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三7", [1, 2, 4, 6, 7]),
      awayStarters: seedStarters("d1", "三8", [1, 3, 4, 6, 7]),
      homeScore: 1,
      awayScore: 2,
      mvp: seedMvp("d1", "三8", 7),
      events: [
        { id: "ev-35-1", period: "上半场", minute: 6, team: "away", player: seedPlayer("d1", "三8", 7), type: "goal" },
        { id: "ev-35-2", period: "上半场", minute: 11, team: "home", player: seedPlayer("d1", "三7", 2), type: "shot_miss" },
        { id: "ev-35-3", period: "下半场", minute: 2, team: "home", player: seedPlayer("d1", "三7", 6), type: "goal" },
        { id: "ev-35-4", period: "下半场", minute: 7, team: "away", player: seedPlayer("d1", "三8", 4), type: "yellow" },
        { id: "ev-35-5", period: "下半场", minute: 10, team: "away", player: seedPlayer("d1", "三8", 3), type: "goal" },
      ],
      submittedBy: "李裁判",
      submittedAt: "12-01 12:01",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "12-01 12:01", who: "李裁判", text: "提交赛果 1 : 2，比赛转为已完赛" },
      ],
    },
    m36: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三5", [1, 2, 3, 4, 7]),
      awayStarters: seedStarters("d1", "三7", [1, 2, 4, 6, 7]),
      homeScore: 2,
      awayScore: 1,
      mvp: seedMvp("d1", "三5", 4),
      events: [
        { id: "ev-36-1", period: "上半场", minute: 5, team: "home", player: seedPlayer("d1", "三5", 7), type: "goal" },
        { id: "ev-36-2", period: "上半场", minute: 10, team: "away", player: seedPlayer("d1", "三7", 6), type: "free_kick_goal" },
        { id: "ev-36-3", period: "下半场", minute: 3, team: "home", player: seedPlayer("d1", "三5", 3), type: "shot_miss" },
        { id: "ev-36-4", period: "下半场", minute: 6, team: "away", player: seedPlayer("d1", "三7", 4), type: "foul" },
        { id: "ev-36-5", period: "下半场", minute: 9, team: "home", player: seedPlayer("d1", "三5", 7), type: "free_kick_goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "12-01 17:26",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "12-01 17:26", who: "张裁判", text: "提交赛果 2 : 1，比赛转为已完赛" },
      ],
    },
    m37: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三6", [1, 2, 4, 5, 8]),
      awayStarters: seedStarters("d1", "三8", [1, 3, 4, 6, 7]),
      homeScore: 1,
      awayScore: 1,
      mvp: seedMvp("d1", "三6", 8),
      events: [
        { id: "ev-37-1", period: "上半场", minute: 7, team: "home", player: seedPlayer("d1", "三6", 8), type: "goal" },
        { id: "ev-37-2", period: "上半场", minute: 11, team: "away", player: seedPlayer("d1", "三8", 4), type: "foul" },
        { id: "ev-37-3", period: "下半场", minute: 4, team: "away", player: seedPlayer("d1", "三8", 7), type: "goal" },
        { id: "ev-37-4", period: "下半场", minute: 10, team: "home", player: seedPlayer("d1", "三6", 5), type: "yellow" },
      ],
      submittedBy: "李裁判",
      submittedAt: "12-02 17:29",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "12-02 17:29", who: "李裁判", text: "提交赛果 1 : 1（三6 5号累计 2 黄触发停赛预警）" },
      ],
    },
    m38: {
      state: "NOT_STARTED",
      checkedIn: false,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d1", "三5", [1, 3, 5, 7, 9]),
      awayStarters: seedStarters("d1", "三8", [1, 3, 4, 6, 7]),
      homeScore: 1,
      awayScore: 1,
      events: [
        { id: "ev-38-1", period: "上半场", minute: 4, second: 20, team: "home", player: seedPlayer("d1", "三5", 7), type: "goal" },
        { id: "ev-38-2", period: "上半场", minute: 9, second: 10, team: "away", player: seedPlayer("d1", "三8", 7), type: "goal" },
      ],
      logs: [
        { time: "12-03 17:02", who: "张裁判", text: "现场实时录入中（上半场 1 : 1，待确认完赛）" },
      ],
    },

    /* ========= d2 四年级混合五人制（全设项 9 场全完赛 · 含点球大战/乌龙球/跨阶段黄牌清零/完整冠亚季殿） ========= */
    m1: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d2", "四7", [1, 3, 4, 5, 8]),
      awayStarters: seedStarters("d2", "四8", [1, 2, 4, 6, 7]),
      homeScore: 2,
      awayScore: 1,
      mvp: seedMvp("d2", "四7", 8),
      events: [
        { id: "ev-1-1", period: "上半场", minute: 5, team: "home", player: seedPlayer("d2", "四7", 8), type: "goal" },
        { id: "ev-1-1b", period: "上半场", minute: 9, team: "home", player: seedPlayer("d2", "四7", 3), type: "yellow" },
        { id: "ev-1-2", period: "下半场", minute: 1, team: "away", player: seedPlayer("d2", "四8", 6), type: "goal" },
        { id: "ev-1-2b", period: "下半场", minute: 3, team: "away", player: seedPlayer("d2", "四8", 2), type: "foul" },
        { id: "ev-1-2c", period: "下半场", team: "home", type: "corner" },
        { id: "ev-1-3", period: "下半场", minute: 11, team: "home", player: seedPlayer("d2", "四7", 8), type: "goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-24 12:01",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-24 12:01", who: "张裁判", text: "提交资格赛赛果 2 : 1，四7 晋级 8 强" },
      ],
    },
    m5: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d2", "四9", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d2", "四5", [1, 2, 4, 6, 8]),
      homeScore: 3,
      awayScore: 1,
      mvp: seedMvp("d2", "四9", 7),
      events: [
        { id: "ev-5-1", period: "上半场", minute: 4, team: "home", player: seedPlayer("d2", "四9", 7), type: "goal" },
        { id: "ev-5-2", period: "上半场", minute: 9, team: "away", player: seedPlayer("d2", "四5", 6), type: "goal" },
        { id: "ev-5-3", period: "下半场", minute: 2, team: "home", player: seedPlayer("d2", "四9", 5), type: "shot_miss" },
        { id: "ev-5-4", period: "下半场", minute: 4, team: "home", player: seedPlayer("d2", "四9", 7), type: "free_kick_goal" },
        { id: "ev-5-5", period: "下半场", minute: 7, team: "away", player: seedPlayer("d2", "四5", 2), type: "yellow" },
        { id: "ev-5-6", period: "下半场", minute: 10, team: "home", player: seedPlayer("d2", "四9", 4), type: "goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-25 12:03",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-25 12:03", who: "张裁判", text: "提交赛果 3 : 1，四9 晋级半决赛" },
      ],
    },
    m6: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d2", "四7", [1, 3, 4, 5, 8]),
      awayStarters: seedStarters("d2", "四6", [1, 3, 4, 6, 7]),
      homeScore: 2,
      awayScore: 1,
      mvp: seedMvp("d2", "四7", 8),
      events: [
        { id: "ev-6-1", period: "上半场", minute: 6, team: "home", player: seedPlayer("d2", "四7", 8), type: "goal" },
        { id: "ev-6-2", period: "上半场", minute: 11, team: "away", player: seedPlayer("d2", "四6", 4), type: "goal" },
        { id: "ev-6-3", period: "下半场", minute: 3, team: "away", player: seedPlayer("d2", "四6", 7), type: "foul" },
        { id: "ev-6-4", period: "下半场", minute: 6, team: "home", player: seedPlayer("d2", "四7", 3), type: "yellow" },
        { id: "ev-6-5", period: "下半场", team: "away", type: "corner" },
        { id: "ev-6-6", period: "下半场", minute: 9, team: "home", player: seedPlayer("d2", "四7", 5), type: "goal" },
      ],
      submittedBy: "李裁判",
      submittedAt: "11-25 12:05",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-25 12:05", who: "李裁判", text: "提交赛果 2 : 1，四7 晋级半决赛" },
      ],
    },
    m7: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d2", "四4", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d2", "四3", [1, 3, 4, 6, 8]),
      homeScore: 2,
      awayScore: 0,
      mvp: seedMvp("d2", "四4", 7),
      events: [
        { id: "ev-7-1", period: "上半场", minute: 7, team: "home", player: seedPlayer("d2", "四4", 7), type: "goal" },
        { id: "ev-7-2", period: "上半场", team: "home", type: "corner" },
        { id: "ev-7-3", period: "下半场", minute: 4, team: "away", player: seedPlayer("d2", "四3", 6), type: "shot_miss" },
        { id: "ev-7-4", period: "下半场", minute: 7, team: "away", player: seedPlayer("d2", "四3", 4), type: "yellow" },
        { id: "ev-7-5", period: "下半场", minute: 10, team: "home", player: seedPlayer("d2", "四4", 5), type: "goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-25 17:28",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-25 17:28", who: "张裁判", text: "提交赛果 2 : 0，四4 晋级半决赛" },
      ],
    },
    m8: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d2", "四1", [1, 2, 3, 4, 7]),
      awayStarters: seedStarters("d2", "四2", [1, 2, 4, 5, 6]),
      homeScore: 3,
      awayScore: 0,
      mvp: seedMvp("d2", "四1", 7),
      events: [
        { id: "ev-8-1", period: "上半场", minute: 5, team: "home", player: seedPlayer("d2", "四1", 7), type: "goal" },
        { id: "ev-8-2", period: "上半场", minute: 10, team: "away", player: seedPlayer("d2", "四2", 2), type: "own_goal" },
        { id: "ev-8-3", period: "下半场", minute: 2, team: "away", player: seedPlayer("d2", "四2", 5), type: "foul" },
        { id: "ev-8-4", period: "下半场", minute: 5, team: "away", player: seedPlayer("d2", "四2", 5), type: "red" },
        { id: "ev-8-5", period: "下半场", minute: 8, team: "home", player: seedPlayer("d2", "四1", 7), type: "goal" },
      ],
      submittedBy: "李裁判",
      submittedAt: "11-25 17:31",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-25 17:31", who: "李裁判", text: "提交赛果 3 : 0（含 1 粒乌龙与 1 张直红），四1 晋级半决赛" },
      ],
    },
    m17: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d2", "四9", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d2", "四7", [1, 3, 4, 5, 8]),
      homeScore: 1,
      awayScore: 1,
      penaltyHome: 3,
      penaltyAway: 2,
      mvp: seedMvp("d2", "四9", 1),
      events: [
        { id: "ev-17-1", period: "上半场", minute: 8, team: "home", player: seedPlayer("d2", "四9", 7), type: "goal" },
        { id: "ev-17-2", period: "上半场", team: "home", type: "corner" },
        { id: "ev-17-3", period: "下半场", minute: 5, team: "away", player: seedPlayer("d2", "四7", 4), type: "yellow" },
        { id: "ev-17-4", period: "下半场", minute: 9, team: "away", player: seedPlayer("d2", "四7", 5), type: "goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-30 12:10",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-30 12:10", who: "张裁判", text: "提交半决赛赛果 1 : 1（点球 3 : 2），四9 晋级决赛" },
      ],
    },
    m18: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d2", "四4", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d2", "四1", [1, 2, 3, 4, 7]),
      homeScore: 1,
      awayScore: 2,
      mvp: seedMvp("d2", "四1", 7),
      events: [
        { id: "ev-18-1", period: "上半场", minute: 6, team: "away", player: seedPlayer("d2", "四1", 7), type: "goal" },
        { id: "ev-18-2", period: "上半场", minute: 11, team: "home", player: seedPlayer("d2", "四4", 7), type: "shot_miss" },
        { id: "ev-18-3", period: "下半场", minute: 3, team: "home", player: seedPlayer("d2", "四4", 5), type: "goal" },
        { id: "ev-18-4", period: "下半场", minute: 7, team: "away", player: seedPlayer("d2", "四1", 3), type: "yellow" },
        { id: "ev-18-5", period: "下半场", minute: 11, team: "away", player: seedPlayer("d2", "四1", 4), type: "goal" },
      ],
      submittedBy: "李裁判",
      submittedAt: "11-30 12:08",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-30 12:08", who: "李裁判", text: "提交半决赛赛果 1 : 2，四1 晋级决赛" },
      ],
    },

    /* ========= d3 五年级混合五人制（1/4决赛 首轮已完赛2场、保留 场4 m12 待录入体验淘汰赛录分/点球大战 · 半决赛已落位待打） ========= */
    m9: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d3", "五7", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d3", "五6", [1, 2, 3, 6, 8]),
      homeScore: 2,
      awayScore: 0,
      mvp: seedMvp("d3", "五7", 7),
      events: [
        { id: "ev-9-1", period: "上半场", minute: 7, team: "home", player: seedPlayer("d3", "五7", 7), type: "goal" },
        { id: "ev-9-2", period: "下半场", minute: 4, team: "away", player: seedPlayer("d3", "五6", 3), type: "yellow" },
        { id: "ev-9-3", period: "下半场", minute: 7, team: "home", player: seedPlayer("d3", "五7", 4), type: "penalty_goal" },
      ],
      submittedBy: "张裁判",
      submittedAt: "11-26 12:02",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-26 12:02", who: "张裁判", text: "提交赛果 2 : 0，五7 晋级半决赛" },
      ],
    },
    m11: {
      state: "FINISHED",
      checkedIn: true,
      resultType: "normal",
      homeJersey: "red",
      awayJersey: "blue",
      homeStarters: seedStarters("d3", "五1", [1, 2, 4, 5, 7]),
      awayStarters: seedStarters("d3", "五2", [1, 3, 4, 6, 8]),
      homeScore: 3,
      awayScore: 2,
      mvp: seedMvp("d3", "五1", 7),
      events: [
        { id: "ev-11-1", period: "上半场", minute: 4, team: "home", player: seedPlayer("d3", "五1", 7), type: "goal" },
        { id: "ev-11-2", period: "上半场", minute: 8, team: "away", player: seedPlayer("d3", "五2", 6), type: "goal" },
        { id: "ev-11-3", period: "上半场", minute: 10, team: "home", player: seedPlayer("d3", "五1", 2), type: "yellow" },
        { id: "ev-11-4", period: "下半场", minute: 2, team: "home", player: seedPlayer("d3", "五1", 7), type: "free_kick_goal" },
        { id: "ev-11-5", period: "下半场", minute: 6, team: "away", player: seedPlayer("d3", "五2", 8), type: "goal" },
        { id: "ev-11-6", period: "下半场", minute: 8, team: "home", player: seedPlayer("d3", "五1", 2), type: "yellow" },
        { id: "ev-11-6b", period: "下半场", minute: 8, team: "home", player: seedPlayer("d3", "五1", 2), type: "red", note: "两黄变一红（自动罚下）" },
        { id: "ev-11-7", period: "下半场", minute: 11, team: "home", player: seedPlayer("d3", "五1", 5), type: "goal" },
      ],
      submittedBy: "李裁判",
      submittedAt: "11-26 17:32",
      sheetImageNote: "记录单原图已归档",
      logs: [
        { time: "11-26 17:32", who: "李裁判", text: "提交赛果 3 : 2（五1 2号两黄变一红触发半决赛停赛预警），五1 晋级半决赛" },
      ],
    },
  },
  closedDisciplineIds: [],
  awardPlans: {},
  drawSlotOverrides: {},
  swappedHomeAwayMatchIds: [],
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

/**
 * 全端统一比赛名称格式：设项名 · 阶段名 · [小组] · 轮次 · 场N
 * 自动跳过空值与相邻重复段（如 round === stage 时不重复）。
 */
export function formatMatchDisplayName(
  match: Pick<MatchItem, "disciplineId" | "stage" | "group" | "round" | "code">,
  options?: {
    disciplineName?: string;
    includeDiscipline?: boolean;
    stageLabel?: string;
  }
): string {
  const includeDiscipline = options?.includeDiscipline ?? true;
  const resolvedDiscipline = includeDiscipline
    ? options?.disciplineName ??
      state.disciplines.find((d) => d.id === match.disciplineId)?.name ??
      match.disciplineId
    : undefined;
  const stagePart = options?.stageLabel ?? match.stage;
  const rawParts = [
    resolvedDiscipline,
    stagePart,
    match.group,
    match.round,
    `场${match.code}`,
  ];
  const parts: string[] = [];
  for (const raw of rawParts) {
    const val = raw?.trim();
    if (!val) continue;
    // 相邻重复（如 stage === round）或 stageLabel 已包含括号格式与 round 重复时跳过
    if (parts.length > 0) {
      const prev = parts[parts.length - 1];
      if (prev === val || (prev === stagePart && val === match.stage)) continue;
    }
    parts.push(val);
  }
  return parts.join(" · ");
}

/**
 * 全保留口径：已完赛场次中真实录入在 events 的个人进球均保留计入射手榜；
 * 赛前弃权因 events 为空自然计 0 球，系统判罚出的 0:3 不生成个人事件，不会误加到任何球员头上。
 */
export function shouldCountMatchPersonalGoals(
  _rec: Pick<MatchExecutionRecord, "resultType" | "forfeitScoreMode">
): boolean {
  return true;
}

export interface FifaForfeitEvaluation {
  mode: ForfeitScoreMode;
  homeScore: number;
  awayScore: number;
  scoreReason: string;
  statsNote: string;
}

/**
 * FIFA《纪律准则》第 14 条弃权判罚计算（方案 A）：
 * 仅当启用「实际分差更大以实际为准」、已有实际比赛进程，且未弃权方净胜球严格大于默认罚分差（如 > 3）时，保留实际比分；
 * 否则（未开赛、净胜 ≤ 3 如 2:3、或弃权方领先如 2:1）一律按设项罚分（默认 0:3）判负。
 */
export function evaluateFifaForfeit(params: {
  forfeitSide: "home" | "away";
  actualHome: number;
  actualAway: number;
  hasActualProgress: boolean;
  rule?: DisciplineRules["forfeitRule"];
}): FifaForfeitEvaluation {
  const defaultWinner = params.rule?.winnerScore ?? 3;
  const defaultLoser = params.rule?.loserScore ?? 0;
  const defaultGD = Math.max(1, defaultWinner - defaultLoser);
  const keepLarger = params.rule?.keepLargerActual ?? true;
  const actualWinnerGD =
    params.forfeitSide === "home"
      ? params.actualAway - params.actualHome
      : params.actualHome - params.actualAway;

  const keepActual =
    keepLarger && params.hasActualProgress && actualWinnerGD > defaultGD;

  const homeScore = keepActual
    ? params.actualHome
    : params.forfeitSide === "home"
      ? defaultLoser
      : defaultWinner;
  const awayScore = keepActual
    ? params.actualAway
    : params.forfeitSide === "away"
      ? defaultLoser
      : defaultWinner;

  let scoreReason: string;
  if (keepActual) {
    scoreReason = `保留实际比分 ${homeScore}:${awayScore}（分差已超 ${defaultGD} 球）`;
  } else if (!params.hasActualProgress) {
    scoreReason = `按弃权规则直接判 ${homeScore}:${awayScore}`;
  } else if (actualWinnerGD <= 0) {
    scoreReason = `原比分 ${params.actualHome}:${params.actualAway} 作废，改判 ${homeScore}:${awayScore}`;
  } else {
    scoreReason = `原比分 ${params.actualHome}:${params.actualAway}（分差不足），改判 ${homeScore}:${awayScore}`;
  }

  const statsNote = params.hasActualProgress
    ? "红黄牌与已录进球均保留统计"
    : "判罚球不计入射手榜";

  return {
    mode: keepActual ? "keep_actual" : "default_penalty",
    homeScore,
    awayScore,
    scoreReason,
    statsNote,
  };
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
  const swappedSet = new Set(state.swappedHomeAwayMatchIds);
  let list: MatchItem[] = initialMatches.map((m) => {
    const override = state.matchSchedules[m.id];
    const mappedHome = state.drawSlotOverrides[`${m.disciplineId}|${m.home}`] ?? m.home;
    const mappedAway = state.drawSlotOverrides[`${m.disciplineId}|${m.away}`] ?? m.away;
    const isSwapped = swappedSet.has(m.id);
    const finalHome = isSwapped ? mappedAway : mappedHome;
    const finalAway = isSwapped ? mappedHome : mappedAway;
    const resolved = !isPlaceholderTeamName(finalHome) && !isPlaceholderTeamName(finalAway);
    return {
      ...m,
      home: finalHome,
      away: finalAway,
      status: m.status === "locked" ? "locked" : resolved ? "scheduled" : m.status,
      ...(override
        ? {
            date: override.date,
            time: override.time,
            venue: override.venue,
          }
        : {}),
    };
  });

  // 多轮自动解析上游完赛结果到下游占位（场N胜者 / 场N负者 及分组全组完赛后的 X组第K）
  for (let pass = 0; pass < 5; pass += 1) {
    const resolveMap = new Map<string, string>();
    // 1. 单场胜/负者占位解析（过滤仍为占位符的下游传播，避免多轮串联误覆写）
    list.forEach((m) => {
      const rec = state.matchRecords[m.id];
      if (!rec || rec.state !== "FINISHED") return;
      const { winner, loser } = getMatchWinnerLoser(m, rec);
      if (winner && !isPlaceholderTeamName(winner)) {
        resolveMap.set(`${m.disciplineId}|场${m.code}胜者`, winner);
      }
      if (loser && !isPlaceholderTeamName(loser)) {
        resolveMap.set(`${m.disciplineId}|场${m.code}负者`, loser);
      }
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

/** 判断场次是否处于「待完赛」状态（已开赛/已录入草稿数据，尚未点击确认完赛） */
export function isMatchToFinish(rec: MatchExecutionRecord): boolean {
  if (rec.state === "FINISHED") return false;
  return (
    rec.events.length > 0 ||
    rec.homeScore !== undefined ||
    rec.awayScore !== undefined ||
    rec.resultType === "forfeit" ||
    Boolean(rec.mvp)
  );
}

/** 未完赛前实时保存场次草稿（驱动「待完赛」分栏，不影响积分/射手榜） */
export function saveMatchDraft(
  matchId: string,
  payload: Partial<
    Pick<
      MatchExecutionRecord,
      | "homeScore"
      | "awayScore"
      | "resultType"
      | "forfeitSide"
      | "events"
      | "mvp"
      | "homeStarters"
      | "awayStarters"
      | "penaltyHome"
      | "penaltyAway"
    >
  >
) {
  const prev = getMatchExecution(matchId);
  if (prev.state === "FINISHED") return;
  state = {
    ...state,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: {
        ...prev,
        ...payload,
        state: "NOT_STARTED",
      },
    },
  };
  emit();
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

/** 官方主客场对调（支持任意赛程与录入阶段，已录事件/比分/球衣/首发/弃权同步随队迁移） */
export function swapMatchHomeAway(
  matchId: string
): { ok: boolean; error?: string } {
  const currentMatch = getMergedMatches().find((m) => m.id === matchId);
  if (!currentMatch) {
    return { ok: false, error: "未找到比赛" };
  }
  if (
    currentMatch.status === "locked" ||
    currentMatch.home === "轮空" ||
    currentMatch.away === "轮空"
  ) {
    return { ok: false, error: "轮空场次无需对调" };
  }
  if (state.closedDisciplineIds.includes(currentMatch.disciplineId)) {
    return { ok: false, error: "该设项已结项，无法修改" };
  }

  const prev = getMatchExecution(matchId);
  const drawnSwapped = swapDrawAssignment(matchId);
  const alreadySwapped = state.swappedHomeAwayMatchIds.includes(matchId);
  const nextSwappedIds = drawnSwapped
    ? state.swappedHomeAwayMatchIds
    : alreadySwapped
      ? state.swappedHomeAwayMatchIds.filter((id) => id !== matchId)
      : [...state.swappedHomeAwayMatchIds, matchId];

  const prevHomeJersey = prev.homeJersey ?? "red";
  const prevAwayJersey = prev.awayJersey ?? "blue";
  const nextForfeitSide =
    prev.forfeitSide === "home"
      ? "away"
      : prev.forfeitSide === "away"
        ? "home"
        : undefined;
  const nextEvents = prev.events.map((ev) => ({
    ...ev,
    team: ev.team === "home" ? ("away" as const) : ("home" as const),
  }));
  const time = nowLabel();
  const nextLogs = [
    {
      time,
      who: "王老师（管理员）",
      text: `主客对调：${currentMatch.away}（主） vs ${currentMatch.home}（客）`,
    },
    ...prev.logs,
  ];

  state = {
    ...state,
    swappedHomeAwayMatchIds: nextSwappedIds,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: {
        ...prev,
        homeJersey: prevAwayJersey,
        awayJersey: prevHomeJersey,
        homeStarters: prev.awayStarters,
        awayStarters: prev.homeStarters,
        homeScore: prev.awayScore,
        awayScore: prev.homeScore,
        penaltyHome: prev.penaltyAway,
        penaltyAway: prev.penaltyHome,
        forfeitSide: nextForfeitSide,
        events: nextEvents,
        logs: nextLogs,
      },
    },
  };
  emit();
  return { ok: true };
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

function findFinishedDownstreamMatch(target: MatchItem): MatchItem | undefined {
  const refPrefix = `场${target.code}`;
  return initialMatches.find(
    (m) =>
      m.disciplineId === target.disciplineId &&
      m.id !== target.id &&
      (m.home.includes(refPrefix) || m.away.includes(refPrefix)) &&
      getMatchExecution(m.id).state === "FINISHED"
  );
}

export function submitMatchResult(
  matchId: string,
  payload: {
    resultType: "normal" | "forfeit";
    forfeitSide?: "home" | "away";
    forfeitScoreMode?: ForfeitScoreMode;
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
): { ok: boolean; error?: string } {
  const prev = getMatchExecution(matchId);
  if (
    !Number.isFinite(payload.homeScore) ||
    !Number.isFinite(payload.awayScore) ||
    payload.homeScore < 0 ||
    payload.awayScore < 0
  ) {
    return { ok: false, error: "比分无效，请输入非负整数" };
  }
  const target = getMergedMatches().find((m) => m.id === matchId);
  const nextRecord: MatchExecutionRecord = {
    ...prev,
    state: "FINISHED",
    resultType: payload.resultType,
    forfeitSide: payload.resultType === "forfeit" ? payload.forfeitSide : undefined,
    forfeitScoreMode:
      payload.resultType === "forfeit"
        ? payload.forfeitScoreMode ?? "default_penalty"
        : undefined,
    homeJersey: payload.homeJersey ?? prev.homeJersey ?? "red",
    awayJersey: payload.awayJersey ?? prev.awayJersey ?? "blue",
    homeStarters: payload.homeStarters ?? prev.homeStarters,
    awayStarters: payload.awayStarters ?? prev.awayStarters,
    homeScore: payload.homeScore,
    awayScore: payload.awayScore,
    penaltyHome: payload.penaltyHome,
    penaltyAway: payload.penaltyAway,
    mvp: payload.mvp,
    events: payload.events,
    submittedBy: "王老师（管理员）",
    submittedAt: nowLabel(),
    sheetImageNote: payload.sheetImageNote ?? prev.sheetImageNote ?? "记录单原图已归档",
    logs: prev.logs,
  };

  if (prev.state === "FINISHED" && target) {
    if (state.closedDisciplineIds.includes(target.disciplineId)) {
      return { ok: false, error: "该设项已结项封榜，禁止修改已完赛成绩" };
    }
    const prevOutcome = getMatchWinnerLoser(target, prev);
    const nextOutcome = getMatchWinnerLoser(target, nextRecord);
    if (
      prevOutcome.winner !== nextOutcome.winner ||
      prevOutcome.loser !== nextOutcome.loser
    ) {
      const finishedDownstream = findFinishedDownstreamMatch(target);
      if (finishedDownstream) {
        return {
          ok: false,
          error: `修改胜负结果与下游已完赛场次（场${finishedDownstream.code}）晋级关系矛盾，请先处理下游场次`,
        };
      }
    }
  }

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

  nextRecord.submittedAt = time;
  nextRecord.logs = [{ time, who: "王老师（管理员）", text: logText }, ...prev.logs];

  state = {
    ...state,
    matchRecords: {
      ...state.matchRecords,
      [matchId]: nextRecord,
    },
  };
  emit();
  return { ok: true };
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

  const finishedDownstream = findFinishedDownstreamMatch(target);
  if (finishedDownstream) {
    return {
      ok: false,
      error: `下游场次（场${finishedDownstream.code}）已完赛，无法清空本场赛果`,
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
        forfeitScoreMode: undefined,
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

export function getDisciplineAwardPlan(disciplineId: string): DisciplineAwardPlan | undefined {
  return state.awardPlans[disciplineId];
}

export function saveDisciplineAwardPlan(
  disciplineId: string,
  plan: DisciplineAwardPlan,
  mode: "draft" | "publish" | "revise"
): { ok: boolean; unfinishedCount?: number; plan?: DisciplineAwardPlan } {
  const time = nowLabel();
  if (mode === "publish") {
    const dMatches = getMergedMatches().filter(
      (m) => m.disciplineId === disciplineId && m.status !== "locked"
    );
    const unfinishedCount = dMatches.filter((m) => getMatchExecution(m.id).state !== "FINISHED").length;
    if (unfinishedCount > 0) {
      return { ok: false, unfinishedCount };
    }
  }

  const prev = state.awardPlans[disciplineId];
  const nextVersion =
    mode === "draft"
      ? prev?.version ?? plan.version ?? 0
      : mode === "publish"
      ? Math.max(1, prev?.version ?? 0)
      : Math.max(1, prev?.version ?? plan.version ?? 1) + 1;

  const logText =
    mode === "draft"
      ? "保存表彰草稿"
      : mode === "publish"
      ? `正式发布表彰（v${nextVersion}）并同步展示站`
      : `修订已发布表彰，生成 v${nextVersion} 并留痕`;

  const nextPlan: DisciplineAwardPlan = {
    ...plan,
    disciplineId,
    status: mode === "draft" ? prev?.status ?? "draft" : "published",
    version: nextVersion,
    updatedAt: time,
    publishedAt: mode === "draft" ? prev?.publishedAt : time,
    logs: [
      { time, who: "王老师（管理员）", text: logText },
      ...(prev?.logs ?? plan.logs ?? []),
    ].slice(0, 12),
  };

  const nextClosed =
    mode === "publish" || mode === "revise"
      ? state.closedDisciplineIds.includes(disciplineId)
        ? state.closedDisciplineIds
        : [...state.closedDisciplineIds, disciplineId]
      : state.closedDisciplineIds;

  state = {
    ...state,
    awardPlans: {
      ...state.awardPlans,
      [disciplineId]: nextPlan,
    },
    closedDisciplineIds: nextClosed,
  };
  emit();
  return { ok: true, plan: nextPlan };
}

export function simulateDisciplineFinish(disciplineId: string): { finishedAdded: number } {
  const discEntries = state.entries.filter((e) => e.disciplineId === disciplineId);
  const nextDrawOverrides = { ...state.drawSlotOverrides };
  // 若存在未抽签的「签位 N」占位，按设项参赛队顺序填充演示落位
  discEntries.forEach((e, idx) => {
    const key = `${disciplineId}|签位 ${idx + 1}`;
    if (!nextDrawOverrides[key]) {
      nextDrawOverrides[key] = e.shortName;
    }
  });
  state = { ...state, drawSlotOverrides: nextDrawOverrides };

  const nextRecords = { ...state.matchRecords };
  let finishedAdded = 0;
  const pickScorer = (shortName: string, offset: number): string => {
    const entry = discEntries.find((e) => e.shortName === shortName);
    if (!entry) return `${7 + offset}号 队员`;
    const validRoster = rosterOf(entry).filter((s) => s.status !== "已驳回");
    const preferred = validRoster.filter((s) => s.position === "前锋" || s.position === "中场");
    const pool = preferred.length > 0 ? preferred : validRoster;
    const chosen = pool[offset % Math.max(1, pool.length)] ?? validRoster[0];
    return chosen ? `${chosen.number}号 ${chosen.name}` : "7号 队员";
  };

  // 多轮遍历以便小组赛/淘汰赛占位逐级回填后继续模拟完赛
  for (let pass = 0; pass < 5; pass += 1) {
    const currentMatches = getMergedMatches().filter(
      (m) => m.disciplineId === disciplineId && m.status !== "locked"
    );
    let addedThisPass = 0;

    currentMatches.forEach((m, idx) => {
      const existing = nextRecords[m.id];
      if (existing?.state === "FINISHED") return;
      if (isPlaceholderTeamName(m.home) || isPlaceholderTeamName(m.away)) return;

      const isGroupOrLeague = m.stage.includes("小组") || m.stage.includes("循环");
      // 生成有区分度且避免全零的比分，淘汰赛确保分出胜负
      const scorePairs: [number, number][] = isGroupOrLeague
        ? [
            [2, 1],
            [1, 1],
            [3, 1],
            [2, 0],
            [1, 0],
          ]
        : [
            [2, 1],
            [3, 1],
            [2, 0],
            [1, 0],
          ];
      const [hs, as] = scorePairs[(idx + pass) % scorePairs.length];
      const events: MatchEventItem[] = [];
      for (let i = 0; i < hs; i += 1) {
        events.push({
          id: `sim-${m.id}-h-${i}`,
          period: i === 0 ? "上半场" : "下半场",
          minute: i === 0 ? 5 : 2 + (i - 1) * 4,
          second: 0,
          team: "home",
          // 刻意集中在前 2 名进攻队员，便于演示榜首与并列效果
          player: pickScorer(m.home, i % 2),
          type: i === 2 ? "free_kick_goal" : "goal",
        });
      }
      for (let i = 0; i < as; i += 1) {
        events.push({
          id: `sim-${m.id}-a-${i}`,
          period: "下半场",
          minute: 4 + i * 4,
          second: 0,
          team: "away",
          player: pickScorer(m.away, i % 2),
          type: "goal",
        });
      }

      const winnerTeam = hs >= as ? m.home : m.away;
      const mvpPlayer = pickScorer(winnerTeam, idx % 2);
      nextRecords[m.id] = {
        state: "FINISHED",
        checkedIn: true,
        resultType: "normal",
        homeJersey: "red",
        awayJersey: "blue",
        homeScore: hs,
        awayScore: as,
        mvp: `${winnerTeam} · ${mvpPlayer}`,
        events,
        submittedBy: "张裁判",
        submittedAt: nowLabel(),
        sheetImageNote: "演示一键完赛自动生成记录",
        logs: [{ time: nowLabel(), who: "王老师（管理员）", text: `演示一键完赛（${hs}:${as}）` }],
      };
      addedThisPass += 1;
      finishedAdded += 1;
    });

    state = { ...state, matchRecords: nextRecords };
    if (addedThisPass === 0) break;
  }

  emit();
  return { finishedAdded };
}

export type TeamStatMode = "attack" | "defense" | "discipline";

export interface TeamStatRow {
  team: string;
  played: number;
  gf: number;
  ga: number;
  gd: number;
  cleanSheets: number;
  shots: number;
  corners: number;
  fouls: number;
  yellow: number;
  red: number;
  fairPlayPenalty: number;
  goalsPerMatch: number;
  concededPerMatch: number;
  redPerMatch: number;
  yellowPerMatch: number;
  foulsPerMatch: number;
  qualified: boolean;
}

export interface DisciplineTeamStatsBundle {
  rows: TeamStatRow[];
  hasPlayedMatches: boolean;
  hasShots: boolean;
  hasCorners: boolean;
  hasFouls: boolean;
  maxPlayed: number;
  minQualifiedMatches: number;
}

export function computeDisciplineTeamStats(
  disciplineId: string,
  matchesList: MatchItem[]
): DisciplineTeamStatsBundle {
  const teamMap = new Map<
    string,
    Omit<
      TeamStatRow,
      | "gd"
      | "fairPlayPenalty"
      | "goalsPerMatch"
      | "concededPerMatch"
      | "redPerMatch"
      | "yellowPerMatch"
      | "foulsPerMatch"
      | "qualified"
    >
  >();
  const ensureTeam = (team: string) => {
    if (!team || isPlaceholderTeamName(team) || team === "轮空") return undefined;
    let row = teamMap.get(team);
    if (!row) {
      row = {
        team,
        played: 0,
        gf: 0,
        ga: 0,
        cleanSheets: 0,
        shots: 0,
        corners: 0,
        fouls: 0,
        yellow: 0,
        red: 0,
      };
      teamMap.set(team, row);
    }
    return row;
  };

  state.entries
    .filter((e) => e.disciplineId === disciplineId)
    .forEach((e) => {
      ensureTeam(e.shortName);
    });

  let hasPlayedMatches = false;
  let hasShotMiss = false;
  let hasCorners = false;
  let hasFouls = false;

  matchesList.forEach((m) => {
    if (m.disciplineId !== disciplineId || m.status === "locked") return;
    const rec = getMatchExecution(m.id);
    if (rec.state !== "FINISHED") return;
    hasPlayedMatches = true;
    const hs = rec.homeScore ?? 0;
    const as = rec.awayScore ?? 0;
    const ht = ensureTeam(m.home);
    const at = ensureTeam(m.away);
    if (ht) {
      ht.played += 1;
      ht.gf += hs;
      ht.ga += as;
      if (as === 0) ht.cleanSheets += 1;
    }
    if (at) {
      at.played += 1;
      at.gf += as;
      at.ga += hs;
      if (hs === 0) at.cleanSheets += 1;
    }

    const homeCards = summarizeMatchPlayerCards(rec.events, "home");
    const awayCards = summarizeMatchPlayerCards(rec.events, "away");
    if (ht) {
      ht.yellow += homeCards.teamYellow;
      ht.red += homeCards.teamRed;
    }
    if (at) {
      at.yellow += awayCards.teamYellow;
      at.red += awayCards.teamRed;
    }

    rec.events.forEach((ev) => {
      const targetTeam = ev.team === "home" ? m.home : m.away;
      const ts = ensureTeam(targetTeam);
      if (isPersonalGoalEvent(ev)) {
        if (ts) ts.shots += 1;
      } else if (ev.type === "shot_miss" || ev.type === "penalty_miss") {
        hasShotMiss = true;
        if (ts) ts.shots += 1;
      } else if (ev.type === "corner") {
        hasCorners = true;
        if (ts) ts.corners += 1;
      } else if (ev.type === "foul") {
        hasFouls = true;
        if (ts) ts.fouls += 1;
      }
    });
  });

  const rawRows = Array.from(teamMap.values());
  const maxPlayed = rawRows.reduce((max, r) => Math.max(max, r.played), 0);
  // 负向榜最低入围门槛：最高已赛场次 ≥ 2 时至少需达一半且 ≥ 2 场，防一轮游抢榜首
  const minQualifiedMatches = maxPlayed >= 2 ? Math.max(2, Math.ceil(maxPlayed / 2)) : 1;

  const rows: TeamStatRow[] = rawRows.map((r) => ({
    ...r,
    gd: r.gf - r.ga,
    fairPlayPenalty: r.yellow + r.red * 3,
    goalsPerMatch: r.played > 0 ? r.gf / r.played : 0,
    concededPerMatch: r.played > 0 ? r.ga / r.played : 0,
    redPerMatch: r.played > 0 ? r.red / r.played : 0,
    yellowPerMatch: r.played > 0 ? r.yellow / r.played : 0,
    foulsPerMatch: r.played > 0 ? r.fouls / r.played : 0,
    qualified: r.played >= minQualifiedMatches,
  }));

  return {
    rows,
    hasPlayedMatches,
    hasShots: hasShotMiss,
    hasCorners,
    hasFouls,
    maxPlayed,
    minQualifiedMatches,
  };
}

export function sortTeamStatsByMode(rows: TeamStatRow[], mode: TeamStatMode): TeamStatRow[] {
  const list = [...rows];
  return list.sort((a, b) => {
    const aUnplayed = a.played > 0 ? 0 : 1;
    const bUnplayed = b.played > 0 ? 0 : 1;
    if (mode === "attack") {
      if (aUnplayed !== bUnplayed) return aUnplayed - bUnplayed;
      return (
        b.gf - a.gf ||
        b.goalsPerMatch - a.goalsPerMatch ||
        b.shots - a.shots ||
        b.corners - a.corners ||
        b.gd - a.gd
      );
    }
    // 负向榜单（防守/纪律）：达标球队优先于未达门槛球队，均按场均值升序，同均值时多赛队优先
    const aUnqualified = a.qualified ? 0 : 1;
    const bUnqualified = b.qualified ? 0 : 1;
    if (aUnqualified !== bUnqualified) return aUnqualified - bUnqualified;
    if (aUnplayed !== bUnplayed) return aUnplayed - bUnplayed;

    if (mode === "defense") {
      return (
        a.concededPerMatch - b.concededPerMatch ||
        b.cleanSheets - a.cleanSheets ||
        b.played - a.played ||
        a.ga - b.ga ||
        b.gf - a.gf
      );
    }
    return (
      a.redPerMatch - b.redPerMatch ||
      a.yellowPerMatch - b.yellowPerMatch ||
      a.foulsPerMatch - b.foulsPerMatch ||
      b.played - a.played
    );
  });
}

function summarizeMatchPlayerCards(
  events: MatchEventItem[],
  teamSide: "home" | "away"
): {
  teamYellow: number;
  teamRed: number;
  byPlayer: Map<string, { yellow: number; red: number }>;
} {
  const rawMap = new Map<string, { rawYellow: number; redCount: number; hasTwoYellowRed: boolean }>();
  events.forEach((ev) => {
    if (ev.team !== teamSide) return;
    if (ev.type !== "yellow" && ev.type !== "red") return;
    const key = ev.player?.trim() || "__team__";
    const cur = rawMap.get(key) ?? { rawYellow: 0, redCount: 0, hasTwoYellowRed: false };
    if (ev.type === "yellow") cur.rawYellow += 1;
    if (ev.type === "red") {
      cur.redCount += 1;
      if (ev.note?.includes("两黄变一红")) cur.hasTwoYellowRed = true;
    }
    rawMap.set(key, cur);
  });

  const byPlayer = new Map<string, { yellow: number; red: number }>();
  let teamYellow = 0;
  let teamRed = 0;
  rawMap.forEach((val, key) => {
    const isTwoYellowRed =
      key !== "__team__" && val.redCount > 0 && (val.rawYellow >= 2 || val.hasTwoYellowRed);
    const effectiveYellow = isTwoYellowRed ? Math.max(0, val.rawYellow - 2) : val.rawYellow;
    const effectiveRed = val.redCount;
    teamYellow += effectiveYellow;
    teamRed += effectiveRed;
    if (key !== "__team__") {
      byPlayer.set(key, { yellow: effectiveYellow, red: effectiveRed });
    }
  });
  return { teamYellow, teamRed, byPlayer };
}

export interface DisciplineCardStatItem {
  player: string;
  team: string;
  yellow: number;
  red: number;
  effectiveYellows: number;
  pendingBanMatches: number;
  suspended: boolean;
  /** 当前停赛触发原因（如 "红牌" / "累计2黄"），仅 suspended 为 true 时有值 */
  banReason?: string;
  nearBan: boolean;
  bypassedCount: number;
}

export function computeDisciplineCardStats(
  disciplineId: string,
  matchesList: MatchItem[]
): {
  items: DisciplineCardStatItem[];
  totalYellow: number;
  totalRed: number;
} {
  const disc = state.disciplines.find((d) => d.id === disciplineId);
  const susp = disc?.rules.suspensionRule ?? {
    yellowCardThreshold: 2,
    yellowBanMatches: 1,
    redBanMatches: 1,
    resetYellowAcrossStage: true,
  };
  const stageSeqMap = new Map<string, number>();
  initialStages
    .filter((s) => s.disciplineId === disciplineId)
    .forEach((s) => stageSeqMap.set(s.id, s.seq));

  const finishedMatches = matchesList
    .filter(
      (m) =>
        m.disciplineId === disciplineId &&
        m.status !== "locked" &&
        getMatchExecution(m.id).state === "FINISHED"
    )
    .sort((a, b) => {
      const sa = stageSeqMap.get(a.stageId) ?? 1;
      const sb = stageSeqMap.get(b.stageId) ?? 1;
      if (sa !== sb) return sa - sb;
      const da = a.date ?? "99-99";
      const db = b.date ?? "99-99";
      if (da !== db) return da.localeCompare(db);
      const ta = a.time ?? "99:99";
      const tb = b.time ?? "99:99";
      if (ta !== tb) return ta.localeCompare(tb);
      return Number(a.code) - Number(b.code);
    });

  interface Tracker {
    player: string;
    team: string;
    yellow: number;
    red: number;
    effectiveYellows: number;
    pendingBanMatches: number;
    banReason?: string;
    bypassedCount: number;
    lastStageSeq?: number;
  }

  const trackers = new Map<string, Tracker>();
  let totalYellow = 0;
  let totalRed = 0;

  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    const stageSeq = stageSeqMap.get(m.stageId) ?? 1;

    (["home", "away"] as const).forEach((side) => {
      const teamName = side === "home" ? m.home : m.away;
      if (!teamName || isPlaceholderTeamName(teamName) || teamName === "轮空") return;

      const starters = side === "home" ? rec.homeStarters : rec.awayStarters;
      const appeared = new Set<string>(starters ?? []);
      rec.events.forEach((ev) => {
        if (ev.team !== side) return;
        if (ev.player) appeared.add(ev.player);
        if (ev.playerIn) appeared.add(ev.playerIn);
      });

      // 1. 先跨阶段黄牌清零 & 对本队已有待执行停赛进行本场核销
      trackers.forEach((t) => {
        if (t.team !== teamName) return;
        if (susp.resetYellowAcrossStage && t.lastStageSeq !== undefined && stageSeq > t.lastStageSeq) {
          t.effectiveYellows = 0;
        }
        if (t.pendingBanMatches > 0) {
          t.pendingBanMatches = Math.max(0, t.pendingBanMatches - 1);
          if (t.pendingBanMatches === 0) {
            t.banReason = undefined;
          }
          if (appeared.has(t.player)) {
            t.bypassedCount += 1;
          }
        }
        t.lastStageSeq = stageSeq;
      });

      // 2. 累加本场罚牌（两黄变一红按 1 红计、不重复计黄）
      const cardSummary = summarizeMatchPlayerCards(rec.events, side);
      totalYellow += cardSummary.teamYellow;
      totalRed += cardSummary.teamRed;

      cardSummary.byPlayer.forEach((pCards, playerName) => {
        const key = `${teamName}|${playerName}`;
        let tracker = trackers.get(key);
        if (!tracker) {
          tracker = {
            player: playerName,
            team: teamName,
            yellow: 0,
            red: 0,
            effectiveYellows: 0,
            pendingBanMatches: 0,
            bypassedCount: 0,
            lastStageSeq: stageSeq,
          };
          trackers.set(key, tracker);
        }
        tracker.lastStageSeq = stageSeq;
        tracker.yellow += pCards.yellow;
        tracker.red += pCards.red;

        if (pCards.red > 0) {
          tracker.pendingBanMatches += pCards.red * susp.redBanMatches;
          tracker.banReason = "红牌";
        }
        if (pCards.yellow > 0) {
          tracker.effectiveYellows += pCards.yellow;
          while (
            susp.yellowCardThreshold > 0 &&
            tracker.effectiveYellows >= susp.yellowCardThreshold
          ) {
            tracker.pendingBanMatches += susp.yellowBanMatches;
            tracker.effectiveYellows -= susp.yellowCardThreshold;
            if (!tracker.banReason) {
              tracker.banReason = `累计${susp.yellowCardThreshold}黄`;
            }
          }
        }
      });
    });
  });

  const items: DisciplineCardStatItem[] = Array.from(trackers.values())
    .filter((t) => t.yellow > 0 || t.red > 0)
    .map((t) => {
      const suspended = t.pendingBanMatches > 0;
      const nearBan =
        !suspended &&
        susp.yellowCardThreshold > 1 &&
        t.effectiveYellows === susp.yellowCardThreshold - 1;
      return {
        player: t.player,
        team: t.team,
        yellow: t.yellow,
        red: t.red,
        effectiveYellows: t.effectiveYellows,
        pendingBanMatches: t.pendingBanMatches,
        suspended,
        banReason: suspended ? t.banReason : undefined,
        nearBan,
        bypassedCount: t.bypassedCount,
      };
    })
    .sort(
      (a, b) =>
        Number(b.suspended) - Number(a.suspended) ||
        b.pendingBanMatches - a.pendingBanMatches ||
        b.red * 3 + b.yellow - (a.red * 3 + a.yellow)
    );

  return { items, totalYellow, totalRed };
}

export interface DisciplineScorerItem {
  rank: number;
  player: string;
  team: string;
  goals: number;
  penaltyGoals: number;
  freeKickGoals: number;
  matchesPlayed: number;
}

export function computeDisciplineScorers(
  disciplineId: string,
  matchesList: MatchItem[]
): DisciplineScorerItem[] {
  const map = new Map<
    string,
    {
      player: string;
      team: string;
      goals: number;
      penaltyGoals: number;
      freeKickGoals: number;
      matchIds: Set<string>;
    }
  >();

  const finishedMatches = matchesList.filter((m) => {
    if (m.disciplineId !== disciplineId || m.status === "locked") return false;
    const rec = getMatchExecution(m.id);
    return rec.state === "FINISHED" && shouldCountMatchPersonalGoals(rec);
  });

  // 先统计个人进球，再回扫各场首发/上场补齐准确出场场次
  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    rec.events.forEach((ev) => {
      if (!isPersonalGoalEvent(ev) || !ev.player) return;
      const teamName = ev.team === "home" ? m.home : m.away;
      if (!teamName || isPlaceholderTeamName(teamName)) return;
      const key = `${teamName}|${ev.player}`;
      const cur = map.get(key) ?? {
        player: ev.player,
        team: teamName,
        goals: 0,
        penaltyGoals: 0,
        freeKickGoals: 0,
        matchIds: new Set<string>(),
      };
      cur.goals += 1;
      if (ev.type === "penalty_goal") cur.penaltyGoals += 1;
      if (ev.type === "free_kick_goal") cur.freeKickGoals += 1;
      cur.matchIds.add(m.id);
      map.set(key, cur);
    });
  });

  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    (["home", "away"] as const).forEach((side) => {
      const teamName = side === "home" ? m.home : m.away;
      const appeared = new Set<string>((side === "home" ? rec.homeStarters : rec.awayStarters) ?? []);
      rec.events.forEach((ev) => {
        if (ev.team !== side) return;
        if (ev.player) appeared.add(ev.player);
        if (ev.playerIn) appeared.add(ev.playerIn);
      });
      appeared.forEach((playerName) => {
        const entry = map.get(`${teamName}|${playerName}`);
        if (entry) entry.matchIds.add(m.id);
      });
    });
  });

  const sorted = Array.from(map.values())
    .map((x) => ({
      player: x.player,
      team: x.team,
      goals: x.goals,
      penaltyGoals: x.penaltyGoals,
      freeKickGoals: x.freeKickGoals,
      matchesPlayed: Math.max(1, x.matchIds.size),
    }))
    .sort(
      (a, b) =>
        b.goals - a.goals ||
        a.penaltyGoals - b.penaltyGoals ||
        a.matchesPlayed - b.matchesPlayed ||
        a.team.localeCompare(b.team)
    );

  let currentRank = 1;
  return sorted.map((item, idx) => {
    if (idx > 0) {
      const prev = sorted[idx - 1];
      const tied =
        prev.goals === item.goals &&
        prev.penaltyGoals === item.penaltyGoals &&
        prev.matchesPlayed === item.matchesPlayed;
      if (!tied) currentRank = idx + 1;
    }
    return { ...item, rank: currentRank };
  });
}

export interface DisciplineMvpItem {
  rank: number;
  player: string;
  team?: string;
  count: number;
  matchesPlayed: number;
  goals: number;
}

export function computeDisciplineMvps(
  disciplineId: string,
  matchesList: MatchItem[]
): DisciplineMvpItem[] {
  const mvpMap = new Map<
    string,
    { player: string; team?: string; count: number; matchIds: Set<string>; goals: number }
  >();
  const playerTeamGuess = new Map<string, string>();

  const finishedMatches = matchesList.filter(
    (m) =>
      m.disciplineId === disciplineId &&
      m.status !== "locked" &&
      getMatchExecution(m.id).state === "FINISHED"
  );

  // 1. 汇总单场最佳当选次数（按 球队|球员 维度防重名错并）
  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    rec.events.forEach((ev) => {
      if (!ev.player) return;
      const sideTeam = ev.team === "home" ? m.home : m.away;
      if (!isPlaceholderTeamName(sideTeam)) playerTeamGuess.set(ev.player, sideTeam);
    });
    if (rec.mvp) {
      const parts = rec.mvp.split(" · ");
      const parsedTeam = parts.length > 1 ? parts[0] : undefined;
      const parsedPlayer = parts.length > 1 ? parts.slice(1).join(" · ") : rec.mvp;
      const key = `${parsedTeam ?? ""}|${parsedPlayer}`;
      const cur = mvpMap.get(key) ?? {
        player: parsedPlayer,
        team: parsedTeam,
        count: 0,
        matchIds: new Set<string>(),
        goals: 0,
      };
      cur.count += 1;
      cur.matchIds.add(m.id);
      mvpMap.set(key, cur);
    }
  });

  // 2. 补齐入榜球员的真实出场场次与个人进球数（作为辅助数据展示与金球奖参考，不参与反超排名）
  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    const countPersonalGoals = shouldCountMatchPersonalGoals(rec);

    (["home", "away"] as const).forEach((side) => {
      const teamName = side === "home" ? m.home : m.away;
      if (!teamName || isPlaceholderTeamName(teamName)) return;

      const appeared = new Set<string>(
        (side === "home" ? rec.homeStarters : rec.awayStarters) ?? []
      );
      rec.events.forEach((ev) => {
        if (ev.team !== side) return;
        if (ev.player) appeared.add(ev.player);
        if (ev.playerIn) appeared.add(ev.playerIn);
        if (countPersonalGoals && isPersonalGoalEvent(ev) && ev.player) {
          const entry = mvpMap.get(`${teamName}|${ev.player}`) ?? mvpMap.get(`|${ev.player}`);
          if (entry) entry.goals += 1;
        }
      });

      appeared.forEach((playerName) => {
        const entry = mvpMap.get(`${teamName}|${playerName}`) ?? mvpMap.get(`|${playerName}`);
        if (entry) entry.matchIds.add(m.id);
      });
    });
  });

  const sorted = Array.from(mvpMap.values())
    .map((x) => ({
      player: x.player,
      team: x.team ?? playerTeamGuess.get(x.player),
      count: x.count,
      matchesPlayed: Math.max(x.count, x.matchIds.size),
      goals: x.goals,
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        b.goals - a.goals ||
        b.matchesPlayed - a.matchesPlayed ||
        (a.team ?? "").localeCompare(b.team ?? "")
    );

  // 严格按累计 MVP 次数保留并列排名，不因出场/进球拆散并列名次
  let currentRank = 1;
  return sorted.map((item, idx) => {
    if (idx > 0 && item.count !== sorted[idx - 1].count) {
      currentRank = idx + 1;
    }
    return { ...item, rank: currentRank };
  });
}

export interface KnockoutPodiumSlot {
  key: "champion" | "runnerUp" | "third" | "fourth";
  rankLabel: string;
  teams: string[];
  settled: boolean;
  placeholder: string;
  sourceMatch?: MatchItem;
  linkKind: "win" | "lose";
  scoreHint?: string;
}

export function computeKnockoutPodiumSlots(matches: MatchItem[]): KnockoutPodiumSlot[] {
  const finalMatch = matches.find((m) => m.round === "决赛");
  if (!finalMatch) return [];

  const thirdMatch = matches.find((m) => m.round === "季军赛");
  const semiMatches = matches.filter((m) => m.round === "半决赛");

  const finalRec = getMatchExecution(finalMatch.id);
  const finalDone = finalRec.state === "FINISHED";
  const finalRes = finalDone ? getMatchWinnerLoser(finalMatch, finalRec) : {};
  const finalScore =
    finalDone && finalRec.homeScore !== undefined && finalRec.awayScore !== undefined
      ? finalRec.penaltyHome !== undefined
        ? `决赛 ${finalRec.homeScore}:${finalRec.awayScore} (点${finalRec.penaltyHome}:${finalRec.penaltyAway})`
        : `决赛 ${finalRec.homeScore}:${finalRec.awayScore}`
      : undefined;

  const slots: KnockoutPodiumSlot[] = [
    {
      key: "champion",
      rankLabel: "冠军",
      teams: finalRes.winner ? [finalRes.winner] : [],
      settled: Boolean(finalRes.winner),
      placeholder: `场${finalMatch.code} 胜者`,
      sourceMatch: finalMatch,
      linkKind: "win",
      scoreHint: finalScore,
    },
    {
      key: "runnerUp",
      rankLabel: "亚军",
      teams: finalRes.loser ? [finalRes.loser] : [],
      settled: Boolean(finalRes.loser),
      placeholder: `场${finalMatch.code} 负者`,
      sourceMatch: finalMatch,
      linkKind: "lose",
      scoreHint: finalScore,
    },
  ];

  if (thirdMatch) {
    const thirdRec = getMatchExecution(thirdMatch.id);
    const thirdDone = thirdRec.state === "FINISHED";
    const thirdRes = thirdDone ? getMatchWinnerLoser(thirdMatch, thirdRec) : {};
    const thirdScore =
      thirdDone && thirdRec.homeScore !== undefined && thirdRec.awayScore !== undefined
        ? thirdRec.penaltyHome !== undefined
          ? `季军赛 ${thirdRec.homeScore}:${thirdRec.awayScore} (点${thirdRec.penaltyHome}:${thirdRec.penaltyAway})`
          : `季军赛 ${thirdRec.homeScore}:${thirdRec.awayScore}`
        : undefined;
    slots.push(
      {
        key: "third",
        rankLabel: "季军",
        teams: thirdRes.winner ? [thirdRes.winner] : [],
        settled: Boolean(thirdRes.winner),
        placeholder: `场${thirdMatch.code} 胜者`,
        sourceMatch: thirdMatch,
        linkKind: "win",
        scoreHint: thirdScore,
      },
      {
        key: "fourth",
        rankLabel: "殿军",
        teams: thirdRes.loser ? [thirdRes.loser] : [],
        settled: Boolean(thirdRes.loser),
        placeholder: `场${thirdMatch.code} 负者`,
        sourceMatch: thirdMatch,
        linkKind: "lose",
        scoreHint: thirdScore,
      }
    );
  } else {
    const semiLosers = semiMatches
      .map((sm) => {
        const sr = getMatchExecution(sm.id);
        return sr.state === "FINISHED" ? getMatchWinnerLoser(sm, sr).loser : undefined;
      })
      .filter((x): x is string => Boolean(x));
    slots.push({
      key: "third",
      rankLabel: "季军（并列）",
      teams: semiLosers,
      settled: semiMatches.length > 0 && semiLosers.length === semiMatches.length,
      placeholder: "半决赛负者并列",
      sourceMatch: semiMatches[0],
      linkKind: "lose",
    });
  }

  return slots;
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
