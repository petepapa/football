import * as React from "react";
import {
  NATIONAL_STANDARD_CORE_7_IDS,
  type PlayMode,
  type SportScene,
} from "./sportLibraryStore";
import huoliLogo from "@/assets/huoli-logo.svg";
import sportsAdminLogo from "@/assets/sports-admin-logo.png";

export type ActivityStatus = "draft" | "upcoming" | "ongoing" | "ended";

/** 活动创建覆盖区县级及以上统筹活动；学校日常办赛直接在「赛事管理」新建 */
export type ActivityScopeType = "全国范围" | "省级范围" | "市级范围" | "区县范围";

export type ActivityOrganizationMode = "single_tier" | "multi_tier";

export type ActivityProjectRulePolicy = "locked" | "overridable";

export interface ActivityProjectRef {
  sportItemId: string;
  rulePolicy: ActivityProjectRulePolicy;
  recommendedPlayMode?: PlayMode;
}

export interface ActivityPromotionChannel {
  id: string;
  fromLevel: string;
  toLevel: string;
  ruleDesc: string;
  allowWaitlistSubstitute: boolean;
}

export interface ActivityComplianceConfig {
  reuseInsurance: boolean;
  reuseConsent: boolean;
  requireSafetyExam: boolean;
}

export interface ActivityAggregateStats {
  schoolCount: number;
  studentCount: number;
  completionRate: number;
}

export interface FitnessActivity {
  id: string;
  name: string;
  logoUrl: string;
  logoName: string;
  coverStyle: "blue" | "teal" | "amber";
  coverLabel: string;
  coverUrl?: string;
  coverFileName?: string;
  startDate: string; // YYYY-MM-DD HH:mm
  endDate: string; // YYYY-MM-DD HH:mm
  published: boolean;
  intro: string;
  // 组织信息（对应测试系统 8 项参数）
  hostOrg: string;
  guidanceOrg: string;
  organizerOrg: string;
  coOrganizerOrg: string;
  operatorOrg: string;
  supportOrg: string;
  chiefReferee: string;
  committeeList: string;
  // 规程
  regulationText: string;
  regulationFiles: string[];
  // 组织规划配置
  scopeType: ActivityScopeType;
  scopeDetail: string;
  enabledScenes: SportScene[];
  organizationMode: ActivityOrganizationMode;
  promotionChannels: ActivityPromotionChannel[];
  complianceConfig: ActivityComplianceConfig;
  aggregateRuleNote: string;
  projectRefs: ActivityProjectRef[];
  /** 活动引用项目的使用策略：recommended=置顶推荐（可自选其他），restricted=仅限从清单选择 */
  projectScopeMode?: "recommended" | "restricted";
  /** 兼容体育项目库只读引用统计，与 projectRefs 保持自动同步 */
  selectedItemIds: string[];
  subTournaments: Array<{ id: string; name: string }>;
  attachments: string[];
  aggregateStats: ActivityAggregateStats;
  creator: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
}

export const DEFAULT_ACTIVITY_LOGO = huoliLogo;
export const ALT_ACTIVITY_LOGO = sportsAdminLogo;

export const NATIONAL_STANDARD_7_IDS = [...NATIONAL_STANDARD_CORE_7_IDS];

/** 国标体测中仅做健康上报、不参与排名的指标 */
export function isHealthReportOnlyItem(sportItemId: string): boolean {
  return sportItemId === "gb-bmi" || sportItemId === "gb-lung";
}

export const SCENE_META: Record<
  SportScene,
  { label: string; badge: string; desc: string }
> = {
  tournament: {
    label: "赛事",
    badge: "竞技/联赛单元",
    desc: "挂载下属赛事，走组别/项目、阶段编排、赛程排期与赛果榜单",
  },
  fitness: {
    label: "体测",
    badge: "国标采集单元",
    desc: "关联《国家学生体质健康标准》方案采集与学体网上报指标",
  },
  exercise: {
    label: "锻炼",
    badge: "日常打卡单元",
    desc: "对接 21 天阳光跑、每日跳绳等课后锻炼打卡积分（预留扩展）",
  },
  exam: {
    label: "考试",
    badge: "准入答题单元",
    desc: "接入安全知识答题或体育理论评测，作为前置准入条件",
  },
};

function nowDateTimeMinute(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function normalizeStartBound(val: string): string {
  if (!val) return "";
  return val.length === 10 ? `${val} 00:00` : val;
}

function normalizeEndBound(val: string): string {
  if (!val) return "";
  return val.length === 10 ? `${val} 23:59` : val;
}

/** 根据发布标志和起止日期时间自动推导活动状态 */
export function computeActivityStatus(
  act: Pick<FitnessActivity, "published" | "startDate" | "endDate">
): ActivityStatus {
  if (!act.published) return "draft";
  const now = nowDateTimeMinute();
  const start = normalizeStartBound(act.startDate);
  const end = normalizeEndBound(act.endDate);
  if (start && now < start) return "upcoming";
  if (end && now > end) return "ended";
  return "ongoing";
}

const INITIAL_ACTIVITIES: FitnessActivity[] = [
  {
    id: "act-2026-fitness-national",
    name: "2026-2027 学年全国学生健康活力大赛·体测联赛",
    logoUrl: DEFAULT_ACTIVITY_LOGO,
    logoName: "健康活力大赛官方徽标.svg",
    coverStyle: "blue",
    coverLabel: "全国健康活力体测联赛 · 2026-2027 学年",
    startDate: "2026-09-01 00:00",
    endDate: "2027-06-30 23:59",
    published: true,
    intro:
      "由国家级组委会统筹发起，同一活动下同时承载赛事、国标体测上报与安全知识考试，并打通校 → 区 → 省 → 全国的多级晋级推荐名单池。",
    hostOrg: "全国学生健康活力大赛组委会",
    guidanceOrg: "中国学生体育联合会",
    organizerOrg: "省级教育厅体卫艺处 / 市级教育局",
    coOrganizerOrg: "各区县青少年体育促进中心",
    operatorOrg: "体智云教科技（北京）有限公司",
    supportOrg: "全国校园体质监测专家委员会",
    chiefReferee: "陈志强",
    committeeList: "李明、张伟、陈志强、王芳、周涛",
    regulationText:
      "1. 严格执行国标测试方法与评分权重；\n2. 身高体重(BMI)/肺活量仅作国标上报，严禁进榜；\n3. 同活动下完成保单与安全答题，下属全部赛事免重复提交。",
    regulationFiles: ["2026-2027体测联赛竞赛总规程.pdf"],
    scopeType: "全国范围",
    scopeDetail: "全国各省、市、区县中小学（由区县级及以上教育部门发起）",
    enabledScenes: ["tournament", "fitness", "exam"],
    organizationMode: "multi_tier",
    promotionChannels: [
      {
        id: "prm-school-district",
        fromLevel: "校内全员海选赛",
        toLevel: "区县级挑战赛",
        ruleDesc: "各年级前 2 名代表队或体测达标优胜队晋级区赛名单池",
        allowWaitlistSubstitute: true,
      },
      {
        id: "prm-district-prov",
        fromLevel: "区县级挑战赛",
        toLevel: "省级/全国总决赛",
        ruleDesc: "区赛单项与团体优胜者自动进入上级推荐名单池",
        allowWaitlistSubstitute: true,
      },
    ],
    complianceConfig: {
      reuseInsurance: true,
      reuseConsent: true,
      requireSafetyExam: true,
    },
    aggregateRuleNote:
      "按学校汇总赛事积分（各组别前四计 15/10/7/5 分）与全员体测达标率（≥90% 计 20 分），支持输出区域综合贡献榜。",
    projectScopeMode: "restricted",
    projectRefs: [
      { sportItemId: "gb-bmi", rulePolicy: "locked", recommendedPlayMode: "INDIVIDUAL_RANKING" },
      { sportItemId: "gb-lung", rulePolicy: "locked", recommendedPlayMode: "INDIVIDUAL_RANKING" },
      { sportItemId: "gb-50m", rulePolicy: "locked", recommendedPlayMode: "TEAM_AGG_RANKING" },
      { sportItemId: "gb-sit-reach", rulePolicy: "locked", recommendedPlayMode: "TEAM_AGG_RANKING" },
      { sportItemId: "rope-1min", rulePolicy: "overridable", recommendedPlayMode: "HEAD_TO_HEAD_VS" },
      { sportItemId: "gb-standing-jump", rulePolicy: "locked", recommendedPlayMode: "TEAM_AGG_RANKING" },
      { sportItemId: "football-5v5", rulePolicy: "overridable", recommendedPlayMode: "HEAD_TO_HEAD_VS" },
    ],
    selectedItemIds: [
      "gb-bmi",
      "gb-lung",
      "gb-50m",
      "gb-sit-reach",
      "rope-1min",
      "gb-standing-jump",
      "football-5v5",
    ],
    subTournaments: [
      { id: "trn-15z-autumn", name: "北京市第十五中学 · 2026秋季国标体测与班级挑战赛" },
    ],
    attachments: ["国家学生体质健康标准（2014修订）对照表.xlsx", "学体网上报字段兼容说明.pdf"],
    aggregateStats: {
      schoolCount: 128,
      studentCount: 18420,
      completionRate: 86,
    },
    creator: "全国总控管理员",
    createdAt: "2026-08-20 10:15",
    updatedBy: "全国总控管理员",
    updatedAt: "2026-12-13 09:30",
  },
  {
    id: "act-2027-spring-demo",
    name: "芜湖市镜湖区 2027 春季校园体育节（校运会 + 体测融合）",
    logoUrl: ALT_ACTIVITY_LOGO,
    logoName: "镜湖区体测联赛徽标.png",
    coverStyle: "teal",
    coverLabel: "镜湖区春季体育节 · 单级综合活动示范",
    startDate: "2027-03-15 08:00",
    endDate: "2027-05-30 18:00",
    published: true,
    intro:
      "由镜湖区教育局发起的区县级单级综合活动，整合春季校运会、体测专项赛与日常 21 天阳光跑打卡，一次核验保单即可报名全部下属赛事。",
    hostOrg: "芜湖市镜湖区教育局",
    guidanceOrg: "芜湖市教育局体卫艺科",
    organizerOrg: "镜湖区教师进修学校体育教研室",
    coOrganizerOrg: "镜湖区中小学体育协会",
    operatorOrg: "驻区赛事专员服务团队",
    supportOrg: "镜湖区青少年体质监测站",
    chiefReferee: "刘建华",
    committeeList: "刘建华、赵敏、周志远",
    regulationText:
      "1. 由区教育局下发参考项目基准包，允许各校根据场地微调分节时长；\n2. 50 米跑、跳绳成绩同步计入全区春季体育节学校总积分。",
    regulationFiles: ["镜湖区2027春季体育节实施办法.pdf"],
    scopeType: "区县范围",
    scopeDetail: "安徽省芜湖市镜湖区全区中小学",
    enabledScenes: ["tournament", "fitness", "exercise"],
    organizationMode: "single_tier",
    promotionChannels: [],
    complianceConfig: {
      reuseInsurance: true,
      reuseConsent: true,
      requireSafetyExam: false,
    },
    aggregateRuleNote:
      "下属各校赛事完赛后自动向上汇总校级总积分（各校校内赛与阳光跑打卡按 7:3 折算）。",
    projectScopeMode: "recommended",
    projectRefs: [
      { sportItemId: "gb-50m", rulePolicy: "locked", recommendedPlayMode: "TEAM_AGG_RANKING" },
      { sportItemId: "rope-1min", rulePolicy: "overridable", recommendedPlayMode: "HEAD_TO_HEAD_VS" },
      { sportItemId: "football-5v5", rulePolicy: "overridable", recommendedPlayMode: "HEAD_TO_HEAD_VS" },
      { sportItemId: "basketball-5v5", rulePolicy: "overridable", recommendedPlayMode: "HEAD_TO_HEAD_VS" },
    ],
    selectedItemIds: ["gb-50m", "rope-1min", "football-5v5", "basketball-5v5"],
    subTournaments: [
      { id: "trn-jh-spring", name: "镜湖区小学 · 2027春季校运会体测冲刺赛" },
    ],
    attachments: ["校运会体测专区合并排测指引.pdf"],
    aggregateStats: {
      schoolCount: 24,
      studentCount: 4160,
      completionRate: 42,
    },
    creator: "区县赛事管理员",
    createdAt: "2026-12-05 14:20",
    updatedBy: "区县赛事管理员",
    updatedAt: "2026-12-13 17:05",
  },
  {
    id: "act-2026-draft-sample",
    name: "合肥市蜀山区 2026 冬季跳绳体能挑战活动（草稿）",
    logoUrl: DEFAULT_ACTIVITY_LOGO,
    logoName: "蜀山区冬季挑战徽标.svg",
    coverStyle: "amber",
    coverLabel: "蜀山区冬季体能赛 · 草稿配置中",
    startDate: "2026-12-20 08:00",
    endDate: "2027-01-20 20:00",
    published: false,
    intro: "由蜀山区教育体育局发起的冬季跳绳与基础体能活动草稿，用于演示新建、编辑与发布流程。",
    hostOrg: "合肥市蜀山区教育体育局",
    guidanceOrg: "合肥市教育局体卫艺处",
    organizerOrg: "蜀山区中小学体育教研中心",
    coOrganizerOrg: "",
    operatorOrg: "区域赛事运营专员组",
    supportOrg: "",
    chiefReferee: "",
    committeeList: "",
    regulationText: "支持各校开设 1 分钟跳绳班级对抗或个人计数挑战。",
    regulationFiles: [],
    scopeType: "区县范围",
    scopeDetail: "合肥市蜀山区中小学",
    enabledScenes: ["tournament", "exercise"],
    organizationMode: "single_tier",
    promotionChannels: [],
    complianceConfig: {
      reuseInsurance: true,
      reuseConsent: true,
      requireSafetyExam: false,
    },
    aggregateRuleNote: "统计全区冬季跳绳参与学校数与有效打卡总次数。",
    projectScopeMode: "recommended",
    projectRefs: [
      { sportItemId: "rope-1min", rulePolicy: "overridable", recommendedPlayMode: "HEAD_TO_HEAD_VS" },
    ],
    selectedItemIds: ["rope-1min"],
    subTournaments: [],
    attachments: [],
    aggregateStats: {
      schoolCount: 0,
      studentCount: 0,
      completionRate: 0,
    },
    creator: "区县赛事管理员",
    createdAt: "2026-12-11 11:00",
    updatedBy: "区县赛事管理员",
    updatedAt: "2026-12-11 11:00",
  },
];

let storeActivities: FitnessActivity[] = INITIAL_ACTIVITIES;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function useFitnessActivities() {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return storeActivities;
}

export function getFitnessActivityById(id: string): FitnessActivity | undefined {
  return storeActivities.find((a) => a.id === id);
}

export function createFitnessActivity(
  draft: Omit<
    FitnessActivity,
    | "id"
    | "selectedItemIds"
    | "subTournaments"
    | "aggregateStats"
    | "creator"
    | "createdAt"
    | "updatedBy"
    | "updatedAt"
  >
): FitnessActivity {
  const stamp = nowDateTimeMinute();
  const created: FitnessActivity = {
    ...draft,
    id: `act-${Date.now()}`,
    selectedItemIds: draft.projectRefs.map((r) => r.sportItemId),
    subTournaments: [],
    aggregateStats: { schoolCount: 0, studentCount: 0, completionRate: 0 },
    creator: "当前管理员",
    createdAt: stamp,
    updatedBy: "当前管理员",
    updatedAt: stamp,
  };
  storeActivities = [created, ...storeActivities];
  notify();
  return created;
}

export function updateFitnessActivity(
  id: string,
  patch: Partial<Omit<FitnessActivity, "id" | "createdAt" | "creator">>
): FitnessActivity | undefined {
  let updated: FitnessActivity | undefined;
  storeActivities = storeActivities.map((a) => {
    if (a.id !== id) return a;
    const nextRefs = patch.projectRefs ?? a.projectRefs;
    updated = {
      ...a,
      ...patch,
      selectedItemIds: nextRefs.map((r) => r.sportItemId),
      updatedBy: "当前管理员",
      updatedAt: nowDateTimeMinute(),
    };
    return updated;
  });
  notify();
  return updated;
}

export function duplicateFitnessActivity(id: string): FitnessActivity | undefined {
  const src = getFitnessActivityById(id);
  if (!src) return undefined;
  const stamp = nowDateTimeMinute();
  const copy: FitnessActivity = {
    ...src,
    id: `act-copy-${Date.now()}`,
    name: `${src.name}（副本）`,
    published: false,
    promotionChannels: src.promotionChannels.map((c, idx) => ({
      ...c,
      id: `prm-${Date.now()}-${idx}`,
    })),
    projectRefs: src.projectRefs.map((p) => ({ ...p })),
    selectedItemIds: src.projectRefs.map((p) => p.sportItemId),
    subTournaments: [],
    aggregateStats: { schoolCount: 0, studentCount: 0, completionRate: 0 },
    creator: "当前管理员",
    createdAt: stamp,
    updatedBy: "当前管理员",
    updatedAt: stamp,
  };
  storeActivities = [copy, ...storeActivities];
  notify();
  return copy;
}

export function toggleFitnessActivityPublish(id: string): FitnessActivity | undefined {
  const src = getFitnessActivityById(id);
  if (!src) return undefined;
  return updateFitnessActivity(id, { published: !src.published });
}

export function deleteFitnessActivity(id: string, linkedTournamentCount = 0): boolean {
  const target = getFitnessActivityById(id);
  if (!target || linkedTournamentCount > 0) return false;
  storeActivities = storeActivities.filter((a) => a.id !== id);
  notify();
  return true;
}
