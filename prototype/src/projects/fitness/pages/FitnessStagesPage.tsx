import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Layers, Plus, Shuffle, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { FitnessModal } from "../components/FitnessModal";
import { TournamentContextBar } from "../components/TournamentContextBar";
import {
  GENDER_LABEL,
  getSportLibraryItemById,
  hasCumulativeYellowCardRule,
} from "../sportLibraryStore";
import {
  getFitnessTournamentById,
  resolveEffectiveSportRules,
  useActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";
import {
  addStageToUnit,
  applyStagePresetToUnit,
  createPlaceholderSlots,
  deleteStageFromUnit,
  drawTieredLineupForTeam,
  generateMatchesForStage,
  getTeamEntryState,
  substitutePlayerInSameTier,
  updateStageDisciplineReset,
  updateStageFormat,
  updateStageSamplingRule,
  useWorkflowData,
  type StageFormat,
  type TieredPlayerPick,
  type TierStrategy,
} from "../workflowStore";

const stageFieldStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border-strong)",
  color: "var(--mp-text)",
};

const FORMAT_META: Record<
  StageFormat,
  { label: string; category: "ranking" | "versus"; badge: string }
> = {
  RANKING_ROUND: {
    label: "集中成绩排位赛（非对阵）",
    category: "ranking",
    badge: "非对阵 · 成绩排位",
  },
  GROUP_ROUND_ROBIN: {
    label: "分组单循环对阵赛",
    category: "versus",
    badge: "两方对阵",
  },
  SINGLE_ROUND_ROBIN: {
    label: "全组单循环积分赛",
    category: "versus",
    badge: "两方对阵",
  },
  KNOCKOUT: {
    label: "单败淘汰对阵赛",
    category: "versus",
    badge: "两方对阵",
  },
};

export function FitnessStagesPage() {
  const navigate = useNavigate();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];
  const [selectedUnitId, setSelectedUnitId] = React.useState("");

  // 新增阶段弹窗（支持先选排位赛还是对阵赛，再选具体赛制）
  const [addOpen, setAddOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("第一阶段：成绩排位赛");
  const [newStageKind, setNewStageKind] = React.useState<"ranking" | "versus">("ranking");
  const [newFormat, setNewFormat] = React.useState<StageFormat>("RANKING_ROUND");
  const [newAdvanceCount, setNewAdvanceCount] = React.useState(8);
  const [newSampleEnabled, setNewSampleEnabled] = React.useState(true);
  const [newSampleSize, setNewSampleSize] = React.useState(6);
  const [newBalanceGender, setNewBalanceGender] = React.useState(true);
  const [newTierStrategy, setNewTierStrategy] = React.useState<TierStrategy>("CLASS_TERTILES");
  const [newFairRotation, setNewFairRotation] = React.useState(true);

  // A+B互通：直接在编排页补充占位签位
  const [slotCountInput, setSlotCountInput] = React.useState(8);
  const [slotModalOpen, setSlotModalOpen] = React.useState(false);

  // 分档点将试抽名单预览
  const [samplePreview, setSamplePreview] = React.useState<
    Array<{ stageId: string; teamId: string; teamName: string; picks: TieredPlayerPick[] }>
  >([]);

  React.useEffect(() => {
    if (!tournament || tournament.competitionUnits.length === 0) {
      setSelectedUnitId("");
      return;
    }
    if (!tournament.competitionUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(tournament.competitionUnits[0].id);
    }
  }, [tournament, selectedUnitId]);

  if (!tournament) {
    return <TournamentContextBar currentStep="stages" />;
  }

  const currentUnit = tournament.competitionUnits.find((u) => u.id === selectedUnitId);
  const currentLib = currentUnit ? getSportLibraryItemById(currentUnit.sportItemId) : undefined;
  const supportsRanking = currentLib
    ? currentLib.supportedPlayModes.includes("INDIVIDUAL_RANKING") ||
      currentLib.supportedPlayModes.includes("TEAM_AGG_RANKING")
    : true;
  const supportsVersus = currentLib
    ? currentLib.supportedPlayModes.includes("HEAD_TO_HEAD_VS")
    : true;

  const unitStages = workflow.stages.filter((s) => s.unitId === selectedUnitId);
  const unitTeams = workflow.teams.filter((t) => t.unitId === selectedUnitId && t.approved);
  const unitMatches = workflow.matches.filter((m) => m.unitId === selectedUnitId);
  const effectiveUnitRules =
    currentUnit && currentLib ? resolveEffectiveSportRules(currentUnit, currentLib) : undefined;
  const showYellowClearNode = hasCumulativeYellowCardRule(effectiveUnitRules);
  const defaultYellowClear = Boolean(
    effectiveUnitRules?.disciplineRules.find(
      (r) => r.enabled && r.scope === "TOURNAMENT" && r.eventCode === "YELLOW_CARD"
    )?.resetOnStageChange
  );

  const handlePreviewDraw = (stageId: string) => {
    const stage = unitStages.find((s) => s.id === stageId);
    const readyTeams = unitTeams.filter((t) => t.students.length > 0);
    if (!stage || readyTeams.length === 0) {
      toast.info("当前组别暂无已录入队员的队伍（占位签位/空队可直接编排赛程）");
      return;
    }
    const preview = readyTeams.slice(0, 4).map((t) => ({
      stageId: stage.id,
      teamId: t.id,
      teamName: t.name,
      picks: drawTieredLineupForTeam(t, stage.samplingRule),
    }));
    setSamplePreview(preview);
    toast.success("已按分档点将规则生成本轮出场名单预览（支持同档平替）");
  };

  const handleSubstituteInPreview = (stageId: string, teamId: string, outStudentId: string) => {
    const stage = unitStages.find((s) => s.id === stageId);
    const team = unitTeams.find((t) => t.id === teamId);
    if (!stage || !team) return;
    setSamplePreview((prev) =>
      prev.map((row) => {
        if (row.teamId !== teamId) return row;
        const res = substitutePlayerInSameTier(team, row.picks, outStudentId, stage.samplingRule);
        if (!res.replacement) {
          toast.info("该班已无其他可平替队员");
          return row;
        }
        toast.success(
          res.fallbackUsed
            ? `已按相邻档位顺延平替：${res.replacement.student.name}（${res.replacement.tierLabel}）`
            : `已从同档位平替：${res.replacement.student.name}（${res.replacement.tierLabel}）`
        );
        return { ...row, picks: res.nextPicks };
      })
    );
  };

  const openAddStageModal = () => {
    const defaultKind = supportsRanking && !supportsVersus ? "ranking" : supportsVersus ? "versus" : "ranking";
    setNewStageKind(defaultKind);
    setNewFormat(defaultKind === "ranking" ? "RANKING_ROUND" : "GROUP_ROUND_ROBIN");
    setNewName(
      `第${unitStages.length + 1}阶段：${defaultKind === "ranking" ? "成绩排位赛" : "两方对阵赛"}`
    );
    setNewAdvanceCount(defaultKind === "ranking" ? 8 : 2);
    setAddOpen(true);
  };

  const handleApplyPreset = (
    presetKey: "census_then_tiered_pk" | "ranking_then_ko" | "group_then_ko" | "single_ranking",
    label: string
  ) => {
    if (!currentUnit) return;
    const ok = applyStagePresetToUnit(tournament.id, currentUnit.id, presetKey);
    if (!ok) {
      toast.error("该组别已有已完赛记录，不能一键覆盖阶段");
      return;
    }
    setSamplePreview([]);
    toast.success(`已切换为「${label}」`);
  };

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="stages" />

      <section className="mp-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[13px] font-semibold">当前组别项目：</span>
            <select
              value={selectedUnitId}
              onChange={(e) => {
                setSelectedUnitId(e.target.value);
                setSamplePreview([]);
              }}
              className="rounded-lg border px-3 py-1.5 text-[13px] font-medium"
              style={{
                backgroundColor: "var(--mp-card-bg)",
                borderColor: "var(--mp-border-strong)",
              }}
            >
              {tournament.competitionUnits.map((u) => {
                const lib = getSportLibraryItemById(u.sportItemId);
                return (
                  <option key={u.id} value={u.id}>
                    {u.gradeLabel} · {GENDER_LABEL[u.gender]} — {lib?.name ?? u.sportItemId}
                  </option>
                );
              })}
            </select>
            {currentUnit && (
              <>
                <span
                  className="rounded px-2 py-0.5 text-[11.5px]"
                  style={{
                    backgroundColor: "var(--mp-primary-soft)",
                    color: "var(--mp-primary)",
                  }}
                >
                  {currentUnit.entryForm === "INDIVIDUAL" ? "个人参赛" : "团体参赛"}
                </span>
                {currentUnit.eligibilitySummary && (
                  <span
                    className="rounded px-2 py-0.5 text-[11.5px]"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      color: "var(--mp-text-muted)",
                    }}
                  >
                    {currentUnit.eligibilitySummary}
                  </span>
                )}
              </>
            )}
            <span
              className="rounded px-2 py-0.5 text-[11.5px]"
              style={{ backgroundColor: "var(--mp-card-subtle)", color: "var(--mp-text-muted)" }}
            >
              已报 {unitTeams.length} 队 · {unitMatches.length} 场
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentUnit && (
              <button
                type="button"
                onClick={() => setSlotModalOpen(true)}
                className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>补充占位签位</span>
              </button>
            )}
            <button
              type="button"
              onClick={openAddStageModal}
              className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px]"
            >
              <Plus className="h-4 w-4" />
              <span>新增阶段</span>
            </button>
          </div>
        </div>

        {/* A+B 互通：若尚未报名或队伍不足 2 队，直接在编排页定队数生成占位签位 */}
        {currentUnit && unitTeams.length < 2 && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-3.5 text-[12.5px]"
            style={{
              borderColor: "var(--mp-primary)",
              backgroundColor: "var(--mp-primary-soft)",
            }}
          >
            <div>
              <div className="font-semibold" style={{ color: "var(--mp-primary)" }}>
                尚未收齐报名名单？可先按预计队数生成占位签位立即编排
              </div>
              <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                生成的「签位 1 ~ N」会实时同步到「报名参赛」页，后续报名完成再抽签/指派落位即可。
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[4, 8, 16].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setSlotCountInput(cnt)}
                  className="rounded-md border px-2.5 py-1 text-[12px]"
                  style={
                    slotCountInput === cnt
                      ? {
                          backgroundColor: "var(--mp-primary)",
                          borderColor: "var(--mp-primary)",
                          color: "#ffffff",
                        }
                      : stageFieldStyle
                  }
                >
                  {cnt} 队
                </button>
              ))}
              <input
                type="number"
                min={2}
                max={32}
                value={slotCountInput}
                onChange={(e) => setSlotCountInput(Number(e.target.value) || 8)}
                className="w-16 rounded-md border px-2 py-1 text-center text-[12px]"
                style={stageFieldStyle}
              />
              <button
                type="button"
                onClick={() => {
                  const added = createPlaceholderSlots(
                    tournament.id,
                    currentUnit.id,
                    slotCountInput
                  );
                  toast.success(`已生成 ${added} 个占位签位（同步互通至报名页），现在即可编排对阵`);
                }}
                className="mp-btn-primary px-3 py-1.5 text-[12px] font-medium"
              >
                生成占位签位并开始编排
              </button>
            </div>
          </div>
        )}

        {/* 快捷多阶段赛制模板（排位/对阵自由组合） */}
        {currentUnit && (
          <div className="mp-subtle-panel flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]">
            <div className="flex flex-wrap items-center gap-2">
              <Layers className="h-4 w-4 shrink-0" style={{ color: "var(--mp-primary)" }} />
              <span className="font-medium">
                每个阶段可独立选择「成绩排位」或「两方对阵」：
              </span>
              {supportsRanking && supportsVersus && (
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset(
                      "census_then_tiered_pk",
                      "全员普测排位 → 分档点将淘汰（10人男女各半）"
                    )
                  }
                  className="rounded-md border px-2.5 py-1 font-medium hover:border-[var(--mp-primary)]"
                  style={{
                    backgroundColor: "var(--mp-primary-soft)",
                    borderColor: "var(--mp-primary)",
                    color: "var(--mp-primary)",
                  }}
                >
                  套用：全员普测排位 → 分档点将淘汰（10人男女各半）
                </button>
              )}
              {supportsRanking && supportsVersus && (
                <button
                  type="button"
                  onClick={() => handleApplyPreset("ranking_then_ko", "先排位海选 → 再对阵淘汰")}
                  className="rounded-md border px-2.5 py-1 font-medium hover:border-[var(--mp-primary)]"
                  style={{
                    backgroundColor: "var(--mp-card-bg)",
                    borderColor: "var(--mp-border)",
                    color: "var(--mp-primary)",
                  }}
                >
                  套用：第一阶段排位赛 + 第二阶段对阵淘汰
                </button>
              )}
              {supportsVersus && (
                <button
                  type="button"
                  onClick={() => handleApplyPreset("group_then_ko", "小组对阵循环 + 淘汰决赛")}
                  className="rounded-md border px-2.5 py-1"
                  style={{
                    backgroundColor: "var(--mp-card-bg)",
                    borderColor: "var(--mp-border)",
                  }}
                >
                  套用：小组对阵循环 + 淘汰决赛
                </button>
              )}
              {supportsRanking && (
                <button
                  type="button"
                  onClick={() => handleApplyPreset("single_ranking", "单阶段成绩排位赛")}
                  className="rounded-md border px-2.5 py-1"
                  style={{
                    backgroundColor: "var(--mp-card-bg)",
                    borderColor: "var(--mp-border)",
                  }}
                >
                  套用：单阶段成绩排位赛
                </button>
              )}
            </div>
          </div>
        )}

        {/* 阶段卡片列表 */}
        {unitStages.length === 0 ? (
          <div
            className="rounded-xl border border-dashed p-8 text-center text-[13px]"
            style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
          >
            当前组别还未建立赛制阶段，点击上方快捷模板或右上角「新增阶段」即可决定每阶段用排位赛还是对阵赛。
          </div>
        ) : (
          <div className="space-y-4">
            {unitStages.map((stg, stgIdx) => {
              const stgMatches = unitMatches.filter((m) => m.stageId === stg.id);
              const meta = FORMAT_META[stg.format] ?? FORMAT_META.GROUP_ROUND_ROBIN;
              const clearYellowChecked = stg.clearPendingYellowCardsOnEntry ?? defaultYellowClear;

              return (
                <div key={stg.id} className="mp-subtle-panel space-y-4 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold">{stg.name}</h3>
                        <span
                          className="rounded px-2 py-0.5 text-[11px] font-semibold"
                          style={
                            meta.category === "ranking"
                              ? {
                                  backgroundColor: "var(--mp-warning-soft)",
                                  color: "var(--mp-warning)",
                                }
                              : {
                                  backgroundColor: "var(--mp-primary-soft)",
                                  color: "var(--mp-primary)",
                                }
                          }
                        >
                          {meta.badge} · {meta.label}
                        </span>
                        <span
                          className="rounded px-2 py-0.5 text-[11px]"
                          style={{
                            backgroundColor: "var(--mp-card-bg)",
                            color: "var(--mp-text-muted)",
                          }}
                        >
                          共 {stgMatches.length} 场
                        </span>
                      </div>

                      {/* 行内切换本阶段赛制形式 */}
                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span style={{ color: "var(--mp-text-muted)" }}>本阶段赛制：</span>
                        <select
                          value={stg.format}
                          onChange={(e) => {
                            updateStageFormat(stg.id, e.target.value as StageFormat);
                            toast.success("已切换本阶段赛制");
                          }}
                          className="rounded-md border px-2 py-1 text-[12px]"
                          style={{
                            backgroundColor: "var(--mp-card-bg)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          {supportsRanking && (
                            <option value="RANKING_ROUND">成绩排位：集中测试排位赛</option>
                          )}
                          {supportsVersus && (
                            <>
                              <option value="GROUP_ROUND_ROBIN">两方对阵：分组单循环</option>
                              <option value="SINGLE_ROUND_ROBIN">两方对阵：全组单循环</option>
                              <option value="KNOCKOUT">两方对阵：单败淘汰赛</option>
                            </>
                          )}
                        </select>

                        {stg.format !== "KNOCKOUT" && (
                          <div className="flex items-center gap-1">
                            <span style={{ color: "var(--mp-text-muted)" }}>
                              {stg.format === "RANKING_ROUND" ? "晋级前" : "每组出线"}
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={32}
                              value={stg.advanceCountPerGroup}
                              onChange={(e) =>
                                updateStageFormat(
                                  stg.id,
                                  stg.format,
                                  Number(e.target.value) || 2
                                )
                              }
                              className="w-12 rounded border px-1.5 py-0.5 text-center"
                              style={{
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                              }}
                            />
                            <span style={{ color: "var(--mp-text-muted)" }}>名</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 右侧操作按规范右置 */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!deleteStageFromUnit(stg.id)) {
                            toast.error("该阶段已有已完赛成绩，不可删除");
                          } else {
                            toast.success("已删除该阶段");
                          }
                        }}
                        className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1.5 text-[12px]"
                        style={{ color: "var(--mp-danger)" }}
                        title="删除阶段"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      {stg.samplingRule.enabled && (
                        <button
                          type="button"
                          onClick={() => handlePreviewDraw(stg.id)}
                          className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
                        >
                          <Shuffle className="h-3.5 w-3.5" />
                          <span>模拟分档点将</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const cnt = generateMatchesForStage(stg.id);
                          if (cnt > 0) {
                            toast.success(`已生成 ${cnt} 场赛程，请前往排期`);
                          } else {
                            toast.info("当前阶段已有已完赛记录，保留现有场次");
                          }
                        }}
                        className="mp-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[12px]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>生成本阶段赛程</span>
                      </button>
                    </div>
                  </div>

                  {/* 分组展示 */}
                  {stg.groups.length > 0 && stg.format === "GROUP_ROUND_ROBIN" && (
                    <div className="grid gap-3 md:grid-cols-2">
                      {stg.groups.map((grp) => (
                        <div
                          key={grp.groupLabel}
                          className="rounded-lg border p-3"
                          style={{
                            backgroundColor: "var(--mp-card-bg)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          <div className="mb-2 flex items-center justify-between text-[12.5px] font-semibold">
                            <span>{grp.groupLabel}</span>
                            <span style={{ color: "var(--mp-text-muted)" }}>
                              前 {stg.advanceCountPerGroup} 名出线
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {grp.teamIds.map((tid) => {
                              const team = unitTeams.find((t) => t.id === tid);
                              const st = team ? getTeamEntryState(team) : "ROSTER_READY";
                              return (
                                <span
                                  key={tid}
                                  className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12px]"
                                  style={{
                                    backgroundColor: "var(--mp-card-subtle)",
                                    borderColor: "var(--mp-border)",
                                  }}
                                >
                                  <span>{team?.name ?? tid}</span>
                                  {st === "PLACEHOLDER" && (
                                    <span
                                      className="rounded px-1 text-[10px]"
                                      style={{
                                        backgroundColor: "var(--mp-warning-soft)",
                                        color: "var(--mp-warning)",
                                      }}
                                    >
                                      待落位
                                    </span>
                                  )}
                                  {st === "ENTITY_EMPTY" && (
                                    <span
                                      className="rounded px-1 text-[10px]"
                                      style={{
                                        backgroundColor: "var(--mp-primary-soft)",
                                        color: "var(--mp-primary)",
                                      }}
                                    >
                                      空队
                                    </span>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 分档点将 / 出战人员规则配置区 */}
                  <div
                    className="rounded-lg border p-3.5"
                    style={{
                      backgroundColor: "var(--mp-card-bg)",
                      borderColor: "var(--mp-border)",
                    }}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold">
                        每场上场人员规则（全员出战 vs 分档点将）
                      </span>
                      {stg.samplingRule.enabled && (
                        <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                          从班内大名单按成绩档位动态抽取不重复阵容，同场对等对位
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-[12.5px]">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          checked={!stg.samplingRule.enabled}
                          onChange={() =>
                            updateStageSamplingRule(stg.id, {
                              ...stg.samplingRule,
                              enabled: false,
                            })
                          }
                        />
                        <span>全员上场</span>
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          checked={stg.samplingRule.enabled}
                          onChange={() =>
                            updateStageSamplingRule(stg.id, {
                              ...stg.samplingRule,
                              enabled: true,
                              tierStrategy: stg.samplingRule.tierStrategy ?? "CLASS_TERTILES",
                              fairRotation: stg.samplingRule.fairRotation ?? true,
                            })
                          }
                        />
                        <span>分档点将（每场按成绩档位动态抽人）</span>
                      </label>

                      {stg.samplingRule.enabled && (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span style={{ color: "var(--mp-text-muted)" }}>分档依据：</span>
                            <select
                              value={stg.samplingRule.tierStrategy ?? "CLASS_TERTILES"}
                              onChange={(e) =>
                                updateStageSamplingRule(stg.id, {
                                  ...stg.samplingRule,
                                  tierStrategy: e.target.value as TierStrategy,
                                })
                              }
                              className="rounded border px-2 py-1 text-[12px]"
                              style={stageFieldStyle}
                            >
                              <option value="CLASS_TERTILES">班内成绩均分 3 档（A高 / B中 / C潜）</option>
                              <option value="GB_FOUR_TIERS">国标体测 4 档（优 / 良 / 及格 / 待提升）</option>
                            </select>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span>每场点</span>
                            <input
                              type="number"
                              min={2}
                              max={30}
                              value={stg.samplingRule.sampleSize}
                              onChange={(e) =>
                                updateStageSamplingRule(stg.id, {
                                  ...stg.samplingRule,
                                  sampleSize: Number(e.target.value) || 6,
                                })
                              }
                              className="w-16 rounded border px-2 py-1 text-center text-[12.5px]"
                              style={stageFieldStyle}
                            />
                            <span>人</span>
                          </div>
                          <label className="inline-flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={stg.samplingRule.balanceGender}
                              onChange={(e) =>
                                updateStageSamplingRule(stg.id, {
                                  ...stg.samplingRule,
                                  balanceGender: e.target.checked,
                                })
                              }
                            />
                            <span>男女二维分层均衡</span>
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={stg.samplingRule.fairRotation ?? true}
                              onChange={(e) =>
                                updateStageSamplingRule(stg.id, {
                                  ...stg.samplingRule,
                                  fairRotation: e.target.checked,
                                })
                              }
                            />
                            <span>最少出场优先轮换</span>
                          </label>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 跨阶段纪律衔接节点（仅非首阶段且启用跨场累计黄牌时展示） */}
                  {stgIdx > 0 && showYellowClearNode && (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-[12px]"
                      style={{
                        backgroundColor: "var(--mp-card-bg)",
                        borderColor: "var(--mp-border)",
                      }}
                    >
                      <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={clearYellowChecked}
                          onChange={(e) =>
                            updateStageDisciplineReset(stg.id, e.target.checked)
                          }
                          className="accent-[var(--mp-primary)]"
                        />
                        <span>进入本阶段前清零上一阶段未停赛黄牌</span>
                      </label>
                      <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                        已触发的停赛（含上阶段末轮两黄停赛及红牌停赛）仍顺延至本阶段执行
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 分档点将试抽预览区（支持同档一键平替） */}
        {samplePreview.length > 0 && (
          <div className="mp-subtle-panel space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">
                本轮「分档点将」出战名单预览（前 4 班示例 · 突发请假可点击同档平替）
              </span>
              <button
                type="button"
                onClick={() => setSamplePreview([])}
                className="text-[12px]"
                style={{ color: "var(--mp-text-muted)" }}
              >
                收起预览
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {samplePreview.map((row) => (
                <div
                  key={row.teamId}
                  className="rounded-lg border p-3"
                  style={{
                    backgroundColor: "var(--mp-card-bg)",
                    borderColor: "var(--mp-border)",
                  }}
                >
                  <div className="mb-2 flex items-center justify-between text-[12.5px] font-semibold">
                    <span>{row.teamName}</span>
                    <span className="text-[11px] font-normal" style={{ color: "var(--mp-text-muted)" }}>
                      共点将 {row.picks.length} 人
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {row.picks.map((p) => (
                      <div
                        key={p.student.id}
                        className="flex items-center justify-between gap-2 rounded border px-2 py-1 text-[11.5px]"
                        style={{
                          backgroundColor: "var(--mp-card-subtle)",
                          borderColor: "var(--mp-border)",
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium">{p.student.name}</span>
                          <span
                            className="rounded px-1 text-[10px]"
                            style={{
                              backgroundColor:
                                p.student.gender === "M"
                                  ? "var(--mp-primary-soft)"
                                  : "var(--mp-warning-soft)",
                              color:
                                p.student.gender === "M"
                                  ? "var(--mp-primary)"
                                  : "var(--mp-warning)",
                            }}
                          >
                            {p.student.gender === "M" ? "男" : "女"}
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor:
                                p.tierColor === "emerald"
                                  ? "var(--mp-success-soft)"
                                  : p.tierColor === "blue"
                                  ? "var(--mp-primary-soft)"
                                  : "var(--mp-warning-soft)",
                              color:
                                p.tierColor === "emerald"
                                  ? "var(--mp-success)"
                                  : p.tierColor === "blue"
                                  ? "var(--mp-primary)"
                                  : "var(--mp-warning)",
                            }}
                          >
                            {p.tierLabel}
                          </span>
                          <span className="text-[10.5px]" style={{ color: "var(--mp-text-muted)" }}>
                            基线 {p.student.baselineScore ?? "-"} · 已出 {p.student.appearCount ?? 0} 场
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleSubstituteInPreview(row.stageId, row.teamId, p.student.id)
                          }
                          className="rounded border px-1.5 py-0.5 text-[10.5px] hover:border-[var(--mp-primary)]"
                          style={{
                            borderColor: "var(--mp-border)",
                            color: "var(--mp-primary)",
                          }}
                        >
                          同档平替
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end border-t pt-4" style={{ borderColor: "var(--mp-border)" }}>
          <button
            type="button"
            onClick={() =>
              navigate(`/fitness/page/schedule?tournamentId=${encodeURIComponent(tournament.id)}`)
            }
            className="mp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium"
          >
            <span>下一步：赛程排期</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 新增阶段弹窗：先选「成绩排位」还是「两方对阵」，再选具体赛制 */}
      <FitnessModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        maxWidthClass="max-w-[500px]"
      >
        <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: "var(--mp-border)" }}>
          <h3 className="text-[16px] font-semibold">新增比赛阶段</h3>
          <button type="button" onClick={() => setAddOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-5 text-[13px]">
          <div>
            <label className="mb-1.5 block font-medium">阶段名称</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2"
              style={stageFieldStyle}
            />
          </div>

          <div>
            <label className="mb-1.5 block font-medium">① 本阶段比拼形式</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!supportsRanking}
                onClick={() => {
                  setNewStageKind("ranking");
                  setNewFormat("RANKING_ROUND");
                  setNewAdvanceCount(8);
                }}
                className="rounded-xl border p-3 text-left disabled:opacity-45"
                style={
                  newStageKind === "ranking"
                    ? {
                        backgroundColor: "var(--mp-warning-soft)",
                        borderColor: "var(--mp-warning)",
                      }
                    : { borderColor: "var(--mp-border)" }
                }
              >
                <div className="font-semibold">成绩排位赛</div>
                <div className="mt-0.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                  按实测数据/得分统一排名取前 N 名
                </div>
              </button>

              <button
                type="button"
                disabled={!supportsVersus}
                onClick={() => {
                  setNewStageKind("versus");
                  setNewFormat("GROUP_ROUND_ROBIN");
                  setNewAdvanceCount(2);
                }}
                className="rounded-xl border p-3 text-left disabled:opacity-45"
                style={
                  newStageKind === "versus"
                    ? {
                        backgroundColor: "var(--mp-primary-soft)",
                        borderColor: "var(--mp-primary)",
                      }
                    : { borderColor: "var(--mp-border)" }
                }
              >
                <div className="font-semibold">两方对阵赛</div>
                <div className="mt-0.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                  两两配对直接 PK 定胜负
                </div>
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-medium">② 具体赛制</label>
              <select
                value={newFormat}
                onChange={(e) => setNewFormat(e.target.value as StageFormat)}
                className="w-full rounded-lg border px-3 py-2"
                style={stageFieldStyle}
              >
                {newStageKind === "ranking" ? (
                  <option value="RANKING_ROUND">集中测试成绩排位赛</option>
                ) : (
                  <>
                    <option value="GROUP_ROUND_ROBIN">分组单循环赛</option>
                    <option value="SINGLE_ROUND_ROBIN">全组单循环赛</option>
                    <option value="KNOCKOUT">单败淘汰赛</option>
                  </>
                )}
              </select>
            </div>

            {newFormat !== "KNOCKOUT" && (
              <div>
                <label className="mb-1.5 block font-medium">
                  {newFormat === "RANKING_ROUND" ? "晋级下阶段名额" : "每组出线名额"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={32}
                  value={newAdvanceCount}
                  onChange={(e) => setNewAdvanceCount(Number(e.target.value) || 2)}
                  className="w-full rounded-lg border px-3 py-2"
                  style={stageFieldStyle}
                />
              </div>
            )}
          </div>

          <div className="mp-subtle-panel space-y-2 p-3">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={newSampleEnabled}
                onChange={(e) => setNewSampleEnabled(e.target.checked)}
              />
              <span>启用分档点将（每场按成绩档位动态抽人）</span>
            </label>
            {newSampleEnabled && (
              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                <select
                  value={newTierStrategy}
                  onChange={(e) => setNewTierStrategy(e.target.value as TierStrategy)}
                  className="rounded border px-2 py-1"
                  style={stageFieldStyle}
                >
                  <option value="CLASS_TERTILES">班内均分 3 档</option>
                  <option value="GB_FOUR_TIERS">国标体测 4 档</option>
                </select>
                <span>每场点</span>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={newSampleSize}
                  onChange={(e) => setNewSampleSize(Number(e.target.value))}
                  className="w-16 rounded border px-2 py-1 text-center"
                  style={stageFieldStyle}
                />
                <span>人</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newBalanceGender}
                    onChange={(e) => setNewBalanceGender(e.target.checked)}
                  />
                  <span>男女二维均衡</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newFairRotation}
                    onChange={(e) => setNewFairRotation(e.target.checked)}
                  />
                  <span>最少出场轮换</span>
                </label>
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t px-5 py-3.5" style={{ borderColor: "var(--mp-border)" }}>
          <button
            type="button"
            onClick={() => setAddOpen(false)}
            className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              const stg = addStageToUnit(
                tournament.id,
                selectedUnitId,
                newName,
                newFormat,
                {
                  enabled: newSampleEnabled,
                  sampleSize: newSampleSize,
                  balanceGender: newBalanceGender,
                  tierStrategy: newTierStrategy,
                  fairRotation: newFairRotation,
                },
                newAdvanceCount
              );
              generateMatchesForStage(stg.id);
              toast.success("已创建阶段并生成赛程");
              setAddOpen(false);
            }}
            className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
          >
            创建并生成赛程
          </button>
        </div>
      </FitnessModal>

      {/* A+B 互通：补充占位签位弹窗 */}
      <FitnessModal
        open={Boolean(slotModalOpen && currentUnit)}
        onClose={() => setSlotModalOpen(false)}
        maxWidthClass="max-w-[420px]"
      >
        {currentUnit && (
          <div className="space-y-4 p-5 text-[12.5px]">
            <h3 className="text-[16px] font-semibold">补充占位签位（与报名页互通）</h3>
            <p style={{ color: "var(--mp-text-muted)" }}>
              先生成占位签位即可排定赛程对阵表；待报名收齐后再回到「报名参赛」页一键抽签或指派真实球队。
            </p>
            <div className="flex flex-wrap gap-2">
              {[4, 6, 8, 12, 16].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setSlotCountInput(cnt)}
                  className="rounded-lg border px-3 py-1.5"
                  style={
                    slotCountInput === cnt
                      ? {
                          backgroundColor: "var(--mp-primary)",
                          borderColor: "var(--mp-primary)",
                          color: "#ffffff",
                        }
                      : stageFieldStyle
                  }
                >
                  {cnt} 队
                </button>
              ))}
            </div>
            <div>
              <label className="mb-1 block font-medium">自定义新增签位数</label>
              <input
                type="number"
                min={2}
                max={32}
                value={slotCountInput}
                onChange={(e) => setSlotCountInput(Number(e.target.value) || 8)}
                className="w-full rounded-lg border px-3 py-2"
                style={stageFieldStyle}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSlotModalOpen(false)}
                className="mp-btn-secondary px-3 py-1.5"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const added = createPlaceholderSlots(
                    tournament.id,
                    currentUnit.id,
                    slotCountInput
                  );
                  setSlotModalOpen(false);
                  toast.success(`已补充 ${added} 个占位签位`);
                }}
                className="mp-btn-primary px-4 py-1.5"
              >
                确认生成
              </button>
            </div>
          </div>
        )}
      </FitnessModal>
    </div>
  );
}
