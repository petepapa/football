import * as React from "react";

export type SportScene = "tournament" | "fitness" | "exercise" | "exam";

export type SportCategory =
  | "体能素质"
  | "田径"
  | "足球"
  | "篮球"
  | "排球"
  | "乒乓球"
  | "羽毛球"
  | "网球"
  | "游泳"
  | "操舞武术"
  | "棋牌智力"
  | "搏击格斗"
  | "趣味体育";

/** 计分方式 */
export type ScoringKind = "METRIC" | "TIMED_SCORE" | "SET_SCORE";

/** 参赛主体 */
export type ParticipantUnit = "INDIVIDUAL" | "PAIR" | "TEAM";

/** 支持玩法 */
export type PlayMode = "INDIVIDUAL_RANKING" | "TEAM_AGG_RANKING" | "HEAD_TO_HEAD_VS";

export type GenderGroup = "MALE" | "FEMALE" | "MIXED" | "OPEN";

export type AggregateMethod = "AVG" | "SUM";

/** 测数据类项目的数据采集来源 */
export type MetricInputSource = "MEASURED" | "JUDGED";

/** 评委打分合分算法 */
export type JudgeScoreAggregation = "TRIMMED_AVG" | "SIMPLE_AVG";

/** 局分/盘分制外显单位（两级同构：乒羽排=局，网球=盘） */
export type SetUnitLabel = "局" | "盘";

export type MetricSortDirection = "ASC" | "DESC" | "RANGE";

export type MetricAttemptRule = "BEST" | "AVG";

export type TieRankMode = "SKIP" | "DENSE";

export type PointsMode = "STANDARD" | "SET_SPLIT";

export type HeadToHeadMode = "DIRECT" | "MINI_LEAGUE";

/** 网球决胜盘规则 */
export type DecidingSetMode = "SAME_AS_REGULAR" | "TIEBREAK_10_AT_DEUCE" | "SUPER_TIEBREAK_10";

export type KnockoutTieMode =
  | "PENALTIES"
  | "EXTRA_TIME_THEN_PENALTIES"
  | "EXTRA_TIME_ONLY"
  | "EXTRA_TARGET_SCORE"
  | "HIGHEST_INDIVIDUAL"
  | "REMATCH"
  | "NONE";

/** 纪律统计范围 */
export type DisciplineScope = "MATCH" | "PERIOD" | "TOURNAMENT";

/** 强类型纪律事件码（与对应大项的后台录入工具严格绑定） */
export type DisciplineEventCode =
  | "YELLOW_CARD"
  | "RED_CARD"
  | "SECOND_YELLOW_RED"
  | "DIRECT_RED"
  | "FUTSAL_HALF_FOUL"
  | "PERSONAL_FOUL"
  | "UNSPORTSMANLIKE_FOUL"
  | "TEAM_PERIOD_FOUL"
  | "BASKETBALL_3X3_FOUL"
  | "VOLLEYBALL_RED"
  | "VOLLEYBALL_EXPULSION";

/** 强类型纪律处罚动作 */
export type DisciplineActionCode =
  | "SEND_OFF_AS_RED"
  | "SUSPEND_MATCHES"
  | "TEN_METER_PENALTY"
  | "FOUL_OUT"
  | "EJECT_MATCH"
  | "TEAM_BONUS_FT"
  | "TEAM_BONUS_3X3_FT"
  | "POINT_PENALTY";

export interface CaptureTemplateDef {
  id: string;
  name: string;
  desc: string;
}

export interface TieBreakerItem {
  key: string;
  label: string;
  enabled: boolean;
}

export interface ForfeitRuleConfig {
  winnerScore: number;
  loserScore: number;
  scoreUnit: string;
  keepLargerActual: boolean;
}

/** 强参数化纪律规则（零自由文本，程序可直接解析与自动执行） */
export interface DisciplineRuleItem {
  id: string;
  scope: DisciplineScope;
  eventCode: DisciplineEventCode;
  threshold: number;
  actionCode: DisciplineActionCode;
  /** 动作数值（如停赛 N 场、对手罚球 N 次、判失 N 分；无数量型处罚为 0） */
  actionValue: number;
  /** 单场/单节基础规则必启不可关；跨场累计停赛规则可开关 */
  required: boolean;
  enabled: boolean;
  /** 跨场规则：进入下一阶段（如小组赛→淘汰赛）是否默认清零未停赛累计牌数 */
  resetOnStageChange?: boolean;
  /** 红牌/严重驱逐停赛：任何情况下不可因跨阶段自动豁免 */
  neverResetAcrossStage?: boolean;
  /** 单场两黄变一红等：该红牌判罚对应的两张黄牌是否不再重复计入跨场累计黄牌 */
  excludeFromCumulative?: boolean;
}

export interface SportRules {
  /** 测数据类参数 */
  metric?: {
    inputSource: MetricInputSource;
    unit: string;
    precision: number;
    sortDirection: MetricSortDirection;
    durationSec?: number;
    maxAttempts: number;
    attemptRule?: MetricAttemptRule;
    allowNegative?: boolean;
    tieRankMode?: TieRankMode;
    aggregateMethod?: AggregateMethod;
    judgeConfig?: {
      maxScore: number;
      judgeCount: number;
      scoreAggregation: JudgeScoreAggregation;
      allowChiefDeduction: boolean;
    };
  };
  /** 记比分（按节计时）参数 */
  duration?: {
    periods: number;
    periodMinutes: number;
    breakMinutes: number;
    /** 提前结束目标分（如 3x3 篮球先到 21 分胜、击剑先到 15 剑胜；留空则按时间结束） */
    targetScoreCap?: number;
    starterCount?: number;
    minStartPlayers?: number;
    /** 是否有替补席/支持场上换人（用于区分双层混合配比） */
    allowSubstitution?: boolean;
    /** 五人制红牌罚下后允许替补补齐人数的时间（分钟；留空=全场少打1人） */
    redCardReentryMinutes?: number;
  };
  /** 记局分 / 盘分（两级同构：乒羽排=局，网球=盘）参数 */
  setRule?: {
    unitLabel: SetUnitLabel;
    bestOfSets: number;
    pointsPerSet: number;
    decidingSetPoints: number;
    winByTwo: boolean;
    /** 单局封顶上限（如羽毛球 29 平后 30 分封顶；无上限留空） */
    maxPointsCap?: number;
    /** 触发抢七的平局阈值（如网球标准盘 6:6 或短盘 4:4；乒羽排留空） */
    tieBreakAt?: number;
    /** 抢七目标分（网球常规 7 分） */
    tieBreakPoints?: number;
    /** 决胜盘特殊规则（仅网球） */
    decidingSetMode?: DecidingSetMode;
    /** 网球无占先计分（No-Ad：40:40 一球定胜负） */
    noAdScoring?: boolean;
    starterCount?: number;
    minStartPlayers?: number;
    /** 是否有替补席/支持场上换人（用于区分双层混合配比） */
    allowSubstitution?: boolean;
  };
  /** 对阵赛制与弃权参数（支持两方对阵时生效） */
  versus?: {
    allowDrawInRegular: boolean;
    pointsWin: number;
    pointsDraw: number;
    pointsLoss: number;
    /** 弃权负场单独积分（如篮球/乒羽网/拔河正常负得 1 分、弃权负得 0 分） */
    pointsForfeitLoss?: number;
    /** 积分方式：标准胜平负积分 vs 排球 3-2-1-0 分差积分 */
    pointsMode?: PointsMode;
    splitWinFullPoints?: number;
    splitWinDecidingPoints?: number;
    splitLossDecidingPoints?: number;
    splitLossFullPoints?: number;
    pointsNote?: string;
    tieBreakers: TieBreakerItem[];
    /** 多队同分时相互战绩判定方式：直接胜负 vs 多队小循环 */
    headToHeadMode?: HeadToHeadMode;
    /** 红黄牌纪律分扣分权重（FIFA 口径默认 -1 / -3 / -4） */
    fairPlayWeights?: {
      yellow: number;
      secondYellowRed: number;
      directRed: number;
    };
    knockoutTieMode: KnockoutTieMode;
    penaltyRounds?: number;
    extraPeriods?: number;
    extraPeriodMinutes?: number;
    preExtraBreakMinutes?: number;
    /** 加时抢分目标分（如 FIBA 3x3 先得 2 分胜） */
    extraTargetScore?: number;
    forfeit: ForfeitRuleConfig;
  };
  /** 按大项×竞赛模式自动带出的强参数化纪律规则 */
  disciplineRules: DisciplineRuleItem[];
}

export interface SportLibraryItem {
  id: string;
  code: string;
  name: string;
  sportCategory: SportCategory;
  source: "system" | "custom";
  applicableScenes: SportScene[];
  scoringKind: ScoringKind;
  participantUnit: ParticipantUnit;
  supportedPlayModes: PlayMode[];
  allowedGenders: GenderGroup[];
  isNationalStandard: boolean;
  enabled: boolean;
  rules: SportRules;
  updatedAt: string;
}

export const SPORT_CATEGORIES: SportCategory[] = [
  "体能素质",
  "田径",
  "足球",
  "篮球",
  "排球",
  "乒乓球",
  "羽毛球",
  "网球",
  "游泳",
  "操舞武术",
  "棋牌智力",
  "搏击格斗",
  "趣味体育",
];

export const ALL_SCENES: { id: SportScene; label: string }[] = [
  { id: "tournament", label: "赛事" },
  { id: "fitness", label: "体测" },
  { id: "exercise", label: "锻炼" },
  { id: "exam", label: "考试" },
];

export const SCENE_LABEL: Record<SportScene, string> = {
  tournament: "赛事",
  fitness: "体测",
  exercise: "锻炼",
  exam: "考试",
};

export const SCORING_KIND_LABEL: Record<ScoringKind, string> = {
  METRIC: "测数据",
  TIMED_SCORE: "记比分（计时）",
  SET_SCORE: "记局分（多局制）",
};

export const PARTICIPANT_UNIT_LABEL: Record<ParticipantUnit, string> = {
  INDIVIDUAL: "个人",
  PAIR: "双人",
  TEAM: "团体",
};

export const PLAY_MODE_LABEL: Record<PlayMode, string> = {
  INDIVIDUAL_RANKING: "个人排位",
  TEAM_AGG_RANKING: "团体排位",
  HEAD_TO_HEAD_VS: "两方对阵",
};

export function formatPlayModeLabel(
  mode: PlayMode,
  unit: ParticipantUnit,
  scoringKind: ScoringKind
): string {
  if (mode === "HEAD_TO_HEAD_VS" && scoringKind !== "METRIC") {
    return `${PARTICIPANT_UNIT_LABEL[unit]}对阵`;
  }
  return PLAY_MODE_LABEL[mode];
}

export const GENDER_LABEL: Record<GenderGroup, string> = {
  MALE: "男子",
  FEMALE: "女子",
  MIXED: "男女混合",
  OPEN: "男女不限",
};

export const AGGREGATE_METHOD_LABEL: Record<AggregateMethod, string> = {
  AVG: "平均分",
  SUM: "累计总和",
};

export const METRIC_INPUT_SOURCE_LABEL: Record<MetricInputSource, string> = {
  MEASURED: "实测读数",
  JUDGED: "评委打分",
};

export const JUDGE_AGG_LABEL: Record<JudgeScoreAggregation, string> = {
  TRIMMED_AVG: "去最高去最低取均分",
  SIMPLE_AVG: "全体评委直接平均",
};

export interface StandardMetricUnitDef {
  unit: string;
  label: string;
  defaultPrecision: number;
  defaultDirection: "ASC" | "DESC";
}

export const STANDARD_METRIC_UNITS: StandardMetricUnitDef[] = [
  { unit: "次", label: "次（跳绳/仰卧/引体/垫球）", defaultPrecision: 0, defaultDirection: "DESC" },
  { unit: "秒", label: "秒（短跑/折返/短距游泳）", defaultPrecision: 2, defaultDirection: "ASC" },
  { unit: "分′秒″", label: "分′秒″（800m/1000m 长跑）", defaultPrecision: 1, defaultDirection: "ASC" },
  { unit: "米", label: "米（跳远/跳高/实心球）", defaultPrecision: 2, defaultDirection: "DESC" },
  { unit: "厘米", label: "厘米（立定跳远/坐位体前屈）", defaultPrecision: 1, defaultDirection: "DESC" },
  { unit: "个", label: "个（投篮/射门命中数）", defaultPrecision: 0, defaultDirection: "DESC" },
  { unit: "毫升", label: "毫升（肺活量）", defaultPrecision: 0, defaultDirection: "DESC" },
  { unit: "千克", label: "千克（握力/体重）", defaultPrecision: 1, defaultDirection: "DESC" },
];

export const PRECISION_LABEL: Record<number, string> = {
  0: "整数",
  1: "1 位小数",
  2: "2 位小数",
};

export const DECIDING_SET_MODE_LABEL: Record<DecidingSetMode, string> = {
  SAME_AS_REGULAR: "同常规盘",
  TIEBREAK_10_AT_DEUCE: "常规盘平局后抢十（大满贯制）",
  SUPER_TIEBREAK_10: "直接超级抢十替代决胜盘（校园/双打推荐）",
};

export interface StandardJudgeMaxScoreDef {
  value: number;
  label: string;
  defaultPrecision: number;
}

export const STANDARD_JUDGE_MAX_SCORES: StandardJudgeMaxScoreDef[] = [
  { value: 100, label: "100 分制（啦啦操/广播操/健美操）", defaultPrecision: 2 },
  { value: 10, label: "10 分制（武术套路/体操/队列）", defaultPrecision: 2 },
  { value: 20, label: "20 分制（花样跳绳/双项套路）", defaultPrecision: 1 },
];

export const KNOCKOUT_TIE_LABEL: Record<KnockoutTieMode, string> = {
  PENALTIES: "直接点球决胜",
  EXTRA_TIME_THEN_PENALTIES: "先加时再点球",
  EXTRA_TIME_ONLY: "加时赛直至分胜负",
  EXTRA_TARGET_SCORE: "加时抢分制（如先得 2 分胜）",
  HIGHEST_INDIVIDUAL: "比较单人最高成绩",
  REMATCH: "加赛一轮决胜",
  NONE: "无平局（局分制直接分胜负）",
};

export const DISCIPLINE_SCOPE_LABEL: Record<DisciplineScope, string> = {
  MATCH: "单场",
  PERIOD: "单节/半场",
  TOURNAMENT: "跨场",
};

export const DISCIPLINE_EVENT_LABEL: Record<DisciplineEventCode, string> = {
  YELLOW_CARD: "黄牌",
  RED_CARD: "红牌",
  SECOND_YELLOW_RED: "两黄变一红",
  DIRECT_RED: "直接红牌",
  FUTSAL_HALF_FOUL: "半场全队累计犯规",
  PERSONAL_FOUL: "个人犯规",
  UNSPORTSMANLIKE_FOUL: "违体 / 技术犯规",
  TEAM_PERIOD_FOUL: "单节全队犯规",
  BASKETBALL_3X3_FOUL: "全场全队犯规（3x3）",
  VOLLEYBALL_RED: "红牌",
  VOLLEYBALL_EXPULSION: "驱逐判罚",
};

export const DISCIPLINE_EVENT_UNIT: Record<DisciplineEventCode, string> = {
  YELLOW_CARD: "张",
  RED_CARD: "张",
  SECOND_YELLOW_RED: "次",
  DIRECT_RED: "张",
  FUTSAL_HALF_FOUL: "次",
  PERSONAL_FOUL: "次",
  UNSPORTSMANLIKE_FOUL: "次",
  TEAM_PERIOD_FOUL: "次",
  BASKETBALL_3X3_FOUL: "次",
  VOLLEYBALL_RED: "张",
  VOLLEYBALL_EXPULSION: "次",
};

export const DISCIPLINE_ACTION_LABEL: Record<DisciplineActionCode, string> = {
  SEND_OFF_AS_RED: "本场罚下（记 1 张红牌）",
  SUSPEND_MATCHES: "停赛",
  TEN_METER_PENALTY: "后续犯规判 10 米大点球",
  FOUL_OUT: "犯满离场（可换人补齐）",
  EJECT_MATCH: "取消本场资格驱逐出场",
  TEAM_BONUS_FT: "对手罚球",
  TEAM_BONUS_3X3_FT: "第 7–9 犯罚 2 球（第 10 犯起罚 2 球+球权）",
  POINT_PENALTY: "判失分并换发球",
};

export const DEFAULT_FAIR_PLAY_WEIGHTS = {
  yellow: -1,
  secondYellowRed: -3,
  directRed: -4,
};

export function formatDisciplineRuleText(r: DisciplineRuleItem): string {
  const scope = DISCIPLINE_SCOPE_LABEL[r.scope];
  const ev = DISCIPLINE_EVENT_LABEL[r.eventCode];
  const unit = DISCIPLINE_EVENT_UNIT[r.eventCode];
  const act = DISCIPLINE_ACTION_LABEL[r.actionCode];
  let actionText = act;
  if (r.actionCode === "SUSPEND_MATCHES") {
    actionText = `停赛 ${r.actionValue} 场`;
  } else if (r.actionCode === "TEAM_BONUS_FT") {
    actionText = `后续犯规对手罚球 ${r.actionValue} 次`;
  } else if (r.actionCode === "POINT_PENALTY") {
    actionText = `判失 ${r.actionValue} 分并换发球`;
  }
  return `[${scope}] ${ev}满 ${r.threshold} ${unit} → ${actionText}`;
}

/** 后台系统固定录入工具表（无需用户在项目库手动挑选） */
export const CAPTURE_TEMPLATES: Record<string, CaptureTemplateDef> = {
  TPL_METRIC_BATCH: {
    id: "TPL_METRIC_BATCH",
    name: "单指标采测与均分聚合工具",
    desc: "批量录入每人原始成绩，支持对接跳绳等智能计数设备并自动汇总班级对阵均分",
  },
  TPL_JUDGE_PANEL: {
    id: "TPL_JUDGE_PANEL",
    name: "多评委打分工作台",
    desc: "支持多位评委手机端独立盲打，自动去最高去最低取均分，并支持裁判长扣分与大屏亮分",
  },
  TPL_FOOTBALL_LIVE: {
    id: "TPL_FOOTBALL_LIVE",
    name: "足球执裁与记录单录入工具",
    desc: "含记分牌、分段秒表、进球/红黄牌/换人/点球及纸质记录单拍照识别",
  },
  TPL_BASKETBALL_LIVE: {
    id: "TPL_BASKETBALL_LIVE",
    name: "篮球比赛技术录入工具",
    desc: "含分节计时、1/2/3分得分、个人犯规次与全队单节犯规自动提醒",
  },
  TPL_VOLLEYBALL_LIVE: {
    id: "TPL_VOLLEYBALL_LIVE",
    name: "排球局分录入工具",
    desc: "按每局小分自动汇总大比分胜局，自动校验决胜局分制与领先 2 分",
  },
  TPL_RACKET_SET: {
    id: "TPL_RACKET_SET",
    name: "乒羽局分录入工具",
    desc: "按每局小分自动汇总胜局，支持单打/双打记分、领先 2 分与羽毛球 30 分封顶校验",
  },
  TPL_TENNIS_LIVE: {
    id: "TPL_TENNIS_LIVE",
    name: "网球盘局执裁录入工具",
    desc: "支持校园快录盘分（如 6:4, 7:6(5)）与专业逐球执裁（0/15/30/40/AD、无占先、抢七/超级抢十）双模式",
  },
  TPL_GENERIC_SCORE: {
    id: "TPL_GENERIC_SCORE",
    name: "通用比分 / 成绩兜底录入工具",
    desc: "适用于自定义趣味项目，支持直接录入最终得分或成绩",
  },
};

/** 核心设计原理：根据「运动大项 × 计分方式（× 采集方式）」自动映射唯一后台录入工具 */
export function resolveSystemCaptureTool(
  sportCategory: SportCategory,
  scoringKind: ScoringKind,
  metricInputSource?: MetricInputSource
): CaptureTemplateDef {
  if (scoringKind === "METRIC") {
    if (
      metricInputSource === "JUDGED" ||
      (metricInputSource === undefined && sportCategory === "操舞武术")
    ) {
      return CAPTURE_TEMPLATES.TPL_JUDGE_PANEL;
    }
    return CAPTURE_TEMPLATES.TPL_METRIC_BATCH;
  }
  if (sportCategory === "足球" && scoringKind === "TIMED_SCORE") {
    return CAPTURE_TEMPLATES.TPL_FOOTBALL_LIVE;
  }
  if (sportCategory === "篮球" && scoringKind === "TIMED_SCORE") {
    return CAPTURE_TEMPLATES.TPL_BASKETBALL_LIVE;
  }
  if (sportCategory === "排球" && scoringKind === "SET_SCORE") {
    return CAPTURE_TEMPLATES.TPL_VOLLEYBALL_LIVE;
  }
  if (sportCategory === "网球" && scoringKind === "SET_SCORE") {
    return CAPTURE_TEMPLATES.TPL_TENNIS_LIVE;
  }
  if (
    (sportCategory === "乒乓球" || sportCategory === "羽毛球") &&
    scoringKind === "SET_SCORE"
  ) {
    return CAPTURE_TEMPLATES.TPL_RACKET_SET;
  }
  return CAPTURE_TEMPLATES.TPL_GENERIC_SCORE;
}

export type DisciplineVariant =
  | "futsal"
  | "football_full"
  | "basketball_5v5"
  | "basketball_3x3";

/** 核心设计原理：根据「运动大项 × 竞赛模式 × 细类特征」自动带出强参数化纪律规则 */
export function createDefaultDisciplineRulesForCategory(
  sportCategory: SportCategory,
  hasVersus: boolean,
  variant?: DisciplineVariant
): DisciplineRuleItem[] {
  if (!hasVersus) return [];
  if (sportCategory === "足球") {
    const base: DisciplineRuleItem[] = [
      {
        id: "fb-r1",
        scope: "MATCH",
        eventCode: "YELLOW_CARD",
        threshold: 2,
        actionCode: "SEND_OFF_AS_RED",
        actionValue: 0,
        required: true,
        enabled: true,
        excludeFromCumulative: true,
      },
      {
        id: "fb-r2",
        scope: "TOURNAMENT",
        eventCode: "YELLOW_CARD",
        threshold: 2,
        actionCode: "SUSPEND_MATCHES",
        actionValue: 1,
        required: false,
        enabled: true,
        resetOnStageChange: true,
      },
      {
        id: "fb-r3",
        scope: "TOURNAMENT",
        eventCode: "SECOND_YELLOW_RED",
        threshold: 1,
        actionCode: "SUSPEND_MATCHES",
        actionValue: 1,
        required: false,
        enabled: true,
        neverResetAcrossStage: true,
      },
      {
        id: "fb-r4",
        scope: "TOURNAMENT",
        eventCode: "DIRECT_RED",
        threshold: 1,
        actionCode: "SUSPEND_MATCHES",
        actionValue: 1,
        required: false,
        enabled: true,
        neverResetAcrossStage: true,
      },
    ];
    if (variant === "futsal") {
      base.push({
        id: "fb-futsal-foul",
        scope: "PERIOD",
        eventCode: "FUTSAL_HALF_FOUL",
        threshold: 5,
        actionCode: "TEN_METER_PENALTY",
        actionValue: 0,
        required: true,
        enabled: true,
      });
    }
    return base;
  }
  if (sportCategory === "篮球") {
    if (variant === "basketball_3x3") {
      return [
        {
          id: "bb3-r1",
          scope: "MATCH",
          eventCode: "BASKETBALL_3X3_FOUL",
          threshold: 6,
          actionCode: "TEAM_BONUS_3X3_FT",
          actionValue: 2,
          required: true,
          enabled: true,
        },
        {
          id: "bb3-r2",
          scope: "MATCH",
          eventCode: "UNSPORTSMANLIKE_FOUL",
          threshold: 2,
          actionCode: "EJECT_MATCH",
          actionValue: 0,
          required: true,
          enabled: true,
        },
        {
          id: "bb3-r3",
          scope: "TOURNAMENT",
          eventCode: "UNSPORTSMANLIKE_FOUL",
          threshold: 2,
          actionCode: "SUSPEND_MATCHES",
          actionValue: 1,
          required: false,
          enabled: false,
          resetOnStageChange: true,
        },
      ];
    }
    return [
      {
        id: "bb-r1",
        scope: "MATCH",
        eventCode: "PERSONAL_FOUL",
        threshold: 5,
        actionCode: "FOUL_OUT",
        actionValue: 0,
        required: true,
        enabled: true,
      },
      {
        id: "bb-r2",
        scope: "MATCH",
        eventCode: "UNSPORTSMANLIKE_FOUL",
        threshold: 2,
        actionCode: "EJECT_MATCH",
        actionValue: 0,
        required: true,
        enabled: true,
      },
      {
        id: "bb-r3",
        scope: "PERIOD",
        eventCode: "TEAM_PERIOD_FOUL",
        threshold: 4,
        actionCode: "TEAM_BONUS_FT",
        actionValue: 2,
        required: true,
        enabled: true,
      },
      {
        id: "bb-r4",
        scope: "TOURNAMENT",
        eventCode: "UNSPORTSMANLIKE_FOUL",
        threshold: 2,
        actionCode: "SUSPEND_MATCHES",
        actionValue: 1,
        required: false,
        enabled: false,
        resetOnStageChange: true,
      },
    ];
  }
  if (sportCategory === "排球") {
    return [
      {
        id: "vb-r1",
        scope: "MATCH",
        eventCode: "VOLLEYBALL_RED",
        threshold: 1,
        actionCode: "POINT_PENALTY",
        actionValue: 1,
        required: true,
        enabled: true,
      },
      {
        id: "vb-r2",
        scope: "TOURNAMENT",
        eventCode: "VOLLEYBALL_EXPULSION",
        threshold: 1,
        actionCode: "SUSPEND_MATCHES",
        actionValue: 1,
        required: false,
        enabled: false,
        neverResetAcrossStage: true,
      },
    ];
  }
  return [];
}

/** 是否启用了跨场累计黄牌停赛规则（供阶段编排显示「未停赛黄牌清零节点」） */
export function hasCumulativeYellowCardRule(rules?: SportRules): boolean {
  return Boolean(
    rules?.disciplineRules.some(
      (r) => r.enabled && r.scope === "TOURNAMENT" && r.eventCode === "YELLOW_CARD"
    )
  );
}

export const NATIONAL_STANDARD_CORE_7_IDS = [
  "gb-bmi",
  "gb-lung",
  "gb-50m",
  "gb-sit-reach",
  "rope-1min",
  "gb-situp",
  "gb-shuttle-50x8",
  "gb-standing-jump",
  "gb-pullup",
  "gb-1000m",
  "gb-800m",
];

function createMetricVersus(
  diffLabel = "净胜均分差",
  totalLabel = "累计总均分"
): NonNullable<SportRules["versus"]> {
  return {
    allowDrawInRegular: true,
    pointsWin: 3,
    pointsDraw: 1,
    pointsLoss: 0,
    tieBreakers: [
      { key: "head_to_head", label: "相互战绩", enabled: true },
      { key: "score_diff", label: diffLabel, enabled: true },
      { key: "total_avg", label: totalLabel, enabled: true },
      { key: "draw", label: "抽签", enabled: true },
    ],
    knockoutTieMode: "HIGHEST_INDIVIDUAL",
    forfeit: {
      winnerScore: 1,
      loserScore: 0,
      scoreUnit: "胜场",
      keepLargerActual: false,
    },
  };
}

const INITIAL_LIBRARY_ITEMS: SportLibraryItem[] = [
  {
    id: "rope-1min",
    code: "STD-ROPE-1M",
    name: "1 分钟跳绳",
    sportCategory: "体能素质",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 09:40",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "次",
        precision: 0,
        sortDirection: "DESC",
        durationSec: 60,
        maxAttempts: 1,
        aggregateMethod: "AVG",
      },
      versus: {
        allowDrawInRegular: true,
        pointsWin: 3,
        pointsDraw: 1,
        pointsLoss: 0,
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "score_diff", label: "净胜均分差", enabled: true },
          { key: "total_avg", label: "累计总均分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        knockoutTieMode: "HIGHEST_INDIVIDUAL",
        forfeit: {
          winnerScore: 1,
          loserScore: 0,
          scoreUnit: "胜场",
          keepLargerActual: false,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("体能素质", true),
    },
  },
  {
    id: "football-5v5",
    code: "STD-FB-5V5",
    name: "五人制足球",
    sportCategory: "足球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "TIMED_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      duration: {
        periods: 2,
        periodMinutes: 15,
        breakMinutes: 5,
        starterCount: 5,
        minStartPlayers: 3,
        allowSubstitution: true,
        redCardReentryMinutes: 2,
      },
      versus: {
        allowDrawInRegular: true,
        pointsWin: 3,
        pointsDraw: 1,
        pointsLoss: 0,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "goal_diff", label: "净胜球", enabled: true },
          { key: "goals_for", label: "总进球", enabled: true },
          { key: "fair_play", label: "红黄牌纪律分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        fairPlayWeights: { ...DEFAULT_FAIR_PLAY_WEIGHTS },
        knockoutTieMode: "PENALTIES",
        penaltyRounds: 3,
        extraPeriods: 2,
        extraPeriodMinutes: 5,
        preExtraBreakMinutes: 3,
        forfeit: {
          winnerScore: 3,
          loserScore: 0,
          scoreUnit: "球",
          keepLargerActual: true,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("足球", true, "futsal"),
    },
  },
  {
    id: "football-8v8",
    code: "STD-FB-8V8",
    name: "八人制足球",
    sportCategory: "足球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "TIMED_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      duration: {
        periods: 2,
        periodMinutes: 25,
        breakMinutes: 5,
        starterCount: 8,
        minStartPlayers: 5,
        allowSubstitution: true,
      },
      versus: {
        allowDrawInRegular: true,
        pointsWin: 3,
        pointsDraw: 1,
        pointsLoss: 0,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "goal_diff", label: "净胜球", enabled: true },
          { key: "goals_for", label: "总进球", enabled: true },
          { key: "fair_play", label: "红黄牌纪律分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        fairPlayWeights: { ...DEFAULT_FAIR_PLAY_WEIGHTS },
        knockoutTieMode: "PENALTIES",
        penaltyRounds: 5,
        extraPeriods: 2,
        extraPeriodMinutes: 5,
        preExtraBreakMinutes: 3,
        forfeit: {
          winnerScore: 3,
          loserScore: 0,
          scoreUnit: "球",
          keepLargerActual: true,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("足球", true, "football_full"),
    },
  },
  {
    id: "football-11v11",
    code: "STD-FB-11V11",
    name: "十一人制足球",
    sportCategory: "足球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "TIMED_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      duration: {
        periods: 2,
        periodMinutes: 35,
        breakMinutes: 10,
        starterCount: 11,
        minStartPlayers: 7,
        allowSubstitution: true,
      },
      versus: {
        allowDrawInRegular: true,
        pointsWin: 3,
        pointsDraw: 1,
        pointsLoss: 0,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "goal_diff", label: "净胜球", enabled: true },
          { key: "goals_for", label: "总进球", enabled: true },
          { key: "fair_play", label: "红黄牌纪律分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        fairPlayWeights: { ...DEFAULT_FAIR_PLAY_WEIGHTS },
        knockoutTieMode: "EXTRA_TIME_THEN_PENALTIES",
        penaltyRounds: 5,
        extraPeriods: 2,
        extraPeriodMinutes: 10,
        preExtraBreakMinutes: 5,
        forfeit: {
          winnerScore: 3,
          loserScore: 0,
          scoreUnit: "球",
          keepLargerActual: true,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("足球", true, "football_full"),
    },
  },
  {
    id: "basketball-5v5",
    code: "STD-BB-5V5",
    name: "五人制篮球",
    sportCategory: "篮球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "TIMED_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      duration: {
        periods: 4,
        periodMinutes: 10,
        breakMinutes: 2,
        starterCount: 5,
        minStartPlayers: 5,
        allowSubstitution: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "篮球常规无平局，胜得 2 分、负得 1 分（弃权负得 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "score_diff", label: "净胜分", enabled: true },
          { key: "points_for", label: "总得分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "EXTRA_TIME_ONLY",
        extraPeriods: 1,
        extraPeriodMinutes: 5,
        preExtraBreakMinutes: 2,
        forfeit: {
          winnerScore: 20,
          loserScore: 0,
          scoreUnit: "分",
          keepLargerActual: true,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("篮球", true, "basketball_5v5"),
    },
  },
  {
    id: "basketball-3x3",
    code: "STD-BB-3X3",
    name: "三人制篮球",
    sportCategory: "篮球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "TIMED_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      duration: {
        periods: 1,
        periodMinutes: 10,
        breakMinutes: 0,
        targetScoreCap: 21,
        starterCount: 3,
        minStartPlayers: 3,
        allowSubstitution: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "10 分钟内先得 21 分即获胜；胜得 2 分、负得 1 分（弃权负得 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "points_for", label: "场均得分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "EXTRA_TARGET_SCORE",
        extraTargetScore: 2,
        forfeit: {
          winnerScore: 21,
          loserScore: 0,
          scoreUnit: "分",
          keepLargerActual: true,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("篮球", true, "basketball_3x3"),
    },
  },
  {
    id: "volleyball-6v6",
    code: "STD-VB-6V6",
    name: "六人制排球",
    sportCategory: "排球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 25,
        decidingSetPoints: 15,
        winByTwo: true,
        starterCount: 6,
        minStartPlayers: 6,
        allowSubstitution: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 3,
        pointsDraw: 0,
        pointsLoss: 0,
        pointsForfeitLoss: 0,
        pointsMode: "SET_SPLIT",
        splitWinFullPoints: 3,
        splitWinDecidingPoints: 2,
        splitLossDecidingPoints: 1,
        splitLossFullPoints: 0,
        pointsNote: "3 局 2 胜制分差积分：2:0 胜得 3 分负 0 分；2:1 胜得 2 分负 1 分（弃权负 0 分）",
        tieBreakers: [
          { key: "wins", label: "胜场数", enabled: true },
          { key: "points", label: "积分", enabled: true },
          { key: "set_ratio", label: "胜局比（C值）", enabled: true },
          { key: "point_ratio", label: "小分比（Z值）", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局（每局 25:0）",
          keepLargerActual: false,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("排球", true),
    },
  },
  {
    id: "volleyball-air-5v5",
    code: "STD-VB-AIR5",
    name: "气排球（五人制）",
    sportCategory: "排球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 21,
        decidingSetPoints: 15,
        winByTwo: true,
        starterCount: 5,
        minStartPlayers: 5,
        allowSubstitution: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 3,
        pointsDraw: 0,
        pointsLoss: 0,
        pointsForfeitLoss: 0,
        pointsMode: "SET_SPLIT",
        splitWinFullPoints: 3,
        splitWinDecidingPoints: 2,
        splitLossDecidingPoints: 1,
        splitLossFullPoints: 0,
        pointsNote: "3 局 2 胜制分差积分：2:0 胜得 3 分负 0 分；2:1 胜得 2 分负 1 分（弃权负 0 分）",
        tieBreakers: [
          { key: "wins", label: "胜场数", enabled: true },
          { key: "points", label: "积分", enabled: true },
          { key: "set_ratio", label: "胜局比（C值）", enabled: true },
          { key: "point_ratio", label: "小分比（Z值）", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局（每局 21:0）",
          keepLargerActual: false,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("排球", true),
    },
  },
  {
    id: "volleyball-4v4",
    code: "STD-VB-4V4",
    name: "四人制校园排球",
    sportCategory: "排球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 21,
        decidingSetPoints: 15,
        winByTwo: true,
        starterCount: 4,
        minStartPlayers: 4,
        allowSubstitution: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 3,
        pointsDraw: 0,
        pointsLoss: 0,
        pointsForfeitLoss: 0,
        pointsMode: "SET_SPLIT",
        splitWinFullPoints: 3,
        splitWinDecidingPoints: 2,
        splitLossDecidingPoints: 1,
        splitLossFullPoints: 0,
        pointsNote: "小学低学段 4v4 赛制：2:0 胜得 3 分负 0 分；2:1 胜得 2 分负 1 分",
        tieBreakers: [
          { key: "wins", label: "胜场数", enabled: true },
          { key: "points", label: "积分", enabled: true },
          { key: "set_ratio", label: "胜局比（C值）", enabled: true },
          { key: "point_ratio", label: "小分比（Z值）", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局（每局 21:0）",
          keepLargerActual: false,
        },
      },
      disciplineRules: createDefaultDisciplineRulesForCategory("排球", true),
    },
  },
  {
    id: "tt-singles",
    code: "STD-TT-1V1",
    name: "乒乓球单打",
    sportCategory: "乒乓球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 11,
        decidingSetPoints: 11,
        winByTwo: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "局分制常规无平局，胜得 2 分、负得 1 分（弃权负得 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "set_diff", label: "净胜局", enabled: true },
          { key: "point_diff", label: "净胜小分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "tt-doubles",
    code: "STD-TT-2V2",
    name: "乒乓球双打",
    sportCategory: "乒乓球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "PAIR",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 11,
        decidingSetPoints: 11,
        winByTwo: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "双打 3 局 2 胜制，胜得 2 分、负得 1 分（弃权负得 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "set_diff", label: "净胜局", enabled: true },
          { key: "point_diff", label: "净胜小分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "badminton-singles",
    code: "STD-BD-1V1",
    name: "羽毛球单打",
    sportCategory: "羽毛球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 21,
        decidingSetPoints: 21,
        winByTwo: true,
        maxPointsCap: 30,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "21 分每球得分制，29 平 30 分封顶；胜得 2 分、负得 1 分（弃权负 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "set_diff", label: "净胜局", enabled: true },
          { key: "point_diff", label: "净胜小分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "badminton-doubles",
    code: "STD-BD-2V2",
    name: "羽毛球双打",
    sportCategory: "羽毛球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "PAIR",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 21,
        decidingSetPoints: 21,
        winByTwo: true,
        maxPointsCap: 30,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "双打 21 分制（29 平 30 分封顶），胜得 2 分、负得 1 分（弃权负 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "set_diff", label: "净胜局", enabled: true },
          { key: "point_diff", label: "净胜小分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "cheerleading-team",
    code: "STD-CHEER-TEAM",
    name: "团体啦啦操",
    sportCategory: "操舞武术",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "METRIC",
    participantUnit: "TEAM",
    supportedPlayModes: ["TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-13 10:15",
    rules: {
      metric: {
        inputSource: "JUDGED",
        unit: "分",
        precision: 2,
        sortDirection: "DESC",
        maxAttempts: 1,
        judgeConfig: {
          maxScore: 100,
          judgeCount: 5,
          scoreAggregation: "TRIMMED_AVG",
          allowChiefDeduction: true,
        },
      },
      versus: {
        allowDrawInRegular: true,
        pointsWin: 3,
        pointsDraw: 1,
        pointsLoss: 0,
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "score_diff", label: "净胜得分差", enabled: true },
          { key: "total_score", label: "累计总得分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        knockoutTieMode: "REMATCH",
        forfeit: {
          winnerScore: 1,
          loserScore: 0,
          scoreUnit: "胜场",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "tennis-singles",
    code: "STD-TN-1V1",
    name: "网球单打",
    sportCategory: "网球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "盘",
        bestOfSets: 3,
        pointsPerSet: 6,
        decidingSetPoints: 6,
        winByTwo: true,
        tieBreakAt: 6,
        tieBreakPoints: 7,
        decidingSetMode: "SUPER_TIEBREAK_10",
        noAdScoring: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "盘分制常规无平局；决胜盘直接超级抢十在循环赛净胜局中记作 1:0 局",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "set_diff", label: "净胜盘", enabled: true },
          { key: "game_diff", label: "净胜局", enabled: true },
          { key: "tiebreak_point_diff", label: "净胜抢七小分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "盘",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "tennis-doubles",
    code: "STD-TN-2V2",
    name: "网球双打",
    sportCategory: "网球",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "PAIR",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "盘",
        bestOfSets: 3,
        pointsPerSet: 6,
        decidingSetPoints: 6,
        winByTwo: true,
        tieBreakAt: 6,
        tieBreakPoints: 7,
        decidingSetMode: "SUPER_TIEBREAK_10",
        noAdScoring: true,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "双打推荐无占先（No-Ad）与决胜盘超级抢十，胜得 2 分、负得 1 分（弃权负 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "set_diff", label: "净胜盘", enabled: true },
          { key: "game_diff", label: "净胜局", enabled: true },
          { key: "tiebreak_point_diff", label: "净胜抢七小分", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "盘",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "tug-of-war",
    code: "STD-FUN-TUG",
    name: "拔河",
    sportCategory: "趣味体育",
    source: "system",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "SET_SCORE",
    participantUnit: "TEAM",
    supportedPlayModes: ["HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: 1,
        decidingSetPoints: 1,
        winByTwo: false,
        starterCount: 10,
        minStartPlayers: 8,
        allowSubstitution: false,
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: 2,
        pointsDraw: 0,
        pointsLoss: 1,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        pointsNote: "3 局 2 胜制直接分胜负，胜得 2 分、负得 1 分（弃权负得 0 分）",
        tieBreakers: [
          { key: "head_to_head", label: "相互战绩", enabled: true },
          { key: "set_diff", label: "净胜局", enabled: true },
          { key: "draw", label: "抽签", enabled: true },
        ],
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局",
          keepLargerActual: false,
        },
      },
      disciplineRules: [],
    },
  },
  {
    id: "gb-bmi",
    code: "STD-GB-BMI",
    name: "身高 / 体重（BMI）",
    sportCategory: "体能素质",
    source: "system",
    applicableScenes: ["fitness"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING"],
    allowedGenders: ["MALE", "FEMALE", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "kg/m²",
        precision: 1,
        sortDirection: "RANGE",
        maxAttempts: 1,
      },
      disciplineRules: [],
    },
  },
  {
    id: "gb-lung",
    code: "STD-GB-LUNG",
    name: "肺活量",
    sportCategory: "体能素质",
    source: "system",
    applicableScenes: ["fitness"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING"],
    allowedGenders: ["MALE", "FEMALE", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-15 19:55",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "毫升",
        precision: 0,
        sortDirection: "DESC",
        maxAttempts: 2,
        attemptRule: "BEST",
        tieRankMode: "SKIP",
      },
      disciplineRules: [],
    },
  },
  {
    id: "gb-50m",
    code: "STD-GB-50M",
    name: "50 米跑",
    sportCategory: "田径",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "秒",
        precision: 1,
        sortDirection: "ASC",
        maxAttempts: 1,
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus("净胜用时差", "累计总均时"),
      disciplineRules: [],
    },
  },
  {
    id: "gb-sit-reach",
    code: "STD-GB-SITREACH",
    name: "坐位体前屈",
    sportCategory: "体能素质",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "厘米",
        precision: 1,
        sortDirection: "DESC",
        maxAttempts: 2,
        attemptRule: "BEST",
        allowNegative: true,
        tieRankMode: "SKIP",
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus(),
      disciplineRules: [],
    },
  },
  {
    id: "gb-situp",
    code: "STD-GB-SITUP",
    name: "1 分钟仰卧起坐",
    sportCategory: "体能素质",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "次",
        precision: 0,
        sortDirection: "DESC",
        durationSec: 60,
        maxAttempts: 1,
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus(),
      disciplineRules: [],
    },
  },
  {
    id: "gb-shuttle-50x8",
    code: "STD-GB-50X8",
    name: "50 米 × 8 往返跑",
    sportCategory: "田径",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "分′秒″",
        precision: 0,
        sortDirection: "ASC",
        maxAttempts: 1,
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus("净胜用时差", "累计总均时"),
      disciplineRules: [],
    },
  },
  {
    id: "gb-standing-jump",
    code: "STD-GB-LJUMP",
    name: "立定跳远",
    sportCategory: "田径",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "厘米",
        precision: 0,
        sortDirection: "DESC",
        maxAttempts: 3,
        attemptRule: "BEST",
        tieRankMode: "SKIP",
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus(),
      disciplineRules: [],
    },
  },
  {
    id: "gb-pullup",
    code: "STD-GB-PULLUP",
    name: "引体向上",
    sportCategory: "体能素质",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "次",
        precision: 0,
        sortDirection: "DESC",
        maxAttempts: 1,
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus(),
      disciplineRules: [],
    },
  },
  {
    id: "gb-1000m",
    code: "STD-GB-1000M",
    name: "1000 米跑",
    sportCategory: "田径",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "分′秒″",
        precision: 0,
        sortDirection: "ASC",
        maxAttempts: 1,
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus("净胜用时差", "累计总均时"),
      disciplineRules: [],
    },
  },
  {
    id: "gb-800m",
    code: "STD-GB-800M",
    name: "800 米跑",
    sportCategory: "田径",
    source: "system",
    applicableScenes: ["tournament", "fitness", "exercise", "exam"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["FEMALE"],
    isNationalStandard: true,
    enabled: true,
    updatedAt: "2026-12-13 15:15",
    rules: {
      metric: {
        inputSource: "MEASURED",
        unit: "分′秒″",
        precision: 0,
        sortDirection: "ASC",
        maxAttempts: 1,
        aggregateMethod: "AVG",
      },
      versus: createMetricVersus("净胜用时差", "累计总均时"),
      disciplineRules: [],
    },
  },
];

let storeItems: SportLibraryItem[] = INITIAL_LIBRARY_ITEMS;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function nowMinuteStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function useSportLibrary(): SportLibraryItem[] {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return storeItems;
}

export function getSportLibraryItems(): SportLibraryItem[] {
  return storeItems;
}

export function getSportLibraryItemById(id: string): SportLibraryItem | undefined {
  return storeItems.find((item) => item.id === id);
}

export function formatRuleSummary(item: SportLibraryItem): string {
  if (item.scoringKind === "METRIC" && item.rules.metric) {
    const m = item.rules.metric;
    if (m.inputSource === "JUDGED" && m.judgeConfig) {
      return `评委打分 · ${m.judgeConfig.judgeCount}位评委 · ${m.judgeConfig.maxScore}分制`;
    }
    if (m.unit === "kg/m²") {
      return "kg/m² · 区间达标（国标）";
    }
    const dir =
      m.sortDirection === "RANGE"
        ? "区间达标"
        : m.sortDirection === "ASC"
        ? "越小越优"
        : "越大越优";
    const sec = m.durationSec ? `${m.durationSec}秒 · ` : "";
    return `${sec}${m.unit} · ${dir}`;
  }
  const unitText = PARTICIPANT_UNIT_LABEL[item.participantUnit];
  if (item.scoringKind === "TIMED_SCORE" && item.rules.duration) {
    const d = item.rules.duration;
    const playerText =
      item.participantUnit === "TEAM" && d.starterCount ? `首发${d.starterCount}人` : unitText;
    const capText = d.targetScoreCap ? `(先到${d.targetScoreCap}分胜)` : "";
    return `${d.periods}节×${d.periodMinutes}分钟${capText} · ${playerText}`;
  }
  if (item.scoringKind === "SET_SCORE" && item.rules.setRule) {
    const s = item.rules.setRule;
    const winSets = Math.ceil(s.bestOfSets / 2);
    const playerText =
      item.participantUnit === "TEAM" && s.starterCount ? `${s.starterCount}人` : unitText;
    if (s.unitLabel === "盘") {
      const tbText = s.tieBreakAt ? `(${s.tieBreakAt}:${s.tieBreakAt}抢${s.tieBreakPoints ?? 7})` : "";
      return `${s.bestOfSets}盘${winSets}胜 · ${s.pointsPerSet}局/盘${tbText} · ${playerText}`;
    }
    if (s.pointsPerSet === 1 && !s.winByTwo) {
      return `${s.bestOfSets}局${winSets}胜 · 每局定胜负 · ${playerText}`;
    }
    const capText = s.maxPointsCap ? `(${s.maxPointsCap}封顶)` : "";
    return `${s.bestOfSets}局${winSets}胜 · 每局${s.pointsPerSet}分${capText} · ${playerText}`;
  }
  return SCORING_KIND_LABEL[item.scoringKind];
}

export function createCustomSportItem(
  draft: Omit<SportLibraryItem, "id" | "source" | "updatedAt">
): SportLibraryItem {
  const created: SportLibraryItem = {
    ...draft,
    id: `custom-${Date.now()}`,
    source: "custom",
    updatedAt: nowMinuteStr(),
  };
  storeItems = [created, ...storeItems];
  notify();
  return created;
}

export function updateSportLibraryItem(
  id: string,
  patch: Partial<Omit<SportLibraryItem, "id" | "source">>
): SportLibraryItem | undefined {
  let updated: SportLibraryItem | undefined;
  storeItems = storeItems.map((item) => {
    if (item.id !== id) return item;
    updated = {
      ...item,
      ...patch,
      updatedAt: nowMinuteStr(),
    };
    return updated;
  });
  notify();
  return updated;
}

export function toggleSportItemEnabled(id: string): SportLibraryItem | undefined {
  let updated: SportLibraryItem | undefined;
  storeItems = storeItems.map((item) => {
    if (item.id !== id) return item;
    updated = {
      ...item,
      enabled: !item.enabled,
      updatedAt: nowMinuteStr(),
    };
    return updated;
  });
  notify();
  return updated;
}

export function duplicateSportItem(id: string): SportLibraryItem | undefined {
  const src = getSportLibraryItemById(id);
  if (!src) return undefined;
  const copy: SportLibraryItem = {
    ...src,
    id: `custom-${Date.now()}`,
    code: `${src.code}-COPY`,
    name: `${src.name}（副本）`,
    source: "custom",
    isNationalStandard: false,
    rules: JSON.parse(JSON.stringify(src.rules)) as SportRules,
    updatedAt: nowMinuteStr(),
  };
  storeItems = [copy, ...storeItems];
  notify();
  return copy;
}

export function deleteCustomSportItem(id: string): { ok: boolean; error?: string } {
  const target = getSportLibraryItemById(id);
  if (!target) return { ok: false, error: "项目不存在" };
  if (target.source === "system") {
    return { ok: false, error: "系统内置标准项目不可删除，可点击「停用」或「复制」" };
  }
  storeItems = storeItems.filter((item) => item.id !== id);
  notify();
  return { ok: true };
}

/** 判定团体项目是否存在首发人数及替补换人机制（驱动男女混合「名单 + 场上」双层配比） */
export function getTeamFieldConfig(
  lib?: SportLibraryItem,
  rulesOverride?: SportRules
): { starterCount?: number; hasBench: boolean } {
  if (!lib) return { hasBench: false };
  const rules = rulesOverride ?? lib.rules;
  if (lib.scoringKind === "TIMED_SCORE" && rules.duration) {
    const starterCount = rules.duration.starterCount;
    return {
      starterCount,
      hasBench: Boolean(starterCount && starterCount > 0 && rules.duration.allowSubstitution === true),
    };
  }
  if (lib.scoringKind === "SET_SCORE" && rules.setRule) {
    const starterCount = rules.setRule.starterCount;
    return {
      starterCount,
      hasBench: Boolean(starterCount && starterCount > 0 && rules.setRule.allowSubstitution === true),
    };
  }
  return { hasBench: false };
}

/** 适配「活动管理」的项目选择器 */
export interface ActivityPickerTemplate {
  id: string;
  name: string;
  track: "赛道一 · 国标体测" | "赛道二 · 特色/校园项目";
  category: string;
  sportCategory: SportCategory;
  form: string;
  scoreType: string;
  rankable: boolean;
  gradeRange: string;
  region: string;
  note: string;
  enabled: boolean;
  applicableScenes: SportScene[];
}

export function toActivityPickerTemplate(item: SportLibraryItem): ActivityPickerTemplate {
  const tool = resolveSystemCaptureTool(
    item.sportCategory,
    item.scoringKind,
    item.rules.metric?.inputSource
  );
  return {
    id: item.id,
    name: item.name,
    track: item.isNationalStandard ? "赛道一 · 国标体测" : "赛道二 · 特色/校园项目",
    category: item.sportCategory,
    sportCategory: item.sportCategory,
    form: item.supportedPlayModes
      .map((m) => formatPlayModeLabel(m, item.participantUnit, item.scoringKind))
      .join(" / "),
    scoreType: formatRuleSummary(item),
    rankable: true,
    gradeRange: item.allowedGenders.map((g) => GENDER_LABEL[g]).join("/"),
    region: "全国",
    note: `自动匹配：${tool.name}`,
    enabled: item.enabled,
    applicableScenes: item.applicableScenes,
  };
}
