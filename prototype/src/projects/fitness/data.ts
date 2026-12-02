import { computeRecordScores } from "./scoring";
import { runGradeStratifiedSampling } from "./stratifiedSampling";
import type {
  ChallengeMatch,
  DistrictSpotCheckItem,
  FeaturedEventDef,
  FeaturedScoreRecord,
  FitnessClass,
  FitnessGradeId,
  FitnessGradeInfo,
  FitnessMetricKey,
  FitnessRoundRecord,
  FitnessScheduleSession,
  FitnessSeasonConfig,
  FitnessState,
  FitnessStudent,
  KnockoutPairing,
} from "./types";

export const initialFitnessSeason: FitnessSeasonConfig = {
  id: "fit-2026",
  name: "2026-2027 学年北京市第十五中学体测联赛",
  academicYear: "2026-2027 学年",
  term: "第一学期（主窗口）",
  schoolName: "北京市第十五中学（高中部）",
  schoolStage: "高中",
  mainWindowStart: "2026-09-01",
  mainWindowEnd: "2026-12-31",
  extendWindowStart: "2027-03-01",
  extendWindowEnd: "2027-06-30",
  mergeWithSportsMeet: true,
  enabledLevels: {
    pre: true,
    challenge: true,
    knockout: true,
    districtAudit: true,
  },
  commissionerName: "陈思远（驻校赛事专员）",
  totalHoursBudget: 27,
  serviceDeliverables: [
    { id: "d1", title: "《体测联赛校情方案》（高一~高三）", timing: "学期初 · 3h", hours: 3, done: true },
    { id: "d2", title: "平台赛季、双赛道与分组配置", timing: "赛前 2 周 · 4h", hours: 4, done: true },
    { id: "d3", title: "学体网名单导入与免测核对", timing: "赛前 1 周 · 3h", hours: 3, done: true },
    { id: "d4", title: "体测记录表与秩序单打印包", timing: "赛前 1 周", hours: 0, done: true },
    { id: "d5", title: "体育组教师操作培训（2 小时）", timing: "赛前 1 周 · 3h", hours: 3, done: true },
    { id: "d6", title: "首场集中测试到校支持", timing: "第一轮 · 4h", hours: 4, done: true },
    { id: "d7", title: "多轮数据回收、异常核对与榜单打印版", timing: "赛中~每轮后3日 · 8h", hours: 8, done: false },
    { id: "d8", title: "学体网上报协助与学期数据分析报告", timing: "学期末 · 2h", hours: 2, done: false },
  ],
};

export const initialGrades: FitnessGradeInfo[] = [
  { id: "g10", name: "高一年级", shortName: "高一", stageLabel: "高中一年级 · 6 个班" },
  { id: "g11", name: "高二年级", shortName: "高二", stageLabel: "高中二年级 · 6 个班" },
  { id: "g12", name: "高三年级", shortName: "高三", stageLabel: "高中三年级 · 4 个班" },
];

export const initialClasses: FitnessClass[] = [
  { id: "c10-1", gradeId: "g10", name: "高一(1)班", leadTeacher: "周文博", guideTeacher: "刘志刚", targetCount: 24 },
  { id: "c10-2", gradeId: "g10", name: "高一(2)班", leadTeacher: "孙晓敏", guideTeacher: "刘志刚", targetCount: 24 },
  { id: "c10-3", gradeId: "g10", name: "高一(3)班", leadTeacher: "郑凯", guideTeacher: "韩雪梅", targetCount: 24 },
  { id: "c10-4", gradeId: "g10", name: "高一(4)班", leadTeacher: "吴雅琪", guideTeacher: "韩雪梅", targetCount: 24 },
  { id: "c10-5", gradeId: "g10", name: "高一(5)班", leadTeacher: "马俊杰", guideTeacher: "张建华", targetCount: 24 },
  { id: "c10-6", gradeId: "g10", name: "高一(6)班", leadTeacher: "林静怡", guideTeacher: "张建华", targetCount: 24 },

  { id: "c11-1", gradeId: "g11", name: "高二(1)班", leadTeacher: "徐海涛", guideTeacher: "刘志刚", targetCount: 16 },
  { id: "c11-2", gradeId: "g11", name: "高二(2)班", leadTeacher: "赵丽华", guideTeacher: "刘志刚", targetCount: 16 },
  { id: "c11-3", gradeId: "g11", name: "高二(3)班", leadTeacher: "郭志强", guideTeacher: "韩雪梅", targetCount: 16 },
  { id: "c11-4", gradeId: "g11", name: "高二(4)班", leadTeacher: "胡晓丹", guideTeacher: "韩雪梅", targetCount: 16 },
  { id: "c11-5", gradeId: "g11", name: "高二(5)班", leadTeacher: "何宗伟", guideTeacher: "张建华", targetCount: 16 },
  { id: "c11-6", gradeId: "g11", name: "高二(6)班", leadTeacher: "罗思雨", guideTeacher: "张建华", targetCount: 16 },

  { id: "c12-1", gradeId: "g12", name: "高三(1)班", leadTeacher: "沈志明", guideTeacher: "刘志刚", targetCount: 16 },
  { id: "c12-2", gradeId: "g12", name: "高三(2)班", leadTeacher: "唐诗语", guideTeacher: "刘志刚", targetCount: 16 },
  { id: "c12-3", gradeId: "g12", name: "高三(3)班", leadTeacher: "傅文涛", guideTeacher: "韩雪梅", targetCount: 16 },
  { id: "c12-4", gradeId: "g12", name: "高三(4)班", leadTeacher: "曾晓琳", guideTeacher: "韩雪梅", targetCount: 16 },
];

export const PRESET_FEATURED_LIBRARY: Omit<FeaturedEventDef, "id" | "approved" | "approvalNote">[] = [
  {
    name: "双摇跳绳挑战（1 分钟）",
    category: "大赛推荐",
    scoringMode: "计数",
    unit: "次",
    sourcePriority: 1,
    isolatedFromReport: true,
    personalOnly: true,
  },
  {
    name: "篮球运球绕杆",
    category: "球类技巧",
    scoringMode: "计时",
    unit: "秒",
    sourcePriority: 2,
    isolatedFromReport: true,
    personalOnly: true,
  },
  {
    name: "排球对墙连续垫球",
    category: "球类技巧",
    scoringMode: "计数",
    unit: "次",
    sourcePriority: 2,
    isolatedFromReport: true,
    personalOnly: true,
  },
  {
    name: "平板支撑耐力赛",
    category: "体能挑战",
    scoringMode: "计时",
    unit: "秒",
    sourcePriority: 2,
    isolatedFromReport: true,
    personalOnly: true,
  },
  {
    name: "八段锦个人展示",
    category: "传统体育",
    scoringMode: "评委评分",
    unit: "分",
    sourcePriority: 2,
    isolatedFromReport: true,
    personalOnly: true,
  },
];

export const initialFeaturedEvents: FeaturedEventDef[] = [
  {
    id: "fe-1",
    name: "双摇跳绳挑战（1 分钟）",
    category: "大赛推荐",
    scoringMode: "计数",
    unit: "次",
    sourcePriority: 1,
    approved: true,
    approvalNote: "健康活力大赛通知推荐个人项目",
    isolatedFromReport: true,
    personalOnly: true,
  },
  {
    id: "fe-2",
    name: "平板支撑耐力赛",
    category: "体能挑战",
    scoringMode: "计时",
    unit: "秒",
    sourcePriority: 2,
    approved: true,
    approvalNote: "特色项目库选用 · 个人独立完成",
    isolatedFromReport: true,
    personalOnly: true,
  },
];

const SURNAMES = [
  "张", "王", "李", "赵", "刘", "陈", "杨", "黄", "周", "吴",
  "徐", "孙", "马", "朱", "胡", "林", "郭", "何", "高", "罗",
  "郑", "梁", "谢", "宋", "唐", "许", "邓", "冯", "韩", "曹",
];
const MALE_NAMES = ["宇轩", "浩然", "子墨", "梓豪", "俊杰", "天佑", "思源", "铭哲", "嘉懿", "文博", "泽宇", "一鸣"];
const FEMALE_NAMES = ["欣怡", "梓涵", "诗涵", "雨桐", "佳怡", "语嫣", "若曦", "晓萱", "思雨", "可馨", "梦琪", "婧琪"];

function deterministicFloat(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function generateStudentsAndRecords(): {
  students: FitnessStudent[];
  roundRecords: FitnessRoundRecord[];
  featuredRecords: FeaturedScoreRecord[];
} {
  const students: FitnessStudent[] = [];
  const roundRecords: FitnessRoundRecord[] = [];
  const featuredRecords: FeaturedScoreRecord[] = [];

  initialClasses.forEach((cls, classIdx) => {
    const half = cls.targetCount / 2;
    const classBias = (classIdx % 6 === 0 ? 4 : classIdx % 6 === 1 ? 2 : classIdx % 6 === 5 ? -3 : 0);

    for (let i = 0; i < cls.targetCount; i++) {
      const gender: "男" | "女" = i < half ? "男" : "女";
      const gIdx = gender === "男" ? i : i - half;
      const sName =
        SURNAMES[(classIdx * 7 + i * 3) % SURNAMES.length] +
        (gender === "男" ? MALE_NAMES[gIdx % MALE_NAMES.length] : FEMALE_NAMES[gIdx % FEMALE_NAMES.length]);
      const studentId = `${cls.id}-s${String(i + 1).padStart(2, "0")}`;
      const studentNo = `2026${cls.gradeId.slice(1)}${String((classIdx % 6) + 1).padStart(2, "0")}${String(i + 1).padStart(2, "0")}`;

      // 设置极少数免测/缓测样本（集中于高二/高三，确保高一保持 24 人满员抽样样本）
      let exemption: "normal" | "exempt" | "deferred" = "normal";
      let exemptionReason: string | undefined;
      if (cls.id === "c11-4" && i === 15) {
        exemption = "deferred";
        exemptionReason = "脚踝扭伤校医建议缓测";
      } else if (cls.id === "c12-3" && i === 15) {
        exemption = "exempt";
        exemptionReason = "持医院免体证明已核准";
      }

      students.push({
        id: studentId,
        studentNo,
        name: sName,
        gender,
        gradeId: cls.gradeId,
        classId: cls.id,
        exemption,
        exemptionReason,
      });

      if (exemption !== "normal") continue;

      // 能力梯队分布：保证每班高/中/低分分布均匀，符合分层抽样要求
      const tierRank = gIdx % 3; // 0=强, 1=中, 2=弱
      const r1 = deterministicFloat(classIdx * 100 + i * 7 + 1);
      const r2 = deterministicFloat(classIdx * 100 + i * 11 + 2);
      const tierShift = tierRank === 0 ? 1.0 : tierRank === 1 ? 0.55 : 0.22;
      const lvl = Math.max(0.05, Math.min(0.98, tierShift + (r1 - 0.5) * 0.14 + classBias * 0.015));

      const metrics: Partial<Record<FitnessMetricKey, number>> =
        gender === "男"
          ? {
              bmi: Number((18.5 + r2 * 4.2).toFixed(1)),
              vitalCapacity: Math.round(3100 + lvl * 1600),
              sprint50m: Number((8.5 - lvl * 1.65).toFixed(2)),
              sitAndReach: Number((6.5 + lvl * 16.5).toFixed(1)),
              standingLongJump: Math.round(208 + lvl * 60),
              pullUpOrSitUp: Math.round(8 + lvl * 11),
              enduranceRun: Math.round(262 - lvl * 64),
            }
          : {
              bmi: Number((18.0 + r2 * 3.8).toFixed(1)),
              vitalCapacity: Math.round(2200 + lvl * 1100),
              sprint50m: Number((9.6 - lvl * 1.85).toFixed(2)),
              sitAndReach: Number((8.5 + lvl * 15.5).toFixed(1)),
              standingLongJump: Math.round(154 + lvl * 49),
              pullUpOrSitUp: Math.round(27 + lvl * 28),
              enduranceRun: Math.round(258 - lvl * 62),
            };

      // 制造 3 条可控异常值供「异常核对」页演示
      if (cls.id === "c10-3" && i === 4) {
        metrics.sprint50m = 4.9; // 超范围异常
      }
      if (cls.id === "c11-2" && i === 3) {
        delete metrics.enduranceRun; // 缺测异常
      }
      if (cls.id === "c12-1" && i === 2) {
        metrics.sitAndReach = 38.5; // 超范围异常
      }

      const scored = computeRecordScores(metrics, gender, cls.gradeId);
      roundRecords.push({
        id: `rec-pre-${studentId}`,
        studentId,
        roundId: "r-pre",
        roundLabel: "预选赛（全员基准）",
        source: "official_pre",
        captureMode: i % 5 === 0 ? "batch_import" : "manual",
        metrics,
        metricScores: scored.metricScores,
        totalScore: scored.totalScore,
        gradeLevel: scored.gradeLevel,
        anomalyFlags: scored.anomalyFlags,
        recordedBy: cls.guideTeacher,
        recordedAt: "2026-10-16 15:20",
      });

      // 高一(3)班、(5)班及高二(2)班部分学生有挑战赛刷新记录（用于进步榜与取最优溯源）
      if (
        (cls.id === "c10-3" || cls.id === "c10-5" || cls.id === "c11-2") &&
        i !== 4 &&
        i !== 3
      ) {
        const chMetrics = { ...metrics };
        if (chMetrics.sprint50m !== undefined) {
          chMetrics.sprint50m = Number((chMetrics.sprint50m - 0.18).toFixed(2));
        }
        if (chMetrics.sitAndReach !== undefined) {
          chMetrics.sitAndReach = Number((chMetrics.sitAndReach + 1.8).toFixed(1));
        }
        if (chMetrics.pullUpOrSitUp !== undefined) {
          chMetrics.pullUpOrSitUp = chMetrics.pullUpOrSitUp + (gender === "男" ? 2 : 4);
        }
        const chScored = computeRecordScores(chMetrics, gender, cls.gradeId);
        roundRecords.push({
          id: `rec-ch1-${studentId}`,
          studentId,
          roundId: "r-ch1",
          roundLabel: "第 1 轮挑战赛",
          source: "official_challenge",
          captureMode: "manual",
          metrics: chMetrics,
          metricScores: chScored.metricScores,
          totalScore: chScored.totalScore,
          gradeLevel: chScored.gradeLevel,
          anomalyFlags: chScored.anomalyFlags,
          recordedBy: cls.guideTeacher,
          recordedAt: "2026-11-06 16:10",
        });
      }

      // 增加 4 条课外锻炼打卡自报记录（仅激励展示，严格不进上报）
      if (i === 0 && cls.gradeId === "g10") {
        roundRecords.push({
          id: `rec-chk-${studentId}`,
          studentId,
          roundId: "r-checkin",
          roundLabel: "课外自测打卡",
          source: "self_checkin",
          captureMode: "offline_sync",
          metrics: { ...metrics, sprint50m: 6.75 },
          metricScores: { ...scored.metricScores, sprint50m: 100 },
          totalScore: Number((scored.totalScore + 4.5).toFixed(1)),
          gradeLevel: scored.gradeLevel,
          anomalyFlags: [],
          recordedBy: `${sName}（学生自报）`,
          recordedAt: "2026-11-12 19:30",
        });
      }

      // 特色项目示例成绩（仅限前 8 名报名特色赛道的同学）
      if (i < 8) {
        featuredRecords.push({
          id: `frec-1-${studentId}`,
          studentId,
          eventId: "fe-1",
          rawValue: Math.round(48 + lvl * 56),
          score: Math.round(62 + lvl * 36),
          recordedAt: "2026-11-08 15:40",
        });
        if (i < 5) {
          featuredRecords.push({
            id: `frec-2-${studentId}`,
            studentId,
            eventId: "fe-2",
            rawValue: Math.round(85 + lvl * 95),
            score: Math.round(64 + lvl * 34),
            recordedAt: "2026-11-08 16:05",
          });
        }
      }
    }
  });

  return { students, roundRecords, featuredRecords };
}

export function createInitialFitnessState(): FitnessState {
  const { students, roundRecords, featuredRecords } = generateStudentsAndRecords();

  const preScoresByStudent: Record<string, number> = {};
  roundRecords
    .filter((r) => r.source === "official_pre")
    .forEach((r) => {
      preScoresByStudent[r.studentId] = r.totalScore;
    });

  // 高一（6 班）生成首轮与第 2 轮（3 胜者 -> 1 预选名次优先轮空 + 1 场半决赛）预置演示数据
  const r1Sampling = runGradeStratifiedSampling({
    gradeId: "g10",
    roundNo: 1,
    classes: initialClasses,
    students,
    preScoresByStudent,
    previouslyPlayedIds: new Set<string>(),
    baseSeed: 20261115,
  });

  const r1Samples = r1Sampling.samples.map((s) => ({ ...s, locked: true }));
  const r1Played = new Set<string>();
  r1Samples.forEach((s) => s.starters.forEach((st) => r1Played.add(st.studentId)));

  // 第 2 轮仅对晋级的 3 个班（高一(1)班、高一(3)班、高一(5)班）重新分层抽样（优先未参赛学生）
  const r2Winners = ["c10-1", "c10-3", "c10-5"];
  const r2Sampling = runGradeStratifiedSampling({
    gradeId: "g10",
    roundNo: 2,
    classes: initialClasses.filter((c) => r2Winners.includes(c.id)),
    students,
    preScoresByStudent,
    previouslyPlayedIds: r1Played,
    baseSeed: 20261122,
  });

  const sessions: FitnessScheduleSession[] = [
    {
      id: "ses-1",
      title: "高一年级随堂形态与柔韧测试",
      gradeId: "g10",
      roundType: "pre",
      mode: "随堂测",
      date: "2026-10-12",
      slot: "体育课第 2-4 节",
      zone: "室内体育馆 A 区",
      metrics: ["bmi", "vitalCapacity", "sitAndReach"],
      status: "已完成",
    },
    {
      id: "ses-2",
      title: "高一预选赛速度爆发集中测",
      gradeId: "g10",
      roundType: "pre",
      mode: "集中赛会式",
      date: "2026-10-15",
      slot: "14:00 - 16:30",
      zone: "主田径场跑道 1-6 道 / 沙坑",
      metrics: ["sprint50m", "standingLongJump", "pullUpOrSitUp"],
      status: "已完成",
    },
    {
      id: "ses-3",
      title: "高一预选赛中长跑专场（错日安排）",
      gradeId: "g10",
      roundType: "pre",
      mode: "集中赛会式",
      date: "2026-10-17",
      slot: "14:30 - 16:30",
      zone: "400 米标准跑道（分男女批次）",
      metrics: ["enduranceRun"],
      status: "已完成",
    },
    {
      id: "ses-4",
      title: "高一/高二薄弱项班级挑战赛",
      gradeId: "g11",
      roundType: "challenge",
      mode: "集中赛会式",
      date: "2026-11-06",
      slot: "15:10 - 17:00",
      zone: "田径场东区（50m/跳远/引体区）",
      metrics: ["sprint50m", "sitAndReach", "pullUpOrSitUp"],
      status: "已完成",
    },
    {
      id: "ses-5",
      title: "校运会「体测专区」· 抽样淘汰赛半决赛",
      gradeId: "g10",
      roundType: "knockout",
      mode: "合并校运会专区",
      date: "2026-11-28",
      slot: "09:30 - 11:30",
      zone: "校运会体测专区 B1/B2 通道",
      metrics: ["sprint50m", "standingLongJump", "pullUpOrSitUp"],
      status: "已排期",
    },
  ];

  const challenges: ChallengeMatch[] = [
    {
      id: "ch-1",
      gradeId: "g10",
      challengerClassId: "c10-3",
      targetClassId: "c10-1",
      focusMetric: "sprint50m",
      trainIntervalDays: 14,
      date: "2026-11-06",
      status: "已完成",
      beforeAvg: 78.4,
      afterAvg: 83.2,
      note: "针对预选赛 50 米起跑偏弱，体育课 + 大课间专项摆臂/反应训练 2 周后迎战",
    },
    {
      id: "ch-2",
      gradeId: "g10",
      challengerClassId: "c10-5",
      targetClassId: "self",
      focusMetric: "pullUpOrSitUp",
      trainIntervalDays: 14,
      date: "2026-11-06",
      status: "已完成",
      beforeAvg: 74.1,
      afterAvg: 80.5,
      note: "向本班历史最好成绩发起自我突破挑战，全班男生引体平均提升 2 次",
    },
    {
      id: "ch-3",
      gradeId: "g11",
      challengerClassId: "c11-4",
      targetClassId: "c11-2",
      focusMetric: "sitAndReach",
      trainIntervalDays: 10,
      date: "2026-12-05",
      status: "训练间隔中",
      beforeAvg: 76.8,
      note: "当前处于 10 天课间拉伸训练期，期满开展挑战复测",
    },
  ];

  const knockoutPairings: KnockoutPairing[] = [
    {
      id: "kp-1",
      gradeId: "g10",
      roundNo: 1,
      roundTitle: "第 1 轮（6 进 3）",
      code: "K1-01",
      homeClassId: "c10-1",
      awayClassId: "c10-2",
      metrics: ["sprint50m", "standingLongJump", "pullUpOrSitUp"],
      homeScore: 268.5,
      awayScore: 259.0,
      winnerClassId: "c10-1",
      status: "FINISHED",
    },
    {
      id: "kp-2",
      gradeId: "g10",
      roundNo: 1,
      roundTitle: "第 1 轮（6 进 3）",
      code: "K1-02",
      homeClassId: "c10-3",
      awayClassId: "c10-4",
      metrics: ["sprint50m", "standingLongJump", "pullUpOrSitUp"],
      homeScore: 262.0,
      awayScore: 254.5,
      winnerClassId: "c10-3",
      status: "FINISHED",
    },
    {
      id: "kp-3",
      gradeId: "g10",
      roundNo: 1,
      roundTitle: "第 1 轮（6 进 3）",
      code: "K1-03",
      homeClassId: "c10-5",
      awayClassId: "c10-6",
      metrics: ["sprint50m", "standingLongJump", "pullUpOrSitUp"],
      homeScore: 258.0,
      awayScore: 249.0,
      winnerClassId: "c10-5",
      status: "FINISHED",
    },
    {
      id: "kp-4",
      gradeId: "g10",
      roundNo: 2,
      roundTitle: "第 2 轮（半决赛 · 3 队含 1 轮空）",
      code: "K2-BYE",
      homeClassId: "c10-1",
      awayClassId: "BYE",
      metrics: ["sprint50m", "standingLongJump", "pullUpOrSitUp"],
      winnerClassId: "c10-1",
      status: "FINISHED",
      byeReason: "高一(1)班预选赛年级第 1 且本赛季未轮空，按规则优先轮空直通决赛（不计本轮分数）",
    },
    {
      id: "kp-5",
      gradeId: "g10",
      roundNo: 2,
      roundTitle: "第 2 轮（半决赛 · 3 队含 1 轮空）",
      code: "K2-01",
      homeClassId: "c10-3",
      awayClassId: "c10-5",
      metrics: ["sprint50m", "standingLongJump", "pullUpOrSitUp"],
      status: "NOT_STARTED",
    },
  ];

  const districtSpotChecks: DistrictSpotCheckItem[] = [
    {
      id: "dsc-1",
      gradeId: "g10",
      classId: "c10-1",
      metric: "sprint50m",
      schoolReportedAvg: 84.6,
      districtSpotAvg: 83.9,
      deviationPct: -0.8,
      verdict: "一致通过",
    },
    {
      id: "dsc-2",
      gradeId: "g10",
      classId: "c10-3",
      metric: "standingLongJump",
      schoolReportedAvg: 81.2,
      districtSpotAvg: 80.5,
      deviationPct: -0.9,
      verdict: "一致通过",
    },
    {
      id: "dsc-3",
      gradeId: "g11",
      classId: "c11-2",
      metric: "sitAndReach",
      schoolReportedAvg: 79.8,
      districtSpotAvg: 76.2,
      deviationPct: -4.5,
      verdict: "轻微偏差",
    },
  ];

  return {
    season: initialFitnessSeason,
    grades: initialGrades,
    classes: initialClasses,
    students,
    featuredEvents: initialFeaturedEvents,
    roundRecords,
    featuredRecords,
    sessions,
    challenges,
    knockoutSamples: [...r1Samples, ...r2Sampling.samples],
    knockoutPairings,
    districtSpotChecks,
    auditLogs: [
      {
        id: "aud-1",
        time: "2026-11-15 14:00",
        operator: "陈思远",
        role: "赛事专员",
        action: "生成高一抽样淘汰赛第 1 轮分层代表队（Seed: 20261115）",
        detail: `6 班队间极差 ${r1Sampling.rangeDiff} 分，满足 ≤6.0 分标准`,
      },
      {
        id: "aud-2",
        time: "2026-11-22 10:20",
        operator: "陈思远",
        role: "赛事专员",
        action: "生成高一抽样淘汰赛第 2 轮名单（优先未参赛学生轮换）",
        detail: "奇数 3 队自动赋予预选赛第 1 名「高一(1)班」轮空优先权",
      },
    ],
    schoolSignedBy: null,
    schoolSignedAt: null,
    lastExportedAt: null,
    offlinePendingCount: 2,
  };
}
