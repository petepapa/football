import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { competition } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  getMatchExecution,
  getMergedMatches,
  usePrototypeState,
} from "@/lib/prototypeStore";

export function DashboardPage() {
  const navigate = useNavigate();
  const { disciplines, entries, closedDisciplineIds } = usePrototypeState();
  const { drawnStages } = useDrawState();
  const allMatches = getMergedMatches().filter((m) => m.status !== "locked");

  const lockedEntries = entries.filter((e) => e.rosterStatus === "locked").length;
  const unlockedEntries = entries.length - lockedEntries;
  const scheduledMatches = allMatches.filter((m) => m.date && m.time && m.venue);
  const unscheduledCount = allMatches.length - scheduledMatches.length;

  const finishedMatches = allMatches.filter(
    (m) => getMatchExecution(m.id).state === "FINISHED"
  );
  const pendingScoreMatches = scheduledMatches.filter(
    (m) => getMatchExecution(m.id).state !== "FINISHED"
  );

  const stats = [
    {
      label: "待排期场次",
      value: String(unscheduledCount),
      hint: `已排 ${scheduledMatches.length} / ${allMatches.length} 场`,
      icon: CalendarRange,
      path: "/schedule",
    },
    {
      label: "待录成绩",
      value: String(pendingScoreMatches.length),
      hint: "已排期未完赛场次",
      icon: ClipboardCheck,
      path: "/matches?tab=pending",
    },
    {
      label: "已完赛场次",
      value: String(finishedMatches.length),
      hint: `占全部 ${allMatches.length} 场 ${
        allMatches.length ? Math.round((finishedMatches.length / allMatches.length) * 100) : 0
      }%`,
      icon: CheckCircle2,
      path: "/matches?tab=finished",
    },
    {
      label: "名单锁定",
      value: `${lockedEntries} / ${entries.length}`,
      hint: `${unlockedEntries} 支球队待审核锁定`,
      icon: ClipboardList,
      path: "/registration",
    },
  ];

  // 纯客观数据驱动待办（不包含领队催报，不做人工阶段开关）
  const dynamicTodos: {
    id: string;
    type: string;
    text: string;
    path: string;
    urgent: boolean;
  }[] = [];

  if (pendingScoreMatches.length > 0) {
    dynamicTodos.push({
      id: "todo-score",
      type: "赛果录入",
      text: `${pendingScoreMatches.length} 场已排期比赛待检录 / 录入成绩`,
      path: "/matches?tab=pending",
      urgent: true,
    });
  }
  if (unscheduledCount > 0) {
    dynamicTodos.push({
      id: "todo-schedule",
      type: "赛程排期",
      text: `${unscheduledCount} 场比赛尚未安排日期与场地`,
      path: "/schedule",
      urgent: true,
    });
  }
  if (unlockedEntries > 0) {
    dynamicTodos.push({
      id: "todo-roster",
      type: "名单审核",
      text: `${unlockedEntries} 支班级球队名单待审核锁定`,
      path: "/registration",
      urgent: false,
    });
  }
  if (!drawnStages.has("s4")) {
    dynamicTodos.push({
      id: "todo-draw",
      type: "阶段编排",
      text: "六年级淘汰赛待抽签落位、循环赛阶段待生成",
      path: "/stages/d4",
      urgent: false,
    });
  }
  disciplines.forEach((d) => {
    const dMatches = allMatches.filter((m) => m.disciplineId === d.id);
    const dFinished = dMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
    if (dMatches.length > 0 && dFinished === dMatches.length && !closedDisciplineIds.includes(d.id)) {
      dynamicTodos.push({
        id: `todo-award-${d.id}`,
        type: "表彰发布",
        text: `${d.name} 全部比赛已完赛，可独立确认奖项并结项`,
        path: `/awards?discipline=${d.id}`,
        urgent: true,
      });
    }
  });

  const schedulePct = allMatches.length
    ? Math.round((scheduledMatches.length / allMatches.length) * 100)
    : 0;
  const finishedPct = allMatches.length
    ? Math.round((finishedMatches.length / allMatches.length) * 100)
    : 0;
  const lockPct = entries.length ? Math.round((lockedEntries / entries.length) * 100) : 0;

  return (
    <div className="grid gap-5">
      {/* 顶部客观数据指标卡 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card
              key={s.label}
              className="surface cursor-pointer transition-colors hover:border-primary/40"
              onClick={() => navigate(s.path)}
            >
              <CardContent className="flex items-start justify-between p-6">
                <div>
                  <div className="text-[11.5px] text-muted-foreground">{s.label}</div>
                  <div className="mt-1 text-[22px] font-semibold leading-none tracking-tight">
                    {s.value}
                  </div>
                  <div className="mt-1.5 text-[11px] text-muted-foreground">{s.hint}</div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 中区：客观待处理事项 + 固定高频入口 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="surface">
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle>待处理事项</CardTitle>
            <span className="text-[11px] text-muted-foreground">
              共 {dynamicTodos.length} 项（随业务数据自动变化）
            </span>
          </CardHeader>
          <CardContent className="grid gap-1.5">
            {dynamicTodos.length === 0 ? (
              <div className="rounded-lg border border-dashed px-4 py-6 text-center text-[12.5px] text-muted-foreground">
                当前全部待办事项均已处理完毕
              </div>
            ) : (
              dynamicTodos.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate(t.path)}
                  className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left transition-colors hover:border-border hover:bg-muted/40"
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      t.urgent ? "bg-amber-500" : "bg-muted-foreground/30"
                    }`}
                  />
                  <span className="flex-1">
                    <span className="mr-2 text-[11px] font-medium text-muted-foreground">
                      {t.type}
                    </span>
                    <span className="text-[12.5px]">{t.text}</span>
                  </span>
                  {t.urgent && (
                    <Badge variant="warning" className="h-4 px-1.5 text-[10px]">
                      优先
                    </Badge>
                  )}
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>高频快捷入口</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  label: "赛程排期",
                  desc: "管时间场地与顺延",
                  icon: CalendarClock,
                  path: "/schedule",
                },
                {
                  label: "赛果录入",
                  desc: "检录、录分与更正",
                  icon: ClipboardCheck,
                  path: "/matches",
                },
                {
                  label: "数据统计",
                  desc: "积分射手与停赛预警",
                  icon: Award,
                  path: "/stats",
                },
                {
                  label: "导出秩序册",
                  desc: "PDF / Word 产物",
                  icon: BookOpen,
                  path: "/handbook",
                },
              ].map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.label}
                    type="button"
                    onClick={() => navigate(act.path)}
                    className="flex items-start gap-2.5 rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium leading-tight">{act.label}</div>
                      <div className="mt-1 truncate text-[10.5px] text-muted-foreground">
                        {act.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 border-t pt-3">
              {[
                { label: "整体排期进度", value: schedulePct, hint: `${scheduledMatches.length} / ${allMatches.length} 场` },
                { label: "整体完赛进度", value: finishedPct, hint: `${finishedMatches.length} / ${allMatches.length} 场` },
                { label: "整体名单锁定", value: lockPct, hint: `${lockedEntries} / ${entries.length} 队` },
              ].map((item) => (
                <div key={item.label} className="grid gap-1">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-medium">{item.hint}</span>
                  </div>
                  <Progress value={item.value} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 下区：各设项独立进度（互不阻塞，可独立结项） */}
      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-4">
          <CardTitle>各设项独立进度</CardTitle>
          <Button size="sm" variant="outline" onClick={() => navigate("/competitions")}>
            管理全部设项
          </Button>
        </CardHeader>
        <CardContent className="grid gap-2">
          {disciplines.map((d) => {
            const dEntries = entries.filter((e) => e.disciplineId === d.id);
            const dLocked = dEntries.filter((e) => e.rosterStatus === "locked").length;
            const dMatches = allMatches.filter((m) => m.disciplineId === d.id);
            const dScheduled = dMatches.filter((m) => m.date && m.time && m.venue).length;
            const dFinished = dMatches.filter(
              (m) => getMatchExecution(m.id).state === "FINISHED"
            ).length;
            const isClosed = closedDisciplineIds.includes(d.id);
            const allDone = dMatches.length > 0 && dFinished === dMatches.length;

            return (
              <div
                key={d.id}
                className="grid grid-cols-1 items-center gap-3 rounded-lg border px-3.5 py-2.5 transition-colors hover:bg-muted/30 lg:grid-cols-[1.5fr_0.9fr_0.9fr_0.9fr_1fr_auto]"
              >
                <div>
                  <div className="text-[12.5px] font-medium">{d.name}</div>
                  <div className="text-[10.5px] text-muted-foreground">
                    {dEntries.length} 队 · {d.stages}
                  </div>
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  已排 {dScheduled}/{dMatches.length} 场
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  完赛 {dFinished}/{dMatches.length} 场
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  锁班 {dLocked}/{dEntries.length}
                </div>
                <div>
                  {isClosed ? (
                    <Badge variant="success" className="h-5 px-2 text-[10.5px]">
                      已表彰结项
                    </Badge>
                  ) : allDone ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-[10.5px] text-primary"
                      onClick={() => navigate(`/awards?discipline=${d.id}`)}
                    >
                      去确认奖项
                    </Button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">独立推进中</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => navigate("/schedule")}>
                    排期
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/matches?discipline=${d.id}`)}
                  >
                    录分
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/registration?discipline=${d.id}`)}
                  >
                    名单
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/stats?discipline=${d.id}`)}
                  >
                    榜单
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="text-[11px] text-muted-foreground">
        当前赛事：{competition.name} · {competition.scope} · {competition.period}
      </div>
    </div>
  );
}
