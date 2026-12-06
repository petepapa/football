import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronRight, MapPin } from "lucide-react";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { type Discipline, type Entry, type MatchItem } from "@/lib/data";
import {
  getMatchExecution,
  getMatchWinnerLoser,
  isPersonalGoalEvent,
  isPlaceholderTeamName,
} from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { maskPlayerName } from "../portalUtils";
import { PlaceholderCrest, TeamCrest } from "./TeamCrest";

export function PortalMatchCard({
  match,
  discipline,
  entries,
  compact = false,
}: {
  match: MatchItem;
  discipline?: Discipline;
  entries: Entry[];
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const exec = getMatchExecution(match.id);
  const isBye = match.status === "locked";
  const isFinished = !isBye && exec.state === "FINISHED";
  const hasPlaceholder =
    isPlaceholderTeamName(match.home) || isPlaceholderTeamName(match.away);

  const homeEntry = entries.find(
    (e) => e.disciplineId === match.disciplineId && e.shortName === match.home
  );
  const awayEntry = entries.find(
    (e) => e.disciplineId === match.disciplineId && e.shortName === match.away
  );

  const { winner } = isFinished ? getMatchWinnerLoser(match, exec) : {};
  const homeWon = isFinished && winner === match.home;
  const awayWon = isFinished && winner === match.away;

  const goalSummary = isFinished
    ? exec.events
        .filter((ev) => isPersonalGoalEvent(ev) || ev.type === "own_goal")
        .slice(0, 4)
        .map((ev) => {
          const teamTag = ev.team === "home" ? match.home : match.away;
          const playerLabel = ev.player ? maskPlayerName(ev.player) : teamTag;
          const minText = ev.minute !== undefined ? `${ev.minute}'` : "";
          return `${playerLabel}${minText ? `(${minText})` : ""}`;
        })
    : [];

  return (
    <button
      type="button"
      onClick={() => navigate(`/football/portal/matches/${match.id}`)}
      className={cn(
        "bp-card bp-card-interactive group relative w-full overflow-hidden text-left",
        compact ? "p-3.5" : "p-4"
      )}
    >
      {/* 左侧轻量状态指示线 */}
      <span
        className="absolute inset-y-0 left-0 w-1"
        style={{
          backgroundColor: isBye
            ? "#CBD5E1"
            : isFinished
              ? "#009944"
              : hasPlaceholder
                ? "#CBD5E1"
                : "#0284C7",
        }}
      />

      {/* 顶部信息栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2 pl-1.5 text-[11px] text-[#64748B]">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {discipline && (
            <span className="rounded-md bg-[#ECFDF5] px-1.5 py-0.5 text-[10.5px] font-bold text-[#047857]">
              {discipline.name.replace("混合五人制", "")}
            </span>
          )}
          <span className="truncate font-semibold text-[#334155]">
            {match.stage}
            {match.group ? ` · ${match.group}` : ""} · {match.round}
          </span>
          <span className="font-mono text-[10.5px] text-[#94A3B8]">场{match.code}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isBye ? (
            <span className="bp-tag bp-tag-muted">轮空晋级</span>
          ) : isFinished ? (
            <>
              {exec.resultType === "forfeit" && (
                <span className="bp-tag bp-tag-gold">弃权判负</span>
              )}
              <span className="bp-tag bp-tag-live">已完赛</span>
            </>
          ) : hasPlaceholder ? (
            <span className="bp-tag bp-tag-muted">席位待定</span>
          ) : (
            <span className="bp-tag bp-tag-upcoming">未开赛</span>
          )}
        </div>
      </div>

      {/* 主客队对阵 */}
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 pl-1.5 sm:gap-4">
        {/* 主队 */}
        <div className="flex min-w-0 items-center justify-end gap-2 text-right">
          <div className="min-w-0">
            <div
              className={cn(
                "truncate text-[14.5px] font-extrabold sm:text-[15.5px]",
                homeWon ? "text-[#047857]" : "text-[#0F172A]"
              )}
            >
              {homeEntry?.className ?? match.home}
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[11px] text-[#64748B]">
              {homeEntry && <span className="font-mono">{match.home}</span>}
              {!isBye && !hasPlaceholder && <TeamSideBadge side="home" matchId={match.id} size="xs" />}
            </div>
          </div>
          {isPlaceholderTeamName(match.home) ? (
            <PlaceholderCrest label={match.home} size={compact ? "sm" : "md"} />
          ) : (
            <TeamCrest
              shortName={match.home}
              grade={homeEntry?.grade}
              seed={homeEntry?.seed}
              size={compact ? "sm" : "md"}
            />
          )}
        </div>

        {/* 清爽浅绿底比分徽章 */}
        <div className="flex min-w-[76px] flex-col items-center justify-center sm:min-w-[92px]">
          {isBye ? (
            <span className="rounded-lg border border-dashed border-[#CBD5E1] px-2.5 py-1 text-[11px] font-semibold text-[#64748B]">
              直接晋级
            </span>
          ) : isFinished ? (
            <>
              <div className="flex items-center gap-1.5 rounded-xl border border-[#D1E7DA] bg-[#F2F8F4] px-3 py-1 font-mono text-[19px] font-black tabular-nums text-[#0F172A] sm:text-[21px]">
                <span className={cn(homeWon && "text-[#009944]")}>
                  {exec.homeScore ?? 0}
                </span>
                <span className="text-[14px] text-[#94A3B8]">:</span>
                <span className={cn(awayWon && "text-[#009944]")}>
                  {exec.awayScore ?? 0}
                </span>
              </div>
              {exec.penaltyHome !== undefined && exec.penaltyAway !== undefined && (
                <span className="mt-1 rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#92400E]">
                  点球 {exec.penaltyHome}:{exec.penaltyAway}
                </span>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center">
              <span className="rounded-lg bg-[#EFF6FF] px-2.5 py-1 font-mono text-[11.5px] font-extrabold text-[#1D4ED8]">
                VS
              </span>
              <span className="mt-1 font-mono text-[11px] font-semibold tabular-nums text-[#475569]">
                {match.time ?? "待排期"}
              </span>
            </div>
          )}
        </div>

        {/* 客队 */}
        <div className="flex min-w-0 items-center justify-start gap-2 text-left">
          {isPlaceholderTeamName(match.away) ? (
            <PlaceholderCrest label={match.away} size={compact ? "sm" : "md"} />
          ) : (
            <TeamCrest
              shortName={match.away}
              grade={awayEntry?.grade}
              seed={awayEntry?.seed}
              size={compact ? "sm" : "md"}
            />
          )}
          <div className="min-w-0">
            <div
              className={cn(
                "truncate text-[14.5px] font-extrabold sm:text-[15.5px]",
                awayWon ? "text-[#047857]" : "text-[#0F172A]"
              )}
            >
              {awayEntry?.className ?? match.away}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#64748B]">
              {!isBye && !isPlaceholderTeamName(match.away) && (
                <TeamSideBadge side="away" matchId={match.id} size="xs" />
              )}
              {awayEntry && <span className="font-mono">{match.away}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* 底栏 */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--bp-line)] pl-1.5 pt-2.5 text-[11px] text-[#64748B]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {match.date && (
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <CalendarDays className="h-3 w-3 text-[#0284C7]" />
              {match.date} {match.time ?? ""}
            </span>
          )}
          {match.venue && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-[#009944]" />
              {match.venue}
            </span>
          )}
          {goalSummary.length > 0 && (
            <span className="font-semibold text-[#047857]">
              ⚽ {goalSummary.join(" · ")}
            </span>
          )}
        </div>

        <span className="ml-auto inline-flex items-center gap-0.5 font-bold text-[#047857] transition-transform group-hover:translate-x-0.5">
          {isFinished ? "战报" : isBye ? "详情" : "前瞻"}
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </button>
  );
}
