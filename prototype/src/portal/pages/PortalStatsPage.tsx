import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Award, Flame, Shield, ShieldAlert, Star, Trophy } from "lucide-react";
import { getDisciplineAwardPlan, usePrototypeState } from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { TeamCrest } from "../components/TeamCrest";
import {
  computeDisciplineAnalytics,
  maskPlayerName,
  usePortalContext,
  usePortalMatches,
} from "../portalUtils";

type StatsTab = "scorers" | "teams" | "awards";

export function PortalStatsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { disciplines, entries } = usePrototypeState();
  const matches = usePortalMatches();
  const { sportConfig, selectedDisciplineId } = usePortalContext();

  const initialTab: StatsTab = searchParams.get("tab") === "awards" ? "awards" : "scorers";
  const [activeTab, setActiveTab] = React.useState<StatsTab>(initialTab);
  const [teamSort, setTeamSort] = React.useState<"attack" | "defense" | "fair">("attack");

  const analytics = computeDisciplineAnalytics(selectedDisciplineId, matches, entries);

  const sortedTeams = React.useMemo(() => {
    const list = [...analytics.teamStats];
    if (teamSort === "attack") {
      return list.sort((a, b) => b.gf - a.gf || b.win - a.win || a.ga - b.ga);
    }
    if (teamSort === "defense") {
      return list.sort(
        (a, b) =>
          (b.played > 0 ? 1 : 0) - (a.played > 0 ? 1 : 0) ||
          a.ga - b.ga ||
          b.cleanSheets - a.cleanSheets ||
          b.played - a.played
      );
    }
    return list.sort(
      (a, b) =>
        (b.played > 0 ? 1 : 0) - (a.played > 0 ? 1 : 0) ||
        a.fairPlayPenalty - b.fairPlayPenalty ||
        a.fouls - b.fouls ||
        b.played - a.played
    );
  }, [analytics.teamStats, teamSort]);

  const scopedDisciplines =
    selectedDisciplineId === "all"
      ? disciplines
      : disciplines.filter((d) => d.id === selectedDisciplineId);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "已完赛场次", value: `${analytics.finishedCount}/${analytics.totalExecutableCount}`, icon: Trophy, color: "#009944" },
          { label: `总${sportConfig.labels.scorerUnit} / 场均`, value: `${analytics.totalGoals} / ${analytics.avgGoals}`, icon: Flame, color: "#F59E0B" },
          { label: "黄牌统计", value: `${analytics.yellowCount} 张`, icon: ShieldAlert, color: "#D97706" },
          { label: "红牌统计", value: `${analytics.redCount} 张`, icon: Shield, color: "#DC2626" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="bp-card p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#64748B]">
                <Icon className="h-4 w-4" style={{ color: item.color }} />
                {item.label}
              </div>
              <div className="mt-1 font-mono text-[19px] font-black tabular-nums text-[#0F172A]">
                {item.value}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bp-tab-strip border-b border-[var(--bp-line)]">
        {(
          [
            { key: "scorers", label: `${sportConfig.labels.scorerBoardTitle} / MVP` },
            { key: "teams", label: "球队攻防与纪律" },
            { key: "awards", label: "荣誉表彰公示" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            data-active={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className="bp-tab-btn"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. 射手榜与 MVP */}
      {activeTab === "scorers" && (
        <div className="space-y-5">
          {analytics.scorers.length > 0 && (
            <div className="grid gap-3.5 sm:grid-cols-3">
              {analytics.scorers.slice(0, 3).map((s, idx) => {
                const entry = entries.find(
                  (e) => e.disciplineId === s.disciplineId && e.shortName === s.team
                );
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => entry && navigate(`/football/portal/teams/${entry.id}`)}
                    className={cn(
                      "bp-card bp-card-interactive flex items-center justify-between p-4 text-left",
                      idx === 0 && "border-[#F59E0B] bg-[#FFFBEB]"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <TeamCrest
                        shortName={s.team}
                        grade={entry?.grade}
                        seed={entry?.seed}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 font-mono text-[10px] font-black",
                              idx === 0
                                ? "bg-[#F59E0B] text-white"
                                : idx === 1
                                  ? "bg-[#E2E8F0] text-[#334155]"
                                  : "bg-[#FED7AA] text-[#9A3412]"
                            )}
                          >
                            第 {idx + 1} 名
                          </span>
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            {entry?.className ?? s.team}
                          </span>
                        </div>
                        <div className="mt-1 truncate text-[15.5px] font-black text-[#0F172A]">
                          {maskPlayerName(s.player)}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-[26px] font-black leading-none text-[#009944]">
                        {s.totalGoals}
                      </div>
                      <div className="mt-1 text-[10.5px] font-bold text-[#64748B]">
                        总{sportConfig.labels.scorerUnit}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
            <div className="bp-table-wrap">
              <div className="border-b border-[var(--bp-line)] px-5 py-3.5 text-[14.5px] font-extrabold text-[#0F172A]">
                {sportConfig.labels.scorerBoardTitle}明细
              </div>
              {analytics.scorers.length > 0 ? (
                <table className="bp-table">
                  <thead>
                    <tr>
                      <th className="w-12">名次</th>
                      <th>球员</th>
                      <th>班级球队</th>
                      <th className="text-center">运动战</th>
                      <th className="text-center">任意球</th>
                      <th className="text-center">点球</th>
                      <th className="text-right">总{sportConfig.labels.scorerUnit}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.scorers.map((s, idx) => {
                      const entry = entries.find(
                        (e) => e.disciplineId === s.disciplineId && e.shortName === s.team
                      );
                      return (
                        <tr
                          key={s.key}
                          className="cursor-pointer"
                          onClick={() => entry && navigate(`/football/portal/teams/${entry.id}`)}
                        >
                          <td className="font-mono font-black">{idx + 1}</td>
                          <td className="font-extrabold">{maskPlayerName(s.player)}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <TeamCrest shortName={s.team} grade={entry?.grade} size="xs" />
                              <span className="font-semibold">{entry?.className ?? s.team}</span>
                            </div>
                          </td>
                          <td className="text-center font-mono text-[#64748B]">{s.normalGoals}</td>
                          <td className="text-center font-mono text-[#64748B]">{s.freeKickGoals}</td>
                          <td className="text-center font-mono text-[#64748B]">{s.penaltyGoals}</td>
                          <td className="text-right font-mono text-[15px] font-black text-[#047857]">
                            {s.totalGoals}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="py-12 text-center text-[13px] text-[#64748B]">暂无进球记录</div>
              )}
            </div>

            <div className="bp-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-[var(--bp-line)] bg-[#F2F8F4] px-5 py-3.5 text-[#047857]">
                <Star className="h-4 w-4 text-[#F59E0B]" />
                <span className="text-[14.5px] font-extrabold">全场最佳（MVP）排行</span>
              </div>
              {analytics.mvpLeaders.length > 0 ? (
                <div className="divide-y divide-[var(--bp-line)]">
                  {analytics.mvpLeaders.map((m, idx) => (
                    <div
                      key={`${m.disciplineId}-${m.label}`}
                      className="flex items-center justify-between px-5 py-3 text-[13px]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 font-mono font-black text-[#64748B]">{idx + 1}</span>
                        <span className="font-extrabold text-[#0F172A]">
                          {maskPlayerName(m.label)}
                        </span>
                      </div>
                      <span className="bp-tag bp-tag-gold">{m.count} 次 MVP</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-12 text-center text-[13px] text-[#64748B]">
                  已完赛场次中暂未评选全场最佳
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. 球队攻防与纪律榜 */}
      {activeTab === "teams" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "attack", label: sportConfig.labels.attackLabel },
              { key: "defense", label: sportConfig.labels.defenseLabel },
              { key: "fair", label: "公平竞赛榜（红黄牌最少）" },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                data-active={teamSort === item.key}
                onClick={() => setTeamSort(item.key as typeof teamSort)}
                className="bp-pill"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="bp-table-wrap">
            <table className="bp-table">
              <thead>
                <tr>
                  <th className="w-12">排名</th>
                  <th>班级球队</th>
                  <th className="text-center">已赛</th>
                  <th className="text-center">胜/平/负</th>
                  <th className="text-center">{sportConfig.labels.scorerUnit}</th>
                  <th className="text-center">失球</th>
                  <th className="text-center">{sportConfig.labels.cleanSheetLabel}</th>
                  <th className="text-right">黄/红牌</th>
                </tr>
              </thead>
              <tbody>
                {sortedTeams.map((t, idx) => {
                  const entry = entries.find((e) => e.id === t.entryId);
                  return (
                    <tr
                      key={`${t.disciplineId}-${t.team}`}
                      className="cursor-pointer"
                      onClick={() => entry && navigate(`/football/portal/teams/${entry.id}`)}
                    >
                      <td className="font-mono font-black">{idx + 1}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <TeamCrest
                            shortName={t.team}
                            grade={entry?.grade}
                            seed={entry?.seed}
                            size="xs"
                          />
                          <span className="font-extrabold">{entry?.className ?? t.team}</span>
                        </div>
                      </td>
                      <td className="text-center font-mono">{t.played}</td>
                      <td className="text-center font-mono text-[#64748B]">
                        {t.win}/{t.draw}/{t.loss}
                      </td>
                      <td className="text-center font-mono font-black text-[#047857]">{t.gf}</td>
                      <td className="text-center font-mono">{t.ga}</td>
                      <td className="text-center font-mono">{t.cleanSheets}</td>
                      <td className="text-right font-mono font-bold">
                        <span className="text-[#D97706]">{t.yellow}</span>
                        <span className="mx-1 text-[#94A3B8]">/</span>
                        <span className="text-[#DC2626]">{t.red}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. 荣誉表彰公示 */}
      {activeTab === "awards" && (
        <div className="space-y-4">
          {scopedDisciplines.map((d) => {
            const plan = getDisciplineAwardPlan(d.id);
            const published = plan?.status === "published";
            return (
              <div key={d.id} className="bp-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--bp-line)] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#F59E0B]" />
                    <h3 className="text-[15.5px] font-extrabold text-[#0F172A]">
                      {d.name} · 荣誉表彰榜
                    </h3>
                  </div>
                  <span className={cn("bp-tag", published ? "bp-tag-live" : "bp-tag-muted")}>
                    {published ? `正式公示 v${plan.version}` : "赛事进行中 · 待表彰"}
                  </span>
                </div>

                <div className="p-5">
                  {published && plan ? (
                    <div className="space-y-4">
                      <div className="grid gap-3.5 sm:grid-cols-3">
                        {plan.dataAwards
                          .filter((a) => a.enabled && a.recipients.length > 0)
                          .map((a) => (
                            <div
                              key={a.id}
                              className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4"
                            >
                              <div className="text-[11.5px] font-extrabold text-[#92400E]">
                                {a.title}
                              </div>
                              <div className="mt-1.5 space-y-1">
                                {a.recipients.map((r) => (
                                  <div key={r.id} className="text-[13.5px] font-extrabold text-[#0F172A]">
                                    {maskPlayerName(r.label)}
                                    {r.metric && (
                                      <span className="ml-1.5 font-mono text-[11.5px] font-semibold text-[#64748B]">
                                        ({r.metric})
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                      </div>

                      {plan.customAwards.length > 0 && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {plan.customAwards.map((ca) => (
                            <div
                              key={ca.id}
                              className="rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] p-3.5"
                            >
                              <div className="text-[12px] font-extrabold text-[#0F172A]">
                                {ca.title}
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {ca.recipients.map((r) => (
                                  <span key={r.id} className="bp-tag bp-tag-muted">
                                    {maskPlayerName(r.label)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-[13px] text-[#64748B]">
                      <Trophy className="h-8 w-8 text-[#F59E0B]" />
                      <div>
                        该组别全部场次完赛并由赛事组委会审核后，将在此正式公示冠亚季军与个人荣誉榜单。
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
