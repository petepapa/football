import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Award,
  GitBranch,
  List,
  Network,
  ShieldAlert,
  Star,
  Trophy,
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

  const knockoutRounds = React.useMemo(() => {
    if (!activeStage || activeStage.format !== "淘汰赛") return [];
    const groups: { round: string; matches: MatchItem[] }[] = [];
    activeStageAllMatches.forEach((m) => {
      let bucket = groups.find((g) => g.round === m.round);
      if (!bucket) {
        bucket = { round: m.round, matches: [] };
        groups.push(bucket);
      }
      bucket.matches.push(m);
    });
    return groups;
  }, [activeStage, activeStageAllMatches]);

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
          <TableRow>
            <TableHead className="w-[56px]">名次</TableHead>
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
              <TableRow key={row.team}>
                <TableCell className="font-mono font-semibold">{idx + 1}</TableCell>
                <TableCell className="font-medium">{row.team}</TableCell>
                <TableCell className="text-center">{row.played}</TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {row.win}/{row.draw}/{row.loss}
                </TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {row.gf}/{row.ga}
                </TableCell>
                <TableCell className="text-center">{row.gd > 0 ? `+${row.gd}` : row.gd}</TableCell>
                <TableCell className={cn("font-mono font-bold", advanceTop ? "text-center" : "text-right")}>
                  {row.pts}
                </TableCell>
                {advanceTop !== undefined && (
                  <TableCell className="text-right">
                    {allFinished ? (
                      inAdvance ? (
                        <Badge variant="success">已晋级</Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-rose-500/25 bg-rose-50 text-rose-700 dark:border-rose-400/25 dark:bg-rose-500/15 dark:text-rose-300"
                        >
                          未出线
                        </Badge>
                      )
                    ) : inAdvance ? (
                      <Badge variant="success">晋级区</Badge>
                    ) : (
                      <span className="text-[12px] text-muted-foreground">—</span>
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
  const [knockoutView, setKnockoutView] = React.useState<"tree" | "list">("tree");
  const [teamStatMode, setTeamStatMode] = React.useState<TeamStatMode>("attack");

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

      {/* 设项下 3 个一级分栏：赛况 | 球员榜 | 球队与纪律（与移动端同构，避免单页过长） */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-1">
        <div className="inline-flex rounded-xl bg-muted p-1 text-[13px]">
          {[
            {
              id: "race" as const,
              label: "赛况",
              meta: `${finishedMatches.length}/${allMatches.length} 场`,
            },
            {
              id: "players" as const,
              label: "球员榜",
              meta: `${scorers.length} 射手`,
            },
            {
              id: "team_discipline" as const,
              label: "球队与纪律",
              meta:
                cardStats.items.filter((c) => c.suspended).length > 0
                  ? `${cardStats.items.filter((c) => c.suspended).length} 停赛`
                  : `${dEntriesCount} 队`,
            },
          ].map((tab) => {
            const active = statsTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatsTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 font-medium transition-all",
                  active
                    ? "bg-card font-semibold text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10.5px] font-normal tabular-nums",
                    active ? "bg-primary/10 text-primary" : "bg-background/60 text-muted-foreground"
                  )}
                >
                  {tab.meta}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-[11.5px] text-muted-foreground">
          {statsTab === "race" && "分阶段查看积分榜、晋级对阵树与单场战报"}
          {statsTab === "players" && "全设项个人射手榜与全场 MVP 榜并列展示"}
          {statsTab === "team_discipline" && "球队攻防纪律维度的场均指标与停赛预警"}
        </span>
      </div>

      {/* 分栏 1：赛况（多阶段支持切换 · 循环展示积分榜 · 淘汰默认只读对阵图 + 可切宽屏居中对阵列表） */}
      {statsTab === "race" && (
        <div className="grid gap-4">
          {dStages.length >= 2 && (
            <div className="flex flex-wrap items-center gap-2">
              {dStages.map((st) => {
                const stMatches = allMatches.filter((m) => m.stageId === st.id);
                const stDone = stMatches.filter(
                  (m) => getMatchExecution(m.id).state === "FINISHED"
                ).length;
                const isActive = st.id === activeStage?.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveStageId(st.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12px] transition-colors",
                      isActive
                        ? "border-primary bg-primary/10 font-semibold text-primary shadow-xs"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    <span>
                      阶段{st.seq} · {st.name}
                    </span>
                    <span className="text-[11px] opacity-75">
                      {stDone}/{stMatches.length} 场
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeStage?.format === "分组循环" && (
            <div className="grid gap-4">
              {groupTables.map((gt) => (
                <Card key={gt.groupName} className="surface overflow-hidden">
                  <CardHeader className="flex-row items-center justify-between pb-3">
                    <CardTitle className="text-[14px]">
                      {activeStage.name} · {gt.groupName}积分榜
                    </CardTitle>
                    <span className="text-[11px] text-muted-foreground">
                      胜{pts.win} 平{pts.draw} 负{pts.loss} · 已完赛 {gt.finishedCount}/{gt.totalCount} 场
                    </span>
                  </CardHeader>
                  <CardContent className="p-0">
                    {renderStandingsTable(gt.rows, {
                      advanceTop: groupAdvanceTop,
                      allFinished: gt.totalCount > 0 && gt.finishedCount === gt.totalCount,
                    })}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {activeStage?.format === "循环赛" && (
            <Card className="surface overflow-hidden">
              <CardHeader className="flex-row items-center justify-between pb-3">
                <CardTitle className="text-[14px]">{activeStage.name} · 阶段积分榜</CardTitle>
                <span className="text-[11px] text-muted-foreground">
                  胜{pts.win} 平{pts.draw} 负{pts.loss} · {activeStage.config}
                </span>
              </CardHeader>
              <CardContent className="p-0">
                {roundRobinStandings.length === 0 ? (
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
                )}
              </CardContent>
            </Card>
          )}

          {activeStage?.format === "淘汰赛" && (
            <Card className="surface overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-[14px]">
                    阶段{activeStage.seq} · {activeStage.name}赛况
                  </CardTitle>
                  <span className="text-[11px] text-muted-foreground">
                    {activeStage.config} · 已完赛{" "}
                    {
                      activeStageMatches.filter(
                        (m) => getMatchExecution(m.id).state === "FINISHED"
                      ).length
                    }
                    /{activeStageMatches.length} 场
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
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
                      列表
                    </button>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-[11.5px] text-primary"
                    onClick={() =>
                      navigate(`/football/bracket/${currentDiscipline.id}?stage=${activeStage.id}`)
                    }
                  >
                    <Network className="h-3.5 w-3.5" />
                    编排调签
                  </Button>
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
                    {knockoutPodiumSlots.length > 0 && (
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
                    )}

                    {knockoutRounds.length === 0 ? (
                      <div className="rounded-lg border border-dashed py-8 text-center text-[12px] text-muted-foreground">
                        本阶段暂未生成对阵场次
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {knockoutRounds.map((grp) => (
                          <div key={grp.round} className="overflow-hidden rounded-lg border">
                            <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2 text-[12px]">
                              <span className="font-semibold text-foreground">{grp.round}</span>
                              <span className="text-[11px] text-muted-foreground">
                                共 {grp.matches.length} 场
                              </span>
                            </div>
                            <Table>
                              <TableHeader>
                                <TableRow className="bg-muted/15 text-[11px]">
                                  <TableHead className="w-[68px]">场次</TableHead>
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
                                        if (!lockedBye && (executable || done)) {
                                          navigate(`/football/matches/${m.id}`);
                                        }
                                      }}
                                      className={cn(
                                        "text-[12.5px]",
                                        !lockedBye && (executable || done)
                                          ? "cursor-pointer hover:bg-muted/30"
                                          : ""
                                      )}
                                    >
                                      <TableCell>
                                        <Badge variant="outline" className="font-mono text-[10.5px]">
                                          场{m.code}
                                        </Badge>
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
                                        ) : (
                                          <span className="text-[11px] text-muted-foreground">
                                            {executable ? "待现场执裁或录分" : "待上游对阵落位"}
                                          </span>
                                        )}
                                      </TableCell>
                                      <TableCell className="text-right">
                                        {!lockedBye && (executable || done) ? (
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 px-2 text-[11.5px] text-primary"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              navigate(`/football/matches/${m.id}`);
                                            }}
                                          >
                                            {done ? "战报" : "录分"}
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
                        ))}
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* 分栏 3：球队与纪律（球队数据榜 + 停赛名单与红黄牌） */}
      {statsTab === "team_discipline" && (
        <div className="grid gap-5">
          <Card className="surface overflow-hidden">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-[14px]">球队数据榜</CardTitle>
            <span className="text-[11.5px] text-muted-foreground">
              {teamStatMode === "attack" && "按总进球降序 · 展示进攻火力、射门与角球压迫力（射门不含乌龙球）"}
              {teamStatMode === "defense" &&
                (teamStats.minQualifiedMatches >= 2
                  ? `已赛 ≥ ${teamStats.minQualifiedMatches} 场入主榜 · 按场均失球升序，同均场次多优先`
                  : "按场均失球升序 · 兼容淘汰赛场次不等，辅助金手套评选")}
              {teamStatMode === "discipline" &&
                (teamStats.minQualifiedMatches >= 2
                  ? `已赛 ≥ ${teamStats.minQualifiedMatches} 场入主榜 · 按场均红牌 → 场均黄牌升序，零牌且多赛居前`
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
                  <TableRow>
                    <TableHead className="w-[64px]">排名</TableHead>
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
                    return (
                      <TableRow
                        key={row.team}
                        className={cn((row.played === 0 || belowThreshold) && "opacity-60")}
                      >
                        <TableCell
                          className="font-mono font-semibold"
                          title={
                            belowThreshold
                              ? `已赛不足 ${teamStats.minQualifiedMatches} 场，暂未入主榜`
                              : undefined
                          }
                        >
                          {showRank ? idx + 1 : "-"}
                        </TableCell>
                        <TableCell className="font-medium">
                          <span>{row.team}</span>
                          {teamStatMode === "discipline" &&
                            row.qualified &&
                            row.red === 0 &&
                            row.yellow === 0 && (
                              <Badge variant="success" className="ml-2 text-[10px]">
                                零牌文明队
                              </Badge>
                            )}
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
                                    row.yellow > 0 ? "text-amber-600 dark:text-amber-400" : "text-primary"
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

          <Card className="surface">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <CardTitle className="text-[14px]">
                  停赛名单与红黄牌（{susp.yellowCardThreshold} 黄停 {susp.yellowBanMatches} 场）
                </CardTitle>
                <span className="text-[10.5px] text-muted-foreground">
                  两黄变红按1红计 · 完赛自动核销
                </span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3">
              {/* 当前停赛名单 */}
              {(() => {
                const suspendedList = cardStats.items.filter((c) => c.suspended);
                return (
                  <div className="grid gap-1.5 rounded-lg border bg-muted/30 p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-muted-foreground">当前停赛名单</span>
                      {suspendedList.length > 0 && (
                        <span className="font-semibold text-destructive">
                          {suspendedList.length} 人下场不可出场
                        </span>
                      )}
                    </div>
                    {suspendedList.length === 0 ? (
                      <div className="text-[11.5px] text-emerald-600 dark:text-emerald-400">
                        当前无停赛球员
                      </div>
                    ) : (
                      suspendedList.map((c) => (
                        <div
                          key={`ban-${c.team}-${c.player}`}
                          className="flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[12px]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-destructive" />
                            <span className="truncate font-medium">{c.player}</span>
                            <span className="shrink-0 text-[11px] text-muted-foreground">{c.team}</span>
                          </div>
                          <Badge variant="destructive" className="shrink-0">
                            下场停赛 {c.pendingBanMatches} 场{c.banReason ? ` · ${c.banReason}` : ""}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}

              {/* 客观红黄牌记录 */}
              {cardStats.items.length === 0 ? (
                <div className="py-4 text-center text-[12px] text-muted-foreground">暂无红黄牌记录</div>
              ) : (
                <div className="grid gap-1.5">
                  <div className="text-[11px] font-semibold text-muted-foreground">红黄牌记录</div>
                  <div className="grid gap-2 md:grid-cols-2">
                    {cardStats.items.map((c) => (
                      <div
                        key={`${c.team}-${c.player}`}
                        className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[12px]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium">{c.player}</span>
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
        </div>
      )}

      {/* 分栏 2：球员榜（射手榜 + 全场 MVP 榜并列 2×2 展示） */}
      {statsTab === "players" && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="surface">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-[14px]">射手榜（零值隐藏）</CardTitle>
                <span className="text-[11px] text-muted-foreground">全设项累计 · 进球 → 少点球 → 少场次</span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-2">
              {scorers.length === 0 ? (
                <div className="py-6 text-center text-[12px] text-muted-foreground">暂无进球数据</div>
              ) : (
                scorers.map((s) => (
                  <div
                    key={`${s.team}-${s.player}`}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg border border-l-[3px] px-3 py-2 text-[12px]",
                      s.rank === 1 ? "border-l-primary" : "border-l-transparent"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-primary">#{s.rank}</span>
                        <span className="truncate font-medium">{s.player}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {s.team} · 出场 {s.matchesPlayed} 场
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono font-bold leading-tight">{s.goals} 球</div>
                      {(s.penaltyGoals > 0 || s.freeKickGoals > 0) && (
                        <div className="mt-0.5 flex items-center justify-end gap-1 whitespace-nowrap text-[10.5px] leading-tight">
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
                ))
              )}
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-[14px]">全场 MVP 榜</CardTitle>
                <span className="text-[11px] text-muted-foreground">全设项累计 · 同次并列</span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-2">
              {mvps.length === 0 ? (
                <div className="py-6 text-center text-[12px] text-muted-foreground">暂无 MVP 记录</div>
              ) : (
                mvps.map((item) => (
                  <div
                    key={`${item.team ?? ""}-${item.player}`}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg border border-l-[3px] px-3 py-2 text-[12px]",
                      item.rank === 1 ? "border-l-primary" : "border-l-transparent"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-primary">#{item.rank}</span>
                        <span className="truncate font-medium">{item.player}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {item.team ? `${item.team} · ` : ""}出场 {item.matchesPlayed} 场
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono font-bold leading-tight">{item.count} 次</div>
                      {item.goals > 0 && (
                        <div className="mt-0.5 whitespace-nowrap text-[10.5px] leading-tight text-muted-foreground">
                          进球 {item.goals}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
