import portalHeroDaylight from "@/assets/portal-hero-daylight.png";

export type BallSportId = "football" | "basketball" | "volleyball";

export interface SportPortalTheme {
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  primaryBorder: string;
  accent: string;
  canvas: string;
  surface: string;
  heroOverlay: string;
}

export interface SportPortalLabels {
  scoreUnit: string;
  scorerBoardTitle: string;
  scorerUnit: string;
  attackLabel: string;
  defenseLabel: string;
  cleanSheetLabel: string;
  showPitchFormation: boolean;
}

export interface SportPortalConfig {
  sportId: BallSportId;
  projectName: string;
  formatSummary: string;
  coverImage: string;
  theme: SportPortalTheme;
  labels: SportPortalLabels;
}

export const FOOTBALL_PORTAL_CONFIG: SportPortalConfig = {
  sportId: "football",
  projectName: "校园足球班级联赛",
  formatSummary: "五人制足球",
  coverImage: portalHeroDaylight,
  theme: {
    primary: "#009944",
    primaryDeep: "#047857",
    primarySoft: "#ECFDF5",
    primaryBorder: "#A7F3D0",
    accent: "#F59E0B",
    canvas: "#F6F9F7",
    surface: "#FFFFFF",
    heroOverlay:
      "linear-gradient(100deg, rgba(4, 110, 68, 0.86) 0%, rgba(5, 138, 84, 0.68) 54%, rgba(0, 120, 95, 0.25) 100%)",
  },
  labels: {
    scoreUnit: "球",
    scorerBoardTitle: "射手榜",
    scorerUnit: "进球",
    attackLabel: "进攻火力榜（总进球）",
    defenseLabel: "稳固防守榜（失球与零封）",
    cleanSheetLabel: "零封",
    showPitchFormation: true,
  },
};

export const BASKETBALL_THEME_PRESET: SportPortalTheme = {
  primary: "#EA580C",
  primaryDeep: "#C2410C",
  primarySoft: "#FFF7ED",
  primaryBorder: "#FED7AA",
  accent: "#0077BC",
  canvas: "#FBF9F6",
  surface: "#FFFFFF",
  heroOverlay:
    "linear-gradient(100deg, rgba(154, 52, 18, 0.86) 0%, rgba(234, 88, 12, 0.66) 54%, rgba(245, 158, 11, 0.25) 100%)",
};

export const VOLLEYBALL_THEME_PRESET: SportPortalTheme = {
  primary: "#0077BC",
  primaryDeep: "#0369A1",
  primarySoft: "#F0F9FF",
  primaryBorder: "#BAE6FD",
  accent: "#F59E0B",
  canvas: "#F5F9FC",
  surface: "#FFFFFF",
  heroOverlay:
    "linear-gradient(100deg, rgba(3, 105, 161, 0.86) 0%, rgba(0, 119, 188, 0.66) 54%, rgba(56, 189, 248, 0.25) 100%)",
};
