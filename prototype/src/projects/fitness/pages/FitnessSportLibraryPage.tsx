import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Copy,
  Database,
  Edit3,
  Eye,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { useFitnessActivities } from "../activityData";
import { SportRulesEditor } from "../components/SportRulesEditor";
import {
  AGGREGATE_METHOD_LABEL,
  ALL_SCENES,
  DECIDING_SET_MODE_LABEL,
  GENDER_LABEL,
  JUDGE_AGG_LABEL,
  KNOCKOUT_TIE_LABEL,
  METRIC_INPUT_SOURCE_LABEL,
  PARTICIPANT_UNIT_LABEL,
  PLAY_MODE_LABEL,
  PRECISION_LABEL,
  SCENE_LABEL,
  SCORING_KIND_LABEL,
  SPORT_CATEGORIES,
  createCustomSportItem,
  createDefaultDisciplineRulesForCategory,
  deleteCustomSportItem,
  duplicateSportItem,
  formatDisciplineRuleText,
  formatPlayModeLabel,
  formatRuleSummary,
  resolveSystemCaptureTool,
  toggleSportItemEnabled,
  updateSportLibraryItem,
  useSportLibrary,
  type GenderGroup,
  type MetricInputSource,
  type ParticipantUnit,
  type PlayMode,
  type ScoringKind,
  type SportCategory,
  type SportLibraryItem,
  type SportRules,
  type SportScene,
} from "../sportLibraryStore";

const inputStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border)",
  color: "var(--mp-text)",
};

const SCENE_BADGE_STYLE: Record<
  SportScene,
  { bg: string; color: string; border: string }
> = {
  tournament: {
    bg: "var(--mp-primary-soft)",
    color: "var(--mp-primary)",
    border: "var(--mp-primary-soft-border)",
  },
  fitness: {
    bg: "var(--mp-success-soft)",
    color: "var(--mp-success)",
    border: "var(--mp-success-border)",
  },
  exercise: {
    bg: "var(--mp-purple-soft)",
    color: "var(--mp-purple)",
    border: "var(--mp-purple-border)",
  },
  exam: {
    bg: "var(--mp-warning-soft)",
    color: "var(--mp-warning)",
    border: "var(--mp-warning-border)",
  },
};

function ScenePill({ scene }: { scene: SportScene }) {
  const s = SCENE_BADGE_STYLE[scene];
  return (
    <span
      className="inline-flex items-center rounded border px-1.5 py-0.5 text-[10.5px] font-medium"
      style={{
        backgroundColor: s.bg,
        color: s.color,
        borderColor: s.border,
      }}
    >
      {SCENE_LABEL[scene]}
    </span>
  );
}

type ItemDraft = Omit<SportLibraryItem, "id" | "source" | "updatedAt">;

const DEFAULT_TIE_BREAKERS = [
  { key: "head_to_head", label: "相互战绩", enabled: true },
  { key: "score_diff", label: "净胜球 / 净胜分", enabled: true },
  { key: "score_for", label: "总进球 / 总得分", enabled: true },
  { key: "fair_play", label: "纪律分", enabled: false },
  { key: "draw", label: "抽签", enabled: true },
];

function createDefaultRulesForKind(
  kind: ScoringKind,
  sportCategory: SportCategory = "趣味体育",
  participantUnit: ParticipantUnit = "INDIVIDUAL",
  hasVersus = true,
  metricInputSource?: MetricInputSource
): SportRules {
  const variant =
    sportCategory === "足球"
      ? "football_full"
      : sportCategory === "篮球"
      ? "basketball_5v5"
      : undefined;
  const disciplineRules = createDefaultDisciplineRulesForCategory(
    sportCategory,
    hasVersus,
    variant
  );

  if (kind === "TIMED_SCORE") {
    const isBasketball = sportCategory === "篮球";
    return {
      duration: {
        periods: isBasketball ? 4 : 2,
        periodMinutes: isBasketball ? 10 : 15,
        breakMinutes: isBasketball ? 2 : 5,
        ...(participantUnit === "TEAM"
          ? {
              starterCount: 5,
              minStartPlayers: isBasketball ? 5 : 3,
              allowSubstitution: true,
            }
          : {}),
      },
      versus: {
        allowDrawInRegular: !isBasketball,
        pointsWin: isBasketball ? 2 : 3,
        pointsDraw: isBasketball ? 0 : 1,
        pointsLoss: isBasketball ? 1 : 0,
        pointsForfeitLoss: 0,
        pointsMode: "STANDARD",
        tieBreakers: DEFAULT_TIE_BREAKERS.map((t) => ({ ...t })),
        headToHeadMode: "MINI_LEAGUE",
        knockoutTieMode: isBasketball ? "EXTRA_TIME_ONLY" : "PENALTIES",
        penaltyRounds: 3,
        extraPeriods: isBasketball ? 1 : 2,
        extraPeriodMinutes: 5,
        preExtraBreakMinutes: isBasketball ? 2 : 3,
        forfeit: {
          winnerScore: isBasketball ? 20 : 3,
          loserScore: 0,
          scoreUnit: isBasketball ? "分" : "球",
          keepLargerActual: true,
        },
      },
      disciplineRules,
    };
  }

  if (kind === "SET_SCORE") {
    if (sportCategory === "网球") {
      return {
        setRule: {
          unitLabel: "盘",
          bestOfSets: 3,
          pointsPerSet: 6,
          decidingSetPoints: 6,
          winByTwo: true,
          tieBreakAt: 6,
          tieBreakPoints: 7,
          decidingSetMode: "SUPER_TIEBREAK_10",
          ...(participantUnit === "TEAM"
            ? { starterCount: 4, minStartPlayers: 2, allowSubstitution: true }
            : {}),
        },
        versus: {
          allowDrawInRegular: false,
          pointsWin: 2,
          pointsDraw: 0,
          pointsLoss: 1,
          pointsNote: "盘分制常规无平局；决胜盘直接超级抢十在循环赛净胜局中记作 1:0 局",
          tieBreakers: [
            { key: "head_to_head", label: "相互战绩", enabled: true },
            { key: "set_diff", label: "净胜盘", enabled: true },
            { key: "game_diff", label: "净胜局", enabled: true },
            { key: "tiebreak_point_diff", label: "净胜抢七小分", enabled: true },
            { key: "draw", label: "抽签", enabled: true },
          ],
          knockoutTieMode: "NONE",
          forfeit: {
            winnerScore: 2,
            loserScore: 0,
            scoreUnit: "盘",
            keepLargerActual: false,
          },
        },
        disciplineRules,
      };
    }

    const pointsMap: Partial<
      Record<SportCategory, { regular: number; deciding: number; cap?: number }>
    > = {
      乒乓球: { regular: 11, deciding: 11 },
      羽毛球: { regular: 21, deciding: 21, cap: 30 },
    };
    const preset = pointsMap[sportCategory] ?? { regular: 25, deciding: 15 };
    const isVolleyball = sportCategory === "排球";
    return {
      setRule: {
        unitLabel: "局",
        bestOfSets: 3,
        pointsPerSet: preset.regular,
        decidingSetPoints: preset.deciding,
        winByTwo: true,
        ...(preset.cap ? { maxPointsCap: preset.cap } : {}),
        ...(participantUnit === "TEAM"
          ? { starterCount: 6, minStartPlayers: 6, allowSubstitution: true }
          : {}),
      },
      versus: {
        allowDrawInRegular: false,
        pointsWin: isVolleyball ? 3 : 2,
        pointsDraw: 0,
        pointsLoss: isVolleyball ? 0 : 1,
        tieBreakers: DEFAULT_TIE_BREAKERS.map((t) => ({ ...t })),
        knockoutTieMode: "NONE",
        forfeit: {
          winnerScore: 2,
          loserScore: 0,
          scoreUnit: "局",
          keepLargerActual: false,
        },
      },
      disciplineRules,
    };
  }

  const inputSource: MetricInputSource =
    metricInputSource ?? (sportCategory === "操舞武术" ? "JUDGED" : "MEASURED");

  if (inputSource === "JUDGED") {
    return {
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
        tieBreakers: DEFAULT_TIE_BREAKERS.map((t) => ({ ...t })),
        knockoutTieMode: "REMATCH",
        forfeit: {
          winnerScore: 1,
          loserScore: 0,
          scoreUnit: "胜场",
          keepLargerActual: false,
        },
      },
      disciplineRules,
    };
  }

  return {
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
      tieBreakers: DEFAULT_TIE_BREAKERS.map((t) => ({ ...t })),
      knockoutTieMode: "HIGHEST_INDIVIDUAL",
      forfeit: {
        winnerScore: 1,
        loserScore: 0,
        scoreUnit: "胜场",
        keepLargerActual: false,
      },
    },
    disciplineRules,
  };
}

function createBlankDraft(): ItemDraft {
  return {
    code: `CUST-${String(Math.floor(100 + Math.random() * 900))}`,
    name: "",
    sportCategory: "趣味体育",
    applicableScenes: ["tournament", "exercise"],
    scoringKind: "METRIC",
    participantUnit: "INDIVIDUAL",
    supportedPlayModes: ["INDIVIDUAL_RANKING", "HEAD_TO_HEAD_VS"],
    allowedGenders: ["MALE", "FEMALE", "MIXED", "OPEN"],
    isNationalStandard: false,
    enabled: true,
    rules: createDefaultRulesForKind("METRIC", "趣味体育", "INDIVIDUAL", true),
  };
}

const QUICK_FUN_PRESETS: { label: string; patch: Partial<ItemDraft> }[] = [
  {
    label: "班级夹球折返跑（团体/对阵）",
    patch: {
      code: "FUN-RELAY-BALL",
      name: "夹球折返跑",
      sportCategory: "趣味体育",
      applicableScenes: ["tournament", "exercise"],
      scoringKind: "METRIC",
      participantUnit: "TEAM",
      supportedPlayModes: ["TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"],
      allowedGenders: ["MIXED", "OPEN"],
      rules: {
        metric: {
          inputSource: "MEASURED",
          unit: "秒",
          precision: 2,
          sortDirection: "ASC",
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
            { key: "score_diff", label: "总用时差", enabled: true },
            { key: "draw", label: "抽签", enabled: true },
          ],
          knockoutTieMode: "REMATCH",
          forfeit: {
            winnerScore: 1,
            loserScore: 0,
            scoreUnit: "场",
            keepLargerActual: false,
          },
        },
        disciplineRules: [],
      },
    },
  },
  {
    label: "羽毛球双打（2v2 组合样例）",
    patch: {
      code: "BD-2V2",
      name: "羽毛球双打",
      sportCategory: "羽毛球",
      applicableScenes: ["tournament", "exercise"],
      scoringKind: "SET_SCORE",
      participantUnit: "PAIR",
      supportedPlayModes: ["HEAD_TO_HEAD_VS"],
      allowedGenders: ["MALE", "FEMALE", "MIXED"],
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
          tieBreakers: [
            { key: "head_to_head", label: "相互战绩", enabled: true },
            { key: "set_diff", label: "净胜局", enabled: true },
            { key: "score_diff", label: "净胜小分", enabled: true },
            { key: "draw", label: "抽签", enabled: true },
          ],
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
  },
  {
    label: "三人制篮球（自动带入篮球纪律）",
    patch: {
      code: "BB-3V3",
      name: "三人制篮球",
      sportCategory: "篮球",
      applicableScenes: ["tournament", "exercise"],
      scoringKind: "TIMED_SCORE",
      participantUnit: "TEAM",
      supportedPlayModes: ["HEAD_TO_HEAD_VS"],
      allowedGenders: ["MALE", "FEMALE", "MIXED"],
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
          tieBreakers: [
            { key: "head_to_head", label: "相互战绩", enabled: true },
            { key: "score_for", label: "场均得分", enabled: true },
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
  },
];

function itemToDraft(item: SportLibraryItem): ItemDraft {
  return {
    code: item.code,
    name: item.name,
    sportCategory: item.sportCategory,
    applicableScenes: [...item.applicableScenes],
    scoringKind: item.scoringKind,
    participantUnit: item.participantUnit,
    supportedPlayModes: [...item.supportedPlayModes],
    allowedGenders: [...item.allowedGenders],
    isNationalStandard: item.isNationalStandard,
    enabled: item.enabled,
    rules: JSON.parse(JSON.stringify(item.rules)) as SportRules,
  };
}

/** 详情抽屉：规则参数、自动匹配的录入工具、强参数化纪律规则、关联活动 */
function SportDetailDrawer({
  item,
  onClose,
  onEdit,
  onDuplicate,
}: {
  item: SportLibraryItem | undefined;
  onClose: () => void;
  onEdit: (item: SportLibraryItem) => void;
  onDuplicate: (item: SportLibraryItem) => void;
}) {
  const navigate = useNavigate();
  const activities = useFitnessActivities();

  React.useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const autoTool = resolveSystemCaptureTool(
    item.sportCategory,
    item.scoringKind,
    item.rules.metric?.inputSource
  );
  const { metric, duration, setRule, versus, disciplineRules } = item.rules;
  const enabledDisciplineRules = disciplineRules.filter((r) => r.enabled);
  const referencingActivities = activities.filter((a) => a.selectedItemIds.includes(item.id));
  const hasFitnessOrExam =
    item.applicableScenes.includes("fitness") || item.applicableScenes.includes("exam");

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[660px] flex-col overflow-hidden border-l shadow-2xl"
        style={{
          backgroundColor: "var(--mp-card-bg)",
          borderColor: "var(--mp-border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  border: "1px solid var(--mp-border)",
                  color: "var(--mp-text-secondary)",
                }}
              >
                {item.code}
              </span>
              <span
                className="rounded border px-1.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor:
                    item.source === "system" ? "var(--mp-primary-soft)" : "var(--mp-purple-soft)",
                  color: item.source === "system" ? "var(--mp-primary)" : "var(--mp-purple)",
                  borderColor:
                    item.source === "system"
                      ? "var(--mp-primary-soft-border)"
                      : "var(--mp-purple-border)",
                }}
              >
                {item.source === "system" ? "内置" : "自定义"}
              </span>
              {item.applicableScenes.map((sc) => (
                <ScenePill key={sc} scene={sc} />
              ))}
            </div>
            <h2 className="mt-2 text-[19px] font-semibold tracking-tight">{item.name}</h2>
            <p className="mt-0.5 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
              {item.sportCategory} · {PARTICIPANT_UNIT_LABEL[item.participantUnit]} ·{" "}
              {SCORING_KIND_LABEL[item.scoringKind]} · 支持性别：
              {item.allowedGenders.map((g) => GENDER_LABEL[g]).join(" / ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 内容区 */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-[12.5px]">
          {/* 1. 比赛与计分参数 */}
          <div className="mp-card space-y-2.5 p-4">
            <div className="text-[13.5px] font-semibold">比赛与计分参数</div>
            {metric &&
              (metric.inputSource === "JUDGED" && metric.judgeConfig ? (
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  <div>
                    数据采集方式：<strong>评委打分 · 分（越大越优）</strong>
                  </div>
                  <div>
                    满分与精度：
                    <strong>
                      {metric.judgeConfig.maxScore} 分制 ·{" "}
                      {PRECISION_LABEL[metric.precision] ?? `${metric.precision} 位小数`}
                    </strong>
                  </div>
                  <div>
                    评委与合分：
                    <strong>
                      默认 {metric.judgeConfig.judgeCount} 位评委 ·{" "}
                      {JUDGE_AGG_LABEL[metric.judgeConfig.scoreAggregation]}
                    </strong>
                  </div>
                  <div>
                    裁判长扣分：
                    <strong>{metric.judgeConfig.allowChiefDeduction ? "允许" : "关闭"}</strong>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  <div>
                    计量单位与精度：
                    <strong>
                      {metric.unit === "kg/m²" || metric.sortDirection === "RANGE"
                        ? `${metric.unit} · ${
                            PRECISION_LABEL[metric.precision] ?? `${metric.precision} 位小数`
                          }（区间达标）`
                        : `${metric.unit} · ${
                            PRECISION_LABEL[metric.precision] ?? `${metric.precision} 位小数`
                          }（${metric.sortDirection === "ASC" ? "越小越优" : "越大越优"}）`}
                    </strong>
                  </div>
                  <div>
                    采测要求：
                    <strong>
                      {metric.durationSec ? `限时 ${metric.durationSec} 秒 · ` : ""}默认测{" "}
                      {metric.maxAttempts} 次
                      {metric.maxAttempts > 1
                        ? `（${metric.attemptRule === "AVG" ? "取平均" : "取最好"}）`
                        : ""}
                    </strong>
                  </div>
                  {metric.aggregateMethod && (
                    <div>
                      团体 / 对阵聚合：
                      <strong>{AGGREGATE_METHOD_LABEL[metric.aggregateMethod]}</strong>
                    </div>
                  )}
                </div>
              ))}
            {duration && (
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div>
                  常规时长：
                  <strong>
                    {duration.periods} 节 × {duration.periodMinutes} 分钟
                  </strong>
                </div>
                <div>
                  节间休息：<strong>{duration.breakMinutes} 分钟</strong>
                </div>
                {duration.targetScoreCap !== undefined && (
                  <div>
                    提前结束：<strong>先到 {duration.targetScoreCap} 分胜</strong>
                  </div>
                )}
                {item.participantUnit === "TEAM" ? (
                  <>
                    <div>
                      场上首发：<strong>{duration.starterCount ?? 5} 人</strong>
                    </div>
                    <div>
                      最低开赛人数：<strong>{duration.minStartPlayers ?? 3} 人</strong>
                    </div>
                    <div>
                      场上换人/替补：
                      <strong>{duration.allowSubstitution ? "允许替补" : "无替补"}</strong>
                    </div>
                    {duration.redCardReentryMinutes !== undefined && (
                      <div>
                        红牌补人机制：
                        <strong>罚下 {duration.redCardReentryMinutes} 分钟后可补齐人数</strong>
                      </div>
                    )}
                  </>
                ) : (
                  <div>
                    参赛主体：<strong>{PARTICIPANT_UNIT_LABEL[item.participantUnit]}</strong>
                  </div>
                )}
              </div>
            )}
            {setRule &&
              (setRule.unitLabel === "盘" ? (
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  <div>
                    盘制：
                    <strong>
                      {setRule.bestOfSets} 盘 {Math.ceil(setRule.bestOfSets / 2)} 胜
                    </strong>
                  </div>
                  <div>
                    每盘局制：
                    <strong>
                      常规 {setRule.pointsPerSet} 局/盘
                      {setRule.tieBreakAt
                        ? ` · ${setRule.tieBreakAt}:${setRule.tieBreakAt} 抢 ${
                            setRule.tieBreakPoints ?? 7
                          }`
                        : ""}
                      {setRule.noAdScoring ? " · 无占先(No-Ad)" : ""}
                    </strong>
                  </div>
                  <div>
                    决胜盘规则：
                    <strong>
                      {DECIDING_SET_MODE_LABEL[setRule.decidingSetMode ?? "SAME_AS_REGULAR"]}
                    </strong>
                  </div>
                  {item.participantUnit === "TEAM" ? (
                    <>
                      <div>
                        人数要求：
                        <strong>
                          首发 {setRule.starterCount ?? 4} 人（最低 {setRule.minStartPlayers ?? 2} 人）
                        </strong>
                      </div>
                      <div>
                        场上换人/替补：
                        <strong>{setRule.allowSubstitution ? "允许替补" : "无替补"}</strong>
                      </div>
                    </>
                  ) : (
                    <div>
                      参赛主体：<strong>{PARTICIPANT_UNIT_LABEL[item.participantUnit]}</strong>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  <div>
                    局制：
                    <strong>
                      {setRule.bestOfSets} 局 {Math.ceil(setRule.bestOfSets / 2)} 胜
                    </strong>
                  </div>
                  <div>
                    每局分制：
                    <strong>
                      常规 {setRule.pointsPerSet} 分 · 决胜局 {setRule.decidingSetPoints} 分
                    </strong>
                  </div>
                  <div>
                    平分追平：
                    <strong>
                      {setRule.winByTwo ? "须领先 2 分胜" : "先到指定分胜"}
                      {setRule.maxPointsCap ? `（${setRule.maxPointsCap} 分封顶）` : ""}
                    </strong>
                  </div>
                  {item.participantUnit === "TEAM" ? (
                    <>
                      <div>
                        人数要求：
                        <strong>
                          首发 {setRule.starterCount ?? 6} 人（最低 {setRule.minStartPlayers ?? 6} 人）
                        </strong>
                      </div>
                      <div>
                        场上换人/替补：
                        <strong>{setRule.allowSubstitution ? "允许替补" : "无替补"}</strong>
                      </div>
                    </>
                  ) : (
                    <div>
                      参赛主体：<strong>{PARTICIPANT_UNIT_LABEL[item.participantUnit]}</strong>
                    </div>
                  )}
                </div>
              ))}
            <div
              className="space-y-1 border-t pt-2 text-[11.5px]"
              style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
            >
              <div>
                系统自动匹配录入工具：
                <strong style={{ color: "var(--mp-text-secondary)" }}>{autoTool.name}</strong>
              </div>
              {setRule?.unitLabel === "盘" && (
                <div>
                  单局内 0/15/30/40、发球权及无占先（No-Ad）过程由「网球盘局执裁录入工具」承载。
                </div>
              )}
              {hasFitnessOrExam && (
                <div>评分标准在「体测方案 / 考试方案」中按项目挂载。</div>
              )}
              {metric?.inputSource === "JUDGED" && (
                <div>具体评分细则（如动作/编排/表现力等子项）在具体办赛设项中按需配置，不配则默认评委直接打总分。</div>
              )}
            </div>
          </div>

          {/* 2. 赛制与弃权规则 */}
          {versus && (
            <div className="mp-card space-y-2.5 p-4">
              <div className="text-[13.5px] font-semibold">赛制与弃权规则</div>
              <div className="space-y-2 text-[12px]">
                <div>
                  循环赛积分：
                  {versus.pointsMode === "SET_SPLIT" ? (
                    <strong>
                      完胜 {versus.splitWinFullPoints ?? 3} · 险胜{" "}
                      {versus.splitWinDecidingPoints ?? 2} · 惜败{" "}
                      {versus.splitLossDecidingPoints ?? 1} · 完败{" "}
                      {versus.splitLossFullPoints ?? 0}（弃权负 {versus.pointsForfeitLoss ?? 0} 分）
                    </strong>
                  ) : versus.allowDrawInRegular ? (
                    <strong>
                      胜 {versus.pointsWin} 分 · 平 {versus.pointsDraw} 分 · 负 {versus.pointsLoss}{" "}
                      分（弃权负 {versus.pointsForfeitLoss ?? 0} 分）
                    </strong>
                  ) : (
                    <strong>
                      胜 {versus.pointsWin} 分 · 负 {versus.pointsLoss} 分（无平局 · 弃权负{" "}
                      {versus.pointsForfeitLoss ?? 0} 分）
                    </strong>
                  )}
                  {versus.pointsNote && (
                    <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                      {versus.pointsNote}
                    </div>
                  )}
                </div>

                <div>
                  同分排序优先级：
                  <span className="font-medium">
                    {versus.tieBreakers
                      .filter((t) => t.enabled)
                      .map((t) => t.label)
                      .join(" → ")}
                  </span>
                  <span className="ml-2 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                    （相互战绩：{versus.headToHeadMode === "DIRECT" ? "仅比直接胜负" : "多队同分小循环"}）
                  </span>
                </div>

                {item.scoringKind !== "SET_SCORE" && (
                  <div>
                    淘汰赛平局决胜：
                    <strong>{KNOCKOUT_TIE_LABEL[versus.knockoutTieMode]}</strong>
                    {versus.knockoutTieMode === "PENALTIES" && versus.penaltyRounds
                      ? `（基础 ${versus.penaltyRounds} 轮）`
                      : ""}
                    {versus.knockoutTieMode === "EXTRA_TARGET_SCORE"
                      ? `（先得 ${versus.extraTargetScore ?? 2} 分胜）`
                      : ""}
                    {(versus.knockoutTieMode === "EXTRA_TIME_THEN_PENALTIES" ||
                      versus.knockoutTieMode === "EXTRA_TIME_ONLY") &&
                    versus.extraPeriods
                      ? `（加时 ${versus.extraPeriods}×${versus.extraPeriodMinutes} 分钟）`
                      : ""}
                  </div>
                )}

                <div
                  className="rounded-md border px-3 py-2 text-[12px]"
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderColor: "var(--mp-border)",
                  }}
                >
                  <div>
                    弃权判罚比分：
                    <strong>
                      胜方 {versus.forfeit.winnerScore} : 负方 {versus.forfeit.loserScore}{" "}
                      {versus.forfeit.scoreUnit}
                    </strong>
                  </div>
                  <div
                    className="mt-1 flex flex-wrap gap-3 text-[11.5px]"
                    style={{ color: "var(--mp-text-secondary)" }}
                  >
                    <span>
                      {versus.forfeit.keepLargerActual
                        ? "✓ 实际分差更大时保留实际比分"
                        : "× 一律按判罚比分结算"}
                    </span>
                    <span>✓ 保留已录个人数据（平台默认）</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. 强参数化纪律与犯规规则 */}
          {disciplineRules.length > 0 && (
            <div className="mp-card space-y-2 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13.5px] font-semibold">纪律与犯规规则</span>
                <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                  已启用 {enabledDisciplineRules.length} / {disciplineRules.length} 条
                </span>
              </div>
              <div className="space-y-1.5">
                {disciplineRules.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-[12px]"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderColor: "var(--mp-border)",
                      opacity: r.enabled ? 1 : 0.5,
                    }}
                  >
                    <span>{formatDisciplineRuleText(r)}</span>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {r.required && (
                        <span
                          className="inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5"
                          style={{
                            backgroundColor: "var(--mp-primary-soft)",
                            borderColor: "var(--mp-primary-soft-border)",
                            color: "var(--mp-primary)",
                          }}
                        >
                          <Lock className="h-2.5 w-2.5" />
                          必启
                        </span>
                      )}
                      {!r.enabled && (
                        <span style={{ color: "var(--mp-text-muted)" }}>未启用</span>
                      )}
                      {r.excludeFromCumulative !== undefined && (
                        <span
                          className="rounded border px-1.5 py-0.5"
                          style={{
                            borderColor: "var(--mp-border)",
                            color: "var(--mp-text-secondary)",
                          }}
                        >
                          {r.excludeFromCumulative ? "不重复计累计黄牌" : "同时计入累计黄牌"}
                        </span>
                      )}
                      {r.scope === "TOURNAMENT" && (
                        <span
                          className="rounded border px-1.5 py-0.5"
                          style={{
                            backgroundColor: r.neverResetAcrossStage
                              ? "var(--mp-warning-soft)"
                              : r.resetOnStageChange
                              ? "var(--mp-success-soft)"
                              : "var(--mp-warning-soft)",
                            borderColor: r.neverResetAcrossStage
                              ? "var(--mp-warning-border)"
                              : r.resetOnStageChange
                              ? "var(--mp-success-border)"
                              : "var(--mp-warning-border)",
                            color: r.neverResetAcrossStage
                              ? "var(--mp-warning)"
                              : r.resetOnStageChange
                              ? "var(--mp-success)"
                              : "var(--mp-warning)",
                          }}
                        >
                          {r.neverResetAcrossStage
                            ? "停赛跨阶段延续（不可豁免）"
                            : r.resetOnStageChange
                            ? "默认跨阶段清零未停赛牌数"
                            : "跨阶段延续"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. 关联活动 */}
          <div className="mp-card space-y-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">
                关联活动（{referencingActivities.length} 个）
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate("/fitness/page/activity");
                }}
                className="text-[11.5px] font-medium hover:underline"
                style={{ color: "var(--mp-primary)" }}
              >
                前往活动管理 →
              </button>
            </div>
            {referencingActivities.length === 0 ? (
              <div className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                暂未被具体活动引用。
              </div>
            ) : (
              <div className="space-y-1">
                {referencingActivities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between rounded border px-2.5 py-1.5 text-[11.5px]"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderColor: "var(--mp-border)",
                    }}
                  >
                    <span className="truncate font-medium">{act.name}</span>
                    <span style={{ color: "var(--mp-text-muted)" }}>
                      {act.subTournaments.length} 个赛事
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 底部操作 */}
        <div
          className="flex items-center justify-between border-t px-5 py-3"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <button
            type="button"
            onClick={() => {
              onDuplicate(item);
              onClose();
            }}
            className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>复制项目</span>
          </button>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="mp-btn-secondary px-4 py-1.5 text-[12px]">
              关闭
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="mp-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-medium"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>编辑项目</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 对人类友好的新建/编辑弹窗：4 区块主干、无冗余评分绑定、必启/可选纪律分级 */
function SportEditorModal({
  open,
  editingItem,
  onClose,
}: {
  open: boolean;
  editingItem: SportLibraryItem | null;
  onClose: () => void;
}) {
  const isSystem = editingItem?.source === "system";
  const [draft, setDraft] = React.useState<ItemDraft>(() => createBlankDraft());
  const [editorResetKey, setEditorResetKey] = React.useState(0);

  React.useEffect(() => {
    if (!open) return;
    const nextDraft = editingItem ? itemToDraft(editingItem) : createBlankDraft();
    setDraft(nextDraft);
    setEditorResetKey((k) => k + 1);
  }, [open, editingItem]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleScene = (sc: SportScene) => {
    setDraft((d) => ({
      ...d,
      applicableScenes: d.applicableScenes.includes(sc)
        ? d.applicableScenes.filter((x) => x !== sc)
        : [...d.applicableScenes, sc],
    }));
  };

  const toggleGender = (g: GenderGroup) => {
    setDraft((d) => ({
      ...d,
      allowedGenders: d.allowedGenders.includes(g)
        ? d.allowedGenders.filter((x) => x !== g)
        : [...d.allowedGenders, g],
    }));
  };

  const togglePlayMode = (pm: PlayMode) => {
    setDraft((d) => {
      const exists = d.supportedPlayModes.includes(pm);
      const next = exists
        ? d.supportedPlayModes.filter((x) => x !== pm)
        : [...d.supportedPlayModes, pm];
      const hasVersus = next.includes("HEAD_TO_HEAD_VS");
      const fallbackVersus =
        d.rules.versus ??
        createDefaultRulesForKind(d.scoringKind, d.sportCategory, d.participantUnit, true).versus;
      return {
        ...d,
        supportedPlayModes: next,
        rules: {
          ...d.rules,
          versus: hasVersus ? fallbackVersus : d.rules.versus,
          disciplineRules:
            d.rules.disciplineRules.length > 0 && hasVersus
              ? d.rules.disciplineRules
              : createDefaultDisciplineRulesForCategory(d.sportCategory, hasVersus),
        },
      };
    });
  };

  const changeCategory = (cat: SportCategory) => {
    setDraft((d) => {
      const hasVersus = d.supportedPlayModes.includes("HEAD_TO_HEAD_VS");
      const nextRules: SportRules = {
        ...d.rules,
        disciplineRules: createDefaultDisciplineRulesForCategory(cat, hasVersus),
      };
      if (!isSystem && d.scoringKind === "SET_SCORE") {
        const defaults = createDefaultRulesForKind("SET_SCORE", cat, d.participantUnit, hasVersus);
        nextRules.setRule = defaults.setRule
          ? {
              ...defaults.setRule,
              ...(d.participantUnit === "TEAM" && d.rules.setRule?.starterCount
                ? {
                    starterCount: d.rules.setRule.starterCount,
                    minStartPlayers: d.rules.setRule.minStartPlayers,
                    allowSubstitution: d.rules.setRule.allowSubstitution,
                  }
                : {}),
            }
          : d.rules.setRule;
        if (nextRules.versus && defaults.versus) {
          nextRules.versus = {
            ...nextRules.versus,
            pointsNote: defaults.versus.pointsNote,
            tieBreakers: defaults.versus.tieBreakers,
            forfeit: {
              ...nextRules.versus.forfeit,
              scoreUnit: defaults.versus.forfeit.scoreUnit,
            },
          };
        }
      }
      return {
        ...d,
        sportCategory: cat,
        rules: nextRules,
      };
    });
  };

  const switchScoringKind = (kind: ScoringKind) => {
    const nextModes: PlayMode[] =
      kind === "METRIC" ? ["INDIVIDUAL_RANKING", "HEAD_TO_HEAD_VS"] : ["HEAD_TO_HEAD_VS"];
    setEditorResetKey((k) => k + 1);
    setDraft((d) => ({
      ...d,
      scoringKind: kind,
      supportedPlayModes: nextModes,
      rules: createDefaultRulesForKind(kind, d.sportCategory, d.participantUnit, true),
    }));
  };

  const switchParticipantUnit = (unit: ParticipantUnit) => {
    setDraft((d) => {
      const nextDuration = d.rules.duration
        ? unit === "TEAM"
          ? {
              ...d.rules.duration,
              starterCount: d.rules.duration.starterCount ?? 5,
              minStartPlayers:
                d.rules.duration.minStartPlayers ?? (d.sportCategory === "篮球" ? 5 : 3),
              allowSubstitution: d.rules.duration.allowSubstitution ?? true,
            }
          : {
              periods: d.rules.duration.periods,
              periodMinutes: d.rules.duration.periodMinutes,
              breakMinutes: d.rules.duration.breakMinutes,
              ...(d.rules.duration.targetScoreCap !== undefined
                ? { targetScoreCap: d.rules.duration.targetScoreCap }
                : {}),
            }
        : undefined;

      const nextSetRule = d.rules.setRule
        ? unit === "TEAM"
          ? {
              ...d.rules.setRule,
              starterCount: d.rules.setRule.starterCount ?? 6,
              minStartPlayers: d.rules.setRule.minStartPlayers ?? 6,
              allowSubstitution: d.rules.setRule.allowSubstitution ?? true,
            }
          : {
              unitLabel: d.rules.setRule.unitLabel,
              bestOfSets: d.rules.setRule.bestOfSets,
              pointsPerSet: d.rules.setRule.pointsPerSet,
              decidingSetPoints: d.rules.setRule.decidingSetPoints,
              winByTwo: d.rules.setRule.winByTwo,
              ...(d.rules.setRule.maxPointsCap !== undefined
                ? { maxPointsCap: d.rules.setRule.maxPointsCap }
                : {}),
              ...(d.rules.setRule.tieBreakAt !== undefined
                ? { tieBreakAt: d.rules.setRule.tieBreakAt }
                : {}),
              ...(d.rules.setRule.tieBreakPoints !== undefined
                ? { tieBreakPoints: d.rules.setRule.tieBreakPoints }
                : {}),
              ...(d.rules.setRule.decidingSetMode !== undefined
                ? { decidingSetMode: d.rules.setRule.decidingSetMode }
                : {}),
            }
        : undefined;

      return {
        ...d,
        participantUnit: unit,
        rules: {
          ...d.rules,
          duration: nextDuration,
          setRule: nextSetRule,
        },
      };
    });
  };

  const switchMetricInputSource = (src: MetricInputSource) => {
    setEditorResetKey((k) => k + 1);
    setDraft((d) => {
      const nextMetric =
        src === "JUDGED"
          ? {
              inputSource: "JUDGED" as const,
              unit: "分",
              precision: 2,
              sortDirection: "DESC" as const,
              maxAttempts: 1,
              judgeConfig: d.rules.metric?.judgeConfig ?? {
                maxScore: 100,
                judgeCount: 5,
                scoreAggregation: "TRIMMED_AVG" as const,
                allowChiefDeduction: true,
              },
            }
          : {
              inputSource: "MEASURED" as const,
              unit: d.rules.metric?.unit && d.rules.metric.unit !== "分" ? d.rules.metric.unit : "次",
              precision: 0,
              sortDirection: "DESC" as const,
              durationSec: 60,
              maxAttempts: 1,
              aggregateMethod: d.rules.metric?.aggregateMethod ?? ("AVG" as const),
            };
      const nextVersus = d.rules.versus
        ? {
            ...d.rules.versus,
            knockoutTieMode:
              src === "JUDGED" ? ("REMATCH" as const) : ("HIGHEST_INDIVIDUAL" as const),
          }
        : undefined;
      return {
        ...d,
        rules: {
          ...d.rules,
          metric: nextMetric,
          versus: nextVersus,
        },
      };
    });
  };

  const handleSave = () => {
    if (!draft.name.trim()) {
      toast.warning("请填写项目名称");
      return;
    }
    if (draft.applicableScenes.length === 0) {
      toast.warning("请至少勾选一个适用场景");
      return;
    }
    if (draft.supportedPlayModes.length === 0) {
      toast.warning("请至少选择一种支持玩法");
      return;
    }
    if (draft.allowedGenders.length === 0) {
      toast.warning("请至少选择一种支持性别");
      return;
    }
    if (
      draft.scoringKind === "METRIC" &&
      draft.rules.metric?.inputSource === "MEASURED" &&
      !draft.rules.metric.unit.trim()
    ) {
      toast.warning("请选择或填写计量单位");
      return;
    }
    if (editingItem) {
      updateSportLibraryItem(editingItem.id, draft);
      toast.success(`已保存「${draft.name}」`);
    } else {
      createCustomSportItem(draft);
      toast.success(`已新建项目「${draft.name}」`);
    }
    onClose();
  };

  const showVersus = draft.supportedPlayModes.includes("HEAD_TO_HEAD_VS");
  const showTeamAgg =
    draft.supportedPlayModes.includes("TEAM_AGG_RANKING") || showVersus;
  const metric = draft.rules.metric;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="mp-card flex max-h-[90vh] w-full max-w-[840px] flex-col overflow-hidden"
        style={{ backgroundColor: "var(--mp-card-bg)", boxShadow: "var(--mp-shadow-md)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <h3 className="text-[16px] font-semibold">
            {editingItem ? `编辑项目 · ${editingItem.name}` : "新建体育项目"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-[12.5px]">
          {!editingItem && (
            <div
              className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2.5"
              style={{
                backgroundColor: "var(--mp-card-subtle)",
                borderColor: "var(--mp-border)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
              <span className="text-[12px] font-medium">快速填入样例：</span>
              {QUICK_FUN_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setEditorResetKey((k) => k + 1);
                    setDraft((d) => ({ ...d, ...p.patch }));
                  }}
                  className="mp-btn-secondary px-2.5 py-1 text-[11.5px]"
                >
                  + {p.label}
                </button>
              ))}
            </div>
          )}

          {/* 1. 基本信息 */}
          <div className="mp-card space-y-3 p-4">
            <div className="text-[13.5px] font-semibold">1. 基本信息</div>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium">项目名称 *</label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="如：羽毛球双打 / 夹球折返跑"
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">项目编码</label>
                <input
                  type="text"
                  disabled={isSystem}
                  value={draft.code}
                  onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value.toUpperCase() }))}
                  className="w-full rounded border px-2.5 py-1.5 font-mono text-[12px] disabled:opacity-60"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">运动大类</label>
                <select
                  disabled={isSystem}
                  value={draft.sportCategory}
                  onChange={(e) => changeCategory(e.target.value as SportCategory)}
                  className="w-full rounded border px-2.5 py-1.5 text-[12px] disabled:opacity-60"
                  style={inputStyle}
                >
                  {SPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-medium">适用场景</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {ALL_SCENES.map((sc) => {
                    const active = draft.applicableScenes.includes(sc.id);
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => toggleScene(sc.id)}
                        className="rounded border py-1.5 text-[11.5px] font-medium"
                        style={
                          active
                            ? {
                                backgroundColor: SCENE_BADGE_STYLE[sc.id].bg,
                                borderColor: SCENE_BADGE_STYLE[sc.id].border,
                                color: SCENE_BADGE_STYLE[sc.id].color,
                              }
                            : {
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                                color: "var(--mp-text-muted)",
                              }
                        }
                      >
                        {sc.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-medium">支持性别</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["MALE", "FEMALE", "MIXED", "OPEN"] as GenderGroup[]).map((g) => {
                    const active = draft.allowedGenders.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGender(g)}
                        className="rounded border py-1.5 text-[11.5px] font-medium"
                        style={
                          active
                            ? {
                                backgroundColor: "var(--mp-primary-soft)",
                                borderColor: "var(--mp-primary-soft-border)",
                                color: "var(--mp-primary)",
                              }
                            : {
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                                color: "var(--mp-text-muted)",
                              }
                        }
                      >
                        {GENDER_LABEL[g]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-medium">计分方式</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["METRIC", "TIMED_SCORE", "SET_SCORE"] as ScoringKind[]).map((k) => {
                    const active = draft.scoringKind === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={isSystem}
                        onClick={() => switchScoringKind(k)}
                        className="rounded border px-2 py-1.5 text-[11.5px] font-medium disabled:opacity-65"
                        style={
                          active
                            ? {
                                backgroundColor: "var(--mp-primary-soft)",
                                borderColor: "var(--mp-primary-soft-border)",
                                color: "var(--mp-primary)",
                              }
                            : {
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                                color: "var(--mp-text-muted)",
                              }
                        }
                      >
                        {SCORING_KIND_LABEL[k]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-medium">参赛主体</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["INDIVIDUAL", "PAIR", "TEAM"] as ParticipantUnit[]).map((u) => {
                    const active = draft.participantUnit === u;
                    return (
                      <button
                        key={u}
                        type="button"
                        disabled={isSystem}
                        onClick={() => switchParticipantUnit(u)}
                        className="rounded border px-2 py-1.5 text-[11.5px] font-medium disabled:opacity-65"
                        style={
                          active
                            ? {
                                backgroundColor: "var(--mp-primary-soft)",
                                borderColor: "var(--mp-primary-soft-border)",
                                color: "var(--mp-primary)",
                              }
                            : {
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                                color: "var(--mp-text-muted)",
                              }
                        }
                      >
                        {PARTICIPANT_UNIT_LABEL[u]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {draft.scoringKind === "METRIC" && (
              <div>
                <label className="mb-1.5 block font-medium">支持玩法</label>
                <div className="grid max-w-md grid-cols-3 gap-1.5">
                  {(["INDIVIDUAL_RANKING", "TEAM_AGG_RANKING", "HEAD_TO_HEAD_VS"] as PlayMode[]).map(
                    (pm) => {
                      const active = draft.supportedPlayModes.includes(pm);
                      return (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => togglePlayMode(pm)}
                          className="rounded border px-2 py-1.5 text-[11.5px] font-medium"
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--mp-primary-soft)",
                                  borderColor: "var(--mp-primary-soft-border)",
                                  color: "var(--mp-primary)",
                                }
                              : {
                                  backgroundColor: "var(--mp-card-bg)",
                                  borderColor: "var(--mp-border)",
                                  color: "var(--mp-text-muted)",
                                }
                          }
                        >
                          {PLAY_MODE_LABEL[pm]}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2/3/4. 复用全参数规则编辑器，与组别「规则微调」1:1 保持完全一致 */}
          <SportRulesEditor
            sportCategory={draft.sportCategory}
            scoringKind={draft.scoringKind}
            participantUnit={draft.participantUnit}
            showTeamAgg={showTeamAgg}
            showVersus={showVersus}
            rules={draft.rules}
            sectionStartIndex={2}
            resetKey={editorResetKey}
            metricInputSourceSlot={
              metric ? (
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-medium">数据采集方式</label>
                  <div className="grid max-w-xs grid-cols-2 gap-1.5">
                    {(["MEASURED", "JUDGED"] as MetricInputSource[]).map((src) => {
                      const active = metric.inputSource === src;
                      return (
                        <button
                          key={src}
                          type="button"
                          disabled={isSystem}
                          onClick={() => switchMetricInputSource(src)}
                          className="rounded border px-2 py-1.5 text-[11.5px] font-medium disabled:opacity-65"
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--mp-primary-soft)",
                                  borderColor: "var(--mp-primary-soft-border)",
                                  color: "var(--mp-primary)",
                                }
                              : {
                                  backgroundColor: "var(--mp-card-bg)",
                                  borderColor: "var(--mp-border)",
                                  color: "var(--mp-text-muted)",
                                }
                          }
                        >
                          {METRIC_INPUT_SOURCE_LABEL[src]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : undefined
            }
            onChange={(nextRules) => setDraft((d) => ({ ...d, rules: nextRules }))}
          />
        </div>

        <div
          className="flex items-center justify-between border-t px-5 py-3"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <button type="button" onClick={onClose} className="mp-btn-secondary px-4 py-1.5 text-[12px]">
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="mp-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-medium"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{editingItem ? "保存修改" : "确认新建"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function FitnessSportLibraryPage() {
  const items = useSportLibrary();
  const activities = useFitnessActivities();

  const [sceneFilter, setSceneFilter] = React.useState<"all" | SportScene>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [keyword, setKeyword] = React.useState("");

  const [detailItemId, setDetailItemId] = React.useState<string | null>(null);
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<SportLibraryItem | null>(null);

  const filteredItems = React.useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      if (sceneFilter !== "all" && !item.applicableScenes.includes(sceneFilter)) return false;
      if (categoryFilter !== "all" && item.sportCategory !== categoryFilter) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.code.toLowerCase().includes(q) &&
        !item.sportCategory.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, sceneFilter, categoryFilter, keyword]);

  const detailItem = detailItemId ? items.find((i) => i.id === detailItemId) : undefined;

  const handleDuplicate = (item: SportLibraryItem) => {
    const copy = duplicateSportItem(item.id);
    if (copy) {
      toast.success(`已复制「${copy.name}」`);
    }
  };

  const handleDelete = (item: SportLibraryItem) => {
    const usedInActs = activities.filter((a) => a.selectedItemIds.includes(item.id));
    if (usedInActs.length > 0) {
      toast.warning(`「${item.name}」正在被 ${usedInActs.length} 个活动使用，请先解除引用或设为停用`);
      return;
    }
    const res = deleteCustomSportItem(item.id);
    if (!res.ok) {
      toast.warning(res.error ?? "删除失败");
      return;
    }
    toast.success(`已删除「${item.name}」`);
  };

  return (
    <div className="space-y-4">
      {/* 头部 */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight">体育项目库</h1>
          <p className="mt-1 text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
            管理校园体育标准项目与默认规则，供赛事、体测、锻炼、考试统一复用。
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setEditorOpen(true);
          }}
          className="mp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-medium"
        >
          <Plus className="h-4 w-4" />
          <span>新建项目</span>
        </button>
      </section>

      {/* 项目列表 */}
      <section className="mp-card overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 pt-3"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: "all", label: "全部", count: items.length },
                ...ALL_SCENES.map((sc) => ({
                  id: sc.id,
                  label: sc.label,
                  count: items.filter((i) => i.applicableScenes.includes(sc.id)).length,
                })),
              ] as const
            ).map((tab) => {
              const active = sceneFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSceneFilter(tab.id)}
                  className="border-b-2 px-3 py-2 text-[12.5px] font-medium transition-colors"
                  style={{
                    borderColor: active ? "var(--mp-primary)" : "transparent",
                    color: active ? "var(--mp-primary)" : "var(--mp-text-secondary)",
                  }}
                >
                  {tab.label}（{tab.count}）
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-md border px-2.5 py-1 text-[12px]"
              style={inputStyle}
            >
              <option value="all">全部大类</option>
              {SPORT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5"
                style={{ color: "var(--mp-text-muted)" }}
              />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索项目名称..."
                className="w-44 rounded-md border py-1 pl-8 pr-2.5 text-[12px]"
                style={inputStyle}
              />
            </div>
            {(sceneFilter !== "all" || categoryFilter !== "all" || keyword) && (
              <button
                type="button"
                onClick={() => {
                  setSceneFilter("all");
                  setCategoryFilter("all");
                  setKeyword("");
                }}
                className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[11.5px]"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Database className="h-8 w-8 opacity-40" style={{ color: "var(--mp-text-muted)" }} />
            <div className="mt-2 text-[13.5px] font-medium">暂无匹配项目</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid var(--mp-border)",
                    color: "var(--mp-text-muted)",
                    backgroundColor: "var(--mp-card-subtle)",
                  }}
                >
                  <th className="px-4 py-2.5 font-medium">项目名称</th>
                  <th className="px-3 py-2.5 font-medium">计分方式</th>
                  <th className="px-3 py-2.5 font-medium">支持玩法</th>
                  <th className="px-3 py-2.5 font-medium">适用场景</th>
                  <th className="px-4 py-2.5 text-right font-medium">状态与操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const enabledRulesCount = item.rules.disciplineRules.filter((r) => r.enabled).length;
                  return (
                    <tr
                      key={item.id}
                      className="border-b transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      style={{
                        borderColor: "var(--mp-border)",
                        opacity: item.enabled ? 1 : 0.6,
                      }}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailItemId(item.id)}
                            className="text-[13.5px] font-semibold hover:underline"
                            style={{ color: "var(--mp-text)" }}
                          >
                            {item.name}
                          </button>
                          <span
                            className="rounded border px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor:
                                item.source === "system"
                                  ? "var(--mp-primary-soft)"
                                  : "var(--mp-purple-soft)",
                              color:
                                item.source === "system" ? "var(--mp-primary)" : "var(--mp-purple)",
                              borderColor:
                                item.source === "system"
                                  ? "var(--mp-primary-soft-border)"
                                  : "var(--mp-purple-border)",
                            }}
                          >
                            {item.source === "system" ? "内置" : "自定义"}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                          {item.sportCategory} · {PARTICIPANT_UNIT_LABEL[item.participantUnit]}
                          {enabledRulesCount > 0 ? ` · 纪律规则 ${enabledRulesCount} 条` : ""}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5">
                        <div className="font-medium">{SCORING_KIND_LABEL[item.scoringKind]}</div>
                        <div className="mt-0.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                          {formatRuleSummary(item)}
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {item.supportedPlayModes.map((pm) => (
                            <span
                              key={pm}
                              className="rounded border px-1.5 py-0.5 text-[10.5px]"
                              style={{
                                backgroundColor: "var(--mp-card-subtle)",
                                borderColor: "var(--mp-border)",
                                color: "var(--mp-text-secondary)",
                              }}
                            >
                              {formatPlayModeLabel(pm, item.participantUnit, item.scoringKind)}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {item.applicableScenes.map((sc) => (
                            <ScenePill key={sc} scene={sc} />
                          ))}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.source === "custom" ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              title="删除"
                              className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[11.5px] text-rose-500"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          ) : (
                            <span
                              title="内置项目不可删除"
                              className="inline-flex items-center px-1 opacity-40"
                            >
                              <Lock className="h-3 w-3" />
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDuplicate(item)}
                            title="复制"
                            className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[11.5px]"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = toggleSportItemEnabled(item.id);
                              if (next) {
                                toast.info(
                                  next.enabled ? `已启用「${next.name}」` : `已停用「${next.name}」`
                                );
                              }
                            }}
                            className="rounded-full border px-2 py-0.5 text-[10.5px] font-medium"
                            style={
                              item.enabled
                                ? {
                                    backgroundColor: "var(--mp-success-soft)",
                                    borderColor: "var(--mp-success-border)",
                                    color: "var(--mp-success)",
                                  }
                                : {
                                    backgroundColor: "var(--mp-card-subtle)",
                                    borderColor: "var(--mp-border)",
                                    color: "var(--mp-text-muted)",
                                  }
                            }
                          >
                            {item.enabled ? "启用" : "停用"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailItemId(item.id)}
                            className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px]"
                          >
                            <Eye className="h-3 w-3" />
                            <span>查看</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setEditorOpen(true);
                            }}
                            className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px]"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>编辑</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <SportDetailDrawer
        item={detailItem}
        onClose={() => setDetailItemId(null)}
        onEdit={(item) => {
          setEditingItem(item);
          setEditorOpen(true);
        }}
        onDuplicate={handleDuplicate}
      />

      <SportEditorModal
        open={editorOpen}
        editingItem={editingItem}
        onClose={() => setEditorOpen(false)}
      />
    </div>
  );
}
