import type {
  FitnessMetricKey,
  FitnessStandardMetricDef,
  GradeLevel,
} from "./types";

export const STANDARD_METRICS: FitnessStandardMetricDef[] = [
  {
    key: "bmi",
    label: "身高体重 (BMI)",
    unit: "kg/m²",
    weight: 0.15,
    rankable: false,
    category: "形态机能",
    validRange: [13, 36],
    note: "健康敏感与发育指标，照测照报，严禁进入联赛排名",
  },
  {
    key: "vitalCapacity",
    label: "肺活量",
    unit: "ml",
    weight: 0.15,
    rankable: false,
    category: "形态机能",
    validRange: [1500, 7200],
    note: "受吹气器材影响较大，照测照报，严禁进入联赛排名",
  },
  {
    key: "sprint50m",
    label: "50 米跑",
    unit: "秒",
    weight: 0.2,
    rankable: true,
    category: "速度",
    lowerIsBetter: true,
    validRange: [6.0, 13.5],
    note: "核心速度指标，可进班级单项榜、挑战赛及淘汰赛",
  },
  {
    key: "sitAndReach",
    label: "坐位体前屈",
    unit: "cm",
    weight: 0.1,
    rankable: true,
    category: "柔韧",
    validRange: [-10, 32],
    note: "柔韧素质项目，支持随堂测与挑战赛补强",
  },
  {
    key: "standingLongJump",
    label: "立定跳远",
    unit: "cm",
    weight: 0.1,
    rankable: true,
    category: "爆发",
    validRange: [120, 295],
    note: "下肢爆发力项目，适合班级赛集中展示",
  },
  {
    key: "pullUpOrSitUp",
    label: "引体向上 / 仰卧起坐",
    unit: "次",
    weight: 0.1,
    rankable: true,
    category: "力量",
    genderNote: "男：引体向上 / 女：1分钟仰卧起坐",
    validRange: [0, 75],
    note: "上肢/核心力量项目，按《国标》分性别执行",
  },
  {
    key: "enduranceRun",
    label: "1000米 / 800米跑",
    unit: "秒",
    weight: 0.2,
    rankable: true,
    category: "耐力",
    genderNote: "男：1000米 / 女：800米",
    lowerIsBetter: true,
    validRange: [165, 420],
    note: "耐力项目须单独排日，不得与高强度项目同日举行",
  },
];

export const RANKABLE_METRICS = STANDARD_METRICS.filter((m) => m.rankable);

export const METRIC_MAP: Record<FitnessMetricKey, FitnessStandardMetricDef> =
  Object.fromEntries(STANDARD_METRICS.map((m) => [m.key, m])) as Record<
    FitnessMetricKey,
    FitnessStandardMetricDef
  >;

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

/** 线性分段插值查表近似《国家学生体质健康标准（2014 修订）》高中评分口径 */
function lerpScore(val: number, lowVal: number, highVal: number, lowScore: number, highScore: number): number {
  if (lowVal === highVal) return highScore;
  const ratio = (val - lowVal) / (highVal - lowVal);
  return clampScore(lowScore + ratio * (highScore - lowScore));
}

export function scoreSingleMetric(
  key: FitnessMetricKey,
  value: number | undefined,
  gender: "男" | "女",
  gradeOffset = 0 // 0=高一, 1=高二, 2=高三
): number {
  if (value === undefined || Number.isNaN(value)) return 0;
  switch (key) {
    case "bmi": {
      const [optLow, optHigh] = gender === "男" ? [16.8, 23.8] : [16.5, 23.2];
      if (value >= optLow && value <= optHigh) return 100;
      if (value < optLow) return clampScore(85 - (optLow - value) * 8);
      if (value <= 26.5) return 80;
      return 60;
    }
    case "vitalCapacity": {
      const top = (gender === "男" ? 4500 : 3200) + gradeOffset * 150;
      const pass = (gender === "男" ? 2900 : 2000) + gradeOffset * 100;
      if (value >= top) return 100;
      if (value >= pass) return lerpScore(value, pass, top, 60, 100);
      return clampScore(lerpScore(value, pass * 0.6, pass, 30, 60));
    }
    case "sprint50m": {
      const top = (gender === "男" ? 6.8 : 7.6) - gradeOffset * 0.05;
      const pass = (gender === "男" ? 8.6 : 9.8) - gradeOffset * 0.05;
      if (value <= top) return 100;
      if (value <= pass) return lerpScore(value, pass, top, 60, 100);
      return clampScore(lerpScore(value, pass + 1.8, pass, 25, 60));
    }
    case "sitAndReach": {
      const top = (gender === "男" ? 22.5 : 23.5) + gradeOffset * 0.5;
      const pass = (gender === "男" ? 4.5 : 7.0) + gradeOffset * 0.4;
      if (value >= top) return 100;
      if (value >= pass) return lerpScore(value, pass, top, 60, 100);
      return clampScore(lerpScore(value, pass - 10, pass, 30, 60));
    }
    case "standingLongJump": {
      const top = (gender === "男" ? 268 : 203) + gradeOffset * 3;
      const pass = (gender === "男" ? 205 : 151) + gradeOffset * 2;
      if (value >= top) return 100;
      if (value >= pass) return lerpScore(value, pass, top, 60, 100);
      return clampScore(lerpScore(value, pass - 45, pass, 25, 60));
    }
    case "pullUpOrSitUp": {
      if (gender === "男") {
        const top = 18 + gradeOffset;
        const pass = 10 + gradeOffset;
        if (value >= top) return 100;
        if (value >= pass) return lerpScore(value, pass, top, 60, 100);
        if (value >= 5) return lerpScore(value, 5, pass, 35, 60);
        return clampScore(value * 7);
      } else {
        const top = 54 + gradeOffset;
        const pass = 26 + gradeOffset;
        if (value >= top) return 100;
        if (value >= pass) return lerpScore(value, pass, top, 60, 100);
        return clampScore(lerpScore(value, 10, pass, 25, 60));
      }
    }
    case "enduranceRun": {
      const top = (gender === "男" ? 198 : 196) - gradeOffset * 2;
      const pass = (gender === "男" ? 265 : 262) - gradeOffset * 2;
      if (value <= top) return 100;
      if (value <= pass) return lerpScore(value, pass, top, 60, 100);
      return clampScore(lerpScore(value, pass + 75, pass, 20, 60));
    }
    default:
      return 0;
  }
}

export function computeRecordScores(
  metrics: Partial<Record<FitnessMetricKey, number>>,
  gender: "男" | "女",
  gradeId: "g10" | "g11" | "g12"
): {
  metricScores: Partial<Record<FitnessMetricKey, number>>;
  totalScore: number;
  gradeLevel: GradeLevel;
  anomalyFlags: string[];
} {
  const offset = gradeId === "g10" ? 0 : gradeId === "g11" ? 1 : 2;
  const metricScores: Partial<Record<FitnessMetricKey, number>> = {};
  const anomalyFlags: string[] = [];

  let weighted = 0;
  for (const def of STANDARD_METRICS) {
    const raw = metrics[def.key];
    if (raw === undefined || Number.isNaN(raw)) {
      if (def.key !== "heightCm" && def.key !== "weightKg") {
        anomalyFlags.push(`${def.label}缺测`);
      }
      continue;
    }
    if (raw < def.validRange[0] || raw > def.validRange[1]) {
      anomalyFlags.push(`${def.label}超范围(${raw}${def.unit})`);
    }
    const sc = scoreSingleMetric(def.key, raw, gender, offset);
    metricScores[def.key] = sc;
    weighted += sc * def.weight;
  }

  const totalScore = Number(weighted.toFixed(1));
  const gradeLevel: GradeLevel =
    totalScore >= 90
      ? "优秀"
      : totalScore >= 80
      ? "良好"
      : totalScore >= 60
      ? "及格"
      : "不及格";

  return { metricScores, totalScore, gradeLevel, anomalyFlags };
}

export function formatSecondsAsMinSec(sec?: number): string {
  if (sec === undefined || Number.isNaN(sec)) return "-";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}'${String(s).padStart(2, "0")}"`;
}
