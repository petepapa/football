import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Award, Network, ShieldAlert } from "lucide-react";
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
  getMatchExecution,
  getMergedMatches,
  isMatchExecutable,
  isPersonalGoalEvent,
  usePrototypeState,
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
  const dStages = stages.filter((s) => s.disciplineId === currentDiscipline.id).sort((a, b) => a.seq - b.seq);
  const allMatches = getMergedMatches().filter(
    (m) => m.disciplineId === currentDiscipline.id && m.status !== "locked"
  );
  const finishedMatches = allMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED");

  const groupStage = dStages.find((s) => s.format === "分组循环");
  const roundRobinStage = dStages.find((s) => s.format === "循环赛");

  const groupTables = React.useMemo(() => {
    if (!groupStage) return [];
    const sMatches = allMatches.filter((m) => m.stageId === groupStage.id);
    const groupNames = Array.from(new Set(sMatches.map((m) => m.group ?? "A 组")));
    return groupNames.map((gName) => {
      const gm = sMatches.filter((m) => (m.group ?? "A 组") === gName);
      const teams = Array.from(new Set(gm.flatMap((m) => [m.home, m.away]))).filter(Boolean);
      return {
        groupName: gName,
        finishedCount: gm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length,
        totalCount: gm.length,
        rows: buildStandings(teams, gm, currentDiscipline.rules.pointsRule),
      };
    });
  }, [groupStage, allMatches, currentDiscipline.rules.pointsRule]);

  const roundRobinStandings = React.useMemo(() => {
    if (!roundRobinStage) return [];
    const sMatches = allMatches.filter((m) => m.stageId === roundRobinStage.id);
    const rrTeams = Array.from(new Set(sMatches.flatMap((m) => [m.home, m.away])));
    return buildStandings(rrTeams, sMatches, currentDiscipline.rules.pointsRule);
  }, [roundRobinStage, allMatches, currentDiscipline.rules.pointsRule]);

  // 实时派生射手榜、红黄牌停赛预警、MVP 榜
  const scorerMap = new Map<string, { player: string; team: string; goals: number }>();
  const cardMap = new Map<string, { player: string; team: string; yellow: number; red: number }>();
  const mvpMap = new Map<string, number>();

  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    if (rec.mvp) {
      mvpMap.set(rec.mvp, (mvpMap.get(rec.mvp) ?? 0) + 1);
    }
    rec.events.forEach((ev) => {
      if (!ev.player) return;
      const teamName = ev.team === "home" ? m.home : m.away;
      const key = `${teamName}-${ev.player}`;
      if (isPersonalGoalEvent(ev) && rec.resultType !== "forfeit") {
        const prev = scorerMap.get(key) ?? { player: ev.player, team: teamName, goals: 0 };
        prev.goals += 1;
        scorerMap.set(key, prev);
      }
      if (ev.type === "yellow" || ev.type === "red") {
        const prev = cardMap.get(key) ?? { player: ev.player, team: teamName, yellow: 0, red: 0 };
        if (ev.type === "yellow") prev.yellow += 1;
        if (ev.type === "red") prev.red += 1;
        cardMap.set(key, prev);
      }
    });
  });

  const scorers = Array.from(scorerMap.values()).sort((a, b) => b.goals - a.goals);
  const cards = Array.from(cardMap.values()).sort(
    (a, b) => b.red * 3 + b.yellow - (a.red * 3 + a.yellow)
  );
  const mvps = Array.from(mvpMap.entries()).sort((a, b) => b[1] - a[1]);

  const handleDisciplineChange = (id: string) => {
    setDisciplineId(id);
    setSearchParams({ discipline: id });
  };

  const renderStandingsTable = (rows: StandingRow[], highlightTop?: number) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[64px]">名次</TableHead>
          <TableHead>参赛队</TableHead>
          <TableHead className="text-center">赛</TableHead>
          <TableHead className="text-center">胜/平/负</TableHead>
          <TableHead className="text-center">进/失</TableHead>
          <TableHead className="text-center">净胜</TableHead>
          <TableHead className="text-right">积分</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, idx) => (
          <TableRow key={row.team} className={cn(highlightTop && idx < highlightTop && "bg-primary/5")}>
            <TableCell className="font-mono font-semibold">
              {idx + 1}
              {highlightTop && idx < highlightTop && (
                <span className="ml-1 text-[9.5px] font-normal text-primary">晋</span>
              )}
            </TableCell>
            <TableCell className="font-medium">{row.team}</TableCell>
            <TableCell className="text-center">{row.played}</TableCell>
            <TableCell className="text-center text-muted-foreground">
              {row.win}/{row.draw}/{row.loss}
            </TableCell>
            <TableCell className="text-center text-muted-foreground">
              {row.gf}/{row.ga}
            </TableCell>
            <TableCell className="text-center">{row.gd > 0 ? `+${row.gd}` : row.gd}</TableCell>
            <TableCell className="text-right font-mono font-bold">{row.pts}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  const pts = currentDiscipline.rules.pointsRule;
  const susp = currentDiscipline.rules.suspensionRule;
  const dEntriesCount = entries.filter((e) => e.disciplineId === currentDiscipline.id).length;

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

      {/* 上区：按设项真实赛制全宽展示积分榜或淘汰赛进程 */}
      {groupStage && (
        <div className="grid gap-4">
          {groupTables.map((gt) => (
            <Card key={gt.groupName} className="surface overflow-hidden">
              <CardHeader className="flex-row items-center justify-between pb-3">
                <CardTitle className="text-[14px]">
                  {groupStage.name} · {gt.groupName}积分榜
                </CardTitle>
                <span className="text-[11px] text-muted-foreground">
                  胜{pts.win} 平{pts.draw} 负{pts.loss} · 已完赛 {gt.finishedCount}/{gt.totalCount} 场
                </span>
              </CardHeader>
              <CardContent className="p-0">{renderStandingsTable(gt.rows, 2)}</CardContent>
            </Card>
          ))}
        </div>
      )}

      {roundRobinStage && (
        <Card className="surface overflow-hidden">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-[14px]">{roundRobinStage.name} · 阶段积分榜</CardTitle>
            <span className="text-[11px] text-muted-foreground">
              胜{pts.win} 平{pts.draw} 负{pts.loss} · {roundRobinStage.config}
            </span>
          </CardHeader>
          <CardContent className="p-0">
            {roundRobinStandings.every((r) => r.played === 0) ? (
              <div className="px-6 py-8 text-center text-[12px] text-muted-foreground">
                该循环阶段尚未完赛（{dEntriesCount} 支参赛队等待上游晋级或录分）
              </div>
            ) : (
              renderStandingsTable(roundRobinStandings)
            )}
          </CardContent>
        </Card>
      )}

      {!groupStage && !roundRobinStage && (
        <Card className="surface overflow-hidden">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-[14px]">淘汰赛进程与各轮胜负</CardTitle>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-[11.5px] text-primary"
              onClick={() => navigate(`/football/bracket/${currentDiscipline.id}`)}
            >
              <Network className="h-3.5 w-3.5" />
              查看对阵图
            </Button>
          </CardHeader>
          <CardContent className="grid gap-2 pt-0">
            <p className="text-[11.5px] text-muted-foreground">
              本设项为纯淘汰赛制，不计算联赛积分榜；全部场次进度如下（已完赛 {finishedMatches.length}/{allMatches.length} 场）。
            </p>
            <div className="divide-y rounded-lg border">
              {allMatches.map((m) => {
                const rec = getMatchExecution(m.id);
                const done = rec.state === "FINISHED";
                const executable = isMatchExecutable(m);
                return (
                  <div key={m.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]">
                    <div className="flex items-center gap-2.5">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        场{m.code}
                      </Badge>
                      <span className="w-[70px] text-[11px] text-muted-foreground">{m.round}</span>
                      <span className={cn("font-medium", !executable && "text-muted-foreground")}>
                        {m.home} vs {m.away}
                      </span>
                    </div>
                    {done ? (
                      <Badge variant="success" className="font-mono">
                        {rec.homeScore}:{rec.awayScore}
                        {rec.penaltyHome !== undefined ? ` (点${rec.penaltyHome}:${rec.penaltyAway})` : ""}
                      </Badge>
                    ) : (
                      <Badge variant={executable ? "muted" : "warning"}>
                        {executable ? "未开始" : "待定对阵"}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 下区：射手榜 + 红黄牌与停赛预警 + 全场 MVP 榜（3 列舒展） */}
      <div className="grid gap-5 md:grid-cols-3">
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[14px]">射手榜（零值隐藏）</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {scorers.length === 0 ? (
              <div className="py-6 text-center text-[12px] text-muted-foreground">暂无进球数据</div>
            ) : (
              scorers.map((s, idx) => (
                <div
                  key={`${s.team}-${s.player}`}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-[12px]"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-primary">#{idx + 1}</span>
                    <span className="font-medium">{s.player}</span>
                    <span className="text-[11px] text-muted-foreground">{s.team}</span>
                  </div>
                  <span className="font-mono font-bold">{s.goals} 球</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[14px]">
              红黄牌与停赛预警（{susp.yellowCardThreshold} 黄停 {susp.yellowBanMatches} 场）
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {cards.length === 0 ? (
              <div className="py-6 text-center text-[12px] text-muted-foreground">暂无红黄牌记录</div>
            ) : (
              cards.map((c) => {
                const suspended = c.red >= 1 || c.yellow >= susp.yellowCardThreshold;
                return (
                  <div
                    key={`${c.team}-${c.player}`}
                    className="flex items-center justify-between rounded-lg border px-3 py-2 text-[12px]"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert
                        className={`h-3.5 w-3.5 ${suspended ? "text-destructive" : "text-amber-500"}`}
                      />
                      <span className="font-medium">{c.player}</span>
                      <span className="text-[11px] text-muted-foreground">{c.team}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      {c.yellow > 0 && <Badge variant="warning">{c.yellow}黄</Badge>}
                      {c.red > 0 && <Badge variant="destructive">{c.red}红</Badge>}
                      {suspended && <Badge variant="destructive">停 {susp.redBanMatches} 场</Badge>}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[14px]">全场 MVP 榜</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {mvps.length === 0 ? (
              <div className="py-6 text-center text-[12px] text-muted-foreground">暂无 MVP 记录</div>
            ) : (
              mvps.map(([name, count], idx) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-[12px]"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-primary">#{idx + 1}</span>
                    <span className="font-medium">{name}</span>
                  </div>
                  <span className="font-mono font-bold">{count} 次</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
