import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarClock, ClipboardCheck, Trophy, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { competition, publishStats, todos } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import { getMergedMatches, usePrototypeState } from "@/lib/prototypeStore";

const statusText: Record<string, { label: string; variant: "success" | "warning" | "info" | "muted" }> = {
  ready: { label: "名单已锁定", variant: "success" },
  reviewing: { label: "名单审核中", variant: "warning" },
  registering: { label: "报名进行中", variant: "info" },
  draft: { label: "草稿", variant: "muted" },
};

export function DashboardPage() {
  const navigate = useNavigate();
  const { disciplines, entries } = usePrototypeState();
  const { drawnStages } = useDrawState();
  const allMatches = getMergedMatches().filter((m) => m.status !== "locked");

  const lockedEntries = entries.filter((e) => e.rosterStatus === "locked").length;
  const submittedEntries = entries.filter((e) => e.rosterStatus !== "pending").length;
  const scheduledMatches = allMatches.filter((m) => m.date && m.time && m.venue).length;
  const unscheduledCount = allMatches.length - scheduledMatches;
  const drawnDisciplines = drawnStages.has("s4") ? 4 : 3;

  const stats = [
    { label: "设项", value: String(disciplines.length), hint: "每年级一个竞赛单元", icon: Trophy, path: "/competitions" },
    { label: "参赛球队", value: String(entries.length), hint: "由班级自动生成", icon: Users, path: "/entries" },
    { label: "比赛场次", value: String(allMatches.length), hint: `${scheduledMatches} 场已排期`, icon: CalendarClock, path: "/schedule" },
    {
      label: "名单锁定",
      value: `${lockedEntries} / ${entries.length}`,
      hint: `${entries.length - lockedEntries} 支球队待锁定`,
      icon: ClipboardCheck,
      path: "/registration",
    },
  ];

  const lockPct = entries.length ? Math.round((lockedEntries / entries.length) * 100) : 0;
  const stagePct = disciplines.length ? Math.round((drawnDisciplines / disciplines.length) * 100) : 0;
  const schedulePct = allMatches.length ? Math.round((scheduledMatches / allMatches.length) * 100) : 0;

  return (
    <div className="grid gap-5">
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
                  <div className="mt-1 text-[22px] font-semibold leading-none tracking-tight">{s.value}</div>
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="surface">
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle>待办</CardTitle>
            <span className="text-[11px] text-muted-foreground">共 {todos.length} 项</span>
          </CardHeader>
          <CardContent className="grid gap-1.5">
            {todos.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => navigate(`/${t.page}`)}
                className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left transition-colors hover:border-border hover:bg-muted/40"
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${t.urgent ? "bg-amber-500" : "bg-muted-foreground/30"}`}
                />
                <span className="flex-1">
                  <span className="mr-2 text-[11px] font-medium text-muted-foreground">{t.type}</span>
                  <span className="text-[12.5px]">{t.text}</span>
                </span>
                {t.urgent && (
                  <Badge variant="warning" className="h-4 px-1.5 text-[10px]">
                    优先
                  </Badge>
                )}
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>赛前进度</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            {[
              { label: "1. 参赛球队确认", value: 100, hint: `${entries.length} / ${entries.length} 支` },
              { label: "2. 阶段编排与抽签落位", value: stagePct, hint: `${drawnDisciplines} / ${disciplines.length} 设项已落位` },
              { label: "3. 赛程排期", value: schedulePct, hint: `${scheduledMatches} / ${allMatches.length} 场已排` },
              { label: "4. 报名与名单锁定", value: lockPct, hint: `${lockedEntries} / ${entries.length} 已锁定（已交 ${submittedEntries}）` },
            ].map((item) => (
              <div key={item.label} className="grid gap-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span>{item.label}</span>
                  <span className="text-[11px] text-muted-foreground">{item.hint}</span>
                </div>
                <Progress value={item.value} />
              </div>
            ))}
            <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
              距首场比赛（11-24）还有 4 天。
              {unscheduledCount > 0
                ? `当前仍有 ${unscheduledCount} 场比赛未排期，`
                : "全部比赛均已落位，"}
              {drawnStages.has("s4") ? "全部设项已完成首轮抽签。" : "六年级淘汰赛待抽签、循环赛阶段待生成。"}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-4">
          <CardTitle>设项进度</CardTitle>
          <Button size="sm" variant="outline" onClick={() => navigate("/competitions")}>
            查看全部设项
          </Button>
        </CardHeader>
        <CardContent className="grid gap-2">
          {disciplines.map((d, i) => {
            const st = statusText[d.status] ?? statusText.draft;
            const dEntries = entries.filter((e) => e.disciplineId === d.id);
            const dLocked = dEntries.filter((e) => e.rosterStatus === "locked").length;
            const gradeStat = publishStats.byGrade[i];
            const submitted = gradeStat
              ? Math.max(gradeStat.submitted, dLocked)
              : dEntries.filter((e) => e.rosterStatus !== "pending").length;
            return (
              <div
                key={d.id}
                className="grid grid-cols-[1.4fr_1fr_1fr_1fr_auto] items-center gap-3 rounded-lg border px-3.5 py-2.5 transition-colors hover:bg-muted/30"
              >
                <div>
                  <div className="text-[12.5px] font-medium">{d.name}</div>
                  <div className="text-[10.5px] text-muted-foreground">
                    {dEntries.length} 队 · {d.stages} · 共 {d.matches} 场
                  </div>
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  报名 {submitted}/{dEntries.length}
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  名单锁定 {dLocked}/{dEntries.length}
                </div>
                <div>
                  <Badge variant={st.variant} className="h-5 px-2 text-[10.5px]">
                    {st.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => navigate(`/entries/${d.id}`)}>
                    参赛队
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => navigate(`/discipline/${d.id}`)}>
                    配置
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
