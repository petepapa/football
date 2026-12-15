import type { MobileFlowDef, MobileScreenDef } from "./types";
import { foundationScreens } from "./screens/FoundationScreens";
import { homeDetailMobileScreens } from "./screens/HomeDetailMobileScreens";
import { scheduleMobileScreens } from "./screens/ScheduleMobileScreens";

const screenById = Object.fromEntries(
  [...foundationScreens, ...homeDetailMobileScreens, ...scheduleMobileScreens].map(
    (s) => [s.id, s]
  )
);

export const mobileFlows: MobileFlowDef[] = [
  {
    id: "flow-app-tabs",
    title: "泳道 1 · APP 端一级 Tab 框架（首页 / 比赛 / 数据 / 管理）",
    subtitle:
      "首页、比赛与数据直连 PC 端实时数据 · 管理先保留骨架待后续细化",
    platform: "app",
    pcScope: "赛事概览 · 比赛与赛果 · 榜单与表彰 · 建项与资源",
    screens: [
      screenById["F-01"],
      screenById["F-02"],
      screenById["F-03"],
      screenById["F-04"],
    ].filter(Boolean),
  },
  {
    id: "flow-schedule-score",
    title: "泳道 2 · 比赛排期与录分流程（点击待排期 / 比赛卡片进入）",
    subtitle:
      "待排期列表 → 单场编辑时间与场地（6重冲突校验） / 自动排期（配置+试排预览） / 录入成绩",
    platform: "app",
    pcScope: "赛程排期（SchedulePage）· 比赛与赛果（MatchResultsPage）",
    screens: [
      screenById["F-02A"],
      screenById["F-02B"],
      screenById["F-02C"],
      screenById["F-02D"],
      screenById["F-05A"],
      screenById["F-05"],
    ].filter(Boolean),
  },
  {
    id: "flow-home-drilldown",
    title: "泳道 3 · 首页钻取（设项与阶段 / 球队与运动员）",
    subtitle:
      "首页「设项」查全部设项与阶段并直达比赛/数据 · 「球队/运动员」分设项查球队、领队教练与名单",
    platform: "app",
    pcScope: "设项阶段（StageSetupPage）· 报名与花名册（RegistrationPage）",
    screens: [
      screenById["F-01A"],
      screenById["F-01B"],
      screenById["F-01C"],
    ].filter(Boolean),
  },
];

export const allMobileScreens: MobileScreenDef[] = mobileFlows.flatMap((f) => f.screens);

export function findScreenById(screenId: string): MobileScreenDef | undefined {
  return allMobileScreens.find((s) => s.id === screenId);
}

export function findFlowByScreenId(screenId: string): MobileFlowDef | undefined {
  return mobileFlows.find((f) => f.screens.some((s) => s.id === screenId));
}
