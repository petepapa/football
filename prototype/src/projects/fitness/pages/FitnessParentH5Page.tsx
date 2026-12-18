import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Eraser,
  FileText,
  PenLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { toast } from "@/lib/toast";
import "@/projects/master-platform/masterPlatform.css";
import { GENDER_LABEL, getSportLibraryItemById } from "../sportLibraryStore";
import {
  ALL_GRADES,
  getFitnessTournamentById,
  getTournamentRegistrationConfig,
  useActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";
import {
  signConsentAndInsuranceForStudent,
  submitParentH5Application,
  useWorkflowData,
  type GenderCode,
} from "../workflowStore";

const h5FieldStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border-strong)",
  color: "var(--mp-text)",
};

export function FitnessParentH5Page() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const paramTournamentId = searchParams.get("tournamentId") || activeId;
  const paramScope = searchParams.get("scope") === "unit" ? "unit" : "tournament";
  const paramUnitId = searchParams.get("unitId") || "";

  const tournament = getFitnessTournamentById(paramTournamentId) ?? tournaments[0];
  const regCfg = getTournamentRegistrationConfig(tournament);

  const [channel, setChannel] = React.useState<"SIGN" | "APPLY">(
    regCfg.h5Mode === "PARENT_SELF_APPLY" ? "APPLY" : "SIGN"
  );

  // 通道 A：已定名单 10 秒核对补签
  const [lookupName, setLookupName] = React.useState("范语宁");
  const [lookupNo, setLookupNo] = React.useState("");
  const [guardianPhone, setGuardianPhone] = React.useState("13800138000");

  // 通道 B：自主选报
  const [applyName, setApplyName] = React.useState("");
  const [applyGender, setApplyGender] = React.useState<GenderCode>("M");
  const [applyGrade, setApplyGrade] = React.useState("三年级");
  const [applyClassNo, setApplyClassNo] = React.useState("9");
  const [selectedUnitIds, setSelectedUnitIds] = React.useState<string[]>(
    paramScope === "unit" && paramUnitId ? [paramUnitId] : []
  );

  // 同意书与保险
  const [consentOpen, setConsentOpen] = React.useState(false);
  const [consentAgreed, setConsentAgreed] = React.useState(true);
  const [h5Insured, setH5Insured] = React.useState(true);
  const [hasSignedCanvas, setHasSignedCanvas] = React.useState(false);

  // 提交回执
  const [receipt, setReceipt] = React.useState<{
    studentName: string;
    mode: "SIGN" | "APPLY";
    unitCount: number;
    pendingAudit: boolean;
    signedAt: string;
  } | null>(null);

  // 电子签名板
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const drawingRef = React.useRef(false);

  React.useEffect(() => {
    if (regCfg.h5Mode === "SCHOOL_FIRST_PARENT_SIGN") setChannel("SIGN");
    else if (regCfg.h5Mode === "PARENT_SELF_APPLY") setChannel("APPLY");
  }, [regCfg.h5Mode]);

  React.useEffect(() => {
    if (paramScope === "unit" && paramUnitId) {
      setSelectedUnitIds((prev) => (prev.includes(paramUnitId) ? prev : [paramUnitId]));
    }
  }, [paramScope, paramUnitId]);

  // 匹配通道 A 学生在全赛事中的所有已报队伍/项目
  const matchedRecords = React.useMemo(() => {
    if (!tournament) return [];
    const name = lookupName.trim();
    const no = lookupNo.trim().toLowerCase();
    if (!name) return [];
    const hits: Array<{
      unitId: string;
      unitLabel: string;
      teamName: string;
      studentName: string;
      studentNo: string;
      gender: GenderCode;
      consentSigned: boolean;
      insured: boolean;
    }> = [];
    workflow.teams
      .filter((t) => t.tournamentId === tournament.id)
      .forEach((t) => {
        const unit = tournament.competitionUnits.find((u) => u.id === t.unitId);
        const lib = unit ? getSportLibraryItemById(unit.sportItemId) : undefined;
        t.students.forEach((s) => {
          const nameOk = s.name === name;
          const noOk = !no || s.studentNo.toLowerCase().endsWith(no);
          if (nameOk && noOk) {
            hits.push({
              unitId: t.unitId,
              unitLabel: unit
                ? `${unit.gradeLabel} · ${GENDER_LABEL[unit.gender]} · ${lib?.name ?? ""}`
                : t.unitId,
              teamName: t.name,
              studentName: s.name,
              studentNo: s.studentNo,
              gender: s.gender,
              consentSigned: s.consentSigned,
              insured: s.insured,
            });
          }
        });
      });
    return hits;
  }, [tournament, workflow.teams, lookupName, lookupNo]);

  // 通道 B 根据年级与性别自动过滤可报项目
  const eligibleUnits = React.useMemo(() => {
    if (!tournament) return [];
    const list = tournament.competitionUnits.filter((u) => {
      const genderOk =
        u.gender === "OPEN" ||
        u.gender === "MIXED" ||
        (u.gender === "MALE" && applyGender === "M") ||
        (u.gender === "FEMALE" && applyGender === "F");
      const gradeOk =
        !applyGrade ||
        u.gradeLabel.includes(applyGrade) ||
        u.gradeLabel.includes("U") ||
        u.gradeLabel.includes("公开");
      return genderOk && gradeOk;
    });
    if (paramScope === "unit" && paramUnitId) {
      return [...list].sort((a, b) => (a.id === paramUnitId ? -1 : b.id === paramUnitId ? 1 : 0));
    }
    return list;
  }, [tournament, applyGender, applyGrade, paramScope, paramUnitId]);

  const isIndividualCounted = React.useCallback(
    (unitId: string) => {
      if (!tournament) return false;
      if (!regCfg.excludeTeamFromLimit) return true;
      const u = tournament.competitionUnits.find((item) => item.id === unitId);
      const lib = u ? getSportLibraryItemById(u.sportItemId) : undefined;
      return u?.entryForm === "INDIVIDUAL" || lib?.participantUnit === "INDIVIDUAL";
    },
    [tournament, regCfg.excludeTeamFromLimit]
  );

  const selectedIndividualCount = React.useMemo(
    () => selectedUnitIds.filter((uid) => isIndividualCounted(uid)).length,
    [selectedUnitIds, isIndividualCounted]
  );

  const drawPoint = (clientX: number, clientY: number, move: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) * canvas.width) / rect.width;
    const y = ((clientY - rect.top) * canvas.height) / rect.height;
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!move) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
      setHasSignedCanvas(true);
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignedCanvas(false);
  };

  const fillDemoSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(42, 62);
    ctx.bezierCurveTo(68, 26, 92, 74, 120, 44);
    ctx.bezierCurveTo(138, 30, 152, 68, 178, 50);
    ctx.bezierCurveTo(198, 36, 224, 62, 260, 48);
    ctx.stroke();
    setHasSignedCanvas(true);
  };

  const handleToggleApplyUnit = (unitId: string) => {
    setSelectedUnitIds((prev) => {
      if (prev.includes(unitId)) return prev.filter((id) => id !== unitId);
      const countsAsIndividual = isIndividualCounted(unitId);
      if (
        countsAsIndividual &&
        regCfg.maxIndividualEvents > 0 &&
        selectedIndividualCount >= regCfg.maxIndividualEvents
      ) {
        toast.warning(`每位学生最多兼报 ${regCfg.maxIndividualEvents} 个个人单项`);
        return prev;
      }
      return [...prev, unitId];
    });
  };

  const handleSubmit = () => {
    if (!tournament) return;
    if (tournament.requireConsent && !consentAgreed) {
      toast.error("请勾选同意《校园体育赛事安全知情同意书》");
      return;
    }
    if (tournament.requireConsent && !hasSignedCanvas) {
      toast.error("请在手写签名区完成家长签字（可点「一键模拟签名」）");
      return;
    }

    const nowStr = new Date().toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (channel === "SIGN") {
      if (matchedRecords.length === 0) {
        toast.error("未检索到匹配的参赛学生记录，请核对姓名或改用「自主选报」");
        return;
      }
      const hits = signConsentAndInsuranceForStudent(
        tournament.id,
        { name: lookupName, studentNo: lookupNo },
        {
          signConsent: true,
          insured: h5Insured,
          guardianPhone: guardianPhone.trim(),
        }
      );
      setReceipt({
        studentName: lookupName.trim(),
        mode: "SIGN",
        unitCount: hits,
        pendingAudit: false,
        signedAt: `今日 ${nowStr}`,
      });
      toast.success(`已完成签署！已同步点亮该生在全赛事 ${hits} 个项目的同意书与保险状态`);
    } else {
      if (!applyName.trim()) {
        toast.error("请输入学生姓名");
        return;
      }
      if (selectedUnitIds.length === 0) {
        toast.error("请至少选择 1 个报名项目");
        return;
      }
      const res = submitParentH5Application({
        tournamentId: tournament.id,
        unitIds: selectedUnitIds,
        teamName: `${applyGrade}${applyClassNo}班`,
        studentName: applyName.trim(),
        gender: applyGender,
        guardianPhone: guardianPhone.trim(),
        signConsent: true,
        insured: h5Insured,
        autoApprove: !regCfg.requireParentApprovalOnSelfApply,
      });
      setReceipt({
        studentName: applyName.trim(),
        mode: "APPLY",
        unitCount: res.addedUnits + res.updatedUnits,
        pendingAudit: regCfg.requireParentApprovalOnSelfApply,
        signedAt: `今日 ${nowStr}`,
      });
      toast.success("报名与知情同意书已提交至赛事后台");
    }
  };

  if (!tournament) {
    return (
      <div className="mp-root min-h-[calc(100vh-44px)] p-6 text-center text-[13px]">
        暂无可报名的赛事，请先返回 PC 后台创建赛事。
      </div>
    );
  }

  return (
    <div className="mp-root min-h-[calc(100vh-44px)] px-4 py-6">
      <div className="mx-auto max-w-[440px] space-y-4">
        {/* 顶部演示导航条 */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              navigate(
                `/fitness/page/registration?tournamentId=${encodeURIComponent(tournament.id)}`
              )
            }
            className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>返回 PC 后台报名页</span>
          </button>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
            style={{
              backgroundColor: "var(--mp-primary-soft)",
              color: "var(--mp-primary)",
            }}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>{paramScope === "unit" ? "单项直达 H5 码" : "整赛事一码通办 H5"}</span>
          </span>
        </div>

        {/* 拟真手机壳体 */}
        <div
          className="mp-card overflow-hidden rounded-3xl border shadow-xl"
          style={{ borderColor: "var(--mp-border-strong)" }}
        >
          {/* H5 头部横幅 */}
          <div
            className="space-y-2 border-b px-5 py-4"
            style={{
              backgroundColor: "var(--mp-card-subtle)",
              borderColor: "var(--mp-border)",
            }}
          >
            <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--mp-primary)" }}>
              <span className="font-semibold">{tournament.level} · 家长端参赛确认</span>
              <span>{tournament.hostOrg}</span>
            </div>
            <h1 className="text-[17px] font-bold leading-snug">{tournament.name}</h1>
            <div className="flex flex-wrap gap-1.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
              <span>比赛时间：{tournament.matchStartDate} ~ {tournament.matchEndDate}</span>
              <span>·</span>
              <span>
                {regCfg.maxIndividualEvents > 0
                  ? `个人限报 ${regCfg.maxIndividualEvents} 项`
                  : "个人兼项不限"}
              </span>
            </div>
          </div>

          {receipt ? (
            <div className="space-y-4 p-5 text-[13px]">
              <div
                className="flex flex-col items-center rounded-2xl border p-5 text-center"
                style={{
                  backgroundColor: "var(--mp-success-soft)",
                  borderColor: "var(--mp-success-border)",
                }}
              >
                <CheckCircle2 className="mb-2 h-10 w-10" style={{ color: "var(--mp-success)" }} />
                <div className="text-[16px] font-bold">
                  {receipt.mode === "SIGN" ? "家长确认与签字完成" : "报名与同意书提交成功"}
                </div>
                <p className="mt-1 text-[12px]" style={{ color: "var(--mp-text-secondary)" }}>
                  已同步「{receipt.studentName}」在本赛事的 {receipt.unitCount} 个组别项目（签署时间：
                  {receipt.signedAt}）
                </p>
                {receipt.pendingAudit && (
                  <span
                    className="mt-2 rounded px-2.5 py-0.5 text-[11px]"
                    style={{
                      backgroundColor: "var(--mp-warning-soft)",
                      color: "var(--mp-warning)",
                    }}
                  >
                    已进入学校后台「报名审核」队列
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/fitness/page/registration?tournamentId=${encodeURIComponent(tournament.id)}`
                    )
                  }
                  className="mp-btn-primary w-full py-2.5 text-[13px] font-semibold"
                >
                  返回 PC 后台查看实时同步状态
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="mp-btn-secondary w-full py-2 text-[12.5px]"
                >
                  继续为其他学生办理
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 p-5 text-[12.5px]">
              {/* 通道切换 */}
              {regCfg.h5Mode === "BOTH" && (
                <div
                  className="grid grid-cols-2 gap-1.5 rounded-xl border p-1"
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderColor: "var(--mp-border)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setChannel("SIGN")}
                    className="rounded-lg px-2 py-2 text-[12px] font-medium transition-colors"
                    style={
                      channel === "SIGN"
                        ? {
                            backgroundColor: "var(--mp-primary)",
                            color: "#ffffff",
                          }
                        : { color: "var(--mp-text-secondary)" }
                    }
                  >
                    已定名单 · 10秒补签
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannel("APPLY")}
                    className="rounded-lg px-2 py-2 text-[12px] font-medium transition-colors"
                    style={
                      channel === "APPLY"
                        ? {
                            backgroundColor: "var(--mp-primary)",
                            color: "#ffffff",
                          }
                        : { color: "var(--mp-text-secondary)" }
                    }
                  >
                    家长自主选报 + 签署
                  </button>
                </div>
              )}

              {/* 通道 A：学校先定名单，家长核对补签 */}
              {channel === "SIGN" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                      <span>快捷体验学生（点击快速填充）：</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { name: "范语宁", label: "范语宁（待签+待核保）" },
                        { name: "崔乐萱", label: "崔乐萱（待签）" },
                        { name: "李晨曦", label: "李晨曦（三1班）" },
                      ].map((demo) => (
                        <button
                          key={demo.name}
                          type="button"
                          onClick={() => setLookupName(demo.name)}
                          className="rounded-md border px-2 py-1 text-[11px]"
                          style={
                            lookupName === demo.name
                              ? {
                                  backgroundColor: "var(--mp-primary-soft)",
                                  borderColor: "var(--mp-primary)",
                                  color: "var(--mp-primary)",
                                }
                              : h5FieldStyle
                          }
                        >
                          {demo.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium">学生姓名</label>
                      <input
                        type="text"
                        value={lookupName}
                        onChange={(e) => setLookupName(e.target.value)}
                        placeholder="输入孩子姓名"
                        className="w-full rounded-lg border px-2.5 py-2 text-[12.5px]"
                        style={h5FieldStyle}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium">学号后两位（选填）</label>
                      <input
                        type="text"
                        value={lookupNo}
                        onChange={(e) => setLookupNo(e.target.value)}
                        placeholder="如 06"
                        className="w-full rounded-lg border px-2.5 py-2 text-[12.5px]"
                        style={h5FieldStyle}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium">家长联系电话</label>
                    <input
                      type="tel"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      className="w-full rounded-lg border px-2.5 py-2 text-[12.5px]"
                      style={h5FieldStyle}
                    />
                  </div>

                  {/* 匹配结果展示 */}
                  <div
                    className="rounded-xl border p-3"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderColor: "var(--mp-border)",
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between text-[12px] font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
                        <span>已匹配待确认参赛项目 ({matchedRecords.length})</span>
                      </span>
                      <span className="text-[11px] font-normal" style={{ color: "var(--mp-text-muted)" }}>
                        一次签字同步全部
                      </span>
                    </div>
                    {matchedRecords.length === 0 ? (
                      <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                        未找到「{lookupName || "该生"}」的预报名名单，可核对姓名或切换至「家长自主选报」。
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {matchedRecords.map((rec, i) => (
                          <div
                            key={`${rec.unitId}-${i}`}
                            className="flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11.5px]"
                            style={{
                              backgroundColor: "var(--mp-card-bg)",
                              borderColor: "var(--mp-border)",
                            }}
                          >
                            <div>
                              <div className="font-medium">{rec.unitLabel}</div>
                              <div style={{ color: "var(--mp-text-muted)" }}>
                                {rec.teamName} · 学号 {rec.studentNo}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-0.5 text-[10.5px]">
                              <span
                                style={{
                                  color: rec.consentSigned
                                    ? "var(--mp-success)"
                                    : "var(--mp-warning)",
                                }}
                              >
                                {rec.consentSigned ? "已签同意书" : "待签同意书"}
                              </span>
                              <span
                                style={{
                                  color: rec.insured ? "var(--mp-success)" : "var(--mp-warning)",
                                }}
                              >
                                {rec.insured ? "已核保" : "待核保"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 通道 B：家长自主选报（含年级性别过滤 + 兼项上限控制） */}
              {channel === "APPLY" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium">学生姓名</label>
                      <input
                        type="text"
                        value={applyName}
                        onChange={(e) => setApplyName(e.target.value)}
                        placeholder="请输入学生姓名"
                        className="w-full rounded-lg border px-2.5 py-2 text-[12.5px]"
                        style={h5FieldStyle}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium">性别</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(["M", "F"] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setApplyGender(g)}
                            className="rounded-lg border py-2 text-[12px]"
                            style={
                              applyGender === g
                                ? {
                                    backgroundColor: "var(--mp-primary-soft)",
                                    borderColor: "var(--mp-primary)",
                                    color: "var(--mp-primary)",
                                    fontWeight: 600,
                                  }
                                : h5FieldStyle
                            }
                          >
                            {g === "M" ? "男生" : "女生"}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium">年级</label>
                      <select
                        value={applyGrade}
                        onChange={(e) => setApplyGrade(e.target.value)}
                        className="w-full rounded-lg border px-2 py-2 text-[12px]"
                        style={h5FieldStyle}
                      >
                        {ALL_GRADES.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium">班级</label>
                      <input
                        type="text"
                        value={applyClassNo}
                        onChange={(e) => setApplyClassNo(e.target.value)}
                        placeholder="如 9"
                        className="w-full rounded-lg border px-2.5 py-2 text-[12px]"
                        style={h5FieldStyle}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium">家长手机</label>
                      <input
                        type="tel"
                        value={guardianPhone}
                        onChange={(e) => setGuardianPhone(e.target.value)}
                        className="w-full rounded-lg border px-2 py-2 text-[12px]"
                        style={h5FieldStyle}
                      />
                    </div>
                  </div>

                  {/* 自动过滤后的可报项目列表 */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-semibold">
                        可报项目（已按「{applyGrade} · {applyGender === "M" ? "男" : "女"}」自动匹配）
                      </span>
                      {regCfg.maxIndividualEvents > 0 && (
                        <span style={{ color: "var(--mp-primary)" }}>
                          单项已选 {selectedIndividualCount}/{regCfg.maxIndividualEvents}
                        </span>
                      )}
                    </div>
                    {eligibleUnits.length === 0 ? (
                      <div
                        className="rounded-lg border border-dashed p-3 text-center text-[11.5px]"
                        style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
                      >
                        当前年级/性别暂无匹配组别，可切换年级试试。
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {eligibleUnits.map((u) => {
                          const lib = getSportLibraryItemById(u.sportItemId);
                          const checked = selectedUnitIds.includes(u.id);
                          const countsAsInd = isIndividualCounted(u.id);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => handleToggleApplyUnit(u.id)}
                              className="flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[12px]"
                              style={
                                checked
                                  ? {
                                      backgroundColor: "var(--mp-primary-soft)",
                                      borderColor: "var(--mp-primary)",
                                    }
                                  : h5FieldStyle
                              }
                            >
                              <div>
                                <div className="flex items-center gap-1.5 font-medium">
                                  <span>
                                    {u.gradeLabel} · {GENDER_LABEL[u.gender]} · {lib?.name}
                                  </span>
                                  {paramScope === "unit" && u.id === paramUnitId && (
                                    <span
                                      className="rounded px-1.5 py-0.5 text-[10px]"
                                      style={{
                                        backgroundColor: "var(--mp-primary)",
                                        color: "#ffffff",
                                      }}
                                    >
                                      直达推荐
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10.5px]" style={{ color: "var(--mp-text-muted)" }}>
                                  {countsAsInd ? "计入个人兼项上限" : "集体项目（不占个人单项名额）"}
                                </div>
                              </div>
                              <span
                                className="rounded px-2 py-0.5 text-[11px] font-semibold"
                                style={{
                                  color: checked ? "var(--mp-primary)" : "var(--mp-text-muted)",
                                }}
                              >
                                {checked ? "✓ 已选" : "选择"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 共享区块：知情同意书 + 手写电子签名 + 保险核验（全赛事仅签1次） */}
              <div
                className="space-y-3 rounded-xl border p-3.5"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderColor: "var(--mp-border)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <FileText className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
                    <span>安全知情同意书与保险核验（全赛事签 1 次）</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setConsentOpen((v) => !v)}
                    className="text-[11px]"
                    style={{ color: "var(--mp-primary)" }}
                  >
                    {consentOpen ? "收起条款" : "查看条款"}
                  </button>
                </div>

                {consentOpen && (
                  <div
                    className="rounded-lg border p-2.5 text-[11px] leading-relaxed"
                    style={{
                      backgroundColor: "var(--mp-card-bg)",
                      borderColor: "var(--mp-border)",
                      color: "var(--mp-text-muted)",
                    }}
                  >
                    本人已充分了解本次校园体育赛事规则及运动风险，确认参赛学生无不适宜剧烈运动的先天或既往病史，遵守大会纪律与安全指引，并已具备涵盖赛事期间的人身意外保险保障。
                  </div>
                )}

                <label className="inline-flex cursor-pointer items-start gap-2 text-[11.5px]">
                  <input
                    type="checkbox"
                    checked={consentAgreed}
                    onChange={(e) => setConsentAgreed(e.target.checked)}
                    className="mt-0.5 accent-[var(--mp-primary)]"
                  />
                  <span>我已阅读并同意《校园体育赛事安全知情同意书》</span>
                </label>

                {/* 电子手写签名板 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1" style={{ color: "var(--mp-text-muted)" }}>
                      <PenLine className="h-3 w-3" />
                      <span>监护人手写签名区（支持鼠标/触屏签写）</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={fillDemoSignature}
                        className="inline-flex items-center gap-0.5 hover:underline"
                        style={{ color: "var(--mp-primary)" }}
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>一键模拟签名</span>
                      </button>
                      <button
                        type="button"
                        onClick={clearSignature}
                        className="inline-flex items-center gap-0.5 hover:underline"
                        style={{ color: "var(--mp-text-muted)" }}
                      >
                        <Eraser className="h-3 w-3" />
                        <span>重写</span>
                      </button>
                    </div>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={340}
                    height={92}
                    onPointerDown={(e) => {
                      drawingRef.current = true;
                      drawPoint(e.clientX, e.clientY, false);
                    }}
                    onPointerMove={(e) => {
                      if (!drawingRef.current) return;
                      drawPoint(e.clientX, e.clientY, true);
                    }}
                    onPointerUp={() => {
                      drawingRef.current = false;
                    }}
                    onPointerLeave={() => {
                      drawingRef.current = false;
                    }}
                    className="w-full cursor-crosshair touch-none rounded-lg border border-dashed"
                    style={{
                      backgroundColor: "var(--mp-card-bg)",
                      borderColor: hasSignedCanvas ? "var(--mp-primary)" : "var(--mp-border-strong)",
                    }}
                  />
                </div>

                {/* 保险状态确认 */}
                <div
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-[11.5px]"
                  style={{
                    backgroundColor: "var(--mp-card-bg)",
                    borderColor: "var(--mp-border)",
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck
                      className="h-4 w-4"
                      style={{ color: h5Insured ? "var(--mp-success)" : "var(--mp-warning)" }}
                    />
                    <span>学平险 / 赛事意外险有效保障</span>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                    <input
                      type="checkbox"
                      checked={h5Insured}
                      onChange={(e) => setH5Insured(e.target.checked)}
                      className="accent-[var(--mp-primary)]"
                    />
                    <span>{h5Insured ? "已参保核验" : "待参保"}</span>
                  </label>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                className="mp-btn-primary inline-flex w-full items-center justify-center gap-1.5 py-2.5 text-[13.5px] font-semibold"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>
                  {channel === "SIGN"
                    ? "确认并完成电子签署（全赛事同步）"
                    : "提交报名与签署知情同意书"}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
