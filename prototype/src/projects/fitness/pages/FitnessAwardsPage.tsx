import * as React from "react";
import { Award, Medal, Printer, Trophy, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { FitnessModal } from "../components/FitnessModal";
import { TournamentContextBar } from "../components/TournamentContextBar";
import { GENDER_LABEL, getSportLibraryItemById } from "../sportLibraryStore";
import {
  getFitnessTournamentById,
  useActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";
import {
  computeClassStats,
  computePersonalLeaderboard,
  useWorkflowData,
} from "../workflowStore";

export function FitnessAwardsPage() {
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];
  const [selectedUnitId, setSelectedUnitId] = React.useState("");
  const [certPreview, setCertPreview] = React.useState<{
    recipient: string;
    awardTitle: string;
    detail: string;
  } | null>(null);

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
    return <TournamentContextBar currentStep="awards" />;
  }

  const currentUnit = tournament.competitionUnits.find((u) => u.id === selectedUnitId);
  const lib = currentUnit ? getSportLibraryItemById(currentUnit.sportItemId) : undefined;
  const classStats = computeClassStats(workflow, selectedUnitId, "AVG");
  const personalTop = computePersonalLeaderboard(workflow, selectedUnitId).slice(0, 5);

  const teamRanks = ["冠军（一等奖）", "亚军（二等奖）", "季军（三等奖）"];

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="awards" />

      <section className="mp-card space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[16px] font-semibold">奖项与荣誉表彰</h2>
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
                const item = getSportLibraryItemById(u.sportItemId);
                return (
                  <option key={u.id} value={u.id}>
                    {u.gradeLabel} · {GENDER_LABEL[u.gender]} — {item?.name ?? u.sportItemId}
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            onClick={() => toast.success("已一键生成本组别电子荣誉榜")}
            className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px]"
          >
            <Printer className="h-4 w-4" />
            <span>导出全组奖状名录</span>
          </button>
        </div>

        {/* 团体前3名 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Trophy className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
            <span>班级团体优胜榜</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {classStats.slice(0, 3).map((cls, idx) => (
              <div
                key={cls.teamId}
                className="mp-subtle-panel flex flex-col justify-between gap-3 p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: "var(--mp-primary-soft)",
                        color: "var(--mp-primary)",
                      }}
                    >
                      {teamRanks[idx]}
                    </span>
                    <Medal className="h-5 w-5" style={{ color: "var(--mp-warning)" }} />
                  </div>
                  <div className="mt-2 text-[16px] font-bold">{cls.teamName}</div>
                  <div className="mt-1 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                    综合均分 {cls.overallAvg} 次/分 · 胜 {cls.won} 场
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCertPreview({
                      recipient: cls.teamName,
                      awardTitle: `${currentUnit?.gradeLabel ?? ""}${lib?.name ?? ""} ${teamRanks[idx]}`,
                      detail: `在「${tournament.name}」中表现优异，场均成绩达 ${cls.overallAvg} 次/分钟，特发此状，以资鼓励。`,
                    })
                  }
                  className="mp-btn-secondary w-full py-1.5 text-[12px]"
                >
                  预览电子奖状
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* 个人单项奖 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Award className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
            <span>个人「跳绳之星」（前 5 名）</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {personalTop.map((p, idx) => (
              <div
                key={p.studentId}
                className="rounded-xl border p-3.5 text-[12.5px]"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderColor: "var(--mp-border)",
                }}
              >
                <div className="text-[11px]" style={{ color: "var(--mp-primary)" }}>
                  第 {idx + 1} 名
                </div>
                <div className="mt-0.5 text-[14px] font-semibold">{p.studentName}</div>
                <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                  {p.teamName}
                </div>
                <div className="mt-2 font-mono text-[13px] font-bold">
                  最高 {p.bestScore} 次
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCertPreview({
                      recipient: `${p.teamName} · ${p.studentName}`,
                      awardTitle: `个人「跳绳之星」第 ${idx + 1} 名`,
                      detail: `在「${tournament.name}」1 分钟跳绳比赛中发挥出色，单场最佳成绩 ${p.bestScore} 次，特予表彰！`,
                    })
                  }
                  className="mp-btn-secondary mt-2.5 w-full py-1 text-[11.5px]"
                >
                  查看奖状
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 电子奖状预览弹窗 */}
      <FitnessModal
        open={Boolean(certPreview)}
        onClose={() => setCertPreview(null)}
        maxWidthClass="max-w-[520px]"
      >
        {certPreview && (
          <>
            <div className="flex items-center justify-between border-b px-5 py-3" style={{ borderColor: "var(--mp-border)" }}>
              <span className="text-[14px] font-semibold">电子荣誉证书预览</span>
              <button type="button" onClick={() => setCertPreview(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6">
              <div
                className="rounded-xl border-4 p-6 text-center"
                style={{
                  borderColor: "var(--mp-warning)",
                  backgroundColor: "var(--mp-card-subtle)",
                }}
              >
                <Trophy className="mx-auto h-10 w-10" style={{ color: "var(--mp-warning)" }} />
                <div className="mt-2 text-[20px] font-bold tracking-widest">荣 誉 证 书</div>
                <div className="mt-4 text-[15px] font-semibold">
                  {certPreview.recipient} 同学/集体：
                </div>
                <p className="mt-2 text-[13px] leading-relaxed" style={{ color: "var(--mp-text-secondary)" }}>
                  {certPreview.detail}
                </p>
                <div className="mt-3 text-[15px] font-bold" style={{ color: "var(--mp-primary)" }}>
                  荣获：{certPreview.awardTitle}
                </div>
                <div className="mt-5 text-right text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                  {tournament.hostOrg} · {new Date().getFullYear()} 年
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t px-5 py-3" style={{ borderColor: "var(--mp-border)" }}>
              <button
                type="button"
                onClick={() => setCertPreview(null)}
                className="mp-btn-secondary px-3.5 py-1.5 text-[12.5px]"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={() => {
                  toast.success("已保存电子证书图片");
                  setCertPreview(null);
                }}
                className="mp-btn-primary px-4 py-1.5 text-[12.5px]"
              >
                下载证书
              </button>
            </div>
          </>
        )}
      </FitnessModal>
    </div>
  );
}
