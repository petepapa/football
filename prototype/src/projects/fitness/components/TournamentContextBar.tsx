import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Award, ChevronRight, Trophy } from "lucide-react";
import { getFitnessActivityById } from "../activityData";
import { TOURNAMENT_WORKFLOW_STEPS } from "../menuData";
import {
  computeTournamentStatus,
  getFitnessTournamentById,
  setActiveTournamentId,
  useActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";
import { useWorkflowData } from "../workflowStore";

interface TournamentContextBarProps {
  currentStep: string; // "group-settings" | "registration" | "stages" | "schedule" | "score-entry" | "standings" | "awards"
}

const STATUS_BADGE: Record<string, { label: string; bg: string; color: string; border: string }> = {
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

export function TournamentContextBar({ currentStep }: TournamentContextBarProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  // 如果 URL 指定了 tournamentId，自动同步到全局当前赛事
  const urlTid = searchParams.get("tournamentId");
  React.useEffect(() => {
    if (urlTid && urlTid !== activeId && getFitnessTournamentById(urlTid)) {
      setActiveTournamentId(urlTid);
    }
  }, [urlTid, activeId]);

  const currentTournament =
    (urlTid ? getFitnessTournamentById(urlTid) : undefined) ??
    getFitnessTournamentById(activeId) ??
    tournaments[0];

  if (!currentTournament) {
    return (
      <div className="mp-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-[13px]" style={{ color: "var(--mp-text-muted)" }}>
          当前暂无赛事，请先新建一场赛事后开始配置。
        </div>
        <button
          type="button"
          onClick={() => navigate("/fitness/page/tournament")}
          className="mp-btn-primary px-3 py-1.5 text-[12px]"
        >
          前往赛事管理
        </button>
      </div>
    );
  }

  const status = computeTournamentStatus(currentTournament);
  const badge = STATUS_BADGE[status] ?? STATUS_BADGE.ongoing;
  const linkedAct =
    currentTournament.ownershipMode === "activity_linked" && currentTournament.activityId
      ? getFitnessActivityById(currentTournament.activityId)
      : undefined;

  const tTeamsCount = workflow.teams.filter(
    (t) => t.tournamentId === currentTournament.id
  ).length;
  const tStagesCount = workflow.stages.filter(
    (s) => s.tournamentId === currentTournament.id
  ).length;
  const tMatches = workflow.matches.filter(
    (m) => m.tournamentId === currentTournament.id
  );
  const scheduledCount = tMatches.filter((m) => m.venueId && m.slotId).length;
  const finishedCount = tMatches.filter((m) => m.status === "finished").length;

  const stepCounters: Record<string, string> = {
    "group-settings": `${currentTournament.competitionUnits.length} 项`,
    registration: `${tTeamsCount} 队`,
    stages: `${tStagesCount} 阶段`,
    schedule: `${scheduledCount}/${tMatches.length} 场`,
    "score-entry": `${finishedCount}/${tMatches.length} 完赛`,
    standings: finishedCount > 0 ? "实时榜单" : "待开赛",
  };

  return (
    <section className="mp-card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <div
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{
              backgroundColor: "var(--mp-primary-soft)",
              color: "var(--mp-primary)",
            }}
          >
            <Trophy className="h-4 w-4" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
              当前赛事
            </span>
            <select
              value={currentTournament.id}
              onChange={(e) => {
                setActiveTournamentId(e.target.value);
                navigate(`/fitness/page/${currentStep}?tournamentId=${encodeURIComponent(e.target.value)}`);
              }}
              className="max-w-[360px] rounded-lg border px-2.5 py-1.5 text-[13px] font-semibold"
              style={{
                backgroundColor: "var(--mp-card-bg)",
                borderColor: "var(--mp-border-strong)",
                color: "var(--mp-text)",
              }}
              aria-label="切换当前赛事"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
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
              {linkedAct ? `所属活动：${linkedAct.name}` : "本校独立赛事"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              navigate(`/fitness/page/awards?tournamentId=${encodeURIComponent(currentTournament.id)}`)
            }
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors"
            style={
              currentStep === "awards"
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
            <Award className="h-3.5 w-3.5" />
            <span>奖项与表彰</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/fitness/page/tournament")}
            className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>全部赛事</span>
          </button>
        </div>
      </div>

      {/* 6 步办赛流水线胶囊 */}
      <div className="flex flex-wrap items-center gap-1.5 border-t pt-3" style={{ borderColor: "var(--mp-border)" }}>
        {TOURNAMENT_WORKFLOW_STEPS.map((s, idx) => {
          const active = currentStep === s.id;
          return (
            <React.Fragment key={s.id}>
              <button
                type="button"
                onClick={() =>
                  navigate(`/fitness/page/${s.id}?tournamentId=${encodeURIComponent(currentTournament.id)}`)
                }
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] transition-colors"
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
                <span>{s.title}</span>
                {stepCounters[s.id] && (
                  <span
                    className="rounded-full px-1.5 py-px text-[10.5px]"
                    style={
                      active
                        ? { backgroundColor: "rgba(255,255,255,0.2)", color: "#ffffff" }
                        : { backgroundColor: "var(--mp-card-bg)", color: "var(--mp-text-muted)" }
                    }
                  >
                    {stepCounters[s.id]}
                  </span>
                )}
              </button>
              {idx < TOURNAMENT_WORKFLOW_STEPS.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-40" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </section>
  );
}
