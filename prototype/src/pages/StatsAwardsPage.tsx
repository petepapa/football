import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  GitBranch,
  List,
  Network,
  ShieldAlert,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import { KnockoutBracketView } from "@/components/KnockoutBracketView";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { stages, type MatchItem } from "@/lib/data";
import {
  computeDisciplineCardStats,
  computeDisciplineMvps,
  computeDisciplineScorers,
  computeDisciplineTeamStats,
  computeKnockoutPodiumSlots,
  getMatchExecution,
  getMatchWinnerLoser,
  getMergedMatches,
  isMatchExecutable,
  isMatchToFinish,
  isPlaceholderTeamName,
  sortTeamStatsByMode,
  usePrototypeState,
  type TeamStatMode,
} from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";

interface StandingRow {
  team: string;
  played: number;
  win: number;
  draw: number;
  loss: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
}

function buildStandings(
  teams: string[],
  matches: MatchItem[],
  pointsRule: { win: number; draw: number; loss: number }
): StandingRow[] {
  const map = new Map<string, StandingRow>();
  teams.forEach((t) => {
    map.set(t, { team: t, played: 0, win: 0, draw: 0, loss: 0, gf: 0, ga: 0, gd: 0, pts: 0 });
  });

  matches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    if (rec.state !== "FINISHED") return;
    const hs = rec.homeScore ?? 0;
    const as = rec.awayScore ?? 0;
    const homeRow = map.get(m.home);
    const awayRow = map.get(m.away);
    if (!homeRow || !awayRow) return;

    homeRow.played += 1;
    awayRow.played += 1;
    homeRow.gf += hs;
    homeRow.ga += as;
    awayRow.gf += as;
    awayRow.ga += hs;
    homeRow.gd = homeRow.gf - homeRow.ga;
    awayRow.gd = awayRow.gf - awayRow.ga;

    if (hs > as) {
      homeRow.win += 1;
      homeRow.pts += pointsRule.win;
      awayRow.loss += 1;
      awayRow.pts += pointsRule.loss;
    } else if (hs < as) {
      awayRow.win += 1;
      awayRow.pts += pointsRule.win;
      homeRow.loss += 1;
      homeRow.pts += pointsRule.loss;
    } else {
      homeRow.draw += 1;
      awayRow.draw += 1;
      homeRow.pts += pointsRule.draw;
      awayRow.pts += pointsRule.draw;
    }
  });

  return Array.from(map.values()).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
}

export function StatsAwardsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { disciplines, entries } = usePrototypeState();

  const initialId = searchParams.get("discipline") || disciplines[0]?.id || "d1";
  const [disciplineId, setDisciplineId] = React.useState(initialId);

  React.useEffect(() => {
    const param = searchParams.get("discipline");
    if (param && disciplines.some((d) => d.id === param)) {
      setDisciplineId(param);
    }
  }, [disciplines, searchParams]);

  const currentDiscipline = disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];
  const dStages = React.useMemo(
    () =>
      stages
        .filter((s) => s.disciplineId === currentDiscipline.id)
        .sort((a, b) => a.seq - b.seq),
    [currentDiscipline.id]
  );
  const allMatchesWithByes = getMergedMatches().filter(
    (m) => m.disciplineId === currentDiscipline.id
  );
  const allMatches = allMatchesWithByes.filter((m) => m.status !== "locked");
  const finishedMatches = allMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED");

  const [activeStageId, setActiveStageId] = React.useState<string>("");

  // 切换设项时自动定位到“正在进行中”或“最新活跃”阶段
  React.useEffect(() => {
    const inProgress = dStages.find((st) => {
      const sm = allMatches.filter((m) => m.stageId === st.id);
      if (sm.length === 0) return false;
      const done = sm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
      return done > 0 && done < sm.length;
    });
    const latestActive = [...dStages].reverse().find((st) => {
      const sm = allMatches.filter((m) => m.stageId === st.id);
      return st.status !== "待生成" && sm.some(isMatchExecutable);
    });
    const fallback = [...dStages].reverse().find((st) => st.status !== "待生成") ?? dStages[0];
    setActiveStageId((inProgress ?? latestActive ?? fallback)?.id ?? "");
  }, [currentDiscipline.id, dStages]);

  const activeStage = dStages.find((s) => s.id === activeStageId) ?? dStages[0];
  const activeStageAllMatches = React.useMemo(
    () => (activeStage ? allMatchesWithByes.filter((m) => m.stageId === activeStage.id) : []),
    [activeStage, allMatchesWithByes]
  );
  const activeStageMatches = React.useMemo(
    () => activeStageAllMatches.filter((m) => m.status !== "locked"),
    [activeStageAllMatches]
  );

  const groupTables = React.useMemo(() => {
    if (!activeStage || activeStage.format !== "分组循环") return [];
    const groupNames = Array.from(new Set(activeStageMatches.map((m) => m.group ?? "A 组")));
    return groupNames.map((gName) => {
      const gm = activeStageMatches.filter((m) => (m.group ?? "A 组") === gName);
      const teams = Array.from(new Set(gm.flatMap((m) => [m.home, m.away]))).filter(Boolean);
      return {
        groupName: gName,
        finishedCount: gm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length,
        totalCount: gm.length,
        rows: buildStandings(teams, gm, currentDiscipline.rules.pointsRule),
      };
    });
  }, [activeStage, activeStageMatches, currentDiscipline.rules.pointsRule]);

  const roundRobinStandings = React.useMemo(() => {
    if (!activeStage || activeStage.format !== "循环赛") return [];
    const rrTeams = Array.from(new Set(activeStageMatches.flatMap((m) => [m.home, m.away]))).filter(
      (t) => Boolean(t) && !isPlaceholderTeamName(t)
    );
    return buildStandings(rrTeams, activeStageMatches, currentDiscipline.rules.pointsRule);
  }, [activeStage, activeStageMatches, currentDiscipline.rules.pointsRule]);

  const knockoutPodiumSlots = React.useMemo(
    () =>
      activeStage?.format === "淘汰赛"
        ? computeKnockoutPodiumSlots(activeStageAllMatches)
        : [],
    [activeStage, activeStageAllMatches]
  );

  // 实时派生射手榜（含点球/任意球亮点 & 三级排序）、红黄牌推演停赛预警、MVP 榜
  const scorers = React.useMemo(
    () => computeDisciplineScorers(currentDiscipline.id, allMatches),
    [currentDiscipline.id, allMatches]
  );
  const cardStats = React.useMemo(
    () => computeDisciplineCardStats(currentDiscipline.id, allMatches),
    [currentDiscipline.id, allMatches]
  );
  const mvps = React.useMemo(
    () => computeDisciplineMvps(currentDiscipline.id, allMatches),
    [currentDiscipline.id, allMatches]
  );

  // 动态计算分组循环 / 非末阶段循环赛每组晋级名额
  const groupAdvanceTop = React.useMemo(() => {
    if (!activeStage || activeStage.format !== "分组循环" || activeStage.isLast) return undefined;
    const totalAdv = activeStage.advanceTeams ?? 4;
    return Math.max(1, Math.round(totalAdv / Math.max(1, groupTables.length)));
  }, [activeStage, groupTables.length]);
  const roundRobinAdvanceTop = React.useMemo(() => {
    if (!activeStage || activeStage.format !== "循环赛" || activeStage.isLast) return undefined;
    return activeStage.advanceTeams;
  }, [activeStage]);

  const handleDisciplineChange = (id: string) => {
    setDisciplineId(id);
    setSearchParams({ discipline: id });
  };

  const renderStandingsTable = (
    rows: StandingRow[],
    options?: { advanceTop?: number; allFinished?: boolean }
  ) => {
    const advanceTop = options?.advanceTop;
    const allFinished = options?.allFinished ?? false;
    return (
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/20">
            <TableHead className="w-[60px] pl-4">名次</TableHead>
            <TableHead>参赛队</TableHead>
            <TableHead className="text-center">赛</TableHead>
            <TableHead className="text-center">胜/平/负</TableHead>
            <TableHead className="text-center">进/失</TableHead>
            <TableHead className="text-center">净胜</TableHead>
            <TableHead className={advanceTop ? "text-center" : "text-right"}>积分</TableHead>
            {advanceTop !== undefined && <TableHead className="w-[96px] text-right">出线状态</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, idx) => {
            const inAdvance = advanceTop !== undefined && idx < advanceTop;
            return (
              <TableRow
                key={row.team}
                className={cn(inAdvance && "bg-primary/[0.03] hover:bg-primary/[0.06]")}
              >
                <TableCell className="relative pl-4 font-mono font-semibold">
                  {inAdvance && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-primary"
                    />
                  )}
                  <span className={cn(inAdvance ? "text-primary" : "text-muted-foreground")}>
                    {idx + 1}
                  </span>
                </TableCell>
                <TableCell className="font-medium text-foreground">{row.team}</TableCell>
                <TableCell className="text-center font-mono">{row.played}</TableCell>
                <TableCell className="text-center font-mono text-muted-foreground">
                  {row.win}/{row.draw}/{row.loss}
                </TableCell>
                <TableCell className="text-center font-mono text-muted-foreground">
                  {row.gf}/{row.ga}
                </TableCell>
                <TableCell className="text-center font-mono">
                  {row.gd > 0 ? `+${row.gd}` : row.gd}
                </TableCell>
                <TableCell className={cn("font-mono font-bold", advanceTop ? "text-center" : "text-right")}>
                  {row.pts}
                </TableCell>
                {advanceTop !== undefined && (
                  <TableCell className="text-right">
                    {inAdvance ? (
                      <Badge variant="success">{allFinished ? "已晋级" : "晋级区"}</Badge>
                    ) : (
                      <span className="text-[12px] text-muted-foreground/60">—</span>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    );
  };

  const [statsTab, setStatsTab] = React.useState<"race" | "players" | "team_discipline">("race");
  const [roundRobinView, setRoundRobinView] = React.useState<"standings" | "rounds">("standings");
  const [knockoutView, setKnockoutView] = React.useState<"tree" | "list">("tree");
  const [roundGroupFilter, setRoundGroupFilter] = React.useState<string>("all");
  const [stageRoundFilter, setStageRoundFilter] = React.useState<string>("all");
  const [teamStatMode, setTeamStatMode] = React.useState<TeamStatMode>("attack");
  const [expandScorers, setExpandScorers] = React.useState(false);
  const [expandMvps, setExpandMvps] = React.useState(false);
  const [expandCards, setExpandCards] = React.useState(false);

  React.useEffect(() => {
    setRoundGroupFilter("all");
    setStageRoundFilter("all");
  }, [activeStageId, currentDiscipline.id]);

  React.useEffect(() => {
    setExpandScorers(false);
    setExpandMvps(false);
    setExpandCards(false);
  }, [currentDiscipline.id]);

  const getRankBadgeClass = (rank: number) => {
    if (rank === 1) {
      return "border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300";
    }
    if (rank === 2) {
      return "border border-primary/30 bg-primary/10 text-primary";
    }
    if (rank === 3) {
      return "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300";
    }
    return "bg-muted text-muted-foreground";
  };

  const renderStageRoundTables = (
    matches: MatchItem[],
    options?: {
      groupOptions?: string[];
      showGroup?: boolean;
      emptyText?: string;
      minRoundsForFilter?: number;
      minMatchesForFilter?: number;
    }
  ) => {
    if (matches.length === 0) {
      return (
        <div className="rounded-lg border border-dashed py-8 text-center text-[12px] text-muted-foreground">
          {options?.emptyText ?? "本阶段暂无已生成场次"}
        </div>
      );
    }

    const groupOptions = options?.groupOptions ?? [];
    const hasGroups = groupOptions.length > 1;
    const activeGroup =
      hasGroups && roundGroupFilter !== "all" && groupOptions.includes(roundGroupFilter)
        ? roundGroupFilter
        : "all";

    const groupFilteredMatches =
      hasGroups && activeGroup !== "all"
        ? matches.filter((m) => (m.group ?? "A 组") === activeGroup)
        : matches;

    const roundBuckets: { round: string; matches: MatchItem[] }[] = [];
    groupFilteredMatches.forEach((m) => {
      const key = m.round || "第 1 轮";
      let bucket = roundBuckets.find((g) => g.round === key);
      if (!bucket) {
        bucket = { round: key, matches: [] };
        roundBuckets.push(bucket);
      }
      bucket.matches.push(m);
    });

    const activeRound =
      stageRoundFilter !== "all" && roundBuckets.some((r) => r.round === stageRoundFilter)
        ? stageRoundFilter
        : "all";

    const currentRoundLabel = roundBuckets.find((grp) =>
      grp.matches.some(
        (m) => m.status !== "locked" && getMatchExecution(m.id).state !== "FINISHED"
      )
    )?.round;

    const showRoundPills =
      roundBuckets.length >= (options?.minRoundsForFilter ?? 4) &&
      matches.length >= (options?.minMatchesForFilter ?? 8);
    const showFilterBar = hasGroups || showRoundPills;

    const visibleRounds =
      activeRound === "all"
        ? roundBuckets
        : roundBuckets.filter((grp) => grp.round === activeRound);

    return (
      <div className="grid gap-3">
        {showFilterBar && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasGroups ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {["all", ...groupOptions].map((opt) => {
                  const selected = opt === activeGroup;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setRoundGroupFilter(opt);
                        setStageRoundFilter("all");
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition",
                        selected
                          ? "border-primary/40 bg-primary/10 font-semibold text-primary"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt === "all" ? "全部组" : opt}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span />
            )}

            {showRoundPills && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStageRoundFilter("all")}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition",
                    activeRound === "all"
                      ? "border-primary/40 bg-primary/10 font-semibold text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  全部
                </button>
                {roundBuckets.map((grp) => {
                  const selected = activeRound === grp.round;
                  const isOngoing = grp.round === currentRoundLabel;
                  return (
                    <button
                      key={grp.round}
                      type="button"
                      onClick={() => setStageRoundFilter(grp.round)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition",
                        selected
                          ? "border-primary/40 bg-primary/10 font-semibold text-primary"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{grp.round}</span>
                      {isOngoing && (
                        <span
                          title="当前进行轮"
                          className="h-1.5 w-1.5 rounded-full bg-primary"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {visibleRounds.map((grp) => {
          const finishedCount = grp.matches.filter(
            (m) => getMatchExecution(m.id).state === "FINISHED"
          ).length;
          return (
            <div key={grp.round} className="overflow-hidden rounded-lg border">
              <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2 text-[12px]">
                <span className="font-semibold text-foreground">
                  {hasGroups && activeGroup !== "all" ? `${activeGroup} · ${grp.round}` : grp.round}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  已完赛 {finishedCount}/{grp.matches.length} 场
                </span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/15 text-[11px]">
                    <TableHead className={options?.showGroup ? "w-[118px]" : "w-[68px]"}>场次</TableHead>
                    <TableHead className="w-[180px]">时间与场地</TableHead>
                    <TableHead className="text-right">主队</TableHead>
                    <TableHead className="w-[136px] text-center">比分 / 状态</TableHead>
                    <TableHead>客队</TableHead>
                    <TableHead className="w-[220px]">本场焦点</TableHead>
                    <TableHead className="w-[96px] text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grp.matches.map((m) => {
                    const rec = getMatchExecution(m.id);
                    const done = rec.state === "FINISHED";
                    const toFinish = !done && isMatchToFinish(rec);
                    const lockedBye = m.status === "locked" || m.away === "轮空";
                    const executable = isMatchExecutable(m);
                    const { winner } = done ? getMatchWinnerLoser(m, rec) : {};
                    const matchYellow = rec.events.filter((e) => e.type === "yellow").length;
                    const matchRed = rec.events.filter((e) => e.type === "red").length;
                    const mvpText = rec.mvp
                      ? rec.mvp.includes(" · ")
                        ? rec.mvp.split(" · ").slice(1).join(" · ")
                        : rec.mvp
                      : undefined;

                    return (
                      <TableRow
                        key={m.id}
                        onClick={() => {
                          if (!lockedBye && (executable || done || toFinish)) {
                            navigate(`/football/matches/${m.id}`);
                          }
                        }}
                        className={cn(
                          "text-[12.5px]",
                          !lockedBye && (executable || done || toFinish)
                            ? "cursor-pointer hover:bg-muted/30"
                            : ""
                        )}
                      >
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {options?.showGroup && m.group && (
                              <Badge variant="muted" className="text-[10px]">
                                {m.group}
                              </Badge>
                            )}
                            <Badge variant="outline" className="font-mono text-[10.5px]">
                              场{m.code}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-[11.5px] text-muted-foreground tabular-nums">
                          {lockedBye
                            ? "—"
                            : m.date
                              ? `${m.date} ${m.time ?? ""}${m.venue ? ` · ${m.venue}` : ""}`.trim()
                              : "待排期"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className={cn(
                                done && winner === m.home
                                  ? "font-bold text-primary"
                                  : !executable && !lockedBye
                                    ? "text-muted-foreground"
                                    : "font-medium"
                              )}
                            >
                              {m.home}
                            </span>
                            {!lockedBye && (
                              <TeamSideBadge side="home" matchId={m.id} size="xs" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {lockedBye ? (
                            <Badge variant="muted">轮空晋级</Badge>
                          ) : done ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="font-mono text-[14px] font-bold tabular-nums text-foreground">
                                {rec.homeScore} : {rec.awayScore}
                              </span>
                              {rec.penaltyHome !== undefined && (
                                <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                                  点球 {rec.penaltyHome}:{rec.penaltyAway}
                                </span>
                              )}
                            </div>
                          ) : toFinish ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="font-mono text-[13.5px] font-bold tabular-nums text-amber-600 dark:text-amber-400">
                                {rec.homeScore ?? 0} : {rec.awayScore ?? 0}
                              </span>
                              <Badge variant="warning" className="mt-0.5 text-[9.5px]">
                                待完赛
                              </Badge>
                            </div>
                          ) : (
                            <Badge variant={executable ? "muted" : "warning"}>
                              {executable ? "未开赛" : "待定对阵"}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="inline-flex items-center gap-1.5">
                            {m.away !== "轮空" && (
                              <TeamSideBadge side="away" matchId={m.id} size="xs" />
                            )}
                            <span
                              className={cn(
                                done && winner === m.away
                                  ? "font-bold text-primary"
                                  : m.away === "轮空" || (!executable && !lockedBye)
                                    ? "text-muted-foreground"
                                    : "font-medium"
                              )}
                            >
                              {m.away}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {lockedBye ? (
                            <span className="text-[11px] text-muted-foreground">
                              直接晋级下一轮
                            </span>
                          ) : done ? (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              {mvpText ? (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                  <Star className="h-2.5 w-2.5 fill-current" />
                                  {mvpText}
                                </span>
                              ) : null}
                              {matchRed > 0 && (
                                <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                                  {matchRed}红
                                </Badge>
                              )}
                              {matchYellow > 0 && (
                                <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                                  {matchYellow}黄
                                </Badge>
                              )}
                              {!mvpText && matchRed === 0 && matchYellow === 0 && (
                                <span className="text-muted-foreground">已完赛归档</span>
                              )}
                            </div>
                          ) : toFinish ? (
                            <span className="text-[11px] text-amber-600 dark:text-amber-400">
                              已有实时数据 · 待确认完赛
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              {executable ? "待现场执裁或录分" : "待上游对阵落位"}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {!lockedBye && (executable || done || toFinish) ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-[11.5px] text-primary"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/football/matches/${m.id}`);
                              }}
                            >
                              {done ? "战报" : toFinish ? "继续" : "录分"}
                              <ArrowRight className="ml-1 h-3 w-3" />
                            </Button>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          );
        })}
      </div>
    );
  };

  const pts = currentDiscipline.rules.pointsRule;
  const susp = currentDiscipline.rules.suspensionRule;
  const dEntriesCount = entries.filter((e) => e.disciplineId === currentDiscipline.id).length;

  const teamStats = React.useMemo(
    () => computeDisciplineTeamStats(currentDiscipline.id, allMatches),
    [currentDiscipline.id, allMatches]
  );
  const sortedTeamStats = React.useMemo(
    () => sortTeamStatsByMode(teamStats.rows, teamStatMode),
    [teamStats.rows, teamStatMode]
  );

  return (
    <div className="grid gap-5">
      <DisciplineSwitcher
        value={currentDiscipline.id}
        onChange={handleDisciplineChange}
        hint="赛中实时统计，录完一场即更新积分榜、射手榜与下场停赛预警"
        badgeFor={(id) => {
          const dm = getMergedMatches().filter((m) => m.disciplineId === id && m.status !== "locked");
          const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
          return {
            text: `${df}/${dm.length} 完赛`,
            tone: dm.length > 0 && df === dm.length ? "success" : df > 0 ? "warning" : "muted",
          };
        }}
        rightExtra={
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => navigate(`/football/awards?discipline=${currentDiscipline.id}`)}
          >
            <Award className="h-3.5 w-3.5 text-primary" />
            前往表彰发布
            <ArrowRight className="h-3 w-3" />
          </Button>
        }
      />

      {/* 设项下 3 个主分栏：赛况 | 球员榜 | 统计（通栏底线主导航，建立清晰一级层级） */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border">
        <div className="flex items-center gap-1">
          {[
            {
              id: "race" as const,
              label: "赛况",
              icon: Trophy,
              meta: `${finishedMatches.length}/${allMatches.length} 场`,
              alert: false,
            },
            {
              id: "players" as const,
              label: "球员榜",
              icon: Users,
              meta: `${scorers.length} 射手`,
              alert: false,
            },
            {
              id: "team_discipline" as const,
              label: "统计",
              icon: BarChart3,
              meta:
                cardStats.items.filter((c) => c.suspended).length > 0
                  ? `${cardStats.items.filter((c) => c.suspended).length} 人停赛`
                  : `${dEntriesCount} 队`,
              alert: cardStats.items.filter((c) => c.suspended).length > 0,
            },
          ].map((tab) => {
            const active = statsTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatsTab(tab.id)}
                className={cn(
                  "relative inline-flex items-center gap-2 px-5 py-3 text-[15px] transition-colors",
                  active
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-primary" : "text-muted-foreground/80"
                  )}
                />
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11.5px] font-medium tabular-nums",
                    tab.alert
                      ? "bg-destructive/10 text-destructive"
                      : active
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {tab.meta}
                </span>
                {active && (
                  <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-t-full bg-primary" />
                )}
              </button>
            );
          })}
        </div>

        <span className="pb-3 text-[12px] text-muted-foreground">
          {statsTab === "race" && "分阶段查看积分榜、晋级对阵树与轮次赛程"}
          {statsTab === "players" && "全设项个人射手榜与全场 MVP 榜并列展示"}
          {statsTab === "team_discipline" && "停赛名单警示、历史红黄牌记录与球队攻防纪律榜"}
        </span>
      </div>

      {/* 分栏 1：赛况（仅 1 阶段隐藏阶段条；≥4 阶段横向滚动；循环支持积分榜/轮次，淘汰支持对阵图/轮次） */}
      {statsTab === "race" && (
        <div className="grid gap-4">
          {dStages.length >= 2 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
              {dStages.map((st) => {
                const stMatches = allMatches.filter((m) => m.stageId === st.id);
                const stDone = stMatches.filter(
                  (m) => getMatchExecution(m.id).state === "FINISHED"
                ).length;
                const isActive = st.id === activeStage?.id;
                const isOngoing = stMatches.length > 0 && stDone > 0 && stDone < stMatches.length;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveStageId(st.id)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-[12px] transition-colors",
                      isActive
                        ? "border-primary bg-primary/10 font-semibold text-primary shadow-xs"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    {isOngoing && (
                      <span
                        title="阶段进行中"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                      />
                    )}
                    <span>
                      阶段{st.seq} · {st.name}
                    </span>
                    <span className="font-mono text-[11px] opacity-75">
                      {stDone}/{stMatches.length} 场
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeStage?.format === "分组循环" && (
            <Card className="surface overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-[14px]">{activeStage.name}赛况</CardTitle>
                  <span className="text-[11px] text-muted-foreground">
                    胜{pts.win} 平{pts.draw} 负{pts.loss} · {activeStage.config} · 已完赛{" "}
                    {
                      activeStageMatches.filter(
                        (m) => getMatchExecution(m.id).state === "FINISHED"
                      ).length
                    }
                    /{activeStageMatches.length} 场
                  </span>
                  <span className="text-border">|</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/football/bracket/${currentDiscipline.id}?stage=${activeStage.id}`)
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground hover:underline underline-offset-4"
                  >
                    <Network className="h-3 w-3 opacity-75" />
                    编排调签
                  </button>
                </div>
                <div className="inline-flex rounded-lg bg-muted p-0.5 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => setRoundRobinView("standings")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition",
                      roundRobinView === "standings"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    积分榜
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoundRobinView("rounds")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition",
                      roundRobinView === "rounds"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <List className="h-3 w-3" />
                    轮次
                  </button>
                </div>
              </CardHeader>

              <CardContent className="grid gap-4 pt-0">
                {roundRobinView === "standings" ? (
                  <div className="grid gap-4">
                    {groupTables.map((gt) => {
                      const groupCompleted = gt.totalCount > 0 && gt.finishedCount === gt.totalCount;
                      return (
                        <div key={gt.groupName} className="overflow-hidden rounded-lg border">
                          <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2 text-[12.5px]">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-foreground">{gt.groupName}</span>
                              {groupAdvanceTop !== undefined && groupAdvanceTop > 0 && (
                                <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                                  前{groupAdvanceTop}出线
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-[11px] text-muted-foreground">
                                已完赛 {gt.finishedCount}/{gt.totalCount} 场
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setRoundGroupFilter(gt.groupName);
                                  setStageRoundFilter("all");
                                  setRoundRobinView("rounds");
                                }}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline"
                              >
                                看赛程
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          {renderStandingsTable(gt.rows, {
                            advanceTop: groupAdvanceTop,
                            allFinished: groupCompleted,
                          })}
                          {groupAdvanceTop !== undefined && groupAdvanceTop > 0 && (
                            <div className="flex items-center justify-between border-t bg-muted/15 px-4 py-1.5 text-[11px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-[3px] bg-primary" />
                                {groupCompleted
                                  ? `已晋级（前${groupAdvanceTop}出线）`
                                  : `晋级区（前${groupAdvanceTop}出线）`}
                              </span>
                              <span>胜{pts.win} 平{pts.draw} 负{pts.loss} · 同分先比相互战绩，次比净胜球</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  renderStageRoundTables(activeStageMatches, {
                    groupOptions: groupTables.map((g) => g.groupName),
                    showGroup: true,
                    minRoundsForFilter: 3,
                    minMatchesForFilter: 8,
                    emptyText: "本分组阶段暂未生成比赛场次",
                  })
                )}
              </CardContent>
            </Card>
          )}

          {activeStage?.format === "循环赛" && (
            <Card className="surface overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-[14px]">{activeStage.name}赛况</CardTitle>
                  <span className="text-[11px] text-muted-foreground">
                    胜{pts.win} 平{pts.draw} 负{pts.loss} · {activeStage.config}
                  </span>
                </div>
                <div className="inline-flex rounded-lg bg-muted p-0.5 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => setRoundRobinView("standings")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition",
                      roundRobinView === "standings"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    积分榜
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoundRobinView("rounds")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition",
                      roundRobinView === "rounds"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <List className="h-3 w-3" />
                    轮次
                  </button>
                </div>
              </CardHeader>
              <CardContent className={roundRobinView === "standings" ? "p-0" : "grid gap-4 pt-0"}>
                {roundRobinView === "standings" ? (
                  roundRobinStandings.length === 0 ? (
                    <div className="px-6 py-8 text-center text-[12px] text-muted-foreground">
                      该循环阶段待上游晋级落位后生成积分榜（{dEntriesCount} 支参赛队等待中）
                    </div>
                  ) : (
                    renderStandingsTable(
                      roundRobinStandings,
                      roundRobinAdvanceTop !== undefined
                        ? {
                            advanceTop: roundRobinAdvanceTop,
                            allFinished:
                              activeStageMatches.length > 0 &&
                              activeStageMatches.every(
                                (m) => getMatchExecution(m.id).state === "FINISHED"
                              ),
                          }
                        : undefined
                    )
                  )
                ) : (
                  renderStageRoundTables(activeStageMatches, {
                    emptyText: `该循环阶段待上游晋级落位后展示轮次赛程（${dEntriesCount} 支参赛队等待中）`,
                  })
                )}
              </CardContent>
            </Card>
          )}

          {activeStage?.format === "淘汰赛" && (
            <Card className="surface overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-[14px]">{activeStage.name}赛况</CardTitle>
                  <span className="text-[11px] text-muted-foreground">
                    {activeStage.config} · 已完赛{" "}
                    {
                      activeStageMatches.filter(
                        (m) => getMatchExecution(m.id).state === "FINISHED"
                      ).length
                    }
                    /{activeStageMatches.length} 场
                  </span>
                  <span className="text-border">|</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/football/bracket/${currentDiscipline.id}?stage=${activeStage.id}`)
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground hover:underline underline-offset-4"
                  >
                    <Network className="h-3 w-3 opacity-75" />
                    编排调签
                  </button>
                </div>
                <div className="inline-flex rounded-lg bg-muted p-0.5 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => setKnockoutView("tree")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition",
                      knockoutView === "tree"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <GitBranch className="h-3 w-3" />
                    对阵图
                  </button>
                  <button
                    type="button"
                    onClick={() => setKnockoutView("list")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition",
                      knockoutView === "list"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <List className="h-3 w-3" />
                    轮次
                  </button>
                </div>
              </CardHeader>

              <CardContent className="grid gap-4 pt-0">
                {knockoutView === "tree" ? (
                  <KnockoutBracketView
                    matches={activeStageAllMatches}
                    onSelectMatch={(m) => navigate(`/football/matches/${m.id}`)}
                  />
                ) : (
                  <>
                    {knockoutPodiumSlots.length > 0 && (() => {
                      const settledCount = knockoutPodiumSlots.filter((s) => s.settled).length;
                      const allSettled = settledCount === knockoutPodiumSlots.length;
                      return (
                        <div className="grid gap-2.5 rounded-lg border bg-muted/15 p-3">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                              <Trophy className="h-3.5 w-3.5 text-amber-500" />
                              最终名次落位
                            </span>
                            <span
                              className={cn(
                                "text-[11px] font-medium",
                                allSettled ? "text-primary" : "text-muted-foreground"
                              )}
                            >
                              {allSettled
                                ? "已全部决出"
                                : `已决出 ${settledCount}/${knockoutPodiumSlots.length}`}
                            </span>
                          </div>
                          <div
                            className={cn(
                              "grid gap-2.5 sm:grid-cols-2",
                              knockoutPodiumSlots.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
                            )}
                          >
                            {knockoutPodiumSlots.map((slot) => {
                              const isChamp = slot.key === "champion";
                              return (
                                <div
                                  key={slot.key}
                                  className={cn(
                                    "rounded-lg border px-3 py-2.5",
                                    slot.settled
                                      ? isChamp
                                        ? "border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/15"
                                        : slot.key === "runnerUp"
                                          ? "border-primary/40 bg-primary/5"
                                          : "bg-card"
                                      : "border-dashed bg-muted/20 opacity-85"
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span
                                      className={cn(
                                        "inline-flex items-center gap-1 font-semibold",
                                        isChamp
                                          ? "text-amber-700 dark:text-amber-300"
                                          : slot.settled
                                            ? "text-primary"
                                            : "text-muted-foreground"
                                      )}
                                    >
                                      {isChamp && <Trophy className="h-3 w-3 shrink-0" />}
                                      {slot.rankLabel}
                                    </span>
                                    {slot.settled && slot.scoreHint ? (
                                      <span className="truncate text-[10px] text-muted-foreground">
                                        {slot.scoreHint}
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="mt-1 truncate text-[13.5px] font-bold text-foreground">
                                    {slot.settled ? (
                                      slot.teams.join(" / ")
                                    ) : (
                                      <span className="text-[12px] font-normal text-muted-foreground">
                                        {slot.placeholder}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {renderStageRoundTables(activeStageAllMatches, {
                      emptyText: "本阶段暂未生成对阵场次",
                      minRoundsForFilter: 4,
                      minMatchesForFilter: 12,
                    })}
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* 分栏 3：统计（上区停赛名单与红黄牌警示优先 + 下区全宽球队攻防纪律榜） */}
      {statsTab === "team_discipline" && (
        <div className="grid gap-5">
          <Card className="surface overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-[14px]">停赛名单与红黄牌</CardTitle>
                <span className="text-[11.5px] text-muted-foreground">
                  累计 {susp.yellowCardThreshold} 黄停 {susp.yellowBanMatches} 场 · 两黄变一红按 1 红计 · 完赛自动核销
                  {susp.resetYellowAcrossStage ? " · 跨阶段清黄不清红" : ""}
                </span>
              </div>
              {cardStats.items.length > 0 && (
                <span className="font-mono text-[11px] text-muted-foreground">
                  累计 {cardStats.totalRed} 红 / {cardStats.totalYellow} 黄
                </span>
              )}
            </CardHeader>
            <CardContent className="grid gap-4 pt-4">
              {/* 路线 1：当前停赛名单（动态状态机，上区置顶） */}
              {(() => {
                const suspendedList = cardStats.items.filter((c) => c.suspended);
                return (
                  <div
                    className={cn(
                      "grid gap-2 rounded-lg border p-3",
                      suspendedList.length > 0
                        ? "border-destructive/30 bg-destructive/[0.04]"
                        : "border-emerald-500/20 bg-emerald-500/[0.04]"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                          <ShieldAlert
                            className={cn(
                              "h-3.5 w-3.5",
                              suspendedList.length > 0
                                ? "text-destructive"
                                : "text-emerald-600 dark:text-emerald-400"
                            )}
                          />
                          当前停赛名单
                        </span>
                        {suspendedList.length > 0 && (
                          <span className="text-[12px] font-medium text-destructive">
                            共 <strong className="font-mono font-bold">{suspendedList.length}</strong> 人待执行停赛
                          </span>
                        )}
                      </div>
                      {suspendedList.length > 0 ? (
                        <span className="text-[11px] text-muted-foreground">
                          下场赛前检录请留意核对，球队完赛后自动核销 1 场
                        </span>
                      ) : (
                        <span className="text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400">
                          当前暂无停赛球员，全员均可正常出战
                        </span>
                      )}
                    </div>
                    {suspendedList.length > 0 && (
                      <div className="grid gap-2 md:grid-cols-2">
                        {suspendedList.map((c) => {
                          const isRedReason = Boolean(c.banReason?.includes("红"));
                          return (
                            <div
                              key={`ban-${c.team}-${c.player}`}
                              className="flex items-center justify-between gap-2 rounded-md border border-destructive/20 bg-card px-3 py-2 text-[12.5px] shadow-2xs"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate font-semibold text-foreground">{c.player}</span>
                                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                                  {c.team}
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                {c.banReason && (
                                  <span
                                    className={cn(
                                      "rounded-md border px-2 py-0.5 text-[11px] font-medium",
                                      isRedReason
                                        ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                                        : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                                    )}
                                  >
                                    {c.banReason}
                                  </span>
                                )}
                                <Badge variant="destructive" className="shrink-0 text-[11px] font-semibold">
                                  停赛 {c.pendingBanMatches} 场
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 路线 2：红黄牌历史数据榜（客观留档，永不清零） */}
              {cardStats.items.length === 0 ? (
                <div className="py-4 text-center text-[12px] text-muted-foreground">暂无红黄牌记录</div>
              ) : (
                <div className="grid gap-2">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-muted-foreground">
                      红黄牌历史记录（{cardStats.items.length} 人 · 全设项累计永不清零）
                    </span>
                    {cardStats.items.length > 9 && (
                      <button
                        type="button"
                        onClick={() => setExpandCards((v) => !v)}
                        className="font-medium text-primary hover:underline"
                      >
                        {expandCards ? "收起至前 9 人" : `展开全部（${cardStats.items.length} 人）`}
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                    {(expandCards ? cardStats.items : cardStats.items.slice(0, 9)).map((c) => (
                      <div
                        key={`${c.team}-${c.player}`}
                        className="flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-[12px]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium text-foreground">{c.player}</span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">{c.team}</span>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1 text-[11px]">
                          {c.red > 0 && <Badge variant="destructive">{c.red}红</Badge>}
                          {c.yellow > 0 && <Badge variant="warning">{c.yellow}黄</Badge>}
                          {c.bypassedCount > 0 && (
                            <Badge variant="muted" title="停赛期内经老师放行上场，该场停赛已核销">
                              停赛出场 {c.bypassedCount} 次
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="surface overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-[14px]">球队数据榜</CardTitle>
                <span className="text-[11.5px] text-muted-foreground">
                  {teamStatMode === "attack" && "按总进球降序 · 展示进攻火力、射门与角球压迫力（射门不含乌龙球）"}
                  {teamStatMode === "defense" &&
                    (teamStats.minQualifiedMatches >= 2
                      ? `已赛 ≥ ${teamStats.minQualifiedMatches} 场入主榜 · 按场均失球升序，同均零封/多赛优先`
                      : "按场均失球升序 · 兼容淘汰赛场次不等，辅助金手套评选")}
                  {teamStatMode === "discipline" &&
                    (teamStats.minQualifiedMatches >= 2
                      ? `已赛 ≥ ${teamStats.minQualifiedMatches} 场入主榜 · 按场均红牌 → 场均黄牌 → 犯规升序`
                      : "按场均红牌 → 场均黄牌 → 犯规升序 · 零牌文明队排前列，辅助道德风尚奖")}
                </span>
              </div>
              <div className="inline-flex rounded-lg bg-muted p-0.5 text-[12px]">
                {[
                  { id: "attack" as const, label: "进攻" },
                  { id: "defense" as const, label: "防守" },
                  { id: "discipline" as const, label: "纪律" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTeamStatMode(tab.id)}
                    className={cn(
                      "rounded-md px-3 py-1 font-medium transition",
                      teamStatMode === tab.id
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {!teamStats.hasPlayedMatches ? (
                <div className="px-6 py-8 text-center text-[12.5px] text-muted-foreground">
                  本设项暂无已完赛场次，首场完赛后自动生成球队攻防与纪律榜。
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/20">
                        <TableHead className="w-[64px] pl-4">排名</TableHead>
                        <TableHead>参赛队</TableHead>
                        <TableHead className="text-center">已赛</TableHead>
                        {teamStatMode === "attack" && (
                          <>
                            <TableHead className="text-center font-semibold text-primary">进球 ↓</TableHead>
                            <TableHead className="text-center">场均进球</TableHead>
                            <TableHead className="text-center">净胜球</TableHead>
                            {teamStats.hasShots && (
                              <TableHead
                                className="text-center"
                                title="含己方主动进球、射偏/被扑与点球未进（不含乌龙球）"
                              >
                                射门
                              </TableHead>
                            )}
                            {teamStats.hasCorners && <TableHead className="text-right">角球</TableHead>}
                          </>
                        )}
                        {teamStatMode === "defense" && (
                          <>
                            <TableHead className="text-center font-semibold text-primary">场均失球 ↑</TableHead>
                            <TableHead className="text-center">总失球</TableHead>
                            <TableHead className="text-center">零失球场次</TableHead>
                            <TableHead className="text-right">净胜球</TableHead>
                          </>
                        )}
                        {teamStatMode === "discipline" && (
                          <>
                            {teamStats.hasFouls && <TableHead className="text-center">犯规</TableHead>}
                            <TableHead className="text-center font-semibold text-primary">场均黄牌</TableHead>
                            <TableHead className="text-center font-semibold text-primary">场均红牌 ↑</TableHead>
                            <TableHead className="text-right">总黄/红</TableHead>
                          </>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedTeamStats.map((row, idx) => {
                        const isNegativeMode = teamStatMode !== "attack";
                        const showRank = isNegativeMode ? row.qualified : row.played > 0;
                        const belowThreshold = isNegativeMode && row.played > 0 && !row.qualified;
                        const isLeader = showRank && idx === 0;
                        return (
                          <TableRow
                            key={row.team}
                            className={cn(
                              isLeader && "bg-primary/[0.03] hover:bg-primary/[0.06]",
                              (row.played === 0 || belowThreshold) && "opacity-65"
                            )}
                          >
                            <TableCell
                              className="relative pl-4 font-mono font-semibold"
                              title={
                                belowThreshold
                                  ? `已赛不足 ${teamStats.minQualifiedMatches} 场，暂未入主榜`
                                  : undefined
                              }
                            >
                              {isLeader && (
                                <span
                                  aria-hidden
                                  className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-primary"
                                />
                              )}
                              <span className={cn(isLeader ? "text-primary" : "text-muted-foreground")}>
                                {showRank ? idx + 1 : "—"}
                              </span>
                            </TableCell>
                            <TableCell className="font-medium">
                              <div className="flex flex-wrap items-center gap-2">
                                <span>{row.team}</span>
                                {belowThreshold && (
                                  <Badge variant="muted" className="text-[10px] font-normal">
                                    未达 {teamStats.minQualifiedMatches} 场门槛
                                  </Badge>
                                )}
                                {teamStatMode === "discipline" &&
                                  row.qualified &&
                                  row.red === 0 &&
                                  row.yellow === 0 && (
                                    <Badge variant="success" className="text-[10px]">
                                      零牌文明队
                                    </Badge>
                                  )}
                              </div>
                            </TableCell>
                            <TableCell className="text-center font-mono">{row.played}</TableCell>
                            {teamStatMode === "attack" && (
                              <>
                                <TableCell className="text-center font-mono font-bold text-primary">
                                  {row.played > 0 ? row.gf : "-"}
                                </TableCell>
                                <TableCell className="text-center font-mono text-muted-foreground">
                                  {row.played > 0 ? row.goalsPerMatch.toFixed(1) : "-"}
                                </TableCell>
                                <TableCell className="text-center font-mono">
                                  {row.played > 0 ? (row.gd > 0 ? `+${row.gd}` : row.gd) : "-"}
                                </TableCell>
                                {teamStats.hasShots && (
                                  <TableCell className="text-center font-mono text-muted-foreground">
                                    {row.played > 0 ? row.shots : "-"}
                                  </TableCell>
                                )}
                                {teamStats.hasCorners && (
                                  <TableCell className="text-right font-mono text-muted-foreground">
                                    {row.played > 0 ? row.corners : "-"}
                                  </TableCell>
                                )}
                              </>
                            )}
                            {teamStatMode === "defense" && (
                              <>
                                <TableCell className="text-center font-mono font-bold text-primary">
                                  {row.played > 0 ? row.concededPerMatch.toFixed(1) : "-"}
                                </TableCell>
                                <TableCell className="text-center font-mono text-muted-foreground">
                                  {row.played > 0 ? row.ga : "-"}
                                </TableCell>
                                <TableCell className="text-center font-mono">
                                  {row.played > 0 ? `${row.cleanSheets} 场` : "-"}
                                </TableCell>
                                <TableCell className="text-right font-mono text-muted-foreground">
                                  {row.played > 0 ? (row.gd > 0 ? `+${row.gd}` : row.gd) : "-"}
                                </TableCell>
                              </>
                            )}
                            {teamStatMode === "discipline" && (
                              <>
                                {teamStats.hasFouls && (
                                  <TableCell className="text-center font-mono text-muted-foreground">
                                    {row.played > 0 ? row.fouls : "-"}
                                  </TableCell>
                                )}
                                <TableCell className="text-center font-mono font-bold">
                                  {row.played > 0 ? (
                                    <span
                                      className={
                                        row.yellow > 0
                                          ? "text-amber-600 dark:text-amber-400"
                                          : "text-primary"
                                      }
                                    >
                                      {row.yellowPerMatch.toFixed(1)}
                                    </span>
                                  ) : (
                                    "-"
                                  )}
                                </TableCell>
                                <TableCell className="text-center font-mono font-bold">
                                  {row.played > 0 ? (
                                    <span className={row.red > 0 ? "text-destructive" : "text-primary"}>
                                      {row.redPerMatch.toFixed(1)}
                                    </span>
                                  ) : (
                                    "-"
                                  )}
                                </TableCell>
                                <TableCell className="text-right font-mono text-muted-foreground">
                                  {row.played > 0 ? `${row.yellow}黄 ${row.red}红` : "-"}
                                </TableCell>
                              </>
                            )}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {(!teamStats.hasShots || !teamStats.hasCorners || !teamStats.hasFouls) && (
                    <div className="border-t bg-muted/20 px-4 py-2 text-[11.5px] text-muted-foreground">
                      提示：本设项未录入的部分过程事件（
                      {[
                        !teamStats.hasShots && "射偏/被扑",
                        !teamStats.hasCorners && "角球",
                        !teamStats.hasFouls && "犯规",
                      ]
                        .filter(Boolean)
                        .join("、")}
                      ）对应零值列已按规范自动隐藏，仅展示有效数据列。
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 分栏 2：球员榜（射手榜 + 全场 MVP 榜宽屏并列展示） */}
      {statsTab === "players" && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="surface overflow-hidden">
            <CardHeader className="border-b pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-[14px]">射手榜</CardTitle>
                <span className="text-[11px] text-muted-foreground">
                  {scorers.length > 0
                    ? `全设项累计 · ${scorers.length} 人 · 同球少点球/少场次居前`
                    : "全设项累计 · 零值隐藏"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {scorers.length === 0 ? (
                <div className="py-10 text-center text-[12px] text-muted-foreground">暂无个人进球记录</div>
              ) : (
                <>
                  <div>
                    {(expandScorers ? scorers : scorers.slice(0, 8)).map((s) => (
                      <div
                        key={`${s.team}-${s.player}`}
                        className={cn(
                          "relative flex items-center justify-between gap-3 border-b pl-4 pr-4 py-2.5 text-[12.5px] last:border-b-0",
                          s.rank === 1 && "bg-primary/[0.03]"
                        )}
                      >
                        {s.rank === 1 && (
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-primary"
                          />
                        )}
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold",
                              getRankBadgeClass(s.rank)
                            )}
                          >
                            {s.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-foreground">{s.player}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {s.team} · 出场 {s.matchesPlayed} 场
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="leading-none">
                            <span className="font-mono text-[16px] font-bold text-primary">
                              {s.goals}
                            </span>
                            <span className="ml-0.5 text-[11px] text-muted-foreground">球</span>
                          </div>
                          {(s.penaltyGoals > 0 || s.freeKickGoals > 0) && (
                            <div className="mt-1 flex items-center justify-end gap-1 whitespace-nowrap text-[10.5px] leading-none">
                              {s.penaltyGoals > 0 && (
                                <span className="font-medium text-amber-600 dark:text-amber-400">
                                  点球 {s.penaltyGoals}
                                </span>
                              )}
                              {s.penaltyGoals > 0 && s.freeKickGoals > 0 && (
                                <span className="text-muted-foreground/60">·</span>
                              )}
                              {s.freeKickGoals > 0 && (
                                <span className="font-medium text-sky-600 dark:text-sky-400">
                                  任意球 {s.freeKickGoals}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {scorers.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setExpandScorers((v) => !v)}
                      className="w-full border-t bg-muted/20 py-2 text-center text-[11.5px] font-semibold text-primary hover:bg-muted/40"
                    >
                      {expandScorers ? "收起至前 8 名" : `展开全部（共 ${scorers.length} 人）`}
                    </button>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card className="surface overflow-hidden">
            <CardHeader className="border-b pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-[14px]">全场 MVP 榜</CardTitle>
                <span className="text-[11px] text-muted-foreground">
                  {mvps.length > 0
                    ? `全设项累计 · ${mvps.length} 人 · 同次进球多居前`
                    : "全设项累计 · 按单场最佳"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {mvps.length === 0 ? (
                <div className="py-10 text-center text-[12px] text-muted-foreground">暂无全场 MVP 记录</div>
              ) : (
                <>
                  <div>
                    {(expandMvps ? mvps : mvps.slice(0, 8)).map((item) => (
                      <div
                        key={`${item.team ?? ""}-${item.player}`}
                        className={cn(
                          "relative flex items-center justify-between gap-3 border-b pl-4 pr-4 py-2.5 text-[12.5px] last:border-b-0",
                          item.rank === 1 && "bg-primary/[0.03]"
                        )}
                      >
                        {item.rank === 1 && (
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-primary"
                          />
                        )}
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold",
                              getRankBadgeClass(item.rank)
                            )}
                          >
                            {item.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-foreground">{item.player}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {item.team ? `${item.team} · ` : ""}出场 {item.matchesPlayed} 场
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="leading-none">
                            <span className="font-mono text-[16px] font-bold text-primary">
                              {item.count}
                            </span>
                            <span className="ml-0.5 text-[11px] text-muted-foreground">次</span>
                          </div>
                          {item.goals > 0 && (
                            <div className="mt-1 whitespace-nowrap text-[10.5px] leading-none text-muted-foreground">
                              进球 {item.goals}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {mvps.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setExpandMvps((v) => !v)}
                      className="w-full border-t bg-muted/20 py-2 text-center text-[11.5px] font-semibold text-primary hover:bg-muted/40"
                    >
                      {expandMvps ? "收起至前 8 名" : `展开全部（共 ${mvps.length} 人）`}
                    </button>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
