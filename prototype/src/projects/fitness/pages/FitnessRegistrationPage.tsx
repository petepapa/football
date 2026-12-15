import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Plus,
  ShieldCheck,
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
  useActiveTournamentId,
  useFitnessTournaments,
  validateTeamMixedGender,
} from "../tournamentStore";
import {
  addStudentToTeam,
  importClassesToUnit,
  setTeamApprovalStatus,
  toggleStudentInsurance,
  useWorkflowData,
  type GenderCode,
} from "../workflowStore";

type RegTab = "teams" | "individuals" | "audit" | "insurance";

export function FitnessRegistrationPage() {
  const navigate = useNavigate();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];
  const [selectedUnitId, setSelectedUnitId] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<RegTab>("teams");
  const [expandedTeamIds, setExpandedTeamIds] = React.useState<string[]>([]);

  // 一键导入班级弹窗
  const [importOpen, setImportOpen] = React.useState(false);
  const [importClasses, setImportClasses] = React.useState<string[]>(["9", "10"]);

  // 新增学生弹窗
  const [addStudentTeamId, setAddStudentTeamId] = React.useState<string | null>(null);
  const [newStudentName, setNewStudentName] = React.useState("");
  const [newStudentGender, setNewStudentGender] = React.useState<GenderCode>("M");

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
    return <TournamentContextBar currentStep="registration" />;
  }

  const currentUnit = tournament.competitionUnits.find((u) => u.id === selectedUnitId);
  const currentLib = currentUnit ? getSportLibraryItemById(currentUnit.sportItemId) : undefined;
  const unitTeams = workflow.teams.filter((t) => t.unitId === selectedUnitId);
  const allStudents = unitTeams.flatMap((t) =>
    t.students.map((s) => ({ ...s, teamId: t.id, teamName: t.name }))
  );
  const insuredCount = allStudents.filter((s) => s.insured).length;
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
      importClasses
    );
    setImportOpen(false);
    if (added > 0) {
      toast.success(`已一键导入 ${added} 个班级及代表队名单`);
    } else {
      toast.info("所选班级已存在，未重复导入");
    }
  };

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="registration" />

      <section className="mp-card space-y-4 p-5">
        {/* 组别项目切换 + Tab */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[13px] font-semibold">当前组别项目：</span>
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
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
            <span
              className="rounded px-2 py-0.5 text-[11.5px]"
              style={{ backgroundColor: "var(--mp-card-subtle)", color: "var(--mp-text-muted)" }}
            >
              已报 {unitTeams.length} 支队伍 · {allStudents.length} 名学生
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

        {/* 4 页内 Tab */}
        <div className="flex flex-wrap gap-1.5 border-b pb-3" style={{ borderColor: "var(--mp-border)" }}>
          {(
            [
              { id: "teams", label: `参赛队伍 (${unitTeams.length})` },
              { id: "individuals", label: `参赛个人 (${allStudents.length})` },
              { id: "audit", label: `报名审核 (${approvedTeamsCount}/${unitTeams.length})` },
              { id: "insurance", label: `参保记录 (${insuredCount}/${allStudents.length})` },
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

        {/* Tab 1: 参赛队伍 */}
        {activeTab === "teams" && (
          <div className="space-y-2.5">
            {unitTeams.length === 0 ? (
              <div
                className="rounded-xl border border-dashed p-8 text-center text-[13px]"
                style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
              >
                当前组别还没有报名班级，点右上角「一键导入班级」即可批量导入学校班级花名册。
              </div>
            ) : (
              unitTeams.map((team) => {
                const expanded = expandedTeamIds.includes(team.id);
                const boys = team.students.filter((s) => s.gender === "M").length;
                const girls = team.students.filter((s) => s.gender === "F").length;
                const mixedCheck =
                  currentUnit?.gender === "MIXED"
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
                    className="rounded-xl border"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <div
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5 cursor-pointer"
                      onClick={() => toggleExpand(team.id)}
                    >
                      <div className="flex items-center gap-2.5">
                        {expanded ? (
                          <ChevronDown className="h-4 w-4 opacity-60" />
                        ) : (
                          <ChevronRight className="h-4 w-4 opacity-60" />
                        )}
                        <Users className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
                        <span className="text-[14px] font-semibold">{team.name}</span>
                        <span
                          className="rounded px-2 py-0.5 text-[11px]"
                          style={{
                            backgroundColor: "var(--mp-card-subtle)",
                            color: "var(--mp-text-muted)",
                          }}
                        >
                          带队：{team.coachName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[12px]">
                        <span>
                          共 {team.students.length} 人（男 {boys} / 女 {girls}）
                        </span>
                        {currentUnit?.gender === "MIXED" && (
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
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="text-[12px] font-medium">班级代表名单</span>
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
                        <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-6">
                          {team.students.map((st) => (
                            <div
                              key={st.id}
                              className="flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[12px]"
                              style={{
                                backgroundColor: "var(--mp-card-bg)",
                                borderColor: "var(--mp-border)",
                              }}
                            >
                              <span className="font-medium">{st.name}</span>
                              <span
                                className="rounded px-1 text-[10.5px]"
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
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: 参赛个人 */}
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
                    <td className="px-3.5 py-2 font-medium">{st.name}</td>
                    <td className="px-3.5 py-2">{st.gender === "M" ? "男" : "女"}</td>
                    <td className="px-3.5 py-2">{st.teamName}</td>
                    <td className="px-3.5 py-2">
                      <span style={{ color: "var(--mp-success)" }}>已签署</span>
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
              const boys = team.students.filter((s) => s.gender === "M").length;
              const girls = team.students.filter((s) => s.gender === "F").length;
              const mixedCheck =
                currentUnit?.gender === "MIXED"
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
                      {currentUnit?.gender === "MIXED" && (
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
                      带队老师：{team.coachName} · 已提交 {team.students.length} 人（男 {boys} / 女{" "}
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

        {/* Tab 4: 参保记录 */}
        {activeTab === "insurance" && (
          <div className="space-y-3">
            <div
              className="rounded-lg border px-3.5 py-2.5 text-[12px]"
              style={{
                backgroundColor: "var(--mp-primary-soft)",
                borderColor: "var(--mp-primary-soft-border)",
                color: "var(--mp-primary)",
              }}
            >
              学生有效保单按有效期全局自动复用：保障期覆盖本赛事日期即自动核验通过，无需按活动或赛事重复上传。
            </div>

            <div className="space-y-2">
              {allStudents.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-[12.5px]"
                  style={{ borderColor: "var(--mp-border)" }}
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <ShieldCheck
                      className="h-4 w-4"
                      style={{ color: st.insured ? "var(--mp-success)" : "var(--mp-warning)" }}
                    />
                    <span className="font-medium">{st.name}</span>
                    <span style={{ color: "var(--mp-text-muted)" }}>{st.teamName}</span>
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
                      {st.insured ? "学平险有效至 2027-08-31（自动核验通过）" : "暂无有效保单"}
                    </span>
                  </div>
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

      {/* 一键导入班级弹窗 */}
      <FitnessModal
        open={Boolean(importOpen && currentUnit)}
        onClose={() => setImportOpen(false)}
        maxWidthClass="max-w-[460px]"
      >
        {currentUnit && (
          <>
            <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: "var(--mp-border)" }}>
              <h3 className="text-[16px] font-semibold">
                一键导入 {currentUnit.gradeLabel} 班级
              </h3>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
                勾选班级后将自动创建参赛队伍，并从校内学籍带入代表队员名单：
              </p>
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
                          : {
                              backgroundColor: "var(--mp-card-subtle)",
                              borderColor: "var(--mp-border)",
                            }
                      }
                    >
                      {no}班 {exists ? "(已报)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t px-5 py-3.5" style={{ borderColor: "var(--mp-border)" }}>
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

      {/* 补录学生弹窗 */}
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
                  style={{ borderColor: "var(--mp-border)" }}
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
                          : { borderColor: "var(--mp-border)" }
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
                  toast.success("已添加队员");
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
    </div>
  );
}
