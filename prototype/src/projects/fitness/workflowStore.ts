import * as React from "react";
import type { AggregateMethod } from "./sportLibraryStore";

export type GenderCode = "M" | "F";

export interface RosterStudent {
  id: string;
  name: string;
  studentNo: string;
  gender: GenderCode;
  insured: boolean;
  consentSigned: boolean;
}

export interface WorkflowTeam {
  id: string;
  tournamentId: string;
  unitId: string;
  name: string;
  shortName: string;
  coachName: string;
  approved: boolean;
  status: "pending" | "approved" | "rejected";
  students: RosterStudent[];
}

export interface SamplingRule {
  enabled: boolean; // false = 全员上场；true = 每场抽样上场
  sampleSize: number; // 每班上场人数
  balanceGender: boolean; // 男女各半
}

export type StageFormat =
  | "RANKING_ROUND"
  | "GROUP_ROUND_ROBIN"
  | "SINGLE_ROUND_ROBIN"
  | "KNOCKOUT";

export interface StageGroupAssignment {
  groupLabel: string; // e.g. "A组" | "B组"
  teamIds: string[];
}

export interface WorkflowStage {
  id: string;
  tournamentId: string;
  unitId: string;
  order: number;
  name: string;
  format: StageFormat;
  groups: StageGroupAssignment[];
  advanceCountPerGroup: number;
  samplingRule: SamplingRule;
  /** 进入本阶段前是否清零上一阶段未停赛累计黄牌（已触发的停赛仍顺延执行） */
  clearPendingYellowCardsOnEntry?: boolean;
}

export interface WorkflowVenue {
  id: string;
  name: string;
  area: string;
  capacityLabel: string;
}

export interface WorkflowTimeSlot {
  id: string;
  label: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface PlayerMatchScore {
  studentId: string;
  studentName: string;
  gender: GenderCode;
  score: number | null;
}

export type MatchStatus = "scheduled" | "unscheduled" | "finished";

export interface WorkflowMatch {
  id: string;
  tournamentId: string;
  unitId: string;
  stageId: string;
  stageName: string;
  roundLabel: string; // "第1轮 · A组" | "半决赛 1" | "决赛"
  matchNo: number;
  homeTeamId?: string;
  awayTeamId?: string;
  homePlaceholder?: string;
  awayPlaceholder?: string;
  venueId?: string;
  slotId?: string;
  status: MatchStatus;
  forfeitSide?: "home" | "away" | null;
  homeScores: PlayerMatchScore[];
  awayScores: PlayerMatchScore[];
  homeFinalScore?: number; // 依据聚合规则计算出的班级最终分（均分或总分）
  awayFinalScore?: number;
  updatedAt: string;
}

export interface StandingRow {
  teamId: string;
  teamName: string;
  groupLabel: string;
  played: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  avgFor: number;
  avgAgainst: number;
  avgDiff: number;
  qualified: boolean;
}

export interface PersonalRankRow {
  studentId: string;
  studentName: string;
  gender: GenderCode;
  teamName: string;
  matchCount: number;
  bestScore: number;
  avgScore: number;
  totalScore: number;
}

export interface ClassStatRow {
  teamId: string;
  teamName: string;
  groupLabel: string;
  played: number;
  won: number;
  bestAvg: number;
  overallAvg: number;
  totalRopeCount: number;
}

function makeStudent(
  teamId: string,
  idx: number,
  name: string,
  gender: GenderCode,
  insured = true
): RosterStudent {
  return {
    id: `${teamId}-s${idx}`,
    name,
    studentNo: `${teamId.slice(-2).toUpperCase()}${String(idx).padStart(2, "0")}`,
    gender,
    insured,
    consentSigned: true,
  };
}

const ROPE_G3_CLASSES: Array<{
  id: string;
  name: string;
  coach: string;
  group: string;
  boys: string[];
  girls: string[];
}> = [
  {
    id: "team-g3-1",
    name: "三年级1班",
    coach: "张敏老师",
    group: "A组",
    boys: ["李晨曦", "王浩宇", "张子轩"],
    girls: ["陈诗涵", "刘语嫣", "周梓萱"],
  },
  {
    id: "team-g3-2",
    name: "三年级2班",
    coach: "李强老师",
    group: "A组",
    boys: ["赵宇航", "孙梓铭", "吴嘉诚"],
    girls: ["杨雨欣", "林若溪", "徐子琪"],
  },
  {
    id: "team-g3-3",
    name: "三年级3班",
    coach: "王芳老师",
    group: "A组",
    boys: ["朱浩然", "胡铭轩", "高瑞泽"],
    girls: ["郑欣怡", "黄可馨", "何思颖"],
  },
  {
    id: "team-g3-4",
    name: "三年级4班",
    coach: "刘涛老师",
    group: "A组",
    boys: ["马宇辰", "郭俊熙", "罗景铄"],
    girls: ["梁艺菲", "谢语桐", "宋佳琪"],
  },
  {
    id: "team-g3-5",
    name: "三年级5班",
    coach: "陈雪老师",
    group: "B组",
    boys: ["韩睿哲", "唐泽洋", "冯一鸣"],
    girls: ["邓依诺", "曹梦琪", "彭婉清"],
  },
  {
    id: "team-g3-6",
    name: "三年级6班",
    coach: "周磊老师",
    group: "B组",
    boys: ["曾子墨", "肖博瀚", "田梓豪"],
    girls: ["董千寻", "袁雨霏", "潘舒雅"],
  },
  {
    id: "team-g3-7",
    name: "三年级7班",
    coach: "赵静老师",
    group: "B组",
    boys: ["蔡宇泽", "蒋明远", "魏子昂"],
    girls: ["沈悦然", "卢思甜", "丁若涵"],
  },
  {
    id: "team-g3-8",
    name: "三年级8班",
    coach: "吴刚老师",
    group: "B组",
    boys: ["苏奕辰", "叶朗", "程嘉树"],
    girls: ["任沐瑶", "崔乐萱", "范语宁"],
  },
];

function buildInitialTeams(): WorkflowTeam[] {
  const g3Teams: WorkflowTeam[] = ROPE_G3_CLASSES.map((c, idx) => ({
    id: c.id,
    tournamentId: "trn-rope-2026-spring",
    unitId: "unit-rope-g3",
    name: c.name,
    shortName: `三${idx + 1}班`,
    coachName: c.coach,
    approved: true,
    status: "approved",
    students: [
      ...c.boys.map((n, bi) => makeStudent(c.id, bi + 1, n, "M", true)),
      ...c.girls.map((n, gi) => makeStudent(c.id, gi + 4, n, "F", idx !== 7 || gi < 2)),
    ],
  }));

  const g4Teams: WorkflowTeam[] = ["1", "2", "3", "4"].map((no, idx) => {
    const id = `team-g4-${no}`;
    return {
      id,
      tournamentId: "trn-rope-2026-spring",
      unitId: "unit-rope-g4",
      name: `四年级${no}班`,
      shortName: `四${no}班`,
      coachName: `体育组老师${idx + 1}`,
      approved: true,
      status: "approved",
      students: [
        makeStudent(id, 1, `四${no}男生甲`, "M", true),
        makeStudent(id, 2, `四${no}男生乙`, "M", true),
        makeStudent(id, 3, `四${no}男生丙`, "M", true),
        makeStudent(id, 4, `四${no}女生甲`, "F", true),
        makeStudent(id, 5, `四${no}女生乙`, "F", true),
        makeStudent(id, 6, `四${no}女生丙`, "F", true),
      ],
    };
  });

  return [...g3Teams, ...g4Teams];
}

const INITIAL_VENUES: WorkflowVenue[] = [
  { id: "venue-1", name: "东操场 1 号跳绳区", area: "东操场跑道内侧", capacityLabel: "可同时 1 场对阵（12 个智能绳位）" },
  { id: "venue-2", name: "东操场 2 号跳绳区", area: "东操场跑道南侧", capacityLabel: "可同时 1 场对阵（12 个智能绳位）" },
  { id: "venue-3", name: "风雨操场 A 区", area: "室内体育馆一楼", capacityLabel: "雨天备用 · 2 块对阵区" },
];

const INITIAL_SLOTS: WorkflowTimeSlot[] = [
  { id: "slot-1", label: "第1比赛日 · 上午大课间", date: "2026-03-16", startTime: "09:40", endTime: "10:15" },
  { id: "slot-2", label: "第1比赛日 · 下午课后", date: "2026-03-16", startTime: "15:40", endTime: "16:20" },
  { id: "slot-3", label: "第2比赛日 · 上午大课间", date: "2026-03-17", startTime: "09:40", endTime: "10:15" },
  { id: "slot-4", label: "第2比赛日 · 下午课后", date: "2026-03-17", startTime: "15:40", endTime: "16:20" },
  { id: "slot-5", label: "第3比赛日 · 决赛专场", date: "2026-03-19", startTime: "14:30", endTime: "16:00" },
];

const INITIAL_STAGES: WorkflowStage[] = [
  {
    id: "stg-g3-group",
    tournamentId: "trn-rope-2026-spring",
    unitId: "unit-rope-g3",
    order: 1,
    name: "第一阶段：小组单循环赛",
    format: "GROUP_ROUND_ROBIN",
    groups: [
      { groupLabel: "A组", teamIds: ["team-g3-1", "team-g3-2", "team-g3-3", "team-g3-4"] },
      { groupLabel: "B组", teamIds: ["team-g3-5", "team-g3-6", "team-g3-7", "team-g3-8"] },
    ],
    advanceCountPerGroup: 2,
    samplingRule: { enabled: true, sampleSize: 6, balanceGender: true },
  },
  {
    id: "stg-g3-ko",
    tournamentId: "trn-rope-2026-spring",
    unitId: "unit-rope-g3",
    order: 2,
    name: "第二阶段：四强交叉淘汰赛",
    format: "KNOCKOUT",
    groups: [],
    advanceCountPerGroup: 1,
    samplingRule: { enabled: true, sampleSize: 6, balanceGender: true },
  },
];

export function computeTeamMatchScore(
  scores: PlayerMatchScore[],
  aggregateMethod: AggregateMethod = "AVG"
): number {
  const valid = scores.filter((s) => typeof s.score === "number" && !Number.isNaN(s.score));
  if (valid.length === 0) return 0;
  const total = valid.reduce((acc, s) => acc + (s.score ?? 0), 0);
  if (aggregateMethod === "SUM") {
    return Number(total.toFixed(1));
  }
  return Number((total / valid.length).toFixed(1));
}

function buildScoresFromTeam(team: WorkflowTeam, values: number[]): PlayerMatchScore[] {
  return team.students.slice(0, 6).map((s, idx) => ({
    studentId: s.id,
    studentName: s.name,
    gender: s.gender,
    score: values[idx] ?? null,
  }));
}

function buildInitialMatches(teams: WorkflowTeam[]): WorkflowMatch[] {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const makeFinished = (
    id: string,
    matchNo: number,
    roundLabel: string,
    homeId: string,
    awayId: string,
    homeVals: number[],
    awayVals: number[],
    venueId: string,
    slotId: string
  ): WorkflowMatch => {
    const h = byId.get(homeId)!;
    const a = byId.get(awayId)!;
    const hScores = buildScoresFromTeam(h, homeVals);
    const aScores = buildScoresFromTeam(a, awayVals);
    return {
      id,
      tournamentId: "trn-rope-2026-spring",
      unitId: "unit-rope-g3",
      stageId: "stg-g3-group",
      stageName: "第一阶段：小组单循环赛",
      roundLabel,
      matchNo,
      homeTeamId: homeId,
      awayTeamId: awayId,
      venueId,
      slotId,
      status: "finished",
      forfeitSide: null,
      homeScores: hScores,
      awayScores: aScores,
      homeFinalScore: computeTeamMatchScore(hScores, "AVG"),
      awayFinalScore: computeTeamMatchScore(aScores, "AVG"),
      updatedAt: "2026-03-16 16:15",
    };
  };

  const makePending = (
    id: string,
    matchNo: number,
    roundLabel: string,
    homeId: string,
    awayId: string,
    venueId?: string,
    slotId?: string
  ): WorkflowMatch => {
    const h = byId.get(homeId)!;
    const a = byId.get(awayId)!;
    return {
      id,
      tournamentId: "trn-rope-2026-spring",
      unitId: "unit-rope-g3",
      stageId: "stg-g3-group",
      stageName: "第一阶段：小组单循环赛",
      roundLabel,
      matchNo,
      homeTeamId: homeId,
      awayTeamId: awayId,
      venueId,
      slotId,
      status: venueId && slotId ? "scheduled" : "unscheduled",
      forfeitSide: null,
      homeScores: buildScoresFromTeam(h, []),
      awayScores: buildScoresFromTeam(a, []),
      updatedAt: "2026-03-15 10:00",
    };
  };

  return [
    // A组 6场：前4场已完赛，第5场待录分，第6场待排期
    makeFinished("m-g3-1", 1, "A组 第1轮", "team-g3-1", "team-g3-2", [156, 148, 152, 160, 149, 155], [142, 138, 146, 150, 144, 141], "venue-1", "slot-1"),
    makeFinished("m-g3-2", 2, "A组 第1轮", "team-g3-3", "team-g3-4", [151, 145, 149, 147, 153, 146], [139, 136, 142, 140, 135, 138], "venue-2", "slot-1"),
    makeFinished("m-g3-3", 3, "A组 第2轮", "team-g3-1", "team-g3-4", [158, 150, 154, 162, 151, 157], [140, 135, 143, 141, 136, 139], "venue-1", "slot-2"),
    makeFinished("m-g3-4", 4, "A组 第2轮", "team-g3-2", "team-g3-3", [145, 140, 148, 152, 146, 143], [149, 147, 150, 148, 152, 145], "venue-2", "slot-2"),
    makePending("m-g3-5", 5, "A组 第3轮", "team-g3-1", "team-g3-3", "venue-1", "slot-3"),
    makePending("m-g3-6", 6, "A组 第3轮", "team-g3-2", "team-g3-4"),

    // B组 6场：前4场已完赛，第5场待录分，第6场待排期
    makeFinished("m-g3-7", 7, "B组 第1轮", "team-g3-5", "team-g3-6", [154, 150, 148, 156, 152, 149], [144, 141, 146, 143, 145, 140], "venue-1", "slot-1"),
    makeFinished("m-g3-8", 8, "B组 第1轮", "team-g3-7", "team-g3-8", [147, 142, 145, 149, 144, 143], [134, 132, 136, 138, 131, 135], "venue-2", "slot-1"),
    makeFinished("m-g3-9", 9, "B组 第2轮", "team-g3-5", "team-g3-8", [156, 151, 149, 158, 154, 150], [136, 133, 137, 139, 134, 135], "venue-1", "slot-2"),
    makeFinished("m-g3-10", 10, "B组 第2轮", "team-g3-6", "team-g3-7", [148, 143, 146, 145, 149, 144], [146, 144, 143, 148, 142, 145], "venue-2", "slot-2"),
    makePending("m-g3-11", 11, "B组 第3轮", "team-g3-5", "team-g3-7", "venue-2", "slot-3"),
    makePending("m-g3-12", 12, "B组 第3轮", "team-g3-6", "team-g3-8"),

    // 淘汰赛阶段 4场占位
    {
      id: "m-g3-sf1",
      tournamentId: "trn-rope-2026-spring",
      unitId: "unit-rope-g3",
      stageId: "stg-g3-ko",
      stageName: "第二阶段：四强交叉淘汰赛",
      roundLabel: "半决赛 1",
      matchNo: 13,
      homePlaceholder: "A组第1名",
      awayPlaceholder: "B组第2名",
      venueId: "venue-1",
      slotId: "slot-4",
      status: "scheduled",
      forfeitSide: null,
      homeScores: [],
      awayScores: [],
      updatedAt: "2026-03-15 10:00",
    },
    {
      id: "m-g3-sf2",
      tournamentId: "trn-rope-2026-spring",
      unitId: "unit-rope-g3",
      stageId: "stg-g3-ko",
      stageName: "第二阶段：四强交叉淘汰赛",
      roundLabel: "半决赛 2",
      matchNo: 14,
      homePlaceholder: "B组第1名",
      awayPlaceholder: "A组第2名",
      venueId: "venue-2",
      slotId: "slot-4",
      status: "scheduled",
      forfeitSide: null,
      homeScores: [],
      awayScores: [],
      updatedAt: "2026-03-15 10:00",
    },
    {
      id: "m-g3-3rd",
      tournamentId: "trn-rope-2026-spring",
      unitId: "unit-rope-g3",
      stageId: "stg-g3-ko",
      stageName: "第二阶段：四强交叉淘汰赛",
      roundLabel: "季军赛",
      matchNo: 15,
      homePlaceholder: "半决赛1 负者",
      awayPlaceholder: "半决赛2 负者",
      venueId: "venue-2",
      slotId: "slot-5",
      status: "scheduled",
      forfeitSide: null,
      homeScores: [],
      awayScores: [],
      updatedAt: "2026-03-15 10:00",
    },
    {
      id: "m-g3-final",
      tournamentId: "trn-rope-2026-spring",
      unitId: "unit-rope-g3",
      stageId: "stg-g3-ko",
      stageName: "第二阶段：四强交叉淘汰赛",
      roundLabel: "冠亚军决赛",
      matchNo: 16,
      homePlaceholder: "半决赛1 胜者",
      awayPlaceholder: "半决赛2 胜者",
      venueId: "venue-1",
      slotId: "slot-5",
      status: "scheduled",
      forfeitSide: null,
      homeScores: [],
      awayScores: [],
      updatedAt: "2026-03-15 10:00",
    },
  ];
}

export interface WorkflowStoreState {
  teams: WorkflowTeam[];
  stages: WorkflowStage[];
  venues: WorkflowVenue[];
  slots: WorkflowTimeSlot[];
  matches: WorkflowMatch[];
}

const initialTeams = buildInitialTeams();
let storeState: WorkflowStoreState = {
  teams: initialTeams,
  stages: INITIAL_STAGES,
  venues: INITIAL_VENUES,
  slots: INITIAL_SLOTS,
  matches: buildInitialMatches(initialTeams),
};

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function nowStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function useWorkflowData(): WorkflowStoreState {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return storeState;
}

export function importClassesToUnit(
  tournamentId: string,
  unitId: string,
  gradeLabel: string,
  classNumbers: string[],
  coachPrefix = "班主任/体育老师"
): number {
  const existingNames = new Set(
    storeState.teams.filter((t) => t.unitId === unitId).map((t) => t.name)
  );
  const added: WorkflowTeam[] = [];
  const sampleBoys = ["张宇航", "李明哲", "王俊凯", "刘浩然", "陈子昂", "杨景轩"];
  const sampleGirls = ["周雨彤", "林诗语", "赵若熙", "黄思琪", "吴欣怡", "徐梦涵"];

  classNumbers.forEach((no, idx) => {
    const fullName = `${gradeLabel}${no}班`;
    if (existingNames.has(fullName)) return;
    const teamId = `team-${Date.now()}-${idx}`;
    added.push({
      id: teamId,
      tournamentId,
      unitId,
      name: fullName,
      shortName: `${gradeLabel.slice(0, 1)}${no}班`,
      coachName: `${coachPrefix}`,
      approved: true,
      status: "approved",
      students: [
        makeStudent(teamId, 1, sampleBoys[(idx * 2) % sampleBoys.length], "M", true),
        makeStudent(teamId, 2, sampleBoys[(idx * 2 + 1) % sampleBoys.length], "M", true),
        makeStudent(teamId, 3, sampleBoys[(idx * 2 + 2) % sampleBoys.length], "M", true),
        makeStudent(teamId, 4, sampleGirls[(idx * 2) % sampleGirls.length], "F", true),
        makeStudent(teamId, 5, sampleGirls[(idx * 2 + 1) % sampleGirls.length], "F", true),
        makeStudent(teamId, 6, sampleGirls[(idx * 2 + 2) % sampleGirls.length], "F", true),
      ],
    });
  });

  if (added.length === 0) return 0;
  storeState = { ...storeState, teams: [...storeState.teams, ...added] };
  notify();
  return added.length;
}

export function setTeamApprovalStatus(
  teamId: string,
  status: "approved" | "pending" | "rejected"
): void {
  storeState = {
    ...storeState,
    teams: storeState.teams.map((t) =>
      t.id === teamId ? { ...t, status, approved: status === "approved" } : t
    ),
  };
  notify();
}

export function toggleStudentInsurance(teamId: string, studentId: string): void {
  storeState = {
    ...storeState,
    teams: storeState.teams.map((t) =>
      t.id !== teamId
        ? t
        : {
            ...t,
            students: t.students.map((s) =>
              s.id === studentId ? { ...s, insured: !s.insured } : s
            ),
          }
    ),
  };
  notify();
}

export function addStudentToTeam(
  teamId: string,
  name: string,
  gender: GenderCode
): void {
  const trimmed = name.trim();
  if (!trimmed) return;
  storeState = {
    ...storeState,
    teams: storeState.teams.map((t) =>
      t.id !== teamId
        ? t
        : {
            ...t,
            students: [
              ...t.students,
              makeStudent(teamId, t.students.length + 1, trimmed, gender, true),
            ],
          }
    ),
  };
  notify();
}

export function addStageToUnit(
  tournamentId: string,
  unitId: string,
  name: string,
  format: StageFormat,
  samplingRule: SamplingRule,
  advanceCountPerGroup = 2
): WorkflowStage {
  const unitStages = storeState.stages.filter((s) => s.unitId === unitId);
  const unitTeams = storeState.teams.filter((t) => t.unitId === unitId && t.approved);
  const mid = Math.ceil(unitTeams.length / 2);
  const groups: StageGroupAssignment[] =
    format === "GROUP_ROUND_ROBIN"
      ? [
          { groupLabel: "A组", teamIds: unitTeams.slice(0, mid).map((t) => t.id) },
          { groupLabel: "B组", teamIds: unitTeams.slice(mid).map((t) => t.id) },
        ].filter((g) => g.teamIds.length > 0)
      : [];

  const created: WorkflowStage = {
    id: `stg-${Date.now()}`,
    tournamentId,
    unitId,
    order: unitStages.length + 1,
    name: name.trim() || `第${unitStages.length + 1}阶段`,
    format,
    groups,
    advanceCountPerGroup,
    samplingRule,
  };
  storeState = { ...storeState, stages: [...storeState.stages, created] };
  notify();
  return created;
}

export function updateStageFormat(
  stageId: string,
  format: StageFormat,
  advanceCountPerGroup?: number
): void {
  storeState = {
    ...storeState,
    stages: storeState.stages.map((s) => {
      if (s.id !== stageId) return s;
      const unitTeams = storeState.teams.filter((t) => t.unitId === s.unitId && t.approved);
      const mid = Math.ceil(unitTeams.length / 2);
      const nextGroups =
        format === "GROUP_ROUND_ROBIN" && s.groups.length === 0
          ? [
              { groupLabel: "A组", teamIds: unitTeams.slice(0, mid).map((t) => t.id) },
              { groupLabel: "B组", teamIds: unitTeams.slice(mid).map((t) => t.id) },
            ].filter((g) => g.teamIds.length > 0)
          : s.groups;
      return {
        ...s,
        format,
        groups: nextGroups,
        advanceCountPerGroup: advanceCountPerGroup ?? s.advanceCountPerGroup,
      };
    }),
  };
  notify();
}

export function deleteStageFromUnit(stageId: string): boolean {
  const hasFinished = storeState.matches.some(
    (m) => m.stageId === stageId && m.status === "finished"
  );
  if (hasFinished) return false;
  storeState = {
    ...storeState,
    stages: storeState.stages.filter((s) => s.id !== stageId),
    matches: storeState.matches.filter((m) => m.stageId !== stageId),
  };
  notify();
  return true;
}

export function applyStagePresetToUnit(
  tournamentId: string,
  unitId: string,
  presetKey: "ranking_then_ko" | "group_then_ko" | "single_ranking"
): boolean {
  const hasFinished = storeState.matches.some(
    (m) => m.unitId === unitId && m.status === "finished"
  );
  if (hasFinished) return false;

  const otherStages = storeState.stages.filter((s) => s.unitId !== unitId);
  const otherMatches = storeState.matches.filter((m) => m.unitId !== unitId);
  const unitTeams = storeState.teams.filter((t) => t.unitId === unitId && t.approved);
  const mid = Math.ceil(unitTeams.length / 2);
  const defaultSampling: SamplingRule = {
    enabled: true,
    sampleSize: 6,
    balanceGender: true,
  };

  let createdStages: WorkflowStage[] = [];
  if (presetKey === "ranking_then_ko") {
    createdStages = [
      {
        id: `stg-${Date.now()}-1`,
        tournamentId,
        unitId,
        order: 1,
        name: "第一阶段：成绩排位海选赛（取前 8 名）",
        format: "RANKING_ROUND",
        groups: [],
        advanceCountPerGroup: 8,
        samplingRule: defaultSampling,
      },
      {
        id: `stg-${Date.now()}-2`,
        tournamentId,
        unitId,
        order: 2,
        name: "第二阶段：八强两方对阵淘汰赛",
        format: "KNOCKOUT",
        groups: [],
        advanceCountPerGroup: 1,
        samplingRule: defaultSampling,
      },
    ];
  } else if (presetKey === "group_then_ko") {
    createdStages = [
      {
        id: `stg-${Date.now()}-1`,
        tournamentId,
        unitId,
        order: 1,
        name: "第一阶段：小组对阵单循环",
        format: "GROUP_ROUND_ROBIN",
        groups: [
          { groupLabel: "A组", teamIds: unitTeams.slice(0, mid).map((t) => t.id) },
          { groupLabel: "B组", teamIds: unitTeams.slice(mid).map((t) => t.id) },
        ].filter((g) => g.teamIds.length > 0),
        advanceCountPerGroup: 2,
        samplingRule: defaultSampling,
      },
      {
        id: `stg-${Date.now()}-2`,
        tournamentId,
        unitId,
        order: 2,
        name: "第二阶段：交叉淘汰决赛",
        format: "KNOCKOUT",
        groups: [],
        advanceCountPerGroup: 1,
        samplingRule: defaultSampling,
      },
    ];
  } else {
    createdStages = [
      {
        id: `stg-${Date.now()}-1`,
        tournamentId,
        unitId,
        order: 1,
        name: "单阶段：集中成绩排位赛",
        format: "RANKING_ROUND",
        groups: [],
        advanceCountPerGroup: 8,
        samplingRule: { enabled: false, sampleSize: 6, balanceGender: false },
      },
    ];
  }

  storeState = {
    ...storeState,
    stages: [...otherStages, ...createdStages],
    matches: otherMatches,
  };
  notify();
  return true;
}

export function updateStageSamplingRule(stageId: string, samplingRule: SamplingRule): void {
  storeState = {
    ...storeState,
    stages: storeState.stages.map((s) =>
      s.id === stageId ? { ...s, samplingRule } : s
    ),
  };
  notify();
}

export function updateStageDisciplineReset(stageId: string, clearOnEntry: boolean): void {
  storeState = {
    ...storeState,
    stages: storeState.stages.map((s) =>
      s.id === stageId ? { ...s, clearPendingYellowCardsOnEntry: clearOnEntry } : s
    ),
  };
  notify();
}

export function pickSampledPlayersForTeam(
  team: WorkflowTeam,
  rule: SamplingRule
): RosterStudent[] {
  if (!rule.enabled) return team.students;
  const n = Math.max(1, rule.sampleSize);
  if (!rule.balanceGender) {
    return [...team.students].sort(() => Math.random() - 0.5).slice(0, n);
  }
  const half = Math.ceil(n / 2);
  const boys = team.students.filter((s) => s.gender === "M").sort(() => Math.random() - 0.5);
  const girls = team.students.filter((s) => s.gender === "F").sort(() => Math.random() - 0.5);
  const picked = [...boys.slice(0, half), ...girls.slice(0, n - Math.min(half, boys.length))];
  if (picked.length < n) {
    const rest = team.students.filter((s) => !picked.some((p) => p.id === s.id));
    picked.push(...rest.slice(0, n - picked.length));
  }
  return picked.slice(0, n);
}

export function generateMatchesForStage(stageId: string): number {
  const stage = storeState.stages.find((s) => s.id === stageId);
  if (!stage) return 0;
  const unitTeams = storeState.teams.filter(
    (t) => t.unitId === stage.unitId && t.approved
  );
  const existingForStage = storeState.matches.filter((m) => m.stageId === stageId);
  if (existingForStage.length > 0) {
    // 保留已完赛记录，仅重生成未开赛的对阵；若全部未开赛则重建
    const finished = existingForStage.filter((m) => m.status === "finished");
    if (finished.length > 0) {
      return 0;
    }
  }

  const otherMatches = storeState.matches.filter((m) => m.stageId !== stageId);
  const created: WorkflowMatch[] = [];
  let no = otherMatches.filter((m) => m.unitId === stage.unitId).length;

  const toPlayerScores = (team?: WorkflowTeam): PlayerMatchScore[] => {
    if (!team) return [];
    const players = pickSampledPlayersForTeam(team, stage.samplingRule);
    return players.map((p) => ({
      studentId: p.id,
      studentName: p.name,
      gender: p.gender,
      score: null,
    }));
  };

  if (stage.format === "GROUP_ROUND_ROBIN" || stage.format === "SINGLE_ROUND_ROBIN") {
    const groups =
      stage.format === "GROUP_ROUND_ROBIN" && stage.groups.length > 0
        ? stage.groups
        : [{ groupLabel: "全组循环", teamIds: unitTeams.map((t) => t.id) }];

    groups.forEach((grp) => {
      const ids = grp.teamIds;
      for (let i = 0; i < ids.length; i += 1) {
        for (let j = i + 1; j < ids.length; j += 1) {
          no += 1;
          const h = unitTeams.find((t) => t.id === ids[i]);
          const a = unitTeams.find((t) => t.id === ids[j]);
          created.push({
            id: `m-${Date.now()}-${no}`,
            tournamentId: stage.tournamentId,
            unitId: stage.unitId,
            stageId: stage.id,
            stageName: stage.name,
            roundLabel: `${grp.groupLabel} · 对阵`,
            matchNo: no,
            homeTeamId: h?.id,
            awayTeamId: a?.id,
            status: "unscheduled",
            forfeitSide: null,
            homeScores: toPlayerScores(h),
            awayScores: toPlayerScores(a),
            updatedAt: nowStamp(),
          });
        }
      }
    });
  } else if (stage.format === "RANKING_ROUND") {
    // 成绩排位赛：按小组/场次集中测试排位（若已有队伍则每2队一组同场测试，仅作场次占位）
    for (let i = 0; i < unitTeams.length; i += 2) {
      no += 1;
      const h = unitTeams[i];
      const a = unitTeams[i + 1];
      created.push({
        id: `m-${Date.now()}-${no}`,
        tournamentId: stage.tournamentId,
        unitId: stage.unitId,
        stageId: stage.id,
        stageName: stage.name,
        roundLabel: `排位测试 第${Math.ceil((i + 1) / 2)}场`,
        matchNo: no,
        homeTeamId: h?.id,
        awayTeamId: a?.id,
        status: "unscheduled",
        forfeitSide: null,
        homeScores: toPlayerScores(h),
        awayScores: toPlayerScores(a),
        updatedAt: nowStamp(),
      });
    }
  } else {
    // 淘汰赛按偶数队两两配对
    for (let i = 0; i + 1 < unitTeams.length; i += 2) {
      no += 1;
      const h = unitTeams[i];
      const a = unitTeams[i + 1];
      created.push({
        id: `m-${Date.now()}-${no}`,
        tournamentId: stage.tournamentId,
        unitId: stage.unitId,
        stageId: stage.id,
        stageName: stage.name,
        roundLabel: `淘汰赛 第${Math.ceil((i + 1) / 2)}场`,
        matchNo: no,
        homeTeamId: h.id,
        awayTeamId: a.id,
        status: "unscheduled",
        forfeitSide: null,
        homeScores: toPlayerScores(h),
        awayScores: toPlayerScores(a),
        updatedAt: nowStamp(),
      });
    }
  }

  storeState = { ...storeState, matches: [...otherMatches, ...created] };
  notify();
  return created.length;
}

export function addVenue(name: string, area: string, capacityLabel: string): void {
  if (!name.trim()) return;
  storeState = {
    ...storeState,
    venues: [
      ...storeState.venues,
      {
        id: `venue-${Date.now()}`,
        name: name.trim(),
        area: area.trim() || "校园操场",
        capacityLabel: capacityLabel.trim() || "标准对阵区",
      },
    ],
  };
  notify();
}

export function addTimeSlot(label: string, date: string, startTime: string, endTime: string): void {
  if (!label.trim()) return;
  storeState = {
    ...storeState,
    slots: [
      ...storeState.slots,
      {
        id: `slot-${Date.now()}`,
        label: label.trim(),
        date: date || "2026-03-20",
        startTime: startTime || "15:40",
        endTime: endTime || "16:20",
      },
    ],
  };
  notify();
}

export function updateMatchSchedule(
  matchId: string,
  venueId: string | undefined,
  slotId: string | undefined
): void {
  storeState = {
    ...storeState,
    matches: storeState.matches.map((m) =>
      m.id !== matchId
        ? m
        : {
            ...m,
            venueId: venueId || undefined,
            slotId: slotId || undefined,
            status:
              m.status === "finished"
                ? "finished"
                : venueId && slotId
                ? "scheduled"
                : "unscheduled",
            updatedAt: nowStamp(),
          }
    ),
  };
  notify();
}

export function autoScheduleUnassignedMatches(unitId: string): number {
  const venues = storeState.venues;
  const slots = storeState.slots;
  if (venues.length === 0 || slots.length === 0) return 0;

  const occupied = new Set(
    storeState.matches
      .filter((m) => m.venueId && m.slotId)
      .map((m) => `${m.venueId}::${m.slotId}`)
  );

  let assignedCount = 0;
  const nextMatches = storeState.matches.map((m) => {
    if (m.unitId !== unitId || (m.venueId && m.slotId)) return m;
    for (const s of slots) {
      for (const v of venues) {
        const key = `${v.id}::${s.id}`;
        if (!occupied.has(key)) {
          occupied.add(key);
          assignedCount += 1;
          return {
            ...m,
            venueId: v.id,
            slotId: s.id,
            status: m.status === "finished" ? "finished" : ("scheduled" as MatchStatus),
            updatedAt: nowStamp(),
          };
        }
      }
    }
    return m;
  });

  if (assignedCount > 0) {
    storeState = { ...storeState, matches: nextMatches };
    notify();
  }
  return assignedCount;
}

export function updateMatchPlayerScore(
  matchId: string,
  side: "home" | "away",
  studentId: string,
  score: number | null,
  aggregateMethod: AggregateMethod = "AVG"
): void {
  storeState = {
    ...storeState,
    matches: storeState.matches.map((m) => {
      if (m.id !== matchId) return m;
      const key = side === "home" ? "homeScores" : "awayScores";
      const nextSide = m[key].map((p) =>
        p.studentId === studentId ? { ...p, score } : p
      );
      const nextMatch = { ...m, [key]: nextSide, updatedAt: nowStamp() };
      return {
        ...nextMatch,
        homeFinalScore: computeTeamMatchScore(nextMatch.homeScores, aggregateMethod),
        awayFinalScore: computeTeamMatchScore(nextMatch.awayScores, aggregateMethod),
      };
    }),
  };
  notify();
}

export function simulateSmartRopeImport(
  matchId: string,
  aggregateMethod: AggregateMethod = "AVG"
): void {
  storeState = {
    ...storeState,
    matches: storeState.matches.map((m) => {
      if (m.id !== matchId) return m;
      const gen = (base: number) => (p: PlayerMatchScore, idx: number) => ({
        ...p,
        score: base + ((idx * 7 + Math.floor(Math.random() * 11)) % 18),
      });
      const homeScores = m.homeScores.map(gen(145));
      const awayScores = m.awayScores.map(gen(141));
      return {
        ...m,
        homeScores,
        awayScores,
        homeFinalScore: computeTeamMatchScore(homeScores, aggregateMethod),
        awayFinalScore: computeTeamMatchScore(awayScores, aggregateMethod),
        updatedAt: nowStamp(),
      };
    }),
  };
  notify();
}

export function setMatchForfeit(
  matchId: string,
  forfeitSide: "home" | "away" | null,
  aggregateMethod: AggregateMethod = "AVG"
): void {
  storeState = {
    ...storeState,
    matches: storeState.matches.map((m) => {
      if (m.id !== matchId) return m;
      return {
        ...m,
        forfeitSide,
        homeFinalScore: computeTeamMatchScore(m.homeScores, aggregateMethod),
        awayFinalScore: computeTeamMatchScore(m.awayScores, aggregateMethod),
        updatedAt: nowStamp(),
      };
    }),
  };
  notify();
}

export function clearMatchScores(matchId: string): void {
  storeState = {
    ...storeState,
    matches: storeState.matches.map((m) => {
      if (m.id !== matchId) return m;
      return {
        ...m,
        status: m.venueId && m.slotId ? "scheduled" : "unscheduled",
        forfeitSide: null,
        homeScores: m.homeScores.map((p) => ({ ...p, score: null })),
        awayScores: m.awayScores.map((p) => ({ ...p, score: null })),
        homeFinalScore: undefined,
        awayFinalScore: undefined,
        updatedAt: nowStamp(),
      };
    }),
  };
  notify();
}

export function finishMatch(
  matchId: string,
  aggregateMethod: AggregateMethod = "AVG"
): void {
  storeState = {
    ...storeState,
    matches: storeState.matches.map((m) => {
      if (m.id !== matchId) return m;
      return {
        ...m,
        status: "finished",
        homeFinalScore: computeTeamMatchScore(m.homeScores, aggregateMethod),
        awayFinalScore: computeTeamMatchScore(m.awayScores, aggregateMethod),
        updatedAt: nowStamp(),
      };
    }),
  };
  notify();
}

export function computeGroupStandings(
  state: WorkflowStoreState,
  unitId: string,
  aggregateMethod: AggregateMethod = "AVG"
): StandingRow[] {
  const groupStage = state.stages.find(
    (s) => s.unitId === unitId && s.format === "GROUP_ROUND_ROBIN"
  );
  const unitTeams = state.teams.filter((t) => t.unitId === unitId && t.approved);
  const teamGroupMap = new Map<string, string>();
  if (groupStage) {
    groupStage.groups.forEach((g) => {
      g.teamIds.forEach((tid) => teamGroupMap.set(tid, g.groupLabel));
    });
  }

  const rows = new Map<string, StandingRow>();
  unitTeams.forEach((t) => {
    rows.set(t.id, {
      teamId: t.id,
      teamName: t.name,
      groupLabel: teamGroupMap.get(t.id) ?? "默认组",
      played: 0,
      won: 0,
      draw: 0,
      lost: 0,
      points: 0,
      avgFor: 0,
      avgAgainst: 0,
      avgDiff: 0,
      qualified: false,
    });
  });

  const finishedGroupMatches = state.matches.filter(
    (m) =>
      m.unitId === unitId &&
      m.status === "finished" &&
      (!groupStage || m.stageId === groupStage.id)
  );

  const accFor = new Map<string, number>();
  const accAgainst = new Map<string, number>();

  finishedGroupMatches.forEach((m) => {
    if (!m.homeTeamId || !m.awayTeamId) return;
    const hr = rows.get(m.homeTeamId);
    const ar = rows.get(m.awayTeamId);
    if (!hr || !ar) return;

    const hScore =
      m.homeFinalScore ?? computeTeamMatchScore(m.homeScores, aggregateMethod);
    const aScore =
      m.awayFinalScore ?? computeTeamMatchScore(m.awayScores, aggregateMethod);

    hr.played += 1;
    ar.played += 1;
    accFor.set(hr.teamId, (accFor.get(hr.teamId) ?? 0) + hScore);
    accAgainst.set(hr.teamId, (accAgainst.get(hr.teamId) ?? 0) + aScore);
    accFor.set(ar.teamId, (accFor.get(ar.teamId) ?? 0) + aScore);
    accAgainst.set(ar.teamId, (accAgainst.get(ar.teamId) ?? 0) + hScore);

    if (m.forfeitSide === "home") {
      ar.won += 1;
      ar.points += 3;
      hr.lost += 1;
    } else if (m.forfeitSide === "away") {
      hr.won += 1;
      hr.points += 3;
      ar.lost += 1;
    } else if (hScore > aScore) {
      hr.won += 1;
      hr.points += 3;
      ar.lost += 1;
    } else if (aScore > hScore) {
      ar.won += 1;
      ar.points += 3;
      hr.lost += 1;
    } else {
      hr.draw += 1;
      ar.draw += 1;
      hr.points += 1;
      ar.points += 1;
    }
  });

  const result = Array.from(rows.values()).map((r) => {
    const f = accFor.get(r.teamId) ?? 0;
    const a = accAgainst.get(r.teamId) ?? 0;
    const avgFor = r.played > 0 ? Number((f / r.played).toFixed(1)) : 0;
    const avgAgainst = r.played > 0 ? Number((a / r.played).toFixed(1)) : 0;
    return {
      ...r,
      avgFor,
      avgAgainst,
      avgDiff: Number((avgFor - avgAgainst).toFixed(1)),
    };
  });

  // 按分组内排序并标注前 N 名出线
  const advanceCount = groupStage?.advanceCountPerGroup ?? 2;
  const groupCounts = new Map<string, number>();
  result.sort((a, b) => {
    if (a.groupLabel !== b.groupLabel) return a.groupLabel.localeCompare(b.groupLabel);
    if (b.points !== a.points) return b.points - a.points;
    if (b.avgDiff !== a.avgDiff) return b.avgDiff - a.avgDiff;
    return b.avgFor - a.avgFor;
  });

  return result.map((r) => {
    const rank = (groupCounts.get(r.groupLabel) ?? 0) + 1;
    groupCounts.set(r.groupLabel, rank);
    return { ...r, qualified: r.played > 0 && rank <= advanceCount };
  });
}

export function computePersonalLeaderboard(
  state: WorkflowStoreState,
  unitId: string
): PersonalRankRow[] {
  const unitTeams = state.teams.filter((t) => t.unitId === unitId);
  const teamNameMap = new Map(unitTeams.map((t) => [t.id, t.name]));
  const map = new Map<string, PersonalRankRow>();

  state.matches
    .filter((m) => m.unitId === unitId && m.status === "finished")
    .forEach((m) => {
      const collect = (scores: PlayerMatchScore[], teamId?: string) => {
        const tName = teamId ? teamNameMap.get(teamId) ?? "未知班级" : "未知班级";
        scores.forEach((s) => {
          if (typeof s.score !== "number") return;
          const prev = map.get(s.studentId);
          if (!prev) {
            map.set(s.studentId, {
              studentId: s.studentId,
              studentName: s.studentName,
              gender: s.gender,
              teamName: tName,
              matchCount: 1,
              bestScore: s.score,
              avgScore: s.score,
              totalScore: s.score,
            });
          } else {
            const matchCount = prev.matchCount + 1;
            const totalScore = prev.totalScore + s.score;
            map.set(s.studentId, {
              ...prev,
              matchCount,
              bestScore: Math.max(prev.bestScore, s.score),
              totalScore,
              avgScore: Number((totalScore / matchCount).toFixed(1)),
            });
          }
        });
      };
      collect(m.homeScores, m.homeTeamId);
      collect(m.awayScores, m.awayTeamId);
    });

  return Array.from(map.values()).sort(
    (a, b) => b.bestScore - a.bestScore || b.avgScore - a.avgScore
  );
}

export function computeClassStats(
  state: WorkflowStoreState,
  unitId: string,
  aggregateMethod: AggregateMethod = "AVG"
): ClassStatRow[] {
  const standings = computeGroupStandings(state, unitId, aggregateMethod);
  return standings
    .map((row) => {
      let bestAvg = 0;
      let totalRopeCount = 0;
      state.matches
        .filter((m) => m.unitId === unitId && m.status === "finished")
        .forEach((m) => {
          if (m.homeTeamId === row.teamId) {
            bestAvg = Math.max(bestAvg, m.homeFinalScore ?? 0);
            totalRopeCount += m.homeScores.reduce((acc, s) => acc + (s.score ?? 0), 0);
          }
          if (m.awayTeamId === row.teamId) {
            bestAvg = Math.max(bestAvg, m.awayFinalScore ?? 0);
            totalRopeCount += m.awayScores.reduce((acc, s) => acc + (s.score ?? 0), 0);
          }
        });
      return {
        teamId: row.teamId,
        teamName: row.teamName,
        groupLabel: row.groupLabel,
        played: row.played,
        won: row.won,
        bestAvg,
        overallAvg: row.avgFor,
        totalRopeCount,
      };
    })
    .sort((a, b) => b.overallAvg - a.overallAvg || b.won - a.won);
}
