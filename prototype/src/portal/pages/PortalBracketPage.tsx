import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Grid3X3, List, Trophy } from "lucide-react";
import { stages } from "@/lib/data";
import {
  getMatchExecution,
  usePrototypeState,
  type TieBreakerKey,
} from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { PortalBracketTree } from "../components/PortalBracketTree";
import { PortalMatchCard } from "../components/PortalMatchCard";
import { TeamCrest } from "../components/TeamCrest";
import {
  buildPortalStandings,
  usePortalContext,
  usePortalMatches,
} from "../portalUtils";

const TIE_LABELS: Record<TieBreakerKey, string> = {
  head_to_head: "相互战绩",
  goal_diff: "净胜球",
  goals_for: "总进球",
  fair_play: "红黄牌积分",
  draw: "抽签",
};

export function PortalBracketPage() {
  const navigate = useNavigate();
  const { disciplines, entries } = usePrototypeState();
  const matches = usePortalMatches();
  const { selectedDisciplineId, setSelectedDisciplineId } = usePortalContext();

  const activeDisciplineId =
    selectedDisciplineId === "all" ? disciplines[0]?.id ?? "d1" : selectedDisciplineId;
  const discipline =
    disciplines.find((d) => d.id === activeDisciplineId) ?? disciplines[0];

  const dStages = stages
    .filter((s) => s.disciplineId === discipline.id)
    .sort((a, b) => a.seq - b.seq);
  const dMatches = matches.filter((m) => m.disciplineId === discipline.id);

  const [showMatrix, setShowMatrix] = React.useState(false);

  return (
    <div className="space-y-6">
      {/* 组别与阶段路线 */}
      <div className="bp-card flex flex-col justify-between gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-[17px] font-extrabold text-[#0F172A]">
            {discipline.name} · 阶段赛制与晋级路线
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
            {dStages.map((s, idx) => (
              <React.Fragment key={s.id}>
                {idx > 0 && <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />}
                <span className="rounded-lg border border-[#D1E7DA] bg-[#ECFDF5] px-2.5 py-1 text-[11.5px] font-bold text-[#047857]">
                  第{s.seq}阶段：{s.name}（{s.teams}队）
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {disciplines.map((d) => (
            <button
              key={d.id}
              type="button"
              data-active={d.id === discipline.id}
              onClick={() => setSelectedDisciplineId(d.id)}
              className="bp-pill"
            >
              {d.name.replace("混合五人制", "")}
            </button>
          ))}
        </div>
      </div>

      {/* 各阶段展示 */}
      {dStages.map((stage) => {
        const sMatches = dMatches.filter((m) => m.stageId === stage.id);

        if (stage.format === "淘汰赛") {
          return (
            <section key={stage.id} className="bp-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--bp-line)] px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bp-tag bp-tag-upcoming">第 {stage.seq} 阶段 · 淘汰赛</span>
                    <h2 className="text-[15.5px] font-extrabold text-[#0F172A]">{stage.name}</h2>
                  </div>
                  <div className="mt-1 text-[12px] text-[#64748B]">{stage.config}</div>
                </div>
                {stage.advance && <span className="bp-tag bp-tag-live">晋级：{stage.advance}</span>}
              </div>
              <div className="p-4 sm:p-5">
                <PortalBracketTree matches={sMatches} entries={entries} />
              </div>
            </section>
          );
        }

        const groups =
          stage.format === "分组循环"
            ? Array.from(new Set(sMatches.map((m) => m.group ?? "A 组")))
            : ["单循环积分榜"];

        return (
          <section key={stage.id} className="bp-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--bp-line)] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bp-tag bp-tag-live">
                    第 {stage.seq} 阶段 · {stage.format}
                  </span>
                  <h2 className="text-[15.5px] font-extrabold text-[#0F172A]">{stage.name}</h2>
                </div>
                <div className="mt-1 text-[12px] text-[#64748B]">
                  {stage.config} · 同分排序：{discipline.rules.tieBreakers.map((k) => TIE_LABELS[k]).join(" › ")}
                </div>
              </div>

              <div className="inline-flex rounded-xl border border-[var(--bp-line-strong)] bg-[#F2F8F4] p-0.5 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setShowMatrix(false)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-3 py-1 font-bold",
                    !showMatrix ? "bg-[#009944] text-white" : "text-[#334155]"
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                  积分榜
                </button>
                <button
                  type="button"
                  onClick={() => setShowMatrix(true)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-3 py-1 font-bold",
                    showMatrix ? "bg-[#009944] text-white" : "text-[#334155]"
                  )}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  交锋矩阵
                </button>
              </div>
            </div>

            <div className="space-y-6 p-4 sm:p-5">
              <div className={cn("grid gap-6", groups.length > 1 && "xl:grid-cols-2")}>
                {groups.map((gName) => {
                  const gm =
                    stage.format === "分组循环"
                      ? sMatches.filter((m) => (m.group ?? "A 组") === gName)
                      : sMatches;
                  const teams = Array.from(new Set(gm.flatMap((m) => [m.home, m.away]))).filter(
                    Boolean
                  );
                  const rows = buildPortalStandings(
                    teams,
                    gm,
                    discipline.rules.pointsRule
                  );
                  const advanceTop = stage.format === "分组循环" ? 2 : 3;

                  if (showMatrix) {
                    return (
                      <div key={gName} className="space-y-2.5">
                        <div className="text-[13.5px] font-extrabold text-[#0F172A]">
                          {gName} · 交锋比分矩阵
                        </div>
                        <div className="bp-table-wrap">
                          <table className="bp-table text-center">
                            <thead>
                              <tr>
                                <th className="text-left">队伍</th>
                                {teams.map((t) => (
                                  <th key={t} className="text-center">
                                    {t}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {teams.map((rowTeam) => (
                                <tr key={rowTeam}>
                                  <td className="bg-[#F8FCFA] text-left font-extrabold">
                                    {rowTeam}
                                  </td>
                                  {teams.map((colTeam) => {
                                    if (rowTeam === colTeam) {
                                      return (
                                        <td key={colTeam} className="bg-[#F1F5F9] text-[#94A3B8]">
                                          —
                                        </td>
                                      );
                                    }
                                    const found = gm.find(
                                      (m) =>
                                        (m.home === rowTeam && m.away === colTeam) ||
                                        (m.home === colTeam && m.away === rowTeam)
                                    );
                                    if (!found) return <td key={colTeam}>—</td>;
                                    const exec = getMatchExecution(found.id);
                                    const finished = exec.state === "FINISHED";
                                    const isRowHome = found.home === rowTeam;
                                    const scoreText = finished
                                      ? isRowHome
                                        ? `${exec.homeScore ?? 0}:${exec.awayScore ?? 0}`
                                        : `${exec.awayScore ?? 0}:${exec.homeScore ?? 0}`
                                      : found.date ?? "待赛";
                                    return (
                                      <td key={colTeam}>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            navigate(`/football/portal/matches/${found.id}`)
                                          }
                                          className={cn(
                                            "rounded-md px-2 py-0.5 font-mono text-[12px] hover:underline",
                                            finished
                                              ? "bg-[#ECFDF5] font-extrabold text-[#047857]"
                                              : "text-[#64748B]"
                                          )}
                                        >
                                          {scoreText}
                                        </button>
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={gName} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-extrabold text-[#0F172A]">{gName}</span>
                        <span className="text-[11.5px] font-bold text-[#047857]">
                          绿线标注：前 {advanceTop} 名晋级/获奖区
                        </span>
                      </div>
                      <div className="bp-table-wrap">
                        <table className="bp-table">
                          <thead>
                            <tr>
                              <th className="w-10">名</th>
                              <th>班级球队</th>
                              <th className="text-center">赛</th>
                              <th className="text-center">胜/平/负</th>
                              <th className="text-center">进/失</th>
                              <th className="text-center">净</th>
                              <th className="hidden sm:table-cell">近况</th>
                              <th className="text-right">积</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((r, idx) => {
                              const entry = entries.find(
                                (e) => e.disciplineId === discipline.id && e.shortName === r.team
                              );
                              return (
                                <tr
                                  key={r.team}
                                  className={cn(
                                    "cursor-pointer",
                                    idx < advanceTop && "bg-[#ECFDF5]/60"
                                  )}
                                  onClick={() =>
                                    entry && navigate(`/football/portal/teams/${entry.id}`)
                                  }
                                >
                                  <td
                                    className={cn(
                                      "font-mono font-black",
                                      idx < advanceTop && "border-l-4 border-l-[#009944] text-[#047857]"
                                    )}
                                  >
                                    {idx + 1}
                                  </td>
                                  <td>
                                    <div className="flex items-center gap-2">
                                      <TeamCrest
                                        shortName={r.team}
                                        grade={entry?.grade}
                                        seed={entry?.seed}
                                        size="xs"
                                      />
                                      <span className="font-extrabold text-[#0F172A]">
                                        {entry?.className ?? r.team}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="text-center font-mono">{r.played}</td>
                                  <td className="text-center font-mono text-[#64748B]">
                                    {r.win}/{r.draw}/{r.loss}
                                  </td>
                                  <td className="text-center font-mono text-[#64748B]">
                                    {r.gf}/{r.ga}
                                  </td>
                                  <td className="text-center font-mono font-bold">
                                    {r.gd > 0 ? `+${r.gd}` : r.gd}
                                  </td>
                                  <td className="hidden sm:table-cell">
                                    <div className="flex items-center gap-1">
                                      {r.form.length > 0 ? (
                                        r.form.map((f, fi) => (
                                          <span
                                            key={fi}
                                            className={cn(
                                              "inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-black text-white",
                                              f === "W"
                                                ? "bg-[#009944]"
                                                : f === "D"
                                                  ? "bg-[#64748B]"
                                                  : "bg-[#DC2626]"
                                            )}
                                          >
                                            {f === "W" ? "胜" : f === "D" ? "平" : "负"}
                                          </span>
                                        ))
                                      ) : (
                                        <span className="text-[11px] text-[#94A3B8]">—</span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="text-right font-mono text-[14px] font-black text-[#0F172A]">
                                    {r.pts}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 border-t border-[var(--bp-line)] pt-5">
                <div className="flex items-center gap-2 text-[13px] font-extrabold text-[#0F172A]">
                  <Trophy className="h-4 w-4 text-[#009944]" />
                  本阶段赛程与赛果（{sMatches.length} 场）
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {sMatches.map((m) => (
                    <PortalMatchCard
                      key={m.id}
                      match={m}
                      discipline={discipline}
                      entries={entries}
                      compact
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
