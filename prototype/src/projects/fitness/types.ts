import type { SharedAuditEntry, SharedSeasonBase } from "@/platform/domain";

export type FitnessMetricKey =
  | "heightCm"
  | "weightKg"
  | "bmi"
  | "vitalCapacity"
  | "sprint50m"
  | "sitAndReach"
  | "standingLongJump"
  | "pullUpOrSitUp"
  | "enduranceRun";

export type FitnessGradeId = "g10" | "g11" | "g12";

export type ScoreDataSource =
  | "official_pre"
  | "official_challenge"
  | "knockout_demo"
  | "self_checkin";

export type CaptureMode = "manual" | "batch_import" | "offline_sync" | "device";

export type ExemptionStatus = "normal" | "exempt" | "deferred";

export type GradeLevel = "优秀" | "良好" | "及格" | "不及格";

export interface FitnessSeasonConfig extends SharedSeasonBase {
  mergeWithSportsMeet: boolean;
  enabledLevels: {
    pre: boolean;
    challenge: boolean;
    knockout: boolean;
    districtAudit: boolean;
  };
  commissionerName: string;
  totalHoursBudget: number;
  serviceDeliverables: {
    id: string;
    title: string;
    timing: string;
    hours: number;
    done: boolean;
  }[];
}

export interface FitnessGradeInfo {
  id: FitnessGradeId;
  name: string;
  shortName: string;
  stageLabel: string;
}

export interface FitnessClass {
  id: string;
  gradeId: FitnessGradeId;
  name: string;
  leadTeacher: string;
  guideTeacher: string;
  targetCount: number;
}

export interface FitnessStudent {
  id: string;
  studentNo: string;
  name: string;
  gender: "男" | "女";
  gradeId: FitnessGradeId;
  classId: string;
  exemption: ExemptionStatus;
  exemptionReason?: string;
}

export interface FitnessStandardMetricDef {
  key: FitnessMetricKey;
  label: string;
  unit: string;
  weight: number;
  rankable: boolean;
  category: "形态机能" | "速度" | "柔韧" | "爆发" | "力量" | "耐力";
  genderNote?: string;
  lowerIsBetter?: boolean;
  validRange: [number, number];
  note: string;
}

export type FeaturedScoringMode = "计时" | "计数" | "达标" | "评委评分";

export interface FeaturedEventDef {
  id: string;
  name: string;
  category: "大赛推荐" | "球类技巧" | "跳绳类" | "体能挑战" | "传统体育" | "学校自建";
  scoringMode: FeaturedScoringMode;
  unit: string;
  sourcePriority: 1 | 2 | 3;
  approved: boolean;
  approvalNote?: string;
  isolatedFromReport: true;
  personalOnly: true;
}

export interface FitnessRoundRecord {
  id: string;
  studentId: string;
  roundId: string;
  roundLabel: string;
  source: ScoreDataSource;
  captureMode: CaptureMode;
  metrics: Partial<Record<FitnessMetricKey, number>>;
  metricScores: Partial<Record<FitnessMetricKey, number>>;
  totalScore: number;
  gradeLevel: GradeLevel;
  anomalyFlags: string[];
  recordedBy: string;
  recordedAt: string;
}

export interface FeaturedScoreRecord {
  id: string;
  studentId: string;
  eventId: string;
  rawValue: number;
  score: number;
  recordedAt: string;
}

export interface FitnessScheduleSession {
  id: string;
  title: string;
  gradeId: FitnessGradeId;
  roundType: "pre" | "challenge" | "knockout";
  mode: "随堂测" | "集中赛会式" | "合并校运会专区";
  date: string;
  slot: string;
  zone: string;
  metrics: FitnessMetricKey[];
  status: "已完成" | "已排期" | "待确认";
}

export interface ChallengeMatch {
  id: string;
  gradeId: FitnessGradeId;
  challengerClassId: string;
  targetClassId: string | "self";
  focusMetric: FitnessMetricKey;
  trainIntervalDays: number;
  date: string;
  status: "已完成" | "训练间隔中";
  beforeAvg: number;
  afterAvg?: number;
  note: string;
}

export type StratumTier = "high" | "mid" | "low";

export interface SampledSlot {
  slotId: string;
  studentId: string;
  studentName: string;
  gender: "男" | "女";
  tier: StratumTier;
  role: "starter" | "reserve";
  preTotalScore: number;
  previouslyPlayed: boolean;
}

export interface SubstitutionLog {
  id: string;
  time: string;
  tier: StratumTier;
  outStudentName: string;
  inStudentName: string;
  reason: string;
  operator: string;
  crossTierNote?: string;
}

export interface KnockoutTeamSample {
  id: string;
  roundNo: number;
  gradeId: FitnessGradeId;
  classId: string;
  seed: number;
  redrawCount: number;
  classAvgScore: number;
  sampleAvgScore: number;
  diffFromClass: number;
  starters: SampledSlot[];
  reserves: SampledSlot[];
  substitutions: SubstitutionLog[];
  locked: boolean;
  sampledAt: string;
}

export interface KnockoutPairing {
  id: string;
  gradeId: FitnessGradeId;
  roundNo: number;
  roundTitle: string;
  code: string;
  homeClassId: string;
  awayClassId: string | "BYE";
  metrics: FitnessMetricKey[];
  homeScore?: number;
  awayScore?: number;
  winnerClassId?: string;
  tieBreakerUsed?: string;
  status: "FINISHED" | "NOT_STARTED";
  byeReason?: string;
}

export interface DistrictSpotCheckItem {
  id: string;
  gradeId: FitnessGradeId;
  classId: string;
  metric: FitnessMetricKey;
  schoolReportedAvg: number;
  districtSpotAvg: number;
  deviationPct: number;
  verdict: "一致通过" | "轻微偏差" | "复核关注";
}

export interface FitnessState {
  season: FitnessSeasonConfig;
  grades: FitnessGradeInfo[];
  classes: FitnessClass[];
  students: FitnessStudent[];
  featuredEvents: FeaturedEventDef[];
  roundRecords: FitnessRoundRecord[];
  featuredRecords: FeaturedScoreRecord[];
  sessions: FitnessScheduleSession[];
  challenges: ChallengeMatch[];
  knockoutSamples: KnockoutTeamSample[];
  knockoutPairings: KnockoutPairing[];
  districtSpotChecks: DistrictSpotCheckItem[];
  auditLogs: SharedAuditEntry[];
  schoolSignedBy: string | null;
  schoolSignedAt: string | null;
  lastExportedAt: string | null;
  offlinePendingCount: number;
}
