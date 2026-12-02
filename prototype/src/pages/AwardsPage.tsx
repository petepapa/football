import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Trophy,
} from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { stages, type MatchItem } from "@/lib/data";
import {
  closeDisciplineAwards,
  getMatchExecution,
  getMatchWinnerLoser,
  getMergedMatches,
  isPersonalGoalEvent,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";

function rankRoundRobin(
  teams: string[],
  matches: MatchItem[],
  pointsRule: { win: number; draw: number; loss: number }
) {
  const map = new Map<string, { team: string; pts: number; gd: number; gf: number }>();
  teams.forEach((t) => map.set(t, { team: t, pts: 0, gd: 0, gf: 0 }));
  matches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    if (rec.state !== "FINISHED") return;
    const hs = rec.homeScore ?? 0;
    const as = rec.awayScore ?? 0;
    const h = map.get(m.home);
    const a = map.get(m.away);
    if (!h || !a) return;
    h.gf += hs;
    h.gd += hs - as;
    a.gf += as;
    a.gd += as - hs;
    if (hs > as) {
      h.pts += pointsRule.win;
      a.pts += pointsRule.loss;
    } else if (hs < as) {
      a.pts += pointsRule.win;
      h.pts += pointsRule.loss;
    } else {
      h.pts += pointsRule.draw;
      a.pts += pointsRule.draw;
    }
  });
  return Array.from(map.values()).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
}

export function AwardsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { disciplines, closedDisciplineIds } = usePrototypeState();

  const initialId = searchParams.get("discipline") || disciplines[0]?.id || "d1";
  const [disciplineId, setDisciplineId] = React.useState(initialId);

  React.useEffect(() => {
    const param = searchParams.get("discipline");
    if (param && disciplines.some((d) => d.id === param)) {
      setDisciplineId(param);
    }
  }, [disciplines, searchParams]);

  // 人工评选奖项（金手套 + 优秀运动员，按设项保存状态）
  const [manualAwards, setManualAwards] = React.useState<
    Record<string, { goldenGlove: string; outstanding: string }>
  >({});

  const currentDiscipline = disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];
  const dStages = stages.filter((s) => s.disciplineId === currentDiscipline.id).sort((a, b) => a.seq - b.seq);
  const lastStage = dStages[dStages.length - 1];
  const allMatches = getMergedMatches().filter(
    (m) => m.disciplineId === currentDiscipline.id && m.status !== "locked"
  );
  const finishedMatches = allMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED");
  const unfinishedCount = allMatches.length - finishedMatches.length;
  const isClosed = closedDisciplineIds.includes(currentDiscipline.id);

  // 自动派生射手王与 MVP 次数王
  const scorerMap = new Map<string, { label: string; goals: number }>();
  const mvpMap = new Map<string, number>();
  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    if (rec.mvp) mvpMap.set(rec.mvp, (mvpMap.get(rec.mvp) ?? 0) + 1);
    if (rec.resultType === "forfeit") return;
    rec.events.forEach((ev) => {
      if (!isPersonalGoalEvent(ev) || !ev.player) return;
      const teamName = ev.team === "home" ? m.home : m.away;
      const key = `${teamName} · ${ev.player}`;
      const prev = scorerMap.get(key) ?? { label: key, goals: 0 };
      prev.goals += 1;
      scorerMap.set(key, prev);
    });
  });
  const topScorer = Array.from(scorerMap.values()).sort((a, b) => b.goals - a.goals)[0];
  const topMvp = Array.from(mvpMap.entries()).sort((a, b) => b[1] - a[1])[0];

  // 按末阶段赛制派生冠亚季军
  const derivedPodium = React.useMemo(() => {
    if (lastStage?.format === "循环赛") {
      const sMatches = allMatches.filter((m) => m.stageId === lastStage.id);
      const teams = Array.from(new Set(sMatches.flatMap((m) => [m.home, m.away])));
      const ranked = rankRoundRobin(teams, sMatches, currentDiscipline.rules.pointsRule);
      return {
        champion: ranked[0]?.team ?? "待末阶段完赛决出",
        runnerUp: ranked[1]?.team ?? "待末阶段完赛决出",
        third: ranked[2]?.team ?? "待末阶段完赛决出",
      };
    }
    const finalMatch = allMatches.find((m) => m.round === "决赛");
    const thirdMatch = allMatches.find((m) => m.round === "季军赛");
    const finalRes = finalMatch ? getMatchWinnerLoser(finalMatch, getMatchExecution(finalMatch.id)) : {};
    const thirdRes = thirdMatch ? getMatchWinnerLoser(thirdMatch, getMatchExecution(thirdMatch.id)) : {};
    return {
      champion: finalRes.winner ?? "待决赛决出",
      runnerUp: finalRes.loser ?? "待决赛决出",
      third: thirdMatch ? (thirdRes.winner ?? "待季军赛决出") : "不设季军赛",
    };
  }, [lastStage, allMatches, currentDiscipline.rules.pointsRule]);

  const currentManual = manualAwards[currentDiscipline.id] ?? {
    goldenGlove: "",
    outstanding: "",
  };

  const handleCloseAwards = () => {
    const res = closeDisciplineAwards(currentDiscipline.id);
    if (!res.ok) {
      toast.warning(`${currentDiscipline.name} 还有 ${res.unfinishedCount} 场比赛未完赛，已阻断发布`);
      return;
    }
    toast.success(`${currentDiscipline.name} 已完成表彰发布并同步展示站`);
  };

  return (
    <div className="grid gap-5">
      <DisciplineSwitcher
        value={currentDiscipline.id}
        onChange={(id) => {
          setDisciplineId(id);
          setSearchParams({ discipline: id });
        }}
        hint="各设项全部完赛后可在此独立确认奖项、发布表彰并批量导出奖状与报告"
        badgeFor={(id) => {
          const dm = getMergedMatches().filter((m) => m.disciplineId === id && m.status !== "locked");
          const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
          if (closedDisciplineIds.includes(id)) return { text: "已发布表彰", tone: "success" };
          if (dm.length > 0 && df === dm.length) return { text: "可发布表彰", tone: "success" };
          return { text: `${df}/${dm.length} 完赛`, tone: df > 0 ? "warning" : "muted" };
        }}
        rightExtra={
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => navigate(`/football/stats?discipline=${currentDiscipline.id}`)}
          >
            <BarChart3 className="h-3.5 w-3.5 text-primary" />
            查看数据统计
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_1fr]">
        {/* 左区：完赛前置校验 + 奖项确认与人工评选 */}
        <div className="grid gap-5">
          {unfinishedCount > 0 ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-[12.5px] text-amber-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid gap-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-4 w-4" />
                    结项前置校验未通过：尚有 {unfinishedCount} 场比赛未完赛
                  </div>
                  <p className="text-[12px] leading-relaxed">
                    {currentDiscipline.name} 共有 {allMatches.length} 场比赛，目前已完赛 {finishedMatches.length} 场；其他设项完赛不影响各自独立颁奖。
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/football/matches?tab=pending&discipline=${currentDiscipline.id}`)}
                >
                  前往补录未完赛场次 →
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[12.5px] text-emerald-700">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                完赛前置校验已通过（{finishedMatches.length}/{allMatches.length} 场全部已完赛）
              </div>
              <p className="mt-1 text-[12px]">
                所有赛果与个人榜单已核验完成，下方可核对团队名次、补充人工奖项后正式发布表彰。
              </p>
            </div>
          )}

          <Card className="surface">
            <CardHeader className="border-b pb-3.5">
              <CardTitle className="flex items-center gap-2 text-[14.5px]">
                <Trophy className="h-4 w-4 text-primary" />
                团队名次与数据派生奖项（自动计算）
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5 pt-4 text-[12.5px]">
              {[
                { label: "冠军", value: derivedPodium.champion, note: lastStage?.format === "循环赛" ? "末阶段积分第 1" : "决赛胜者" },
                { label: "亚军", value: derivedPodium.runnerUp, note: lastStage?.format === "循环赛" ? "末阶段积分第 2" : "决赛负者" },
                { label: "季军", value: derivedPodium.third, note: lastStage?.format === "循环赛" ? "末阶段积分第 3" : "季军赛胜者" },
                { label: "金靴奖", value: topScorer ? `${topScorer.label}（${topScorer.goals} 球）` : "待产生", note: "设项总进球最多" },
                { label: "金球奖", value: topMvp ? `${topMvp[0]}（MVP ${topMvp[1]} 次）` : "待产生", note: "单场 MVP 累计最多" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{item.label}</span>
                    <span className="text-[11px] text-muted-foreground">· {item.note}</span>
                  </div>
                  <span className="font-semibold">{item.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="border-b pb-3.5">
              <CardTitle className="flex items-center gap-2 text-[14.5px]">
                <Award className="h-4 w-4 text-primary" />
                人工评选奖项（选填）
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 pt-4">
              <div className="grid gap-1.5">
                <Label className="text-[12px]">金手套奖（推荐门将失球最少，由管理员确认）</Label>
                <Input
                  value={currentManual.goldenGlove}
                  onChange={(e) =>
                    setManualAwards((prev) => ({
                      ...prev,
                      [currentDiscipline.id]: { ...currentManual, goldenGlove: e.target.value },
                    }))
                  }
                  placeholder="如：三1 · 1号 门将姓名"
                />
              </div>
              <div className="grid gap-1.5">
                <Label className="text-[12px]">优秀运动员（多名请用顿号分隔，批量出对应奖状）</Label>
                <Input
                  value={currentManual.outstanding}
                  onChange={(e) =>
                    setManualAwards((prev) => ({
                      ...prev,
                      [currentDiscipline.id]: { ...currentManual, outstanding: e.target.value },
                    }))
                  }
                  placeholder="如：三2 · 王浩宇、三5 · 张思远"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 右区：吸顶发布与正式文档导出 */}
        <div className="grid content-start gap-4 xl:sticky xl:top-[112px] xl:self-start">
          <Card className="surface">
            <CardHeader className="border-b pb-3.5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[14px]">发布表彰与设项结项</CardTitle>
                <Badge variant={isClosed ? "success" : unfinishedCount === 0 ? "info" : "warning"}>
                  {isClosed ? "已发布" : unfinishedCount === 0 ? "可发布" : "待完赛"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 pt-4">
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                确认发布后，{currentDiscipline.name} 状态转为「已结束」，展示站表彰区同步上线；已发布奖项如发现勘误仍可修改并留痕版本。
              </p>
              <Button
                className="w-full gap-1.5"
                disabled={isClosed || unfinishedCount > 0}
                onClick={handleCloseAwards}
              >
                <Lock className="h-4 w-4" />
                {isClosed ? "本设项已发布表彰并结项" : "发布表彰并结束本设项"}
              </Button>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="border-b pb-3.5">
              <CardTitle className="text-[14px]">赛后产物导出</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5 pt-4">
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => toast.success(`已批量生成《${currentDiscipline.name}奖状.zip》（含展示站二维码）`)}
              >
                <Download className="h-4 w-4 text-primary" />
                批量导出奖状 PDF（ZIP）
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => toast.success(`已导出《${currentDiscipline.name}赛事总结报告》（Word + PDF）`)}
              >
                <FileText className="h-4 w-4 text-primary" />
                导出设项总结报告（Word / PDF）
              </Button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                奖状按人批量分页输出，并列奖项自动出多张；总结报告基于当前统计快照生成，空榜单自动隐藏。
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
