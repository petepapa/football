export interface FitnessMenuGroup {
  id: string;
  order: number;
  title: string;
  subtitle: string;
}

export interface FitnessMenuItem {
  id: string;
  order: number;
  groupId: string;
  title: string;
}

export interface TournamentWorkflowStep {
  id: string;
  step: number;
  title: string;
  shortTitle: string;
}

export const FITNESS_MENU_GROUPS: FitnessMenuGroup[] = [
  {
    id: "tournament-activity",
    order: 1,
    title: "赛事与活动",
    subtitle: "赛事 → 活动",
  },
  {
    id: "prep-arrangement",
    order: 2,
    title: "筹备与编排",
    subtitle: "组别 → 报名 → 编排 → 排期",
  },
  {
    id: "match-results",
    order: 3,
    title: "赛中与赛后",
    subtitle: "录分 → 榜单 → 表彰",
  },
  {
    id: "fitness-core",
    order: 4,
    title: "体测管理",
    subtitle: "体测方案 → 体测记录",
  },
  {
    id: "standards-system",
    order: 5,
    title: "基础数据",
    subtitle: "体育项目库",
  },
];

export const FITNESS_MENU_ITEMS: FitnessMenuItem[] = [
  // 1. 赛事与活动
  { id: "tournament", order: 1, groupId: "tournament-activity", title: "赛事管理" },
  { id: "activity", order: 2, groupId: "tournament-activity", title: "活动管理" },

  // 2. 筹备与编排（严格按办赛时间线顺序）
  { id: "group-settings", order: 3, groupId: "prep-arrangement", title: "组别与项目" },
  { id: "registration", order: 4, groupId: "prep-arrangement", title: "报名与名单" },
  { id: "stages", order: 5, groupId: "prep-arrangement", title: "阶段与编排" },
  { id: "schedule", order: 6, groupId: "prep-arrangement", title: "赛程排期" },

  // 3. 赛中与赛后
  { id: "score-entry", order: 7, groupId: "match-results", title: "赛果录入" },
  { id: "standings", order: 8, groupId: "match-results", title: "赛况与榜单" },
  { id: "awards", order: 9, groupId: "match-results", title: "奖项与表彰" },

  // 4. 体测管理
  { id: "fitness-plan", order: 10, groupId: "fitness-core", title: "体测方案" },
  { id: "fitness-record", order: 11, groupId: "fitness-core", title: "体测记录" },

  // 5. 基础数据
  { id: "sport-library", order: 12, groupId: "standards-system", title: "体育项目库" },
];

export const TOURNAMENT_WORKFLOW_STEPS: TournamentWorkflowStep[] = [
  { id: "group-settings", step: 1, title: "1. 组别与项目", shortTitle: "组别与项目" },
  { id: "registration", step: 2, title: "2. 报名与名单", shortTitle: "报名与名单" },
  { id: "stages", step: 3, title: "3. 阶段与编排", shortTitle: "阶段与编排" },
  { id: "schedule", step: 4, title: "4. 赛程排期", shortTitle: "赛程排期" },
  { id: "score-entry", step: 5, title: "5. 赛果录入", shortTitle: "赛果录入" },
  { id: "standings", step: 6, title: "6. 赛况与榜单", shortTitle: "赛况与榜单" },
];

export const DEFAULT_FITNESS_PAGE_ID = "tournament";

export function getFitnessMenuItemById(pageId: string): FitnessMenuItem | undefined {
  return FITNESS_MENU_ITEMS.find((item) => item.id === pageId);
}

export function getFitnessMenuGroupById(groupId: string): FitnessMenuGroup | undefined {
  return FITNESS_MENU_GROUPS.find((group) => group.id === groupId);
}
