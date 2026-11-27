import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarClock, ClipboardCheck, Trophy, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { competition, disciplines, publishStats, todos } from "@/lib/data";

const stats = [
  { label: "设项", value: "4", hint: "每年级一个", icon: Trophy },
  { label: "参赛单位", value: "30", hint: "班级已登记", icon: Users },
  { label: "比赛场次", value: "30", hint: "已生成对阵", icon: CalendarClock },
  { label: "报名提交", value: "21 / 30", hint: "9 个班待提交", icon: ClipboardCheck },
];

const statusText: Record<string, { label: string; variant: "success" | "warning" | "info" | "muted" }> = {
  ready: { label: "名单已锁定", variant: "success" },
  reviewing: { label: "名单审核中", variant: "warning" },
  registering: { label: "报名进行中", variant: "info" },
  draft: { label: "草稿", variant: "muted" },
};

export function DashboardPage() {
  const navigate = useNavigate();
  return (
    <div className="grid gap-5">

      <div className="grid grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="surface">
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
              { label: "参赛单位登记", value: 100, hint: "30 / 30" },
              { label: "报名与名单锁定", value: 62, hint: "16 / 30 已锁定" },
              { label: "阶段与对阵", value: 88, hint: "3 / 4 设项已生成" },
              { label: "赛程排期", value: 83, hint: "25 / 30 场已排" },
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
              距首场比赛（11-24）还有 4 天。六年级循环赛阶段待生成，五年级半决赛轮次尚未排期，是当前两个卡点。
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
            const st = statusText[d.status];
            const gradeStat = publishStats.byGrade[i];
            return (
              <div
                key={d.id}
                className="grid grid-cols-[1.4fr_1fr_1fr_1fr_auto] items-center gap-3 rounded-lg border px-3.5 py-2.5"
              >
                <div>
                  <div className="text-[12.5px] font-medium">{d.name}</div>
                  <div className="text-[10.5px] text-muted-foreground">
                    {d.teams} 队 · {d.stages} · 共 {d.matches} 场
                  </div>
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  报名 {gradeStat.submitted}/{gradeStat.total}
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  名单锁定 {gradeStat.locked}/{gradeStat.total}
                </div>
                <div>
                  <Badge variant={st.variant} className="h-5 px-2 text-[10.5px]">
                    {st.label}
                  </Badge>
                </div>
                <Button size="sm" variant="ghost" onClick={() => navigate("/discipline")}>
                  进入
                </Button>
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
