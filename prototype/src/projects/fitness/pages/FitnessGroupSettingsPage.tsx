import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Layers,
  ListChecks,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Unlock,
  Users,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { getFitnessActivityById } from "../activityData";
import { FitnessModal } from "../components/FitnessModal";
import { MixedGenderRatioEditor } from "../components/MixedGenderRatioEditor";
import { SportRulesEditor } from "../components/SportRulesEditor";
import { TournamentContextBar } from "../components/TournamentContextBar";
import {
  GENDER_LABEL,
  PARTICIPANT_UNIT_LABEL,
  SCORING_KIND_LABEL,
  formatRuleSummary,
  getSportLibraryItemById,
  getTeamFieldConfig,
  useSportLibrary,
  type GenderGroup,
  type SportLibraryItem,
  type SportRules,
} from "../sportLibraryStore";
import {
  ALL_GRADES,
  DEFAULT_GRADE_U_AGE,
  DEFAULT_U_AGE_GRADE,
  GRADE_PRESETS,
  U_AGE_PRESETS,
  addDivisionsToTournament,
  assignSportsToTargets,
  batchSetSportSubGroups,
  batchSetSubGroupSports,
  canToggleSportEntryForm,
  computeBirthDateForU,
  createDefaultMixedGenderRule,
  findUnitForMatrixCell,
  formatDivisionEligibility,
  formatMixedGenderRuleSummary,
  getDefaultEntryFormForSport,
  getEffectiveDivisions,
  getEffectiveSelectedSports,
  getFitnessTournamentById,
  hasCustomRuleOverride,
  isGenderCompatibleWithSport,
  removeDivisionFromTournament,
  removeSportFromTournament,
  removeSubGroupFromTournament,
  removeTournamentUnit,
  resolveEffectiveSportRules,
  setTournamentSelectedSports,
  syncSportRuleAcrossTournament,
  toggleMatrixCell,
  toggleTournamentUnitLock,
  updateTournamentUnit,
  useActiveTournamentId,
  useFitnessTournaments,
  type DivisionMode,
  type EntryFormMode,
  type MixedGenderRule,
  type TournamentCompetitionUnit,
  type TournamentDivision,
  type TournamentSubGroup,
  type TournamentUnitRuleOverride,
} from "../tournamentStore";

const ALL_GENDERS: GenderGroup[] = ["MALE", "FEMALE", "MIXED", "OPEN"];

const fieldStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border)",
  color: "var(--mp-text)",
};

function formatUnitRuleLine(
  unit: TournamentCompetitionUnit,
  lib?: SportLibraryItem
): string {
  if (!lib) return unit.ruleOverride?.note || "默认规则";
  const effectiveRules = resolveEffectiveSportRules(unit, lib);
  const baseSummary = formatRuleSummary({ ...lib, rules: effectiveRules });
  const effectiveEntry =
    unit.entryForm ?? (unit.playMode === "INDIVIDUAL_RANKING" ? "INDIVIDUAL" : "TEAM");

  const parts: string[] = [];
  if (unit.gender === "MIXED") {
    parts.push(formatMixedGenderRuleSummary(unit.mixedGenderRule, lib.participantUnit));
  }
  parts.push(baseSummary);
  if (
    lib.scoringKind === "METRIC" &&
    effectiveEntry === "TEAM" &&
    effectiveRules.metric?.aggregateMethod
  ) {
    parts.push(effectiveRules.metric.aggregateMethod === "SUM" ? "累计总和" : "平均分");
  }
  if (unit.ruleOverride?.note?.trim()) {
    parts.push(unit.ruleOverride.note.trim());
  }
  return parts.join(" · ");
}

type PickerScope =
  | { mode: "batch" }
  | { mode: "division"; division: TournamentDivision }
  | { mode: "subgroup"; division: TournamentDivision; subGroup: TournamentSubGroup };

export function FitnessGroupSettingsPage() {
  const navigate = useNavigate();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const libraryItems = useSportLibrary();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];

  const linkedActivity =
    tournament?.ownershipMode === "activity_linked" && tournament.activityId
      ? getFitnessActivityById(tournament.activityId)
      : undefined;
  const activityRefIds = React.useMemo(
    () => new Set(linkedActivity?.selectedItemIds ?? []),
    [linkedActivity]
  );
  const hasActivityRefs = activityRefIds.size > 0;
  const isActivityRestricted =
    hasActivityRefs && linkedActivity?.projectScopeMode === "restricted";

  const [collapsedDivIds, setCollapsedDivIds] = React.useState<string[]>([]);
  const [collapsedSportIds, setCollapsedSportIds] = React.useState<string[]>([]);
  const [viewMode, setViewMode] = React.useState<"by-sport" | "by-division">("by-sport");

  // 弹窗 4：管理赛事参赛项目池
  const [poolModalOpen, setPoolModalOpen] = React.useState(false);
  const [poolDraftIds, setPoolDraftIds] = React.useState<string[]>([]);
  const [poolKw, setPoolKw] = React.useState("");
  const [poolCategory, setPoolCategory] = React.useState("全部");

  // 弹窗 5：左右分栏主从批量挂载（替代宽表格矩阵）
  const [splitMapperOpen, setSplitMapperOpen] = React.useState(false);
  const [splitDirection, setSplitDirection] = React.useState<"by-sport" | "by-division">(
    "by-sport"
  );
  const [splitActiveSportId, setSplitActiveSportId] = React.useState("");
  const [splitActiveSubKey, setSplitActiveSubKey] = React.useState("");
  const [splitKw, setSplitKw] = React.useState("");

  // 弹窗 1：添加组别（按年级 / 按 U 组 / 自定义公开组 + 性别多选）
  const [groupModalOpen, setGroupModalOpen] = React.useState(false);
  const [divMode, setDivMode] = React.useState<"grade" | "age_u" | "open">("grade");
  const [batchGrades, setBatchGrades] = React.useState<string[]>(["三年级", "四年级"]);
  const [gradeWithAgeLimit, setGradeWithAgeLimit] = React.useState(false);
  const [gradeAgeMap, setGradeAgeMap] = React.useState<Record<string, number>>({});

  const [batchUList, setBatchUList] = React.useState<number[]>([11, 12]);
  const [uCutoff, setUCutoff] = React.useState<"jan1" | "sep1">("jan1");
  const [uWithGradeLimit, setUWithGradeLimit] = React.useState(false);
  const [uGradeMap, setUGradeMap] = React.useState<Record<number, string>>({});

  const [customGroupName, setCustomGroupName] = React.useState("全校公开组");
  const [batchGenders, setBatchGenders] = React.useState<GenderGroup[]>(["MALE", "FEMALE"]);

  // 弹窗 2：统一项目选择弹窗（承接 批量配项目 / 整组配项目 / 单性别小组加项目）
  const [pickerScope, setPickerScope] = React.useState<PickerScope | null>(null);
  const [pickerTargetDivIds, setPickerTargetDivIds] = React.useState<string[]>([]);
  const [pickerTargetGenders, setPickerTargetGenders] = React.useState<GenderGroup[]>([]);
  const [pickerKw, setPickerKw] = React.useState("");
  const [pickerCategory, setPickerCategory] = React.useState("全部");
  const [pickerOnlyNational, setPickerOnlyNational] = React.useState(false);
  const [pickerSelections, setPickerSelections] = React.useState<Record<string, EntryFormMode>>(
    {}
  );
  const [pickerMixedRules, setPickerMixedRules] = React.useState<Record<string, MixedGenderRule>>(
    {}
  );

  // 弹窗 3：单元格规则微调（与项目库全参数 1:1 对齐 + 恢复默认）
  const [overrideUnit, setOverrideUnit] = React.useState<TournamentCompetitionUnit | null>(null);
  const [ovEntryForm, setOvEntryForm] = React.useState<EntryFormMode>("TEAM");
  const [ovMixedRule, setOvMixedRule] = React.useState<MixedGenderRule | undefined>(undefined);
  const [ovRules, setOvRules] = React.useState<SportRules | null>(null);
  const [ovNote, setOvNote] = React.useState<string>("");
  const [ovResetKey, setOvResetKey] = React.useState<number>(0);

  const enabledLibraryItems = React.useMemo(() => {
    const base = libraryItems.filter(
      (i) => i.enabled && i.applicableScenes.includes("tournament")
    );
    if (isActivityRestricted) {
      const restricted = base.filter((i) => activityRefIds.has(i.id));
      return restricted.length > 0 ? restricted : base;
    }
    if (hasActivityRefs) {
      return [...base].sort((a, b) => {
        const ar = activityRefIds.has(a.id) ? 0 : 1;
        const br = activityRefIds.has(b.id) ? 0 : 1;
        return ar - br;
      });
    }
    return base;
  }, [libraryItems, isActivityRestricted, hasActivityRefs, activityRefIds]);

  const pickerCategories = React.useMemo(
    () => ["全部", ...Array.from(new Set(enabledLibraryItems.map((i) => i.sportCategory)))],
    [enabledLibraryItems]
  );

  const filteredPickerItems = React.useMemo(() => {
    const kw = pickerKw.trim().toLowerCase();
    return enabledLibraryItems.filter((item) => {
      if (
        pickerScope?.mode === "subgroup" &&
        !isGenderCompatibleWithSport(pickerScope.subGroup.gender, item.id)
      ) {
        return false;
      }
      if (pickerCategory !== "全部" && item.sportCategory !== pickerCategory) return false;
      if (pickerOnlyNational && !item.isNationalStandard) return false;
      if (!kw) return true;
      return (
        item.name.toLowerCase().includes(kw) ||
        item.sportCategory.toLowerCase().includes(kw)
      );
    });
  }, [enabledLibraryItems, pickerScope, pickerCategory, pickerOnlyNational, pickerKw]);

  const divisions = React.useMemo(
    () => (tournament ? getEffectiveDivisions(tournament) : []),
    [tournament]
  );
  const selectedSports = React.useMemo(
    () => (tournament ? getEffectiveSelectedSports(tournament) : []),
    [tournament]
  );

  // 切换赛事时默认智能视图：单项默认「按项目看」，多项也可自由切换
  React.useEffect(() => {
    if (!tournament) return;
    setViewMode(selectedSports.length <= 1 ? "by-sport" : "by-division");
  }, [tournament?.id]);

  const availablePickerGenders = React.useMemo<GenderGroup[]>(() => {
    if (!pickerScope) return [];
    const set = new Set<GenderGroup>();
    if (pickerScope.mode === "batch") {
      const targetIds = new Set(pickerTargetDivIds);
      divisions
        .filter((d) => targetIds.has(d.id))
        .forEach((d) => d.subGroups.forEach((sg) => set.add(sg.gender)));
    } else if (pickerScope.mode === "division") {
      pickerScope.division.subGroups.forEach((sg) => set.add(sg.gender));
    }
    return ALL_GENDERS.filter((g) => set.has(g));
  }, [pickerScope, pickerTargetDivIds, divisions]);

  if (!tournament) {
    return <TournamentContextBar currentStep="group-settings" />;
  }

  const totalSubGroups = divisions.reduce((acc, d) => acc + d.subGroups.length, 0);
  const allDivCollapsed =
    divisions.length > 0 && collapsedDivIds.length >= divisions.length;
  const allSportCollapsed =
    selectedSports.length > 0 && collapsedSportIds.length >= selectedSports.length;
  const allCollapsed = viewMode === "by-sport" ? allSportCollapsed : allDivCollapsed;

  const toggleCollapseDiv = (divId: string) => {
    setCollapsedDivIds((prev) =>
      prev.includes(divId) ? prev.filter((id) => id !== divId) : [...prev, divId]
    );
  };

  const toggleCollapseSport = (sportId: string) => {
    setCollapsedSportIds((prev) =>
      prev.includes(sportId) ? prev.filter((id) => id !== sportId) : [...prev, sportId]
    );
  };

  /** 取某个一级大组下所有去重项目 */
  const getDivisionUniqueSports = (div: TournamentDivision) => {
    const units = tournament.competitionUnits.filter(
      (u) => u.divisionId === div.id || u.gradeLabel === div.name
    );
    const seen = new Set<string>();
    const names: string[] = [];
    units.forEach((u) => {
      if (seen.has(u.sportItemId)) return;
      seen.add(u.sportItemId);
      names.push(getSportLibraryItemById(u.sportItemId)?.name ?? u.sportItemId);
    });
    return names;
  };

  /** 取某个二级性别小组下的全部设项单元 */
  const getSubGroupUnits = (div: TournamentDivision, sg: TournamentSubGroup) =>
    tournament.competitionUnits.filter(
      (u) =>
        u.subGroupId === sg.id ||
        ((u.divisionId === div.id || u.gradeLabel === div.name) && u.gender === sg.gender)
    );

  const openPoolModal = () => {
    setPoolDraftIds(selectedSports.map((s) => s.sportItemId));
    setPoolKw("");
    setPoolCategory("全部");
    setPoolModalOpen(true);
  };

  const openSplitMapper = (
    direction: "by-sport" | "by-division" = viewMode,
    focusSportId?: string,
    focusSubKey?: string
  ) => {
    if (selectedSports.length === 0) {
      openPoolModal();
      toast.info("请先往赛事项目池中添加至少 1 个参赛项目");
      return;
    }
    if (divisions.length === 0) {
      setGroupModalOpen(true);
      toast.info("请先添加公共参赛组别");
      return;
    }
    const firstDiv = divisions[0];
    const firstSg = firstDiv?.subGroups[0];
    setSplitDirection(direction);
    setSplitActiveSportId(focusSportId || selectedSports[0]?.sportItemId || "");
    setSplitActiveSubKey(
      focusSubKey || (firstDiv && firstSg ? `${firstDiv.id}::${firstSg.id}` : "")
    );
    setSplitKw("");
    setSplitMapperOpen(true);
  };

  const handleBatchAddDivisions = () => {
    if (batchGenders.length === 0) {
      toast.error("请至少选择一个性别");
      return;
    }

    const toCreate: Array<{
      name: string;
      eligibility: {
        mode: DivisionMode;
        grades?: string[];
        uAge?: number;
        birthDateAfter?: string;
      };
      genders: GenderGroup[];
    }> = [];

    if (divMode === "grade") {
      if (batchGrades.length === 0) {
        toast.error("请至少选择一个年级");
        return;
      }
      batchGrades.forEach((g) => {
        if (gradeWithAgeLimit) {
          const uAge = gradeAgeMap[g] ?? DEFAULT_GRADE_U_AGE[g] ?? 10;
          const bd = computeBirthDateForU(uAge, uCutoff);
          toCreate.push({
            name: `${g}(U${uAge})`,
            eligibility: {
              mode: "composite",
              grades: [g],
              uAge,
              birthDateAfter: bd,
            },
            genders: batchGenders,
          });
        } else {
          toCreate.push({
            name: g,
            eligibility: { mode: "grade", grades: [g] },
            genders: batchGenders,
          });
        }
      });
    } else if (divMode === "age_u") {
      if (batchUList.length === 0) {
        toast.error("请至少选择一个 U 系列年龄组");
        return;
      }
      batchUList.forEach((u) => {
        const bd = computeBirthDateForU(u, uCutoff);
        const mappedGrade = uGradeMap[u] ?? DEFAULT_U_AGE_GRADE[u];
        toCreate.push({
          name: uWithGradeLimit && mappedGrade ? `U${u}(限${mappedGrade})` : `U${u}`,
          eligibility: {
            mode: uWithGradeLimit && mappedGrade ? "composite" : "age_u",
            ...(uWithGradeLimit && mappedGrade ? { grades: [mappedGrade] } : {}),
            uAge: u,
            birthDateAfter: bd,
          },
          genders: batchGenders,
        });
      });
    } else {
      if (!customGroupName.trim()) {
        toast.error("请填写自定义组别名称");
        return;
      }
      toCreate.push({
        name: customGroupName.trim(),
        eligibility: { mode: "open" },
        genders: batchGenders,
      });
    }

    const res = addDivisionsToTournament(tournament.id, toCreate);
    setGroupModalOpen(false);
    if (res.addedDivisions > 0 || res.addedSubGroups > 0) {
      toast.success(
        res.autoAssignedUnits > 0
          ? `已添加 ${res.addedDivisions} 个组别（${res.addedSubGroups} 个小组），并自动挂载了 ${res.autoAssignedUnits} 个单项目设项`
          : `已添加 ${res.addedDivisions} 个组别（${res.addedSubGroups} 个小组）`
      );
    } else {
      toast.info("所选组别已存在");
    }
  };

  const openPicker = (scope: PickerScope) => {
    setPickerScope(scope);
    setPickerKw("");
    setPickerCategory("全部");
    setPickerOnlyNational(false);
    setPickerSelections({});
    setPickerMixedRules({});
    if (scope.mode === "batch") {
      setPickerTargetDivIds(divisions.map((d) => d.id));
      const genderSet = new Set<GenderGroup>();
      divisions.forEach((d) => d.subGroups.forEach((sg) => genderSet.add(sg.gender)));
      setPickerTargetGenders(ALL_GENDERS.filter((g) => genderSet.has(g)));
    } else if (scope.mode === "division") {
      setPickerTargetGenders(scope.division.subGroups.map((sg) => sg.gender));
    } else {
      setPickerTargetGenders([scope.subGroup.gender]);
    }
  };

  const handleConfirmAssignSports = () => {
    const selectedItems = Object.entries(pickerSelections).map(([sportItemId, entryForm]) => ({
      sportItemId,
      entryForm,
      mixedGenderRule: pickerMixedRules[sportItemId],
    }));
    if (!pickerScope || selectedItems.length === 0) {
      toast.error("请至少勾选一个项目");
      return;
    }

    if (pickerScope.mode === "batch") {
      if (pickerTargetDivIds.length === 0) {
        toast.error("请至少选择一个目标组别");
        return;
      }
      const chosenGenders = pickerTargetGenders.filter((g) =>
        availablePickerGenders.includes(g)
      );
      if (availablePickerGenders.length > 0 && chosenGenders.length === 0) {
        toast.error("请至少选择一个目标性别小组");
        return;
      }
      const res = assignSportsToTargets(tournament.id, selectedItems, {
        mode: "divisions",
        divisionIds: pickerTargetDivIds,
        genders: chosenGenders,
      });
      setPickerScope(null);
      toast.success(
        res.addedUnits > 0
          ? `已添加 ${res.addedUnits} 个参赛设项${
              res.skippedIncompatible > 0 ? "（不适用性别或个人形态已跳过）" : ""
            }`
          : "所选项目均已存在或不适用"
      );
      return;
    }

    if (pickerScope.mode === "division") {
      const needGenderPick = pickerScope.division.subGroups.length >= 2;
      const chosenGenders = pickerTargetGenders.filter((g) =>
        availablePickerGenders.includes(g)
      );
      if (needGenderPick && chosenGenders.length === 0) {
        toast.error("请至少选择一个目标性别小组");
        return;
      }
      const res = assignSportsToTargets(tournament.id, selectedItems, {
        mode: "divisions",
        divisionIds: [pickerScope.division.id],
        genders: needGenderPick ? chosenGenders : undefined,
      });
      setPickerScope(null);
      toast.success(
        res.addedUnits > 0
          ? `已为「${pickerScope.division.name}」配置 ${res.addedUnits} 个设项${
              res.skippedIncompatible > 0 ? "（不适用性别或个人形态已跳过）" : ""
            }`
          : "所选项目均已存在或不适用"
      );
      return;
    }

    const res = assignSportsToTargets(tournament.id, selectedItems, {
      mode: "subgroup",
      divisionId: pickerScope.division.id,
      subGroupId: pickerScope.subGroup.id,
    });
    setPickerScope(null);
    if (res.addedUnits > 0) {
      toast.success(`已添加 ${res.addedUnits} 个项目`);
    } else {
      toast.info("所选项目已存在或不支持该性别小组");
    }
  };

  const openOverrideModal = (unit: TournamentCompetitionUnit, lib?: SportLibraryItem) => {
    setOverrideUnit(unit);
    const defaultEntry: EntryFormMode =
      unit.entryForm ?? (unit.playMode === "INDIVIDUAL_RANKING" ? "INDIVIDUAL" : "TEAM");
    setOvEntryForm(
      unit.gender === "MIXED" && lib?.participantUnit !== "PAIR" ? "TEAM" : defaultEntry
    );
    const effective = lib ? resolveEffectiveSportRules(unit, lib) : null;
    setOvRules(effective);
    setOvMixedRule(
      unit.gender === "MIXED"
        ? unit.mixedGenderRule
          ? (JSON.parse(JSON.stringify(unit.mixedGenderRule)) as MixedGenderRule)
          : createDefaultMixedGenderRule(unit.sportItemId, effective ?? undefined)
        : undefined
    );
    setOvNote(unit.ruleOverride?.note ?? "");
    setOvResetKey((k) => k + 1);
  };

  const resetOverrideToDefault = () => {
    if (!overrideUnit) return;
    const lib = getSportLibraryItemById(overrideUnit.sportItemId);
    if (!lib) return;
    setOvEntryForm(
      overrideUnit.gender === "MIXED" && lib.participantUnit !== "PAIR"
        ? "TEAM"
        : getDefaultEntryFormForSport(lib.id)
    );
    setOvRules(JSON.parse(JSON.stringify(lib.rules)) as SportRules);
    setOvMixedRule(
      overrideUnit.gender === "MIXED"
        ? createDefaultMixedGenderRule(lib.id, lib.rules)
        : undefined
    );
    setOvNote("");
    setOvResetKey((k) => k + 1);
    toast.info("已恢复为项目库默认参数，点击保存生效");
  };

  const saveOverrideModal = () => {
    if (!overrideUnit) return;
    const lib = getSportLibraryItemById(overrideUnit.sportItemId);
    const nextPlayMode =
      ovEntryForm === "INDIVIDUAL"
        ? "INDIVIDUAL_RANKING"
        : lib?.supportedPlayModes.includes("HEAD_TO_HEAD_VS")
        ? "HEAD_TO_HEAD_VS"
        : "TEAM_AGG_RANKING";

    const trimmedNote = ovNote.trim();
    const isSameAsDefault =
      Boolean(lib && ovRules) &&
      !trimmedNote &&
      JSON.stringify(ovRules) === JSON.stringify(lib!.rules);

    let nextOverride: TournamentUnitRuleOverride | undefined;
    if (!isSameAsDefault) {
      nextOverride = {
        ...(ovRules
          ? { customRules: JSON.parse(JSON.stringify(ovRules)) as SportRules }
          : {}),
        ...(ovRules?.metric
          ? {
              durationSec: ovRules.metric.durationSec,
              aggregateMethod: ovRules.metric.aggregateMethod,
            }
          : {}),
        ...(ovRules?.duration
          ? {
              periods: ovRules.duration.periods,
              periodMinutes: ovRules.duration.periodMinutes,
              breakMinutes: ovRules.duration.breakMinutes,
            }
          : {}),
        ...(ovRules?.setRule
          ? {
              bestOfSets: ovRules.setRule.bestOfSets,
            }
          : {}),
        note: trimmedNote || undefined,
      };
    }

    const fieldCfg = lib ? getTeamFieldConfig(lib, ovRules ?? undefined) : { hasBench: false };
    const normalizedMixedRule =
      overrideUnit.gender === "MIXED" && ovMixedRule
        ? !fieldCfg.hasBench && ovMixedRule.onFieldEnabled
          ? { ...ovMixedRule, onFieldEnabled: false }
          : ovMixedRule
        : undefined;

    updateTournamentUnit(tournament.id, overrideUnit.id, {
      entryForm: ovEntryForm,
      playMode: nextPlayMode,
      ...(overrideUnit.gender === "MIXED" ? { mixedGenderRule: normalizedMixedRule } : {}),
      ruleOverride: nextOverride,
    });
    toast.success(isSameAsDefault ? "已恢复项目库默认规则" : "已保存微调规则");
    setOverrideUnit(null);
  };

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="group-settings" />

      {/* 顶部条 1：本赛事参赛项目池（承接活动项目库 / 平台项目库） */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold">本赛事参赛项目池</span>
          <span
            className="rounded px-2 py-0.5 text-[11px]"
            style={{
              backgroundColor: "var(--mp-primary-soft)",
              color: "var(--mp-primary)",
            }}
          >
            {isActivityRestricted
              ? `来自活动「${linkedActivity?.name ?? ""}」· 严格子集`
              : hasActivityRefs
              ? `优先关联活动「${linkedActivity?.name ?? ""}」`
              : "来自平台标准项目库"}
          </span>

          {selectedSports.length === 0 ? (
            <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
              尚未选择参赛项目，请先点击右侧添加项目
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedSports.map((col) => {
                const lib = getSportLibraryItemById(col.sportItemId);
                const mountedCount = tournament.competitionUnits.filter(
                  (u) => u.sportItemId === col.sportItemId
                ).length;
                const hasLocked = tournament.competitionUnits.some(
                  (u) => u.sportItemId === col.sportItemId && u.locked
                );
                return (
                  <span
                    key={col.sportItemId}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px]"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderColor: "var(--mp-border)",
                    }}
                  >
                    <span className="font-medium">{lib?.name ?? col.sportItemId}</span>
                    <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      · 已挂 {mountedCount} 组
                    </span>
                    <button
                      type="button"
                      disabled={hasLocked}
                      onClick={() => {
                        if (!removeSportFromTournament(tournament.id, col.sportItemId)) {
                          toast.error("该项目下已有锁定设项，不可从项目池移除");
                        } else {
                          toast.success(`已从赛事项目池移除「${lib?.name ?? col.sportItemId}」`);
                        }
                      }}
                      className="rounded p-0.5 opacity-60 hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-25"
                      title={hasLocked ? "下含已锁定设项，不可移除" : "从本项目池移除"}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={openPoolModal}
          className="mp-btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>管理参赛项目</span>
        </button>
      </section>

      {/* 工具栏：双视图切换 + 批量挂载 / 添加组别 */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[17px] font-semibold">组别与项目</h1>
          <span
            className="rounded px-2 py-0.5 text-[11.5px]"
            style={{
              backgroundColor: "var(--mp-card-subtle)",
              color: "var(--mp-text-muted)",
            }}
          >
            {selectedSports.length} 项目 · {divisions.length} 大组 · {totalSubGroups} 小组 ·{" "}
            {tournament.competitionUnits.length} 设项
          </span>

          <div
            className="flex rounded-lg border p-0.5 text-[12px]"
            style={{ borderColor: "var(--mp-border)", backgroundColor: "var(--mp-card-subtle)" }}
          >
            <button
              type="button"
              onClick={() => setViewMode("by-sport")}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors"
              style={
                viewMode === "by-sport"
                  ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                  : { color: "var(--mp-text-secondary)" }
              }
            >
              <Layers className="h-3.5 w-3.5" />
              <span>按项目看</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("by-division")}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors"
              style={
                viewMode === "by-division"
                  ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                  : { color: "var(--mp-text-secondary)" }
              }
            >
              <Users className="h-3.5 w-3.5" />
              <span>按组别看</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {((viewMode === "by-sport" && selectedSports.length > 0) ||
            (viewMode === "by-division" && divisions.length > 0)) && (
            <button
              type="button"
              onClick={() => {
                if (viewMode === "by-sport") {
                  setCollapsedSportIds(
                    allSportCollapsed ? [] : selectedSports.map((s) => s.sportItemId)
                  );
                } else {
                  setCollapsedDivIds(allDivCollapsed ? [] : divisions.map((d) => d.id));
                }
              }}
              className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
            >
              {allCollapsed ? (
                <>
                  <ChevronsUpDown className="h-3.5 w-3.5" />
                  <span>全部展开</span>
                </>
              ) : (
                <>
                  <ChevronsDownUp className="h-3.5 w-3.5" />
                  <span>全部收起</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => openSplitMapper(viewMode)}
            className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>批量挂载（组别×项目）</span>
          </button>
          <button
            type="button"
            onClick={() => setGroupModalOpen(true)}
            className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium"
          >
            <Plus className="h-4 w-4" />
            <span>添加公共组别</span>
          </button>
        </div>
      </section>

      {/* 视图 A：按项目看（项目 → 组别） */}
      {viewMode === "by-sport" ? (
        selectedSports.length === 0 ? (
          <section className="mp-card flex min-h-[240px] flex-col items-center justify-center p-8 text-center">
            <Layers className="mb-2 h-8 w-8 opacity-35" />
            <div className="text-[14.5px] font-medium">本赛事暂未选择参赛项目</div>
            <p className="mt-1 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
              先选定项目池，再添加公共组别即可自动生成或按需勾选
            </p>
            <button
              type="button"
              onClick={openPoolModal}
              className="mp-btn-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-[13px]"
            >
              <Plus className="h-4 w-4" />
              <span>管理参赛项目</span>
            </button>
          </section>
        ) : (
          <div className="space-y-3">
            {selectedSports.map((col) => {
              const lib = getSportLibraryItemById(col.sportItemId);
              const isCollapsed = collapsedSportIds.includes(col.sportItemId);
              const unitsForSport = tournament.competitionUnits.filter(
                (u) => u.sportItemId === col.sportItemId
              );

              return (
                <section key={col.sportItemId} className="mp-card overflow-hidden">
                  {/* 项目父行 */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderBottom: isCollapsed ? undefined : "1px solid var(--mp-border)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCollapseSport(col.sportItemId)}
                      className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 text-left"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4 shrink-0 opacity-65" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 opacity-65" />
                      )}
                      <span className="text-[15px] font-semibold">
                        {lib?.name ?? col.sportItemId}
                      </span>
                      {lib && (
                        <span
                          className="rounded px-2 py-0.5 text-[11px]"
                          style={{
                            backgroundColor: "var(--mp-card-bg)",
                            color: "var(--mp-text-muted)",
                          }}
                        >
                          {lib.sportCategory} · {SCORING_KIND_LABEL[lib.scoringKind]}
                        </span>
                      )}
                      <span
                        className="rounded px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: "var(--mp-primary-soft)",
                          color: "var(--mp-primary)",
                        }}
                      >
                        已挂 {unitsForSport.length} 个组别
                      </span>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {unitsForSport.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const cnt = syncSportRuleAcrossTournament(
                              tournament.id,
                              unitsForSport[0].id
                            );
                            toast.success(
                              cnt > 0
                                ? `已将「${unitsForSport[0].gradeLabel}」的微调规则同步至其他 ${cnt} 个未锁定组别`
                                : "其他组别均已锁定或无需同步"
                            );
                          }}
                          className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px]"
                        >
                          <Copy className="h-3 w-3" />
                          <span>同步首组规则给全部</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openSplitMapper("by-sport", col.sportItemId)}
                        className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium"
                      >
                        <ListChecks className="h-3.5 w-3.5" />
                        <span>勾选组别</span>
                      </button>
                    </div>
                  </div>

                  {/* 该项目下挂载的组别小项卡片网格 */}
                  {!isCollapsed && (
                    <div className="p-4">
                      {unitsForSport.length === 0 ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed p-4 text-[12.5px]" style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}>
                          <span>
                            {divisions.length === 0
                              ? "尚未创建公共组别，请先点击右上角「添加公共组别」"
                              : "当前项目尚未挂载到任何组别，可点击右上角「勾选组别」批量勾选"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              divisions.length === 0
                                ? setGroupModalOpen(true)
                                : openSplitMapper("by-sport", col.sportItemId)
                            }
                            className="mp-btn-primary px-3 py-1 text-[12px]"
                          >
                            {divisions.length === 0 ? "+ 添加公共组别" : "去勾选组别"}
                          </button>
                        </div>
                      ) : (
                        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                          {unitsForSport.map((u) => {
                            const div = divisions.find(
                              (d) => d.id === u.divisionId || d.name === u.gradeLabel
                            );
                            const isIndividual =
                              (u.entryForm ??
                                (u.playMode === "INDIVIDUAL_RANKING"
                                  ? "INDIVIDUAL"
                                  : "TEAM")) === "INDIVIDUAL";
                            const ruleSummary = formatUnitRuleLine(u, lib);
                            const isCustomized = hasCustomRuleOverride(u, lib);

                            return (
                              <div
                                key={u.id}
                                className="flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition-colors"
                                style={{
                                  backgroundColor: "var(--mp-card-subtle)",
                                  borderColor: u.locked
                                    ? "rgba(245, 158, 11, 0.45)"
                                    : "var(--mp-border)",
                                }}
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                      <span className="truncate text-[13.5px] font-semibold leading-snug">
                                        {u.gradeLabel} · {GENDER_LABEL[u.gender]}组
                                      </span>
                                      {isCustomized && (
                                        <span
                                          className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                                          style={{
                                            backgroundColor: "var(--mp-warning-soft)",
                                            color: "var(--mp-warning)",
                                          }}
                                        >
                                          已微调
                                        </span>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      disabled={Boolean(u.locked)}
                                      onClick={() => {
                                        if (removeTournamentUnit(tournament.id, u.id)) {
                                          toast.success("已移除该组别设项");
                                        }
                                      }}
                                      className={`-mr-1 -mt-0.5 shrink-0 rounded p-1 transition-opacity ${
                                        u.locked
                                          ? "cursor-not-allowed opacity-30"
                                          : "opacity-65 hover:bg-black/5 hover:opacity-100"
                                      }`}
                                      style={{
                                        color: u.locked
                                          ? "var(--mp-text-muted)"
                                          : "var(--mp-danger)",
                                      }}
                                      title={u.locked ? "已锁定，不可删除" : "移除设项"}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>

                                  {div && (
                                    <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                                      {formatDivisionEligibility(div.eligibility)}
                                    </div>
                                  )}

                                  <div className="flex min-w-0 items-center gap-1.5">
                                    <span
                                      className="shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                                      style={
                                        lib?.participantUnit === "PAIR"
                                          ? {
                                              backgroundColor: "var(--mp-purple-soft)",
                                              color: "var(--mp-purple)",
                                            }
                                          : isIndividual
                                          ? {
                                              backgroundColor: "var(--mp-success-soft)",
                                              color: "var(--mp-success)",
                                            }
                                          : {
                                              backgroundColor: "var(--mp-primary-soft)",
                                              color: "var(--mp-primary)",
                                            }
                                      }
                                    >
                                      {lib?.participantUnit === "PAIR"
                                        ? "双人"
                                        : isIndividual
                                        ? "个人"
                                        : "团体"}
                                    </span>
                                    <span
                                      className="min-w-0 truncate text-[11.5px]"
                                      style={{ color: "var(--mp-text-muted)" }}
                                      title={ruleSummary}
                                    >
                                      {ruleSummary}
                                    </span>
                                  </div>
                                </div>

                                <div
                                  className="flex items-center justify-between border-t pt-2"
                                  style={{ borderColor: "var(--mp-border)" }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = toggleTournamentUnitLock(tournament.id, u.id);
                                      toast.success(
                                        next ? "已锁定，防止误删" : "已解锁，可微调或删除"
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] transition-colors hover:bg-black/5"
                                    style={
                                      u.locked
                                        ? { color: "#f59e0b", fontWeight: 500 }
                                        : { color: "var(--mp-text-muted)" }
                                    }
                                    title={
                                      u.locked
                                        ? "已锁定：当前组别项目已开赛或已上锁，不可删除，点击解锁"
                                        : "未锁定：可微调参数或删除，点击上锁保护"
                                    }
                                  >
                                    {u.locked ? (
                                      <Lock className="h-3.5 w-3.5" />
                                    ) : (
                                      <Unlock className="h-3.5 w-3.5" />
                                    )}
                                    <span>{u.locked ? "锁定" : "未锁"}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openOverrideModal(u, lib)}
                                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px] opacity-75 transition-opacity hover:bg-black/5 hover:opacity-100"
                                    title="规则微调"
                                  >
                                    <Settings2 className="h-3.5 w-3.5" />
                                    <span>微调</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )
      ) : divisions.length === 0 ? (
        /* 视图 B：按组别看（空态） */
        <section className="mp-card flex min-h-[240px] flex-col items-center justify-center p-8 text-center">
          <Users className="mb-2 h-8 w-8 opacity-35" />
          <div className="text-[14.5px] font-medium">暂无公共参赛组别</div>
          <button
            type="button"
            onClick={() => setGroupModalOpen(true)}
            className="mp-btn-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-[13px]"
          >
            <Plus className="h-4 w-4" />
            <span>添加公共组别</span>
          </button>
        </section>
      ) : (
        /* 视图 B：按组别看（既有树形大组→性别小组→项目卡片） */
        <div className="space-y-3">
          {divisions.map((div) => {
            const isCollapsed = collapsedDivIds.includes(div.id);
            const eligText = formatDivisionEligibility(div.eligibility);
            const divSports = getDivisionUniqueSports(div);

            return (
              <section key={div.id} className="mp-card overflow-hidden">
                {/* 一级大组父行：名称 + 准入条件 + 大组项目汇总 */}
                <div
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderBottom: isCollapsed ? undefined : "1px solid var(--mp-border)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleCollapseDiv(div.id)}
                    className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 text-left"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4 shrink-0 opacity-65" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 opacity-65" />
                    )}
                    <span className="text-[15px] font-semibold">{div.name}</span>
                    <span
                      className="rounded px-2 py-0.5 text-[11px]"
                      style={{
                        backgroundColor: "var(--mp-card-bg)",
                        color: "var(--mp-text-muted)",
                      }}
                    >
                      {eligText}
                    </span>

                    {/* 一级组别项目汇总：收起也能一目了然 */}
                    {divSports.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {divSports.map((sportName) => (
                          <span
                            key={sportName}
                            className="rounded border px-2 py-0.5 text-[11px] font-medium"
                            style={{
                              backgroundColor: "var(--mp-card-bg)",
                              borderColor: "var(--mp-border)",
                              color: "var(--mp-text-secondary)",
                            }}
                          >
                            {sportName}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                        · 未配项目
                      </span>
                    )}
                  </button>

                  {/* 父行右侧操作：删除在左 → 整组配项目在右 */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!removeDivisionFromTournament(tournament.id, div.id)) {
                          toast.error("该组别已有开赛记录，不可删除");
                        } else {
                          toast.success(`已删除「${div.name}」`);
                        }
                      }}
                      className="mp-btn-secondary inline-flex items-center px-2 py-1 text-[12px]"
                      style={{ color: "var(--mp-danger)" }}
                      title="删除组别"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openPicker({ mode: "division", division: div })}
                      className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>整组配项目</span>
                    </button>
                  </div>
                </div>

                {/* 二级性别子行 + 树形连接线 + 明细项目胶囊 */}
                {!isCollapsed && (
                  <div>
                    {div.subGroups.map((sg, sIdx) => {
                      const isLastSub = sIdx === div.subGroups.length - 1;
                      const units = getSubGroupUnits(div, sg);

                      return (
                        <div
                          key={sg.id}
                          className="relative pl-[46px] pr-4 py-3"
                        >
                          {/* 树形竖干线：对齐父行箭头中心（16px + 8px = 24px） */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-[24px] top-0 w-px"
                            style={{
                              height: isLastSub ? "22px" : "100%",
                              backgroundColor: "var(--mp-border-strong)",
                            }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-[24px] top-[22px] h-px w-[14px]"
                            style={{ backgroundColor: "var(--mp-border-strong)" }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-[36px] top-[19.5px] h-[5px] w-[5px] rounded-full"
                            style={{ backgroundColor: "var(--mp-primary)" }}
                          />

                          <div
                            className="space-y-2.5 pb-3"
                            style={{
                              borderBottom: isLastSub ? "none" : "1px dashed var(--mp-border)",
                            }}
                          >
                            {/* 二级性别行头 */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[13.5px] font-semibold">
                                  {GENDER_LABEL[sg.gender]}组
                                </span>
                                <span
                                  className="text-[11.5px]"
                                  style={{ color: "var(--mp-text-muted)" }}
                                >
                                  {units.length} 项
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      !removeSubGroupFromTournament(
                                        tournament.id,
                                        div.id,
                                        sg.id
                                      )
                                    ) {
                                      toast.error("已有开赛记录，不可移除");
                                    }
                                  }}
                                  className="mp-btn-secondary inline-flex items-center px-1.5 py-1 text-[11.5px]"
                                  style={{ color: "var(--mp-danger)" }}
                                  title="移除性别小组"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openPicker({
                                      mode: "subgroup",
                                      division: div,
                                      subGroup: sg,
                                    })
                                  }
                                  className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px]"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>添加项目</span>
                                </button>
                              </div>
                            </div>

                            {/* 明细项目区块化卡片 */}
                            {units.length === 0 ? (
                              <div
                                className="text-[12px]"
                                style={{ color: "var(--mp-text-muted)" }}
                              >
                                暂未配置项目
                              </div>
                            ) : (
                              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                {units.map((u) => {
                                  const lib = getSportLibraryItemById(u.sportItemId);
                                  const isIndividual =
                                    (u.entryForm ??
                                      (u.playMode === "INDIVIDUAL_RANKING"
                                        ? "INDIVIDUAL"
                                        : "TEAM")) === "INDIVIDUAL";
                                  const ruleSummary = formatUnitRuleLine(u, lib);
                                  const isCustomized = hasCustomRuleOverride(u, lib);

                                  return (
                                    <div
                                      key={u.id}
                                      className="flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition-colors"
                                      style={{
                                        backgroundColor: "var(--mp-card-subtle)",
                                        borderColor: u.locked
                                          ? "rgba(245, 158, 11, 0.45)"
                                          : "var(--mp-border)",
                                      }}
                                    >
                                      <div className="space-y-1.5">
                                        {/* 第一行：项目名称 +（已微调标识）+ 右上角删除按钮 */}
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="flex min-w-0 items-center gap-1.5">
                                            <span className="truncate text-[13.5px] font-semibold leading-snug">
                                              {lib?.name ?? u.sportItemId}
                                            </span>
                                            {isCustomized && (
                                              <span
                                                className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                                                style={{
                                                  backgroundColor: "var(--mp-warning-soft)",
                                                  color: "var(--mp-warning)",
                                                }}
                                              >
                                                已微调
                                              </span>
                                            )}
                                          </div>
                                          <button
                                            type="button"
                                            disabled={Boolean(u.locked)}
                                            onClick={() => {
                                              if (removeTournamentUnit(tournament.id, u.id)) {
                                                toast.success("已移除项目");
                                              }
                                            }}
                                            className={`-mr-1 -mt-0.5 shrink-0 rounded p-1 transition-opacity ${
                                              u.locked
                                                ? "cursor-not-allowed opacity-30"
                                                : "opacity-65 hover:bg-black/5 hover:opacity-100"
                                            }`}
                                            style={{
                                              color: u.locked
                                                ? "var(--mp-text-muted)"
                                                : "var(--mp-danger)",
                                            }}
                                            title={u.locked ? "已锁定，不可删除" : "移除项目"}
                                          >
                                            <X className="h-3.5 w-3.5" />
                                          </button>
                                        </div>

                                        {/* 第二行：团体/个人/双人徽章 与 规则摘要同一行 */}
                                        <div className="flex min-w-0 items-center gap-1.5">
                                          <span
                                            className="shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                                            style={
                                              lib?.participantUnit === "PAIR"
                                                ? {
                                                    backgroundColor: "var(--mp-purple-soft)",
                                                    color: "var(--mp-purple)",
                                                  }
                                                : isIndividual
                                                ? {
                                                    backgroundColor: "var(--mp-success-soft)",
                                                    color: "var(--mp-success)",
                                                  }
                                                : {
                                                    backgroundColor: "var(--mp-primary-soft)",
                                                    color: "var(--mp-primary)",
                                                  }
                                            }
                                          >
                                            {lib?.participantUnit === "PAIR"
                                              ? "双人"
                                              : isIndividual
                                              ? "个人"
                                              : "团体"}
                                          </span>
                                          <span
                                            className="min-w-0 truncate text-[11.5px]"
                                            style={{ color: "var(--mp-text-muted)" }}
                                            title={ruleSummary}
                                          >
                                            {ruleSummary}
                                          </span>
                                        </div>
                                      </div>

                                      {/* 底部操作栏：左下 锁定/未锁（统一两字），右下 微调 */}
                                      <div
                                        className="flex items-center justify-between border-t pt-2"
                                        style={{ borderColor: "var(--mp-border)" }}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const next = toggleTournamentUnitLock(
                                              tournament.id,
                                              u.id
                                            );
                                            toast.success(
                                              next
                                                ? "已锁定，防止误删"
                                                : "已解锁，可微调或删除"
                                            );
                                          }}
                                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] transition-colors hover:bg-black/5"
                                          style={
                                            u.locked
                                              ? { color: "#f59e0b", fontWeight: 500 }
                                              : { color: "var(--mp-text-muted)" }
                                          }
                                          title={
                                            u.locked
                                              ? "已锁定：当前组别项目已开赛或已上锁，不可删除，点击解锁"
                                              : "未锁定：可微调参数或删除，点击上锁保护"
                                          }
                                        >
                                          {u.locked ? (
                                            <Lock className="h-3.5 w-3.5" />
                                          ) : (
                                            <Unlock className="h-3.5 w-3.5" />
                                          )}
                                          <span>{u.locked ? "锁定" : "未锁"}</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => openOverrideModal(u, lib)}
                                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px] opacity-75 transition-opacity hover:bg-black/5 hover:opacity-100"
                                          title="规则微调"
                                        >
                                          <Settings2 className="h-3.5 w-3.5" />
                                          <span>微调</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* 底部极简下一步按钮 */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={() =>
            navigate(`/fitness/page/registration?tournamentId=${encodeURIComponent(tournament.id)}`)
          }
          className="mp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium"
        >
          <span>下一步：报名与名单</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 弹窗 1：添加组别 */}
      <FitnessModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        maxWidthClass="max-w-[620px]"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <h3 className="text-[16px] font-semibold">添加参赛组别</h3>
          <button type="button" onClick={() => setGroupModalOpen(false)} className="rounded-md p-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "grade", title: "按年级建组" },
                { id: "age_u", title: "按年龄 U 组" },
                { id: "open", title: "自定义 / 公开组" },
              ] as const
            ).map((tab) => {
              const active = divMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDivMode(tab.id)}
                  className="rounded-xl border py-2.5 text-center text-[13px] font-semibold transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--mp-primary-soft)",
                          borderColor: "var(--mp-primary)",
                          color: "var(--mp-primary)",
                        }
                      : {
                          backgroundColor: "var(--mp-card-subtle)",
                          borderColor: "var(--mp-border)",
                        }
                  }
                >
                  {tab.title}
                </button>
              );
            })}
          </div>

          {divMode === "grade" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[12.5px] font-medium">选择年级</label>
                <div className="flex flex-wrap gap-1">
                  {GRADE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setBatchGrades(p.grades)}
                      className="rounded border px-2 py-0.5 text-[11px]"
                      style={{
                        borderColor: "var(--mp-border)",
                        color: "var(--mp-primary)",
                        backgroundColor: "var(--mp-card-subtle)",
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ALL_GRADES.map((g) => {
                  const checked = batchGrades.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() =>
                        setBatchGrades((prev) =>
                          prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
                        )
                      }
                      className="rounded-lg border px-2.5 py-1 text-[12px]"
                      style={
                        checked
                          ? {
                              backgroundColor: "var(--mp-primary)",
                              borderColor: "var(--mp-primary)",
                              color: "#ffffff",
                            }
                          : {
                              backgroundColor: "var(--mp-card-subtle)",
                              borderColor: "var(--mp-border)",
                              color: "var(--mp-text-secondary)",
                            }
                      }
                    >
                      {g}
                    </button>
                  );
                })}
              </div>

              <div className="mp-subtle-panel space-y-2.5 p-3 text-[12.5px]">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={gradeWithAgeLimit}
                    onChange={(e) => setGradeWithAgeLimit(e.target.checked)}
                  />
                  <span>同时叠加出生日期限制（防超龄）</span>
                </label>
                {gradeWithAgeLimit && (
                  <div className="max-h-48 space-y-2 overflow-y-auto pt-1">
                    {batchGrades.length === 0 ? (
                      <div className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                        请先在上方选择年级
                      </div>
                    ) : (
                      batchGrades.map((g) => {
                        const pairedU = gradeAgeMap[g] ?? DEFAULT_GRADE_U_AGE[g] ?? 10;
                        return (
                          <div key={g} className="flex items-center gap-2.5">
                            <span className="w-14 shrink-0 text-[12px] font-medium">{g}</span>
                            <select
                              value={pairedU}
                              onChange={(e) =>
                                setGradeAgeMap((prev) => ({
                                  ...prev,
                                  [g]: Number(e.target.value),
                                }))
                              }
                              className="min-w-0 flex-1 rounded border px-2.5 py-1 text-[12px]"
                              style={fieldStyle}
                            >
                              {U_AGE_PRESETS.map((u) => (
                                <option key={u} value={u}>
                                  U{u}（{computeBirthDateForU(u, uCutoff)} 及以后出生）
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {divMode === "age_u" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[12.5px] font-medium">选择 U 系列年龄组</label>
                <div className="flex items-center gap-1.5 text-[11.5px]">
                  {(
                    [
                      { id: "jan1", label: "自然年 1月1日" },
                      { id: "sep1", label: "学年 9月1日" },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setUCutoff(c.id)}
                      className="rounded border px-2 py-0.5"
                      style={
                        uCutoff === c.id
                          ? {
                              backgroundColor: "var(--mp-primary-soft)",
                              borderColor: "var(--mp-primary)",
                              color: "var(--mp-primary)",
                            }
                          : { borderColor: "var(--mp-border)" }
                      }
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {U_AGE_PRESETS.map((u) => {
                  const checked = batchUList.includes(u);
                  const bd = computeBirthDateForU(u, uCutoff);
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() =>
                        setBatchUList((prev) =>
                          prev.includes(u) ? prev.filter((x) => x !== u) : [...prev, u]
                        )
                      }
                      className="rounded-lg border p-2 text-left"
                      style={
                        checked
                          ? {
                              backgroundColor: "var(--mp-primary-soft)",
                              borderColor: "var(--mp-primary)",
                              color: "var(--mp-primary)",
                            }
                          : {
                              backgroundColor: "var(--mp-card-subtle)",
                              borderColor: "var(--mp-border)",
                            }
                      }
                    >
                      <div className="text-[13px] font-semibold">U{u}</div>
                      <div className="text-[10.5px] opacity-75">{bd} 起</div>
                    </button>
                  );
                })}
              </div>

              <div className="mp-subtle-panel space-y-2.5 p-3 text-[12.5px]">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={uWithGradeLimit}
                    onChange={(e) => setUWithGradeLimit(e.target.checked)}
                  />
                  <span>同时限定在读年级</span>
                </label>
                {uWithGradeLimit && (
                  <div className="max-h-48 space-y-2 overflow-y-auto pt-1">
                    {batchUList.length === 0 ? (
                      <div className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                        请先在上方选择年龄组
                      </div>
                    ) : (
                      batchUList.map((u) => {
                        const pairedGrade =
                          uGradeMap[u] ?? DEFAULT_U_AGE_GRADE[u] ?? "三年级";
                        return (
                          <div key={u} className="flex items-center gap-2.5">
                            <span className="w-12 shrink-0 text-[12px] font-medium">
                              U{u}
                            </span>
                            <select
                              value={pairedGrade}
                              onChange={(e) =>
                                setUGradeMap((prev) => ({
                                  ...prev,
                                  [u]: e.target.value,
                                }))
                              }
                              className="min-w-0 flex-1 rounded border px-2.5 py-1 text-[12px]"
                              style={fieldStyle}
                            >
                              {ALL_GRADES.map((g) => (
                                <option key={g} value={g}>
                                  限 {g}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {divMode === "open" && (
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium">自定义组别名称</label>
              <input
                type="text"
                value={customGroupName}
                onChange={(e) => setCustomGroupName(e.target.value)}
                placeholder="例如：小学甲组 / 全校公开组"
                className="w-full rounded-lg border px-3 py-2 text-[13px]"
                style={fieldStyle}
              />
            </div>
          )}

          <div className="border-t pt-3.5" style={{ borderColor: "var(--mp-border)" }}>
            <label className="mb-2 block text-[12.5px] font-medium">下设性别小组（可多选）</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ALL_GENDERS.map((g) => {
                const checked = batchGenders.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      setBatchGenders((prev) =>
                        prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[12.5px] font-medium"
                    style={
                      checked
                        ? {
                            backgroundColor: "var(--mp-primary-soft)",
                            borderColor: "var(--mp-primary)",
                            color: "var(--mp-primary)",
                          }
                        : {
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                            color: "var(--mp-text-secondary)",
                          }
                    }
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                    <span>{GENDER_LABEL[g]}组</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div
          className="flex justify-end gap-2 border-t px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <button
            type="button"
            onClick={() => setGroupModalOpen(false)}
            className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleBatchAddDivisions}
            className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
          >
            确认添加
          </button>
        </div>
      </FitnessModal>

      {/* 弹窗 2：统一项目选择弹窗 */}
      <FitnessModal
        open={Boolean(pickerScope)}
        onClose={() => setPickerScope(null)}
        maxWidthClass="max-w-[700px]"
      >
        {pickerScope && (
          <>
            <div
              className="flex items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: "var(--mp-border)" }}
            >
              <div className="flex items-center gap-2">
                <h3 className="text-[16px] font-semibold">
                  {pickerScope.mode === "batch"
                    ? "批量配置项目"
                    : pickerScope.mode === "division"
                    ? `为「${pickerScope.division.name}」整组配项目`
                    : `为「${pickerScope.division.name} · ${GENDER_LABEL[pickerScope.subGroup.gender]}组」添加项目`}
                </h3>
                {isActivityRestricted && (
                  <span
                    className="rounded px-2 py-0.5 text-[11px]"
                    style={{
                      backgroundColor: "var(--mp-primary-soft)",
                      color: "var(--mp-primary)",
                    }}
                  >
                    活动限定范围
                  </span>
                )}
              </div>
              <button type="button" onClick={() => setPickerScope(null)} className="rounded-md p-1">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 border-b p-4" style={{ borderColor: "var(--mp-border)" }}>
              {/* 批量模式下选择目标大组 */}
              {pickerScope.mode === "batch" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-medium" style={{ color: "var(--mp-text-muted)" }}>
                    应用到组别：
                  </span>
                  {divisions.map((d) => {
                    const active = pickerTargetDivIds.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          setPickerTargetDivIds((prev) =>
                            prev.includes(d.id)
                              ? prev.filter((id) => id !== d.id)
                              : [...prev, d.id]
                          )
                        }
                        className="rounded-md border px-2 py-0.5 text-[12px]"
                        style={
                          active
                            ? {
                                backgroundColor: "var(--mp-primary-soft)",
                                borderColor: "var(--mp-primary)",
                                color: "var(--mp-primary)",
                                fontWeight: 600,
                              }
                            : {
                                backgroundColor: "var(--mp-card-subtle)",
                                borderColor: "var(--mp-border)",
                              }
                        }
                      >
                        {d.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 批量或整组模式下选择目标性别小组 */}
              {(pickerScope.mode === "batch" ||
                (pickerScope.mode === "division" &&
                  pickerScope.division.subGroups.length >= 2)) &&
                availablePickerGenders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-[12px] font-medium"
                      style={{ color: "var(--mp-text-muted)" }}
                    >
                      目标性别小组：
                    </span>
                    {availablePickerGenders.map((g) => {
                      const active = pickerTargetGenders.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() =>
                            setPickerTargetGenders((prev) =>
                              prev.includes(g)
                                ? prev.filter((x) => x !== g)
                                : [...prev, g]
                            )
                          }
                          className="rounded-md border px-2 py-0.5 text-[12px]"
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--mp-primary-soft)",
                                  borderColor: "var(--mp-primary)",
                                  color: "var(--mp-primary)",
                                  fontWeight: 600,
                                }
                              : {
                                  backgroundColor: "var(--mp-card-subtle)",
                                  borderColor: "var(--mp-border)",
                                }
                          }
                        >
                          {GENDER_LABEL[g]}组
                        </button>
                      );
                    })}
                  </div>
                )}

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
                  <input
                    type="text"
                    value={pickerKw}
                    onChange={(e) => setPickerKw(e.target.value)}
                    placeholder="搜索项目名称（如 跳绳、50米、800米、足球）"
                    className="w-full rounded-lg border py-1.5 pl-9 pr-3 text-[13px]"
                    style={fieldStyle}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOnlyNational((v) => !v)}
                  className="rounded-lg border px-2.5 py-1.5 text-[12px] font-medium"
                  style={
                    pickerOnlyNational
                      ? {
                          backgroundColor: "var(--mp-success-soft)",
                          borderColor: "var(--mp-success-border)",
                          color: "var(--mp-success)",
                        }
                      : {
                          backgroundColor: "var(--mp-card-subtle)",
                          borderColor: "var(--mp-border)",
                          color: "var(--mp-text-secondary)",
                        }
                  }
                >
                  仅看国标体测
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {pickerCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPickerCategory(cat)}
                    className="rounded-full border px-2.5 py-0.5 text-[11.5px]"
                    style={
                      pickerCategory === cat
                        ? {
                            backgroundColor: "var(--mp-primary)",
                            borderColor: "var(--mp-primary)",
                            color: "#ffffff",
                          }
                        : {
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                            color: "var(--mp-text-secondary)",
                          }
                    }
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {filteredPickerItems.map((item) => {
                const isSubgroupMixed =
                  pickerScope.mode === "subgroup" && pickerScope.subGroup.gender === "MIXED";
                const targetsIncludeMixed =
                  isSubgroupMixed ||
                  (pickerScope.mode === "batch"
                    ? pickerTargetGenders.includes("MIXED")
                    : pickerScope.division.subGroups.length >= 2
                    ? pickerTargetGenders.includes("MIXED")
                    : pickerScope.division.subGroups.some((sg) => sg.gender === "MIXED"));

                const selectedEntry = pickerSelections[item.id];
                const checked = selectedEntry !== undefined;
                const toggleable = canToggleSportEntryForm(item.id);
                const defaultEntry = getDefaultEntryFormForSport(item.id);
                const isRecommended = !isActivityRestricted && activityRefIds.has(item.id);

                const showInlineMixedEditor =
                  checked &&
                  targetsIncludeMixed &&
                  item.allowedGenders.includes("MIXED") &&
                  (selectedEntry === "TEAM" || item.participantUnit === "PAIR");

                const mixedRuleValue =
                  pickerMixedRules[item.id] ?? createDefaultMixedGenderRule(item.id);

                const toggleItem = () => {
                  const initialEntry: EntryFormMode =
                    isSubgroupMixed && item.participantUnit !== "PAIR" ? "TEAM" : defaultEntry;
                  setPickerSelections((prev) => {
                    if (prev[item.id] !== undefined) {
                      const next = { ...prev };
                      delete next[item.id];
                      return next;
                    }
                    return { ...prev, [item.id]: initialEntry };
                  });
                  if (!checked) {
                    const defRule = createDefaultMixedGenderRule(item.id);
                    if (defRule) {
                      setPickerMixedRules((prev) =>
                        prev[item.id] ? prev : { ...prev, [item.id]: defRule }
                      );
                    }
                  }
                };

                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-xl border transition-colors"
                    style={
                      checked
                        ? {
                            backgroundColor: "var(--mp-primary-soft)",
                            borderColor: "var(--mp-primary)",
                          }
                        : {
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                          }
                    }
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={toggleItem}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleItem();
                        }
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 p-3 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-semibold">{item.name}</span>
                          {item.isNationalStandard && (
                            <span
                              className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                              style={{
                                backgroundColor: "var(--mp-success-soft)",
                                color: "var(--mp-success)",
                              }}
                            >
                              国标
                            </span>
                          )}
                          <span
                            className="rounded px-1.5 py-0.5 text-[10.5px]"
                            style={{ backgroundColor: "var(--mp-card-bg)" }}
                          >
                            {item.sportCategory} · {PARTICIPANT_UNIT_LABEL[item.participantUnit]}
                          </span>
                          {isRecommended && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                              style={{
                                backgroundColor: "var(--mp-primary-soft)",
                                color: "var(--mp-primary)",
                              }}
                            >
                              <Sparkles className="h-3 w-3" />
                              <span>活动推荐</span>
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                          {formatRuleSummary(item)} · 适用：
                          {item.allowedGenders.map((g) => GENDER_LABEL[g]).join("/")}
                          {checked &&
                            targetsIncludeMixed &&
                            selectedEntry === "INDIVIDUAL" &&
                            item.participantUnit !== "PAIR" && (
                              <span className="ml-2" style={{ color: "var(--mp-warning)" }}>
                                · 个人形态将自动跳过男女混合组
                              </span>
                            )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {checked ? (
                          isSubgroupMixed && item.participantUnit !== "PAIR" ? (
                            <span
                              className="rounded px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--mp-card-bg)",
                                color: "var(--mp-primary)",
                              }}
                            >
                              混合组限团体
                            </span>
                          ) : item.participantUnit === "PAIR" ? (
                            <span
                              className="rounded px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--mp-card-bg)",
                                color: "var(--mp-text-secondary)",
                              }}
                            >
                              双人
                            </span>
                          ) : toggleable ? (
                            <div
                              className="inline-flex rounded-lg border p-0.5 text-[11px]"
                              style={{
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {(
                                [
                                  { id: "INDIVIDUAL", label: "个人" },
                                  { id: "TEAM", label: "团体" },
                                ] as const
                              ).map((opt) => {
                                const active = selectedEntry === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      setPickerSelections((prev) => ({
                                        ...prev,
                                        [item.id]: opt.id,
                                      }))
                                    }
                                    className="rounded-md px-2 py-0.5 font-medium transition-colors"
                                    style={
                                      active
                                        ? {
                                            backgroundColor: "var(--mp-primary)",
                                            color: "#ffffff",
                                          }
                                        : { color: "var(--mp-text-secondary)" }
                                    }
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <span
                              className="rounded px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--mp-card-bg)",
                                color: "var(--mp-text-secondary)",
                              }}
                            >
                              仅{defaultEntry === "INDIVIDUAL" ? "个人" : "团体"}
                            </span>
                          )
                        ) : (
                          <span
                            className="rounded px-1.5 py-0.5 text-[11px]"
                            style={{
                              backgroundColor: "var(--mp-card-bg)",
                              color: "var(--mp-text-muted)",
                            }}
                          >
                            {isSubgroupMixed && item.participantUnit !== "PAIR"
                              ? "限团体"
                              : item.participantUnit === "PAIR"
                              ? "双人"
                              : toggleable
                              ? "个人/团体"
                              : defaultEntry === "INDIVIDUAL"
                              ? "仅个人"
                              : "仅团体"}
                          </span>
                        )}

                        <span
                          className="text-[12px] font-medium"
                          style={checked ? { color: "var(--mp-primary)" } : undefined}
                        >
                          {checked ? "已选" : "选择"}
                        </span>
                      </div>
                    </div>

                    {showInlineMixedEditor && mixedRuleValue && (
                      <div
                        className="border-t px-3 pb-3 pt-2.5"
                        style={{ borderColor: "var(--mp-border)" }}
                      >
                        <MixedGenderRatioEditor
                          compact
                          lib={item}
                          value={mixedRuleValue}
                          scopeHint={isSubgroupMixed ? undefined : "仅应用于「男女混合组」"}
                          onChange={(next) =>
                            setPickerMixedRules((prev) => ({ ...prev, [item.id]: next }))
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div
              className="flex items-center justify-between border-t px-5 py-3.5"
              style={{ borderColor: "var(--mp-border)" }}
            >
              <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                已选 {Object.keys(pickerSelections).length} 项
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerScope(null)}
                  className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAssignSports}
                  className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
                >
                  确认配置
                </button>
              </div>
            </div>
          </>
        )}
      </FitnessModal>

      {/* 弹窗 3：规则微调 */}
      <FitnessModal
        open={Boolean(overrideUnit)}
        onClose={() => setOverrideUnit(null)}
        maxWidthClass="max-w-[780px]"
      >
        {overrideUnit && (() => {
          const lib = getSportLibraryItemById(overrideUnit.sportItemId);
          return (
            <>
              <div
                className="flex items-center justify-between border-b px-5 py-3.5"
                style={{ borderColor: "var(--mp-border)" }}
              >
                <h3 className="text-[16px] font-semibold">
                  规则微调 · {overrideUnit.gradeLabel} {GENDER_LABEL[overrideUnit.gender]} ·{" "}
                  {lib?.name ?? overrideUnit.sportItemId}
                </h3>
                <button type="button" onClick={() => setOverrideUnit(null)} className="rounded-md p-1">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-[72vh] flex-1 space-y-4 overflow-y-auto p-5 text-[13px]">
                {overrideUnit.gender !== "MIXED" &&
                  canToggleSportEntryForm(overrideUnit.sportItemId) && (
                    <div>
                      <label className="mb-1.5 block text-[12.5px] font-medium">参赛形式</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: "INDIVIDUAL", label: "个人参赛" },
                            { id: "TEAM", label: "团体参赛" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOvEntryForm(opt.id)}
                            className="rounded-lg border px-3 py-2 text-[12.5px]"
                            style={
                              ovEntryForm === opt.id
                                ? {
                                    backgroundColor: "var(--mp-primary-soft)",
                                    borderColor: "var(--mp-primary)",
                                    color: "var(--mp-primary)",
                                    fontWeight: 600,
                                  }
                                : { borderColor: "var(--mp-border)" }
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {overrideUnit.gender === "MIXED" && lib && ovMixedRule && (
                  <MixedGenderRatioEditor
                    lib={lib}
                    rulesOverride={ovRules ?? undefined}
                    value={ovMixedRule}
                    onChange={setOvMixedRule}
                  />
                )}

                {lib && ovRules && (
                  <SportRulesEditor
                    sportCategory={lib.sportCategory}
                    scoringKind={lib.scoringKind}
                    participantUnit={
                      ovEntryForm === "INDIVIDUAL"
                        ? "INDIVIDUAL"
                        : lib.participantUnit === "PAIR"
                        ? "PAIR"
                        : "TEAM"
                    }
                    showTeamAgg={
                      ovEntryForm === "TEAM" &&
                      (lib.supportedPlayModes.includes("TEAM_AGG_RANKING") ||
                        lib.supportedPlayModes.includes("HEAD_TO_HEAD_VS"))
                    }
                    showVersus={lib.supportedPlayModes.includes("HEAD_TO_HEAD_VS")}
                    rules={ovRules}
                    onChange={setOvRules}
                    resetKey={ovResetKey}
                  />
                )}

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium">备注</label>
                  <input
                    type="text"
                    value={ovNote}
                    onChange={(e) => setOvNote(e.target.value)}
                    placeholder="选填，如：25人接力 / 净时20分钟"
                    className="w-full rounded-lg border px-3 py-2"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 border-t px-5 py-3.5"
                style={{ borderColor: "var(--mp-border)" }}
              >
                <button
                  type="button"
                  onClick={resetOverrideToDefault}
                  disabled={!lib}
                  className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] disabled:opacity-45"
                  title="恢复为项目库中该项目的默认全部参数"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>恢复默认</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOverrideUnit(null)}
                    className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={saveOverrideModal}
                    className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
                  >
                    保存
                  </button>
                </div>
              </div>
            </>
          );
        })()}
      </FitnessModal>
      {/* 弹窗 4：管理赛事参赛项目池 */}
      <FitnessModal
        open={poolModalOpen}
        onClose={() => setPoolModalOpen(false)}
        maxWidthClass="max-w-[680px]"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div>
            <h3 className="text-[16px] font-semibold">管理本赛事参赛项目池</h3>
            <p className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              {isActivityRestricted
                ? `已开启活动白名单约束：仅从「${linkedActivity?.name ?? "活动"}」项目库勾选子集`
                : hasActivityRefs
                ? `已置顶「${linkedActivity?.name ?? "活动"}」项目库，亦可补充平台其他标准项目`
                : "从平台标准项目库勾选本次赛事需要开展的项目（可随时增删未锁定项目）"}
            </p>
          </div>
          <button type="button" onClick={() => setPoolModalOpen(false)} className="rounded-md p-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 border-b px-5 py-3" style={{ borderColor: "var(--mp-border)" }}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 opacity-50" />
              <input
                type="text"
                value={poolKw}
                onChange={(e) => setPoolKw(e.target.value)}
                placeholder="搜索项目名称或大类..."
                className="w-full rounded-lg border py-1.5 pl-8 pr-3 text-[12.5px]"
                style={fieldStyle}
              />
            </div>
            <select
              value={poolCategory}
              onChange={(e) => setPoolCategory(e.target.value)}
              className="rounded-lg border px-2.5 py-1.5 text-[12.5px]"
              style={fieldStyle}
            >
              {pickerCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid gap-2 sm:grid-cols-2">
            {enabledLibraryItems
              .filter(
                (i) =>
                  (poolCategory === "全部" || i.sportCategory === poolCategory) &&
                  (!poolKw.trim() ||
                    i.name.toLowerCase().includes(poolKw.trim().toLowerCase()) ||
                    i.sportCategory.toLowerCase().includes(poolKw.trim().toLowerCase()))
              )
              .map((item) => {
                const checked = poolDraftIds.includes(item.id);
                const isActRef = activityRefIds.has(item.id);
                const isLocked = tournament.competitionUnits.some(
                  (u) => u.sportItemId === item.id && u.locked
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={checked && isLocked}
                    onClick={() =>
                      setPoolDraftIds((prev) =>
                        prev.includes(item.id)
                          ? prev.filter((id) => id !== item.id)
                          : [...prev, item.id]
                      )
                    }
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] disabled:opacity-65"
                    style={
                      checked
                        ? {
                            backgroundColor: "var(--mp-primary-soft)",
                            borderColor: "var(--mp-primary)",
                          }
                        : {
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                          }
                    }
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-medium">
                        <span className="truncate">{item.name}</span>
                        {isActRef && (
                          <span
                            className="rounded px-1 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: "var(--mp-card-bg)",
                              color: "var(--mp-primary)",
                            }}
                          >
                            活动项
                          </span>
                        )}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                        {item.sportCategory} · {PARTICIPANT_UNIT_LABEL[item.participantUnit]} ·{" "}
                        {SCORING_KIND_LABEL[item.scoringKind]}
                      </div>
                    </div>
                    <span
                      className="shrink-0 text-[11.5px] font-semibold"
                      style={{ color: checked ? "var(--mp-primary)" : "var(--mp-text-muted)" }}
                    >
                      {isLocked && checked ? "已锁" : checked ? "✓ 已选" : "选择"}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>

        <div
          className="flex items-center justify-between border-t px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
            已选 {poolDraftIds.length} 个参赛项目
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPoolModalOpen(false)}
              className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                const res = setTournamentSelectedSports(tournament.id, poolDraftIds);
                setPoolModalOpen(false);
                if (res.lockedKept.length > 0) {
                  toast.warning(
                    `已更新项目池（${res.lockedKept.join("、")} 存在已锁定设项，未移除）`
                  );
                } else {
                  toast.success(
                    `已更新本赛事参赛项目池（当前共 ${poolDraftIds.length} 项）`
                  );
                }
              }}
              className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
            >
              保存项目池
            </button>
          </div>
        </div>
      </FitnessModal>

      {/* 弹窗 5：左右分栏主从批量挂载（替代宽表格矩阵，零横向滚动） */}
      <FitnessModal
        open={splitMapperOpen}
        onClose={() => setSplitMapperOpen(false)}
        maxWidthClass="max-w-[840px]"
      >
        {(() => {
          const allSubPairs = divisions.flatMap((div) =>
            div.subGroups.map((sg) => ({
              key: `${div.id}::${sg.id}`,
              div,
              sg,
            }))
          );
          const activeSportCol =
            selectedSports.find((s) => s.sportItemId === splitActiveSportId) ??
            selectedSports[0];
          const activeSportLib = activeSportCol
            ? getSportLibraryItemById(activeSportCol.sportItemId)
            : undefined;
          const activeSubPair =
            allSubPairs.find((p) => p.key === splitActiveSubKey) ?? allSubPairs[0];

          const kwLower = splitKw.trim().toLowerCase();

          return (
            <>
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
                style={{ borderColor: "var(--mp-border)" }}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-[16px] font-semibold">批量挂载：组别 × 项目</h3>
                  <div
                    className="flex rounded-lg border p-0.5 text-[11.5px]"
                    style={{
                      borderColor: "var(--mp-border)",
                      backgroundColor: "var(--mp-card-subtle)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSplitDirection("by-sport")}
                      className="rounded-md px-2.5 py-1 font-medium"
                      style={
                        splitDirection === "by-sport"
                          ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                          : { color: "var(--mp-text-secondary)" }
                      }
                    >
                      选项目 → 勾组别（推荐）
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitDirection("by-division")}
                      className="rounded-md px-2.5 py-1 font-medium"
                      style={
                        splitDirection === "by-division"
                          ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                          : { color: "var(--mp-text-secondary)" }
                      }
                    >
                      选组别 → 勾项目
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSplitMapperOpen(false)}
                  className="rounded-md p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 左右分栏主从区 */}
              <div className="grid h-[440px] grid-cols-12 overflow-hidden">
                {/* 左栏（纵向滚动 + 搜索） */}
                <div
                  className="col-span-5 flex flex-col border-r overflow-hidden"
                  style={{ borderColor: "var(--mp-border)", backgroundColor: "var(--mp-card-subtle)" }}
                >
                  <div className="border-b p-2.5" style={{ borderColor: "var(--mp-border)" }}>
                    <input
                      type="text"
                      value={splitKw}
                      onChange={(e) => setSplitKw(e.target.value)}
                      placeholder={
                        splitDirection === "by-sport"
                          ? "搜索赛事项目池..."
                          : "搜索年级/U组/性别组..."
                      }
                      className="w-full rounded-lg border px-2.5 py-1.5 text-[12px]"
                      style={fieldStyle}
                    />
                  </div>
                  <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
                    {splitDirection === "by-sport"
                      ? selectedSports
                          .filter((col) => {
                            if (!kwLower) return true;
                            const lib = getSportLibraryItemById(col.sportItemId);
                            return (
                              (lib?.name ?? "").toLowerCase().includes(kwLower) ||
                              (lib?.sportCategory ?? "").toLowerCase().includes(kwLower)
                            );
                          })
                          .map((col) => {
                            const lib = getSportLibraryItemById(col.sportItemId);
                            const active = activeSportCol?.sportItemId === col.sportItemId;
                            const mounted = tournament.competitionUnits.filter(
                              (u) => u.sportItemId === col.sportItemId
                            ).length;
                            return (
                              <button
                                key={col.sportItemId}
                                type="button"
                                onClick={() => setSplitActiveSportId(col.sportItemId)}
                                className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[12.5px]"
                                style={
                                  active
                                    ? {
                                        backgroundColor: "var(--mp-primary-soft)",
                                        borderColor: "var(--mp-primary)",
                                      }
                                    : {
                                        backgroundColor: "var(--mp-card-bg)",
                                        borderColor: "var(--mp-border)",
                                      }
                                }
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-semibold">
                                    {lib?.name ?? col.sportItemId}
                                  </div>
                                  <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                                    {lib?.sportCategory}
                                  </div>
                                </div>
                                <span
                                  className="shrink-0 rounded px-1.5 py-0.5 text-[11px]"
                                  style={{
                                    backgroundColor: "var(--mp-card-subtle)",
                                    color: active ? "var(--mp-primary)" : "var(--mp-text-muted)",
                                  }}
                                >
                                  {mounted}/{allSubPairs.length} 组
                                </span>
                              </button>
                            );
                          })
                      : allSubPairs
                          .filter((pair) => {
                            if (!kwLower) return true;
                            return (
                              pair.div.name.toLowerCase().includes(kwLower) ||
                              GENDER_LABEL[pair.sg.gender].includes(kwLower)
                            );
                          })
                          .map((pair) => {
                            const active = activeSubPair?.key === pair.key;
                            const mounted = selectedSports.filter((s) =>
                              Boolean(
                                findUnitForMatrixCell(
                                  tournament.competitionUnits,
                                  pair.div,
                                  pair.sg,
                                  s.sportItemId
                                )
                              )
                            ).length;
                            return (
                              <button
                                key={pair.key}
                                type="button"
                                onClick={() => setSplitActiveSubKey(pair.key)}
                                className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[12.5px]"
                                style={
                                  active
                                    ? {
                                        backgroundColor: "var(--mp-primary-soft)",
                                        borderColor: "var(--mp-primary)",
                                      }
                                    : {
                                        backgroundColor: "var(--mp-card-bg)",
                                        borderColor: "var(--mp-border)",
                                      }
                                }
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-semibold">
                                    {pair.div.name} · {GENDER_LABEL[pair.sg.gender]}组
                                  </div>
                                  <div className="truncate text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                                    {formatDivisionEligibility(pair.div.eligibility)}
                                  </div>
                                </div>
                                <span
                                  className="shrink-0 rounded px-1.5 py-0.5 text-[11px]"
                                  style={{
                                    backgroundColor: "var(--mp-card-subtle)",
                                    color: active ? "var(--mp-primary)" : "var(--mp-text-muted)",
                                  }}
                                >
                                  {mounted}/{selectedSports.length} 项
                                </span>
                              </button>
                            );
                          })}
                  </div>
                </div>

                {/* 右栏（快捷操作 + 分组勾选） */}
                <div className="col-span-7 flex flex-col overflow-hidden">
                  {splitDirection === "by-sport" && activeSportCol ? (
                    <>
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 text-[12px]"
                        style={{ borderColor: "var(--mp-border)" }}
                      >
                        <span className="font-semibold">
                          为「{activeSportLib?.name ?? activeSportCol.sportItemId}」勾选组别：
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const ids = new Set(allSubPairs.map((p) => p.sg.id));
                              const r = batchSetSportSubGroups(
                                tournament.id,
                                activeSportCol.sportItemId,
                                ids
                              );
                              toast.success(`已新增挂载 ${r.added} 个兼容组别`);
                            }}
                            className="mp-btn-secondary px-2 py-1 text-[11px]"
                          >
                            全选兼容组
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const ids = new Set(
                                allSubPairs
                                  .filter((p) => p.sg.gender === "MALE" || p.sg.gender === "FEMALE")
                                  .map((p) => p.sg.id)
                              );
                              batchSetSportSubGroups(
                                tournament.id,
                                activeSportCol.sportItemId,
                                ids
                              );
                              toast.success("已设为仅男/女子组");
                            }}
                            className="mp-btn-secondary px-2 py-1 text-[11px]"
                          >
                            仅男+女
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const ids = new Set(
                                allSubPairs
                                  .filter((p) => p.sg.gender === "MIXED")
                                  .map((p) => p.sg.id)
                              );
                              batchSetSportSubGroups(
                                tournament.id,
                                activeSportCol.sportItemId,
                                ids
                              );
                              toast.success("已设为仅男女混合组");
                            }}
                            className="mp-btn-secondary px-2 py-1 text-[11px]"
                          >
                            仅混合组
                          </button>
                          {selectedSports.findIndex(
                            (s) => s.sportItemId === activeSportCol.sportItemId
                          ) > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const idx = selectedSports.findIndex(
                                  (s) => s.sportItemId === activeSportCol.sportItemId
                                );
                                const prevSportId = selectedSports[idx - 1]?.sportItemId;
                                if (!prevSportId) return;
                                const prevSubIds = new Set(
                                  allSubPairs
                                    .filter((p) =>
                                      Boolean(
                                        findUnitForMatrixCell(
                                          tournament.competitionUnits,
                                          p.div,
                                          p.sg,
                                          prevSportId
                                        )
                                      )
                                    )
                                    .map((p) => p.sg.id)
                                );
                                batchSetSportSubGroups(
                                  tournament.id,
                                  activeSportCol.sportItemId,
                                  prevSubIds
                                );
                                toast.success("已沿用上一项目组别勾法");
                              }}
                              className="mp-btn-secondary px-2 py-1 text-[11px]"
                              style={{ color: "var(--mp-primary)" }}
                            >
                              沿用上一项
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const r = batchSetSportSubGroups(
                                tournament.id,
                                activeSportCol.sportItemId,
                                new Set()
                              );
                              toast.info(
                                r.lockedKept > 0
                                  ? `已清空未锁组别（保留 ${r.lockedKept} 个已锁）`
                                  : "已清空本项所有组别"
                              );
                            }}
                            className="mp-btn-secondary px-2 py-1 text-[11px]"
                          >
                            清空未锁
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 space-y-3 overflow-y-auto p-4">
                        {divisions.map((div) => (
                          <div
                            key={div.id}
                            className="rounded-xl border p-3"
                            style={{
                              backgroundColor: "var(--mp-card-subtle)",
                              borderColor: "var(--mp-border)",
                            }}
                          >
                            <div className="mb-2 flex items-center justify-between text-[12.5px]">
                              <span className="font-semibold">{div.name}</span>
                              <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                                {formatDivisionEligibility(div.eligibility)}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {div.subGroups.map((sg) => {
                                const unit = findUnitForMatrixCell(
                                  tournament.competitionUnits,
                                  div,
                                  sg,
                                  activeSportCol.sportItemId
                                );
                                const compatible = isGenderCompatibleWithSport(
                                  sg.gender,
                                  activeSportCol.sportItemId
                                );
                                const checked = Boolean(unit);
                                return (
                                  <button
                                    key={sg.id}
                                    type="button"
                                    disabled={!compatible || Boolean(unit?.locked)}
                                    onClick={() => {
                                      const res = toggleMatrixCell(
                                        tournament.id,
                                        div.id,
                                        sg.id,
                                        activeSportCol.sportItemId
                                      );
                                      if (res === "locked") toast.warning("已锁定，不可移除");
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[12px] disabled:cursor-not-allowed disabled:opacity-45"
                                    style={
                                      checked
                                        ? {
                                            backgroundColor: "var(--mp-primary)",
                                            borderColor: "var(--mp-primary)",
                                            color: "#ffffff",
                                            fontWeight: 500,
                                          }
                                        : fieldStyle
                                    }
                                  >
                                    {unit?.locked ? (
                                      <Lock className="h-3 w-3" />
                                    ) : checked ? (
                                      <Check className="h-3 w-3" />
                                    ) : null}
                                    <span>{GENDER_LABEL[sg.gender]}组</span>
                                    {!compatible && (
                                      <span className="text-[10px] opacity-80">(不兼容)</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : splitDirection === "by-division" && activeSubPair ? (
                    <>
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 text-[12px]"
                        style={{ borderColor: "var(--mp-border)" }}
                      >
                        <span className="font-semibold">
                          为「{activeSubPair.div.name} · {GENDER_LABEL[activeSubPair.sg.gender]}组」勾选项目：
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const ids = new Set(selectedSports.map((s) => s.sportItemId));
                              const r = batchSetSubGroupSports(
                                tournament.id,
                                activeSubPair.div.id,
                                activeSubPair.sg.id,
                                ids
                              );
                              toast.success(`已挂载 ${r.added} 个兼容项目`);
                            }}
                            className="mp-btn-secondary px-2 py-1 text-[11px]"
                          >
                            全选兼容项
                          </button>
                          {allSubPairs.findIndex((p) => p.key === activeSubPair.key) > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const idx = allSubPairs.findIndex(
                                  (p) => p.key === activeSubPair.key
                                );
                                const prev = allSubPairs[idx - 1];
                                if (!prev) return;
                                const prevSportIds = new Set(
                                  selectedSports
                                    .filter((s) =>
                                      Boolean(
                                        findUnitForMatrixCell(
                                          tournament.competitionUnits,
                                          prev.div,
                                          prev.sg,
                                          s.sportItemId
                                        )
                                      )
                                    )
                                    .map((s) => s.sportItemId)
                                );
                                batchSetSubGroupSports(
                                  tournament.id,
                                  activeSubPair.div.id,
                                  activeSubPair.sg.id,
                                  prevSportIds
                                );
                                toast.success("已复制上一组别项目");
                              }}
                              className="mp-btn-secondary px-2 py-1 text-[11px]"
                              style={{ color: "var(--mp-primary)" }}
                            >
                              复制上一组
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              batchSetSubGroupSports(
                                tournament.id,
                                activeSubPair.div.id,
                                activeSubPair.sg.id,
                                new Set()
                              );
                              toast.info("已清空当前小组未锁定项目");
                            }}
                            className="mp-btn-secondary px-2 py-1 text-[11px]"
                          >
                            清空未锁
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-4">
                        <div className="flex flex-wrap gap-2">
                          {selectedSports.map((col) => {
                            const lib = getSportLibraryItemById(col.sportItemId);
                            const unit = findUnitForMatrixCell(
                              tournament.competitionUnits,
                              activeSubPair.div,
                              activeSubPair.sg,
                              col.sportItemId
                            );
                            const compatible = isGenderCompatibleWithSport(
                              activeSubPair.sg.gender,
                              col.sportItemId
                            );
                            const checked = Boolean(unit);
                            return (
                              <button
                                key={col.sportItemId}
                                type="button"
                                disabled={!compatible || Boolean(unit?.locked)}
                                onClick={() => {
                                  const res = toggleMatrixCell(
                                    tournament.id,
                                    activeSubPair.div.id,
                                    activeSubPair.sg.id,
                                    col.sportItemId
                                  );
                                  if (res === "locked") toast.warning("已锁定，不可移除");
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] disabled:cursor-not-allowed disabled:opacity-45"
                                style={
                                  checked
                                    ? {
                                        backgroundColor: "var(--mp-primary)",
                                        borderColor: "var(--mp-primary)",
                                        color: "#ffffff",
                                        fontWeight: 500,
                                      }
                                    : fieldStyle
                                }
                              >
                                {unit?.locked ? (
                                  <Lock className="h-3 w-3" />
                                ) : checked ? (
                                  <Check className="h-3 w-3" />
                                ) : null}
                                <span>{lib?.name ?? col.sportItemId}</span>
                                {!compatible && (
                                  <span className="text-[10px] opacity-80">(不兼容)</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>

              <div
                className="flex items-center justify-between border-t px-5 py-3.5"
                style={{ borderColor: "var(--mp-border)" }}
              >
                <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                  勾选即时生效 · 已锁定设项自动受保护，当前共 {tournament.competitionUnits.length} 个设项
                </span>
                <button
                  type="button"
                  onClick={() => setSplitMapperOpen(false)}
                  className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
                >
                  完成
                </button>
              </div>
            </>
          );
        })()}
      </FitnessModal>
    </div>
  );
}
