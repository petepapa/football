import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";
import {
  DEFAULT_ACTIVITY_LOGO,
  SCENE_META,
  computeActivityStatus,
  createFitnessActivity,
  deleteFitnessActivity,
  duplicateFitnessActivity,
  toggleFitnessActivityPublish,
  updateFitnessActivity,
  useFitnessActivities,
  type ActivityOrganizationMode,
  type ActivityScopeType,
  type ActivityStatus,
  type FitnessActivity,
} from "../activityData";
import { DateTimePicker } from "../components/DateTimePicker";
import { FitnessModal } from "../components/FitnessModal";
import {
  PARTICIPANT_UNIT_LABEL,
  SCENE_LABEL,
  formatPlayModeLabel,
  formatRuleSummary,
  getSportLibraryItemById,
  useSportLibrary,
  type SportScene,
} from "../sportLibraryStore";
import {
  getTournamentsByActivityId,
  setActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";

const STATUS_META: Record<
  ActivityStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  draft: {
    label: "草稿",
    bg: "var(--mp-card-subtle)",
    color: "var(--mp-text-muted)",
    border: "var(--mp-border)",
  },
  upcoming: {
    label: "未开始",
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

const COVER_GRADIENTS: Record<"blue" | "teal" | "amber", { label: string; css: string }> = {
  blue: {
    label: "活力蓝",
    css: "linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)",
  },
  teal: {
    label: "青翠绿",
    css: "linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)",
  },
  amber: {
    label: "阳光橙",
    css: "linear-gradient(135deg, #b45309 0%, #f59e0b 100%)",
  },
};

const SCOPE_OPTIONS: ActivityScopeType[] = [
  "区县范围",
  "市级范围",
  "省级范围",
  "全国范围",
];

const SCENES_ORDER: SportScene[] = ["tournament", "fitness", "exercise", "exam"];

interface ActivityFormDraft {
  name: string;
  startDate: string;
  endDate: string;
  scopeType: ActivityScopeType;
  scopeDetail: string;
  enabledScenes: SportScene[];
  published: boolean;
  intro: string;
  logoUrl: string;
  logoName: string;
  coverStyle: "blue" | "teal" | "amber";
  coverUrl: string;
  coverFileName: string;
  attachments: string[];
  selectedSportIds: string[];
  projectScopeMode: "recommended" | "restricted";
  // 按官方级别从高到低排序的 6 项组织单位
  guidanceOrg: string;
  hostOrg: string;
  organizerOrg: string;
  coOrganizerOrg: string;
  operatorOrg: string;
  supportOrg: string;
  // 规程与合规复用
  organizationMode: ActivityOrganizationMode;
  regulationText: string;
  reuseInsurance: boolean;
  reuseConsent: boolean;
  requireSafetyExam: boolean;
}

const ORG_LEVEL_FIELDS: Array<{
  key: keyof Pick<
    ActivityFormDraft,
    "guidanceOrg" | "hostOrg" | "organizerOrg" | "coOrganizerOrg" | "operatorOrg" | "supportOrg"
  >;
  order: number;
  label: string;
  placeholder: string;
}> = [
  { key: "guidanceOrg", order: 1, label: "指导单位", placeholder: "例如：市教育局体卫艺处" },
  { key: "hostOrg", order: 2, label: "主办单位", placeholder: "例如：区教育体育局" },
  { key: "organizerOrg", order: 3, label: "承办单位", placeholder: "例如：区青少年体育促进中心" },
  { key: "coOrganizerOrg", order: 4, label: "协办单位", placeholder: "例如：区中小学体育协会" },
  { key: "operatorOrg", order: 5, label: "运营服务单位", placeholder: "例如：校园体育技术服务团队" },
  { key: "supportOrg", order: 6, label: "支持单位", placeholder: "例如：区体质监测专家组 / 器材支持单位" },
];

function createEmptyDraft(): ActivityFormDraft {
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 45 * 86400_000);
  const fmt = (d: Date, time: string) => {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${time}`;
  };
  return {
    name: "",
    startDate: fmt(now, "08:00"),
    endDate: fmt(nextMonth, "18:00"),
    scopeType: "区县范围",
    scopeDetail: "",
    enabledScenes: ["tournament", "fitness"],
    published: true,
    intro: "",
    logoUrl: DEFAULT_ACTIVITY_LOGO,
    logoName: "活动默认徽标.svg",
    coverStyle: "blue",
    coverUrl: "",
    coverFileName: "",
    attachments: [],
    selectedSportIds: [],
    projectScopeMode: "recommended",
    guidanceOrg: "",
    hostOrg: "",
    organizerOrg: "",
    coOrganizerOrg: "",
    operatorOrg: "",
    supportOrg: "",
    organizationMode: "single_tier",
    regulationText: "",
    reuseInsurance: true,
    reuseConsent: true,
    requireSafetyExam: false,
  };
}

function fromActivity(act: FitnessActivity): ActivityFormDraft {
  return {
    name: act.name,
    startDate: act.startDate,
    endDate: act.endDate,
    scopeType: act.scopeType,
    scopeDetail: act.scopeDetail,
    enabledScenes: [...act.enabledScenes],
    published: act.published,
    intro: act.intro,
    logoUrl: act.logoUrl || DEFAULT_ACTIVITY_LOGO,
    logoName: act.logoName || "活动徽标",
    coverStyle: act.coverStyle,
    coverUrl: act.coverUrl ?? "",
    coverFileName: act.coverFileName ?? "",
    attachments: [...act.attachments],
    selectedSportIds: [...act.selectedItemIds],
    projectScopeMode: act.projectScopeMode ?? "recommended",
    guidanceOrg: act.guidanceOrg ?? "",
    hostOrg: act.hostOrg ?? "",
    organizerOrg: act.organizerOrg ?? "",
    coOrganizerOrg: act.coOrganizerOrg ?? "",
    operatorOrg: act.operatorOrg ?? "",
    supportOrg: act.supportOrg ?? "",
    organizationMode: act.organizationMode,
    regulationText: act.regulationText,
    reuseInsurance: act.complianceConfig.reuseInsurance,
    reuseConsent: act.complianceConfig.reuseConsent,
    requireSafetyExam: act.complianceConfig.requireSafetyExam,
  };
}

const inputCls = "w-full rounded-lg border px-3 py-2 text-[13px] outline-none";
const inputStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border)",
  color: "var(--mp-text)",
};

export function FitnessActivityPage() {
  const navigate = useNavigate();
  const activities = useFitnessActivities();
  const libraryItems = useSportLibrary();
  useFitnessTournaments();

  const [mode, setMode] = React.useState<"list" | "editor">("list");
  const [keyword, setKeyword] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | ActivityStatus>("all");

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<ActivityFormDraft>(createEmptyDraft);

  // 单层关联项目选择弹窗（独立单页编辑 + 单层弹窗选项目，避免弹窗套弹窗）
  const [sportPickerOpen, setSportPickerOpen] = React.useState(false);
  const [pickerKw, setPickerKw] = React.useState("");
  const [pickerCat, setPickerCat] = React.useState("全部");
  const [pickerOnlyNational, setPickerOnlyNational] = React.useState(false);
  const [pickerMatchScene, setPickerMatchScene] = React.useState(false);
  const [pickerIds, setPickerIds] = React.useState<string[]>([]);

  const [detailActivity, setDetailActivity] = React.useState<FitnessActivity | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<FitnessActivity | null>(null);

  const logoInputRef = React.useRef<HTMLInputElement>(null);
  const coverInputRef = React.useRef<HTMLInputElement>(null);
  const attachInputRef = React.useRef<HTMLInputElement>(null);

  const enabledSports = React.useMemo(
    () => libraryItems.filter((i) => i.enabled),
    [libraryItems]
  );

  const pickerCategories = React.useMemo(
    () => ["全部", ...Array.from(new Set(enabledSports.map((i) => i.sportCategory)))],
    [enabledSports]
  );

  const filteredPickerSports = React.useMemo(() => {
    const kw = pickerKw.trim().toLowerCase();
    return enabledSports.filter((item) => {
      if (pickerCat !== "全部" && item.sportCategory !== pickerCat) return false;
      if (pickerOnlyNational && !item.isNationalStandard) return false;
      if (
        pickerMatchScene &&
        !item.applicableScenes.some((sc) => draft.enabledScenes.includes(sc))
      ) {
        return false;
      }
      if (!kw) return true;
      const playText = item.supportedPlayModes
        .map((pm) => formatPlayModeLabel(pm, item.participantUnit, item.scoringKind))
        .join(" ")
        .toLowerCase();
      return (
        item.name.toLowerCase().includes(kw) ||
        item.sportCategory.toLowerCase().includes(kw) ||
        playText.includes(kw)
      );
    });
  }, [enabledSports, pickerKw, pickerCat, pickerOnlyNational, pickerMatchScene, draft.enabledScenes]);

  const filtered = React.useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return activities.filter((act) => {
      const st = computeActivityStatus(act);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!kw) return true;
      return (
        act.name.toLowerCase().includes(kw) ||
        act.hostOrg.toLowerCase().includes(kw) ||
        act.guidanceOrg.toLowerCase().includes(kw) ||
        act.organizerOrg.toLowerCase().includes(kw) ||
        act.scopeType.toLowerCase().includes(kw)
      );
    });
  }, [activities, keyword, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setDraft(createEmptyDraft());
    setMode("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEdit = (act: FitnessActivity) => {
    setEditingId(act.id);
    setDraft(fromActivity(act));
    setMode("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleImageUpload = (file: File | undefined, target: "logo" | "cover") => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      if (target === "logo") {
        setDraft((p) => ({ ...p, logoUrl: result, logoName: file.name }));
        toast.success(`已上传活动徽标：${file.name}`);
      } else {
        setDraft((p) => ({ ...p, coverUrl: result, coverFileName: file.name }));
        toast.success(`已上传活动封面：${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAttachmentFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const names = Array.from(files).map((f) => f.name);
    setDraft((p) => ({
      ...p,
      attachments: Array.from(new Set([...p.attachments, ...names])),
    }));
    toast.success(`已添加 ${names.length} 个附件`);
  };

  const toggleScene = (scene: SportScene) => {
    setDraft((prev) => {
      const exists = prev.enabledScenes.includes(scene);
      if (exists && prev.enabledScenes.length <= 1) {
        toast.info("至少保留一个业务模块");
        return prev;
      }
      return {
        ...prev,
        enabledScenes: exists
          ? prev.enabledScenes.filter((s) => s !== scene)
          : [...prev.enabledScenes, scene],
      };
    });
  };

  const handleSave = (publishState: boolean) => {
    if (!draft.name.trim()) {
      toast.error("请填写活动名称");
      return;
    }
    if (!draft.startDate || !draft.endDate) {
      toast.error("请选择活动起止时间");
      return;
    }
    if (draft.endDate < draft.startDate) {
      toast.error("结束时间不能早于开始时间");
      return;
    }

    const existing = editingId ? activities.find((a) => a.id === editingId) : undefined;
    const prevRefMap = new Map((existing?.projectRefs ?? []).map((r) => [r.sportItemId, r]));
    const nextRefs = draft.selectedSportIds.map((sid) => {
      const prev = prevRefMap.get(sid);
      if (prev) return prev;
      const lib = getSportLibraryItemById(sid);
      return {
        sportItemId: sid,
        rulePolicy: "overridable" as const,
        recommendedPlayMode: lib?.supportedPlayModes[0],
      };
    });

    if (editingId) {
      updateFitnessActivity(editingId, {
        name: draft.name.trim(),
        startDate: draft.startDate,
        endDate: draft.endDate,
        scopeType: draft.scopeType,
        scopeDetail: draft.scopeDetail.trim() || `${draft.scopeType}中小学`,
        enabledScenes: draft.enabledScenes,
        published: publishState,
        intro: draft.intro.trim(),
        logoUrl: draft.logoUrl,
        logoName: draft.logoName,
        coverStyle: draft.coverStyle,
        coverUrl: draft.coverUrl || undefined,
        coverFileName: draft.coverFileName || undefined,
        attachments: draft.attachments,
        projectRefs: nextRefs,
        projectScopeMode: draft.projectScopeMode,
        guidanceOrg: draft.guidanceOrg.trim(),
        hostOrg: draft.hostOrg.trim(),
        organizerOrg: draft.organizerOrg.trim(),
        coOrganizerOrg: draft.coOrganizerOrg.trim(),
        operatorOrg: draft.operatorOrg.trim(),
        supportOrg: draft.supportOrg.trim(),
        organizationMode: draft.organizationMode,
        regulationText: draft.regulationText,
        complianceConfig: {
          reuseInsurance: draft.reuseInsurance,
          reuseConsent: draft.reuseConsent,
          requireSafetyExam: draft.requireSafetyExam,
        },
      });
      toast.success(publishState ? "已保存并发布活动" : "已保存为草稿");
    } else {
      createFitnessActivity({
        name: draft.name.trim(),
        logoUrl: draft.logoUrl || DEFAULT_ACTIVITY_LOGO,
        logoName: draft.logoName || "活动默认徽标.svg",
        coverStyle: draft.coverStyle,
        coverLabel: draft.name.trim(),
        coverUrl: draft.coverUrl || undefined,
        coverFileName: draft.coverFileName || undefined,
        startDate: draft.startDate,
        endDate: draft.endDate,
        published: publishState,
        intro: draft.intro.trim() || "用于统一协调下属赛事、体测数据与全区/全校总分汇总。",
        guidanceOrg: draft.guidanceOrg.trim(),
        hostOrg: draft.hostOrg.trim() || "活动主办组委会",
        organizerOrg: draft.organizerOrg.trim(),
        coOrganizerOrg: draft.coOrganizerOrg.trim(),
        operatorOrg: draft.operatorOrg.trim(),
        supportOrg: draft.supportOrg.trim(),
        chiefReferee: "",
        committeeList: "",
        regulationText: draft.regulationText,
        regulationFiles: [],
        scopeType: draft.scopeType,
        scopeDetail: draft.scopeDetail.trim() || `${draft.scopeType}中小学`,
        enabledScenes: draft.enabledScenes,
        organizationMode: draft.organizationMode,
        promotionChannels: [],
        complianceConfig: {
          reuseInsurance: draft.reuseInsurance,
          reuseConsent: draft.reuseConsent,
          requireSafetyExam: draft.requireSafetyExam,
        },
        aggregateRuleNote: "按参与学校汇总下属赛事与体测完成数据。",
        projectRefs: nextRefs,
        projectScopeMode: draft.projectScopeMode,
        attachments: draft.attachments,
      });
      toast.success(publishState ? "活动创建并发布成功" : "已保存活动草稿");
    }

    setMode("list");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ==================== 独立单页：新建 / 编辑活动 ====================
  if (mode === "editor") {
    const pickerNationalCount = pickerIds.filter(
      (id) => getSportLibraryItemById(id)?.isNationalStandard
    ).length;

    return (
      <div className="space-y-4 pb-10">
        {/* 顶部返回栏 */}
        <section className="mp-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode("list")}
              className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返回活动列表</span>
            </button>
            <div>
              <h1 className="text-[18px] font-semibold tracking-tight">
                {editingId ? "编辑活动" : "新建活动"}
              </h1>
              <p className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                单页配置基本信息、组织单位、形象附件与关联体育项目
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("list")}
              className="mp-btn-secondary px-3 py-1.5 text-[12.5px]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
            >
              存为草稿
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
            >
              {editingId ? "保存并发布" : "创建并发布"}
            </button>
          </div>
        </section>

        {/* 主体两栏：左侧分块表单 + 右侧粘性预览卡 */}
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {/* 卡片 1：基本信息与活动描述 */}
            <section className="mp-card space-y-4 p-5">
              <div className="border-b pb-2.5" style={{ borderColor: "var(--mp-border)" }}>
                <h2 className="text-[15px] font-semibold">1. 基本信息与活动描述</h2>
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium">
                  <span style={{ color: "var(--mp-danger)" }}>* </span>活动名称
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                  placeholder="例如：2026 年春季蜀山区校园体测与体育节"
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium">
                    <span style={{ color: "var(--mp-danger)" }}>* </span>开始时间
                  </label>
                  <DateTimePicker
                    value={draft.startDate}
                    onChange={(v) => setDraft((p) => ({ ...p, startDate: v }))}
                    defaultTime="08:00"
                    ariaLabel="活动开始时间"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium">
                    <span style={{ color: "var(--mp-danger)" }}>* </span>结束时间
                  </label>
                  <DateTimePicker
                    value={draft.endDate}
                    onChange={(v) => setDraft((p) => ({ ...p, endDate: v }))}
                    defaultTime="18:00"
                    ariaLabel="活动结束时间"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium">适用范围</label>
                  <select
                    value={draft.scopeType}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, scopeType: e.target.value as ActivityScopeType }))
                    }
                    className={inputCls}
                    style={inputStyle}
                  >
                    {SCOPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium">面向区域/学校说明</label>
                  <input
                    type="text"
                    value={draft.scopeDetail}
                    onChange={(e) => setDraft((p) => ({ ...p, scopeDetail: e.target.value }))}
                    placeholder="例如：全区小学与初中"
                    className={inputCls}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium">
                  <span style={{ color: "var(--mp-danger)" }}>* </span>包含业务模块
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SCENES_ORDER.map((sc) => {
                    const checked = draft.enabledScenes.includes(sc);
                    return (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => toggleScene(sc)}
                        className="rounded-lg border px-3 py-2 text-left text-[12.5px] transition-colors"
                        style={
                          checked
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
                        <div>{SCENE_META[sc].label}</div>
                        <div className="mt-0.5 text-[10.5px] font-normal opacity-75">
                          {SCENE_META[sc].badge}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium">活动描述</label>
                <textarea
                  rows={3}
                  value={draft.intro}
                  onChange={(e) => setDraft((p) => ({ ...p, intro: e.target.value }))}
                  placeholder="说明活动背景、参赛对象、总体赛制或跨赛事学校总分统计口径"
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
            </section>

            {/* 卡片 2：组织单位（按官方级别从高到低排序） */}
            <section className="mp-card space-y-4 p-5">
              <div className="border-b pb-2.5" style={{ borderColor: "var(--mp-border)" }}>
                <h2 className="text-[15px] font-semibold">2. 组织单位（按官方级别排序）</h2>
                <p className="mt-0.5 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                  严格按「指导 → 主办 → 承办 → 协办 → 运营服务 → 支持」层级顺序录入与对外展示
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {ORG_LEVEL_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium">
                      <span
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[10.5px] font-semibold"
                        style={{
                          backgroundColor: "var(--mp-primary-soft)",
                          color: "var(--mp-primary)",
                        }}
                      >
                        {field.order}
                      </span>
                      <span>{field.label}</span>
                    </label>
                    <input
                      type="text"
                      value={draft[field.key]}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, [field.key]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className={inputCls}
                      style={inputStyle}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* 卡片 3：形象展示与附件上传 */}
            <section className="mp-card space-y-4 p-5">
              <div className="border-b pb-2.5" style={{ borderColor: "var(--mp-border)" }}>
                <h2 className="text-[15px] font-semibold">3. 徽标、封面图与活动附件</h2>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {/* 徽标上传 */}
                <div className="mp-subtle-panel space-y-2.5 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold">活动徽标</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          logoUrl: DEFAULT_ACTIVITY_LOGO,
                          logoName: "活动默认徽标.svg",
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[11.5px]"
                      style={{ color: "var(--mp-text-muted)" }}
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>恢复默认</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={draft.logoUrl || DEFAULT_ACTIVITY_LOGO}
                      alt="活动徽标预览"
                      className="h-14 w-14 shrink-0 rounded-xl border object-cover p-1"
                      style={{
                        borderColor: "var(--mp-border)",
                        backgroundColor: "var(--mp-card-bg)",
                      }}
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="truncate text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                        {draft.logoName || "未上传自定义徽标"}
                      </div>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], "logo")}
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="mp-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>上传徽标图片</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 封面图上传 */}
                <div className="mp-subtle-panel space-y-2.5 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold">活动封面图</span>
                    <div className="flex items-center gap-1">
                      {(["blue", "teal", "amber"] as const).map((styleKey) => (
                        <button
                          key={styleKey}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              coverStyle: styleKey,
                              coverUrl: "",
                              coverFileName: "",
                            }))
                          }
                          className="rounded border px-1.5 py-0.5 text-[10.5px]"
                          style={
                            !draft.coverUrl && draft.coverStyle === styleKey
                              ? {
                                  borderColor: "var(--mp-primary)",
                                  color: "var(--mp-primary)",
                                  backgroundColor: "var(--mp-card-bg)",
                                  fontWeight: 600,
                                }
                              : {
                                  borderColor: "var(--mp-border)",
                                  color: "var(--mp-text-muted)",
                                }
                          }
                        >
                          {COVER_GRADIENTS[styleKey].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {draft.coverUrl ? (
                      <img
                        src={draft.coverUrl}
                        alt="封面预览"
                        className="h-14 w-24 shrink-0 rounded-lg border object-cover"
                        style={{ borderColor: "var(--mp-border)" }}
                      />
                    ) : (
                      <div
                        className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg px-2 text-center text-[10.5px] font-medium text-white"
                        style={{ background: COVER_GRADIENTS[draft.coverStyle].css }}
                      >
                        渐变封面
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="truncate text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                        {draft.coverFileName || "未传图时使用主题渐变封面"}
                      </div>
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], "cover")}
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => coverInputRef.current?.click()}
                          className="mp-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px]"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          <span>上传封面图</span>
                        </button>
                        {draft.coverUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({ ...p, coverUrl: "", coverFileName: "" }))
                            }
                            className="mp-btn-secondary px-2 py-1 text-[11.5px]"
                          >
                            清除
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 活动附件 */}
              <div className="mp-subtle-panel space-y-2.5 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[12.5px] font-semibold">活动附件（红头文件 / 规程 / 报名模板）</div>
                    <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                      支持多文件上传，展示给各参赛学校下载
                    </div>
                  </div>
                  <input
                    ref={attachInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      handleAttachmentFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => attachInputRef.current?.click()}
                    className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>上传附件</span>
                  </button>
                </div>

                {draft.attachments.length > 0 && (
                  <div className="space-y-1.5">
                    {draft.attachments.map((fileName) => (
                      <div
                        key={fileName}
                        className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-[12px]"
                        style={{
                          backgroundColor: "var(--mp-card-bg)",
                          borderColor: "var(--mp-border)",
                        }}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--mp-primary)" }} />
                          <span className="truncate">{fileName}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              attachments: p.attachments.filter((f) => f !== fileName),
                            }))
                          }
                          className="rounded p-0.5 hover:bg-black/5"
                          style={{ color: "var(--mp-danger)" }}
                          title="删除附件"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 卡片 4：关联体育项目（单层弹窗从项目库勾选引用） */}
            <section className="mp-card space-y-3.5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--mp-border)" }}>
                <div>
                  <h2 className="text-[15px] font-semibold">4. 关联体育项目（从体育项目库引用，选填）</h2>
                  <p className="mt-0.5 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                    用于明确本次活动覆盖的标准项目清单；不选则不限制下属赛事自由选项目
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPickerKw("");
                    setPickerCat("全部");
                    setPickerOnlyNational(false);
                    setPickerMatchScene(false);
                    setPickerIds([...draft.selectedSportIds]);
                    setSportPickerOpen(true);
                  }}
                  className="mp-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px]"
                >
                  <ListChecks className="h-4 w-4" />
                  <span>选择关联项目</span>
                </button>
              </div>

              {draft.selectedSportIds.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed p-5 text-center text-[12.5px]"
                  style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
                >
                  暂未引用特定项目：下属赛事可直接从「体育项目库」自由挑选任意启用项目
                </div>
              ) : (
                <div className="space-y-3">
                  {/* 策略二选一 */}
                  <div className="mp-subtle-panel flex flex-wrap items-center gap-4 px-3.5 py-2.5 text-[12.5px]">
                    <span className="font-medium" style={{ color: "var(--mp-text-secondary)" }}>
                      下属赛事选用策略：
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="radio"
                        checked={draft.projectScopeMode === "recommended"}
                        onChange={() =>
                          setDraft((p) => ({ ...p, projectScopeMode: "recommended" }))
                        }
                      />
                      <span>推荐模式（置顶标亮，允许各校增选其他项目）</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="radio"
                        checked={draft.projectScopeMode === "restricted"}
                        onChange={() =>
                          setDraft((p) => ({ ...p, projectScopeMode: "restricted" }))
                        }
                      />
                      <span>限定模式（下属赛事仅能从以下清单中选用）</span>
                    </label>
                  </div>

                  {/* 已引用项目结构化清单 */}
                  <div className="space-y-2">
                    {draft.selectedSportIds.map((sid, idx) => {
                      const item = getSportLibraryItemById(sid);
                      if (!item) return null;
                      return (
                        <div
                          key={sid}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
                          style={{
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="font-mono text-[11px]"
                                style={{ color: "var(--mp-text-muted)" }}
                              >
                                #{idx + 1}
                              </span>
                              <span className="text-[13.5px] font-semibold">{item.name}</span>
                              {item.isNationalStandard && (
                                <span
                                  className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                                  style={{
                                    backgroundColor: "var(--mp-success-soft)",
                                    color: "var(--mp-success)",
                                  }}
                                >
                                  国标体测
                                </span>
                              )}
                              <span
                                className="rounded border px-1.5 py-0.5 text-[10.5px]"
                                style={{
                                  backgroundColor: "var(--mp-card-bg)",
                                  borderColor: "var(--mp-border)",
                                }}
                              >
                                {item.sportCategory} · {PARTICIPANT_UNIT_LABEL[item.participantUnit]}
                              </span>
                              {item.supportedPlayModes.map((pm) => (
                                <span
                                  key={pm}
                                  className="rounded px-1.5 py-0.5 text-[10.5px]"
                                  style={{
                                    backgroundColor: "var(--mp-primary-soft)",
                                    color: "var(--mp-primary)",
                                  }}
                                >
                                  {formatPlayModeLabel(pm, item.participantUnit, item.scoringKind)}
                                </span>
                              ))}
                            </div>
                            <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                              {formatRuleSummary(item)}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                selectedSportIds: p.selectedSportIds.filter((id) => id !== sid),
                              }))
                            }
                            className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[11.5px]"
                            style={{ color: "var(--mp-danger)" }}
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>移除</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* 卡片 5：总规程补充要点 */}
            <section className="mp-card space-y-3.5 p-5">
              <div className="border-b pb-2.5" style={{ borderColor: "var(--mp-border)" }}>
                <h2 className="text-[15px] font-semibold">5. 总规程补充要点（选填）</h2>
                <p className="mt-0.5 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                  如须要求保险或签署知情同意书，请在具体下属赛事中按风险等级按需开启
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium">总规程补充要点</label>
                <textarea
                  rows={2}
                  value={draft.regulationText}
                  onChange={(e) => setDraft((p) => ({ ...p, regulationText: e.target.value }))}
                  placeholder="例如：各校代表队限报人数、区级汇总总积分办法、申诉与纪律说明等"
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
            </section>

            {/* 底部操作条 */}
            <section className="mp-card flex flex-wrap items-center justify-between gap-3 p-4">
              <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                当前已关联 {draft.selectedSportIds.length} 个体育项目 · {draft.attachments.length} 个附件
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode("list")}
                  className="mp-btn-secondary px-3.5 py-2 text-[12.5px]"
                >
                  取消返回
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  className="mp-btn-secondary px-4 py-2 text-[12.5px]"
                >
                  存为草稿
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="mp-btn-primary px-5 py-2 text-[13px] font-medium"
                >
                  {editingId ? "保存并发布活动" : "创建并发布活动"}
                </button>
              </div>
            </section>
          </div>

          {/* 右栏：实时效果预览卡 */}
          <aside className="mp-card space-y-4 p-4 lg:sticky lg:top-4">
            <div className="text-[13px] font-semibold">活动名片实时预览</div>

            <div className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--mp-border)" }}>
              {draft.coverUrl ? (
                <img
                  src={draft.coverUrl}
                  alt="封面实时预览"
                  className="h-28 w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-28 w-full items-end p-3 text-white"
                  style={{ background: COVER_GRADIENTS[draft.coverStyle].css }}
                >
                  <span className="text-[12px] font-medium opacity-90">{draft.scopeType}</span>
                </div>
              )}

              <div className="space-y-3 p-3.5">
                <div className="flex items-start gap-2.5">
                  <img
                    src={draft.logoUrl || DEFAULT_ACTIVITY_LOGO}
                    alt="徽标预览"
                    className="h-10 w-10 shrink-0 rounded-lg border object-cover p-0.5"
                    style={{
                      borderColor: "var(--mp-border)",
                      backgroundColor: "var(--mp-card-subtle)",
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold leading-snug">
                      {draft.name.trim() || "未命名活动"}
                    </div>
                    <div className="mt-0.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      {draft.startDate.slice(0, 10)} 至 {draft.endDate.slice(0, 10)}
                    </div>
                  </div>
                </div>

                {draft.intro.trim() && (
                  <p
                    className="line-clamp-3 text-[11.5px] leading-relaxed"
                    style={{ color: "var(--mp-text-secondary)" }}
                  >
                    {draft.intro.trim()}
                  </p>
                )}

                <div className="flex flex-wrap gap-1">
                  {draft.enabledScenes.map((sc) => (
                    <span
                      key={sc}
                      className="rounded px-1.5 py-0.5 text-[10.5px]"
                      style={{
                        backgroundColor: "var(--mp-primary-soft)",
                        color: "var(--mp-primary)",
                      }}
                    >
                      {SCENE_META[sc].label}
                    </span>
                  ))}
                </div>

                {/* 组织单位按级别预览 */}
                <div
                  className="space-y-1 border-t pt-2.5 text-[11.5px]"
                  style={{ borderColor: "var(--mp-border)" }}
                >
                  {ORG_LEVEL_FIELDS.filter((f) => draft[f.key].trim()).length === 0 ? (
                    <div style={{ color: "var(--mp-text-muted)" }}>暂未填写组织单位</div>
                  ) : (
                    ORG_LEVEL_FIELDS.map((f) => {
                      const val = draft[f.key].trim();
                      if (!val) return null;
                      return (
                        <div key={f.key} className="flex items-start justify-between gap-2">
                          <span className="shrink-0" style={{ color: "var(--mp-text-muted)" }}>
                            {f.label}：
                          </span>
                          <span className="text-right font-medium">{val}</span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div
                  className="flex items-center justify-between border-t pt-2.5 text-[11.5px]"
                  style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
                >
                  <span>关联项目：{draft.selectedSportIds.length} 项</span>
                  <span>附件：{draft.attachments.length} 份</span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* 单层弹窗：从「体育项目库」选择关联项目（面向老师/教育局/活动负责人信息重构） */}
        <FitnessModal
          open={sportPickerOpen}
          onClose={() => setSportPickerOpen(false)}
          maxWidthClass="max-w-[820px]"
        >
          <div
            className="flex items-center justify-between border-b px-5 py-3.5"
            style={{ borderColor: "var(--mp-border)" }}
          >
            <div>
              <h3 className="text-[16px] font-semibold">选择关联体育项目</h3>
              <p className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                直观展示国标体测标识、大项主体、支持玩法（对阵/排位）、适用场景与计分规则，辅助统一活动口径
              </p>
            </div>
            <button type="button" onClick={() => setSportPickerOpen(false)} className="rounded-md p-1">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3 border-b p-4" style={{ borderColor: "var(--mp-border)" }}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={pickerKw}
                  onChange={(e) => setPickerKw(e.target.value)}
                  placeholder="搜索项目名称、大项或玩法（如 跳绳、对阵、50米）"
                  className="w-full rounded-lg border py-1.5 pl-9 pr-3 text-[13px]"
                  style={inputStyle}
                />
              </div>

              {/* 角色高频快捷筛选与批量操作 */}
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

              <button
                type="button"
                onClick={() => setPickerMatchScene((v) => !v)}
                className="rounded-lg border px-2.5 py-1.5 text-[12px] font-medium"
                style={
                  pickerMatchScene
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
                匹配本活动业务
              </button>

              <button
                type="button"
                onClick={() => {
                  const nationalIds = enabledSports
                    .filter((i) => i.isNationalStandard)
                    .map((i) => i.id);
                  setPickerIds((prev) => Array.from(new Set([...prev, ...nationalIds])));
                  toast.success(`已勾选全部 ${nationalIds.length} 项国标体测项目`);
                }}
                className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
                <span>一键勾选国标项</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {pickerCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPickerCat(cat)}
                  className="rounded-full border px-2.5 py-0.5 text-[11.5px]"
                  style={
                    pickerCat === cat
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
            {filteredPickerSports.length === 0 ? (
              <div
                className="rounded-xl border border-dashed p-8 text-center text-[13px]"
                style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
              >
                当前筛选下暂无匹配项目，请放宽搜索或切换筛选开关
              </div>
            ) : (
              filteredPickerSports.map((item) => {
                const checked = pickerIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setPickerIds((prev) =>
                        prev.includes(item.id)
                          ? prev.filter((id) => id !== item.id)
                          : [...prev, item.id]
                      )
                    }
                    className="flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors"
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
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-semibold">{item.name}</span>
                        {item.isNationalStandard && (
                          <span
                            className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                            style={{
                              backgroundColor: "var(--mp-success-soft)",
                              color: "var(--mp-success)",
                            }}
                          >
                            国标体测
                          </span>
                        )}
                        <span
                          className="rounded border px-1.5 py-0.5 text-[10.5px]"
                          style={{
                            backgroundColor: "var(--mp-card-bg)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          {item.sportCategory} · {PARTICIPANT_UNIT_LABEL[item.participantUnit]}
                        </span>
                        {item.supportedPlayModes.map((pm) => (
                          <span
                            key={pm}
                            className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                            style={{
                              backgroundColor: "var(--mp-primary-soft)",
                              color: "var(--mp-primary)",
                            }}
                          >
                            {formatPlayModeLabel(pm, item.participantUnit, item.scoringKind)}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                        <span>{formatRuleSummary(item)}</span>
                        <span>·</span>
                        <span className="inline-flex flex-wrap items-center gap-1">
                          适用：
                          {item.applicableScenes.map((sc) => {
                            const matched = draft.enabledScenes.includes(sc);
                            return (
                              <span
                                key={sc}
                                className="rounded px-1.5 py-px text-[10.5px]"
                                style={
                                  matched
                                    ? {
                                        backgroundColor: "var(--mp-card-bg)",
                                        color: "var(--mp-primary)",
                                        fontWeight: 600,
                                      }
                                    : {
                                        backgroundColor: "var(--mp-card-bg)",
                                        color: "var(--mp-text-muted)",
                                      }
                                }
                              >
                                {SCENE_LABEL[sc]}
                              </span>
                            );
                          })}
                        </span>
                      </div>
                    </div>

                    <span
                      className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[12px] font-medium"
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
                              color: "var(--mp-text-secondary)",
                            }
                      }
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                      <span>{checked ? "已选择" : "选择"}</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3.5"
            style={{ borderColor: "var(--mp-border)" }}
          >
            <div className="flex items-center gap-3 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
              <span>
                已勾选 <strong style={{ color: "var(--mp-text)" }}>{pickerIds.length}</strong> 项
                （其中国标体测 {pickerNationalCount} 项）
              </span>
              {pickerIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPickerIds([])}
                  className="hover:underline"
                  style={{ color: "var(--mp-danger)" }}
                >
                  清空已选
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSportPickerOpen(false)}
                className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft((p) => ({ ...p, selectedSportIds: pickerIds }));
                  setSportPickerOpen(false);
                  toast.success(`已关联 ${pickerIds.length} 个项目`);
                }}
                className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
              >
                确认关联 ({pickerIds.length})
              </button>
            </div>
          </div>
        </FitnessModal>
      </div>
    );
  }

  // ==================== 列表视图 ====================
  return (
    <div className="space-y-4">
      {/* 页头 */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h1 className="text-[19px] font-semibold tracking-tight">活动管理</h1>
          <p className="mt-1 text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
            用于区县联赛、校园体育节等多场赛事与体测的统筹管理；学校日常单场校赛可直接去「赛事管理」新建
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium"
        >
          <Plus className="h-4 w-4" />
          <span>新建活动</span>
        </button>
      </section>

      {/* 搜索筛选条 */}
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
            placeholder="搜索活动名称、指导/主办/承办单位或覆盖范围"
            className="w-full rounded-lg border py-1.5 pl-9 pr-3 text-[13px] outline-none"
            style={inputStyle}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "全部" },
              { id: "ongoing", label: "进行中" },
              { id: "upcoming", label: "未开始" },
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
      </section>

      {/* 活动列表 */}
      {filtered.length === 0 ? (
        <section className="mp-card p-10 text-center">
          <div className="text-[14px] font-medium" style={{ color: "var(--mp-text-secondary)" }}>
            没有匹配的活动
          </div>
          <p className="mt-1 text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
            可清空筛选条件或点击右上角「新建活动」
          </p>
        </section>
      ) : (
        <div className="grid gap-3">
          {filtered.map((act) => {
            const st = computeActivityStatus(act);
            const stBadge = STATUS_META[st];
            const linkedTournaments = getTournamentsByActivityId(act.id);

            return (
              <article
                key={act.id}
                className="mp-card flex flex-wrap items-center justify-between gap-4 p-4 transition-shadow hover:shadow-sm"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <img
                    src={act.logoUrl || DEFAULT_ACTIVITY_LOGO}
                    alt={act.name}
                    className="h-12 w-12 shrink-0 rounded-xl border object-cover p-1"
                    style={{
                      borderColor: "var(--mp-border)",
                      backgroundColor: "var(--mp-card-subtle)",
                    }}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-[15px] font-semibold">{act.name}</h2>
                      <span
                        className="rounded border px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: stBadge.bg,
                          color: stBadge.color,
                          borderColor: stBadge.border,
                        }}
                      >
                        {stBadge.label}
                      </span>
                      <span
                        className="rounded border px-2 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: "var(--mp-card-subtle)",
                          borderColor: "var(--mp-border)",
                          color: "var(--mp-text-secondary)",
                        }}
                      >
                        {act.scopeType}
                      </span>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]"
                      style={{ color: "var(--mp-text-muted)" }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {act.startDate.slice(0, 10)} 至 {act.endDate.slice(0, 10)}
                      </span>
                      {act.guidanceOrg && <span>指导：{act.guidanceOrg}</span>}
                      <span>主办：{act.hostOrg || "未填写"}</span>
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: "var(--mp-primary)" }}
                      >
                        <Trophy className="h-3.5 w-3.5" />
                        下属赛事 {linkedTournaments.length} 场
                      </span>
                      {act.selectedItemIds.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <ListChecks className="h-3.5 w-3.5" />
                          引用 {act.selectedItemIds.length} 个项目（
                          {act.projectScopeMode === "restricted" ? "限定" : "推荐"}）
                        </span>
                      )}
                      {act.attachments.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="h-3.5 w-3.5" />
                          {act.attachments.length} 个附件
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {act.enabledScenes.map((sc) => (
                        <span
                          key={sc}
                          className="rounded px-2 py-0.5 text-[11px]"
                          style={{
                            backgroundColor: "var(--mp-primary-soft)",
                            color: "var(--mp-primary)",
                          }}
                        >
                          {SCENE_META[sc].label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 右侧操作：低频/危险在左 → 最重要最常用在最右侧 */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(act)}
                    className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1.5 text-[12px]"
                    style={{ color: "var(--mp-danger)" }}
                    title="删除活动"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      duplicateFitnessActivity(act.id);
                      toast.success("已复制为新草稿");
                    }}
                    className="mp-btn-secondary inline-flex items-center gap-1 px-2 py-1.5 text-[12px]"
                    title="复制活动"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleFitnessActivityPublish(act.id);
                      toast.success(act.published ? "已撤回为草稿" : "已发布活动");
                    }}
                    className="mp-btn-secondary px-2.5 py-1.5 text-[12px]"
                  >
                    {act.published ? "撤回" : "发布"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(act)}
                    className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>编辑</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailActivity(act)}
                    className="mp-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>详情与赛事</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 活动详情与下属赛事弹窗 */}
      <FitnessModal
        open={Boolean(detailActivity)}
        onClose={() => setDetailActivity(null)}
        maxWidthClass="max-w-[720px]"
      >
        {detailActivity && (
          <>
            <div
              className="flex items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: "var(--mp-border)" }}
            >
              <h3 className="text-[16px] font-semibold">{detailActivity.name}</h3>
              <button
                type="button"
                onClick={() => setDetailActivity(null)}
                className="rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-[13px]">
              {/* 封面横幅预览 */}
              {detailActivity.coverUrl ? (
                <img
                  src={detailActivity.coverUrl}
                  alt={detailActivity.name}
                  className="h-32 w-full rounded-xl border object-cover"
                  style={{ borderColor: "var(--mp-border)" }}
                />
              ) : (
                <div
                  className="flex h-24 w-full items-center gap-3 rounded-xl px-5 text-white"
                  style={{ background: COVER_GRADIENTS[detailActivity.coverStyle].css }}
                >
                  <img
                    src={detailActivity.logoUrl || DEFAULT_ACTIVITY_LOGO}
                    alt={detailActivity.name}
                    className="h-12 w-12 rounded-xl bg-white/95 object-cover p-1"
                  />
                  <div>
                    <div className="text-[15px] font-semibold">{detailActivity.name}</div>
                    <div className="text-[12px] opacity-85">
                      {detailActivity.scopeType} · {detailActivity.startDate.slice(0, 10)} 至{" "}
                      {detailActivity.endDate.slice(0, 10)}
                    </div>
                  </div>
                </div>
              )}

              <div className="mp-subtle-panel grid gap-2 p-3.5 sm:grid-cols-2">
                <div>
                  <span style={{ color: "var(--mp-text-muted)" }}>活动周期：</span>
                  {detailActivity.startDate} ~ {detailActivity.endDate}
                </div>
                <div>
                  <span style={{ color: "var(--mp-text-muted)" }}>适用范围：</span>
                  {detailActivity.scopeType}（{detailActivity.scopeDetail}）
                </div>
                {ORG_LEVEL_FIELDS.map((f) => {
                  const val = detailActivity[f.key];
                  if (!val) return null;
                  return (
                    <div key={f.key}>
                      <span style={{ color: "var(--mp-text-muted)" }}>{f.label}：</span>
                      {val}
                    </div>
                  );
                })}
              </div>

              {detailActivity.intro && (
                <div>
                  <div
                    className="mb-1 text-[12px] font-semibold"
                    style={{ color: "var(--mp-text-muted)" }}
                  >
                    活动描述
                  </div>
                  <p className="leading-relaxed">{detailActivity.intro}</p>
                </div>
              )}

              {detailActivity.selectedItemIds.length > 0 && (
                <div>
                  <div
                    className="mb-1.5 text-[12px] font-semibold"
                    style={{ color: "var(--mp-text-muted)" }}
                  >
                    引用项目清单（
                    {detailActivity.projectScopeMode === "restricted"
                      ? "限定下属赛事仅从中选取"
                      : "推荐项目，下属赛事可自选扩展"}
                    ）
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {detailActivity.selectedItemIds.map((sid) => {
                      const item = getSportLibraryItemById(sid);
                      return (
                        <span
                          key={sid}
                          className="rounded-full border px-2.5 py-0.5 text-[12px]"
                          style={{
                            backgroundColor: "var(--mp-primary-soft)",
                            borderColor: "var(--mp-primary-soft-border)",
                            color: "var(--mp-primary)",
                          }}
                        >
                          {item?.name ?? sid}
                          {item?.isNationalStandard ? "（国标）" : ""}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {detailActivity.attachments.length > 0 && (
                <div>
                  <div
                    className="mb-1.5 text-[12px] font-semibold"
                    style={{ color: "var(--mp-text-muted)" }}
                  >
                    活动附件（{detailActivity.attachments.length}）
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detailActivity.attachments.map((att) => (
                      <span
                        key={att}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px]"
                        style={{
                          backgroundColor: "var(--mp-card-subtle)",
                          borderColor: "var(--mp-border)",
                        }}
                      >
                        <FileText className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
                        <span>{att}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[13px] font-semibold">
                    下属赛事（{getTournamentsByActivityId(detailActivity.id).length}）
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const id = detailActivity.id;
                      setDetailActivity(null);
                      navigate(
                        `/fitness/page/tournament?activityId=${encodeURIComponent(id)}&action=create`
                      );
                    }}
                    className="mp-btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-[12px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>在此活动下新建赛事</span>
                  </button>
                </div>

                {getTournamentsByActivityId(detailActivity.id).length === 0 ? (
                  <div
                    className="rounded-lg border border-dashed p-5 text-center text-[12.5px]"
                    style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
                  >
                    当前活动下暂无赛事，点击右上角即可新建并自动关联到此活动
                  </div>
                ) : (
                  <div className="space-y-2">
                    {getTournamentsByActivityId(detailActivity.id).map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-lg border p-3"
                        style={{ borderColor: "var(--mp-border)" }}
                      >
                        <div>
                          <div className="font-medium">{t.name}</div>
                          <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                            {t.matchStartDate.slice(0, 10)} ~ {t.matchEndDate.slice(0, 10)} · 已设{" "}
                            {t.competitionUnits.length} 个组别项目
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTournamentId(t.id);
                            setDetailActivity(null);
                            navigate(
                              `/fitness/page/group-settings?tournamentId=${encodeURIComponent(t.id)}`
                            );
                          }}
                          className="mp-btn-primary px-2.5 py-1 text-[12px]"
                        >
                          进入办赛 →
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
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
            <h3 className="text-[16px] font-semibold">确认删除活动</h3>
            <p className="text-[13px]" style={{ color: "var(--mp-text-secondary)" }}>
              {getTournamentsByActivityId(deleteTarget.id).length > 0
                ? `「${deleteTarget.name}」下仍有 ${getTournamentsByActivityId(deleteTarget.id).length} 场关联赛事，请先移除或解除关联后再删除。`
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
              {getTournamentsByActivityId(deleteTarget.id).length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    deleteFitnessActivity(deleteTarget.id, 0);
                    toast.success("已删除活动");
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
