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

export function getMergedMatches(): MatchItem[] {
  return initialMatches.map((m) => {
    const override = state.matchSchedules[m.id];
    if (!override) return m;
    return {
      ...m,
      date: override.date,
      time: override.time,
      venue: override.venue,
    };
  });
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
