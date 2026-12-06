import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Award,
  CalendarDays,
  Clock,
  Flag,
  MapPin,
  Network,
  Shield,
  Users,
} from "lucide-react";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { stages } from "@/lib/data";
import {
  computePlayerPlayingTimes,
  eventTotalSeconds,
  formatDurationMMSS,
  formatEventTime,
  formatMatchEventLabel,
  getExpectedStartersCount,
  getJerseyColor,
  getMatchExecution,
  getMatchWinnerLoser,
  getRosterForEntry,
  isPersonalGoalEvent,
  isPlaceholderTeamName,
  usePrototypeState,
  type MatchEventItem,
  type MatchEventType,
} from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { PitchFormation } from "../components/PitchFormation";
import { PlaceholderCrest, TeamCrest } from "../components/TeamCrest";
import {
  computeMatchStats,
  formatMatchDateLabel,
  getDefaultStarters,
  getTeamProfile,
  maskPlayerName,
  usePortalContext,
  usePortalMatches,
} from "../portalUtils";

function TimelineEventIcon({ type }: { type: MatchEventType }) {
  if (type === "yellow") {
    return (
      <span className="inline-block h-4 w-3 rounded-[2px] border border-[#CA8A04] bg-[#F59E0B]" />
    );
  }
  if (type === "red") {
    return (
      <span className="inline-block h-4 w-3 rounded-[2px] border border-[#991B1B] bg-[#DC2626]" />
    );
  }
  if (type === "sub") {
    return <ArrowLeftRight className="h-4 w-4 text-[#009944]" />;
  }
  if (type === "corner") {
    return <Flag className="h-4 w-4 text-[#0284C7]" />;
  }
  if (type === "foul") {
    return <AlertTriangle className="h-4 w-4 text-[#D97706]" />;
  }
  if (type === "shot_miss" || type === "penalty_miss") {
    return (
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#DC2626] text-[10px] font-bold text-[#DC2626]">
        ×
      </span>
    );
  }
  if (type === "own_goal") {
    return (
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#DC2626] text-[9px] font-bold text-white">
        乌
      </span>
    );
  }
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#009944] text-[10px] text-white">
      ⚽
    </span>
  );
}

type DetailTab = "timeline" | "stats" | "lineups" | "context";

export function PortalMatchDetailPage() {
  const navigate = useNavigate();
  const { matchId = "" } = useParams();
  const { disciplines, entries } = usePrototypeState();
  const allMatches = usePortalMatches();
  const { sportConfig } = usePortalContext();
  const [activeTab, setActiveTab] = React.useState<DetailTab>("timeline");

  const match = allMatches.find((m) => m.id === matchId);
  if (!match) {
    return (
      <div className="bp-card p-10 text-center">
        <div className="text-[16px] font-bold">未找到该场比赛</div>
        <button
          type="button"
          onClick={() => navigate("/football/portal")}
          className="bp-btn-primary mt-4"
        >
          <ArrowLeft className="h-4 w-4" />
          返回赛程赛果
        </button>
      </div>
    );
  }

  const discipline = disciplines.find((d) => d.id === match.disciplineId);
  const stage = stages.find((s) => s.id === match.stageId);
  const exec = getMatchExecution(match.id);
  const isBye = match.status === "locked";
  const isFinished = !isBye && exec.state === "FINISHED";
  const { winner } = isFinished ? getMatchWinnerLoser(match, exec) : {};

  const homeEntry = entries.find(
    (e) => e.disciplineId === match.disciplineId && e.shortName === match.home
  );
  const awayEntry = entries.find(
    (e) => e.disciplineId === match.disciplineId && e.shortName === match.away
  );
  const homeRoster = homeEntry
    ? getRosterForEntry(homeEntry).filter((s) => s.status !== "已驳回")
    : [];
  const awayRoster = awayEntry
    ? getRosterForEntry(awayEntry).filter((s) => s.status !== "已驳回")
    : [];

  const expectedStarters = getExpectedStartersCount(discipline?.format);
  const homeStarters = getDefaultStarters(homeEntry, exec, "home", expectedStarters);
  const awayStarters = getDefaultStarters(awayEntry, exec, "away", expectedStarters);

  const periodsCount = discipline?.rules.matchDuration.periods ?? 2;
  const periodMinutes = discipline?.rules.matchDuration.periodMinutes ?? 12;

  const homePlayTime = computePlayerPlayingTimes({
    side: "home",
    starters: homeStarters,
    events: exec.events,
    periods: periodsCount,
    periodMinutes,
  });
  const awayPlayTime = computePlayerPlayingTimes({
    side: "away",
    starters: awayStarters,
    events: exec.events,
    periods: periodsCount,
    periodMinutes,
  });

  const { rows: statRows, halfScore } = computeMatchStats(match, exec);

  const sortedEvents = [...exec.events].sort((a, b) => {
    const ta = eventTotalSeconds(a) ?? 99999;
    const tb = eventTotalSeconds(b) ?? 99999;
    return ta - tb;
  });
  const periodGroups = Array.from(new Set(sortedEvents.map((ev) => ev.period)));

  const downstreamMatches = allMatches.filter(
    (m) =>
      m.disciplineId === match.disciplineId &&
      m.id !== match.id &&
      (m.home.includes(`场${match.code}`) || m.away.includes(`场${match.code}`))
  );

  const homeProfile = homeEntry ? getTeamProfile(homeEntry, allMatches, disciplines) : undefined;
  const awayProfile = awayEntry ? getTeamProfile(awayEntry, allMatches, disciplines) : undefined;
  const homeJersey = getJerseyColor(exec.homeJersey, "red");
  const awayJersey = getJerseyColor(exec.awayJersey, "blue");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate("/football/portal")}
          className="bp-btn-outline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回赛程赛果
        </button>
        <div className="text-[12px] font-semibold text-[#64748B]">
          {discipline?.name} · {match.stage}
          {match.group ? ` · ${match.group}` : ""} · {match.round} · 场{match.code}
        </div>
      </div>

      {/* 明快日光封面叠加计分板 */}
      <section className="relative overflow-hidden rounded-3xl bg-[#047857] p-5 text-white shadow-[0_14px_34px_-16px_rgba(4,120,87,0.45)] sm:p-7">
        <img
          src={sportConfig.coverImage}
          alt="赛场封面背景"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ background: sportConfig.theme.heroOverlay }}
        />

        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-white/90">
            <div className="flex flex-wrap items-center gap-3">
              {match.date && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-[#FDE047]" />
                  {formatMatchDateLabel(match.date)} {match.time ?? ""}
                </span>
              )}
              {match.venue && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#A7F3D0]" />
                  {match.venue}
                </span>
              )}
              {exec.submittedBy && <span>主裁：{exec.submittedBy}</span>}
            </div>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur-sm">
              {isBye ? "轮空晋级" : isFinished ? "已完赛" : "未开赛"}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
            <button
              type="button"
              disabled={!homeEntry}
              onClick={() => homeEntry && navigate(`/football/portal/teams/${homeEntry.id}`)}
              className="group flex flex-col items-center gap-2 text-center disabled:cursor-default"
            >
              {isPlaceholderTeamName(match.home) ? (
                <PlaceholderCrest label={match.home} size="lg" />
              ) : (
                <TeamCrest
                  shortName={match.home}
                  grade={homeEntry?.grade}
                  seed={homeEntry?.seed}
                  size="lg"
                  className="transition-transform group-hover:scale-105"
                />
              )}
              <div>
                <div className="text-[16px] font-black text-white sm:text-[21px]">
                  {homeEntry?.className ?? match.home}
                </div>
                <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-white/85">
                  <TeamSideBadge side="home" matchId={match.id} size="xs" />
                  <span>{homeJersey.label}球衣</span>
                  {winner === match.home && (
                    <span className="rounded bg-[#FDE047] px-1.5 py-0.5 text-[10px] font-black text-[#0F172A]">
                      胜
                    </span>
                  )}
                </div>
              </div>
            </button>

            <div className="flex flex-col items-center">
              {isBye ? (
                <div className="rounded-2xl bg-white/20 px-4 py-2 text-[14px] font-bold backdrop-blur-sm">
                  轮空直接晋级
                </div>
              ) : isFinished ? (
                <>
                  <div className="flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/15 px-5 py-2 font-mono text-[34px] font-black tabular-nums tracking-tight backdrop-blur-md sm:px-7 sm:py-3 sm:text-[48px]">
                    <span className={cn(winner === match.home && "text-[#FDE047]")}>
                      {exec.homeScore ?? 0}
                    </span>
                    <span className="text-[22px] text-white/55">:</span>
                    <span className={cn(winner === match.away && "text-[#FDE047]")}>
                      {exec.awayScore ?? 0}
                    </span>
                  </div>
                  {exec.events.length > 0 && (
                    <div className="mt-2 text-[11.5px] font-semibold text-white/90">
                      半场 {halfScore.home} : {halfScore.away}
                    </div>
                  )}
                  {exec.penaltyHome !== undefined && exec.penaltyAway !== undefined && (
                    <div className="mt-1.5 rounded-full bg-[#FDE047] px-3 py-0.5 font-mono text-[11.5px] font-black text-[#0F172A]">
                      点球大战 {exec.penaltyHome} : {exec.penaltyAway}
                    </div>
                  )}
                  {exec.resultType === "forfeit" && (
                    <div className="mt-1.5 rounded-full bg-[#FEE2E2] px-3 py-0.5 text-[11px] font-bold text-[#991B1B]">
                      {exec.forfeitSide === "home" ? "主队弃权判负" : "客队弃权判负"}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="rounded-2xl border border-white/25 bg-white/15 px-6 py-2.5 font-mono text-[22px] font-black tracking-widest text-white backdrop-blur-md sm:text-[28px]">
                    VS
                  </div>
                  <div className="mt-2 text-[12px] font-semibold text-white/90">
                    {match.time ? `${match.time} 开球` : "时间待排期"}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!awayEntry}
              onClick={() => awayEntry && navigate(`/football/portal/teams/${awayEntry.id}`)}
              className="group flex flex-col items-center gap-2 text-center disabled:cursor-default"
            >
              {isPlaceholderTeamName(match.away) ? (
                <PlaceholderCrest label={match.away} size="lg" />
              ) : (
                <TeamCrest
                  shortName={match.away}
                  grade={awayEntry?.grade}
                  seed={awayEntry?.seed}
                  size="lg"
                  className="transition-transform group-hover:scale-105"
                />
              )}
              <div>
                <div className="text-[16px] font-black text-white sm:text-[21px]">
                  {awayEntry?.className ?? match.away}
                </div>
                <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-white/85">
                  {!isBye && <TeamSideBadge side="away" matchId={match.id} size="xs" />}
                  {!isBye && <span>{awayJersey.label}球衣</span>}
                  {winner === match.away && (
                    <span className="rounded bg-[#FDE047] px-1.5 py-0.5 text-[10px] font-black text-[#0F172A]">
                      胜
                    </span>
                  )}
                </div>
              </div>
            </button>
          </div>

          {isFinished && exec.mvp && (
            <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-[12.5px] font-bold text-[#FDE047] backdrop-blur-sm">
              <Award className="h-4 w-4" />
              <span>本场最佳球员（MVP）：{maskPlayerName(exec.mvp)}</span>
            </div>
          )}
        </div>
      </section>

      {/* 简约子选项卡 */}
      <div className="bp-tab-strip border-b border-[var(--bp-line)]">
        {(
          [
            { key: "timeline", label: "事件线", icon: Clock },
            { key: "stats", label: "技术统计", icon: Shield },
            { key: "lineups", label: "出场阵容", icon: Users },
            { key: "context", label: "晋级关联", icon: Network },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              data-active={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="bp-tab-btn"
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: 事件线 */}
      {activeTab === "timeline" && (
        <div className="bp-card p-5 sm:p-6">
          <h2 className="text-[15.5px] font-extrabold text-[#0F172A]">比赛事件时间线</h2>
          {sortedEvents.length > 0 ? (
            <div className="mt-5 space-y-6">
              {periodGroups.map((period) => {
                const pEvents = sortedEvents.filter((ev) => ev.period === period);
                return (
                  <div key={period} className="space-y-3">
                    <div className="flex items-center justify-center">
                      <span className="rounded-full border border-[#D1E7DA] bg-[#ECFDF5] px-3.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
                        {period}
                      </span>
                    </div>

                    <div className="relative space-y-2.5 before:absolute before:bottom-1 before:left-1/2 before:top-1 before:w-px before:-translate-x-1/2 before:bg-[var(--bp-line-strong)]">
                      {pEvents.map((ev: MatchEventItem) => {
                        const isHome = ev.team === "home";
                        const timeLabel =
                          formatEventTime(ev) ?? (ev.minute !== undefined ? `${ev.minute}'` : "—");
                        const label = formatMatchEventLabel(ev);
                        const playerText = ev.player
                          ? maskPlayerName(ev.player)
                          : isHome
                            ? match.home
                            : match.away;
                        const isGoal = isPersonalGoalEvent(ev) || ev.type === "own_goal";

                        return (
                          <div
                            key={ev.id}
                            className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4"
                          >
                            <div className="flex justify-end">
                              {isHome && (
                                <div
                                  className={cn(
                                    "flex max-w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-right text-[12.5px]",
                                    isGoal
                                      ? "border-[#A7F3D0] bg-[#ECFDF5]"
                                      : "border-[var(--bp-line)] bg-[#ffffff]"
                                  )}
                                >
                                  <div className="min-w-0">
                                    <div className="truncate font-extrabold text-[#0F172A]">
                                      {playerText}
                                    </div>
                                    <div className="text-[11px] font-medium text-[#64748B]">
                                      {label}
                                      {ev.playerIn ? `（换上 ${maskPlayerName(ev.playerIn)}）` : ""}
                                    </div>
                                  </div>
                                  <TimelineEventIcon type={ev.type} />
                                </div>
                              )}
                            </div>

                            <div className="z-10 flex h-7 min-w-[46px] items-center justify-center rounded-full border border-[var(--bp-line-strong)] bg-[#ffffff] px-2 font-mono text-[11px] font-extrabold tabular-nums text-[#0F172A] shadow-sm">
                              {timeLabel}
                            </div>

                            <div className="flex justify-start">
                              {!isHome && (
                                <div
                                  className={cn(
                                    "flex max-w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[12.5px]",
                                    isGoal
                                      ? "border-[#A7F3D0] bg-[#ECFDF5]"
                                      : "border-[var(--bp-line)] bg-[#ffffff]"
                                  )}
                                >
                                  <TimelineEventIcon type={ev.type} />
                                  <div className="min-w-0">
                                    <div className="truncate font-extrabold text-[#0F172A]">
                                      {playerText}
                                    </div>
                                    <div className="text-[11px] font-medium text-[#64748B]">
                                      {label}
                                      {ev.playerIn ? `（换上 ${maskPlayerName(ev.playerIn)}）` : ""}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-[13px] text-[#64748B]">
              {isFinished
                ? "本场仅记录最终比分，暂无逐分钟事件明细"
                : "比赛尚未开球，完赛后将同步进球、红黄牌与换人时间线"}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: 技术统计 */}
      {activeTab === "stats" && (
        <div className="bp-card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15.5px] font-extrabold text-[#0F172A]">双方数据对比</h2>
            <span className="text-[12px] font-bold text-[#64748B]">
              {match.home} vs {match.away}
            </span>
          </div>

          {statRows.length > 0 ? (
            <div className="mt-5 space-y-4">
              {statRows.map((row) => {
                const total = Math.max(1, row.home + row.away);
                const homePct = Math.round((row.home / total) * 100);
                const awayPct = 100 - homePct;
                return (
                  <div key={row.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="w-10 font-mono text-[15px] font-black tabular-nums text-[#0F172A]">
                        {row.home}
                      </span>
                      <span className="font-bold text-[#475569]">{row.label}</span>
                      <span className="w-10 text-right font-mono text-[15px] font-black tabular-nums text-[#0F172A]">
                        {row.away}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="flex h-3 justify-end overflow-hidden rounded-l-full bg-[#E2E8F0]">
                        <div
                          className="h-full rounded-l-full transition-all"
                          style={{ width: `${homePct}%`, backgroundColor: homeJersey.hex }}
                        />
                      </div>
                      <div className="flex h-3 justify-start overflow-hidden rounded-r-full bg-[#E2E8F0]">
                        <div
                          className="h-full rounded-r-full transition-all"
                          style={{ width: `${awayPct}%`, backgroundColor: awayJersey.hex }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-[13px] text-[#64748B]">
              本场暂无技术统计数据
            </div>
          )}
        </div>
      )}

      {/* Tab 3: 出场阵容（足球专属阵型图插槽 + 通用首发/替补列表） */}
      {activeTab === "lineups" && (
        <div className="space-y-5">
          {homeStarters.length > 0 || awayStarters.length > 0 ? (
            <>
              {sportConfig.labels.showPitchFormation && (
                <PitchFormation
                  homeName={match.home}
                  awayName={match.away}
                  homeStarters={homeStarters}
                  awayStarters={awayStarters}
                  homeRoster={homeRoster}
                  awayRoster={awayRoster}
                  exec={exec}
                />
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {[
                  {
                    title: `${homeEntry?.className ?? match.home}（主队名单）`,
                    roster: homeRoster,
                    starters: homeStarters,
                    playTime: homePlayTime,
                  },
                  {
                    title: `${awayEntry?.className ?? match.away}（客队名单）`,
                    roster: awayRoster,
                    starters: awayStarters,
                    playTime: awayPlayTime,
                  },
                ].map((sideData) => (
                  <div key={sideData.title} className="bp-card overflow-hidden">
                    <div className="border-b border-[var(--bp-line)] bg-[#F2F8F4] px-4 py-3 text-[13.5px] font-extrabold text-[#047857]">
                      {sideData.title}
                    </div>
                    <div className="divide-y divide-[var(--bp-line)]">
                      {sideData.roster.length > 0 ? (
                        sideData.roster.map((s) => {
                          const label = `${s.number}号 ${s.name}`;
                          const isStarter = sideData.starters.includes(label);
                          const secs = sideData.playTime.secondsMap[label];
                          return (
                            <div
                              key={s.id}
                              className="flex items-center justify-between px-4 py-2.5 text-[13px]"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#ECFDF5] font-mono text-[11px] font-extrabold text-[#047857]">
                                  {s.number}
                                </span>
                                <span className="font-bold text-[#0F172A]">
                                  {maskPlayerName(s.name)}
                                </span>
                                {s.captain && <span className="bp-tag bp-tag-gold">队长</span>}
                                <span className={cn("bp-tag", isStarter ? "bp-tag-live" : "bp-tag-muted")}>
                                  {isStarter ? "首发" : "替补"}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#64748B]">
                                <span>{s.position}</span>
                                {isFinished && secs !== undefined && secs > 0 && (
                                  <span className="font-mono">{formatDurationMMSS(secs)}</span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-6 text-center text-[12.5px] text-[#64748B]">
                          对阵确定后将自动显示球队阵容
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bp-card py-12 text-center text-[13px] text-[#64748B]">
              待双方班级席位确定后，将展示首发阵型与大名单
            </div>
          )}
        </div>
      )}

      {/* Tab 4: 晋级关联 */}
      {activeTab === "context" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="bp-card space-y-3 p-5">
            <h3 className="text-[15px] font-extrabold text-[#0F172A]">本场赛制与晋级去向</h3>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#64748B]">所属阶段</span>
              <span className="font-bold text-[#0F172A]">
                {stage?.name ?? match.stage}（{stage?.format ?? "竞赛阶段"}）
              </span>
            </div>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#64748B]">比赛时长</span>
              <span className="font-bold text-[#0F172A]">
                {periodsCount} 节 × {periodMinutes} 分钟（休{" "}
                {discipline?.rules.matchDuration.breakMinutes ?? 5} 分钟）
              </span>
            </div>

            {downstreamMatches.length > 0 ? (
              <div className="space-y-2 border-t border-[var(--bp-line)] pt-3">
                <div className="text-[12px] font-bold text-[#64748B]">关联下游场次</div>
                {downstreamMatches.map((dm) => (
                  <button
                    key={dm.id}
                    type="button"
                    onClick={() => navigate(`/football/portal/matches/${dm.id}`)}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] px-3 py-2 text-left text-[12.5px] font-semibold hover:border-[#009944]"
                  >
                    <span>
                      {dm.round} · 场{dm.code}（{dm.home} vs {dm.away}）
                    </span>
                    <span className="font-bold text-[#047857]">查看 →</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="border-t border-[var(--bp-line)] pt-3 text-[12px] text-[#64748B]">
                {stage?.advance ? `本阶段出线去向：${stage.advance}` : "本场为阶段关键排名场次"}
              </div>
            )}
          </div>

          <div className="bp-card space-y-3 p-5">
            <h3 className="text-[15px] font-extrabold text-[#0F172A]">双方本届杯赛战绩</h3>
            {[
              { entry: homeEntry, profile: homeProfile, fallback: match.home, label: "主队" },
              { entry: awayEntry, profile: awayProfile, fallback: match.away, label: "客队" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] px-3.5 py-2.5"
              >
                <div>
                  <div className="font-extrabold text-[#0F172A]">
                    {item.entry?.className ?? item.fallback}
                    <span className="ml-1.5 text-[11px] font-medium text-[#64748B]">
                      {item.label}
                    </span>
                  </div>
                  {item.profile ? (
                    <div className="mt-0.5 font-mono text-[11.5px] text-[#64748B]">
                      {item.profile.played} 赛 · {item.profile.win}胜 {item.profile.draw}平{" "}
                      {item.profile.loss}负 · 进{item.profile.gf} 失{item.profile.ga}
                    </div>
                  ) : (
                    <div className="mt-0.5 text-[11.5px] text-[#64748B]">席位待定</div>
                  )}
                </div>
                {item.entry && (
                  <button
                    type="button"
                    onClick={() => navigate(`/football/portal/teams/${item.entry!.id}`)}
                    className="text-[12px] font-bold text-[#047857] hover:underline"
                  >
                    班级主页 →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
