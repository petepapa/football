import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Edit3,
  Link2,
  Plus,
  School,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";
import {
  DEFAULT_ACTIVITY_LOGO,
  computeActivityStatus,
  getFitnessActivityById,
  useFitnessActivities,
  type ActivityStatus,
} from "../activityData";
import { DateTimePicker } from "../components/DateTimePicker";
import { FitnessModal } from "../components/FitnessModal";
import { getSportLibraryItemById, useSportLibrary } from "../sportLibraryStore";
import {
  TOURNAMENT_QUICK_TEMPLATES,
  computeTournamentStatus,
  createFitnessTournament,
  createTournamentFromTemplate,
  deleteFitnessTournament,
  duplicateFitnessTournament,
  getDefaultEntryFormForSport,
  getEffectiveSelectedSports,
  setActiveTournamentId,
  setTournamentSelectedSports,
  toggleFitnessTournamentPublish,
  updateFitnessTournament,
  updateTournamentActivityBinding,
  useFitnessTournaments,
  type FitnessTournament,
  type TournamentLevel,
  type TournamentStatus,
  type TournamentTemplateDef,
} from "../tournamentStore";

const STATUS_BADGE: Record<
  TournamentStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  draft: {
    label: "草稿",
    bg: "var(--mp-card-subtle)",
    color: "var(--mp-text-muted)",
    border: "var(--mp-border)",
  },
  registering: {
    label: "报名中",
    bg: "var(--mp-primary-soft)",
    color: "var(--mp-primary)",
    border: "var(--mp-primary-soft-border)",
  },
  ongoing: {
    label: "进行中",
    bg: "var(--mp-success-soft)",
    color: "var(--mp-success)",
    border: "var(--mp-success-border)",
  },
  ended: {
    label: "已结束",
    bg: "var(--mp-card-subtle)",
    color: "var(--mp-text-muted)",
    border: "var(--mp-border)",
  },
};

const ACT_STATUS_LABEL: Record<ActivityStatus, string> = {
  draft: "草稿",
  upcoming: "未开始",
  ongoing: "进行中",
  ended: "已结束",
};

interface TournamentFormDraft {
  name: string;
  activityId: string; // "" 表示本校独立赛事
  selectedSportIds: string[];
  regStartDate: string;
  regEndDate: string;
  matchStartDate: string;
  matchEndDate: string;
  level: TournamentLevel;
  hostOrg: string;
  requireInsurance: boolean;
  requireConsent: boolean;
  published: boolean;
}

function createEmptyDraft(defaultActivityId = ""): TournamentFormDraft {
  const now = new Date();
  const d7 = new Date(now.getTime() + 7 * 86400_000);
  const d10 = new Date(now.getTime() + 10 * 86400_000);
  const d35 = new Date(now.getTime() + 35 * 86400_000);
  const fmt = (d: Date, time: string) => {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${time}`;
  };
  const act = defaultActivityId ? getFitnessActivityById(defaultActivityId) : undefined;
  const autoSportIds =
    act && act.selectedItemIds.length === 1 ? [act.selectedItemIds[0]] : [];
  return {
    name: "",
    activityId: defaultActivityId,
    selectedSportIds: autoSportIds,
    regStartDate: fmt(now, "08:00"),
    regEndDate: fmt(d7, "18:00"),
    matchStartDate: act ? act.startDate : fmt(d10, "08:00"),
    matchEndDate: act ? act.endDate : fmt(d35, "18:00"),
    level: act ? (act.scopeType === "区县范围" ? "区县级" : "市级") : "校级",
    hostOrg: act?.hostOrg || "学校体育教研组",
    requireInsurance: false,
    requireConsent: false,
    published: true,
  };
}

function fromTournament(t: FitnessTournament): TournamentFormDraft {
  return {
    name: t.name,
    activityId: t.ownershipMode === "activity_linked" ? t.activityId ?? "" : "",
    selectedSportIds: getEffectiveSelectedSports(t).map((s) => s.sportItemId),
    regStartDate: t.regStartDate,
    regEndDate: t.regEndDate,
    matchStartDate: t.matchStartDate,
    matchEndDate: t.matchEndDate,
    level: t.level,
    hostOrg: t.hostOrg,
    requireInsurance: t.requireInsurance,
    requireConsent: t.requireConsent,
    published: t.published,
  };
}

const inputCls = "w-full rounded-lg border px-3 py-2 text-[13px] outline-none";
const inputStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border)",
  color: "var(--mp-text)",
};

export function FitnessTournamentPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tournaments = useFitnessTournaments();
  const activities = useFitnessActivities();
  const libraryItems = useSportLibrary();

  const [keyword, setKeyword] = React.useState("");
  const [poolKw, setPoolKw] = React.useState("");
  const [poolExtraOpen, setPoolExtraOpen] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<"all" | TournamentStatus>("all");
  const [collapsedGroupIds, setCollapsedGroupIds] = React.useState<string[]>([]);

  // 轻量单页弹窗状态
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<TournamentFormDraft>(() => createEmptyDraft());
  const [showAdvanced, setShowAdvanced] = React.useState(false);

  // 模板快建弹窗
  const [tplModalOpen, setTplModalOpen] = React.useState(false);
  const [selectedTpl, setSelectedTpl] = React.useState<TournamentTemplateDef>(
    TOURNAMENT_QUICK_TEMPLATES[0]
  );
  const [tplNameInput, setTplNameInput] = React.useState(
    TOURNAMENT_QUICK_TEMPLATES[0].defaultTournamentName
  );

  // 调整归属弹窗（全量支持：归入、切换、移出独立）
  const [bindTarget, setBindTarget] = React.useState<FitnessTournament | null>(null);
  const [bindActivityId, setBindActivityId] = React.useState("");

  // 删除确认弹窗
  const [deleteTarget, setDeleteTarget] = React.useState<FitnessTournament | null>(null);

  // 若从活动详情带 ?activityId=xxx&action=create 跳转过来，自动打开新建弹窗
  React.useEffect(() => {
    const action = searchParams.get("action");
    const actId = searchParams.get("activityId") ?? "";
    if (action === "create") {
      setEditingId(null);
      setDraft(createEmptyDraft(actId));
      setShowAdvanced(false);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = React.useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return tournaments.filter((t) => {
      const st = computeTournamentStatus(t);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!kw) return true;
      const actName =
        t.ownershipMode === "activity_linked" && t.activityId
          ? getFitnessActivityById(t.activityId)?.name ?? ""
          : "";
      return (
        t.name.toLowerCase().includes(kw) ||
        t.hostOrg.toLowerCase().includes(kw) ||
        t.level.toLowerCase().includes(kw) ||
        actName.toLowerCase().includes(kw)
      );
    });
  }, [tournaments, keyword, statusFilter]);

  const standaloneTournaments = React.useMemo(
    () => filtered.filter((t) => t.ownershipMode !== "activity_linked" || !t.activityId),
    [filtered]
  );

  const allGroupIds = React.useMemo(
    () => [...activities.map((a) => a.id), "__standalone__"],
    [activities]
  );
  const allCollapsed =
    allGroupIds.length > 0 && collapsedGroupIds.length >= allGroupIds.length;

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const toggleCollapseAll = () => {
    setCollapsedGroupIds(allCollapsed ? [] : allGroupIds);
  };

  const openCreate = (presetActivityId = "") => {
    setEditingId(null);
    setDraft(createEmptyDraft(presetActivityId));
    setPoolKw("");
    setPoolExtraOpen(false);
    setShowAdvanced(false);
    setModalOpen(true);
  };

  const openEdit = (t: FitnessTournament) => {
    setEditingId(t.id);
    setDraft(fromTournament(t));
    setPoolKw("");
    setPoolExtraOpen(false);
    setShowAdvanced(false);
    setModalOpen(true);
  };

  const openBindModal = (t: FitnessTournament) => {
    setBindTarget(t);
    setBindActivityId(
      t.ownershipMode === "activity_linked" ? t.activityId ?? "" : ""
    );
  };

  const enterWorkflow = (t: FitnessTournament, pageId = "group-settings") => {
    setActiveTournamentId(t.id);
    navigate(`/fitness/page/${pageId}?tournamentId=${encodeURIComponent(t.id)}`);
  };

  const handleSelectActivityInForm = (actId: string) => {
    const act = actId ? getFitnessActivityById(actId) : undefined;
    setPoolExtraOpen(false);
    setDraft((prev) => {
      if (!act) {
        return { ...prev, activityId: "" };
      }
      if (act.selectedItemIds.length === 1) {
        return {
          ...prev,
          activityId: act.id,
          selectedSportIds: [act.selectedItemIds[0]],
        };
      }
      const actSet = new Set(act.selectedItemIds);
      const kept =
        act.projectScopeMode === "restricted"
          ? prev.selectedSportIds.filter((id) => actSet.has(id))
          : prev.selectedSportIds;
      return {
        ...prev,
        activityId: act.id,
        selectedSportIds: kept,
      };
    });
  };

  const toggleDraftSport = (sportId: string) => {
    setDraft((prev) => ({
      ...prev,
      selectedSportIds: prev.selectedSportIds.includes(sportId)
        ? prev.selectedSportIds.filter((id) => id !== sportId)
        : [...prev.selectedSportIds, sportId],
    }));
  };

  const handleSave = (goToGroups: boolean) => {
    if (!draft.name.trim()) {
      toast.error("请填写赛事名称");
      return;
    }
    if (!draft.regStartDate || !draft.regEndDate || !draft.matchStartDate || !draft.matchEndDate) {
      toast.error("请补全报名与比赛起止时间");
      return;
    }

    const linkedAct = draft.activityId ? getFitnessActivityById(draft.activityId) : undefined;

    if (editingId) {
      updateFitnessTournament(editingId, {
        name: draft.name.trim(),
        ownershipMode: linkedAct ? "activity_linked" : "standalone",
        activityId: linkedAct?.id,
        implicitContainerLabel: linkedAct ? undefined : "本校独立赛事",
        regStartDate: draft.regStartDate,
        regEndDate: draft.regEndDate,
        matchStartDate: draft.matchStartDate,
        matchEndDate: draft.matchEndDate,
        level: draft.level,
        hostOrg: draft.hostOrg.trim() || "学校体育教研组",
        requireInsurance: draft.requireInsurance,
        requireConsent: draft.requireConsent,
        published: draft.published,
      });
      const poolRes = setTournamentSelectedSports(editingId, draft.selectedSportIds);
      if (poolRes.lockedKept.length > 0) {
        toast.warning(`已保存赛事信息（${poolRes.lockedKept.join("、")} 下存在锁定设项，未移除）`);
      } else {
        toast.success("已更新赛事信息与参赛项目池");
      }
      setModalOpen(false);
      return;
    }

    const created = createFitnessTournament({
      name: draft.name.trim(),
      ownershipMode: linkedAct ? "activity_linked" : "standalone",
      activityId: linkedAct?.id,
      implicitContainerLabel: linkedAct ? undefined : "本校独立赛事",
      level: draft.level,
      deliveryMode: "线下",
      hostOrg: draft.hostOrg.trim() || "学校体育教研组",
      regStartDate: draft.regStartDate,
      regEndDate: draft.regEndDate,
      matchStartDate: draft.matchStartDate,
      matchEndDate: draft.matchEndDate,
      published: draft.published,
      requireInsurance: draft.requireInsurance,
      requireConsent: draft.requireConsent,
      inheritedComplianceFromActivity: Boolean(linkedAct),
      selectedSports: draft.selectedSportIds.map((sportItemId) => ({
        sportItemId,
        entryForm: getDefaultEntryFormForSport(sportItemId),
      })),
      projectConfigs: [],
      competitionUnits: [],
      creatorRole: linkedAct ? "district" : "school",
    });

    setModalOpen(false);
    toast.success("赛事创建成功，接下来请配置参赛组别与项目");
    if (goToGroups) {
      navigate(`/fitness/page/group-settings?tournamentId=${encodeURIComponent(created.id)}`);
    }
  };

  const handleCreateFromTemplate = () => {
    const created = createTournamentFromTemplate(selectedTpl, tplNameInput);
    setTplModalOpen(false);
    toast.success(`已通过「${selectedTpl.name}」快速创建赛事`);
    navigate(`/fitness/page/group-settings?tournamentId=${encodeURIComponent(created.id)}`);
  };

  /**
   * 渲染树形连接线下的子赛事行（无冗余 icon，清爽 2 行排布）
   * 竖线 X = 54px（精准对齐父行徽标中轴：px-4 [16px] + chevron [16px] + gap [10px] + logo/2 [16px] ≈ 58px，配合父容器）
   */
  const renderTreeTournamentRow = (
    t: FitnessTournament,
    isLast: boolean
  ) => {
    const st = computeTournamentStatus(t);
    const badge = STATUS_BADGE[st];
    const uniqueSports = Array.from(
      new Set(t.competitionUnits.map((u) => u.sportItemId))
    ).map((id) => getSportLibraryItemById(id)?.name ?? id);
    const uniqueGroupsCount = new Set(
      t.competitionUnits.map((u) => `${u.gradeLabel}::${u.gender}`)
    ).size;

    return (
      <article
        key={t.id}
        className="relative pl-[88px] pr-4 py-3 transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.02]"
      >
        {/* 竖向树干线：对齐父行徽标中心（60px），最后一项精准止于横枝交点 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[60px] top-0 w-px"
          style={{
            height: isLast ? "24px" : "100%",
            backgroundColor: "var(--mp-border-strong)",
          }}
        />
        {/* 横向短枝 + 末端圆点，留出呼吸间距指向 88px 左对齐的赛事标题 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[60px] top-[24px] h-px w-[18px]"
          style={{ backgroundColor: "var(--mp-border-strong)" }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[76px] top-[21.5px] h-[5px] w-[5px] rounded-full"
          style={{ backgroundColor: "var(--mp-primary)" }}
        />

        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-3"
          style={{
            borderBottom: isLast ? "none" : "1px dashed var(--mp-border)",
          }}
        >
          {/* 左侧两行核心信息（无冗余图标） */}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-[14.5px] font-semibold">{t.name}</h3>
              <span
                className="rounded border px-2 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: badge.bg,
                  color: badge.color,
                  borderColor: badge.border,
                }}
              >
                {badge.label}
              </span>
              <span
                className="rounded border px-2 py-0.5 text-[11px]"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderColor: "var(--mp-border)",
                  color: "var(--mp-text-secondary)",
                }}
              >
                {t.level}
              </span>
            </div>

            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]"
              style={{ color: "var(--mp-text-muted)" }}
            >
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                报名 {t.regStartDate.slice(0, 10)}~{t.regEndDate.slice(0, 10)} · 比赛{" "}
                {t.matchStartDate.slice(0, 10)}~{t.matchEndDate.slice(0, 10)}
              </span>
              <span>主办：{t.hostOrg}</span>
              <span className="font-medium" style={{ color: "var(--mp-text-secondary)" }}>
                {uniqueGroupsCount} 组别 · {t.competitionUnits.length} 设项
              </span>
              {uniqueSports.map((spName) => (
                <span
                  key={spName}
                  className="rounded px-1.5 py-0.5 text-[11px]"
                  style={{
                    backgroundColor: "var(--mp-primary-soft)",
                    color: "var(--mp-primary)",
                  }}
                >
                  {spName}
                </span>
              ))}
              {t.competitionUnits.length === 0 && (
                <span style={{ color: "var(--mp-warning)" }}>尚未设置组别与项目</span>
              )}
            </div>
          </div>

          {/* 右侧操作区：低频/危险在左 → 最重要最常用在最右侧 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDeleteTarget(t)}
              className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1.5 text-[12px]"
              style={{ color: "var(--mp-danger)" }}
              title="删除赛事"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                duplicateFitnessTournament(t.id);
                toast.success("已复制赛事副本");
              }}
              className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1.5 text-[12px]"
              title="复制赛事"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                toggleFitnessTournamentPublish(t.id);
                toast.success(t.published ? "已撤回为草稿" : "已发布赛事");
              }}
              className="mp-btn-secondary px-2.5 py-1.5 text-[12px]"
            >
              {t.published ? "撤回" : "发布"}
            </button>
            <button
              type="button"
              onClick={() => openBindModal(t)}
              className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>调整归属</span>
            </button>
            <button
              type="button"
              onClick={() => openEdit(t)}
              className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>编辑</span>
            </button>
            <button
              type="button"
              onClick={() => enterWorkflow(t, "group-settings")}
              className="mp-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[12.5px] font-medium"
            >
              <span>进入办赛</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-4">
      {/* 页头 */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h1 className="text-[19px] font-semibold tracking-tight">赛事管理</h1>
          <p className="mt-1 text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
            赛事自动继承所属活动徽标（本校独立赛事将继承学校校徽）；点最右「进入办赛」开启 6 步办赛流程
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const first = TOURNAMENT_QUICK_TEMPLATES[0];
              setSelectedTpl(first);
              setTplNameInput(first.defaultTournamentName);
              setTplModalOpen(true);
            }}
            className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium"
          >
            <Sparkles className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
            <span>从模板快建</span>
          </button>
          <button
            type="button"
            onClick={() => openCreate("")}
            className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium"
          >
            <Plus className="h-4 w-4" />
            <span>新建赛事</span>
          </button>
        </div>
      </section>

      {/* 搜索、状态筛选与一键展开/收起 */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: "var(--mp-text-muted)" }}
          />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索赛事名称、活动名称、主办单位或级别"
            className="w-full rounded-lg border py-1.5 pl-9 pr-3 text-[13px] outline-none"
            style={inputStyle}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "全部" },
                { id: "ongoing", label: "进行中" },
                { id: "registering", label: "报名中" },
                { id: "draft", label: "草稿" },
                { id: "ended", label: "已结束" },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className="rounded-lg border px-2.5 py-1 text-[12px] transition-colors"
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
                          color: "var(--mp-text-secondary)",
                        }
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleCollapseAll}
            className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[12px]"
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
        </div>
      </section>

      {/* 二级树形分级列表 */}
      <div className="space-y-4">
        {/* 1. 各活动父行及其从属赛事 */}
        {activities.map((act) => {
          const children = filtered.filter(
            (t) => t.ownershipMode === "activity_linked" && t.activityId === act.id
          );
          const kw = keyword.trim().toLowerCase();
          if ((kw || statusFilter !== "all") && children.length === 0) {
            if (!kw || !act.name.toLowerCase().includes(kw)) return null;
          }

          const collapsed = collapsedGroupIds.includes(act.id);
          const actSt = computeActivityStatus(act);

          return (
            <section key={act.id} className="mp-card overflow-hidden">
              {/* 活动父行（徽标仅在父行展示） */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderBottom: collapsed ? undefined : "1px solid var(--mp-border)",
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleGroupCollapse(act.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  {collapsed ? (
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-65" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 opacity-65" />
                  )}
                  <img
                    src={act.logoUrl || DEFAULT_ACTIVITY_LOGO}
                    alt={act.name}
                    className="h-9 w-9 shrink-0 rounded-lg border object-cover p-0.5"
                    style={{
                      borderColor: "var(--mp-border)",
                      backgroundColor: "var(--mp-card-bg)",
                    }}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14.5px] font-semibold">
                        {act.name}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10.5px]"
                        style={{
                          backgroundColor: "var(--mp-card-bg)",
                          color: "var(--mp-text-muted)",
                        }}
                      >
                        {ACT_STATUS_LABEL[actSt]} · {act.scopeType}
                      </span>
                      <span
                        className="rounded px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: "var(--mp-primary-soft)",
                          color: "var(--mp-primary)",
                        }}
                      >
                        {children.length} 场赛事
                      </span>
                      {act.selectedItemIds.length > 0 && (
                        <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                          已引用 {act.selectedItemIds.length} 项（
                          {act.projectScopeMode === "restricted" ? "限定" : "推荐"}）
                        </span>
                      )}
                    </div>
                    <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                      活动周期：{act.startDate.slice(0, 10)} 至 {act.endDate.slice(0, 10)}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openCreate(act.id)}
                  className="mp-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>新增下属赛事</span>
                </button>
              </div>

              {/* 树形连接线子赛事列表 */}
              {!collapsed && (
                <div>
                  {children.length === 0 ? (
                    <div className="relative flex items-center justify-between pl-[88px] pr-4 py-4 text-[12.5px]">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-[60px] top-0 h-[26px] w-px"
                        style={{ backgroundColor: "var(--mp-border-strong)" }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-[60px] top-[26px] h-px w-[18px]"
                        style={{ backgroundColor: "var(--mp-border-strong)" }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-[76px] top-[23.5px] h-[5px] w-[5px] rounded-full"
                        style={{ backgroundColor: "var(--mp-border-strong)" }}
                      />
                      <span style={{ color: "var(--mp-text-muted)" }}>
                        该活动下暂无赛事，可直接新建或将独立赛事通过「调整归属」迁入
                      </span>
                      <button
                        type="button"
                        onClick={() => openCreate(act.id)}
                        className="text-[12px] font-medium hover:underline"
                        style={{ color: "var(--mp-primary)" }}
                      >
                        + 立即新建
                      </button>
                    </div>
                  ) : (
                    children.map((t, idx) =>
                      renderTreeTournamentRow(t, idx === children.length - 1)
                    )
                  )}
                </div>
              )}
            </section>
          );
        })}

        {/* 2. 本校独立赛事分组（继承学校校徽） */}
        {(!keyword.trim() && statusFilter === "all"
          ? true
          : standaloneTournaments.length > 0) && (
          <section className="mp-card overflow-hidden">
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              style={{
                backgroundColor: "var(--mp-card-subtle)",
                borderBottom: collapsedGroupIds.includes("__standalone__")
                  ? undefined
                  : "1px solid var(--mp-border)",
              }}
            >
              <button
                type="button"
                onClick={() => toggleGroupCollapse("__standalone__")}
                className="flex items-center gap-2.5 text-left"
              >
                {collapsedGroupIds.includes("__standalone__") ? (
                  <ChevronRight className="h-4 w-4 opacity-65" />
                ) : (
                  <ChevronDown className="h-4 w-4 opacity-65" />
                )}
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    backgroundColor: "var(--mp-card-bg)",
                    borderColor: "var(--mp-border)",
                    color: "var(--mp-primary)",
                  }}
                  title="接入学校管理后将自动展示本校校徽"
                >
                  <School className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-semibold">本校独立赛事（未归属活动）</span>
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: "var(--mp-card-bg)",
                        color: "var(--mp-text-secondary)",
                      }}
                    >
                      {standaloneTournaments.length} 场赛事
                    </span>
                  </div>
                  <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                    默认继承本校校徽；校内自主举办的单场联赛/挑战赛，随时可点「调整归属」并入活动
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openCreate("")}
                className="mp-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>新建独立赛事</span>
              </button>
            </div>

            {!collapsedGroupIds.includes("__standalone__") && (
              <div>
                {standaloneTournaments.length === 0 ? (
                  <div className="relative pl-[88px] pr-4 py-4 text-[12.5px]">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[60px] top-0 h-[26px] w-px"
                      style={{ backgroundColor: "var(--mp-border-strong)" }}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[60px] top-[26px] h-px w-[18px]"
                      style={{ backgroundColor: "var(--mp-border-strong)" }}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[76px] top-[23.5px] h-[5px] w-[5px] rounded-full"
                      style={{ backgroundColor: "var(--mp-border-strong)" }}
                    />
                    <span style={{ color: "var(--mp-text-muted)" }}>暂无独立赛事</span>
                  </div>
                ) : (
                  standaloneTournaments.map((t, idx) =>
                    renderTreeTournamentRow(t, idx === standaloneTournaments.length - 1)
                  )
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* 极简新建/编辑赛事弹窗 */}
      <FitnessModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-[640px]"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div>
            <h2 className="text-[16px] font-semibold">
              {editingId ? "编辑赛事" : "新建赛事"}
            </h2>
            <p className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              可选是否对接某个活动；保存后直接进入「组别与项目」配置年级与参赛项目
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium">
              <span style={{ color: "var(--mp-danger)" }}>* </span>赛事名称
            </label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              placeholder="例如：2026 春季校园 1 分钟跳绳班级对抗赛"
              className={inputCls}
              style={inputStyle}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium">归属活动（可选对接）</label>
            <select
              value={draft.activityId}
              onChange={(e) => handleSelectActivityInForm(e.target.value)}
              className={inputCls}
              style={inputStyle}
            >
              <option value="">不归属任何活动（本校独立赛事）</option>
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  对接活动：{a.name}
                </option>
              ))}
            </select>
          </div>

          {/* 衔接活动项目库 / 平台项目池的轻量参赛项目选择器 */}
          {(() => {
            const linkedAct = draft.activityId
              ? getFitnessActivityById(draft.activityId)
              : undefined;
            const tournamentEnabledLibs = libraryItems.filter(
              (i) => i.enabled && i.applicableScenes.includes("tournament")
            );
            const actLibIds = new Set(linkedAct?.selectedItemIds ?? []);
            const hasActPool = Boolean(linkedAct && actLibIds.size > 0);
            const isStrict = linkedAct?.projectScopeMode === "restricted";

            const primaryItems = hasActPool
              ? tournamentEnabledLibs.filter((i) => actLibIds.has(i.id))
              : tournamentEnabledLibs.filter(
                  (i) =>
                    !poolKw.trim() ||
                    i.name.toLowerCase().includes(poolKw.trim().toLowerCase()) ||
                    i.sportCategory.includes(poolKw.trim())
                );
            const extraPlatformItems = hasActPool && !isStrict
              ? tournamentEnabledLibs.filter(
                  (i) =>
                    !actLibIds.has(i.id) &&
                    (!poolKw.trim() ||
                      i.name.toLowerCase().includes(poolKw.trim().toLowerCase()) ||
                      i.sportCategory.includes(poolKw.trim()))
                )
              : [];

            return (
              <div
                className="space-y-2.5 rounded-xl border p-3.5"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderColor: "var(--mp-border)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium">
                    <span>本次参赛项目池（已选 {draft.selectedSportIds.length} 项）</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10.5px] font-normal"
                      style={{
                        backgroundColor: "var(--mp-primary-soft)",
                        color: "var(--mp-primary)",
                      }}
                    >
                      {hasActPool
                        ? isStrict
                          ? "来自活动项目库 · 严格子集"
                          : "优先推荐活动项目库"
                        : "来自平台标准项目库"}
                    </span>
                  </div>
                  {(!hasActPool || poolExtraOpen) && (
                    <input
                      type="text"
                      value={poolKw}
                      onChange={(e) => setPoolKw(e.target.value)}
                      placeholder="筛选项目..."
                      className="w-36 rounded border px-2 py-1 text-[11.5px]"
                      style={inputStyle}
                    />
                  )}
                </div>

                {hasActPool && actLibIds.size === 1 && (
                  <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                    该活动仅包含 1 个标准项目，已自动默认选中；保存后添加年级组别将自动挂载。
                  </div>
                )}

                <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
                  {primaryItems.map((item) => {
                    const checked = draft.selectedSportIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleDraftSport(item.id)}
                        className="rounded-lg border px-2.5 py-1 text-[12px] transition-colors"
                        style={
                          checked
                            ? {
                                backgroundColor: "var(--mp-primary)",
                                borderColor: "var(--mp-primary)",
                                color: "#ffffff",
                                fontWeight: 500,
                              }
                            : {
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                                color: "var(--mp-text-secondary)",
                              }
                        }
                      >
                        {checked ? "✓ " : ""}
                        {item.name}
                      </button>
                    );
                  })}
                </div>

                {hasActPool && !isStrict && extraPlatformItems.length > 0 && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => setPoolExtraOpen((v) => !v)}
                      className="text-[11.5px] font-medium hover:underline"
                      style={{ color: "var(--mp-primary)" }}
                    >
                      {poolExtraOpen
                        ? "收起平台补充项目"
                        : "+ 从平台项目库补充额外特色项目（选填）"}
                    </button>
                    {poolExtraOpen && (
                      <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
                        {extraPlatformItems.map((item) => {
                          const checked = draft.selectedSportIds.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleDraftSport(item.id)}
                              className="rounded-lg border px-2.5 py-1 text-[11.5px]"
                              style={
                                checked
                                  ? {
                                      backgroundColor: "var(--mp-primary)",
                                      borderColor: "var(--mp-primary)",
                                      color: "#ffffff",
                                    }
                                  : {
                                      backgroundColor: "var(--mp-card-bg)",
                                      borderColor: "var(--mp-border)",
                                      color: "var(--mp-text-muted)",
                                    }
                              }
                            >
                              {checked ? "✓ " : ""}
                              {item.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium">
                <span style={{ color: "var(--mp-danger)" }}>* </span>报名开始
              </label>
              <DateTimePicker
                value={draft.regStartDate}
                onChange={(v) => setDraft((p) => ({ ...p, regStartDate: v }))}
                defaultTime="08:00"
                ariaLabel="报名开始时间"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium">
                <span style={{ color: "var(--mp-danger)" }}>* </span>报名截止
              </label>
              <DateTimePicker
                value={draft.regEndDate}
                onChange={(v) => setDraft((p) => ({ ...p, regEndDate: v }))}
                defaultTime="18:00"
                ariaLabel="报名截止时间"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium">
                <span style={{ color: "var(--mp-danger)" }}>* </span>比赛开始
              </label>
              <DateTimePicker
                value={draft.matchStartDate}
                onChange={(v) => setDraft((p) => ({ ...p, matchStartDate: v }))}
                defaultTime="08:00"
                ariaLabel="比赛开始时间"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium">
                <span style={{ color: "var(--mp-danger)" }}>* </span>比赛结束
              </label>
              <DateTimePicker
                value={draft.matchEndDate}
                onChange={(v) => setDraft((p) => ({ ...p, matchEndDate: v }))}
                defaultTime="18:00"
                ariaLabel="比赛结束时间"
              />
            </div>
          </div>

          {/* 折叠更多设置 */}
          <div className="rounded-lg border" style={{ borderColor: "var(--mp-border)" }}>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-[12.5px] font-medium"
              style={{ color: "var(--mp-text-secondary)" }}
            >
              <span>更多设置（赛事级别、主办方、安全准入 — 选填）</span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showAdvanced && (
              <div
                className="space-y-3 border-t p-3.5"
                style={{ borderColor: "var(--mp-border)" }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[12px] font-medium">赛事级别</label>
                    <select
                      value={draft.level}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, level: e.target.value as TournamentLevel }))
                      }
                      className={inputCls}
                      style={inputStyle}
                    >
                      <option value="校级">校级</option>
                      <option value="区县级">区县级</option>
                      <option value="市级">市级</option>
                      <option value="省级">省级</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-medium">主办单位</label>
                    <input
                      type="text"
                      value={draft.hostOrg}
                      onChange={(e) => setDraft((p) => ({ ...p, hostOrg: e.target.value }))}
                      placeholder="学校体育教研组"
                      className={inputCls}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-[12.5px]">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.requireConsent}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, requireConsent: e.target.checked }))
                      }
                    />
                    <span>报名须在线签署知情同意书</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.requireInsurance}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, requireInsurance: e.target.checked }))
                      }
                    />
                    <span>报名须校验有效意外险保单（有效期内自动复用，免重复上传）</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px]">
            <input
              type="checkbox"
              checked={draft.published}
              onChange={(e) => setDraft((p) => ({ ...p, published: e.target.checked }))}
            />
            <span>保存后立即发布</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
            >
              取消
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
              >
                保存修改
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
                >
                  仅保存
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="mp-btn-primary inline-flex items-center gap-1 px-4 py-1.5 text-[12.5px] font-medium"
                >
                  <span>保存并去设置组别</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </FitnessModal>

      {/* 从模板快建弹窗 */}
      <FitnessModal
        open={tplModalOpen}
        onClose={() => setTplModalOpen(false)}
        maxWidthClass="max-w-[600px]"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <div>
            <h2 className="text-[16px] font-semibold">从常用赛事模板快速创建</h2>
            <p className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              自动生成对应年级组别与项目配置，创建后可随时微调
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTplModalOpen(false)}
            className="rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <div className="grid gap-2.5">
            {TOURNAMENT_QUICK_TEMPLATES.map((tpl) => {
              const active = selectedTpl.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedTpl(tpl);
                    setTplNameInput(tpl.defaultTournamentName);
                  }}
                  className="rounded-xl border p-3.5 text-left transition-colors"
                  style={
                    active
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold">{tpl.name}</span>
                    <span
                      className="rounded px-2 py-0.5 text-[11px]"
                      style={{
                        backgroundColor: "var(--mp-card-bg)",
                        color: "var(--mp-primary)",
                      }}
                    >
                      {tpl.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                    {tpl.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium">新赛事名称</label>
            <input
              type="text"
              value={tplNameInput}
              onChange={(e) => setTplNameInput(e.target.value)}
              className={inputCls}
              style={inputStyle}
            />
          </div>
        </div>

        <div
          className="flex justify-end gap-2 border-t px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <button
            type="button"
            onClick={() => setTplModalOpen(false)}
            className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleCreateFromTemplate}
            className="mp-btn-primary inline-flex items-center gap-1 px-4 py-1.5 text-[12.5px] font-medium"
          >
            <span>立即创建并进入配置</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </FitnessModal>

      {/* 全量可调「调整归属」弹窗 */}
      <FitnessModal
        open={Boolean(bindTarget)}
        onClose={() => setBindTarget(null)}
        maxWidthClass="max-w-[460px]"
      >
        {bindTarget && (
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold">调整赛事归属活动</h3>
              <button type="button" onClick={() => setBindTarget(null)} className="rounded p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
              为「<strong>{bindTarget.name}</strong>」选择新归属。调整后成绩将按新活动口径汇总，已有组别与赛程不受影响。
            </p>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium">所属活动</label>
              <select
                value={bindActivityId}
                onChange={(e) => setBindActivityId(e.target.value)}
                className={inputCls}
                style={inputStyle}
              >
                <option value="">不归属任何活动（转为本校独立赛事）</option>
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBindTarget(null)}
                className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  updateTournamentActivityBinding(
                    bindTarget.id,
                    bindActivityId || null
                  );
                  toast.success(
                    bindActivityId ? "已更新归属活动" : "已转为本校独立赛事"
                  );
                  setBindTarget(null);
                }}
                className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
              >
                确认调整
              </button>
            </div>
          </div>
        )}
      </FitnessModal>

      {/* 删除确认弹窗 */}
      <FitnessModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidthClass="max-w-[420px]"
      >
        {deleteTarget && (
          <div className="space-y-4 p-5">
            <h3 className="text-[16px] font-semibold">确认删除赛事</h3>
            <p className="text-[13px]" style={{ color: "var(--mp-text-secondary)" }}>
              {deleteTarget.competitionUnits.some((u) => u.locked)
                ? `「${deleteTarget.name}」已有开赛组别，无法直接删除。`
                : `确认删除「${deleteTarget.name}」？删除后不可恢复。`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
              >
                取消
              </button>
              {!deleteTarget.competitionUnits.some((u) => u.locked) && (
                <button
                  type="button"
                  onClick={() => {
                    deleteFitnessTournament(deleteTarget.id);
                    toast.success("已删除赛事");
                    setDeleteTarget(null);
                  }}
                  className="rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                  style={{ backgroundColor: "var(--mp-danger)" }}
                >
                  确认删除
                </button>
              )}
            </div>
          </div>
        )}
      </FitnessModal>
    </div>
  );
}
