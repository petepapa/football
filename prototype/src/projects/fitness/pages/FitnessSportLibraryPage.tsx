import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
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
import {
  AGGREGATE_METHOD_LABEL,
  ALL_SCENES,
  DECIDING_SET_MODE_LABEL,
  DISCIPLINE_ACTION_LABEL,
  DISCIPLINE_EVENT_LABEL,
  DISCIPLINE_EVENT_UNIT,
  DISCIPLINE_SCOPE_LABEL,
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
  STANDARD_JUDGE_MAX_SCORES,
  STANDARD_METRIC_UNITS,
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
  type AggregateMethod,
  type DecidingSetMode,
  type GenderGroup,
  type JudgeScoreAggregation,
  type KnockoutTieMode,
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
  const disciplineRules = createDefaultDisciplineRulesForCategory(sportCategory, hasVersus);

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
        tieBreakers: DEFAULT_TIE_BREAKERS.map((t) => ({ ...t })),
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
          tieBreakers: [
            { key: "head_to_head", label: "相互战绩", enabled: true },
            { key: "score_for", label: "总得分", enabled: true },
            { key: "draw", label: "抽签", enabled: true },
          ],
          knockoutTieMode: "EXTRA_TIME_ONLY",
          extraPeriods: 1,
          extraPeriodMinutes: 3,
          preExtraBreakMinutes: 1,
          forfeit: {
            winnerScore: 21,
            loserScore: 0,
            scoreUnit: "分",
            keepLargerActual: true,
          },
        },
        disciplineRules: createDefaultDisciplineRulesForCategory("篮球", true),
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
                      {metric.unit === "kg/m²"
                        ? "kg/m² · 1 位小数（国标区间评定）"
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
                  {versus.allowDrawInRegular ? (
                    <strong>
                      胜 {versus.pointsWin} 分 · 平 {versus.pointsDraw} 分 · 负 {versus.pointsLoss} 分
                    </strong>
                  ) : (
                    <strong>
                      胜 {versus.pointsWin} 分 · 负 {versus.pointsLoss} 分（无平局）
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
                </div>

                {item.scoringKind !== "SET_SCORE" && (
                  <div>
                    淘汰赛平局决胜：
                    <strong>{KNOCKOUT_TIE_LABEL[versus.knockoutTieMode]}</strong>
                    {versus.knockoutTieMode === "PENALTIES" && versus.penaltyRounds
                      ? `（基础 ${versus.penaltyRounds} 轮）`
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
                            backgroundColor: r.resetOnStageChange
                              ? "var(--mp-success-soft)"
                              : "var(--mp-warning-soft)",
                            borderColor: r.resetOnStageChange
                              ? "var(--mp-success-border)"
                              : "var(--mp-warning-border)",
                            color: r.resetOnStageChange ? "var(--mp-success)" : "var(--mp-warning)",
                          }}
                        >
                          {r.resetOnStageChange ? "跨阶段清零" : "跨阶段延续"}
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
  const [customJudgeMaxMode, setCustomJudgeMaxMode] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const nextDraft = editingItem ? itemToDraft(editingItem) : createBlankDraft();
    setDraft(nextDraft);
    const maxScore = nextDraft.rules.metric?.judgeConfig?.maxScore;
    setCustomJudgeMaxMode(
      Boolean(maxScore !== undefined && !STANDARD_JUDGE_MAX_SCORES.some((s) => s.value === maxScore))
    );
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
    setCustomJudgeMaxMode(false);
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
    setCustomJudgeMaxMode(false);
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

  const moveTieBreaker = (idx: number, dir: -1 | 1) => {
    const list = [...(draft.rules.versus?.tieBreakers ?? [])];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[idx];
    list[idx] = list[target];
    list[target] = temp;
    setDraft((d) => ({
      ...d,
      rules: {
        ...d.rules,
        versus: d.rules.versus ? { ...d.rules.versus, tieBreakers: list } : undefined,
      },
    }));
  };

  const toggleTieBreaker = (idx: number) => {
    const list = [...(draft.rules.versus?.tieBreakers ?? [])];
    list[idx] = { ...list[idx], enabled: !list[idx].enabled };
    setDraft((d) => ({
      ...d,
      rules: {
        ...d.rules,
        versus: d.rules.versus ? { ...d.rules.versus, tieBreakers: list } : undefined,
      },
    }));
  };

  const updateDisciplineRule = (
    id: string,
    patch: Partial<SportRules["disciplineRules"][number]>
  ) => {
    setDraft((d) => ({
      ...d,
      rules: {
        ...d.rules,
        disciplineRules: d.rules.disciplineRules.map((r) =>
          r.id === id ? { ...r, ...patch } : r
        ),
      },
    }));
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
  const versus = draft.rules.versus;
  const metric = draft.rules.metric;
  const duration = draft.rules.duration;
  const setRule = draft.rules.setRule;
  const autoTool = resolveSystemCaptureTool(
    draft.sportCategory,
    draft.scoringKind,
    draft.rules.metric?.inputSource
  );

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
                    setCustomJudgeMaxMode(false);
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

          {/* 2. 比赛与计分参数（由计分方式 × 参赛主体驱动） */}
          <div className="mp-card space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13.5px] font-semibold">2. 比赛与计分参数</span>
              <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                系统自动匹配录入工具：<strong>{autoTool.name}</strong>
              </span>
            </div>

            {metric && (
              <div className="space-y-3">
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

                {metric.inputSource === "JUDGED" && metric.judgeConfig ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11.5px]">满分分制</label>
                        <div className="space-y-1.5">
                          <select
                            value={
                              customJudgeMaxMode ? "__CUSTOM__" : String(metric.judgeConfig.maxScore)
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "__CUSTOM__") {
                                setCustomJudgeMaxMode(true);
                                return;
                              }
                              const num = Number(val);
                              const std = STANDARD_JUDGE_MAX_SCORES.find((s) => s.value === num);
                              setCustomJudgeMaxMode(false);
                              setDraft((d) => ({
                                ...d,
                                rules: {
                                  ...d.rules,
                                  metric: {
                                    ...metric,
                                    precision: std ? std.defaultPrecision : metric.precision,
                                    judgeConfig: {
                                      ...metric.judgeConfig!,
                                      maxScore: num,
                                    },
                                  },
                                },
                              }));
                            }}
                            className="w-full rounded border px-2 py-1.5 text-[12px]"
                            style={inputStyle}
                          >
                            {STANDARD_JUDGE_MAX_SCORES.map((s) => (
                              <option key={s.value} value={String(s.value)}>
                                {s.label}
                              </option>
                            ))}
                            <option value="__CUSTOM__">自定义分制...</option>
                          </select>
                          {customJudgeMaxMode && (
                            <input
                              type="number"
                              min={1}
                              max={500}
                              value={metric.judgeConfig.maxScore}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  rules: {
                                    ...d.rules,
                                    metric: {
                                      ...metric,
                                      judgeConfig: {
                                        ...metric.judgeConfig!,
                                        maxScore: Math.max(1, Number(e.target.value) || 100),
                                      },
                                    },
                                  },
                                }))
                              }
                              placeholder="输入满分分值"
                              className="w-full rounded border px-2.5 py-1 text-[12px]"
                              style={inputStyle}
                            />
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">数据精度</label>
                        <select
                          value={metric.precision}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: { ...metric, precision: Number(e.target.value) || 0 },
                              },
                            }))
                          }
                          className="w-full rounded border px-2 py-1.5 text-[12px]"
                          style={inputStyle}
                        >
                          <option value={0}>整数（如 92 分）</option>
                          <option value={1}>1 位小数（如 92.5 分）</option>
                          <option value={2}>2 位小数（如 9.45 分 / 92.45 分）</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">默认评委数</label>
                        <input
                          type="number"
                          min={1}
                          max={15}
                          value={metric.judgeConfig.judgeCount}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: {
                                  ...metric,
                                  judgeConfig: {
                                    ...metric.judgeConfig!,
                                    judgeCount: Math.max(1, Number(e.target.value) || 5),
                                  },
                                },
                              },
                            }))
                          }
                          className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11.5px]">合分算法</label>
                        <select
                          value={metric.judgeConfig.scoreAggregation}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: {
                                  ...metric,
                                  judgeConfig: {
                                    ...metric.judgeConfig!,
                                    scoreAggregation: e.target.value as JudgeScoreAggregation,
                                  },
                                },
                              },
                            }))
                          }
                          className="w-full rounded border px-2 py-1.5 text-[12px]"
                          style={inputStyle}
                        >
                          <option value="TRIMMED_AVG">去最高去最低取均分</option>
                          <option value="SIMPLE_AVG">全体评委直接平均</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">裁判长扣分</label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: {
                                  ...metric,
                                  judgeConfig: {
                                    ...metric.judgeConfig!,
                                    allowChiefDeduction: !metric.judgeConfig!.allowChiefDeduction,
                                  },
                                },
                              },
                            }))
                          }
                          className="w-full rounded border py-1.5 text-[12px] font-medium"
                          style={inputStyle}
                        >
                          {metric.judgeConfig.allowChiefDeduction ? "允许" : "关闭"}
                        </button>
                      </div>
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      具体评分细则（如动作/编排/表现力等子项）在具体办赛设项中按需配置，不配则默认评委直接打总分。
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-[11.5px]">计量单位</label>
                        {(() => {
                          const isStandardUnit = STANDARD_METRIC_UNITS.some(
                            (u) => u.unit === metric.unit
                          );
                          return (
                            <div className="space-y-1.5">
                              <select
                                value={isStandardUnit ? metric.unit : "__CUSTOM__"}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === "__CUSTOM__") {
                                    setDraft((d) => ({
                                      ...d,
                                      rules: {
                                        ...d.rules,
                                        metric: {
                                          ...metric,
                                          unit: "",
                                          precision: 0,
                                          sortDirection: "DESC",
                                        },
                                      },
                                    }));
                                    return;
                                  }
                                  const std = STANDARD_METRIC_UNITS.find((u) => u.unit === val);
                                  setDraft((d) => ({
                                    ...d,
                                    rules: {
                                      ...d.rules,
                                      metric: {
                                        ...metric,
                                        unit: val,
                                        precision: std ? std.defaultPrecision : metric.precision,
                                        sortDirection: std
                                          ? std.defaultDirection
                                          : metric.sortDirection,
                                      },
                                    },
                                  }));
                                }}
                                className="w-full rounded border px-2 py-1.5 text-[12px]"
                                style={inputStyle}
                              >
                                {STANDARD_METRIC_UNITS.map((u) => (
                                  <option key={u.unit} value={u.unit}>
                                    {u.label}
                                  </option>
                                ))}
                                <option value="__CUSTOM__">自定义单位...</option>
                              </select>
                              {!isStandardUnit && (
                                <input
                                  type="text"
                                  value={metric.unit}
                                  onChange={(e) =>
                                    setDraft((d) => ({
                                      ...d,
                                      rules: {
                                        ...d.rules,
                                        metric: { ...metric, unit: e.target.value },
                                      },
                                    }))
                                  }
                                  placeholder="输入自定义单位（如：环）"
                                  className="w-full rounded border px-2.5 py-1 text-[12px]"
                                  style={inputStyle}
                                />
                              )}
                            </div>
                          );
                        })()}
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">数据精度</label>
                        <select
                          value={metric.precision}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: { ...metric, precision: Number(e.target.value) || 0 },
                              },
                            }))
                          }
                          className="w-full rounded border px-2 py-1.5 text-[12px]"
                          style={inputStyle}
                        >
                          <option value={0}>整数（如 145 次）</option>
                          <option value={1}>1 位小数（如 8.5 秒 / 12.5 厘米）</option>
                          <option value={2}>2 位小数（如 12.35 秒 / 3.48 米）</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">胜负方向</label>
                        <select
                          value={metric.sortDirection}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: { ...metric, sortDirection: e.target.value as "ASC" | "DESC" },
                              },
                            }))
                          }
                          className="w-full rounded border px-2 py-1.5 text-[12px]"
                          style={inputStyle}
                        >
                          <option value="DESC">越大越优</option>
                          <option value="ASC">越小越优</option>
                        </select>
                      </div>
                      {showTeamAgg && (
                        <div>
                          <label className="mb-1 block text-[11.5px]">团体聚合方式</label>
                          <select
                            value={metric.aggregateMethod ?? "AVG"}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                rules: {
                                  ...d.rules,
                                  metric: {
                                    ...metric,
                                    aggregateMethod: e.target.value as AggregateMethod,
                                  },
                                },
                              }))
                            }
                            className="w-full rounded border px-2 py-1.5 text-[12px]"
                            style={inputStyle}
                          >
                            <option value="AVG">平均分</option>
                            <option value="SUM">累计总和</option>
                          </select>
                        </div>
                      )}
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11.5px]">默认限时（秒，选填）</label>
                        <input
                          type="number"
                          min={5}
                          max={3600}
                          placeholder="不限时"
                          value={metric.durationSec ?? ""}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: {
                                  ...metric,
                                  durationSec: raw ? Math.max(5, Number(raw) || 60) : undefined,
                                },
                              },
                            }));
                          }}
                          className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">默认试测次数</label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={metric.maxAttempts}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                metric: {
                                  ...metric,
                                  maxAttempts: Math.max(1, Number(e.target.value) || 1),
                                },
                              },
                            }))
                          }
                          className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                          style={inputStyle}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {duration && (
              <div className="space-y-3">
                <div className="grid gap-3 md:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11.5px]">常规节数</label>
                    <input
                      type="number"
                      min={1}
                      max={4}
                      value={duration.periods}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            duration: { ...duration, periods: Number(e.target.value) || 2 },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px]">每节分钟</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={duration.periodMinutes}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            duration: { ...duration, periodMinutes: Number(e.target.value) || 15 },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px]">节间休息(分)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={duration.breakMinutes}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            duration: { ...duration, breakMinutes: Number(e.target.value) || 0 },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px]">提前结束目标分（选填）</label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      placeholder="按时间结束"
                      value={duration.targetScoreCap ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            duration: {
                              ...duration,
                              targetScoreCap: raw ? Math.max(1, Number(raw) || 21) : undefined,
                            },
                          },
                        }));
                      }}
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                </div>
                {draft.participantUnit === "TEAM" && (
                  <div className="grid gap-3 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11.5px]">首发人数</label>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={duration.starterCount ?? 5}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              duration: { ...duration, starterCount: Number(e.target.value) || 5 },
                            },
                          }))
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px]">最低开赛人数</label>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={duration.minStartPlayers ?? 3}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              duration: {
                                ...duration,
                                minStartPlayers: Number(e.target.value) || 3,
                              },
                            },
                          }))
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px]">允许替补</label>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              duration: {
                                ...duration,
                                allowSubstitution: !duration.allowSubstitution,
                              },
                            },
                          }))
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px] font-medium"
                        style={inputStyle}
                      >
                        {duration.allowSubstitution ? "允许（有替补席）" : "无替补"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {setRule &&
              (setRule.unitLabel === "盘" ? (
                <div className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[11.5px]">赛制盘数</label>
                      <select
                        value={setRule.bestOfSets}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              setRule: { ...setRule, bestOfSets: Number(e.target.value) },
                            },
                          }))
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      >
                        <option value={1}>1 盘</option>
                        <option value={3}>3 盘 2 胜</option>
                        <option value={5}>5 盘 3 胜</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px]">每盘局数</label>
                      <select
                        value={setRule.pointsPerSet}
                        onChange={(e) => {
                          const games = Number(e.target.value);
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              setRule: {
                                ...setRule,
                                pointsPerSet: games,
                                decidingSetPoints: games,
                                tieBreakAt: games,
                              },
                            },
                          }));
                        }}
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      >
                        <option value={6}>6 局（标准盘）</option>
                        <option value={4}>4 局（校园短盘）</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px]">平局进抢七</label>
                      <input
                        type="number"
                        min={3}
                        max={8}
                        value={setRule.tieBreakAt ?? setRule.pointsPerSet}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              setRule: {
                                ...setRule,
                                tieBreakAt: Math.max(3, Number(e.target.value) || 6),
                              },
                            },
                          }))
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px]">抢七目标分</label>
                      <input
                        type="number"
                        min={5}
                        max={15}
                        value={setRule.tieBreakPoints ?? 7}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              setRule: {
                                ...setRule,
                                tieBreakPoints: Math.max(5, Number(e.target.value) || 7),
                              },
                            },
                          }))
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <div
                    className={`grid gap-3 ${
                      draft.participantUnit === "TEAM" ? "md:grid-cols-5" : "md:grid-cols-2"
                    }`}
                  >
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-[11.5px]">决胜盘规则</label>
                      <select
                        value={setRule.decidingSetMode ?? "SUPER_TIEBREAK_10"}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              setRule: {
                                ...setRule,
                                decidingSetMode: e.target.value as DecidingSetMode,
                              },
                            },
                          }))
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      >
                        {(Object.keys(DECIDING_SET_MODE_LABEL) as DecidingSetMode[]).map((m) => (
                          <option key={m} value={m}>
                            {DECIDING_SET_MODE_LABEL[m]}
                          </option>
                        ))}
                      </select>
                    </div>
                    {draft.participantUnit === "TEAM" && (
                      <>
                        <div>
                          <label className="mb-1 block text-[11.5px]">场上人数</label>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={setRule.starterCount ?? 4}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                rules: {
                                  ...d.rules,
                                  setRule: { ...setRule, starterCount: Number(e.target.value) || 4 },
                                },
                              }))
                            }
                            className="w-full rounded border px-2 py-1.5 text-[12px]"
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11.5px]">最低开赛人数</label>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={setRule.minStartPlayers ?? 2}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                rules: {
                                  ...d.rules,
                                  setRule: {
                                    ...setRule,
                                    minStartPlayers: Number(e.target.value) || 2,
                                  },
                                },
                              }))
                            }
                            className="w-full rounded border px-2 py-1.5 text-[12px]"
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11.5px]">允许替补</label>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                rules: {
                                  ...d.rules,
                                  setRule: {
                                    ...setRule,
                                    allowSubstitution: !setRule.allowSubstitution,
                                  },
                                },
                              }))
                            }
                            className="w-full rounded border px-2 py-1.5 text-[12px] font-medium"
                            style={inputStyle}
                          >
                            {setRule.allowSubstitution ? "允许（有替补席）" : "无替补"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                    单局内 0/15/30/40、发球权及无占先（No-Ad）过程由「网球盘局执裁录入工具」承载。
                  </div>
                </div>
              ) : (
                <div
                  className={`grid gap-3 ${
                    draft.participantUnit === "TEAM"
                      ? setRule.winByTwo
                        ? "md:grid-cols-7"
                        : "md:grid-cols-6"
                      : setRule.winByTwo
                        ? "md:grid-cols-5"
                        : "md:grid-cols-4"
                  }`}
                >
                  <div>
                    <label className="mb-1 block text-[11.5px]">赛制局数</label>
                    <select
                      value={setRule.bestOfSets}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            setRule: { ...setRule, bestOfSets: Number(e.target.value) },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={inputStyle}
                    >
                      <option value={1}>1 局</option>
                      <option value={3}>3 局 2 胜</option>
                      <option value={5}>5 局 3 胜</option>
                      <option value={7}>7 局 4 胜</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px]">常规局分</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={setRule.pointsPerSet}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            setRule: { ...setRule, pointsPerSet: Number(e.target.value) || 1 },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px]">决胜局分</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={setRule.decidingSetPoints}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            setRule: {
                              ...setRule,
                              decidingSetPoints: Number(e.target.value) || 1,
                            },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px]">须领先 2 分</label>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            setRule: { ...setRule, winByTwo: !setRule.winByTwo },
                          },
                        }))
                      }
                      className="w-full rounded border py-1.5 text-[12px] font-medium"
                      style={inputStyle}
                    >
                      {setRule.winByTwo ? "是" : "否"}
                    </button>
                  </div>
                  {setRule.winByTwo && (
                    <div>
                      <label className="mb-1 block text-[11.5px]">封顶上限（选填）</label>
                      <input
                        type="number"
                        min={15}
                        max={60}
                        placeholder="无上限"
                        value={setRule.maxPointsCap ?? ""}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          setDraft((d) => ({
                            ...d,
                            rules: {
                              ...d.rules,
                              setRule: {
                                ...setRule,
                                maxPointsCap: raw ? Math.max(15, Number(raw) || 30) : undefined,
                              },
                            },
                          }));
                        }}
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={inputStyle}
                      />
                    </div>
                  )}
                  {draft.participantUnit === "TEAM" && (
                    <>
                      <div>
                        <label className="mb-1 block text-[11.5px]">场上人数</label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={setRule.starterCount ?? 6}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                setRule: { ...setRule, starterCount: Number(e.target.value) || 6 },
                              },
                            }))
                          }
                          className="w-full rounded border px-2 py-1.5 text-[12px]"
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">最低开赛人数</label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={setRule.minStartPlayers ?? 6}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                setRule: {
                                  ...setRule,
                                  minStartPlayers: Number(e.target.value) || 6,
                                },
                              },
                            }))
                          }
                          className="w-full rounded border px-2 py-1.5 text-[12px]"
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px]">允许替补</label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                setRule: {
                                  ...setRule,
                                  allowSubstitution: !setRule.allowSubstitution,
                                },
                              },
                            }))
                          }
                          className="w-full rounded border px-2 py-1.5 text-[12px] font-medium"
                          style={inputStyle}
                        >
                          {setRule.allowSubstitution ? "允许（有替补席）" : "无替补"}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
          </div>

          {/* 3. 赛制与弃权规则（由玩法 × 计分方式驱动） */}
          {showVersus && versus && (
            <div className="mp-card space-y-3.5 p-4">
              <div className="text-[13.5px] font-semibold">3. 赛制与弃权规则</div>

              <div
                className={`grid gap-3 ${
                  draft.scoringKind === "SET_SCORE" ? "md:grid-cols-2" : "md:grid-cols-4"
                }`}
              >
                {draft.scoringKind !== "SET_SCORE" && (
                  <div>
                    <label className="mb-1 block text-[11.5px]">常规赛允许平局</label>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            versus: {
                              ...versus,
                              allowDrawInRegular: !versus.allowDrawInRegular,
                            },
                          },
                        }))
                      }
                      className="w-full rounded border px-2.5 py-1.5 text-[12px] font-medium"
                      style={inputStyle}
                    >
                      {versus.allowDrawInRegular ? "允许平局" : "必须分出胜负"}
                    </button>
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-[11.5px]">胜场积分</label>
                  <input
                    type="number"
                    value={versus.pointsWin}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        rules: {
                          ...d.rules,
                          versus: { ...versus, pointsWin: Number(e.target.value) || 0 },
                        },
                      }))
                    }
                    className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                    style={inputStyle}
                  />
                </div>
                {draft.scoringKind !== "SET_SCORE" && versus.allowDrawInRegular && (
                  <div>
                    <label className="mb-1 block text-[11.5px]">平局积分</label>
                    <input
                      type="number"
                      value={versus.pointsDraw}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            versus: { ...versus, pointsDraw: Number(e.target.value) || 0 },
                          },
                        }))
                      }
                      className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-[11.5px]">负场积分</label>
                  <input
                    type="number"
                    value={versus.pointsLoss}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        rules: {
                          ...d.rules,
                          versus: { ...versus, pointsLoss: Number(e.target.value) || 0 },
                        },
                      }))
                    }
                    className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11.5px] font-medium">
                  循环赛同分排序优先级
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {versus.tieBreakers.map((tb, idx) => (
                    <div
                      key={tb.key}
                      className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11.5px]"
                      style={{
                        backgroundColor: tb.enabled ? "var(--mp-primary-soft)" : "var(--mp-card-subtle)",
                        borderColor: tb.enabled ? "var(--mp-primary-soft-border)" : "var(--mp-border)",
                        opacity: tb.enabled ? 1 : 0.6,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleTieBreaker(idx)}
                        className="font-medium"
                      >
                        {tb.enabled ? "✓ " : ""}
                        {tb.label}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveTieBreaker(idx, -1)}
                        className="rounded p-0.5 hover:bg-black/5 disabled:opacity-30"
                        title="上移"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === versus.tieBreakers.length - 1}
                        onClick={() => moveTieBreaker(idx, 1)}
                        className="rounded p-0.5 hover:bg-black/5 disabled:opacity-30"
                        title="下移"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {draft.scoringKind !== "SET_SCORE" && (
                <div className="grid gap-3 md:grid-cols-4">
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-[11.5px]">淘汰赛平局决胜</label>
                    <select
                      value={versus.knockoutTieMode}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            versus: {
                              ...versus,
                              knockoutTieMode: e.target.value as KnockoutTieMode,
                            },
                          },
                        }))
                      }
                      className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                      style={inputStyle}
                    >
                      {draft.scoringKind === "TIMED_SCORE" ? (
                        <>
                          <option value="PENALTIES">直接点球决胜</option>
                          <option value="EXTRA_TIME_THEN_PENALTIES">先加时再点球</option>
                          <option value="EXTRA_TIME_ONLY">加时赛直至分胜负</option>
                        </>
                      ) : metric?.inputSource === "JUDGED" ? (
                        <option value="REMATCH">加赛一轮决胜</option>
                      ) : (
                        <>
                          <option value="HIGHEST_INDIVIDUAL">比较单人最高成绩</option>
                          <option value="REMATCH">加赛一轮决胜</option>
                        </>
                      )}
                    </select>
                  </div>

                  {draft.scoringKind === "TIMED_SCORE" &&
                    (versus.knockoutTieMode === "PENALTIES" ||
                      versus.knockoutTieMode === "EXTRA_TIME_THEN_PENALTIES") && (
                      <div>
                        <label className="mb-1 block text-[11.5px]">点球基础轮数</label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={versus.penaltyRounds ?? 3}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              rules: {
                                ...d.rules,
                                versus: { ...versus, penaltyRounds: Number(e.target.value) || 3 },
                              },
                            }))
                          }
                          className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                          style={inputStyle}
                        />
                      </div>
                    )}

                  {draft.scoringKind === "TIMED_SCORE" &&
                    (versus.knockoutTieMode === "EXTRA_TIME_THEN_PENALTIES" ||
                      versus.knockoutTieMode === "EXTRA_TIME_ONLY") && (
                      <div>
                        <label className="mb-1 block text-[11.5px]">加时赛（节 × 分）</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={4}
                            value={versus.extraPeriods ?? 2}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                rules: {
                                  ...d.rules,
                                  versus: {
                                    ...versus,
                                    extraPeriods: Number(e.target.value) || 2,
                                  },
                                },
                              }))
                            }
                            className="w-14 rounded border px-2 py-1.5 text-center text-[12px]"
                            style={inputStyle}
                          />
                          <span>×</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={versus.extraPeriodMinutes ?? 5}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                rules: {
                                  ...d.rules,
                                  versus: {
                                    ...versus,
                                    extraPeriodMinutes: Number(e.target.value) || 5,
                                  },
                                },
                              }))
                            }
                            className="w-14 rounded border px-2 py-1.5 text-center text-[12px]"
                            style={inputStyle}
                          />
                        </div>
                      </div>
                    )}
                </div>
              )}

              <div
                className="space-y-2 rounded-md border p-3"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderColor: "var(--mp-border)",
                }}
              >
                <div className="text-[12px] font-medium">弃权判罚规则</div>
                <div className="grid gap-2.5 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px]">胜方判罚得分</label>
                    <input
                      type="number"
                      min={0}
                      value={versus.forfeit.winnerScore}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            versus: {
                              ...versus,
                              forfeit: {
                                ...versus.forfeit,
                                winnerScore: Number(e.target.value) || 0,
                              },
                            },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px]">负方判罚得分</label>
                    <input
                      type="number"
                      min={0}
                      value={versus.forfeit.loserScore}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            versus: {
                              ...versus,
                              forfeit: {
                                ...versus.forfeit,
                                loserScore: Number(e.target.value) || 0,
                              },
                            },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px]">计分单位</label>
                    <input
                      type="text"
                      value={versus.forfeit.scoreUnit}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            versus: {
                              ...versus,
                              forfeit: { ...versus.forfeit, scoreUnit: e.target.value },
                            },
                          },
                        }))
                      }
                      className="w-full rounded border px-2 py-1 text-[12px]"
                      style={inputStyle}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[12px]">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={versus.forfeit.keepLargerActual}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          rules: {
                            ...d.rules,
                            versus: {
                              ...versus,
                              forfeit: { ...versus.forfeit, keepLargerActual: e.target.checked },
                            },
                          },
                        }))
                      }
                      className="accent-[var(--mp-primary)]"
                    />
                    <span>实际分差更大时以实际比分为准</span>
                  </label>
                  <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                    已录入个人数据默认保留（平台统一口径）
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 4. 仅由「运动大项 × 对阵」决定的纪律规则（单场基础必启，跨场累计可开关+跨阶段清零） */}
          {draft.rules.disciplineRules.length > 0 && (
            <div className="mp-card space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13.5px] font-semibold">
                  4. 纪律与犯规规则（按「{draft.sportCategory}」自动适配）
                </span>
              </div>
              <div className="space-y-2">
                {draft.rules.disciplineRules.map((r) => (
                  <div
                    key={r.id}
                    className="space-y-2 rounded-md border p-3 text-[12px]"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderColor: "var(--mp-border)",
                      opacity: r.enabled ? 1 : 0.6,
                    }}
                  >
                    <div className="grid items-center gap-2 md:grid-cols-[minmax(0,1fr)_136px_220px]">
                      <div className="flex items-center gap-2 font-medium">
                        <span
                          className="flex w-5 shrink-0 items-center justify-center"
                          title={r.required ? "单场/单节基础规则必启，不可关闭" : undefined}
                        >
                          {r.required ? (
                            <Lock
                              className="h-3.5 w-3.5"
                              style={{ color: "var(--mp-primary)" }}
                            />
                          ) : (
                            <input
                              type="checkbox"
                              checked={r.enabled}
                              onChange={(e) =>
                                updateDisciplineRule(r.id, { enabled: e.target.checked })
                              }
                              className="cursor-pointer accent-[var(--mp-primary)]"
                            />
                          )}
                        </span>
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 text-[10.5px]"
                          style={{
                            backgroundColor:
                              r.scope === "TOURNAMENT"
                                ? "var(--mp-warning-soft)"
                                : "var(--mp-primary-soft)",
                            color: r.scope === "TOURNAMENT" ? "var(--mp-warning)" : "var(--mp-primary)",
                          }}
                        >
                          {DISCIPLINE_SCOPE_LABEL[r.scope]}
                        </span>
                        <span className="truncate">{DISCIPLINE_EVENT_LABEL[r.eventCode]}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span>满</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          disabled={!r.enabled}
                          value={r.threshold}
                          onChange={(e) =>
                            updateDisciplineRule(r.id, {
                              threshold: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-14 rounded border px-1.5 py-0.5 text-center font-mono text-[12px]"
                          style={inputStyle}
                        />
                        <span>{DISCIPLINE_EVENT_UNIT[r.eventCode]} →</span>
                      </div>

                      <div className="flex items-center">
                        {r.actionCode === "SUSPEND_MATCHES" ||
                        r.actionCode === "TEAM_BONUS_FT" ||
                        r.actionCode === "POINT_PENALTY" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span>
                              {r.actionCode === "SUSPEND_MATCHES"
                                ? "停赛"
                                : r.actionCode === "TEAM_BONUS_FT"
                                  ? "对手罚球"
                                  : "判失"}
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              disabled={!r.enabled}
                              value={r.actionValue}
                              onChange={(e) =>
                                updateDisciplineRule(r.id, {
                                  actionValue: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="w-12 rounded border px-1.5 py-0.5 text-center font-mono text-[12px]"
                              style={inputStyle}
                            />
                            <span>
                              {r.actionCode === "SUSPEND_MATCHES"
                                ? "场"
                                : r.actionCode === "TEAM_BONUS_FT"
                                  ? "次"
                                  : "分并换发球"}
                            </span>
                          </div>
                        ) : (
                          <strong>{DISCIPLINE_ACTION_LABEL[r.actionCode]}</strong>
                        )}
                      </div>
                    </div>

                    {(r.scope === "TOURNAMENT" || r.excludeFromCumulative !== undefined) && (
                      <div className="flex flex-wrap gap-4 pl-7 text-[11.5px]">
                        {r.scope === "TOURNAMENT" && (
                          <label className="inline-flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              disabled={!r.enabled}
                              checked={Boolean(r.resetOnStageChange)}
                              onChange={(e) =>
                                updateDisciplineRule(r.id, {
                                  resetOnStageChange: e.target.checked,
                                })
                              }
                              className="accent-[var(--mp-primary)]"
                            />
                            <span>进入下一阶段时自动清零</span>
                          </label>
                        )}
                        {r.excludeFromCumulative !== undefined && (
                          <label className="inline-flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              disabled={!r.enabled}
                              checked={Boolean(r.excludeFromCumulative)}
                              onChange={(e) =>
                                updateDisciplineRule(r.id, {
                                  excludeFromCumulative: e.target.checked,
                                })
                              }
                              className="accent-[var(--mp-primary)]"
                            />
                            <span>两黄变一红不重复计入跨场累计黄牌</span>
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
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
