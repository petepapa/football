import * as React from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Lock } from "lucide-react";
import {
  DECIDING_SET_MODE_LABEL,
  DEFAULT_FAIR_PLAY_WEIGHTS,
  DISCIPLINE_ACTION_LABEL,
  DISCIPLINE_EVENT_LABEL,
  DISCIPLINE_EVENT_UNIT,
  DISCIPLINE_SCOPE_LABEL,
  STANDARD_JUDGE_MAX_SCORES,
  STANDARD_METRIC_UNITS,
  resolveSystemCaptureTool,
  type AggregateMethod,
  type DecidingSetMode,
  type HeadToHeadMode,
  type JudgeScoreAggregation,
  type KnockoutTieMode,
  type MetricAttemptRule,
  type MetricSortDirection,
  type ParticipantUnit,
  type PointsMode,
  type ScoringKind,
  type SportCategory,
  type SportRules,
  type TieRankMode,
} from "../sportLibraryStore";

const fieldStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border)",
  color: "var(--mp-text)",
};

export interface SportRulesEditorProps {
  sportCategory: SportCategory;
  scoringKind: ScoringKind;
  participantUnit: ParticipantUnit;
  showTeamAgg: boolean;
  showVersus: boolean;
  rules: SportRules;
  onChange: (next: SportRules) => void;
  /** 区块起始编号（项目库弹窗紧跟「1. 基本信息」传 2；组别微调弹窗默认 1） */
  sectionStartIndex?: number;
  /** 测数据类项目的数据采集方式切换槽位（供项目库弹窗传参） */
  metricInputSourceSlot?: React.ReactNode;
  /** 外部重置版本号（如点击「恢复默认」时递增，以同步重设本地 UI 临时状态） */
  resetKey?: number;
}

/**
 * 项目规则全参数编辑器（与项目库 1:1 对齐：比赛与计分参数、赛制与弃权规则、纪律与犯规规则 + 折叠进阶区）
 */
export function SportRulesEditor({
  sportCategory,
  scoringKind,
  participantUnit,
  showTeamAgg,
  showVersus,
  rules,
  onChange,
  sectionStartIndex = 1,
  metricInputSourceSlot,
  resetKey = 0,
}: SportRulesEditorProps) {
  const [customJudgeMaxMode, setCustomJudgeMaxMode] = React.useState<boolean>(() => {
    const maxScore = rules.metric?.judgeConfig?.maxScore;
    return Boolean(
      maxScore !== undefined && !STANDARD_JUDGE_MAX_SCORES.some((s) => s.value === maxScore)
    );
  });
  const [advancedOpen, setAdvancedOpen] = React.useState(false);

  React.useEffect(() => {
    const maxScore = rules.metric?.judgeConfig?.maxScore;
    setCustomJudgeMaxMode(
      Boolean(maxScore !== undefined && !STANDARD_JUDGE_MAX_SCORES.some((s) => s.value === maxScore))
    );
    setAdvancedOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const metric = rules.metric;
  const duration = rules.duration;
  const setRule = rules.setRule;
  const versus = rules.versus;
  const autoTool = resolveSystemCaptureTool(
    sportCategory,
    scoringKind,
    rules.metric?.inputSource
  );

  const moveTieBreaker = (idx: number, dir: -1 | 1) => {
    if (!versus) return;
    const list = [...versus.tieBreakers];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[idx];
    list[idx] = list[target];
    list[target] = temp;
    onChange({
      ...rules,
      versus: { ...versus, tieBreakers: list },
    });
  };

  const toggleTieBreaker = (idx: number) => {
    if (!versus) return;
    const list = [...versus.tieBreakers];
    list[idx] = { ...list[idx], enabled: !list[idx].enabled };
    onChange({
      ...rules,
      versus: { ...versus, tieBreakers: list },
    });
  };

  const updateDisciplineRule = (
    id: string,
    patch: Partial<SportRules["disciplineRules"][number]>
  ) => {
    onChange({
      ...rules,
      disciplineRules: rules.disciplineRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const hasHeadToHeadEnabled = Boolean(
    showVersus && versus?.tieBreakers.some((t) => t.key === "head_to_head" && t.enabled)
  );
  const hasFairPlayEnabled = Boolean(
    showVersus && versus?.tieBreakers.some((t) => t.key === "fair_play" && t.enabled)
  );
  const hasAdvancedContent = Boolean(
    metric ||
      (scoringKind === "TIMED_SCORE" && sportCategory === "足球" && duration) ||
      setRule?.unitLabel === "盘" ||
      hasHeadToHeadEnabled ||
      hasFairPlayEnabled
  );

  return (
    <div className="space-y-4 text-[12.5px]">
      {/* 比赛与计分参数 */}
      <div className="mp-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13.5px] font-semibold">
            {sectionStartIndex}. 比赛与计分参数
          </span>
          <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
            录入工具：<strong>{autoTool.name}</strong>
          </span>
        </div>

        {metric && metricInputSourceSlot}

        {metric &&
          (metric.inputSource === "JUDGED" && metric.judgeConfig ? (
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
                        onChange({
                          ...rules,
                          metric: {
                            ...metric,
                            precision: std ? std.defaultPrecision : metric.precision,
                            judgeConfig: {
                              ...metric.judgeConfig!,
                              maxScore: num,
                            },
                          },
                        });
                      }}
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={fieldStyle}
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
                          onChange({
                            ...rules,
                            metric: {
                              ...metric,
                              judgeConfig: {
                                ...metric.judgeConfig!,
                                maxScore: Math.max(1, Number(e.target.value) || 100),
                              },
                            },
                          })
                        }
                        placeholder="输入满分分值"
                        className="w-full rounded border px-2.5 py-1 text-[12px]"
                        style={fieldStyle}
                      />
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px]">数据精度</label>
                  <select
                    value={metric.precision}
                    onChange={(e) =>
                      onChange({
                        ...rules,
                        metric: { ...metric, precision: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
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
                      onChange({
                        ...rules,
                        metric: {
                          ...metric,
                          judgeConfig: {
                            ...metric.judgeConfig!,
                            judgeCount: Math.max(1, Number(e.target.value) || 5),
                          },
                        },
                      })
                    }
                    className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px]">合分算法</label>
                  <select
                    value={metric.judgeConfig.scoreAggregation}
                    onChange={(e) =>
                      onChange({
                        ...rules,
                        metric: {
                          ...metric,
                          judgeConfig: {
                            ...metric.judgeConfig!,
                            scoreAggregation: e.target.value as JudgeScoreAggregation,
                          },
                        },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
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
                      onChange({
                        ...rules,
                        metric: {
                          ...metric,
                          judgeConfig: {
                            ...metric.judgeConfig!,
                            allowChiefDeduction: !metric.judgeConfig!.allowChiefDeduction,
                          },
                        },
                      })
                    }
                    className="w-full rounded border py-1.5 text-[12px] font-medium"
                    style={fieldStyle}
                  >
                    {metric.judgeConfig.allowChiefDeduction ? "允许" : "关闭"}
                  </button>
                </div>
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
                              onChange({
                                ...rules,
                                metric: {
                                  ...metric,
                                  unit: "",
                                  precision: 0,
                                  sortDirection: "DESC",
                                },
                              });
                              return;
                            }
                            const std = STANDARD_METRIC_UNITS.find((u) => u.unit === val);
                            onChange({
                              ...rules,
                              metric: {
                                ...metric,
                                unit: val,
                                precision: std ? std.defaultPrecision : metric.precision,
                                sortDirection: std ? std.defaultDirection : metric.sortDirection,
                              },
                            });
                          }}
                          className="w-full rounded border px-2 py-1.5 text-[12px]"
                          style={fieldStyle}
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
                              onChange({
                                ...rules,
                                metric: { ...metric, unit: e.target.value },
                              })
                            }
                            placeholder="输入自定义单位（如：环）"
                            className="w-full rounded border px-2.5 py-1 text-[12px]"
                            style={fieldStyle}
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
                      onChange({
                        ...rules,
                        metric: { ...metric, precision: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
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
                      onChange({
                        ...rules,
                        metric: {
                          ...metric,
                          sortDirection: e.target.value as MetricSortDirection,
                        },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
                  >
                    <option value="DESC">越大越优</option>
                    <option value="ASC">越小越优</option>
                    <option value="RANGE">区间达标（不按大小排位）</option>
                  </select>
                </div>
                {showTeamAgg && (
                  <div>
                    <label className="mb-1 block text-[11.5px]">团体聚合方式</label>
                    <select
                      value={metric.aggregateMethod ?? "AVG"}
                      onChange={(e) =>
                        onChange({
                          ...rules,
                          metric: {
                            ...metric,
                            aggregateMethod: e.target.value as AggregateMethod,
                          },
                        })
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={fieldStyle}
                    >
                      <option value="AVG">平均分</option>
                      <option value="SUM">累计总和</option>
                    </select>
                  </div>
                )}
              </div>
              <div
                className={`grid gap-3 ${
                  metric.maxAttempts > 1 ? "md:grid-cols-3" : "md:grid-cols-2"
                }`}
              >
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
                      onChange({
                        ...rules,
                        metric: {
                          ...metric,
                          durationSec: raw ? Math.max(5, Number(raw) || 60) : undefined,
                        },
                      });
                    }}
                    className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px]">默认试测次数</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={metric.maxAttempts}
                    onChange={(e) => {
                      const nextAttempts = Math.max(1, Number(e.target.value) || 1);
                      onChange({
                        ...rules,
                        metric: {
                          ...metric,
                          maxAttempts: nextAttempts,
                          ...(nextAttempts > 1
                            ? { attemptRule: metric.attemptRule ?? "BEST" }
                            : {}),
                        },
                      });
                    }}
                    className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
                {metric.maxAttempts > 1 && (
                  <div>
                    <label className="mb-1 block text-[11.5px]">多次试测取值</label>
                    <select
                      value={metric.attemptRule ?? "BEST"}
                      onChange={(e) =>
                        onChange({
                          ...rules,
                          metric: {
                            ...metric,
                            attemptRule: e.target.value as MetricAttemptRule,
                          },
                        })
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={fieldStyle}
                    >
                      <option value="BEST">取最好成绩</option>
                      <option value="AVG">取平均成绩</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          ))}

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
                    onChange({
                      ...rules,
                      duration: { ...duration, periods: Number(e.target.value) || 2 },
                    })
                  }
                  className="w-full rounded border px-2 py-1.5 text-[12px]"
                  style={fieldStyle}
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
                    onChange({
                      ...rules,
                      duration: { ...duration, periodMinutes: Number(e.target.value) || 15 },
                    })
                  }
                  className="w-full rounded border px-2 py-1.5 text-[12px]"
                  style={fieldStyle}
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
                    onChange({
                      ...rules,
                      duration: { ...duration, breakMinutes: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full rounded border px-2 py-1.5 text-[12px]"
                  style={fieldStyle}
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
                    onChange({
                      ...rules,
                      duration: {
                        ...duration,
                        targetScoreCap: raw ? Math.max(1, Number(raw) || 21) : undefined,
                      },
                    });
                  }}
                  className="w-full rounded border px-2 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
            </div>
            {participantUnit === "TEAM" && (
              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11.5px]">首发人数</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={duration.starterCount ?? 5}
                    onChange={(e) =>
                      onChange({
                        ...rules,
                        duration: { ...duration, starterCount: Number(e.target.value) || 5 },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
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
                      onChange({
                        ...rules,
                        duration: {
                          ...duration,
                          minStartPlayers: Number(e.target.value) || 3,
                        },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px]">允许替补</label>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...rules,
                        duration: {
                          ...duration,
                          allowSubstitution: !duration.allowSubstitution,
                        },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px] font-medium"
                    style={fieldStyle}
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
                    onChange={(e) => {
                      const nextBest = Number(e.target.value);
                      onChange({
                        ...rules,
                        setRule: { ...setRule, bestOfSets: nextBest },
                        ...(versus
                          ? {
                              versus: {
                                ...versus,
                                forfeit: {
                                  ...versus.forfeit,
                                  winnerScore: Math.ceil(nextBest / 2),
                                },
                              },
                            }
                          : {}),
                      });
                    }}
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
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
                      onChange({
                        ...rules,
                        setRule: {
                          ...setRule,
                          pointsPerSet: games,
                          decidingSetPoints: games,
                          tieBreakAt: games,
                        },
                      });
                    }}
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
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
                      onChange({
                        ...rules,
                        setRule: {
                          ...setRule,
                          tieBreakAt: Math.max(3, Number(e.target.value) || 6),
                        },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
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
                      onChange({
                        ...rules,
                        setRule: {
                          ...setRule,
                          tieBreakPoints: Math.max(5, Number(e.target.value) || 7),
                        },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div
                className={`grid gap-3 ${
                  participantUnit === "TEAM" ? "md:grid-cols-5" : "md:grid-cols-2"
                }`}
              >
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11.5px]">决胜盘规则</label>
                  <select
                    value={setRule.decidingSetMode ?? "SUPER_TIEBREAK_10"}
                    onChange={(e) =>
                      onChange({
                        ...rules,
                        setRule: {
                          ...setRule,
                          decidingSetMode: e.target.value as DecidingSetMode,
                        },
                      })
                    }
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
                  >
                    {(Object.keys(DECIDING_SET_MODE_LABEL) as DecidingSetMode[]).map((m) => (
                      <option key={m} value={m}>
                        {DECIDING_SET_MODE_LABEL[m]}
                      </option>
                    ))}
                  </select>
                </div>
                {participantUnit === "TEAM" && (
                  <>
                    <div>
                      <label className="mb-1 block text-[11.5px]">场上人数</label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={setRule.starterCount ?? 4}
                        onChange={(e) =>
                          onChange({
                            ...rules,
                            setRule: { ...setRule, starterCount: Number(e.target.value) || 4 },
                          })
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={fieldStyle}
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
                          onChange({
                            ...rules,
                            setRule: {
                              ...setRule,
                              minStartPlayers: Number(e.target.value) || 2,
                            },
                          })
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px]"
                        style={fieldStyle}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px]">允许替补</label>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...rules,
                            setRule: {
                              ...setRule,
                              allowSubstitution: !setRule.allowSubstitution,
                            },
                          })
                        }
                        className="w-full rounded border px-2 py-1.5 text-[12px] font-medium"
                        style={fieldStyle}
                      >
                        {setRule.allowSubstitution ? "允许（有替补席）" : "无替补"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11.5px]">赛制局数</label>
                <select
                  value={setRule.bestOfSets}
                  onChange={(e) => {
                    const nextBest = Number(e.target.value);
                    onChange({
                      ...rules,
                      setRule: { ...setRule, bestOfSets: nextBest },
                      ...(versus
                        ? {
                            versus: {
                              ...versus,
                              forfeit: {
                                ...versus.forfeit,
                                winnerScore: Math.ceil(nextBest / 2),
                              },
                            },
                          }
                        : {}),
                    });
                  }}
                  className="w-full rounded border px-2 py-1.5 text-[12px]"
                  style={fieldStyle}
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
                    onChange({
                      ...rules,
                      setRule: { ...setRule, pointsPerSet: Number(e.target.value) || 1 },
                    })
                  }
                  className="w-full rounded border px-2 py-1.5 text-[12px]"
                  style={fieldStyle}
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
                    onChange({
                      ...rules,
                      setRule: {
                        ...setRule,
                        decidingSetPoints: Number(e.target.value) || 1,
                      },
                    })
                  }
                  className="w-full rounded border px-2 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px]">须领先 2 分</label>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...rules,
                      setRule: { ...setRule, winByTwo: !setRule.winByTwo },
                    })
                  }
                  className="w-full rounded border py-1.5 text-[12px] font-medium"
                  style={fieldStyle}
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
                      onChange({
                        ...rules,
                        setRule: {
                          ...setRule,
                          maxPointsCap: raw ? Math.max(15, Number(raw) || 30) : undefined,
                        },
                      });
                    }}
                    className="w-full rounded border px-2 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
              )}
              {participantUnit === "TEAM" && (
                <>
                  <div>
                    <label className="mb-1 block text-[11.5px]">场上人数</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={setRule.starterCount ?? 6}
                      onChange={(e) =>
                        onChange({
                          ...rules,
                          setRule: { ...setRule, starterCount: Number(e.target.value) || 6 },
                        })
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={fieldStyle}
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
                        onChange({
                          ...rules,
                          setRule: {
                            ...setRule,
                            minStartPlayers: Number(e.target.value) || 6,
                          },
                        })
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={fieldStyle}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px]">允许替补</label>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...rules,
                          setRule: {
                            ...setRule,
                            allowSubstitution: !setRule.allowSubstitution,
                          },
                        })
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px] font-medium"
                      style={fieldStyle}
                    >
                      {setRule.allowSubstitution ? "允许（有替补席）" : "无替补"}
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
      </div>

      {/* 赛制与弃权规则 */}
      {showVersus && versus && (
        <div className="mp-card space-y-3.5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13.5px] font-semibold">
              {sectionStartIndex + 1}. 赛制与弃权规则
            </span>
            {scoringKind === "SET_SCORE" && (
              <div className="flex items-center gap-1.5 text-[11.5px]">
                <span style={{ color: "var(--mp-text-muted)" }}>积分口径：</span>
                <select
                  value={versus.pointsMode ?? "STANDARD"}
                  onChange={(e) => {
                    const nextMode = e.target.value as PointsMode;
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        pointsMode: nextMode,
                        ...(nextMode === "SET_SPLIT"
                          ? {
                              splitWinFullPoints: versus.splitWinFullPoints ?? 3,
                              splitWinDecidingPoints: versus.splitWinDecidingPoints ?? 2,
                              splitLossDecidingPoints: versus.splitLossDecidingPoints ?? 1,
                              splitLossFullPoints: versus.splitLossFullPoints ?? 0,
                            }
                          : {}),
                      },
                    });
                  }}
                  className="rounded border px-2 py-1 text-[11.5px]"
                  style={fieldStyle}
                >
                  <option value="STANDARD">标准胜负积分</option>
                  <option value="SET_SPLIT">分差积分（3-2-1-0）</option>
                </select>
              </div>
            )}
          </div>

          {scoringKind === "SET_SCORE" && versus.pointsMode === "SET_SPLIT" ? (
            <div className="grid gap-3 md:grid-cols-5">
              <div>
                <label className="mb-1 block text-[11.5px]">完胜积分（2:0/3:0）</label>
                <input
                  type="number"
                  value={versus.splitWinFullPoints ?? 3}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        splitWinFullPoints: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px]">险胜积分（2:1/3:2）</label>
                <input
                  type="number"
                  value={versus.splitWinDecidingPoints ?? 2}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        splitWinDecidingPoints: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px]">惜败积分（1:2/2:3）</label>
                <input
                  type="number"
                  value={versus.splitLossDecidingPoints ?? 1}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        splitLossDecidingPoints: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px]">完败积分（0:2/0:3）</label>
                <input
                  type="number"
                  value={versus.splitLossFullPoints ?? 0}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        splitLossFullPoints: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px]">弃权负积分</label>
                <input
                  type="number"
                  value={versus.pointsForfeitLoss ?? 0}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        pointsForfeitLoss: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                scoringKind === "SET_SCORE"
                  ? "md:grid-cols-3"
                  : versus.allowDrawInRegular
                  ? "md:grid-cols-5"
                  : "md:grid-cols-4"
              }`}
            >
              {scoringKind !== "SET_SCORE" && (
                <div>
                  <label className="mb-1 block text-[11.5px]">常规赛允许平局</label>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...rules,
                        versus: {
                          ...versus,
                          allowDrawInRegular: !versus.allowDrawInRegular,
                        },
                      })
                    }
                    className="w-full rounded border px-2.5 py-1.5 text-[12px] font-medium"
                    style={fieldStyle}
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
                    onChange({
                      ...rules,
                      versus: { ...versus, pointsWin: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              {scoringKind !== "SET_SCORE" && versus.allowDrawInRegular && (
                <div>
                  <label className="mb-1 block text-[11.5px]">平局积分</label>
                  <input
                    type="number"
                    value={versus.pointsDraw}
                    onChange={(e) =>
                      onChange({
                        ...rules,
                        versus: { ...versus, pointsDraw: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-[11.5px]">负场积分</label>
                <input
                  type="number"
                  value={versus.pointsLoss}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: { ...versus, pointsLoss: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px]">弃权负积分</label>
                <input
                  type="number"
                  value={versus.pointsForfeitLoss ?? 0}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        pointsForfeitLoss: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                />
              </div>
            </div>
          )}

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
                    backgroundColor: tb.enabled
                      ? "var(--mp-primary-soft)"
                      : "var(--mp-card-subtle)",
                    borderColor: tb.enabled
                      ? "var(--mp-primary-soft-border)"
                      : "var(--mp-border)",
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

          {scoringKind !== "SET_SCORE" && (
            <div className="grid gap-3 md:grid-cols-4">
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11.5px]">淘汰赛平局决胜</label>
                <select
                  value={versus.knockoutTieMode}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        knockoutTieMode: e.target.value as KnockoutTieMode,
                      },
                    })
                  }
                  className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                  style={fieldStyle}
                >
                  {scoringKind === "TIMED_SCORE" ? (
                    <>
                      <option value="PENALTIES">直接点球决胜</option>
                      <option value="EXTRA_TIME_THEN_PENALTIES">先加时再点球</option>
                      <option value="EXTRA_TIME_ONLY">加时赛直至分胜负</option>
                      <option value="EXTRA_TARGET_SCORE">加时抢分制（如先得 2 分胜）</option>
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

              {scoringKind === "TIMED_SCORE" &&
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
                        onChange({
                          ...rules,
                          versus: { ...versus, penaltyRounds: Number(e.target.value) || 3 },
                        })
                      }
                      className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                      style={fieldStyle}
                    />
                  </div>
                )}

              {scoringKind === "TIMED_SCORE" &&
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
                          onChange({
                            ...rules,
                            versus: {
                              ...versus,
                              extraPeriods: Number(e.target.value) || 2,
                            },
                          })
                        }
                        className="w-14 rounded border px-2 py-1.5 text-center text-[12px]"
                        style={fieldStyle}
                      />
                      <span>×</span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={versus.extraPeriodMinutes ?? 5}
                        onChange={(e) =>
                          onChange({
                            ...rules,
                            versus: {
                              ...versus,
                              extraPeriodMinutes: Number(e.target.value) || 5,
                            },
                          })
                        }
                        className="w-14 rounded border px-2 py-1.5 text-center text-[12px]"
                        style={fieldStyle}
                      />
                    </div>
                  </div>
                )}

              {scoringKind === "TIMED_SCORE" &&
                versus.knockoutTieMode === "EXTRA_TARGET_SCORE" && (
                  <div>
                    <label className="mb-1 block text-[11.5px]">加时目标分</label>
                    <input
                      type="number"
                      min={1}
                      max={21}
                      value={versus.extraTargetScore ?? 2}
                      onChange={(e) =>
                        onChange({
                          ...rules,
                          versus: {
                            ...versus,
                            extraTargetScore: Math.max(1, Number(e.target.value) || 2),
                          },
                        })
                      }
                      className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                      style={fieldStyle}
                    />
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
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        forfeit: {
                          ...versus.forfeit,
                          winnerScore: Number(e.target.value) || 0,
                        },
                      },
                    })
                  }
                  className="w-full rounded border px-2 py-1 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px]">负方判罚得分</label>
                <input
                  type="number"
                  min={0}
                  value={versus.forfeit.loserScore}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        forfeit: {
                          ...versus.forfeit,
                          loserScore: Number(e.target.value) || 0,
                        },
                      },
                    })
                  }
                  className="w-full rounded border px-2 py-1 text-[12px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px]">计分单位</label>
                <input
                  type="text"
                  value={versus.forfeit.scoreUnit}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        forfeit: { ...versus.forfeit, scoreUnit: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded border px-2 py-1 text-[12px]"
                  style={fieldStyle}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[12px]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={versus.forfeit.keepLargerActual}
                  onChange={(e) =>
                    onChange({
                      ...rules,
                      versus: {
                        ...versus,
                        forfeit: { ...versus.forfeit, keepLargerActual: e.target.checked },
                      },
                    })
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

      {/* 纪律与犯规规则 */}
      {rules.disciplineRules.length > 0 && (
        <div className="mp-card space-y-3 p-4">
          <div className="text-[13.5px] font-semibold">
            {showVersus && versus ? sectionStartIndex + 2 : sectionStartIndex + 1}. 纪律与犯规规则（按「
            {sportCategory}」自动适配）
          </div>
          <div className="space-y-2">
            {rules.disciplineRules.map((r) => (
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
                        color:
                          r.scope === "TOURNAMENT" ? "var(--mp-warning)" : "var(--mp-primary)",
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
                      style={fieldStyle}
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
                          style={fieldStyle}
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
                      <strong className="text-[11.5px]">
                        {DISCIPLINE_ACTION_LABEL[r.actionCode]}
                      </strong>
                    )}
                  </div>
                </div>

                {(r.scope === "TOURNAMENT" || r.excludeFromCumulative !== undefined) && (
                  <div className="flex flex-wrap gap-4 pl-7 text-[11.5px]">
                    {r.scope === "TOURNAMENT" && r.neverResetAcrossStage ? (
                      <span style={{ color: "var(--mp-text-muted)" }}>
                        停赛跨阶段延续执行（不可豁免）
                      </span>
                    ) : (
                      r.scope === "TOURNAMENT" && (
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
                          <span>
                            {r.eventCode === "YELLOW_CARD"
                              ? "跨阶段默认清零未停赛黄牌（已触发停赛顺延执行，具体节点在「阶段与编排」可调）"
                              : "进入下一阶段时自动清零"}
                          </span>
                        </label>
                      )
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

      {/* 折叠区：专业规程进阶设置（默认收起，保持日常极简） */}
      {hasAdvancedContent && (
        <div className="mp-card overflow-hidden">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-[12.5px] font-medium transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
          >
            <div className="flex items-center gap-1.5">
              {advancedOpen ? (
                <ChevronDown className="h-4 w-4 opacity-70" />
              ) : (
                <ChevronRight className="h-4 w-4 opacity-70" />
              )}
              <span>专业规程进阶设置</span>
              <span className="text-[11px] font-normal" style={{ color: "var(--mp-text-muted)" }}>
                （默认收起 · 供赛事专员精细调校）
              </span>
            </div>
            <span className="text-[11px]" style={{ color: "var(--mp-primary)" }}>
              {advancedOpen ? "收起" : "展开"}
            </span>
          </button>

          {advancedOpen && (
            <div
              className="space-y-3 border-t p-4 text-[12px]"
              style={{ borderColor: "var(--mp-border)", backgroundColor: "var(--mp-card-subtle)" }}
            >
              {metric && (
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11.5px]">同成绩并列排名规则</label>
                    <select
                      value={metric.tieRankMode ?? "SKIP"}
                      onChange={(e) =>
                        onChange({
                          ...rules,
                          metric: {
                            ...metric,
                            tieRankMode: e.target.value as TieRankMode,
                          },
                        })
                      }
                      className="w-full rounded border px-2 py-1.5 text-[12px]"
                      style={fieldStyle}
                    >
                      <option value="SKIP">跳位并列（1-2-2-4，正规赛推荐）</option>
                      <option value="DENSE">顺延并列（1-2-2-3）</option>
                    </select>
                  </div>
                  {metric.inputSource === "MEASURED" && (
                    <div className="flex items-end pb-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(metric.allowNegative)}
                          onChange={(e) =>
                            onChange({
                              ...rules,
                              metric: {
                                ...metric,
                                allowNegative: e.target.checked,
                              },
                            })
                          }
                          className="accent-[var(--mp-primary)]"
                        />
                        <span>允许录入负值成绩（如坐位体前屈 -3.5 cm）</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {scoringKind === "TIMED_SCORE" && sportCategory === "足球" && duration && (
                <div className="max-w-xs">
                  <label className="mb-1 block text-[11.5px]">
                    红牌罚下后补人时间（分钟，留空=全场少打1人）
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    placeholder="全场少打 1 人"
                    value={duration.redCardReentryMinutes ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      onChange({
                        ...rules,
                        duration: {
                          ...duration,
                          redCardReentryMinutes: raw ? Math.max(1, Number(raw) || 2) : undefined,
                        },
                      });
                    }}
                    className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                    style={fieldStyle}
                  />
                </div>
              )}

              {setRule?.unitLabel === "盘" && (
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(setRule.noAdScoring)}
                    onChange={(e) =>
                      onChange({
                        ...rules,
                        setRule: {
                          ...setRule,
                          noAdScoring: e.target.checked,
                        },
                      })
                    }
                    className="accent-[var(--mp-primary)]"
                  />
                  <span>启用无占先计分（No-Ad，局内 40:40 一球定胜负）</span>
                </label>
              )}

              {(hasHeadToHeadEnabled || hasFairPlayEnabled) && versus && (
                <div className="space-y-3">
                  {hasHeadToHeadEnabled && (
                    <div className="max-w-md">
                      <label className="mb-1 block text-[11.5px]">
                        「相互战绩」三队及以上同分算法
                      </label>
                      <select
                        value={versus.headToHeadMode ?? "MINI_LEAGUE"}
                        onChange={(e) =>
                          onChange({
                            ...rules,
                            versus: {
                              ...versus,
                              headToHeadMode: e.target.value as HeadToHeadMode,
                            },
                          })
                        }
                        className="w-full rounded border px-2.5 py-1.5 text-[12px]"
                        style={fieldStyle}
                      >
                        <option value="MINI_LEAGUE">
                          多队同分小循环（只算同分队互战：积分 → 净胜 → 总得）
                        </option>
                        <option value="DIRECT">
                          仅两队同分生效（三队及以上跳过，改比总净胜）
                        </option>
                      </select>
                    </div>
                  )}

                  {hasFairPlayEnabled && (
                    <div>
                      <label className="mb-1.5 block text-[11.5px]">
                        纪律分扣分权重（分值越高越靠前，通常记负分）
                      </label>
                      <div className="grid gap-3 md:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                            单张黄牌
                          </label>
                          <input
                            type="number"
                            max={0}
                            min={-20}
                            value={versus.fairPlayWeights?.yellow ?? DEFAULT_FAIR_PLAY_WEIGHTS.yellow}
                            onChange={(e) =>
                              onChange({
                                ...rules,
                                versus: {
                                  ...versus,
                                  fairPlayWeights: {
                                    ...(versus.fairPlayWeights ?? DEFAULT_FAIR_PLAY_WEIGHTS),
                                    yellow: Number(e.target.value) || 0,
                                  },
                                },
                              })
                            }
                            className="w-full rounded border px-2 py-1 text-[12px]"
                            style={fieldStyle}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                            两黄变一红
                          </label>
                          <input
                            type="number"
                            max={0}
                            min={-20}
                            value={
                              versus.fairPlayWeights?.secondYellowRed ??
                              DEFAULT_FAIR_PLAY_WEIGHTS.secondYellowRed
                            }
                            onChange={(e) =>
                              onChange({
                                ...rules,
                                versus: {
                                  ...versus,
                                  fairPlayWeights: {
                                    ...(versus.fairPlayWeights ?? DEFAULT_FAIR_PLAY_WEIGHTS),
                                    secondYellowRed: Number(e.target.value) || 0,
                                  },
                                },
                              })
                            }
                            className="w-full rounded border px-2 py-1 text-[12px]"
                            style={fieldStyle}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                            直接红牌
                          </label>
                          <input
                            type="number"
                            max={0}
                            min={-20}
                            value={
                              versus.fairPlayWeights?.directRed ?? DEFAULT_FAIR_PLAY_WEIGHTS.directRed
                            }
                            onChange={(e) =>
                              onChange({
                                ...rules,
                                versus: {
                                  ...versus,
                                  fairPlayWeights: {
                                    ...(versus.fairPlayWeights ?? DEFAULT_FAIR_PLAY_WEIGHTS),
                                    directRed: Number(e.target.value) || 0,
                                  },
                                },
                              })
                            }
                            className="w-full rounded border px-2 py-1 text-[12px]"
                            style={fieldStyle}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
