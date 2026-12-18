import * as React from "react";
import {
  getSportLibraryItemById,
  getTeamFieldConfig,
  type AggregateMethod,
  type GenderGroup,
  type ParticipantUnit,
  type PlayMode,
  type ScoringKind,
  type SportLibraryItem,
  type SportRules,
} from "./sportLibraryStore";

/**
 * 赛事管理 + 二级组别（年级/U组/复合） + 组别×项目矩阵 数据模型
 */

export type TournamentOwnershipMode = "standalone" | "activity_linked";

export type TournamentLevel = "校级" | "区县级" | "市级" | "省级";

export type TournamentStatus = "draft" | "registering" | "ongoing" | "ended";

export type TournamentCreatorRole = "school" | "district";

export type DivisionMode = "grade" | "age_u" | "composite" | "open";

export type EntryFormMode = "INDIVIDUAL" | "TEAM";

/** 组别准入条件：支持年级、出生日期（U组）、二者复合防超龄、公开不限 */
export interface DivisionEligibility {
  mode: DivisionMode;
  grades?: string[];
  uAge?: number;
  birthDateAfter?: string; // YYYY-MM-DD，如 "2015-01-01"
  minAge?: number;
  maxAge?: number;
}

export interface TournamentSubGroup {
  id: string;
  gender: GenderGroup;
}

/** 一级人群大组（如「三年级」「U11」「五年级(U11)」）→ 二级性别小组 */
export interface TournamentDivision {
  id: string;
  name: string;
  eligibility: DivisionEligibility;
  subGroups: TournamentSubGroup[];
}

export interface TournamentSportColumn {
  sportItemId: string;
  entryForm: EntryFormMode;
}

/** 年龄限制开关，默认关闭 = 年龄不限 */
export interface AgeLimitConfig {
  enabled: boolean;
  minAge?: number;
  maxAge?: number;
}

export interface TournamentUnitRuleOverride {
  customRules?: SportRules;
  durationSec?: number;
  aggregateMethod?: AggregateMethod;
  periods?: number;
  periodMinutes?: number;
  breakMinutes?: number;
  bestOfSets?: number;
  minRoster?: number;
  maxRoster?: number;
  note?: string;
}

/** 合并项目库默认规则与赛事单元级覆写（优先使用完整 customRules 快照，否则兼容老扁平字段） */
export function resolveEffectiveSportRules(
  unit: TournamentCompetitionUnit,
  lib: SportLibraryItem
): SportRules {
  if (unit.ruleOverride?.customRules) {
    return JSON.parse(JSON.stringify(unit.ruleOverride.customRules)) as SportRules;
  }
  const cloned = JSON.parse(JSON.stringify(lib.rules)) as SportRules;
  const ov = unit.ruleOverride;
  if (!ov) return cloned;

  if (cloned.metric) {
    if (ov.durationSec !== undefined) cloned.metric.durationSec = ov.durationSec;
    if (ov.aggregateMethod !== undefined) cloned.metric.aggregateMethod = ov.aggregateMethod;
  }
  if (cloned.duration) {
    if (ov.periods !== undefined) cloned.duration.periods = ov.periods;
    if (ov.periodMinutes !== undefined) cloned.duration.periodMinutes = ov.periodMinutes;
    if (ov.breakMinutes !== undefined) cloned.duration.breakMinutes = ov.breakMinutes;
  }
  if (cloned.setRule) {
    if (ov.bestOfSets !== undefined) cloned.setRule.bestOfSets = ov.bestOfSets;
  }
  return cloned;
}

/** 判断某赛项单元相对项目库默认规则是否做过微调（或填有备注） */
export function hasCustomRuleOverride(
  unit: TournamentCompetitionUnit,
  lib?: SportLibraryItem
): boolean {
  if (!unit.ruleOverride) return false;
  if (unit.ruleOverride.note?.trim()) return true;
  if (!lib) return false;
  return JSON.stringify(resolveEffectiveSportRules(unit, lib)) !== JSON.stringify(lib.rules);
}

export interface TournamentProjectOverride {
  periods?: number;
  periodMinutes?: number;
  breakMinutes?: number;
  minRoster?: number;
  maxRoster?: number;
  playMode?: PlayMode;
  scoreNote?: string;
}

export interface TournamentProjectConfig {
  sportItemId: string;
  inheritedFromActivity: boolean;
  rulePolicy: "locked" | "overridable" | "custom";
  override: TournamentProjectOverride;
}

/** 男女混合小组下的团体配比模式：固定人数 / 保底人数 / 男女各半 */
export type MixedGenderRatioMode = "FIXED" | "MINIMUM" | "EQUAL";

export interface MixedGenderRule {
  mode: MixedGenderRatioMode;
  maleCount?: number;
  femaleCount?: number;
  minMale?: number;
  minFemale?: number;
  allowDiffOne?: boolean;
  /** 当项目具备替补席（starterCount + allowSubstitution）时，可追加「场上同时在场」下限 */
  onFieldEnabled?: boolean;
  onFieldMinMale?: number;
  onFieldMinFemale?: number;
}

/**
 * 最小比赛单元：（一级大组 · 二级性别小组）× 参赛项目
 * 下游报名、阶段编排、赛程排期、赛果录入均直接消费此单元 ID
 */
export interface TournamentCompetitionUnit {
  id: string;
  sportItemId: string;
  divisionId?: string;
  subGroupId?: string;
  gradeLabel: string; // 大组名（如 "三年级" / "U11" / "五年级(U11)"）
  gender: GenderGroup;
  groupName?: string;
  entryForm?: EntryFormMode;
  mixedGenderRule?: MixedGenderRule;
  eligibilitySummary?: string;
  ageLimit: AgeLimitConfig;
  playMode: PlayMode;
  stagePreset: string;
  ruleOverride?: TournamentUnitRuleOverride;
  locked: boolean;
  enrolledCount: number;
}

/** 报名通道模式：学校先定名单家长补签 / 家长自主选报+签署 / 双通道并行 */
export type H5RegistrationMode = "SCHOOL_FIRST_PARENT_SIGN" | "PARENT_SELF_APPLY" | "BOTH";

/** 全赛事报名与兼项限制配置 */
export interface TournamentRegistrationConfig {
  h5Mode: H5RegistrationMode;
  /** 每位学生最多可兼报的个人项目数量（0 = 不限） */
  maxIndividualEvents: number;
  /** 集体/团体项目是否不计入个人兼项上限 */
  excludeTeamFromLimit: boolean;
  /** 家长自主报名提交后是否需要后台审核通过 */
  requireParentApprovalOnSelfApply: boolean;
}

export interface FitnessTournament {
  id: string;
  name: string;
  ownershipMode: TournamentOwnershipMode;
  activityId?: string;
  implicitContainerLabel?: string;
  promotionTierLabel?: string;
  level: TournamentLevel;
  deliveryMode: "线下" | "线上线下结合";
  hostOrg: string;
  regStartDate: string;
  regEndDate: string;
  matchStartDate: string;
  matchEndDate: string;
  published: boolean;
  requireInsurance: boolean;
  requireConsent: boolean;
  inheritedComplianceFromActivity: boolean;
  registrationConfig?: TournamentRegistrationConfig;
  divisions?: TournamentDivision[];
  selectedSports?: TournamentSportColumn[];
  projectConfigs: TournamentProjectConfig[];
  competitionUnits: TournamentCompetitionUnit[];
  creatorRole: TournamentCreatorRole;
  creator: string;
  createdAt: string;
  updatedAt: string;
}

export function getTournamentRegistrationConfig(
  t?: FitnessTournament
): TournamentRegistrationConfig {
  return {
    h5Mode: t?.registrationConfig?.h5Mode ?? "BOTH",
    maxIndividualEvents: t?.registrationConfig?.maxIndividualEvents ?? 2,
    excludeTeamFromLimit: t?.registrationConfig?.excludeTeamFromLimit ?? true,
    requireParentApprovalOnSelfApply:
      t?.registrationConfig?.requireParentApprovalOnSelfApply ?? true,
  };
}

export function updateTournamentRegistrationConfig(
  tournamentId: string,
  patch: Partial<TournamentRegistrationConfig>
): TournamentRegistrationConfig | undefined {
  const src = getFitnessTournamentById(tournamentId);
  if (!src) return undefined;
  const next: TournamentRegistrationConfig = {
    ...getTournamentRegistrationConfig(src),
    ...patch,
  };
  updateFitnessTournament(tournamentId, { registrationConfig: next });
  return next;
}

export const GRADE_PRESETS: Array<{ id: string; label: string; grades: string[] }> = [
  { id: "primary-3-6", label: "小学三至六年级", grades: ["三年级", "四年级", "五年级", "六年级"] },
  { id: "primary-all", label: "小学全学段", grades: ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级"] },
  { id: "junior-all", label: "初中全学段", grades: ["初一", "初二", "初三"] },
  { id: "senior-all", label: "高中全学段", grades: ["高一", "高二", "高三"] },
];

export const ALL_GRADES: string[] = [
  "一年级",
  "二年级",
  "三年级",
  "四年级",
  "五年级",
  "六年级",
  "初一",
  "初二",
  "初三",
  "高一",
  "高二",
  "高三",
];

export const U_AGE_PRESETS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] as const;

export const DEFAULT_GRADE_U_AGE: Record<string, number> = {
  一年级: 7,
  二年级: 8,
  三年级: 9,
  四年级: 10,
  五年级: 11,
  六年级: 12,
  初一: 13,
  初二: 14,
  初三: 15,
  高一: 16,
  高二: 17,
  高三: 18,
};

export const DEFAULT_U_AGE_GRADE: Record<number, string> = {
  7: "一年级",
  8: "二年级",
  9: "三年级",
  10: "四年级",
  11: "五年级",
  12: "六年级",
  13: "初一",
  14: "初二",
  15: "初三",
  16: "高一",
  17: "高二",
  18: "高三",
};

export function computeBirthDateForU(
  uAge: number,
  cutoff: "jan1" | "sep1" = "jan1",
  baseYear = 2026
): string {
  if (cutoff === "sep1") {
    return `${baseYear - uAge - 1}-09-01`;
  }
  return `${baseYear - uAge}-01-01`;
}

export function formatDivisionEligibility(e: DivisionEligibility): string {
  if (e.mode === "open") return "公开不限";
  const parts: string[] = [];
  if (e.grades && e.grades.length > 0) {
    parts.push(`限${e.grades.join("、")}`);
  }
  if (e.birthDateAfter) {
    parts.push(`${e.birthDateAfter} 及以后出生`);
  } else if (typeof e.uAge === "number") {
    parts.push(`${e.uAge}岁及以下`);
  } else if (typeof e.minAge === "number" || typeof e.maxAge === "number") {
    parts.push(`${e.minAge ?? 6}-${e.maxAge ?? 18}岁`);
  }
  return parts.length > 0 ? parts.join(" · ") : "年级不限";
}

export const STAGE_PRESETS_BY_KIND: Record<ScoringKind, string[]> = {
  TIMED_SCORE: [
    "单淘汰 + 季军赛",
    "小组循环 + 淘汰决赛",
    "第一阶段淘汰 + 第二阶段单循环",
    "单循环积分赛",
  ],
  SET_SCORE: [
    "单淘汰 + 季军赛",
    "小组循环 + 淘汰决赛",
    "双败淘汰",
  ],
  METRIC: [
    "全员普测排位 + 分档点将淘汰",
    "小组循环 + 淘汰决赛",
    "成绩排位 + 对阵淘汰",
    "单轮测试排位赛",
    "预赛 + 决赛",
  ],
};

export interface TournamentTemplateDef {
  id: string;
  name: string;
  badge: string;
  desc: string;
  defaultTournamentName: string;
  level: TournamentLevel;
  hostOrg: string;
  grades: string[];
  genders: GenderGroup[];
  sports: Array<{
    sportItemId: string;
    entryForm: EntryFormMode;
    playMode: PlayMode;
    stagePreset: string;
  }>;
}

export const TOURNAMENT_QUICK_TEMPLATES: TournamentTemplateDef[] = [
  {
    id: "tpl-fitness-census-pk",
    name: "体测两阶段标准赛（普测+分档点将淘汰）",
    badge: "体测推荐",
    desc: "1个男女混合项目贯通：第1阶段全班普测排位并沉淀基线，第2阶段四强/八强按10人男女各半做分档点将淘汰赛",
    defaultTournamentName: "2026 学年校内体测联赛（普测排位 + 分档点将淘汰）",
    level: "校级",
    hostOrg: "学校体育教研组",
    grades: ["三年级", "四年级"],
    genders: ["MIXED"],
    sports: [
      {
        sportItemId: "rope-1min",
        entryForm: "TEAM",
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "全员普测排位 + 分档点将淘汰",
      },
    ],
  },
  {
    id: "tpl-rope-pk",
    name: "1 分钟跳绳班级对抗赛",
    badge: "体测特色",
    desc: "适合小学/初中开展班级对抗，支持先排位后对阵或小组循环+淘汰",
    defaultTournamentName: "2026 春季校园 1 分钟跳绳班级对抗赛（新建）",
    level: "校级",
    hostOrg: "学校体育教研组",
    grades: ["三年级", "四年级", "五年级", "六年级"],
    genders: ["MIXED"],
    sports: [
      {
        sportItemId: "rope-1min",
        entryForm: "TEAM",
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "小组循环 + 淘汰决赛",
      },
    ],
  },
  {
    id: "tpl-football-league",
    name: "校园五人制足球班级联赛",
    badge: "球类对阵",
    desc: "按年级建男子/混合组，直接继承五人制足球时长、轮换与红黄牌规则",
    defaultTournamentName: "2026 学年“校长杯”五人制足球班级联赛",
    level: "校级",
    hostOrg: "学校体育教研组",
    grades: ["三年级", "四年级", "五年级", "六年级"],
    genders: ["MALE"],
    sports: [
      {
        sportItemId: "football-5v5",
        entryForm: "TEAM",
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "小组循环 + 淘汰决赛",
      },
    ],
  },
  {
    id: "tpl-sports-meet",
    name: "春季校运会体测挑战赛",
    badge: "田径体测",
    desc: "包含 50 米跑、立定跳远、1 分钟跳绳，分男/女子组，支持矩阵快速设项",
    defaultTournamentName: "2026 春季田径与体测趣味运动会",
    level: "校级",
    hostOrg: "学校德育处 / 体育组",
    grades: ["三年级", "四年级", "五年级"],
    genders: ["MALE", "FEMALE"],
    sports: [
      {
        sportItemId: "gb-50m",
        entryForm: "INDIVIDUAL",
        playMode: "INDIVIDUAL_RANKING",
        stagePreset: "单轮测试排位赛",
      },
      {
        sportItemId: "gb-standing-jump",
        entryForm: "INDIVIDUAL",
        playMode: "INDIVIDUAL_RANKING",
        stagePreset: "单轮测试排位赛",
      },
      {
        sportItemId: "rope-1min",
        entryForm: "INDIVIDUAL",
        playMode: "INDIVIDUAL_RANKING",
        stagePreset: "成绩排位 + 对阵淘汰",
      },
    ],
  },
];

function nowDateTimeMinute(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function formatAgeLimitLabel(ageLimit: AgeLimitConfig): string {
  if (!ageLimit.enabled) return "年龄不限";
  const min = ageLimit.minAge ?? 6;
  const max = ageLimit.maxAge ?? 18;
  return `${min}-${max}岁`;
}

export function computeTournamentStatus(
  t: Pick<FitnessTournament, "published" | "regStartDate" | "regEndDate" | "matchStartDate" | "matchEndDate">
): TournamentStatus {
  if (!t.published) return "draft";
  const now = nowDateTimeMinute();
  if (t.matchEndDate && now > t.matchEndDate) return "ended";
  if (t.matchStartDate && now >= t.matchStartDate) return "ongoing";
  return "registering";
}

export function canSportEnterMixedGroup(sportItemId: string): boolean {
  const lib = getSportLibraryItemById(sportItemId);
  if (!lib) return false;
  if (!lib.allowedGenders.includes("MIXED")) return false;
  if (lib.participantUnit === "TEAM" || lib.participantUnit === "PAIR") return true;
  return (
    canToggleSportEntryForm(sportItemId) || getDefaultEntryFormForSport(sportItemId) === "TEAM"
  );
}

export function createDefaultMixedGenderRule(
  sportItemId: string,
  rulesOverride?: SportRules
): MixedGenderRule | undefined {
  const lib = getSportLibraryItemById(sportItemId);
  if (!lib) return { mode: "EQUAL", allowDiffOne: false };
  if (lib.participantUnit === "PAIR") {
    return { mode: "FIXED", maleCount: 1, femaleCount: 1 };
  }
  const { starterCount, hasBench } = getTeamFieldConfig(lib, rulesOverride);
  if (hasBench && starterCount) {
    const onFieldMinMale = starterCount >= 2 ? 1 : 0;
    const onFieldMinFemale = starterCount >= 1 ? 1 : 0;
    return {
      mode: "MINIMUM",
      minMale: 1,
      minFemale: 2,
      onFieldEnabled: true,
      onFieldMinMale,
      onFieldMinFemale,
    };
  }
  if (starterCount && starterCount > 0) {
    return {
      mode: "FIXED",
      maleCount: Math.floor(starterCount / 2),
      femaleCount: Math.ceil(starterCount / 2),
    };
  }
  return { mode: "EQUAL", allowDiffOne: false };
}

export function formatMixedGenderRuleSummary(
  rule?: MixedGenderRule,
  participantUnit?: ParticipantUnit
): string {
  if (participantUnit === "PAIR") return "1男1女";
  if (!rule) return "男女混合";

  let base = "男女混合";
  if (rule.mode === "FIXED") {
    base = `固定${rule.maleCount ?? 0}男${rule.femaleCount ?? 0}女`;
  } else if (rule.mode === "MINIMUM") {
    const m = rule.minMale ?? 0;
    const f = rule.minFemale ?? 0;
    if (m > 0 && f > 0) base = `男≥${m}·女≥${f}`;
    else if (m > 0) base = `男≥${m}`;
    else if (f > 0) base = `女≥${f}`;
    else base = "男女保底不限";
  } else {
    base = rule.allowDiffOne ? "男女各半(可差1)" : "男女各半";
  }

  if (rule.onFieldEnabled) {
    const fm = rule.onFieldMinMale ?? 0;
    const ff = rule.onFieldMinFemale ?? 0;
    if (fm > 0 || ff > 0) {
      const parts: string[] = [];
      if (fm > 0) parts.push(`${fm}男`);
      if (ff > 0) parts.push(`${ff}女`);
      return `${base}(场上≥${parts.join("")})`;
    }
  }
  return base;
}

export function validateTeamMixedGender(
  boys: number,
  girls: number,
  rule?: MixedGenderRule,
  participantUnit?: ParticipantUnit
): { ok: boolean; reason?: string } {
  if (participantUnit === "PAIR") {
    return boys === 1 && girls === 1
      ? { ok: true }
      : { ok: false, reason: `双人混合须 1 男 1 女（当前 ${boys} 男 ${girls} 女）` };
  }
  if (!rule) {
    return boys >= 1 && girls >= 1
      ? { ok: true }
      : { ok: false, reason: `须同时含男女队员（当前 ${boys} 男 ${girls} 女）` };
  }
  if (rule.mode === "FIXED") {
    const reqM = rule.maleCount ?? 0;
    const reqF = rule.femaleCount ?? 0;
    if (boys === reqM && girls === reqF) return { ok: true };
    return {
      ok: false,
      reason: `须固定 ${reqM} 男 ${reqF} 女（当前 ${boys} 男 ${girls} 女）`,
    };
  }
  if (rule.mode === "MINIMUM") {
    const minM = rule.minMale ?? 0;
    const minF = rule.minFemale ?? 0;
    const lacks: string[] = [];
    if (boys < minM) lacks.push(`男至少 ${minM} 人（当前 ${boys}）`);
    if (girls < minF) lacks.push(`女至少 ${minF} 人（当前 ${girls}）`);
    if (lacks.length === 0) return { ok: true };
    return { ok: false, reason: lacks.join("，") };
  }

  const total = boys + girls;
  if (total === 0) return { ok: false, reason: "暂无队员名单" };
  const diff = Math.abs(boys - girls);
  if (rule.allowDiffOne) {
    return diff <= 1 && boys > 0 && girls > 0
      ? { ok: true }
      : { ok: false, reason: `须男女各半且最多差 1 人（当前 ${boys} 男 ${girls} 女）` };
  }
  return diff === 0 && boys > 0
    ? { ok: true }
    : { ok: false, reason: `须男女各半 1:1（当前 ${boys} 男 ${girls} 女）` };
}

export function isGenderCompatibleWithSport(gender: GenderGroup, sportItemId: string): boolean {
  const lib = getSportLibraryItemById(sportItemId);
  if (!lib || lib.allowedGenders.length === 0) return true;
  if (gender === "MIXED") {
    return canSportEnterMixedGroup(sportItemId);
  }
  if (gender === "OPEN") {
    return lib.allowedGenders.includes("OPEN") || lib.allowedGenders.includes("MIXED");
  }
  return lib.allowedGenders.includes(gender) || lib.allowedGenders.includes("OPEN");
}

export function getDefaultEntryFormForSport(sportItemId: string): EntryFormMode {
  const lib = getSportLibraryItemById(sportItemId);
  if (!lib) return "INDIVIDUAL";
  if (lib.participantUnit === "TEAM") return "TEAM";
  if (lib.supportedPlayModes.includes("TEAM_AGG_RANKING") && !lib.supportedPlayModes.includes("INDIVIDUAL_RANKING")) {
    return "TEAM";
  }
  return "INDIVIDUAL";
}

export function canToggleSportEntryForm(sportItemId: string): boolean {
  const lib = getSportLibraryItemById(sportItemId);
  if (!lib) return false;
  // 测数据型或同时支持个人与团体的项目可切换「个人参赛 / 团体参赛」
  if (lib.scoringKind === "METRIC" && lib.participantUnit === "INDIVIDUAL") {
    return (
      lib.supportedPlayModes.includes("INDIVIDUAL_RANKING") &&
      (lib.supportedPlayModes.includes("TEAM_AGG_RANKING") ||
        lib.supportedPlayModes.includes("HEAD_TO_HEAD_VS"))
    );
  }
  return false;
}

/** 获取赛事生效的一级→二级组别列表（自动兼容历史仅有 competitionUnits 的赛事） */
export function getEffectiveDivisions(t: FitnessTournament): TournamentDivision[] {
  if (t.divisions && t.divisions.length > 0) return t.divisions;
  const map = new Map<string, TournamentDivision>();
  t.competitionUnits.forEach((u, idx) => {
    const existing = map.get(u.gradeLabel);
    if (existing) {
      if (!existing.subGroups.some((sg) => sg.gender === u.gender)) {
        existing.subGroups.push({
          id: u.subGroupId ?? `sg-${existing.id}-${u.gender}`,
          gender: u.gender,
        });
      }
    } else {
      const divId = u.divisionId ?? `div-${t.id}-${idx}`;
      map.set(u.gradeLabel, {
        id: divId,
        name: u.gradeLabel,
        eligibility: {
          mode: "grade",
          grades: [u.gradeLabel],
          ...(u.ageLimit.enabled
            ? { minAge: u.ageLimit.minAge, maxAge: u.ageLimit.maxAge }
            : {}),
        },
        subGroups: [
          {
            id: u.subGroupId ?? `sg-${divId}-${u.gender}`,
            gender: u.gender,
          },
        ],
      });
    }
  });
  return Array.from(map.values());
}

/** 获取赛事已引入的项目列（自动兼容历史数据） */
export function getEffectiveSelectedSports(t: FitnessTournament): TournamentSportColumn[] {
  if (t.selectedSports && t.selectedSports.length > 0) return t.selectedSports;
  const map = new Map<string, TournamentSportColumn>();
  t.competitionUnits.forEach((u) => {
    if (!map.has(u.sportItemId)) {
      map.set(u.sportItemId, {
        sportItemId: u.sportItemId,
        entryForm:
          u.entryForm ??
          (u.playMode === "INDIVIDUAL_RANKING" ? "INDIVIDUAL" : "TEAM"),
      });
    }
  });
  return Array.from(map.values());
}

const INITIAL_TOURNAMENTS: FitnessTournament[] = [
  {
    id: "trn-fitness-league-2026",
    name: "2026 春季校内体测联赛（普测排位 + 分档点将示范）",
    ownershipMode: "standalone",
    implicitContainerLabel: "本校独立赛事",
    level: "校级",
    deliveryMode: "线下",
    hostOrg: "实验小学体育教研组",
    regStartDate: "2026-03-05 08:00",
    regEndDate: "2026-03-15 18:00",
    matchStartDate: "2026-03-20 08:00",
    matchEndDate: "2027-06-30 18:00",
    published: true,
    requireInsurance: true,
    requireConsent: true,
    inheritedComplianceFromActivity: false,
    registrationConfig: {
      h5Mode: "BOTH",
      maxIndividualEvents: 2,
      excludeTeamFromLimit: true,
      requireParentApprovalOnSelfApply: true,
    },
    divisions: [
      {
        id: "div-fl-g3",
        name: "三年级",
        eligibility: { mode: "grade", grades: ["三年级"] },
        subGroups: [{ id: "sg-fl-g3-mix", gender: "MIXED" }],
      },
      {
        id: "div-fl-g4",
        name: "四年级",
        eligibility: { mode: "grade", grades: ["四年级"] },
        subGroups: [{ id: "sg-fl-g4-mix", gender: "MIXED" }],
      },
    ],
    selectedSports: [{ sportItemId: "rope-1min", entryForm: "TEAM" }],
    projectConfigs: [
      {
        sportItemId: "rope-1min",
        inheritedFromActivity: false,
        rulePolicy: "custom",
        override: {
          playMode: "HEAD_TO_HEAD_VS",
          scoreNote:
            "大名单保底≥5男5女全班入池；第1阶段全员普测排位沉淀基线，第2阶段每场分档点将10人（5男5女）PK 均分",
        },
      },
    ],
    competitionUnits: [
      {
        id: "unit-fl-g3-rope",
        divisionId: "div-fl-g3",
        subGroupId: "sg-fl-g3-mix",
        sportItemId: "rope-1min",
        gradeLabel: "三年级",
        gender: "MIXED",
        groupName: "三年级 · 男女混合组",
        entryForm: "TEAM",
        eligibilitySummary: "限三年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "全员普测排位 + 分档点将淘汰",
        mixedGenderRule: { mode: "MINIMUM", minMale: 5, minFemale: 5 },
        ruleOverride: { durationSec: 60, aggregateMethod: "AVG" },
        locked: false,
        enrolledCount: 6,
      },
      {
        id: "unit-fl-g4-rope",
        divisionId: "div-fl-g4",
        subGroupId: "sg-fl-g4-mix",
        sportItemId: "rope-1min",
        gradeLabel: "四年级",
        gender: "MIXED",
        groupName: "四年级 · 男女混合组",
        entryForm: "TEAM",
        eligibilitySummary: "限四年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "全员普测排位 + 分档点将淘汰",
        mixedGenderRule: { mode: "MINIMUM", minMale: 5, minFemale: 5 },
        ruleOverride: { durationSec: 60, aggregateMethod: "AVG" },
        locked: false,
        enrolledCount: 2,
      },
    ],
    creatorRole: "school",
    creator: "李主任",
    createdAt: "2026-03-05 09:00",
    updatedAt: "2026-03-10 15:30",
  },
  {
    id: "trn-rope-2026-spring",
    name: "2026 春季校园 1 分钟跳绳班级对抗赛",
    ownershipMode: "standalone",
    implicitContainerLabel: "本校独立赛事",
    level: "校级",
    deliveryMode: "线下",
    hostOrg: "实验小学体育教研组",
    regStartDate: "2026-03-01 08:00",
    regEndDate: "2026-03-10 18:00",
    matchStartDate: "2026-03-15 08:00",
    matchEndDate: "2027-06-30 18:00",
    published: true,
    requireInsurance: false,
    requireConsent: false,
    inheritedComplianceFromActivity: false,
    divisions: [
      {
        id: "div-rope-g3",
        name: "三年级",
        eligibility: { mode: "grade", grades: ["三年级"] },
        subGroups: [{ id: "sg-rope-g3-mix", gender: "MIXED" }],
      },
      {
        id: "div-rope-g4",
        name: "四年级",
        eligibility: { mode: "grade", grades: ["四年级"] },
        subGroups: [{ id: "sg-rope-g4-mix", gender: "MIXED" }],
      },
      {
        id: "div-rope-g5",
        name: "五年级",
        eligibility: { mode: "grade", grades: ["五年级"] },
        subGroups: [{ id: "sg-rope-g5-mix", gender: "MIXED" }],
      },
      {
        id: "div-rope-g6",
        name: "六年级",
        eligibility: { mode: "grade", grades: ["六年级"] },
        subGroups: [{ id: "sg-rope-g6-mix", gender: "MIXED" }],
      },
    ],
    selectedSports: [{ sportItemId: "rope-1min", entryForm: "TEAM" }],
    projectConfigs: [
      {
        sportItemId: "rope-1min",
        inheritedFromActivity: false,
        rulePolicy: "custom",
        override: {
          playMode: "HEAD_TO_HEAD_VS",
          scoreNote: "两班对阵比全队平均次数，小学三至六年级男女混合出战",
        },
      },
    ],
    competitionUnits: [
      {
        id: "unit-rope-g3",
        divisionId: "div-rope-g3",
        subGroupId: "sg-rope-g3-mix",
        sportItemId: "rope-1min",
        gradeLabel: "三年级",
        gender: "MIXED",
        groupName: "三年级 · 男女混合组",
        entryForm: "TEAM",
        eligibilitySummary: "限三年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "小组循环 + 淘汰决赛",
        mixedGenderRule: { mode: "EQUAL", allowDiffOne: false },
        ruleOverride: { durationSec: 60, aggregateMethod: "AVG" },
        locked: false,
        enrolledCount: 8,
      },
      {
        id: "unit-rope-g4",
        divisionId: "div-rope-g4",
        subGroupId: "sg-rope-g4-mix",
        sportItemId: "rope-1min",
        gradeLabel: "四年级",
        gender: "MIXED",
        groupName: "四年级 · 男女混合组",
        entryForm: "TEAM",
        eligibilitySummary: "限四年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "小组循环 + 淘汰决赛",
        mixedGenderRule: { mode: "EQUAL", allowDiffOne: false },
        ruleOverride: { durationSec: 60, aggregateMethod: "AVG" },
        locked: false,
        enrolledCount: 4,
      },
      {
        id: "unit-rope-g5",
        divisionId: "div-rope-g5",
        subGroupId: "sg-rope-g5-mix",
        sportItemId: "rope-1min",
        gradeLabel: "五年级",
        gender: "MIXED",
        groupName: "五年级 · 男女混合组",
        entryForm: "TEAM",
        eligibilitySummary: "限五年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "小组循环 + 淘汰决赛",
        mixedGenderRule: { mode: "EQUAL", allowDiffOne: false },
        ruleOverride: { durationSec: 60, aggregateMethod: "AVG" },
        locked: false,
        enrolledCount: 4,
      },
      {
        id: "unit-rope-g6",
        divisionId: "div-rope-g6",
        subGroupId: "sg-rope-g6-mix",
        sportItemId: "rope-1min",
        gradeLabel: "六年级",
        gender: "MIXED",
        groupName: "六年级 · 男女混合组",
        entryForm: "TEAM",
        eligibilitySummary: "限六年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "单淘汰 + 季军赛",
        mixedGenderRule: { mode: "EQUAL", allowDiffOne: false },
        ruleOverride: { durationSec: 60, aggregateMethod: "AVG" },
        locked: false,
        enrolledCount: 4,
      },
    ],
    creatorRole: "school",
    creator: "学校体育教师",
    createdAt: "2026-03-01 09:00",
    updatedAt: "2026-12-15 10:00",
  },
  {
    id: "trn-hy-cup",
    name: "汉峪小学第四届“校长杯”班级足球联赛",
    ownershipMode: "standalone",
    implicitContainerLabel: "本校独立赛事",
    level: "校级",
    deliveryMode: "线下",
    hostOrg: "汉峪小学体育教研组",
    regStartDate: "2026-12-11 00:00",
    regEndDate: "2026-12-15 23:59",
    matchStartDate: "2026-12-16 00:00",
    matchEndDate: "2026-12-31 23:59",
    published: true,
    requireInsurance: false,
    requireConsent: true,
    inheritedComplianceFromActivity: false,
    divisions: [
      {
        id: "div-hy-g3",
        name: "三年级",
        eligibility: { mode: "grade", grades: ["三年级"] },
        subGroups: [{ id: "sg-hy-g3-m", gender: "MALE" }],
      },
      {
        id: "div-hy-g4",
        name: "四年级",
        eligibility: { mode: "grade", grades: ["四年级"] },
        subGroups: [{ id: "sg-hy-g4-m", gender: "MALE" }],
      },
      {
        id: "div-hy-g5",
        name: "五年级(U11)",
        eligibility: {
          mode: "composite",
          grades: ["五年级"],
          uAge: 11,
          birthDateAfter: "2015-01-01",
        },
        subGroups: [{ id: "sg-hy-g5-m", gender: "MALE" }],
      },
      {
        id: "div-hy-g6",
        name: "六年级(U12)",
        eligibility: {
          mode: "composite",
          grades: ["六年级"],
          uAge: 12,
          birthDateAfter: "2014-01-01",
        },
        subGroups: [{ id: "sg-hy-g6-m", gender: "MALE" }],
      },
    ],
    selectedSports: [{ sportItemId: "football-5v5", entryForm: "TEAM" }],
    projectConfigs: [
      {
        sportItemId: "football-5v5",
        inheritedFromActivity: false,
        rulePolicy: "custom",
        override: {
          periods: 2,
          periodMinutes: 10,
          breakMinutes: 5,
          minRoster: 5,
          maxRoster: 12,
          playMode: "HEAD_TO_HEAD_VS",
          scoreNote: "常规打平直接点球 3 罚（四年级组复用同规则）",
        },
      },
    ],
    competitionUnits: [
      {
        id: "unit-hy-g3",
        divisionId: "div-hy-g3",
        subGroupId: "sg-hy-g3-m",
        sportItemId: "football-5v5",
        gradeLabel: "三年级",
        gender: "MALE",
        entryForm: "TEAM",
        eligibilitySummary: "限三年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "单淘汰 + 季军赛",
        locked: true,
        enrolledCount: 8,
      },
      {
        id: "unit-hy-g4",
        divisionId: "div-hy-g4",
        subGroupId: "sg-hy-g4-m",
        sportItemId: "football-5v5",
        gradeLabel: "四年级",
        gender: "MALE",
        entryForm: "TEAM",
        eligibilitySummary: "限四年级",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "单淘汰 + 季军赛",
        locked: true,
        enrolledCount: 8,
      },
      {
        id: "unit-hy-g5",
        divisionId: "div-hy-g5",
        subGroupId: "sg-hy-g5-m",
        sportItemId: "football-5v5",
        gradeLabel: "五年级(U11)",
        gender: "MALE",
        entryForm: "TEAM",
        eligibilitySummary: "限五年级 · 2015-01-01 及以后出生",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "单淘汰 + 季军赛",
        locked: false,
        enrolledCount: 6,
      },
      {
        id: "unit-hy-g6",
        divisionId: "div-hy-g6",
        subGroupId: "sg-hy-g6-m",
        sportItemId: "football-5v5",
        gradeLabel: "六年级(U12)",
        gender: "MALE",
        entryForm: "TEAM",
        eligibilitySummary: "限六年级 · 2014-01-01 及以后出生",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "第一阶段淘汰 + 第二阶段单循环",
        locked: true,
        enrolledCount: 6,
      },
    ],
    creatorRole: "school",
    creator: "学校体育教师",
    createdAt: "2026-12-10 15:00",
    updatedAt: "2026-12-13 10:00",
  },
  {
    id: "trn-15z-autumn",
    name: "北京市第十五中学 · 2026秋季国标体测与班级挑战赛",
    ownershipMode: "activity_linked",
    activityId: "act-2026-fitness-national",
    promotionTierLabel: "校内全员海选赛",
    level: "校级",
    deliveryMode: "线下",
    hostOrg: "北京市第十五中学",
    regStartDate: "2026-09-10 08:00",
    regEndDate: "2026-09-25 18:00",
    matchStartDate: "2026-10-08 08:00",
    matchEndDate: "2026-12-28 18:00",
    published: true,
    requireInsurance: true,
    requireConsent: true,
    inheritedComplianceFromActivity: true,
    projectConfigs: [
      {
        sportItemId: "gb-50m",
        inheritedFromActivity: true,
        rulePolicy: "locked",
        override: { playMode: "TEAM_AGG_RANKING" },
      },
      {
        sportItemId: "gb-standing-jump",
        inheritedFromActivity: true,
        rulePolicy: "locked",
        override: { playMode: "TEAM_AGG_RANKING" },
      },
      {
        sportItemId: "rope-1min",
        inheritedFromActivity: true,
        rulePolicy: "overridable",
        override: { playMode: "HEAD_TO_HEAD_VS", scoreNote: "班级 1v1 均分对抗挑战" },
      },
    ],
    competitionUnits: [
      {
        id: "unit-15z-g1-50m",
        sportItemId: "gb-50m",
        gradeLabel: "高一",
        gender: "MIXED",
        ageLimit: { enabled: false },
        playMode: "TEAM_AGG_RANKING",
        stagePreset: "全员预选 + 分层抽样淘汰",
        locked: true,
        enrolledCount: 12,
      },
      {
        id: "unit-15z-g1-jump",
        sportItemId: "gb-standing-jump",
        gradeLabel: "高一",
        gender: "MIXED",
        ageLimit: { enabled: false },
        playMode: "TEAM_AGG_RANKING",
        stagePreset: "全员预选 + 分层抽样淘汰",
        locked: true,
        enrolledCount: 12,
      },
      {
        id: "unit-15z-g2-rope",
        sportItemId: "rope-1min",
        gradeLabel: "高二",
        gender: "MIXED",
        ageLimit: { enabled: false },
        playMode: "HEAD_TO_HEAD_VS",
        stagePreset: "班级对阵挑战赛（均分PK）",
        locked: false,
        enrolledCount: 10,
      },
    ],
    creatorRole: "district",
    creator: "区县赛事管理员",
    createdAt: "2026-09-05 09:20",
    updatedAt: "2026-12-12 16:40",
  },
  {
    id: "trn-jh-spring",
    name: "镜湖区初中 · 2027春季校运会与体测选拔赛",
    ownershipMode: "activity_linked",
    activityId: "act-2027-spring-demo",
    promotionTierLabel: "全区统一校级赛",
    level: "区县级",
    deliveryMode: "线下",
    hostOrg: "芜湖市镜湖区教育局",
    regStartDate: "2027-03-20 08:00",
    regEndDate: "2027-04-05 18:00",
    matchStartDate: "2027-04-10 08:00",
    matchEndDate: "2027-04-25 18:00",
    published: true,
    requireInsurance: true,
    requireConsent: true,
    inheritedComplianceFromActivity: true,
    divisions: [
      {
        id: "div-jh-j1",
        name: "初一",
        eligibility: { mode: "grade", grades: ["初一"] },
        subGroups: [
          { id: "sg-jh-j1-m", gender: "MALE" },
          { id: "sg-jh-j1-f", gender: "FEMALE" },
        ],
      },
      {
        id: "div-jh-j2",
        name: "初二",
        eligibility: { mode: "grade", grades: ["初二"] },
        subGroups: [
          { id: "sg-jh-j2-m", gender: "MALE" },
          { id: "sg-jh-j2-f", gender: "FEMALE" },
        ],
      },
      {
        id: "div-jh-u15",
        name: "U15",
        eligibility: { mode: "age_u", uAge: 15, birthDateAfter: "2011-01-01" },
        subGroups: [
          { id: "sg-jh-u15-m", gender: "MALE" },
          { id: "sg-jh-u15-f", gender: "FEMALE" },
        ],
      },
    ],
    selectedSports: [
      { sportItemId: "gb-50m", entryForm: "INDIVIDUAL" },
      { sportItemId: "gb-standing-jump", entryForm: "INDIVIDUAL" },
      { sportItemId: "gb-800m", entryForm: "INDIVIDUAL" },
      { sportItemId: "gb-1000m", entryForm: "INDIVIDUAL" },
      { sportItemId: "rope-1min", entryForm: "TEAM" },
    ],
    projectConfigs: [
      {
        sportItemId: "gb-50m",
        inheritedFromActivity: true,
        rulePolicy: "locked",
        override: { playMode: "INDIVIDUAL_RANKING" },
      },
      {
        sportItemId: "rope-1min",
        inheritedFromActivity: true,
        rulePolicy: "overridable",
        override: { playMode: "INDIVIDUAL_RANKING" },
      },
    ],
    competitionUnits: [
      {
        id: "unit-jh-j1-m-50m",
        divisionId: "div-jh-j1",
        subGroupId: "sg-jh-j1-m",
        sportItemId: "gb-50m",
        gradeLabel: "初一",
        gender: "MALE",
        entryForm: "INDIVIDUAL",
        eligibilitySummary: "限初一",
        ageLimit: { enabled: false },
        playMode: "INDIVIDUAL_RANKING",
        stagePreset: "单轮测试排位赛",
        locked: false,
        enrolledCount: 0,
      },
      {
        id: "unit-jh-j1-f-50m",
        divisionId: "div-jh-j1",
        subGroupId: "sg-jh-j1-f",
        sportItemId: "gb-50m",
        gradeLabel: "初一",
        gender: "FEMALE",
        entryForm: "INDIVIDUAL",
        eligibilitySummary: "限初一",
        ageLimit: { enabled: false },
        playMode: "INDIVIDUAL_RANKING",
        stagePreset: "单轮测试排位赛",
        locked: false,
        enrolledCount: 0,
      },
      {
        id: "unit-jh-j1-f-800",
        divisionId: "div-jh-j1",
        subGroupId: "sg-jh-j1-f",
        sportItemId: "gb-800m",
        gradeLabel: "初一",
        gender: "FEMALE",
        entryForm: "INDIVIDUAL",
        eligibilitySummary: "限初一",
        ageLimit: { enabled: false },
        playMode: "INDIVIDUAL_RANKING",
        stagePreset: "单轮测试排位赛",
        locked: false,
        enrolledCount: 0,
      },
      {
        id: "unit-jh-j1-m-1000",
        divisionId: "div-jh-j1",
        subGroupId: "sg-jh-j1-m",
        sportItemId: "gb-1000m",
        gradeLabel: "初一",
        gender: "MALE",
        entryForm: "INDIVIDUAL",
        eligibilitySummary: "限初一",
        ageLimit: { enabled: false },
        playMode: "INDIVIDUAL_RANKING",
        stagePreset: "单轮测试排位赛",
        locked: false,
        enrolledCount: 0,
      },
    ],
    creatorRole: "district",
    creator: "区县赛事管理员",
    createdAt: "2026-12-06 11:10",
    updatedAt: "2026-12-13 14:20",
  },
];

let storeTournaments: FitnessTournament[] = INITIAL_TOURNAMENTS;
let activeTournamentId = "trn-rope-2026-spring";
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function useFitnessTournaments(): FitnessTournament[] {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return storeTournaments;
}

export function useActiveTournamentId(): string {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return activeTournamentId;
}

export function getActiveTournamentId(): string {
  return activeTournamentId;
}

export function setActiveTournamentId(id: string): void {
  if (!id || activeTournamentId === id) return;
  if (storeTournaments.some((t) => t.id === id)) {
    activeTournamentId = id;
    notify();
  }
}

export function getFitnessTournamentById(id: string): FitnessTournament | undefined {
  return storeTournaments.find((t) => t.id === id);
}

export function getTournamentsByActivityId(activityId: string): FitnessTournament[] {
  return storeTournaments.filter(
    (t) => t.ownershipMode === "activity_linked" && t.activityId === activityId
  );
}

export function createFitnessTournament(
  draft: Omit<FitnessTournament, "id" | "creator" | "createdAt" | "updatedAt">
): FitnessTournament {
  const stamp = nowDateTimeMinute();
  const created: FitnessTournament = {
    ...draft,
    id: `trn-${Date.now()}`,
    creator: draft.creatorRole === "school" ? "学校体育教师" : "区县赛事管理员",
    createdAt: stamp,
    updatedAt: stamp,
  };
  storeTournaments = [created, ...storeTournaments];
  activeTournamentId = created.id;
  notify();
  return created;
}

export function createTournamentFromTemplate(
  tpl: TournamentTemplateDef,
  customName?: string
): FitnessTournament {
  const stamp = nowDateTimeMinute();
  const now = new Date();
  const fmt = (d: Date, time: string) => {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${time}`;
  };
  const d7 = new Date(now.getTime() + 7 * 86400_000);
  const d10 = new Date(now.getTime() + 10 * 86400_000);
  const d30 = new Date(now.getTime() + 30 * 86400_000);

  const divisions: TournamentDivision[] = tpl.grades.map((grade, gIdx) => {
    const divId = `div-${Date.now()}-${gIdx}`;
    return {
      id: divId,
      name: grade,
      eligibility: { mode: "grade", grades: [grade] },
      subGroups: tpl.genders.map((g, sIdx) => ({
        id: `sg-${Date.now()}-${gIdx}-${sIdx}`,
        gender: g,
      })),
    };
  });

  const selectedSports: TournamentSportColumn[] = tpl.sports.map((s) => ({
    sportItemId: s.sportItemId,
    entryForm: s.entryForm,
  }));

  const units: TournamentCompetitionUnit[] = [];
  let idx = 0;
  for (const div of divisions) {
    for (const sg of div.subGroups) {
      for (const sp of tpl.sports) {
        if (!isGenderCompatibleWithSport(sg.gender, sp.sportItemId)) continue;
        idx += 1;
        units.push({
          id: `unit-${Date.now()}-${idx}`,
          divisionId: div.id,
          subGroupId: sg.id,
          sportItemId: sp.sportItemId,
          gradeLabel: div.name,
          gender: sg.gender,
          entryForm: sp.entryForm,
          eligibilitySummary: formatDivisionEligibility(div.eligibility),
          ageLimit: { enabled: false },
          playMode: sp.playMode,
          stagePreset: sp.stagePreset,
          locked: false,
          enrolledCount: 0,
        });
      }
    }
  }

  const created: FitnessTournament = {
    id: `trn-${Date.now()}`,
    name: customName?.trim() || tpl.defaultTournamentName,
    ownershipMode: "standalone",
    implicitContainerLabel: "本校独立赛事",
    level: tpl.level,
    deliveryMode: "线下",
    hostOrg: tpl.hostOrg,
    regStartDate: fmt(now, "08:00"),
    regEndDate: fmt(d7, "18:00"),
    matchStartDate: fmt(d10, "08:00"),
    matchEndDate: fmt(d30, "18:00"),
    published: true,
    requireInsurance: false,
    requireConsent: false,
    inheritedComplianceFromActivity: false,
    divisions,
    selectedSports,
    projectConfigs: tpl.sports.map((s) => ({
      sportItemId: s.sportItemId,
      inheritedFromActivity: false,
      rulePolicy: "custom",
      override: { playMode: s.playMode },
    })),
    competitionUnits: units,
    creatorRole: "school",
    creator: "学校体育教师",
    createdAt: stamp,
    updatedAt: stamp,
  };
  storeTournaments = [created, ...storeTournaments];
  activeTournamentId = created.id;
  notify();
  return created;
}

export function updateFitnessTournament(
  id: string,
  patch: Partial<Omit<FitnessTournament, "id" | "createdAt" | "creator">>
): FitnessTournament | undefined {
  let updated: FitnessTournament | undefined;
  storeTournaments = storeTournaments.map((t) => {
    if (t.id !== id) return t;
    updated = {
      ...t,
      ...patch,
      updatedAt: nowDateTimeMinute(),
    };
    return updated;
  });
  notify();
  return updated;
}

// ==================== 二级组别与矩阵编配 CRUD ====================

function buildUnitForCell(
  div: TournamentDivision,
  sg: TournamentSubGroup,
  col: TournamentSportColumn & { mixedGenderRule?: MixedGenderRule },
  suffix: string
): TournamentCompetitionUnit {
  const lib = getSportLibraryItemById(col.sportItemId);
  const playMode: PlayMode =
    col.entryForm === "INDIVIDUAL"
      ? lib?.supportedPlayModes.includes("INDIVIDUAL_RANKING")
        ? "INDIVIDUAL_RANKING"
        : lib?.supportedPlayModes[0] ?? "INDIVIDUAL_RANKING"
      : lib?.supportedPlayModes.includes("HEAD_TO_HEAD_VS")
      ? "HEAD_TO_HEAD_VS"
      : lib?.supportedPlayModes.includes("TEAM_AGG_RANKING")
      ? "TEAM_AGG_RANKING"
      : lib?.supportedPlayModes[0] ?? "TEAM_AGG_RANKING";

  const mixedRule =
    sg.gender === "MIXED"
      ? col.mixedGenderRule
        ? (JSON.parse(JSON.stringify(col.mixedGenderRule)) as MixedGenderRule)
        : createDefaultMixedGenderRule(col.sportItemId)
      : undefined;

  return {
    id: `unit-${Date.now()}-${suffix}`,
    divisionId: div.id,
    subGroupId: sg.id,
    sportItemId: col.sportItemId,
    gradeLabel: div.name,
    gender: sg.gender,
    entryForm: col.entryForm,
    ...(mixedRule ? { mixedGenderRule: mixedRule } : {}),
    eligibilitySummary: formatDivisionEligibility(div.eligibility),
    ageLimit: div.eligibility.birthDateAfter
      ? { enabled: true, maxAge: div.eligibility.uAge }
      : { enabled: false },
    playMode,
    stagePreset: STAGE_PRESETS_BY_KIND[lib?.scoringKind ?? "METRIC"][0] ?? "单轮测试排位赛",
    locked: false,
    enrolledCount: 0,
  };
}

export function addDivisionsToTournament(
  tournamentId: string,
  newDivisions: Array<{
    name: string;
    eligibility: DivisionEligibility;
    genders: GenderGroup[];
  }>
): { addedDivisions: number; addedSubGroups: number; autoAssignedUnits: number } {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return { addedDivisions: 0, addedSubGroups: 0, autoAssignedUnits: 0 };

  const currentDivs = getEffectiveDivisions(target).map((d) => ({
    ...d,
    subGroups: [...d.subGroups],
  }));
  const currentSports = getEffectiveSelectedSports(target);
  const nextUnits = [...target.competitionUnits];

  let addedDivisions = 0;
  let addedSubGroups = 0;
  let autoAssignedUnits = 0;
  const singleSport = currentSports.length === 1 ? currentSports[0] : undefined;
  const singleSportLib = singleSport
    ? getSportLibraryItemById(singleSport.sportItemId)
    : undefined;

  newDivisions.forEach((nd, dIdx) => {
    const trimmedName = nd.name.trim();
    if (!trimmedName || nd.genders.length === 0) return;

    let div = currentDivs.find((d) => d.name === trimmedName);
    if (!div) {
      addedDivisions += 1;
      div = {
        id: `div-${Date.now()}-${dIdx}`,
        name: trimmedName,
        eligibility: nd.eligibility,
        subGroups: [],
      };
      currentDivs.push(div);
    }

    nd.genders.forEach((g, sIdx) => {
      if (div!.subGroups.some((sg) => sg.gender === g)) return;
      addedSubGroups += 1;
      const sg: TournamentSubGroup = {
        id: `sg-${Date.now()}-${dIdx}-${sIdx}`,
        gender: g,
      };
      div!.subGroups.push(sg);

      // 单项目赛事：添加公共组别时自动把这唯一项目挂上去，省去二次勾矩阵
      if (
        singleSport &&
        isGenderCompatibleWithSport(g, singleSport.sportItemId) &&
        !findUnitForMatrixCell(nextUnits, div!, sg, singleSport.sportItemId)
      ) {
        const effectiveEntry: EntryFormMode =
          g === "MIXED" && singleSportLib?.participantUnit !== "PAIR"
            ? "TEAM"
            : singleSport.entryForm;
        autoAssignedUnits += 1;
        nextUnits.push(
          buildUnitForCell(
            div!,
            sg,
            { ...singleSport, entryForm: effectiveEntry },
            `auto-${autoAssignedUnits}`
          )
        );
      }
    });
  });

  if (addedDivisions > 0 || addedSubGroups > 0 || autoAssignedUnits > 0) {
    updateFitnessTournament(tournamentId, {
      divisions: currentDivs,
      selectedSports: currentSports,
      competitionUnits: nextUnits,
    });
  }
  return { addedDivisions, addedSubGroups, autoAssignedUnits };
}

export function removeDivisionFromTournament(
  tournamentId: string,
  divisionId: string
): boolean {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return false;
  const divs = getEffectiveDivisions(target);
  const div = divs.find((d) => d.id === divisionId);
  if (!div) return false;

  const hasLocked = target.competitionUnits.some(
    (u) => (u.divisionId === divisionId || u.gradeLabel === div.name) && u.locked
  );
  if (hasLocked) return false;

  updateFitnessTournament(tournamentId, {
    divisions: divs.filter((d) => d.id !== divisionId),
    selectedSports: getEffectiveSelectedSports(target),
    competitionUnits: target.competitionUnits.filter(
      (u) => u.divisionId !== divisionId && u.gradeLabel !== div.name
    ),
  });
  return true;
}

export function removeSubGroupFromTournament(
  tournamentId: string,
  divisionId: string,
  subGroupId: string
): boolean {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return false;
  const divs = getEffectiveDivisions(target);
  const div = divs.find((d) => d.id === divisionId);
  const sg = div?.subGroups.find((s) => s.id === subGroupId);
  if (!div || !sg) return false;

  const matchUnit = (u: TournamentCompetitionUnit) =>
    u.subGroupId === subGroupId ||
    ((u.divisionId === divisionId || u.gradeLabel === div.name) && u.gender === sg.gender);

  if (target.competitionUnits.some((u) => matchUnit(u) && u.locked)) return false;

  const nextDivs = divs
    .map((d) =>
      d.id !== divisionId
        ? d
        : { ...d, subGroups: d.subGroups.filter((s) => s.id !== subGroupId) }
    )
    .filter((d) => d.subGroups.length > 0);

  updateFitnessTournament(tournamentId, {
    divisions: nextDivs,
    selectedSports: getEffectiveSelectedSports(target),
    competitionUnits: target.competitionUnits.filter((u) => !matchUnit(u)),
  });
  return true;
}

export function setTournamentSelectedSports(
  tournamentId: string,
  sportIds: string[]
): { addedSports: number; removedSports: number; lockedKept: string[] } {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return { addedSports: 0, removedSports: 0, lockedKept: [] };

  const currentSports = getEffectiveSelectedSports(target);
  const currentDivs = getEffectiveDivisions(target);
  const desiredSet = new Set(sportIds);
  const lockedKept: string[] = [];

  // 保护已有锁定单元的项目不被直接移除
  currentSports.forEach((col) => {
    if (!desiredSet.has(col.sportItemId)) {
      const hasLocked = target.competitionUnits.some(
        (u) => u.sportItemId === col.sportItemId && u.locked
      );
      if (hasLocked) {
        desiredSet.add(col.sportItemId);
        lockedKept.push(getSportLibraryItemById(col.sportItemId)?.name ?? col.sportItemId);
      }
    }
  });

  const nextSports: TournamentSportColumn[] = Array.from(desiredSet).map((sid) => {
    const existing = currentSports.find((c) => c.sportItemId === sid);
    return (
      existing ?? {
        sportItemId: sid,
        entryForm: getDefaultEntryFormForSport(sid),
      }
    );
  });

  let nextUnits = target.competitionUnits.filter((u) => desiredSet.has(u.sportItemId));

  // 若由无项目 -> 变为单项目，且已有公共组别，自动全挂
  if (nextSports.length === 1 && currentSports.length === 0 && currentDivs.length > 0) {
    const onlyCol = nextSports[0];
    const lib = getSportLibraryItemById(onlyCol.sportItemId);
    let idx = 0;
    currentDivs.forEach((div) => {
      div.subGroups.forEach((sg) => {
        if (!isGenderCompatibleWithSport(sg.gender, onlyCol.sportItemId)) return;
        if (findUnitForMatrixCell(nextUnits, div, sg, onlyCol.sportItemId)) return;
        idx += 1;
        const effectiveEntry: EntryFormMode =
          sg.gender === "MIXED" && lib?.participantUnit !== "PAIR" ? "TEAM" : onlyCol.entryForm;
        nextUnits = [
          ...nextUnits,
          buildUnitForCell(div, sg, { ...onlyCol, entryForm: effectiveEntry }, `pool-${idx}`),
        ];
      });
    });
  }

  const addedSports = nextSports.filter(
    (s) => !currentSports.some((c) => c.sportItemId === s.sportItemId)
  ).length;
  const removedSports = currentSports.filter(
    (c) => !nextSports.some((s) => s.sportItemId === c.sportItemId)
  ).length;

  updateFitnessTournament(tournamentId, {
    divisions: currentDivs,
    selectedSports: nextSports,
    competitionUnits: nextUnits,
  });

  return { addedSports, removedSports, lockedKept };
}

export function addSportsToTournament(
  tournamentId: string,
  sportIds: string[]
): number {
  const target = getFitnessTournamentById(tournamentId);
  if (!target || sportIds.length === 0) return 0;
  const currentSports = [...getEffectiveSelectedSports(target)];
  const currentDivs = getEffectiveDivisions(target);
  let added = 0;
  sportIds.forEach((sid) => {
    if (currentSports.some((s) => s.sportItemId === sid)) return;
    added += 1;
    currentSports.push({
      sportItemId: sid,
      entryForm: getDefaultEntryFormForSport(sid),
    });
  });
  let nextUnits = [...target.competitionUnits];
  if (added > 0 && currentSports.length === 1 && currentDivs.length > 0) {
    const onlyCol = currentSports[0];
    const lib = getSportLibraryItemById(onlyCol.sportItemId);
    let idx = 0;
    currentDivs.forEach((div) => {
      div.subGroups.forEach((sg) => {
        if (!isGenderCompatibleWithSport(sg.gender, onlyCol.sportItemId)) return;
        if (findUnitForMatrixCell(nextUnits, div, sg, onlyCol.sportItemId)) return;
        idx += 1;
        const effectiveEntry: EntryFormMode =
          sg.gender === "MIXED" && lib?.participantUnit !== "PAIR" ? "TEAM" : onlyCol.entryForm;
        nextUnits.push(
          buildUnitForCell(div, sg, { ...onlyCol, entryForm: effectiveEntry }, `add-${idx}`)
        );
      });
    });
  }
  if (added > 0) {
    updateFitnessTournament(tournamentId, {
      divisions: currentDivs,
      selectedSports: currentSports,
      competitionUnits: nextUnits,
    });
  }
  return added;
}

export function removeSportFromTournament(
  tournamentId: string,
  sportItemId: string
): boolean {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return false;
  if (target.competitionUnits.some((u) => u.sportItemId === sportItemId && u.locked)) {
    return false;
  }
  updateFitnessTournament(tournamentId, {
    divisions: getEffectiveDivisions(target),
    selectedSports: getEffectiveSelectedSports(target).filter(
      (s) => s.sportItemId !== sportItemId
    ),
    competitionUnits: target.competitionUnits.filter(
      (u) => u.sportItemId !== sportItemId
    ),
  });
  return true;
}

export function updateSportColumnEntryForm(
  tournamentId: string,
  sportItemId: string,
  entryForm: EntryFormMode
): void {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return;
  const nextSports = getEffectiveSelectedSports(target).map((s) =>
    s.sportItemId === sportItemId ? { ...s, entryForm } : s
  );
  const lib = getSportLibraryItemById(sportItemId);
  const nextUnits = target.competitionUnits.map((u) => {
    if (u.sportItemId !== sportItemId) return u;
    const nextPlayMode: PlayMode =
      entryForm === "INDIVIDUAL"
        ? "INDIVIDUAL_RANKING"
        : lib?.supportedPlayModes.includes("HEAD_TO_HEAD_VS")
        ? "HEAD_TO_HEAD_VS"
        : "TEAM_AGG_RANKING";
    return { ...u, entryForm, playMode: nextPlayMode };
  });
  updateFitnessTournament(tournamentId, {
    divisions: getEffectiveDivisions(target),
    selectedSports: nextSports,
    competitionUnits: nextUnits,
  });
}

export function findUnitForMatrixCell(
  units: TournamentCompetitionUnit[],
  div: TournamentDivision,
  sg: TournamentSubGroup,
  sportItemId: string
): TournamentCompetitionUnit | undefined {
  return units.find(
    (u) =>
      u.sportItemId === sportItemId &&
      (u.subGroupId === sg.id ||
        ((u.divisionId === div.id || u.gradeLabel === div.name) && u.gender === sg.gender))
  );
}

export function toggleMatrixCell(
  tournamentId: string,
  divisionId: string,
  subGroupId: string,
  sportItemId: string
): "added" | "removed" | "locked" | "incompatible" {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return "incompatible";
  const divs = getEffectiveDivisions(target);
  const sports = getEffectiveSelectedSports(target);
  const div = divs.find((d) => d.id === divisionId);
  const sg = div?.subGroups.find((s) => s.id === subGroupId);
  const col = sports.find((s) => s.sportItemId === sportItemId);
  if (!div || !sg || !col) return "incompatible";

  if (!isGenderCompatibleWithSport(sg.gender, sportItemId)) {
    return "incompatible";
  }

  const existing = findUnitForMatrixCell(target.competitionUnits, div, sg, sportItemId);
  if (existing) {
    if (existing.locked) return "locked";
    updateFitnessTournament(tournamentId, {
      divisions: divs,
      selectedSports: sports,
      competitionUnits: target.competitionUnits.filter((u) => u.id !== existing.id),
    });
    return "removed";
  }

  const created = buildUnitForCell(div, sg, col, "cell");
  updateFitnessTournament(tournamentId, {
    divisions: divs,
    selectedSports: sports,
    competitionUnits: [...target.competitionUnits, created],
  });
  return "added";
}

export function toggleMatrixColumn(
  tournamentId: string,
  sportItemId: string,
  checkAll: boolean
): number {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return 0;
  const divs = getEffectiveDivisions(target);
  const sports = getEffectiveSelectedSports(target);
  const col = sports.find((s) => s.sportItemId === sportItemId);
  if (!col) return 0;

  let changed = 0;
  let nextUnits = [...target.competitionUnits];

  if (checkAll) {
    divs.forEach((div) => {
      div.subGroups.forEach((sg) => {
        if (!isGenderCompatibleWithSport(sg.gender, sportItemId)) return;
        const exists = findUnitForMatrixCell(nextUnits, div, sg, sportItemId);
        if (!exists) {
          changed += 1;
          nextUnits.push(buildUnitForCell(div, sg, col, `col-${changed}`));
        }
      });
    });
  } else {
    const before = nextUnits.length;
    nextUnits = nextUnits.filter((u) => u.sportItemId !== sportItemId || u.locked);
    changed = before - nextUnits.length;
  }

  if (changed > 0) {
    updateFitnessTournament(tournamentId, {
      divisions: divs,
      selectedSports: sports,
      competitionUnits: nextUnits,
    });
  }
  return changed;
}

export function toggleMatrixDivisionSport(
  tournamentId: string,
  divisionId: string,
  sportItemId: string,
  checkAll: boolean
): number {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return 0;
  const divs = getEffectiveDivisions(target);
  const sports = getEffectiveSelectedSports(target);
  const div = divs.find((d) => d.id === divisionId);
  const col = sports.find((s) => s.sportItemId === sportItemId);
  if (!div || !col) return 0;

  let changed = 0;
  let nextUnits = [...target.competitionUnits];

  if (checkAll) {
    div.subGroups.forEach((sg) => {
      if (!isGenderCompatibleWithSport(sg.gender, sportItemId)) return;
      const exists = findUnitForMatrixCell(nextUnits, div, sg, sportItemId);
      if (!exists) {
        changed += 1;
        nextUnits.push(buildUnitForCell(div, sg, col, `div-${changed}`));
      }
    });
  } else {
    const toRemoveIds = new Set<string>();
    div.subGroups.forEach((sg) => {
      const exists = findUnitForMatrixCell(nextUnits, div, sg, sportItemId);
      if (exists && !exists.locked) toRemoveIds.add(exists.id);
    });
    changed = toRemoveIds.size;
    nextUnits = nextUnits.filter((u) => !toRemoveIds.has(u.id));
  }

  if (changed > 0) {
    updateFitnessTournament(tournamentId, {
      divisions: divs,
      selectedSports: sports,
      competitionUnits: nextUnits,
    });
  }
  return changed;
}

export function assignSportsToTargets(
  tournamentId: string,
  items: Array<{
    sportItemId: string;
    entryForm: EntryFormMode;
    mixedGenderRule?: MixedGenderRule;
  }>,
  target:
    | { mode: "divisions"; divisionIds: string[]; genders?: GenderGroup[] }
    | { mode: "subgroup"; divisionId: string; subGroupId: string }
): { addedUnits: number; skippedIncompatible: number } {
  const tournament = getFitnessTournamentById(tournamentId);
  if (!tournament || items.length === 0) {
    return { addedUnits: 0, skippedIncompatible: 0 };
  }

  const divs = getEffectiveDivisions(tournament);
  const sports = [...getEffectiveSelectedSports(tournament)];
  const nextUnits = [...tournament.competitionUnits];

  items.forEach(({ sportItemId, entryForm }) => {
    if (!sports.some((s) => s.sportItemId === sportItemId)) {
      sports.push({
        sportItemId,
        entryForm,
      });
    }
  });

  let addedUnits = 0;
  let skippedIncompatible = 0;

  const targetPairs: Array<{ div: TournamentDivision; sg: TournamentSubGroup }> = [];
  if (target.mode === "divisions") {
    const idSet = new Set(target.divisionIds);
    const genderSet =
      target.genders && target.genders.length > 0 ? new Set(target.genders) : null;
    divs.forEach((d) => {
      if (!idSet.has(d.id)) return;
      d.subGroups.forEach((sg) => {
        if (genderSet && !genderSet.has(sg.gender)) return;
        targetPairs.push({ div: d, sg });
      });
    });
  } else {
    const div = divs.find((d) => d.id === target.divisionId);
    const sg = div?.subGroups.find((s) => s.id === target.subGroupId);
    if (div && sg) targetPairs.push({ div, sg });
  }

  items.forEach(({ sportItemId, entryForm, mixedGenderRule }) => {
    const lib = getSportLibraryItemById(sportItemId);
    targetPairs.forEach(({ div, sg }) => {
      if (!isGenderCompatibleWithSport(sg.gender, sportItemId)) {
        skippedIncompatible += 1;
        return;
      }
      if (sg.gender === "MIXED" && lib?.participantUnit !== "PAIR" && entryForm === "INDIVIDUAL") {
        skippedIncompatible += 1;
        return;
      }
      const exists = findUnitForMatrixCell(nextUnits, div, sg, sportItemId);
      if (exists) return;
      addedUnits += 1;
      nextUnits.push(
        buildUnitForCell(
          div,
          sg,
          { sportItemId, entryForm, mixedGenderRule },
          `assign-${addedUnits}`
        )
      );
    });
  });

  updateFitnessTournament(tournamentId, {
    divisions: divs,
    selectedSports: sports,
    competitionUnits: nextUnits,
  });

  return { addedUnits, skippedIncompatible };
}

// ==================== 既有兼容辅助方法 ====================

export function addTournamentUnits(
  tournamentId: string,
  newUnits: Array<Omit<TournamentCompetitionUnit, "id" | "locked" | "enrolledCount">>
): TournamentCompetitionUnit[] {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return [];
  const createdUnits: TournamentCompetitionUnit[] = [];
  const existingKeys = new Set(
    target.competitionUnits.map((u) => `${u.gradeLabel}::${u.gender}::${u.sportItemId}`)
  );

  newUnits.forEach((u, idx) => {
    const key = `${u.gradeLabel}::${u.gender}::${u.sportItemId}`;
    if (existingKeys.has(key)) return;
    existingKeys.add(key);
    createdUnits.push({
      ...u,
      id: `unit-${Date.now()}-${idx}`,
      locked: false,
      enrolledCount: 0,
    });
  });

  if (createdUnits.length === 0) return [];
  updateFitnessTournament(tournamentId, {
    competitionUnits: [...target.competitionUnits, ...createdUnits],
  });
  return createdUnits;
}

export function updateTournamentUnit(
  tournamentId: string,
  unitId: string,
  patch: Partial<Omit<TournamentCompetitionUnit, "id">>
): void {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return;
  updateFitnessTournament(tournamentId, {
    competitionUnits: target.competitionUnits.map((u) =>
      u.id === unitId ? { ...u, ...patch } : u
    ),
  });
}

export function toggleTournamentUnitLock(
  tournamentId: string,
  unitId: string
): boolean | undefined {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return undefined;
  let nextLocked: boolean | undefined;
  updateFitnessTournament(tournamentId, {
    competitionUnits: target.competitionUnits.map((u) => {
      if (u.id !== unitId) return u;
      nextLocked = !u.locked;
      return { ...u, locked: nextLocked };
    }),
  });
  return nextLocked;
}

export function removeTournamentUnit(tournamentId: string, unitId: string): boolean {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return false;
  const unit = target.competitionUnits.find((u) => u.id === unitId);
  if (!unit || unit.locked) return false;
  updateFitnessTournament(tournamentId, {
    competitionUnits: target.competitionUnits.filter((u) => u.id !== unitId),
  });
  return true;
}

/** 左右分栏批量挂载（选项目 -> 批量设置其挂载的性别小组集合） */
export function batchSetSportSubGroups(
  tournamentId: string,
  sportItemId: string,
  desiredSubGroupIds: Set<string>
): { added: number; removed: number; lockedKept: number } {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return { added: 0, removed: 0, lockedKept: 0 };
  const divs = getEffectiveDivisions(target);
  const sports = getEffectiveSelectedSports(target);
  const col = sports.find((s) => s.sportItemId === sportItemId);
  if (!col) return { added: 0, removed: 0, lockedKept: 0 };

  const lib = getSportLibraryItemById(sportItemId);
  let nextUnits = [...target.competitionUnits];
  let added = 0;
  let removed = 0;
  let lockedKept = 0;

  divs.forEach((div) => {
    div.subGroups.forEach((sg) => {
      const existing = findUnitForMatrixCell(nextUnits, div, sg, sportItemId);
      const want = desiredSubGroupIds.has(sg.id);

      if (want) {
        if (!existing && isGenderCompatibleWithSport(sg.gender, sportItemId)) {
          added += 1;
          const effectiveEntry: EntryFormMode =
            sg.gender === "MIXED" && lib?.participantUnit !== "PAIR" ? "TEAM" : col.entryForm;
          nextUnits.push(
            buildUnitForCell(div, sg, { ...col, entryForm: effectiveEntry }, `bs-${added}`)
          );
        }
      } else if (existing) {
        if (existing.locked) {
          lockedKept += 1;
        } else {
          removed += 1;
          nextUnits = nextUnits.filter((u) => u.id !== existing.id);
        }
      }
    });
  });

  if (added > 0 || removed > 0) {
    updateFitnessTournament(tournamentId, {
      divisions: divs,
      selectedSports: sports,
      competitionUnits: nextUnits,
    });
  }
  return { added, removed, lockedKept };
}

/** 左右分栏批量挂载（选组别小组 -> 批量设置其挂载的项目集合） */
export function batchSetSubGroupSports(
  tournamentId: string,
  divisionId: string,
  subGroupId: string,
  desiredSportIds: Set<string>
): { added: number; removed: number; lockedKept: number } {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return { added: 0, removed: 0, lockedKept: 0 };
  const divs = getEffectiveDivisions(target);
  const sports = getEffectiveSelectedSports(target);
  const div = divs.find((d) => d.id === divisionId);
  const sg = div?.subGroups.find((s) => s.id === subGroupId);
  if (!div || !sg) return { added: 0, removed: 0, lockedKept: 0 };

  let nextUnits = [...target.competitionUnits];
  let added = 0;
  let removed = 0;
  let lockedKept = 0;

  sports.forEach((col) => {
    const existing = findUnitForMatrixCell(nextUnits, div, sg, col.sportItemId);
    const want = desiredSportIds.has(col.sportItemId);

    if (want) {
      if (!existing && isGenderCompatibleWithSport(sg.gender, col.sportItemId)) {
        const lib = getSportLibraryItemById(col.sportItemId);
        added += 1;
        const effectiveEntry: EntryFormMode =
          sg.gender === "MIXED" && lib?.participantUnit !== "PAIR" ? "TEAM" : col.entryForm;
        nextUnits.push(
          buildUnitForCell(div, sg, { ...col, entryForm: effectiveEntry }, `bg-${added}`)
        );
      }
    } else if (existing) {
      if (existing.locked) {
        lockedKept += 1;
      } else {
        removed += 1;
        nextUnits = nextUnits.filter((u) => u.id !== existing.id);
      }
    }
  });

  if (added > 0 || removed > 0) {
    updateFitnessTournament(tournamentId, {
      divisions: divs,
      selectedSports: sports,
      competitionUnits: nextUnits,
    });
  }
  return { added, removed, lockedKept };
}

/** 将某组别单元的规则微调（及同为MIXED时的混合配比）一键同步到同项目下的其他未锁定组别 */
export function syncSportRuleAcrossTournament(
  tournamentId: string,
  sourceUnitId: string
): number {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return 0;
  const source = target.competitionUnits.find((u) => u.id === sourceUnitId);
  if (!source) return 0;

  let synced = 0;
  const nextUnits = target.competitionUnits.map((u) => {
    if (u.id === source.id || u.sportItemId !== source.sportItemId || u.locked) return u;
    synced += 1;
    const sameMixed = u.gender === "MIXED" && source.gender === "MIXED";
    const cloneOverride = source.ruleOverride
      ? (JSON.parse(JSON.stringify(source.ruleOverride)) as TournamentUnitRuleOverride)
      : undefined;
    const cloneMixed =
      sameMixed && source.mixedGenderRule
        ? (JSON.parse(JSON.stringify(source.mixedGenderRule)) as MixedGenderRule)
        : u.mixedGenderRule;
    const keepTeamInMixed =
      u.gender === "MIXED" && getSportLibraryItemById(u.sportItemId)?.participantUnit !== "PAIR";
    return {
      ...u,
      entryForm: keepTeamInMixed ? "TEAM" : source.entryForm,
      playMode: keepTeamInMixed && source.playMode === "INDIVIDUAL_RANKING" ? "TEAM_AGG_RANKING" : source.playMode,
      ruleOverride: cloneOverride,
      ...(sameMixed ? { mixedGenderRule: cloneMixed } : {}),
    };
  });

  if (synced > 0) {
    updateFitnessTournament(tournamentId, { competitionUnits: nextUnits });
  }
  return synced;
}

export function syncSportToAllGroups(
  tournamentId: string,
  sourceUnit: TournamentCompetitionUnit
): number {
  const target = getFitnessTournamentById(tournamentId);
  if (!target) return 0;
  const groupKeys = new Map<
    string,
    { gradeLabel: string; gender: GenderGroup; ageLimit: AgeLimitConfig }
  >();
  for (const u of target.competitionUnits) {
    const gk = `${u.gradeLabel}::${u.gender}`;
    if (!groupKeys.has(gk)) {
      groupKeys.set(gk, {
        gradeLabel: u.gradeLabel,
        gender: u.gender,
        ageLimit: u.ageLimit,
      });
    }
  }

  let addedCount = 0;
  const nextUnits = [...target.competitionUnits];
  for (const g of groupKeys.values()) {
    const exists = nextUnits.find(
      (u) =>
        u.gradeLabel === g.gradeLabel &&
        u.gender === g.gender &&
        u.sportItemId === sourceUnit.sportItemId
    );
    if (!exists) {
      addedCount += 1;
      nextUnits.push({
        id: `unit-sync-${Date.now()}-${addedCount}`,
        sportItemId: sourceUnit.sportItemId,
        gradeLabel: g.gradeLabel,
        gender: g.gender,
        ageLimit: { ...g.ageLimit },
        playMode: sourceUnit.playMode,
        stagePreset: sourceUnit.stagePreset,
        mixedGenderRule: sourceUnit.mixedGenderRule
          ? (JSON.parse(JSON.stringify(sourceUnit.mixedGenderRule)) as MixedGenderRule)
          : undefined,
        ruleOverride: sourceUnit.ruleOverride
          ? (JSON.parse(JSON.stringify(sourceUnit.ruleOverride)) as TournamentUnitRuleOverride)
          : undefined,
        locked: false,
        enrolledCount: 0,
      });
    }
  }
  if (addedCount > 0) {
    updateFitnessTournament(tournamentId, { competitionUnits: nextUnits });
  }
  return addedCount;
}

export function duplicateFitnessTournament(id: string): FitnessTournament | undefined {
  const src = getFitnessTournamentById(id);
  if (!src) return undefined;
  const stamp = nowDateTimeMinute();
  const copy: FitnessTournament = {
    ...src,
    id: `trn-copy-${Date.now()}`,
    name: `${src.name}（副本）`,
    published: false,
    projectConfigs: src.projectConfigs.map((c) => ({
      ...c,
      override: { ...c.override },
    })),
    competitionUnits: src.competitionUnits.map((u, idx) => ({
      ...u,
      id: `unit-${Date.now()}-${idx}`,
      locked: false,
      enrolledCount: 0,
    })),
    creator: "当前管理员",
    createdAt: stamp,
    updatedAt: stamp,
  };
  storeTournaments = [copy, ...storeTournaments];
  notify();
  return copy;
}

export function toggleFitnessTournamentPublish(id: string): FitnessTournament | undefined {
  const src = getFitnessTournamentById(id);
  if (!src) return undefined;
  return updateFitnessTournament(id, { published: !src.published });
}

export function bindTournamentToActivity(
  tournamentId: string,
  activityId: string,
  promotionTierLabel?: string
): FitnessTournament | undefined {
  return updateFitnessTournament(tournamentId, {
    ownershipMode: "activity_linked",
    activityId,
    implicitContainerLabel: undefined,
    promotionTierLabel,
  });
}

export function updateTournamentActivityBinding(
  tournamentId: string,
  activityId: string | null
): FitnessTournament | undefined {
  if (activityId && activityId.trim()) {
    return updateFitnessTournament(tournamentId, {
      ownershipMode: "activity_linked",
      activityId,
      implicitContainerLabel: undefined,
    });
  }
  return updateFitnessTournament(tournamentId, {
    ownershipMode: "standalone",
    activityId: undefined,
    promotionTierLabel: undefined,
    implicitContainerLabel: "本校独立赛事",
  });
}

export function deleteFitnessTournament(id: string): boolean {
  const target = getFitnessTournamentById(id);
  if (!target) return false;
  if (target.competitionUnits.some((u) => u.locked)) return false;
  storeTournaments = storeTournaments.filter((t) => t.id !== id);
  if (activeTournamentId === id) {
    activeTournamentId = storeTournaments[0]?.id ?? "";
  }
  notify();
  return true;
}
