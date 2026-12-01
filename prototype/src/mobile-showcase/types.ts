import type React from "react";

export type PlatformType = "app" | "miniprogram" | "h5";

export type TransitionType = "push" | "pop" | "tab" | "modal";

export type AppTabKey = "home" | "matches" | "data" | "manage";

export type PhoneThemePreference = "auto" | "light" | "dark";
export type ResolvedPhoneTheme = "light" | "dark";

export interface PlatformMeta {
  id: PlatformType;
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  tagline: string;
  chromeSummary: string;
}

export const PLATFORM_META: Record<PlatformType, PlatformMeta> = {
  app: {
    id: "app",
    label: "APP 端",
    shortLabel: "APP",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    dotClass: "bg-emerald-500",
    tagline: "教师 / 赛事管理员原生移动工作台",
    chromeSummary:
      "系统状态栏 + 原生导航栏 + 稳态 4 Tab（首页 / 比赛 / 数据 / 管理）+ 原生浅/深色自适应",
  },
  miniprogram: {
    id: "miniprogram",
    label: "微信小程序",
    shortLabel: "小程序",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
    dotClass: "bg-sky-500",
    tagline: "微信生态轻量端（预留：后续业务规划）",
    chromeSummary:
      "系统状态栏 + 右上角标准胶囊（••• | ⊙）+ 微信授权 / 订阅消息",
  },
  h5: {
    id: "h5",
    label: "微信 H5",
    shortLabel: "H5",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    dotClass: "bg-amber-500",
    tagline: "免安装即开网页（预留：展示站 / 轻量扫码页）",
    chromeSummary:
      "微信内置浏览器顶栏（× 关闭 + 标题 + 域名 + •••）+ 微信群转发卡片",
  },
};

export interface ScreenStateOption {
  id: string;
  label: string;
  description: string;
}

export interface ScreenInteractionSpec {
  trigger: string;
  action: string;
  transition: TransitionType;
  targetScreenId?: string;
  targetLabel: string;
}

export interface ScreenSpec {
  goal: string;
  pcCounterpart?: string;
  mobileOptimization: string[];
  phaseEvolution: string[];
  entryAndCarrier: string[];
  interactions: ScreenInteractionSpec[];
  dataRules: string[];
  edgeCases: string[];
}

export interface MobileScreenContext {
  activeState: string;
  setActiveState: (stateId: string) => void;
  phoneTheme: ResolvedPhoneTheme;
  navigate: (targetScreenId: string, transition?: TransitionType) => void;
  goBack: (fallbackScreenId?: string) => void;
  interactive: boolean;
}

export interface MobileScreenDef {
  id: string;
  code: string;
  flowId: string;
  platform: PlatformType;
  title: string;
  shortDesc: string;
  states?: ScreenStateOption[];
  defaultState?: string;
  render: (ctx: MobileScreenContext) => React.ReactNode;
  spec: ScreenSpec;
}

export interface MobileFlowDef {
  id: string;
  title: string;
  subtitle: string;
  platform: PlatformType;
  pcScope: string;
  screens: MobileScreenDef[];
}
