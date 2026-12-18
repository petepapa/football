import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  MoreHorizontal,
  Radio,
  RotateCcw,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { TournamentContextBar } from "../components/TournamentContextBar";
import { GENDER_LABEL, getSportLibraryItemById } from "../sportLibraryStore";
import {
  getFitnessTournamentById,
  useActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";
import {
  clearMatchScores,
  computeTeamMatchScore,
  finishMatch,
  setMatchForfeit,
  simulateSmartRopeImport,
  updateMatchPlayerScore,
  useWorkflowData,
} from "../workflowStore";

export function FitnessScoreEntryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];
  const [selectedUnitId, setSelectedUnitId] = React.useState("");
  const [queueFilter, setQueueFilter] = React.useState<"pending" | "finished" | "all">("pending");
  const [selectedMatchId, setSelectedMatchId] = React.useState("");
  const [actionMenuOpen, setActionMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!tournament || tournament.competitionUnits.length === 0) {
      setSelectedUnitId("");
      return;
    }
    if (!tournament.competitionUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(tournament.competitionUnits[0].id);
    }
  }, [tournament, selectedUnitId]);

  const urlMatchId = searchParams.get("matchId");
  React.useEffect(() => {
    if (urlMatchId) {
      setSelectedMatchId(urlMatchId);
      setQueueFilter("all");
    }
  }, [urlMatchId]);

  const unitMatches = React.useMemo(
    () =>
      workflow.matches.filter(
        (m) =>
          m.unitId === selectedUnitId &&
          ((m.matchKind === "RANKING_TEST" && Boolean(m.homeTeamId)) ||
            Boolean(m.homeTeamId && m.awayTeamId))
      ),
    [workflow.matches, selectedUnitId]
  );

  const visibleMatches = React.useMemo(() => {
    if (queueFilter === "pending") return unitMatches.filter((m) => m.status !== "finished");
    if (queueFilter === "finished") return unitMatches.filter((m) => m.status === "finished");
    return unitMatches;
  }, [unitMatches, queueFilter]);

  React.useEffect(() => {
    if (visibleMatches.length === 0) {
      if (!urlMatchId) setSelectedMatchId("");
      return;
    }
    if (!visibleMatches.some((m) => m.id === selectedMatchId)) {
      setSelectedMatchId(visibleMatches[0].id);
    }
  }, [visibleMatches, selectedMatchId, urlMatchId]);

  if (!tournament) {
    return <TournamentContextBar currentStep="score-entry" />;
  }

  const currentUnit = tournament.competitionUnits.find((u) => u.id === selectedUnitId);
  const lib = currentUnit ? getSportLibraryItemById(currentUnit.sportItemId) : undefined;
  const aggMethod =
    currentUnit?.ruleOverride?.aggregateMethod ?? lib?.rules.metric?.aggregateMethod ?? "AVG";
  const unitLabel = lib?.rules.metric?.unit ?? "次";

  const teamMap = new Map(workflow.teams.map((t) => [t.id, t]));
  const venueMap = new Map(workflow.venues.map((v) => [v.id, v]));
  const slotMap = new Map(workflow.slots.map((s) => [s.id, s]));

  const currentMatch =
    unitMatches.find((m) => m.id === selectedMatchId) ?? visibleMatches[0];

  const homeTeam = currentMatch?.homeTeamId
    ? teamMap.get(currentMatch.homeTeamId)
    : undefined;
  const awayTeam = currentMatch?.awayTeamId
    ? teamMap.get(currentMatch.awayTeamId)
    : undefined;

  const homeLiveScore = currentMatch
    ? computeTeamMatchScore(currentMatch.homeScores, aggMethod)
    : 0;
  const awayLiveScore = currentMatch
    ? computeTeamMatchScore(currentMatch.awayScores, aggMethod)
    : 0;

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="score-entry" />

      <section className="mp-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[13px] font-semibold">当前组别项目：</span>
          <select
            value={selectedUnitId}
            onChange={(e) => setSelectedUnitId(e.target.value)}
            className="rounded-lg border px-3 py-1.5 text-[13px] font-medium"
            style={{
              backgroundColor: "var(--mp-card-bg)",
              borderColor: "var(--mp-border-strong)",
              color: "var(--mp-text)",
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
          <span
            className="rounded px-2 py-0.5 text-[11.5px]"
            style={{ backgroundColor: "var(--mp-primary-soft)", color: "var(--mp-primary)" }}
          >
            对阵判定口径：{aggMethod === "AVG" ? "全员平均分" : "全员总分累加"}（{unitLabel}）
          </span>
        </div>

        <button
          type="button"
          onClick={() =>
            navigate(`/fitness/page/standings?tournamentId=${encodeURIComponent(tournament.id)}`)
          }
          className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px]"
        >
          <span>查看最新积分与榜单</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* 左右分栏：左侧场次队列 + 右侧对阵录分工作台 */}
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        {/* 左侧场次队列 */}
        <section className="mp-card space-y-3 p-4">
          <div className="flex gap-1 rounded-lg border p-0.5 text-[12px]" style={{ borderColor: "var(--mp-border)" }}>
            {(
              [
                { id: "pending", label: "待录分" },
                { id: "finished", label: "已完赛" },
                { id: "all", label: "全部" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQueueFilter(f.id)}
                className="flex-1 rounded-md py-1 font-medium"
                style={
                  queueFilter === f.id
                    ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                    : { color: "var(--mp-text-secondary)" }
                }
              >
                {f.label}
              </button>
            ))}
          </div>

          {visibleMatches.length === 0 ? (
            <div
              className="rounded-lg border border-dashed p-6 text-center text-[12.5px]"
              style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
            >
              该筛选下暂无场次
            </div>
          ) : (
            <div className="space-y-2">
              {visibleMatches.map((m) => {
                const active = currentMatch?.id === m.id;
                const isRanking = m.matchKind === "RANKING_TEST";
                const h = m.homeTeamId ? teamMap.get(m.homeTeamId)?.shortName ?? "主队" : "待定";
                const a = m.awayTeamId ? teamMap.get(m.awayTeamId)?.shortName ?? "客队" : "待定";
                const v = m.venueId ? venueMap.get(m.venueId)?.name : "待定场地";
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedMatchId(m.id);
                      setActionMenuOpen(false);
                    }}
                    className="w-full rounded-xl border p-3 text-left transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: "var(--mp-primary-soft)",
                            borderColor: "var(--mp-primary)",
                          }
                        : {
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                          }
                    }
                  >
                    <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      <span>
                        #{m.matchNo} · {isRanking ? "普测排位" : m.roundLabel}
                      </span>
                      <span
                        style={{
                          color:
                            m.status === "finished" ? "var(--mp-success)" : "var(--mp-primary)",
                        }}
                      >
                        {m.status === "finished" ? "已完赛" : "待录分"}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[13.5px] font-semibold">
                      <span>
                        {isRanking
                          ? `${teamMap.get(m.homeTeamId ?? "")?.name ?? h}（全员 ${m.homeScores.length} 人）`
                          : `${h} vs ${a}`}
                      </span>
                      {m.status === "finished" && (
                        <span className="font-mono text-[12px]">
                          {isRanking
                            ? `均分 ${m.homeFinalScore}`
                            : `${m.homeFinalScore} : ${m.awayFinalScore}`}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      {v}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 右侧执裁录分工作台 */}
        <section className="mp-card space-y-5 p-5">
          {!currentMatch ||
          !homeTeam ||
          (currentMatch.matchKind !== "RANKING_TEST" && !awayTeam) ? (
            <div
              className="flex min-h-[300px] items-center justify-center rounded-xl border border-dashed text-[13px]"
              style={{ borderColor: "var(--mp-border)", color: "var(--mp-text-muted)" }}
            >
              请在左侧选择一场测试或对阵记录进行成绩录入
            </div>
          ) : currentMatch.matchKind === "RANKING_TEST" ? (
            <>
              {/* 普测排位模式（非对阵，全班全员录入并沉淀基线） */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b pb-3.5"
                style={{ borderColor: "var(--mp-border)" }}
              >
                <div>
                  <div className="flex items-center gap-2 text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10.5px] font-semibold"
                      style={{
                        backgroundColor: "var(--mp-warning-soft)",
                        color: "var(--mp-warning)",
                      }}
                    >
                      全员普测排位 · 非对阵
                    </span>
                    <span>
                      场次 #{currentMatch.matchNo} ·{" "}
                      {currentMatch.venueId ? venueMap.get(currentMatch.venueId)?.name : "未分配场地"}
                    </span>
                  </div>
                  <h2 className="mt-0.5 text-[16px] font-semibold">
                    {homeTeam.name} · 全班普测成绩录入（共 {currentMatch.homeScores.length} 人）
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      simulateSmartRopeImport(currentMatch.id, aggMethod);
                      toast.success("已模拟智能跳绳回传全班实测成绩，请确认写入基线");
                    }}
                    className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
                  >
                    <Radio className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
                    <span>智能跳绳全班同步</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearMatchScores(currentMatch.id);
                      toast.info("已清空本班普测录入数据");
                    }}
                    className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>清空重录</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      finishMatch(currentMatch.id, aggMethod);
                      toast.success("已确认本班普测成绩并写入个人基线（可直接用于第 2 阶段分档点将）");
                    }}
                    className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {currentMatch.status === "finished"
                        ? "更新成绩并同步基线"
                        : "确认普测并写入基线"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="mp-subtle-panel flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                    本阶段无对手 PK，直接按全班实测{aggMethod === "AVG" ? "平均分" : "累计总分"}参与班级排位，并同步更新每名学生的基线档案。
                  </div>
                  <div className="mt-1 text-[12.5px]">
                    已录入{" "}
                    <strong>
                      {currentMatch.homeScores.filter((s) => typeof s.score === "number").length}
                    </strong>{" "}
                    / {currentMatch.homeScores.length} 人
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                    实时班级{aggMethod === "AVG" ? "平均分" : "总分"}
                  </div>
                  <div className="font-mono text-[28px] font-bold" style={{ color: "var(--mp-primary)" }}>
                    {homeLiveScore}
                    <span className="ml-1 text-[12px] font-normal">{unitLabel}</span>
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {currentMatch.homeScores.map((p) => (
                  <div
                    key={p.studentId}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderColor: "var(--mp-border)",
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-medium">{p.studentName}</span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10.5px]"
                        style={{
                          backgroundColor:
                            p.gender === "M" ? "var(--mp-primary-soft)" : "var(--mp-warning-soft)",
                          color: p.gender === "M" ? "var(--mp-primary)" : "var(--mp-warning)",
                        }}
                      >
                        {p.gender === "M" ? "男" : "女"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={400}
                        value={p.score ?? ""}
                        onChange={(e) => {
                          const raw = e.target.value;
                          updateMatchPlayerScore(
                            currentMatch.id,
                            "home",
                            p.studentId,
                            raw === "" ? null : Number(raw),
                            aggMethod
                          );
                        }}
                        placeholder="未录"
                        className="w-20 rounded-md border px-2 py-1 text-right font-mono text-[13px]"
                        style={{
                          backgroundColor: "var(--mp-card-bg)",
                          borderColor: "var(--mp-border)",
                          color: "var(--mp-text)",
                        }}
                      />
                      <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                        {unitLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* 两方对阵模式（分档点将 PK / 淘汰赛） */}
              {/* 顶部操作条 */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3.5" style={{ borderColor: "var(--mp-border)" }}>
                <div>
                  <div className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                    场次 #{currentMatch.matchNo} · {currentMatch.roundLabel} ·{" "}
                    {currentMatch.venueId ? venueMap.get(currentMatch.venueId)?.name : "未分配场地"}{" "}
                    {currentMatch.slotId ? `(${slotMap.get(currentMatch.slotId)?.startTime})` : ""}
                  </div>
                  <h2 className="mt-0.5 text-[16px] font-semibold">
                    {homeTeam.name} vs {awayTeam?.name}
                  </h2>
                </div>

                <div className="relative flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      simulateSmartRopeImport(currentMatch.id, aggMethod);
                      toast.success("已模拟智能跳绳设备回传两班成绩，请核对后点「确认完赛」");
                    }}
                    className="mp-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
                  >
                    <Radio className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
                    <span>智能跳绳一键回传</span>
                  </button>

                  {/* 弃权 / 重录下拉 */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setActionMenuOpen((v) => !v)}
                      className="mp-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px]"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                      <span>弃权/重录</span>
                    </button>
                    {actionMenuOpen && (
                      <div
                        className="mp-card absolute right-0 top-[calc(100%+4px)] z-30 w-40 p-1 text-[12.5px]"
                        style={{ boxShadow: "var(--mp-shadow-md)" }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMatchForfeit(currentMatch.id, "home", aggMethod);
                            setActionMenuOpen(false);
                            toast.info(`已标记「${homeTeam.name}」弃权，点完赛生效`);
                          }}
                          className="mp-nav-leaf w-full px-2.5 py-1.5 text-left"
                        >
                          {homeTeam.shortName} 弃权
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMatchForfeit(currentMatch.id, "away", aggMethod);
                            setActionMenuOpen(false);
                            toast.info(`已标记「${awayTeam?.name}」弃权，点完赛生效`);
                          }}
                          className="mp-nav-leaf w-full px-2.5 py-1.5 text-left"
                        >
                          {awayTeam?.shortName} 弃权
                        </button>
                        {currentMatch.forfeitSide && (
                          <button
                            type="button"
                            onClick={() => {
                              setMatchForfeit(currentMatch.id, null, aggMethod);
                              setActionMenuOpen(false);
                              toast.info("已取消弃权标记");
                            }}
                            className="mp-nav-leaf w-full px-2.5 py-1.5 text-left"
                          >
                            取消弃权标记
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            clearMatchScores(currentMatch.id);
                            setActionMenuOpen(false);
                            toast.info("已清空本场录入数据");
                          }}
                          className="mp-nav-leaf flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left"
                          style={{ color: "var(--mp-danger)" }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>清空重录</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      finishMatch(currentMatch.id, aggMethod);
                      toast.success("已确认完赛！积分榜与个人达人榜已实时刷新");
                    }}
                    className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{currentMatch.status === "finished" ? "更新完赛成绩" : "确认完赛"}</span>
                  </button>
                </div>
              </div>

              {/* 弃权顶部提示 */}
              {currentMatch.forfeitSide && (
                <div
                  className="rounded-lg border px-3.5 py-2 text-center text-[12.5px] font-medium"
                  style={{
                    backgroundColor: "var(--mp-warning-soft)",
                    borderColor: "var(--mp-warning-border)",
                    color: "var(--mp-warning)",
                  }}
                >
                  {currentMatch.forfeitSide === "home" ? homeTeam.name : awayTeam?.name} 弃权，保留已录入记录，按规则直接判定对手获胜
                </div>
              )}

              {/* 居中实时记分牌 */}
              <div className="mp-subtle-panel flex flex-wrap items-center justify-center gap-6 p-4 text-center">
                <div className="min-w-[140px]">
                  <div className="flex items-center justify-center gap-1.5 text-[14px] font-semibold">
                    <span>{homeTeam.name}</span>
                    {currentMatch.forfeitSide === "home" && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10.5px]"
                        style={{
                          backgroundColor: "var(--mp-warning-soft)",
                          color: "var(--mp-warning)",
                        }}
                      >
                        弃权
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[28px] font-bold font-mono" style={{ color: "var(--mp-primary)" }}>
                    {homeLiveScore}
                    <span className="ml-1 text-[12px] font-normal">{unitLabel}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[18px] font-bold opacity-40">VS</div>
                  <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                    {aggMethod === "AVG" ? "班均分对比" : "总次数对比"}
                  </div>
                </div>

                <div className="min-w-[140px]">
                  <div className="flex items-center justify-center gap-1.5 text-[14px] font-semibold">
                    <span>{awayTeam?.name ?? ""}</span>
                    {currentMatch.forfeitSide === "away" && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10.5px]"
                        style={{
                          backgroundColor: "var(--mp-warning-soft)",
                          color: "var(--mp-warning)",
                        }}
                      >
                        弃权
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[28px] font-bold font-mono" style={{ color: "var(--mp-primary)" }}>
                    {awayLiveScore}
                    <span className="ml-1 text-[12px] font-normal">{unitLabel}</span>
                  </div>
                </div>
              </div>

              {/* 左右两班队员逐人录分表 */}
              <div className="grid gap-4 md:grid-cols-2">
                {(
                  [
                    { side: "home" as const, team: homeTeam, scores: currentMatch.homeScores, live: homeLiveScore },
                    { side: "away" as const, team: awayTeam!, scores: currentMatch.awayScores, live: awayLiveScore },
                  ] as const
                ).map((panel) => (
                  <div
                    key={panel.side}
                    className="rounded-xl border p-3.5"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-[13.5px] font-semibold">{panel.team.name} 出战名单</span>
                      <span className="text-[12px] font-medium" style={{ color: "var(--mp-primary)" }}>
                        当前{aggMethod === "AVG" ? "均分" : "总分"}：{panel.live} {unitLabel}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {panel.scores.map((p) => (
                        <div
                          key={p.studentId}
                          className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                          style={{
                            backgroundColor: "var(--mp-card-subtle)",
                            borderColor: "var(--mp-border)",
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-medium">{p.studentName}</span>
                            <span
                              className="rounded px-1.5 py-0.5 text-[10.5px]"
                              style={{
                                backgroundColor:
                                  p.gender === "M" ? "var(--mp-primary-soft)" : "var(--mp-warning-soft)",
                                color: p.gender === "M" ? "var(--mp-primary)" : "var(--mp-warning)",
                              }}
                            >
                              {p.gender === "M" ? "男" : "女"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={400}
                              value={p.score ?? ""}
                              onChange={(e) => {
                                const raw = e.target.value;
                                updateMatchPlayerScore(
                                  currentMatch.id,
                                  panel.side,
                                  p.studentId,
                                  raw === "" ? null : Number(raw),
                                  aggMethod
                                );
                              }}
                              placeholder="未录"
                                className="w-20 rounded-md border px-2 py-1 text-right font-mono text-[13px]"
                                style={{
                                  backgroundColor: "var(--mp-card-bg)",
                                  borderColor: "var(--mp-border)",
                                  color: "var(--mp-text)",
                                }}
                            />
                            <span className="text-[12px]" style={{ color: "var(--mp-text-muted)" }}>
                              {unitLabel}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
