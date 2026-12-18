import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  QrCode,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { FitnessModal } from "../components/FitnessModal";
import { TournamentContextBar } from "../components/TournamentContextBar";
import { GENDER_LABEL, getSportLibraryItemById } from "../sportLibraryStore";
import {
  formatMixedGenderRuleSummary,
  getFitnessTournamentById,
  getTournamentRegistrationConfig,
  updateTournamentRegistrationConfig,
  useActiveTournamentId,
  useFitnessTournaments,
  validateTeamMixedGender,
  type H5RegistrationMode,
} from "../tournamentStore";
import {
  addStudentToTeam,
  assignPlaceholderSlot,
  autoDrawPlaceholders,
  batchImportExcelRows,
  createPlaceholderSlots,
  getTeamEntryState,
  importClassesToUnit,
  removeStudentFromTeam,
  setTeamApprovalStatus,
  signConsentAndInsuranceForStudent,
  toggleStudentExempt,
  toggleStudentInsurance,
  useWorkflowData,
  type GenderCode,
  type WorkflowTeam,
} from "../workflowStore";

type RegTab = "teams" | "individuals" | "audit" | "insurance";

const fieldStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border-strong)",
  color: "var(--mp-text)",
};

const subtleFieldStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-subtle)",
  borderColor: "var(--mp-border)",
  color: "var(--mp-text)",
};

/** 确定性装饰二维码 SVG（可点击直接打开 H5 页面） */
function QrSchematicSvg({ seed }: { seed: string }) {
  const cells = React.useMemo(() => {
    const size = 21;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const isFinder = (r: number, c: number) =>
      (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

    const points: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (isFinder(r, c)) continue;
        const v = (hash ^ (r * 31 + c * 17)) >>> 0;
        if ((v + r * c) % 3 === 0) {
          points.push({ r, c });
        }
      }
    }
    return { size, points };
  }, [seed]);

  return (
    <svg
      viewBox="0 0 210 210"
      className="h-44 w-44 rounded-lg bg-white p-2.5 shadow-sm"
      role="img"
      aria-label="家长端H5报名二维码"
    >
      {/* 三个定位框 */}
      {[
        { x: 0, y: 0 },
        { x: 140, y: 0 },
        { x: 0, y: 140 },
      ].map((pos, idx) => (
        <g key={idx} transform={`translate(${pos.x}, ${pos.y})`}>
          <rect x="0" y="0" width="70" height="70" rx="8" fill="#0f172a" />
          <rect x="10" y="10" width="50" height="50" rx="4" fill="#ffffff" />
          <rect x="20" y="20" width="30" height="30" rx="3" fill="#0f172a" />
        </g>
      ))}
      {cells.points.map((pt) => (
        <rect
          key={`${pt.r}-${pt.c}`}
          x={pt.c * 10 + 1}
          y={pt.r * 10 + 1}
          width="8"
          height="8"
          rx="1.5"
          fill="#0f172a"
        />
      ))}
      {/* 中心标识块 */}
      <rect x="85" y="85" width="40" height="40" rx="8" fill="#2563eb" />
      <text
        x="105"
        y="110"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="14"
        fontWeight="700"
      >
        H5
      </text>
    </svg>
  );
}

export function FitnessRegistrationPage() {
  const navigate = useNavigate();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];
  const [selectedUnitId, setSelectedUnitId] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<RegTab>("teams");
  const [expandedTeamIds, setExpandedTeamIds] = React.useState<string[]>([]);

  // 一键导入班级弹窗（支持实体空队 vs 带全员）
  const [importOpen, setImportOpen] = React.useState(false);
  const [importClasses, setImportClasses] = React.useState<string[]>(["9", "10"]);
  const [importFullRoster, setImportFullRoster] = React.useState(true);

  // 先定队数占位弹窗
  const [slotModalOpen, setSlotModalOpen] = React.useState(false);
  const [slotCountInput, setSlotCountInput] = React.useState(8);

  // 占位签位指派弹窗
  const [assigningTeam, setAssigningTeam] = React.useState<WorkflowTeam | null>(null);
  const [assignName, setAssignName] = React.useState("");
  const [assignCoach, setAssignCoach] = React.useState("");
  const [assignWithRoster, setAssignWithRoster] = React.useState(false);

  // 新增学生弹窗
  const [addStudentTeamId, setAddStudentTeamId] = React.useState<string | null>(null);
  const [newStudentName, setNewStudentName] = React.useState("");
  const [newStudentGender, setNewStudentGender] = React.useState<GenderCode>("M");

  // 报名规则与兼项配置弹窗
  const [regConfigOpen, setRegConfigOpen] = React.useState(false);

  // Excel 批量导入弹窗
  const [excelModalOpen, setExcelModalOpen] = React.useState(false);
  const [excelScope, setExcelScope] = React.useState<"tournament" | "unit">("tournament");
  const [excelCsvText, setExcelCsvText] = React.useState("");

  // 家长 H5 二维码弹窗
  const [qrModalOpen, setQrModalOpen] = React.useState(false);
  const [qrScope, setQrScope] = React.useState<"tournament" | "unit">("tournament");

  React.useEffect(() => {
    if (!tournament || tournament.competitionUnits.length === 0) {
      setSelectedUnitId("");
      return;
    }
    if (!tournament.competitionUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(tournament.competitionUnits[0].id);
    }
  }, [tournament, selectedUnitId]);

  const tournamentTeams = React.useMemo(
    () => (tournament ? workflow.teams.filter((t) => t.tournamentId === tournament.id) : []),
    [tournament, workflow.teams]
  );

  // 全赛事学生唯一视图（用于按「赛事 × 学生」统计兼项、同意书、保险进度）
  const uniqueTournamentStudents = React.useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        studentNo: string;
        gender: GenderCode;
        unitIds: Set<string>;
        teamNames: Set<string>;
        consentSigned: boolean;
        insured: boolean;
      }
    >();
    tournamentTeams.forEach((t) => {
      t.students.forEach((s) => {
        const key = `${s.name}::${s.gender}`;
        const prev = map.get(key);
        if (!prev) {
          map.set(key, {
            key,
            name: s.name,
            studentNo: s.studentNo,
            gender: s.gender,
            unitIds: new Set([t.unitId]),
            teamNames: new Set([t.name]),
            consentSigned: s.consentSigned,
            insured: s.insured,
          });
        } else {
          prev.unitIds.add(t.unitId);
          prev.teamNames.add(t.name);
          prev.consentSigned = prev.consentSigned && s.consentSigned;
          prev.insured = prev.insured && s.insured;
        }
      });
    });
    return Array.from(map.values());
  }, [tournamentTeams]);

  if (!tournament) {
    return <TournamentContextBar currentStep="registration" />;
  }

  const regCfg = getTournamentRegistrationConfig(tournament);

  const totalSignedCount = uniqueTournamentStudents.filter((s) => s.consentSigned).length;
  const totalInsuredTournamentCount = uniqueTournamentStudents.filter((s) => s.insured).length;
  const unsignedNames = uniqueTournamentStudents
    .filter((s) => !s.consentSigned || !s.insured)
    .map((s) => `${s.name}（${Array.from(s.teamNames)[0] ?? ""}）`);

  const currentUnit = tournament.competitionUnits.find((u) => u.id === selectedUnitId);
  const currentLib = currentUnit ? getSportLibraryItemById(currentUnit.sportItemId) : undefined;
  const unitTeams = tournamentTeams.filter((t) => t.unitId === selectedUnitId);
  const placeholderCount = unitTeams.filter((t) => getTeamEntryState(t) === "PLACEHOLDER").length;
  const emptyTeamCount = unitTeams.filter((t) => getTeamEntryState(t) === "ENTITY_EMPTY").length;

  const allStudents = unitTeams.flatMap((t) =>
    t.students.map((s) => {
      const unique = uniqueTournamentStudents.find((u) => u.name === s.name && u.gender === s.gender);
      return {
        ...s,
        teamId: t.id,
        teamName: t.name,
        tournamentEventCount: unique ? unique.unitIds.size : 1,
      };
    })
  );
  const insuredCount = allStudents.filter((s) => s.insured).length;
  const consentCount = allStudents.filter((s) => s.consentSigned).length;
  const approvedTeamsCount = unitTeams.filter((t) => t.status === "approved").length;

  const toggleExpand = (teamId: string) => {
    setExpandedTeamIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  const handleImportClasses = () => {
    if (!currentUnit || importClasses.length === 0) {
      toast.error("请选择要导入的班级");
      return;
    }
    const added = importClassesToUnit(
      tournament.id,
      currentUnit.id,
      currentUnit.gradeLabel,
      importClasses,
      "班主任/体育老师",
      { importFullRoster }
    );
    setImportOpen(false);
    if (added > 0) {
      toast.success(
        importFullRoster
          ? `已导入 ${added} 个班级及全员大名单`
          : `已创建 ${added} 个实体空队（可直接进入阶段编排，稍后补录队员）`
      );
    } else {
      toast.info("所选班级已存在，未重复导入");
    }
  };

  const handleCreatePlaceholders = () => {
    if (!currentUnit) return;
    const added = createPlaceholderSlots(tournament.id, currentUnit.id, slotCountInput);
    setSlotModalOpen(false);
    toast.success(`已生成 ${added} 个待落位签位，可立即去阶段编排，报完后再抽签落位`);
  };

  const handleDownloadCsvTemplate = () => {
    const header = "组别项目ID,队名/班级,学生姓名,性别(M/F),学号,是否参保(1/0),基线成绩(选填)\n";
    const unitHint = currentUnit ? currentUnit.id : tournament.competitionUnits[0]?.id ?? "unit-id";
    const sample1 = `${unitHint},三年级9班,周子墨,M,30901,1,158\n`;
    const sample2 = `${unitHint},三年级9班,许若溪,F,30902,1,152\n`;
    const blob = new Blob(["\ufeff" + header + sample1 + sample2], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      excelScope === "tournament"
        ? `${tournament.name}-全赛事报名导入模板.csv`
        : `${currentUnit?.gradeLabel ?? "项目"}-报名导入模板.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("已下载 CSV 导入模板（可直接用 Excel 打开编辑）");
  };

  const handleLoadSampleCsv = () => {
    const u1 = tournament.competitionUnits[0]?.id ?? "";
    const u2 = tournament.competitionUnits[1]?.id ?? u1;
    const sampleLines = [
      `${u1},三年级9班,周子墨,M,30901,1,168`,
      `${u1},三年级9班,陈浩轩,M,30902,1,142`,
      `${u1},三年级9班,许若溪,F,30903,1,164`,
      `${u1},三年级9班,林婉清,F,30904,0,126`,
      ...(u2 && u2 !== u1 ? [`${u2},四年级1班,周子墨,M,30901,1,155`] : []),
    ].join("\n");
    setExcelCsvText(sampleLines);
    toast.info("已填充示例批量名单，可直接点击「执行导入」");
  };

  const handleRunExcelImport = () => {
    const lines = excelCsvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("组别项目ID"));
    if (lines.length === 0) {
      toast.error("请先上传/粘贴名单内容，或点击「载入示例名单」");
      return;
    }

    const parsedRows = lines.map((line) => {
      const parts = line.split(/[,\t，]/).map((s) => s.trim());
      const unitId =
        excelScope === "unit" && currentUnit
          ? currentUnit.id
          : parts[0] || currentUnit?.id || tournament.competitionUnits[0]?.id || "";
      const teamName = parts[1] || "三年级9班";
      const studentName = parts[2] || "";
      const gender: GenderCode =
        parts[3]?.toUpperCase() === "F" || parts[3] === "女" ? "F" : "M";
      const studentNo = parts[4] || undefined;
      const insured = parts[5] !== "0";
      const baselineScore = parts[6] ? Number(parts[6]) : undefined;
      return { unitId, teamName, studentName, gender, studentNo, insured, baselineScore };
    });

    const individualUnitIds = new Set(
      tournament.competitionUnits
        .filter((u) => {
          if (!regCfg.excludeTeamFromLimit) return true;
          const lib = getSportLibraryItemById(u.sportItemId);
          return u.entryForm === "INDIVIDUAL" || lib?.participantUnit === "INDIVIDUAL";
        })
        .map((u) => u.id)
    );

    const res = batchImportExcelRows(tournament.id, parsedRows, {
      maxIndividualEvents: regCfg.maxIndividualEvents,
      individualUnitIds,
    });
    setExcelModalOpen(false);
    if (res.errors.length > 0) {
      toast.warning(`导入 ${res.imported} 人，跳过 ${res.skipped} 人（${res.errors[0]}）`);
    } else {
      toast.success(`批量导入完成：成功新增 ${res.imported} 名参赛学生`);
    }
  };

  const buildH5Path = () => {
    const params = new URLSearchParams({
      tournamentId: tournament.id,
      scope: qrScope,
    });
    if (qrScope === "unit" && currentUnit) {
      params.set("unitId", currentUnit.id);
    }
    return `/fitness/h5-reg?${params.toString()}`;
  };

  const copyTextSafe = (text: string, okMsg: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast.success(okMsg),
        () => toast.info(okMsg + "：" + text)
      );
    } else {
      toast.info(okMsg + "：" + text);
    }
  };

  const h5ModeLabel =
    regCfg.h5Mode === "SCHOOL_FIRST_PARENT_SIGN"
      ? "先定名单 · 家长补签"
      : regCfg.h5Mode === "PARENT_SELF_APPLY"
      ? "家长自主选报 + 签署"
      : "双通道并行（推荐）";

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="registration" />

      {/* 顶部全局条：全赛事报名总览 + 兼项规则 + Excel导入 + 家长H5入口 */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="text-[13px] font-semibold">全赛事报名总览</span>
          <span
            className="rounded px-2 py-0.5"
            style={{ backgroundColor: "var(--mp-card-subtle)", color: "var(--mp-text-muted)" }}
          >
            {tournament.competitionUnits.length} 个组别项目 · {tournamentTeams.length} 支队伍 ·{" "}
            {uniqueTournamentStudents.length} 名学生
          </span>
          <span
            className="rounded px-2 py-0.5 font-medium"
            style={{
              backgroundColor:
                totalSignedCount === uniqueTournamentStudents.length
                  ? "var(--mp-success-soft)"
                  : "var(--mp-warning-soft)",
              color:
                totalSignedCount === uniqueTournamentStudents.length
                  ? "var(--mp-success)"
                  : "var(--mp-warning)",
            }}
          >
            同意书 {totalSignedCount}/{uniqueTournamentStudents.length}
          </span>
          <span
            className="rounded px-2 py-0.5 font-medium"
            style={{
              backgroundColor:
                totalInsuredTournamentCount === uniqueTournamentStudents.length
                  ? "var(--mp-success-soft)"
                  : "var(--mp-warning-soft)",
              color:
                totalInsuredTournamentCount === uniqueTournamentStudents.length
                  ? "var(--mp-success)"
                  : "var(--mp-warning)",
            }}
          >
            保险 {totalInsuredTournamentCount}/{uniqueTournamentStudents.length}
          </span>
          <span
            className="rounded px-2 py-0.5"
            style={{ backgroundColor: "var(--mp-primary-soft)", color: "var(--mp-primary)" }}
          >
            {regCfg.maxIndividualEvents > 0
              ? `个人限报 ${regCfg.maxIndividualEvents} 项${regCfg.excludeTeamFromLimit ? "（集体不计）" : ""}`
              : "个人兼项不限"}
            {" · "}
            {h5ModeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRegConfigOpen(true)}
            className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>报名规则与兼项</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setExcelScope("tournament");
              setExcelModalOpen(true);
            }}
            className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Excel 批量导入</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setQrScope("tournament");
              setQrModalOpen(true);
            }}
            className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>家长 H5 二维码</span>
          </button>
        </div>
      </section>

      <section className="mp-card space-y-4 p-5">
        {/* 组别项目切换 + 队伍导入/占位按钮 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[13px] font-semibold">当前组别项目：</span>
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="rounded-lg border px-3 py-1.5 text-[13px] font-medium"
              style={fieldStyle}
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
            <span
              className="rounded px-2 py-0.5 text-[11.5px]"
              style={{ backgroundColor: "var(--mp-card-subtle)", color: "var(--mp-text-muted)" }}
            >
              已建 {unitTeams.length} 队
              {placeholderCount > 0 ? `（含 ${placeholderCount} 个占位签位）` : ""}
              {emptyTeamCount > 0 ? `（含 ${emptyTeamCount} 支空队）` : ""}
              {" · "}
              {allStudents.length} 名学生
            </span>
            {currentUnit?.gender === "MIXED" && (
              <span
                className="rounded px-2 py-0.5 text-[11.5px] font-medium"
                style={{
                  backgroundColor: "var(--mp-primary-soft)",
                  color: "var(--mp-primary)",
                }}
              >
                混合配比：
                {formatMixedGenderRuleSummary(
                  currentUnit.mixedGenderRule,
                  currentLib?.participantUnit
                )}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {placeholderCount > 0 && currentUnit && (
              <button
                type="button"
                onClick={() => {
                  const drawn = autoDrawPlaceholders(currentUnit.id, currentUnit.gradeLabel);
                  toast.success(`已为 ${drawn} 个占位签位随机抽签落位班队`);
                }}
                className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
                style={{
                  borderColor: "var(--mp-primary)",
                  color: "var(--mp-primary)",
                }}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>一键抽签落位 ({placeholderCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSlotModalOpen(true)}
              disabled={!currentUnit}
              className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>先定队数占位</span>
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              disabled={!currentUnit}
              className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px]"
            >
              <Plus className="h-4 w-4" />
              <span>一键导入班级</span>
            </button>
          </div>
        </div>

        {/* 4 页内 Tab */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--mp-border)" }}>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "teams", label: `参赛队伍 (${unitTeams.length})` },
                { id: "individuals", label: `参赛个人 (${allStudents.length})` },
                { id: "audit", label: `报名审核 (${approvedTeamsCount}/${unitTeams.length})` },
                {
                  id: "insurance",
                  label: `同意书与保险 (签 ${consentCount} · 保 ${insuredCount}/${allStudents.length})`,
                },
              ] as const
            ).map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className="rounded-lg border px-3 py-1.5 text-[12.5px] transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--mp-primary)",
                          borderColor: "var(--mp-primary)",
                          color: "#ffffff",
                          fontWeight: 600,
                        }
                      : {
                          backgroundColor: "var(--mp-card-subtle)",
                          borderColor: "var(--mp-border)",
                          color: "var(--mp-text-secondary)",
                        }
                  }
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {currentUnit && (
            <button
              type="button"
              onClick={() => {
                setQrScope("unit");
                setQrModalOpen(true);
              }}
              className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline"
              style={{ color: "var(--mp-primary)" }}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>生成本项目直达码</span>
            </button>
          )}
        </div>

        {/* Tab 1: 参赛队伍（支持三态渐进管理） */}
        {activeTab === "teams" && (
          <div className="space-y-2.5">
            {unitTeams.length === 0 ? (
              <div
                className="rounded-xl border border-dashed p-8 text-center text-[13px]"
                style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
              >
                当前组别还没有队伍，可点击上方「先定队数占位」直接进入阶段编排，或点击「一键导入班级」建队。
              </div>
            ) : (
              unitTeams.map((team) => {
                const entryState = getTeamEntryState(team);
                const expanded = expandedTeamIds.includes(team.id);
                const boys = team.students.filter((s) => s.gender === "M").length;
                const girls = team.students.filter((s) => s.gender === "F").length;
                const mixedCheck =
                  currentUnit?.gender === "MIXED" && entryState === "ROSTER_READY"
                    ? validateTeamMixedGender(
                        boys,
                        girls,
                        currentUnit.mixedGenderRule,
                        currentLib?.participantUnit
                      )
                    : { ok: true };
                const signedInTeam = team.students.filter((s) => s.consentSigned).length;

                return (
                  <div
                    key={team.id}
                    className="rounded-xl border"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <div
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5 cursor-pointer"
                      onClick={() => toggleExpand(team.id)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {expanded ? (
                          <ChevronDown className="h-4 w-4 opacity-60" />
                        ) : (
                          <ChevronRight className="h-4 w-4 opacity-60" />
                        )}
                        <Users className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
                        <span className="text-[14px] font-semibold">{team.name}</span>

                        {/* 队伍三态徽标 */}
                        {entryState === "PLACEHOLDER" && (
                          <span
                            className="rounded px-2 py-0.5 text-[11px] font-medium"
                            style={{
                              backgroundColor: "var(--mp-warning-soft)",
                              color: "var(--mp-warning)",
                            }}
                          >
                            待落位签位 · 可直接编排
                          </span>
                        )}
                        {entryState === "ENTITY_EMPTY" && (
                          <span
                            className="rounded px-2 py-0.5 text-[11px] font-medium"
                            style={{
                              backgroundColor: "var(--mp-primary-soft)",
                              color: "var(--mp-primary)",
                            }}
                          >
                            实体空队 · 可先编排后补人
                          </span>
                        )}
                        {entryState === "ROSTER_READY" && (
                          <span
                            className="rounded px-2 py-0.5 text-[11px]"
                            style={{
                              backgroundColor: "var(--mp-card-subtle)",
                              color: "var(--mp-text-muted)",
                            }}
                          >
                            带队：{team.coachName}
                          </span>
                        )}
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-2 text-[12px]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {entryState === "PLACEHOLDER" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAssigningTeam(team);
                              setAssignName(
                                currentUnit ? `${currentUnit.gradeLabel}${team.slotIndex ?? 1}班` : ""
                              );
                              setAssignCoach("班主任/体育老师");
                              setAssignWithRoster(false);
                            }}
                            className="mp-btn-secondary px-2.5 py-1 text-[11.5px]"
                          >
                            指派球队
                          </button>
                        ) : entryState === "ENTITY_EMPTY" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAddStudentTeamId(team.id);
                              setNewStudentName("");
                              setNewStudentGender("M");
                            }}
                            className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px]"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>补录学生</span>
                          </button>
                        ) : (
                          <span>
                            共 {team.students.length} 人（男 {boys} / 女 {girls} · 同意书{" "}
                            {signedInTeam}/{team.students.length}）
                          </span>
                        )}

                        {currentUnit?.gender === "MIXED" && entryState === "ROSTER_READY" && (
                          <span
                            className="rounded px-2 py-0.5 text-[11px] font-medium"
                            style={
                              mixedCheck.ok
                                ? {
                                    backgroundColor: "var(--mp-success-soft)",
                                    color: "var(--mp-success)",
                                  }
                                : {
                                    backgroundColor: "var(--mp-warning-soft)",
                                    color: "var(--mp-warning)",
                                  }
                            }
                            title={mixedCheck.reason}
                          >
                            {mixedCheck.ok ? "配比达标" : `未达标：${mixedCheck.reason}`}
                          </span>
                        )}
                        <span
                          className="rounded px-2 py-0.5 text-[11px] font-medium"
                          style={
                            team.status === "approved"
                              ? {
                                  backgroundColor: "var(--mp-success-soft)",
                                  color: "var(--mp-success)",
                                }
                              : {
                                  backgroundColor: "var(--mp-warning-soft)",
                                  color: "var(--mp-warning)",
                                }
                          }
                        >
                          {team.status === "approved" ? "已通过" : "待审核"}
                        </span>
                      </div>
                    </div>

                    {expanded && (
                      <div
                        className="border-t p-3.5"
                        style={{
                          borderColor: "var(--mp-border)",
                          backgroundColor: "var(--mp-card-subtle)",
                        }}
                      >
                        {entryState === "PLACEHOLDER" ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                            <span style={{ color: "var(--mp-text-muted)" }}>
                              此队伍为编排占位签位（已可在阶段编排中直接排定对阵表），名单收齐后点右侧指派真实球队或一键抽签落位。
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setAssigningTeam(team);
                                setAssignName(
                                  currentUnit
                                    ? `${currentUnit.gradeLabel}${team.slotIndex ?? 1}班`
                                    : ""
                                );
                                setAssignCoach("班主任/体育老师");
                                setAssignWithRoster(true);
                              }}
                              className="mp-btn-primary px-3 py-1 text-[11.5px]"
                            >
                              立即指派真实球队
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="mb-2.5 flex items-center justify-between">
                              <span className="text-[12px] font-medium">
                                {team.students.length === 0
                                  ? "实体空队（尚未录入学员，可直接去编排赛程）"
                                  : "大名单池（包含免测/同意书与体测基线分标记）"}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setAddStudentTeamId(team.id);
                                  setNewStudentName("");
                                  setNewStudentGender("M");
                                }}
                                className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px]"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                <span>补录学生</span>
                              </button>
                            </div>
                            {team.students.length > 0 && (
                              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                                {team.students.map((st) => (
                                  <div
                                    key={st.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[12px]"
                                    style={{
                                      backgroundColor: "var(--mp-card-bg)",
                                      borderColor: "var(--mp-border)",
                                      opacity: st.exempt ? 0.6 : 1,
                                    }}
                                  >
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <span className="truncate font-medium">{st.name}</span>
                                      <span
                                        className="rounded px-1 text-[10px]"
                                        style={{
                                          backgroundColor:
                                            st.gender === "M"
                                              ? "var(--mp-primary-soft)"
                                              : "var(--mp-warning-soft)",
                                          color:
                                            st.gender === "M"
                                              ? "var(--mp-primary)"
                                              : "var(--mp-warning)",
                                        }}
                                      >
                                        {st.gender === "M" ? "男" : "女"}
                                      </span>
                                      {typeof st.baselineScore === "number" && (
                                        <span
                                          className="rounded px-1 text-[10px]"
                                          style={{
                                            backgroundColor: "var(--mp-card-subtle)",
                                            color: "var(--mp-text-muted)",
                                          }}
                                        >
                                          基线 {st.baselineScore}
                                        </span>
                                      )}
                                      {!st.consentSigned && (
                                        <span
                                          className="rounded px-1 text-[10px]"
                                          style={{
                                            backgroundColor: "var(--mp-warning-soft)",
                                            color: "var(--mp-warning)",
                                          }}
                                        >
                                          未签
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          toggleStudentExempt(team.id, st.id);
                                          toast.info(
                                            st.exempt
                                              ? `已恢复「${st.name}」参与抽签/参赛`
                                              : `已标记「${st.name}」为免测请假，不参与分档点将`
                                          );
                                        }}
                                        className="rounded border px-1.5 py-0.5 text-[10px]"
                                        style={{
                                          borderColor: st.exempt
                                            ? "var(--mp-warning)"
                                            : "var(--mp-border)",
                                          color: st.exempt
                                            ? "var(--mp-warning)"
                                            : "var(--mp-text-muted)",
                                        }}
                                      >
                                        {st.exempt ? "已免测" : "免测"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          removeStudentFromTeam(team.id, st.id);
                                          toast.success(`已移出「${st.name}」`);
                                        }}
                                        className="rounded p-0.5 text-red-400 hover:bg-red-500/10"
                                        title="移出名单"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: 参赛个人（展示全赛事兼项数与基线成绩） */}
        {activeTab === "individuals" && (
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--mp-border)" }}>
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderBottom: "1px solid var(--mp-border)",
                    color: "var(--mp-text-muted)",
                  }}
                >
                  <th className="px-3.5 py-2.5 font-medium">编号</th>
                  <th className="px-3.5 py-2.5 font-medium">学生姓名</th>
                  <th className="px-3.5 py-2.5 font-medium">性别</th>
                  <th className="px-3.5 py-2.5 font-medium">所属班级/队伍</th>
                  <th className="px-3.5 py-2.5 font-medium">全赛事已报</th>
                  <th className="px-3.5 py-2.5 font-medium">基线参考</th>
                  <th className="px-3.5 py-2.5 font-medium">安全承诺书</th>
                  <th className="px-3.5 py-2.5 font-medium">保险状态</th>
                </tr>
              </thead>
              <tbody>
                {allStudents.map((st) => (
                  <tr
                    key={st.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <td className="px-3.5 py-2 font-mono text-[11.5px]">{st.studentNo}</td>
                    <td className="px-3.5 py-2 font-medium">
                      {st.name}
                      {st.exempt && (
                        <span
                          className="ml-1.5 rounded px-1 py-0.5 text-[10px]"
                          style={{
                            backgroundColor: "var(--mp-warning-soft)",
                            color: "var(--mp-warning)",
                          }}
                        >
                          免测
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2">{st.gender === "M" ? "男" : "女"}</td>
                    <td className="px-3.5 py-2">{st.teamName}</td>
                    <td className="px-3.5 py-2">
                      <span
                        className="rounded px-1.5 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: "var(--mp-primary-soft)",
                          color: "var(--mp-primary)",
                        }}
                      >
                        {st.tournamentEventCount} 项
                      </span>
                    </td>
                    <td className="px-3.5 py-2">{st.baselineScore ?? "-"}</td>
                    <td className="px-3.5 py-2">
                      <span
                        style={{
                          color: st.consentSigned ? "var(--mp-success)" : "var(--mp-warning)",
                        }}
                      >
                        {st.consentSigned ? "已签署" : "待家长签"}
                      </span>
                    </td>
                    <td className="px-3.5 py-2">
                      <span style={{ color: st.insured ? "var(--mp-success)" : "var(--mp-warning)" }}>
                        {st.insured ? "已参保" : "待补充"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: 报名审核 */}
        {activeTab === "audit" && (
          <div className="space-y-2.5">
            {unitTeams.map((team) => {
              const entryState = getTeamEntryState(team);
              const boys = team.students.filter((s) => s.gender === "M").length;
              const girls = team.students.filter((s) => s.gender === "F").length;
              const mixedCheck =
                currentUnit?.gender === "MIXED" && entryState === "ROSTER_READY"
                  ? validateTeamMixedGender(
                      boys,
                      girls,
                      currentUnit.mixedGenderRule,
                      currentLib?.participantUnit
                    )
                  : { ok: true };

              return (
                <div
                  key={team.id}
                  className="mp-subtle-panel flex flex-wrap items-center justify-between gap-3 p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold">{team.name}</span>
                      {entryState !== "ROSTER_READY" && (
                        <span
                          className="rounded px-2 py-0.5 text-[11px]"
                          style={{
                            backgroundColor: "var(--mp-primary-soft)",
                            color: "var(--mp-primary)",
                          }}
                        >
                          {entryState === "PLACEHOLDER" ? "占位签位" : "实体空队"}
                        </span>
                      )}
                      {currentUnit?.gender === "MIXED" && entryState === "ROSTER_READY" && (
                        <span
                          className="rounded px-2 py-0.5 text-[11px] font-medium"
                          style={
                            mixedCheck.ok
                              ? {
                                  backgroundColor: "var(--mp-success-soft)",
                                  color: "var(--mp-success)",
                                }
                              : {
                                  backgroundColor: "var(--mp-warning-soft)",
                                  color: "var(--mp-warning)",
                                }
                          }
                        >
                          {mixedCheck.ok ? "配比达标" : `未达标：${mixedCheck.reason}`}
                        </span>
                      )}
                    </div>
                    <div className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                      带队/申报：{team.coachName} · 已提交 {team.students.length} 人（男 {boys} / 女{" "}
                      {girls}）
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTeamApprovalStatus(team.id, "pending");
                        toast.info(`已将「${team.name}」退回待审核`);
                      }}
                      className="mp-btn-secondary px-2.5 py-1 text-[12px]"
                    >
                      退回待审
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!mixedCheck.ok) {
                          toast.warning(`「${team.name}」${mixedCheck.reason}，暂不可通过`);
                          return;
                        }
                        setTeamApprovalStatus(team.id, "approved");
                        toast.success(`已通过「${team.name}」报名`);
                      }}
                      className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[12px]"
                      style={
                        team.status === "approved"
                          ? {
                              backgroundColor: "var(--mp-success-soft)",
                              borderColor: "var(--mp-success-border)",
                              color: "var(--mp-success)",
                            }
                          : undefined
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>审核通过</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 4: 同意书与保险（赛事级一次签署，全兼项自动同步） */}
        {activeTab === "insurance" && (
          <div className="space-y-3">
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-[12px]"
              style={{
                backgroundColor: "var(--mp-primary-soft)",
                borderColor: "var(--mp-primary-soft-border)",
                color: "var(--mp-primary)",
              }}
            >
              <span>
                知情同意书与有效保单均按「赛事 × 学生」统一绑定：同一学生兼报多项目时家长仅需签署 1 次，全项目自动点亮绿灯，且不阻塞提前编排。
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (unsignedNames.length === 0) {
                      toast.success("全赛事学生同意书与保险已全部完成！");
                      return;
                    }
                    copyTextSafe(
                      `以下同学尚待完成家长确认/参保：${unsignedNames.join("、")}`,
                      "已复制待催办名单"
                    );
                  }}
                  className="rounded border px-2.5 py-1 text-[11.5px] font-medium"
                  style={{
                    backgroundColor: "var(--mp-card-bg)",
                    borderColor: "var(--mp-primary)",
                    color: "var(--mp-primary)",
                  }}
                >
                  复制未签/未保催办名单 ({unsignedNames.length})
                </button>
                <a
                  href={buildH5Path()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded border px-2.5 py-1 text-[11.5px] font-medium"
                  style={{
                    backgroundColor: "var(--mp-primary)",
                    borderColor: "var(--mp-primary)",
                    color: "#ffffff",
                  }}
                >
                  打开家长 H5 补签
                </a>
              </div>
            </div>

            <div className="space-y-2">
              {allStudents.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-[12.5px]"
                  style={{ borderColor: "var(--mp-border)" }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <ShieldCheck
                      className="h-4 w-4"
                      style={{
                        color:
                          st.insured && st.consentSigned
                            ? "var(--mp-success)"
                            : "var(--mp-warning)",
                      }}
                    />
                    <span className="font-medium">{st.name}</span>
                    <span style={{ color: "var(--mp-text-muted)" }}>{st.teamName}</span>
                    <span
                      className="rounded px-2 py-0.5 text-[11px]"
                      style={
                        st.consentSigned
                          ? {
                              backgroundColor: "var(--mp-success-soft)",
                              color: "var(--mp-success)",
                            }
                          : {
                              backgroundColor: "var(--mp-warning-soft)",
                              color: "var(--mp-warning)",
                            }
                      }
                    >
                      {st.consentSigned ? `同意书已签 (${st.signedAt ?? "已确认"})` : "同意书待签"}
                    </span>
                    <span
                      className="rounded px-2 py-0.5 text-[11px]"
                      style={
                        st.insured
                          ? {
                              backgroundColor: "var(--mp-success-soft)",
                              color: "var(--mp-success)",
                            }
                          : {
                              backgroundColor: "var(--mp-warning-soft)",
                              color: "var(--mp-warning)",
                            }
                      }
                    >
                      {st.insured ? "学平险有效至 2027-08-31" : "暂无有效保单"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!st.consentSigned && (
                      <button
                        type="button"
                        onClick={() => {
                          signConsentAndInsuranceForStudent(
                            tournament.id,
                            { name: st.name },
                            { signConsent: true, insured: st.insured }
                          );
                          toast.success(`已为「${st.name}」在全赛事同步签署知情同意书`);
                        }}
                        className="mp-btn-secondary px-2.5 py-1 text-[11.5px]"
                      >
                        代录已签
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        toggleStudentInsurance(st.teamId, st.id);
                        toast.success("已更新参保核验状态");
                      }}
                      className="mp-btn-secondary px-2.5 py-1 text-[11.5px]"
                    >
                      {st.insured ? "标记为未保" : "确认已参保"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 下一步引导 */}
        <div className="flex items-center justify-end border-t pt-4" style={{ borderColor: "var(--mp-border)" }}>
          <button
            type="button"
            onClick={() =>
              navigate(`/fitness/page/stages?tournamentId=${encodeURIComponent(tournament.id)}`)
            }
            className="mp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium"
          >
            <span>下一步：阶段与编排</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 弹窗 1：先定队数占位 */}
      <FitnessModal
        open={Boolean(slotModalOpen && currentUnit)}
        onClose={() => setSlotModalOpen(false)}
        maxWidthClass="max-w-[440px]"
      >
        {currentUnit && (
          <>
            <div
              className="flex items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: "var(--mp-border)" }}
            >
              <h3 className="text-[16px] font-semibold">先定队数生成占位签位</h3>
              <button type="button" onClick={() => setSlotModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5 text-[12.5px]">
              <p style={{ color: "var(--mp-text-muted)" }}>
                无需等待各队交齐名单，先确定参赛队数生成「签位 1 ~ N」，即可直接前往阶段与编排排赛程；报名收齐后再随机抽签或手工指派落位。
              </p>
              <div className="flex flex-wrap gap-2">
                {[4, 6, 8, 12, 16].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setSlotCountInput(cnt)}
                    className="rounded-lg border px-3 py-1.5 text-[12.5px]"
                    style={
                      slotCountInput === cnt
                        ? {
                            backgroundColor: "var(--mp-primary)",
                            borderColor: "var(--mp-primary)",
                            color: "#ffffff",
                          }
                        : subtleFieldStyle
                    }
                  >
                    {cnt} 支队
                  </button>
                ))}
              </div>
              <div>
                <label className="mb-1 block font-medium">自定义新增签位数量（2 ~ 32）</label>
                <input
                  type="number"
                  min={2}
                  max={32}
                  value={slotCountInput}
                  onChange={(e) => setSlotCountInput(Number(e.target.value) || 8)}
                  className="w-full rounded-lg border px-3 py-2 text-[13px]"
                  style={fieldStyle}
                />
              </div>
            </div>
            <div
              className="flex justify-end gap-2 border-t px-5 py-3.5"
              style={{ borderColor: "var(--mp-border)" }}
            >
              <button
                type="button"
                onClick={() => setSlotModalOpen(false)}
                className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleCreatePlaceholders}
                className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
              >
                生成占位签位
              </button>
            </div>
          </>
        )}
      </FitnessModal>

      {/* 弹窗 2：指派占位签位 */}
      <FitnessModal
        open={Boolean(assigningTeam)}
        onClose={() => setAssigningTeam(null)}
        maxWidthClass="max-w-[420px]"
      >
        {assigningTeam && (
          <div className="space-y-4 p-5 text-[12.5px]">
            <h3 className="text-[16px] font-semibold">
              将「{assigningTeam.name}」落位为真实球队
            </h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-medium">球队 / 班级名称</label>
                <input
                  type="text"
                  value={assignName}
                  onChange={(e) => setAssignName(e.target.value)}
                  placeholder="例如：三年级9班"
                  className="w-full rounded-lg border px-3 py-2 text-[13px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">带队老师 / 教练</label>
                <input
                  type="text"
                  value={assignCoach}
                  onChange={(e) => setAssignCoach(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-[13px]"
                  style={fieldStyle}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={assignWithRoster}
                  onChange={(e) => setAssignWithRoster(e.target.checked)}
                  className="accent-[var(--mp-primary)]"
                />
                <span>同时带入示范队员名单（不勾选则先落位为实体空队）</span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssigningTeam(null)}
                className="mp-btn-secondary px-3 py-1.5"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!assignPlaceholderSlot(assigningTeam.id, assignName, assignCoach, assignWithRoster)) {
                    toast.error("请输入球队名称");
                    return;
                  }
                  toast.success(`已落位为「${assignName}」，原有赛程对阵关系已自动保留`);
                  setAssigningTeam(null);
                }}
                className="mp-btn-primary px-4 py-1.5"
              >
                确认落位
              </button>
            </div>
          </div>
        )}
      </FitnessModal>

      {/* 弹窗 3：一键导入班级（支持仅建实体空队 vs 带全员大名单） */}
      <FitnessModal
        open={Boolean(importOpen && currentUnit)}
        onClose={() => setImportOpen(false)}
        maxWidthClass="max-w-[480px]"
      >
        {currentUnit && (
          <>
            <div
              className="flex items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: "var(--mp-border)" }}
            >
              <h3 className="text-[16px] font-semibold">
                一键导入 {currentUnit.gradeLabel} 班级
              </h3>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-5 text-[12.5px]">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setImportFullRoster(true)}
                  className="rounded-lg border p-2.5 text-left"
                  style={
                    importFullRoster
                      ? {
                          backgroundColor: "var(--mp-primary-soft)",
                          borderColor: "var(--mp-primary)",
                          color: "var(--mp-primary)",
                        }
                      : subtleFieldStyle
                  }
                >
                  <div className="font-semibold">整班全员带入名单</div>
                  <div className="mt-0.5 text-[11px] opacity-80">
                    适合体测全员赛与分档点将（含基线分）
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setImportFullRoster(false)}
                  className="rounded-lg border p-2.5 text-left"
                  style={
                    !importFullRoster
                      ? {
                          backgroundColor: "var(--mp-primary-soft)",
                          borderColor: "var(--mp-primary)",
                          color: "var(--mp-primary)",
                        }
                      : subtleFieldStyle
                  }
                >
                  <div className="font-semibold">仅建实体空队</div>
                  <div className="mt-0.5 text-[11px] opacity-80">
                    适合足篮排：先用班级编排赛程，再补人
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"].map((no) => {
                  const full = `${currentUnit.gradeLabel}${no}班`;
                  const exists = unitTeams.some((t) => t.name === full);
                  const checked = importClasses.includes(no);
                  return (
                    <button
                      key={no}
                      type="button"
                      disabled={exists}
                      onClick={() =>
                        setImportClasses((prev) =>
                          prev.includes(no) ? prev.filter((x) => x !== no) : [...prev, no]
                        )
                      }
                      className="rounded-lg border px-2.5 py-2 text-[12.5px] disabled:opacity-45"
                      style={
                        checked
                          ? {
                              backgroundColor: "var(--mp-primary)",
                              borderColor: "var(--mp-primary)",
                              color: "#ffffff",
                            }
                          : subtleFieldStyle
                      }
                    >
                      {no}班 {exists ? "(已报)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
            <div
              className="flex justify-end gap-2 border-t px-5 py-3.5"
              style={{ borderColor: "var(--mp-border)" }}
            >
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleImportClasses}
                className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
              >
                确认导入
              </button>
            </div>
          </>
        )}
      </FitnessModal>

      {/* 弹窗 4：补录学生 */}
      <FitnessModal
        open={Boolean(addStudentTeamId)}
        onClose={() => setAddStudentTeamId(null)}
        maxWidthClass="max-w-[400px]"
      >
        {addStudentTeamId && (
          <div className="space-y-4 p-5">
            <h3 className="text-[16px] font-semibold">补录参赛学生</h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[12.5px] font-medium">学生姓名</label>
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="请输入姓名"
                  className="w-full rounded-lg border px-3 py-2 text-[13px]"
                  style={fieldStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-medium">性别</label>
                <div className="flex gap-2">
                  {(["M", "F"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setNewStudentGender(g)}
                      className="flex-1 rounded-lg border py-1.5 text-[12.5px]"
                      style={
                        newStudentGender === g
                          ? {
                              backgroundColor: "var(--mp-primary-soft)",
                              borderColor: "var(--mp-primary)",
                              color: "var(--mp-primary)",
                              fontWeight: 600,
                            }
                          : subtleFieldStyle
                      }
                    >
                      {g === "M" ? "男生" : "女生"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddStudentTeamId(null)}
                className="mp-btn-secondary px-3 py-1.5 text-[12.5px]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newStudentName.trim()) {
                    toast.error("请输入学生姓名");
                    return;
                  }
                  addStudentToTeam(addStudentTeamId, newStudentName, newStudentGender);
                  toast.success("已添加队员（同意书默认待签，可通过 H5 补签）");
                  setAddStudentTeamId(null);
                }}
                className="mp-btn-primary px-4 py-1.5 text-[12.5px]"
              >
                确认添加
              </button>
            </div>
          </div>
        )}
      </FitnessModal>

      {/* 弹窗 5：报名规则与兼项设置 */}
      <FitnessModal
        open={regConfigOpen}
        onClose={() => setRegConfigOpen(false)}
        maxWidthClass="max-w-[500px]"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <h3 className="text-[16px] font-semibold">全赛事报名规则与兼项设置</h3>
          <button type="button" onClick={() => setRegConfigOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-5 text-[12.5px]">
          <div>
            <label className="mb-1.5 block font-medium">家长端 H5 通道模式</label>
            <select
              value={regCfg.h5Mode}
              onChange={(e) =>
                updateTournamentRegistrationConfig(tournament.id, {
                  h5Mode: e.target.value as H5RegistrationMode,
                })
              }
              className="w-full rounded-lg border px-3 py-2 text-[12.5px]"
              style={fieldStyle}
            >
              <option value="BOTH">双通道并行（既支持先定名单补签，也支持家长自主选报）</option>
              <option value="SCHOOL_FIRST_PARENT_SIGN">
                仅「学校先定名单 → 家长 10 秒核对补签同意书」
              </option>
              <option value="PARENT_SELF_APPLY">
                仅「家长自主选报 + 同意书 + 保险提交审核」
              </option>
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">
                每人最多兼报单项数（0 = 不限）
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={regCfg.maxIndividualEvents}
                onChange={(e) =>
                  updateTournamentRegistrationConfig(tournament.id, {
                    maxIndividualEvents: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-lg border px-3 py-2 text-[12.5px]"
                style={fieldStyle}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={regCfg.excludeTeamFromLimit}
                  onChange={(e) =>
                    updateTournamentRegistrationConfig(tournament.id, {
                      excludeTeamFromLimit: e.target.checked,
                    })
                  }
                  className="accent-[var(--mp-primary)]"
                />
                <span>集体/接力项目不计入个人兼项上限</span>
              </label>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={regCfg.requireParentApprovalOnSelfApply}
              onChange={(e) =>
                updateTournamentRegistrationConfig(tournament.id, {
                  requireParentApprovalOnSelfApply: e.target.checked,
                })
              }
              className="accent-[var(--mp-primary)]"
            />
            <span>家长自主选报提交后进入「报名审核（待审核）」队列</span>
          </label>
        </div>
        <div
          className="flex justify-end border-t px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <button
            type="button"
            onClick={() => {
              setRegConfigOpen(false);
              toast.success("已更新全赛事报名与兼项规则");
            }}
            className="mp-btn-primary px-4 py-1.5 text-[12.5px]"
          >
            完成
          </button>
        </div>
      </FitnessModal>

      {/* 弹窗 6：Excel 批量导入 */}
      <FitnessModal
        open={excelModalOpen}
        onClose={() => setExcelModalOpen(false)}
        maxWidthClass="max-w-[560px]"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <h3 className="text-[16px] font-semibold">Excel / CSV 批量导入名单</h3>
          <button type="button" onClick={() => setExcelModalOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3.5 p-5 text-[12.5px]">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setExcelScope("tournament")}
              className="rounded-lg border p-2.5 text-left"
              style={
                excelScope === "tournament"
                  ? {
                      backgroundColor: "var(--mp-primary-soft)",
                      borderColor: "var(--mp-primary)",
                      color: "var(--mp-primary)",
                    }
                  : subtleFieldStyle
              }
            >
              <div className="font-semibold">全赛事总表导入</div>
              <div className="mt-0.5 text-[11px] opacity-80">
                一张表按组别项目自动分发 + 校验个人兼项上限
              </div>
            </button>
            <button
              type="button"
              onClick={() => setExcelScope("unit")}
              className="rounded-lg border p-2.5 text-left"
              style={
                excelScope === "unit"
                  ? {
                      backgroundColor: "var(--mp-primary-soft)",
                      borderColor: "var(--mp-primary)",
                      color: "var(--mp-primary)",
                    }
                  : subtleFieldStyle
              }
            >
              <div className="font-semibold">仅导入当前项目</div>
              <div className="mt-0.5 text-[11px] opacity-80">
                限定导入到「{currentUnit?.gradeLabel ?? "当前项目"}」
              </div>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleDownloadCsvTemplate}
              className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>下载标准导入模板 (.csv)</span>
            </button>
            <div className="flex items-center gap-2">
              <label className="mp-btn-secondary cursor-pointer px-3 py-1.5 text-[12px]">
                <span>选择本地 CSV 文件</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    file.text().then((txt) => setExcelCsvText(txt));
                  }}
                />
              </label>
              <button
                type="button"
                onClick={handleLoadSampleCsv}
                className="mp-btn-secondary px-3 py-1.5 text-[12px]"
              >
                载入示例全赛事名单
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
              格式：`组别项目ID,队名/班级,学生姓名,性别(M/F),学号,参保(1/0),基线成绩(选填)`
            </label>
            <textarea
              rows={5}
              value={excelCsvText}
              onChange={(e) => setExcelCsvText(e.target.value)}
              placeholder="可从 Excel 复制多行粘贴到此处，或点右上角「载入示例全赛事名单」..."
              className="w-full rounded-lg border px-3 py-2 font-mono text-[11.5px]"
              style={fieldStyle}
            />
          </div>
        </div>
        <div
          className="flex justify-end gap-2 border-t px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <button
            type="button"
            onClick={() => setExcelModalOpen(false)}
            className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleRunExcelImport}
            className="mp-btn-primary px-4 py-1.5 text-[12.5px] font-medium"
          >
            执行导入并校验兼项
          </button>
        </div>
      </FitnessModal>

      {/* 弹窗 7：家长 H5 二维码（二维码示意图可直接点击打开 H5 流程） */}
      <FitnessModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        maxWidthClass="max-w-[480px]"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <h3 className="text-[16px] font-semibold">家长端 H5 报名与同意书二维码</h3>
          <button type="button" onClick={() => setQrModalOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-5 text-[12.5px]">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setQrScope("tournament")}
              className="rounded-lg border p-2.5 text-left"
              style={
                qrScope === "tournament"
                  ? {
                      backgroundColor: "var(--mp-primary-soft)",
                      borderColor: "var(--mp-primary)",
                      color: "var(--mp-primary)",
                    }
                  : subtleFieldStyle
              }
            >
              <div className="font-semibold">整赛事一码通办</div>
              <div className="mt-0.5 text-[11px] opacity-80">
                1 个码覆盖所有组别项目，签 1 次同步全部
              </div>
            </button>
            <button
              type="button"
              onClick={() => setQrScope("unit")}
              className="rounded-lg border p-2.5 text-left"
              style={
                qrScope === "unit"
                  ? {
                      backgroundColor: "var(--mp-primary-soft)",
                      borderColor: "var(--mp-primary)",
                      color: "var(--mp-primary)",
                    }
                  : subtleFieldStyle
              }
            >
              <div className="font-semibold">当前项目直达码</div>
              <div className="mt-0.5 text-[11px] opacity-80">
                发给「{currentUnit?.gradeLabel ?? "当前项目"}」班级群直达
              </div>
            </button>
          </div>

          {/* 可点击二维码示意图卡片 */}
          <div className="flex flex-col items-center">
            <a
              href={buildH5Path()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setQrModalOpen(false)}
              className="group flex flex-col items-center gap-2.5 rounded-2xl border p-4 transition-all hover:scale-[1.01] hover:border-[var(--mp-primary)]"
              style={{
                backgroundColor: "var(--mp-card-subtle)",
                borderColor: "var(--mp-border-strong)",
              }}
            >
              <QrSchematicSvg seed={`${tournament.id}-${qrScope}-${currentUnit?.id ?? ""}`} />
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold"
                style={{
                  backgroundColor: "var(--mp-primary-soft)",
                  color: "var(--mp-primary)",
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>点击此二维码示意图在新标签页打开 H5 体验</span>
              </div>
              <span className="font-mono text-[10.5px]" style={{ color: "var(--mp-text-muted)" }}>
                {buildH5Path()}
              </span>
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                copyTextSafe(
                  `${window.location.origin}${buildH5Path()}`,
                  "已复制家长端 H5 链接"
                )
              }
              className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>复制 H5 链接</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (unsignedNames.length === 0) {
                  toast.success("所有学生均已完成签署与核保");
                  return;
                }
                copyTextSafe(
                  `请以下同学家长扫码完成安全同意书签署：${unsignedNames.join("、")}`,
                  `已复制 ${unsignedNames.length} 位待签名单`
                );
              }}
              className="mp-btn-secondary px-3 py-1.5 text-[12px]"
            >
              复制未签催办名单 ({unsignedNames.length})
            </button>
          </div>
        </div>
      </FitnessModal>
    </div>
  );
}
