import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Award, BarChart3, CheckCircle2, Trophy } from "lucide-react";
import { TournamentContextBar } from "../components/TournamentContextBar";
import { GENDER_LABEL, getSportLibraryItemById } from "../sportLibraryStore";
import {
  getFitnessTournamentById,
  useActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";
import {
  computeClassStats,
  computeGroupStandings,
  computePersonalLeaderboard,
  computeRankingStageBoard,
  useWorkflowData,
} from "../workflowStore";

type StandingsTab = "standings" | "progress" | "stats";

export function FitnessStandingsPage() {
  const navigate = useNavigate();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];
  const [selectedUnitId, setSelectedUnitId] = React.useState("");
  const [tab, setTab] = React.useState<StandingsTab>("standings");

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
    return <TournamentContextBar currentStep="standings" />;
  }

  const currentUnit = tournament.competitionUnits.find((u) => u.id === selectedUnitId);
  const lib = currentUnit ? getSportLibraryItemById(currentUnit.sportItemId) : undefined;
  const aggMethod =
    currentUnit?.ruleOverride?.aggregateMethod ?? lib?.rules.metric?.aggregateMethod ?? "AVG";

  const unitStages = workflow.stages.filter((s) => s.unitId === selectedUnitId);
  const rankingStage = unitStages.find((s) => s.format === "RANKING_ROUND");
  const hasRoundRobinStage = unitStages.some(
    (s) => s.format === "GROUP_ROUND_ROBIN" || s.format === "SINGLE_ROUND_ROBIN"
  );
  const koStage = unitStages.find((s) => s.format === "KNOCKOUT");
  const rankingBoard = rankingStage
    ? computeRankingStageBoard(workflow, selectedUnitId, aggMethod)
    : [];

  const standings = computeGroupStandings(workflow, selectedUnitId, aggMethod);
  const groupNames = Array.from(new Set(standings.map((r) => r.groupLabel)));
  const personalBoard = computePersonalLeaderboard(workflow, selectedUnitId);
  const classStats = computeClassStats(workflow, selectedUnitId, aggMethod);

  const unitMatches = workflow.matches.filter((m) => m.unitId === selectedUnitId);
  const finishedMatches = unitMatches.filter((m) => m.status === "finished");
  const koMatches = unitMatches.filter(
    (m) =>
      (koStage && m.stageId === koStage.id) ||
      m.stageId === "stg-g3-ko" ||
      m.roundLabel.includes("半决赛") ||
      m.roundLabel.includes("决赛") ||
      m.roundLabel.includes("季军")
  );

  // 自动承接 A/B 组前二名或第一阶段普测前四名到淘汰赛展示
  const aTop = standings.filter((r) => r.groupLabel === "A组");
  const bTop = standings.filter((r) => r.groupLabel === "B组");
  const teamMap = new Map(workflow.teams.map((t) => [t.id, t]));

  const resolveKoLabel = (placeholder?: string, teamId?: string) => {
    if (teamId) return teamMap.get(teamId)?.name ?? teamId;
    if (placeholder === "A组第1名") return aTop[0]?.teamName ?? "A组第1名";
    if (placeholder === "A组第2名") return aTop[1]?.teamName ?? "A组第2名";
    if (placeholder === "B组第1名") return bTop[0]?.teamName ?? "B组第1名";
    if (placeholder === "B组第2名") return bTop[1]?.teamName ?? "B组第2名";
    if (placeholder?.startsWith("普测第") && placeholder.endsWith("名")) {
      const rankNum = Number(placeholder.replace("普测第", "").replace("名", ""));
      if (!Number.isNaN(rankNum) && rankNum >= 1) {
        return rankingBoard[rankNum - 1]?.teamName ?? placeholder;
      }
    }
    return placeholder ?? "待定";
  };

  const progressPct =
    unitMatches.length > 0
      ? Math.round((finishedMatches.length / unitMatches.length) * 100)
      : 0;

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="standings" />

      <section className="mp-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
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

            <div className="flex rounded-lg border p-0.5" style={{ borderColor: "var(--mp-border)" }}>
              {(
                [
                  { id: "standings", label: "排位与对阵榜" },
                  { id: "progress", label: "赛程进度" },
                  { id: "stats", label: "个人与综合统计" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className="rounded-md px-3 py-1 text-[12.5px] font-medium"
                  style={
                    tab === t.id
                      ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                      : { color: "var(--mp-text-secondary)" }
                  }
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(`/fitness/page/awards?tournamentId=${encodeURIComponent(tournament.id)}`)
            }
            className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px]"
          >
            <Award className="h-4 w-4" />
            <span>前往奖项与表彰</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Tab 1: 第一阶段全员普测排位榜 + 第二阶段对阵积分榜/淘汰图 */}
        {tab === "standings" && (
          <div className="space-y-5">
            {rankingStage && (
              <div
                className="rounded-xl border overflow-hidden"
                style={{ borderColor: "var(--mp-border)" }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13.5px] font-semibold"
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderBottom: "1px solid var(--mp-border)",
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-[11px]"
                      style={{
                        backgroundColor: "var(--mp-warning-soft)",
                        color: "var(--mp-warning)",
                      }}
                    >
                      非对阵 · 成绩排位
                    </span>
                    <span>{rankingStage.name} · 班级均分排位榜</span>
                  </div>
                  <span className="text-[11.5px] font-normal" style={{ color: "var(--mp-text-muted)" }}>
                    全员参加、按班级平均分直接排名（同步采集下一阶段分档基线，无胜负与积分）
                  </span>
                </div>
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--mp-border)", color: "var(--mp-text-muted)" }}>
                      <th className="px-3.5 py-2 font-medium">排名</th>
                      <th className="px-3.5 py-2 font-medium">班级</th>
                      <th className="px-3.5 py-2 font-medium">实测 / 全班人数</th>
                      <th className="px-3.5 py-2 font-medium">班级平均分</th>
                      <th className="px-3.5 py-2 font-medium">班内最高</th>
                      <th className="px-3.5 py-2 font-medium">基线采集状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankingBoard.map((r, idx) => (
                      <tr
                        key={r.teamId}
                        className="border-b last:border-b-0"
                        style={{ borderColor: "var(--mp-border)" }}
                      >
                        <td className="px-3.5 py-2 font-semibold">
                          {r.finished ? idx + 1 : "—"}
                          {r.finished &&
                            rankingStage &&
                            idx < rankingStage.advanceCountPerGroup && (
                              <span
                                className="ml-1.5 rounded px-1.5 py-0.5 text-[10px]"
                                style={{
                                  backgroundColor: "var(--mp-success-soft)",
                                  color: "var(--mp-success)",
                                }}
                              >
                                晋级淘汰赛
                              </span>
                            )}
                        </td>
                        <td className="px-3.5 py-2 font-semibold">{r.teamName}</td>
                        <td className="px-3.5 py-2">
                          {r.testedCount} / {r.totalStudents} 人
                        </td>
                        <td className="px-3.5 py-2 font-mono font-bold" style={{ color: "var(--mp-primary)" }}>
                          {r.avgScore > 0 ? `${r.avgScore} 次` : "待测试"}
                        </td>
                        <td className="px-3.5 py-2 font-mono">
                          {r.bestIndividualScore > 0 ? `${r.bestIndividualScore} 次` : "—"}
                        </td>
                        <td className="px-3.5 py-2">
                          <span
                            className="rounded px-2 py-0.5 text-[11px]"
                            style={
                              r.baselineReady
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
                            {r.baselineReady ? "已写入基线档案" : "待完赛确认"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {hasRoundRobinStage && (
              <div className="space-y-2.5">
                {rankingStage && (
                  <div className="text-[13px] font-semibold" style={{ color: "var(--mp-text-secondary)" }}>
                    循环赛积分榜（胜平负与净胜均分）
                  </div>
                )}
                <div className="grid gap-4 lg:grid-cols-2">
                  {groupNames.map((grp) => {
                    const rows = standings.filter((r) => r.groupLabel === grp);
                    return (
                      <div
                        key={grp}
                        className="rounded-xl border overflow-hidden"
                        style={{ borderColor: "var(--mp-border)" }}
                      >
                        <div
                          className="flex items-center justify-between px-4 py-2.5 text-[13.5px] font-semibold"
                          style={{
                            backgroundColor: "var(--mp-card-subtle)",
                            borderBottom: "1px solid var(--mp-border)",
                          }}
                        >
                          <span>{grp} 积分榜</span>
                          <span className="text-[11.5px] font-normal" style={{ color: "var(--mp-text-muted)" }}>
                            胜3 平1 负0 · 同分比净胜均分
                          </span>
                        </div>
                        <table className="w-full border-collapse text-left text-[12.5px]">
                          <thead>
                            <tr style={{ borderBottom: "1px solid var(--mp-border)", color: "var(--mp-text-muted)" }}>
                              <th className="px-3 py-2 font-medium">排名</th>
                              <th className="px-3 py-2 font-medium">班级</th>
                              <th className="px-3 py-2 font-medium">赛</th>
                              <th className="px-3 py-2 font-medium">胜/平/负</th>
                              <th className="px-3 py-2 font-medium">场均次</th>
                              <th className="px-3 py-2 font-medium">净胜均分</th>
                              <th className="px-3 py-2 font-medium">积分</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((r, idx) => (
                              <tr
                                key={r.teamId}
                                className="border-b last:border-b-0"
                                style={{ borderColor: "var(--mp-border)" }}
                              >
                                <td className="px-3 py-2 font-semibold">
                                  {idx + 1}
                                  {r.qualified && (
                                    <span
                                      className="ml-1.5 rounded px-1.5 py-0.5 text-[10px]"
                                      style={{
                                        backgroundColor: "var(--mp-success-soft)",
                                        color: "var(--mp-success)",
                                      }}
                                    >
                                      出线
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-semibold">{r.teamName}</td>
                                <td className="px-3 py-2">{r.played}</td>
                                <td className="px-3 py-2">
                                  {r.won}/{r.draw}/{r.lost}
                                </td>
                                <td className="px-3 py-2 font-mono">{r.avgFor}</td>
                                <td
                                  className="px-3 py-2 font-mono"
                                  style={{
                                    color:
                                      r.avgDiff >= 0 ? "var(--mp-success)" : "var(--mp-danger)",
                                  }}
                                >
                                  {r.avgDiff > 0 ? `+${r.avgDiff}` : r.avgDiff}
                                </td>
                                <td className="px-3 py-2 font-bold" style={{ color: "var(--mp-primary)" }}>
                                  {r.points}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 淘汰赛对阵图 */}
            {koMatches.length > 0 && (
              <div className="mp-subtle-panel space-y-3 p-4">
                <div className="flex items-center gap-2 text-[14px] font-semibold">
                  <Trophy className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
                  <span>{koStage?.name ?? "第二阶段：四强交叉淘汰赛"} · 对阵图</span>
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                  {koMatches.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border p-3 text-[12.5px]"
                      style={{
                        backgroundColor: "var(--mp-card-bg)",
                        borderColor: "var(--mp-border)",
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                        <span>{m.roundLabel}</span>
                        <span>#{m.matchNo}</span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{resolveKoLabel(m.homePlaceholder, m.homeTeamId)}</span>
                          <span className="font-mono">{m.homeFinalScore ?? "—"}</span>
                        </div>
                        <div className="flex items-center justify-between font-semibold">
                          <span>{resolveKoLabel(m.awayPlaceholder, m.awayTeamId)}</span>
                          <span className="font-mono">{m.awayFinalScore ?? "—"}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: 赛程进度 */}
        {tab === "progress" && (
          <div className="space-y-4">
            <div className="mp-subtle-panel space-y-2 p-4">
              <div className="flex items-center justify-between text-[13px] font-semibold">
                <span>本组别总体完赛进度</span>
                <span>
                  已完成 {finishedMatches.length} / {unitMatches.length} 场（{progressPct}%）
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--mp-card-bg)" }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${progressPct}%`, backgroundColor: "var(--mp-primary)" }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {finishedMatches.map((m) => {
                const isRanking = m.matchKind === "RANKING_TEST";
                const h = m.homeTeamId ? teamMap.get(m.homeTeamId)?.name : "";
                const a = m.awayTeamId ? teamMap.get(m.awayTeamId)?.name : "";
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-[12.5px]"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4" style={{ color: "var(--mp-success)" }} />
                      <span style={{ color: "var(--mp-text-muted)" }}>
                        #{m.matchNo} · {m.roundLabel}
                      </span>
                      <span className="font-semibold">
                        {isRanking
                          ? `${h} 全员普测均分 ${m.homeFinalScore} 次`
                          : `${h} ${m.homeFinalScore} : ${m.awayFinalScore} ${a}`}
                      </span>
                    </div>
                    <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                      更新于 {m.updatedAt}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: 个人与综合统计 */}
        {tab === "stats" && (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* 个人达人榜 */}
            <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--mp-border)" }}>
              <div
                className="flex items-center gap-2 px-4 py-2.5 text-[13.5px] font-semibold"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderBottom: "1px solid var(--mp-border)",
                }}
              >
                <Trophy className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
                <span>个人 1 分钟跳绳达人榜（Top 10）</span>
              </div>
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--mp-border)", color: "var(--mp-text-muted)" }}>
                    <th className="px-3 py-2 font-medium">排名</th>
                    <th className="px-3 py-2 font-medium">姓名</th>
                    <th className="px-3 py-2 font-medium">班级</th>
                    <th className="px-3 py-2 font-medium">单场最高</th>
                    <th className="px-3 py-2 font-medium">场均次</th>
                  </tr>
                </thead>
                <tbody>
                  {personalBoard.slice(0, 10).map((p, idx) => (
                    <tr
                      key={p.studentId}
                      className="border-b last:border-b-0"
                      style={{ borderColor: "var(--mp-border)" }}
                    >
                      <td className="px-3 py-2 font-semibold">{idx + 1}</td>
                      <td className="px-3 py-2 font-semibold">
                        {p.studentName}{" "}
                        <span className="text-[11px] font-normal opacity-60">
                          ({p.gender === "M" ? "男" : "女"})
                        </span>
                      </td>
                      <td className="px-3 py-2">{p.teamName}</td>
                      <td className="px-3 py-2 font-mono font-bold" style={{ color: "var(--mp-primary)" }}>
                        {p.bestScore} 次
                      </td>
                      <td className="px-3 py-2 font-mono">{p.avgScore} 次</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 班级综合实力统计 */}
            <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--mp-border)" }}>
              <div
                className="flex items-center gap-2 px-4 py-2.5 text-[13.5px] font-semibold"
                style={{
                  backgroundColor: "var(--mp-card-subtle)",
                  borderBottom: "1px solid var(--mp-border)",
                }}
              >
                <BarChart3 className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
                <span>班级综合成绩统计</span>
              </div>
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--mp-border)", color: "var(--mp-text-muted)" }}>
                    <th className="px-3 py-2 font-medium">班级</th>
                    <th className="px-3 py-2 font-medium">已赛/胜场</th>
                    <th className="px-3 py-2 font-medium">最佳单场均分</th>
                    <th className="px-3 py-2 font-medium">综合场均</th>
                    <th className="px-3 py-2 font-medium">累计跳绳总数</th>
                  </tr>
                </thead>
                <tbody>
                  {classStats.map((c) => (
                    <tr
                      key={c.teamId}
                      className="border-b last:border-b-0"
                      style={{ borderColor: "var(--mp-border)" }}
                    >
                      <td className="px-3 py-2 font-semibold">{c.teamName}</td>
                      <td className="px-3 py-2">
                        {c.played} 场 / {c.won} 胜
                      </td>
                      <td className="px-3 py-2 font-mono">{c.bestAvg} 次</td>
                      <td className="px-3 py-2 font-mono font-semibold" style={{ color: "var(--mp-primary)" }}>
                        {c.overallAvg} 次
                      </td>
                      <td className="px-3 py-2 font-mono">{c.totalRopeCount} 次</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
