import * as React from "react";
import type { AggregateMethod } from "./sportLibraryStore";

export type GenderCode = "M" | "F";

export type TeamEntryState = "PLACEHOLDER" | "ENTITY_EMPTY" | "ROSTER_READY";

export type TierStrategy = "CLASS_TERTILES" | "GB_FOUR_TIERS";

export interface RosterStudent {
  id: string;
  name: string;
  studentNo: string;
  gender: GenderCode;
  insured: boolean;
  consentSigned: boolean;
  /** 最近体测/海选成绩基线（分档点将依据，空值则冷启动等概率抽签） */
  baselineScore?: number;
  /** 本阶段累计出场次数（公平轮换优先最少出场） */
  appearCount?: number;
  /** 上一场是否刚出场（公平轮换软避让） */
  lastMatchPlayed?: boolean;
  /** 免测/伤病请假标记（跳过点将） */
  exempt?: boolean;
  /** 家长联系手机号（H5核对或自主报名写入） */
  guardianPhone?: string;
  /** 电子同意书签署时间 */
  signedAt?: string;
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
  /** 队伍渐进三态：PLACEHOLDER 占位签位 / ENTITY_EMPTY 实体空队 / ROSTER_READY 名单就绪 */
  entryState?: TeamEntryState;
  slotIndex?: number;
  students: RosterStudent[];
}

export function getTeamEntryState(team: WorkflowTeam): TeamEntryState {
  if (team.entryState === "PLACEHOLDER") return "PLACEHOLDER";
  if (team.students.length === 0) return "ENTITY_EMPTY";
  return "ROSTER_READY";
}

export interface SamplingRule {
  enabled: boolean; // false = 全员上场；true = 分档点将动态抽人
  sampleSize: number; // 每班上场人数
  balanceGender: boolean; // 男女二维分层均衡
  tierStrategy?: TierStrategy; // 班内均分3档 / 国标体测4档
  fairRotation?: boolean; // 最少出场优先轮换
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

export type MatchKind = "VERSUS" | "RANKING_TEST";

export interface WorkflowMatch {
  id: string;
  tournamentId: string;
  unitId: string;
  stageId: string;
  stageName: string;
  /** VERSUS = 两方对阵；RANKING_TEST = 全员普测排位单班采集（无客队） */
  matchKind?: MatchKind;
  roundLabel: string; // "全员普测排位" | "第1轮 · A组" | "半决赛 1" | "决赛"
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

export interface RankingStageRow {
  teamId: string;
  teamName: string;
  matchId?: string;
  totalStudents: number;
  testedCount: number;
  avgScore: number;
  bestIndividualScore: number;
  baselineReady: boolean;
  finished: boolean;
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
  insured = true,
  consentSigned = true,
  baselineScore?: number
): RosterStudent {
  const defaultScore =
    baselineScore ??
    (idx % 3 === 1
      ? 166 + ((idx * 5) % 14)
      : idx % 3 === 2
      ? 142 + ((idx * 3) % 11)
      : 112 + ((idx * 4) % 15));
  return {
    id: `${teamId}-s${idx}`,
    name,
    studentNo: `${teamId.slice(-2).toUpperCase()}${String(idx).padStart(2, "0")}`,
    gender,
    insured,
    consentSigned,
    baselineScore: defaultScore,
    appearCount: idx % 2 === 0 ? 1 : 0,
    lastMatchPlayed: idx % 2 === 0,
    exempt: false,
    signedAt: consentSigned ? "2026-03-10 19:20" : undefined,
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
    entryState: "ROSTER_READY",
    students: [
      ...c.boys.map((n, bi) =>
        makeStudent(c.id, bi + 1, n, "M", true, true, 168 - bi * 22 + ((idx * 3) % 7))
      ),
      ...c.girls.map((n, gi) =>
        makeStudent(
          c.id,
          gi + 4,
          n,
          "F",
          idx !== 7 || gi < 2,
          !(idx === 7 && gi >= 1),
          164 - gi * 21 + ((idx * 2) % 6)
        )
      ),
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

  const flG3Config: Array<{
    id: string;
    name: string;
    short: string;
    coach: string;
    boys: number;
    girls: number;
    baseAvg: number;
  }> = [
    { id: "fl-g3-1", name: "三年级1班", short: "三1班", coach: "张敏老师", boys: 7, girls: 6, baseAvg: 156 },
    { id: "fl-g3-2", name: "三年级2班", short: "三2班", coach: "李强老师", boys: 8, girls: 5, baseAvg: 148 },
    { id: "fl-g3-3", name: "三年级3班", short: "三3班", coach: "王芳老师", boys: 6, girls: 7, baseAvg: 152 },
    { id: "fl-g3-4", name: "三年级4班", short: "三4班", coach: "刘涛老师", boys: 7, girls: 7, baseAvg: 144 },
    { id: "fl-g3-5", name: "三年级5班", short: "三5班", coach: "陈雪老师", boys: 6, girls: 6, baseAvg: 150 },
    { id: "fl-g3-6", name: "三年级6班", short: "三6班", coach: "周磊老师", boys: 8, girls: 6, baseAvg: 142 },
  ];

  const flBoyPool = ["林宇轩", "陈子墨", "王梓涵", "李浩然", "张俊杰", "刘宇航", "赵泽洋", "黄瑞泽"];
  const flGirlPool = ["周雨彤", "吴诗涵", "郑若溪", "孙语桐", "徐可馨", "胡艺菲", "郭梦琪"];

  const flG3Teams: WorkflowTeam[] = flG3Config.map((cfg, clsIdx) => {
    const boys = Array.from({ length: cfg.boys }, (_, bi) =>
      makeStudent(
        cfg.id,
        bi + 1,
        `${flBoyPool[(bi + clsIdx) % flBoyPool.length]}${bi >= flBoyPool.length ? bi : ""}`,
        "M",
        !(clsIdx === 5 && bi === cfg.boys - 1),
        !(clsIdx === 5 && bi === cfg.boys - 1),
        cfg.baseAvg + 22 - bi * 7
      )
    );
    const girls = Array.from({ length: cfg.girls }, (_, gi) =>
      makeStudent(
        cfg.id,
        cfg.boys + gi + 1,
        `${flGirlPool[(gi + clsIdx) % flGirlPool.length]}`,
        "F",
        true,
        !(clsIdx === 4 && gi === cfg.girls - 1),
        cfg.baseAvg + 20 - gi * 8
      )
    );
    return {
      id: cfg.id,
      tournamentId: "trn-fitness-league-2026",
      unitId: "unit-fl-g3-rope",
      name: cfg.name,
      shortName: cfg.short,
      coachName: cfg.coach,
      approved: true,
      status: "approved",
      entryState: "ROSTER_READY",
      students: [...boys, ...girls],
    };
  });

  const flG4Teams: WorkflowTeam[] = ["1", "2"].map((no, idx) => {
    const id = `fl-g4-${no}`;
    return {
      id,
      tournamentId: "trn-fitness-league-2026",
      unitId: "unit-fl-g4-rope",
      name: `四年级${no}班`,
      shortName: `四${no}班`,
      coachName: `体育组老师${idx + 1}`,
      approved: true,
      status: "approved",
      entryState: "ROSTER_READY",
      students: [
        ...Array.from({ length: 6 }, (_, bi) =>
          makeStudent(id, bi + 1, `四${no}男生${bi + 1}`, "M", true, true, 168 - bi * 9)
        ),
        ...Array.from({ length: 6 }, (_, gi) =>
          makeStudent(id, 6 + gi + 1, `四${no}女生${gi + 1}`, "F", true, true, 164 - gi * 9)
        ),
      ],
    };
  });

  return [...flG3Teams, ...flG4Teams, ...g3Teams, ...g4Teams];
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
    id: "stg-fl-g3-census",
    tournamentId: "trn-fitness-league-2026",
    unitId: "unit-fl-g3-rope",
    order: 1,
    name: "第一阶段：全员普测排位赛（全班均分取前 4 名 + 沉淀基线）",
    format: "RANKING_ROUND",
    groups: [],
    advanceCountPerGroup: 4,
    samplingRule: {
      enabled: false,
      sampleSize: 10,
      balanceGender: false,
      tierStrategy: "CLASS_TERTILES",
      fairRotation: true,
    },
  },
  {
    id: "stg-fl-g3-pk",
    tournamentId: "trn-fitness-league-2026",
    unitId: "unit-fl-g3-rope",
    order: 2,
    name: "第二阶段：分档点将四强淘汰赛（每班 10 人男女各半）",
    format: "KNOCKOUT",
    groups: [],
    advanceCountPerGroup: 1,
    samplingRule: {
      enabled: true,
      sampleSize: 10,
      balanceGender: true,
      tierStrategy: "CLASS_TERTILES",
      fairRotation: true,
    },
  },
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
    samplingRule: {
      enabled: true,
      sampleSize: 6,
      balanceGender: true,
      tierStrategy: "CLASS_TERTILES",
      fairRotation: true,
    },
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
    samplingRule: {
      enabled: true,
      sampleSize: 6,
      balanceGender: true,
      tierStrategy: "CLASS_TERTILES",
      fairRotation: true,
    },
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
    // 体测联赛示范赛事（第1阶段全员普测排位非对阵 + 第2阶段分档点将10人男女各半对阵）
    ...(() => {
      const flIds = ["fl-g3-1", "fl-g3-2", "fl-g3-3", "fl-g3-4", "fl-g3-5", "fl-g3-6"];
      const allPresent = flIds.every((id) => byId.has(id));
      if (!allPresent) return [];
      const toFullCensusScores = (t: WorkflowTeam, filled: boolean): PlayerMatchScore[] =>
        t.students.map((s) => ({
          studentId: s.id,
          studentName: s.name,
          gender: s.gender,
          score: filled ? s.baselineScore ?? 145 : null,
        }));
      const toTenBalancedRoster = (t: WorkflowTeam): PlayerMatchScore[] => {
        const picked = [
          ...t.students.filter((s) => s.gender === "M").slice(0, 5),
          ...t.students.filter((s) => s.gender === "F").slice(0, 5),
        ];
        return picked.map((s) => ({
          studentId: s.id,
          studentName: s.name,
          gender: s.gender,
          score: null,
        }));
      };
      const mkCensusTest = (
        no: number,
        teamId: string,
        venueId: string,
        slotId: string,
        finished: boolean
      ): WorkflowMatch => {
        const t = byId.get(teamId)!;
        const hScores = toFullCensusScores(t, finished);
        return {
          id: `m-fl-c${no}`,
          tournamentId: "trn-fitness-league-2026",
          unitId: "unit-fl-g3-rope",
          stageId: "stg-fl-g3-census",
          stageName: "第一阶段：全员普测排位赛（全班均分 + 沉淀基线）",
          matchKind: "RANKING_TEST",
          roundLabel: "全员普测排位",
          matchNo: no,
          homeTeamId: teamId,
          venueId,
          slotId,
          status: finished ? "finished" : "scheduled",
          forfeitSide: null,
          homeScores: hScores,
          awayScores: [],
          homeFinalScore: finished ? computeTeamMatchScore(hScores, "AVG") : undefined,
          updatedAt: finished ? "2026-03-20 10:15" : "2026-03-20 09:00",
        };
      };
      const mkKnockoutMatch = (
        id: string,
        no: number,
        roundLabel: string,
        hId: string | undefined,
        aId: string | undefined,
        homePlaceholder: string,
        awayPlaceholder: string,
        venueId: string,
        slotId: string
      ): WorkflowMatch => {
        const h = hId ? byId.get(hId) : undefined;
        const a = aId ? byId.get(aId) : undefined;
        return {
          id,
          tournamentId: "trn-fitness-league-2026",
          unitId: "unit-fl-g3-rope",
          stageId: "stg-fl-g3-pk",
          stageName: "第二阶段：分档点将四强淘汰赛（每班 10 人男女各半）",
          matchKind: "VERSUS",
          roundLabel,
          matchNo: 6 + no,
          homeTeamId: hId,
          awayTeamId: aId,
          homePlaceholder,
          awayPlaceholder,
          venueId,
          slotId,
          status: "scheduled",
          forfeitSide: null,
          homeScores: h ? toTenBalancedRoster(h) : [],
          awayScores: a ? toTenBalancedRoster(a) : [],
          updatedAt: "2026-03-21 09:00",
        };
      };
      return [
        mkCensusTest(1, "fl-g3-1", "venue-1", "slot-1", true),
        mkCensusTest(2, "fl-g3-2", "venue-2", "slot-1", true),
        mkCensusTest(3, "fl-g3-3", "venue-1", "slot-2", true),
        mkCensusTest(4, "fl-g3-4", "venue-2", "slot-2", true),
        mkCensusTest(5, "fl-g3-5", "venue-3", "slot-1", true),
        mkCensusTest(6, "fl-g3-6", "venue-3", "slot-2", false),
        mkKnockoutMatch(
          "m-fl-sf1",
          1,
          "半决赛 1 · 分档点将",
          "fl-g3-1",
          "fl-g3-2",
          "普测第1名",
          "普测第4名",
          "venue-1",
          "slot-3"
        ),
        mkKnockoutMatch(
          "m-fl-sf2",
          2,
          "半决赛 2 · 分档点将",
          "fl-g3-3",
          "fl-g3-5",
          "普测第2名",
          "普测第3名",
          "venue-2",
          "slot-3"
        ),
        mkKnockoutMatch(
          "m-fl-3rd",
          3,
          "季军赛 · 分档点将",
          undefined,
          undefined,
          "半决赛1 负者",
          "半决赛2 负者",
          "venue-2",
          "slot-5"
        ),
        mkKnockoutMatch(
          "m-fl-final",
          4,
          "冠亚军决赛 · 分档点将",
          undefined,
          undefined,
          "半决赛1 胜者",
          "半决赛2 胜者",
          "venue-1",
          "slot-5"
        ),
      ];
    })(),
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
  coachPrefix = "班主任/体育老师",
  options?: { importFullRoster?: boolean }
): number {
  const importFullRoster = options?.importFullRoster ?? true;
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
      entryState: importFullRoster ? "ROSTER_READY" : "ENTITY_EMPTY",
      students: importFullRoster
        ? [
            makeStudent(teamId, 1, sampleBoys[(idx * 2) % sampleBoys.length], "M", true, true, 168),
            makeStudent(teamId, 2, sampleBoys[(idx * 2 + 1) % sampleBoys.length], "M", true, true, 144),
            makeStudent(teamId, 3, sampleBoys[(idx * 2 + 2) % sampleBoys.length], "M", true, true, 118),
            makeStudent(teamId, 4, sampleGirls[(idx * 2) % sampleGirls.length], "F", true, true, 165),
            makeStudent(teamId, 5, sampleGirls[(idx * 2 + 1) % sampleGirls.length], "F", true, true, 140),
            makeStudent(teamId, 6, sampleGirls[(idx * 2 + 2) % sampleGirls.length], "F", true, true, 115),
          ]
        : [],
    });
  });

  if (added.length === 0) return 0;
  storeState = { ...storeState, teams: [...storeState.teams, ...added] };
  notify();
  return added.length;
}

/** 创建仅定队数的占位签位（A+B互通：报名页与阶段编排页均可直接创建并立刻编排） */
export function createPlaceholderSlots(
  tournamentId: string,
  unitId: string,
  count: number
): number {
  const safeCount = Math.max(2, Math.min(32, Math.round(count)));
  const existing = storeState.teams.filter((t) => t.unitId === unitId);
  const maxSlot = existing.reduce((acc, t) => Math.max(acc, t.slotIndex ?? 0), 0);
  const added: WorkflowTeam[] = [];
  for (let i = 1; i <= safeCount; i += 1) {
    const slotIndex = maxSlot + i;
    added.push({
      id: `slot-${Date.now()}-${slotIndex}`,
      tournamentId,
      unitId,
      name: `签位 ${slotIndex}`,
      shortName: `签${slotIndex}`,
      coachName: "待落位",
      approved: true,
      status: "approved",
      entryState: "PLACEHOLDER",
      slotIndex,
      students: [],
    });
  }

  const unitTeamsAfter = [...existing, ...added].filter((t) => t.approved);
  const mid = Math.ceil(unitTeamsAfter.length / 2);
  const nextStages = storeState.stages.map((s) => {
    if (s.unitId !== unitId || s.format !== "GROUP_ROUND_ROBIN") return s;
    const assignedCount = s.groups.reduce((sum, g) => sum + g.teamIds.length, 0);
    if (assignedCount >= unitTeamsAfter.length) return s;
    return {
      ...s,
      groups: [
        { groupLabel: "A组", teamIds: unitTeamsAfter.slice(0, mid).map((t) => t.id) },
        { groupLabel: "B组", teamIds: unitTeamsAfter.slice(mid).map((t) => t.id) },
      ].filter((g) => g.teamIds.length > 0),
    };
  });

  storeState = {
    ...storeState,
    teams: [...storeState.teams, ...added],
    stages: nextStages,
  };
  notify();
  return added.length;
}

/** 将占位签位原地落位为真实班队（保留 team.id 以保持已编排赛程不断链） */
export function assignPlaceholderSlot(
  placeholderTeamId: string,
  teamName: string,
  coachName: string,
  importFullRoster: boolean
): boolean {
  const trimmedName = teamName.trim();
  if (!trimmedName) return false;
  const sampleBoys = ["张宇航", "李明哲", "王俊凯", "刘浩然", "陈子昂", "杨景轩"];
  const sampleGirls = ["周雨彤", "林诗语", "赵若熙", "黄思琪", "吴欣怡", "徐梦涵"];
  let updated = false;
  storeState = {
    ...storeState,
    teams: storeState.teams.map((t, idx) => {
      if (t.id !== placeholderTeamId) return t;
      updated = true;
      const students = importFullRoster
        ? [
            makeStudent(t.id, 1, sampleBoys[idx % sampleBoys.length], "M", true, true, 166),
            makeStudent(t.id, 2, sampleBoys[(idx + 1) % sampleBoys.length], "M", true, true, 141),
            makeStudent(t.id, 3, sampleBoys[(idx + 2) % sampleBoys.length], "M", true, true, 116),
            makeStudent(t.id, 4, sampleGirls[idx % sampleGirls.length], "F", true, true, 162),
            makeStudent(t.id, 5, sampleGirls[(idx + 1) % sampleGirls.length], "F", true, true, 138),
            makeStudent(t.id, 6, sampleGirls[(idx + 2) % sampleGirls.length], "F", true, true, 114),
          ]
        : t.students;
      return {
        ...t,
        name: trimmedName,
        shortName: trimmedName.slice(0, 4),
        coachName: coachName.trim() || "班主任/体育老师",
        entryState: students.length > 0 ? "ROSTER_READY" : "ENTITY_EMPTY",
        students,
      };
    }),
  };
  if (updated) notify();
  return updated;
}

/** 一键随机抽签落位当前组别的所有占位签位 */
export function autoDrawPlaceholders(unitId: string, gradeLabel: string): number {
  const unitTeams = storeState.teams.filter((t) => t.unitId === unitId);
  const placeholders = unitTeams.filter((t) => getTeamEntryState(t) === "PLACEHOLDER");
  if (placeholders.length === 0) return 0;

  const existingNames = new Set(unitTeams.map((t) => t.name));
  const candidates: string[] = [];
  for (let i = 1; i <= 20; i += 1) {
    const candidate = `${gradeLabel}${i}班`;
    if (!existingNames.has(candidate)) {
      candidates.push(candidate);
    }
  }
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  let count = 0;
  placeholders.forEach((ph, idx) => {
    const name = shuffled[idx] ?? `${gradeLabel}联队${idx + 1}`;
    if (assignPlaceholderSlot(ph.id, name, "抽签落位教练", false)) {
      count += 1;
    }
  });
  return count;
}

export function toggleStudentExempt(teamId: string, studentId: string): void {
  storeState = {
    ...storeState,
    teams: storeState.teams.map((t) =>
      t.id !== teamId
        ? t
        : {
            ...t,
            students: t.students.map((s) =>
              s.id === studentId ? { ...s, exempt: !s.exempt } : s
            ),
          }
    ),
  };
  notify();
}

export function removeStudentFromTeam(teamId: string, studentId: string): void {
  storeState = {
    ...storeState,
    teams: storeState.teams.map((t) => {
      if (t.id !== teamId) return t;
      const nextStudents = t.students.filter((s) => s.id !== studentId);
      return {
        ...t,
        students: nextStudents,
        entryState: nextStudents.length > 0 ? "ROSTER_READY" : "ENTITY_EMPTY",
      };
    }),
  };
  notify();
}

/** Excel / CSV 批量导入（支持全赛事总表与兼项上限校验） */
export function batchImportExcelRows(
  tournamentId: string,
  rows: Array<{
    unitId: string;
    teamName: string;
    studentName: string;
    gender: GenderCode;
    studentNo?: string;
    insured?: boolean;
    baselineScore?: number;
  }>,
  options?: { maxIndividualEvents?: number; individualUnitIds?: Set<string> }
): { imported: number; skipped: number; errors: string[] } {
  const maxLimit = options?.maxIndividualEvents ?? 0;
  const indSet = options?.individualUnitIds;
  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  let nextTeams = [...storeState.teams];

  rows.forEach((row, idx) => {
    const tName = row.teamName.trim();
    const sName = row.studentName.trim();
    if (!tName || !sName || !row.unitId) {
      skipped += 1;
      errors.push(`第 ${idx + 1} 行缺少队名/姓名或项目`);
      return;
    }

    if (maxLimit > 0 && indSet?.has(row.unitId)) {
      const enrolledIndUnits = new Set<string>();
      nextTeams
        .filter((t) => t.tournamentId === tournamentId && indSet.has(t.unitId))
        .forEach((t) => {
          if (
            t.students.some(
              (s) =>
                s.name === sName ||
                (row.studentNo && s.studentNo && s.studentNo === row.studentNo)
            )
          ) {
            enrolledIndUnits.add(t.unitId);
          }
        });
      if (!enrolledIndUnits.has(row.unitId) && enrolledIndUnits.size >= maxLimit) {
        skipped += 1;
        errors.push(`「${sName}」已达个人兼项上限（最多 ${maxLimit} 项），已跳过`);
        return;
      }
    }

    let teamIdx = nextTeams.findIndex(
      (t) => t.unitId === row.unitId && t.name === tName
    );
    if (teamIdx === -1) {
      const newTeamId = `team-imp-${Date.now()}-${idx}`;
      nextTeams.push({
        id: newTeamId,
        tournamentId,
        unitId: row.unitId,
        name: tName,
        shortName: tName.slice(0, 4),
        coachName: "批量导入老师",
        approved: true,
        status: "approved",
        entryState: "ROSTER_READY",
        students: [],
      });
      teamIdx = nextTeams.length - 1;
    }

    const targetTeam = nextTeams[teamIdx];
    const dup = targetTeam.students.some(
      (s) =>
        s.name === sName ||
        (row.studentNo && s.studentNo && s.studentNo === row.studentNo)
    );
    if (dup) {
      skipped += 1;
      return;
    }

    const newStudent: RosterStudent = {
      ...makeStudent(
        targetTeam.id,
        targetTeam.students.length + 1,
        sName,
        row.gender,
        row.insured ?? true,
        false,
        row.baselineScore
      ),
      studentNo: row.studentNo?.trim() || `${targetTeam.id.slice(-2)}${targetTeam.students.length + 1}`,
      consentSigned: false,
      signedAt: undefined,
    };
    nextTeams[teamIdx] = {
      ...targetTeam,
      entryState: "ROSTER_READY",
      students: [...targetTeam.students, newStudent],
    };
    imported += 1;
  });

  if (imported > 0) {
    storeState = { ...storeState, teams: nextTeams };
    notify();
  }
  return { imported, skipped, errors };
}

/** 赛事 × 学生级：一处签署知情同意书与核验保险，自动同步本生在全赛事的所有已报项目 */
export function signConsentAndInsuranceForStudent(
  tournamentId: string,
  match: { name: string; studentNo?: string },
  payload: { signConsent: boolean; insured: boolean; guardianPhone?: string }
): number {
  const trimmedName = match.name.trim();
  const trimmedNo = match.studentNo?.trim();
  if (!trimmedName) return 0;

  let hitUnits = 0;
  const nowStr = new Date().toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const nextTeams = storeState.teams.map((t) => {
    if (t.tournamentId !== tournamentId) return t;
    let changed = false;
    const students = t.students.map((s) => {
      const sameName = s.name === trimmedName;
      const sameNo = !trimmedNo || s.studentNo.toLowerCase().endsWith(trimmedNo.toLowerCase());
      if (sameName && sameNo) {
        changed = true;
        return {
          ...s,
          consentSigned: payload.signConsent ? true : s.consentSigned,
          insured: payload.insured ? true : s.insured,
          guardianPhone: payload.guardianPhone || s.guardianPhone,
          signedAt: payload.signConsent ? `今日 ${nowStr}` : s.signedAt,
        };
      }
      return s;
    });
    if (changed) {
      hitUnits += 1;
      return { ...t, students };
    }
    return t;
  });

  if (hitUnits > 0) {
    storeState = { ...storeState, teams: nextTeams };
    notify();
  }
  return hitUnits;
}

/** 家长端 H5 自主选报 + 同屏签署提交 */
export function submitParentH5Application(params: {
  tournamentId: string;
  unitIds: string[];
  teamName: string;
  studentName: string;
  gender: GenderCode;
  studentNo?: string;
  guardianPhone?: string;
  signConsent: boolean;
  insured: boolean;
  autoApprove?: boolean;
}): { addedUnits: number; updatedUnits: number } {
  const sName = params.studentName.trim();
  const tName = params.teamName.trim() || "自主报名代表队";
  if (!sName || params.unitIds.length === 0) return { addedUnits: 0, updatedUnits: 0 };

  let addedUnits = 0;
  let updatedUnits = 0;
  let nextTeams = [...storeState.teams];
  const nowStr = new Date().toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  params.unitIds.forEach((uid, idx) => {
    let tIdx = nextTeams.findIndex((t) => t.unitId === uid && t.name === tName);
    if (tIdx === -1) {
      const newTeamId = `team-h5-${Date.now()}-${idx}`;
      nextTeams.push({
        id: newTeamId,
        tournamentId: params.tournamentId,
        unitId: uid,
        name: tName,
        shortName: tName.slice(0, 4),
        coachName: "家长自主申报",
        approved: Boolean(params.autoApprove),
        status: params.autoApprove ? "approved" : "pending",
        entryState: "ROSTER_READY",
        students: [],
      });
      tIdx = nextTeams.length - 1;
    }

    const team = nextTeams[tIdx];
    const existingIdx = team.students.findIndex((s) => s.name === sName);
    if (existingIdx >= 0) {
      const students = team.students.map((s, si) =>
        si !== existingIdx
          ? s
          : {
              ...s,
              consentSigned: params.signConsent || s.consentSigned,
              insured: params.insured || s.insured,
              guardianPhone: params.guardianPhone || s.guardianPhone,
              signedAt: params.signConsent ? `今日 ${nowStr}` : s.signedAt,
            }
      );
      nextTeams[tIdx] = { ...team, students, entryState: "ROSTER_READY" };
      updatedUnits += 1;
    } else {
      const st: RosterStudent = {
        ...makeStudent(
          team.id,
          team.students.length + 1,
          sName,
          params.gender,
          params.insured,
          params.signConsent
        ),
        studentNo: params.studentNo?.trim() || `H5${String(team.students.length + 1).padStart(2, "0")}`,
        guardianPhone: params.guardianPhone,
        signedAt: params.signConsent ? `今日 ${nowStr}` : undefined,
      };
      nextTeams[tIdx] = {
        ...team,
        entryState: "ROSTER_READY",
        students: [...team.students, st],
      };
      addedUnits += 1;
    }
  });

  storeState = { ...storeState, teams: nextTeams };
  notify();
  return { addedUnits, updatedUnits };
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
            entryState: "ROSTER_READY",
            students: [
              ...t.students,
              makeStudent(teamId, t.students.length + 1, trimmed, gender, true, false),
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
  presetKey: "census_then_tiered_pk" | "ranking_then_ko" | "group_then_ko" | "single_ranking"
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
    tierStrategy: "CLASS_TERTILES",
    fairRotation: true,
  };

  let createdStages: WorkflowStage[] = [];
  if (presetKey === "census_then_tiered_pk") {
    createdStages = [
      {
        id: `stg-${Date.now()}-1`,
        tournamentId,
        unitId,
        order: 1,
        name: "第一阶段：全员普测排位赛（全班均分取前 4 名 + 沉淀基线）",
        format: "RANKING_ROUND",
        groups: [],
        advanceCountPerGroup: 4,
        samplingRule: {
          enabled: false,
          sampleSize: 10,
          balanceGender: false,
          tierStrategy: "CLASS_TERTILES",
          fairRotation: true,
        },
      },
      {
        id: `stg-${Date.now()}-2`,
        tournamentId,
        unitId,
        order: 2,
        name: "第二阶段：分档点将四强淘汰赛（每班 10 人男女各半）",
        format: "KNOCKOUT",
        groups: [],
        advanceCountPerGroup: 1,
        samplingRule: {
          enabled: true,
          sampleSize: 10,
          balanceGender: true,
          tierStrategy: "CLASS_TERTILES",
          fairRotation: true,
        },
      },
    ];
  } else if (presetKey === "ranking_then_ko") {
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

export type TierColor = "emerald" | "blue" | "amber" | "slate";

export interface TieredPlayerPick {
  student: RosterStudent;
  tierKey: string;
  tierLabel: string;
  tierColor: TierColor;
}

const GB_TIER_DEFS: Array<{ key: string; label: string; min: number; color: TierColor }> = [
  { key: "GB_EXCELLENT", label: "优秀", min: 155, color: "emerald" },
  { key: "GB_GOOD", label: "良好", min: 135, color: "blue" },
  { key: "GB_PASS", label: "及格", min: 112, color: "amber" },
  { key: "GB_DEVELOP", label: "待提升", min: -Infinity, color: "slate" },
];

const CLASS_TIER_DEFS: Array<{ key: string; label: string; color: TierColor }> = [
  { key: "TIER_A", label: "A 高段", color: "emerald" },
  { key: "TIER_B", label: "B 中段", color: "blue" },
  { key: "TIER_C", label: "C 潜力段", color: "amber" },
];

/** 按分档策略为队伍内有效（非免测）学生划分成绩档位 */
export function classifyTeamStudentsByTier(
  students: RosterStudent[],
  strategy: TierStrategy = "CLASS_TERTILES"
): TieredPlayerPick[] {
  const active = students.filter((s) => !s.exempt);
  if (active.length === 0) return [];

  const withScore = active.filter((s) => typeof s.baselineScore === "number");
  if (withScore.length < Math.ceil(active.length / 2)) {
    // 冷启动兜底：无足够基线成绩时不硬性划档
    return active.map((s) => ({
      student: s,
      tierKey: "COLD_START",
      tierLabel: "冷启动池",
      tierColor: "slate",
    }));
  }

  if (strategy === "GB_FOUR_TIERS") {
    return active.map((s) => {
      const val = s.baselineScore ?? 120;
      const hit = GB_TIER_DEFS.find((d) => val >= d.min) ?? GB_TIER_DEFS[3];
      return {
        student: s,
        tierKey: hit.key,
        tierLabel: hit.label,
        tierColor: hit.color,
      };
    });
  }

  // 班内成绩均分 3 档：A 高段 / B 中段 / C 潜力段
  const sorted = [...active].sort(
    (a, b) => (b.baselineScore ?? 0) - (a.baselineScore ?? 0)
  );
  const total = sorted.length;
  const rankMap = new Map<string, number>();
  sorted.forEach((s, idx) => rankMap.set(s.id, idx));

  return active.map((s) => {
    const pos = rankMap.get(s.id) ?? 0;
    const tierIdx = total <= 2 ? 0 : Math.min(2, Math.floor((pos * 3) / total));
    const def = CLASS_TIER_DEFS[tierIdx];
    return {
      student: s,
      tierKey: def.key,
      tierLabel: def.label,
      tierColor: def.color,
    };
  });
}

function sortPoolForFairDraw(pool: TieredPlayerPick[], fairRotation: boolean): TieredPlayerPick[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  if (!fairRotation) return shuffled;
  return shuffled.sort((a, b) => {
    const cntDiff = (a.student.appearCount ?? 0) - (b.student.appearCount ?? 0);
    if (cntDiff !== 0) return cntDiff;
    const aLast = a.student.lastMatchPlayed ? 1 : 0;
    const bLast = b.student.lastMatchPlayed ? 1 : 0;
    return aLast - bLast;
  });
}

function drawFromSinglePool(
  classified: TieredPlayerPick[],
  quota: number,
  strategy: TierStrategy,
  fairRotation: boolean
): TieredPlayerPick[] {
  if (classified.length <= quota) return [...classified];

  const isCold = classified.every((c) => c.tierKey === "COLD_START");
  if (isCold) {
    return sortPoolForFairDraw(classified, fairRotation).slice(0, quota);
  }

  const tierOrder =
    strategy === "GB_FOUR_TIERS"
      ? GB_TIER_DEFS.map((t) => t.key)
      : CLASS_TIER_DEFS.map((t) => t.key);

  const buckets = new Map<string, TieredPlayerPick[]>();
  tierOrder.forEach((k) => buckets.set(k, []));
  classified.forEach((item) => {
    const arr = buckets.get(item.tierKey);
    if (arr) arr.push(item);
    else buckets.set(item.tierKey, [item]);
  });

  // 按档位均分目标名额，余数优先分配到中段
  const kCount = tierOrder.length;
  const base = Math.floor(quota / kCount);
  let rem = quota % kCount;
  const midFirstOrder =
    kCount === 3 ? [1, 2, 0] : kCount === 4 ? [1, 2, 0, 3] : [0];
  const desired = new Array<number>(kCount).fill(base);
  for (let i = 0; i < midFirstOrder.length && rem > 0; i += 1) {
    desired[midFirstOrder[i]] += 1;
    rem -= 1;
  }

  const chosen: TieredPlayerPick[] = [];
  const chosenIds = new Set<string>();
  let deficit = 0;

  tierOrder.forEach((key, idx) => {
    const candidates = sortPoolForFairDraw(buckets.get(key) ?? [], fairRotation);
    const want = desired[idx];
    const take = candidates.slice(0, want);
    take.forEach((p) => {
      chosen.push(p);
      chosenIds.add(p.student.id);
    });
    if (take.length < want) {
      deficit += want - take.length;
    }
  });

  // 相邻档顺延补齐缺额
  if (deficit > 0) {
    const remaining = sortPoolForFairDraw(
      classified.filter((c) => !chosenIds.has(c.student.id)),
      fairRotation
    );
    chosen.push(...remaining.slice(0, deficit));
  }

  return chosen.slice(0, quota);
}

/** 分档点将：按策略与男女二维分层/公平轮换为单场抽取首发阵容 */
export function drawTieredLineupForTeam(
  team: WorkflowTeam,
  rule: SamplingRule
): TieredPlayerPick[] {
  const strategy: TierStrategy = rule.tierStrategy ?? "CLASS_TERTILES";
  const fairRotation = rule.fairRotation ?? true;
  const activeStudents = team.students.filter((s) => !s.exempt);
  const allClassified = classifyTeamStudentsByTier(activeStudents, strategy);

  if (!rule.enabled) {
    return allClassified;
  }

  const targetCount = Math.max(1, rule.sampleSize);
  if (allClassified.length <= targetCount) {
    return allClassified;
  }

  if (!rule.balanceGender) {
    return drawFromSinglePool(allClassified, targetCount, strategy, fairRotation);
  }

  const halfMale = Math.ceil(targetCount / 2);
  const malePool = classifyTeamStudentsByTier(
    activeStudents.filter((s) => s.gender === "M"),
    strategy
  );
  const femalePool = classifyTeamStudentsByTier(
    activeStudents.filter((s) => s.gender === "F"),
    strategy
  );

  const maleQuota = Math.min(halfMale, malePool.length);
  const femaleQuota = Math.min(targetCount - maleQuota, femalePool.length);

  const pickedMales = drawFromSinglePool(malePool, maleQuota, strategy, fairRotation);
  const pickedFemales = drawFromSinglePool(femalePool, femaleQuota, strategy, fairRotation);
  const combined = [...pickedMales, ...pickedFemales];

  if (combined.length < targetCount) {
    const usedIds = new Set(combined.map((p) => p.student.id));
    const overflow = sortPoolForFairDraw(
      allClassified.filter((c) => !usedIds.has(c.student.id)),
      fairRotation
    );
    combined.push(...overflow.slice(0, targetCount - combined.length));
  }

  return combined.slice(0, targetCount);
}

/** 同档平替：某学生赛前突发请假时，仅替换该生，优先同性别同档位未出场顺延顶替 */
export function substitutePlayerInSameTier(
  team: WorkflowTeam,
  currentPicks: TieredPlayerPick[],
  outStudentId: string,
  rule: SamplingRule
): {
  nextPicks: TieredPlayerPick[];
  replacement?: TieredPlayerPick;
  fallbackUsed: boolean;
} {
  const targetIdx = currentPicks.findIndex((p) => p.student.id === outStudentId);
  if (targetIdx === -1) {
    return { nextPicks: currentPicks, fallbackUsed: false };
  }

  const strategy: TierStrategy = rule.tierStrategy ?? "CLASS_TERTILES";
  const fairRotation = rule.fairRotation ?? true;
  const outPick = currentPicks[targetIdx];
  const currentIds = new Set(currentPicks.map((p) => p.student.id));
  const fullClassified = classifyTeamStudentsByTier(team.students, strategy);
  const available = fullClassified.filter((c) => !currentIds.has(c.student.id));

  if (available.length === 0) {
    return { nextPicks: currentPicks, fallbackUsed: false };
  }

  // 1. 优先同性别 + 同档位
  let candidates = available.filter(
    (c) => c.student.gender === outPick.student.gender && c.tierKey === outPick.tierKey
  );
  let fallbackUsed = false;

  // 2. 次选同性别相邻档位
  if (candidates.length === 0) {
    candidates = available.filter((c) => c.student.gender === outPick.student.gender);
    fallbackUsed = true;
  }

  // 3. 再退化为全队未出场顺延
  if (candidates.length === 0) {
    candidates = available;
    fallbackUsed = true;
  }

  const replacement = sortPoolForFairDraw(candidates, fairRotation)[0];
  const nextPicks = currentPicks.map((p, idx) => (idx === targetIdx ? replacement : p));
  return { nextPicks, replacement, fallbackUsed };
}

export function pickSampledPlayersForTeam(
  team: WorkflowTeam,
  rule: SamplingRule
): RosterStudent[] {
  return drawTieredLineupForTeam(team, rule).map((p) => p.student);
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
            matchKind: "VERSUS",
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
    // 成绩排位赛：每班独立 1 条普测记录（非对阵），全员参与测试计均值与个人基线
    unitTeams.forEach((team, idx) => {
      no += 1;
      created.push({
        id: `m-${Date.now()}-${no}`,
        tournamentId: stage.tournamentId,
        unitId: stage.unitId,
        stageId: stage.id,
        stageName: stage.name,
        matchKind: "RANKING_TEST",
        roundLabel: `全员普测排位 · 第${idx + 1}班`,
        matchNo: no,
        homeTeamId: team.id,
        status: "unscheduled",
        forfeitSide: null,
        homeScores: toPlayerScores(team),
        awayScores: [],
        updatedAt: nowStamp(),
      });
    });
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
        matchKind: "VERSUS",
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
      if (m.matchKind === "RANKING_TEST") {
        return {
          ...m,
          homeScores,
          awayScores: [],
          homeFinalScore: computeTeamMatchScore(homeScores, aggregateMethod),
          awayFinalScore: undefined,
          updatedAt: nowStamp(),
        };
      }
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
  const targetMatch = storeState.matches.find((m) => m.id === matchId);
  const nextMatches = storeState.matches.map((m) => {
    if (m.id !== matchId) return m;
    const isRanking = m.matchKind === "RANKING_TEST";
    return {
      ...m,
      status: "finished" as MatchStatus,
      homeFinalScore: computeTeamMatchScore(m.homeScores, aggregateMethod),
      awayFinalScore: isRanking
        ? undefined
        : computeTeamMatchScore(m.awayScores, aggregateMethod),
      updatedAt: nowStamp(),
    };
  });

  // 普测排位完赛时，自动将本班全员有效实测成绩沉淀为学生基线分（供后续分档点将使用）
  let nextTeams = storeState.teams;
  if (targetMatch?.matchKind === "RANKING_TEST" && targetMatch.homeTeamId) {
    const scoreByStudentId = new Map<string, number>();
    targetMatch.homeScores.forEach((s) => {
      if (typeof s.score === "number" && !Number.isNaN(s.score)) {
        scoreByStudentId.set(s.studentId, s.score);
      }
    });
    if (scoreByStudentId.size > 0) {
      nextTeams = storeState.teams.map((t) =>
        t.id !== targetMatch.homeTeamId
          ? t
          : {
              ...t,
              students: t.students.map((st) =>
                scoreByStudentId.has(st.id)
                  ? { ...st, baselineScore: scoreByStudentId.get(st.id) }
                  : st
              ),
            }
      );
    }
  }

  storeState = {
    ...storeState,
    teams: nextTeams,
    matches: nextMatches,
  };
  notify();
}

/** 计算成绩排位阶段（非对阵，如全员普测排位赛）各班均分排名 */
export function computeRankingStageBoard(
  state: WorkflowStoreState,
  unitId: string,
  aggregateMethod: AggregateMethod = "AVG"
): RankingStageRow[] {
  const rankingStage = state.stages.find(
    (s) => s.unitId === unitId && s.format === "RANKING_ROUND"
  );
  if (!rankingStage) return [];

  const unitTeams = state.teams.filter((t) => t.unitId === unitId && t.approved);
  const rankingMatches = state.matches.filter(
    (m) =>
      m.unitId === unitId &&
      (m.stageId === rankingStage.id || m.matchKind === "RANKING_TEST")
  );

  const rows: RankingStageRow[] = unitTeams.map((team) => {
    const match = rankingMatches.find((m) => m.homeTeamId === team.id);
    const activeStudents = team.students.filter((s) => !s.exempt);
    const validScores = (match?.homeScores ?? []).filter(
      (s) => typeof s.score === "number" && !Number.isNaN(s.score)
    );
    const avgScore =
      match?.status === "finished"
        ? match.homeFinalScore ?? computeTeamMatchScore(match.homeScores, aggregateMethod)
        : validScores.length > 0
        ? computeTeamMatchScore(validScores, aggregateMethod)
        : 0;
    const bestIndividualScore =
      validScores.length > 0
        ? Math.max(...validScores.map((s) => s.score ?? 0))
        : 0;
    return {
      teamId: team.id,
      teamName: team.name,
      matchId: match?.id,
      totalStudents: activeStudents.length || match?.homeScores.length || 0,
      testedCount: validScores.length,
      avgScore,
      bestIndividualScore,
      baselineReady: match?.status === "finished" && validScores.length > 0,
      finished: match?.status === "finished",
    };
  });

  return rows.sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (b.avgScore !== a.avgScore) return b.avgScore - a.avgScore;
    return b.bestIndividualScore - a.bestIndividualScore;
  });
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
      m.matchKind !== "RANKING_TEST" &&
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
