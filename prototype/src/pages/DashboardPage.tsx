import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
  ImagePlus,
  MapPin,
  Pencil,
  ShieldBan,
  Trophy,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { season } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  getMatchExecution,
  getMergedMatches,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const COVER_THEMES = [
  { label: "绿茵深青", bg: "from-emerald-900 via-emerald-700 to-emerald-500" },
  { label: "阳光赛场", bg: "from-teal-900 via-emerald-800 to-lime-600" },
  { label: "夜战灯光", bg: "from-slate-900 via-emerald-900 to-teal-700" },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    disciplines,
    entries,
    closedDisciplineIds,
    venues,
    timeSlots,
    blackouts,
    regularWeekdays,
  } = usePrototypeState();
  const { drawnStages } = useDrawState();

  const [editOpen, setEditOpen] = React.useState(false);
  const [coverIdx, setCoverIdx] = React.useState(0);
  const initialInfo = {
    name: season.name,
    term: season.term,
    start: season.start,
    end: season.end,
    school: season.school,
    signature: season.school,
  };
  const [info, setInfo] = React.useState(initialInfo);
  const [draft, setDraft] = React.useState(initialInfo);

  const openEdit = () => {
    setDraft(info);
    setEditOpen(true);
  };
  const saveEdit = () => {
    setInfo(draft);
    setEditOpen(false);
    toast.success("赛事资料已更新");
  };

  const allMatches = getMergedMatches().filter((m) => m.status !== "locked");
  const lockedEntries = entries.filter((e) => e.rosterStatus === "locked").length;
  const unlockedEntries = entries.length - lockedEntries;
  const totalPlayers = entries.reduce((sum, e) => sum + e.rosterCount, 0);
  const scheduledMatches = allMatches.filter((m) => m.date && m.time && m.venue);
  const unscheduledCount = allMatches.length - scheduledMatches.length;

  const finishedMatches = allMatches.filter(
    (m) => getMatchExecution(m.id).state === "FINISHED"
  );
  const pendingScoreMatches = scheduledMatches.filter(
    (m) => getMatchExecution(m.id).state !== "FINISHED"
  );

  const readyToCloseDisciplines = disciplines.filter((d) => {
    const dm = allMatches.filter((m) => m.disciplineId === d.id);
    const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
    return dm.length > 0 && df === dm.length && !closedDisciplineIds.includes(d.id);
  });

  const disciplineStats = disciplines.reduce(
    (acc, d) => {
      const dm = allMatches.filter((m) => m.disciplineId === d.id);
      const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
      if (dm.length === 0) acc.unplanned += 1;
      else if (df === dm.length) acc.completed += 1;
      else acc.ongoing += 1;
      return acc;
    },
    { unplanned: 0, ongoing: 0, completed: 0 }
  );

  const disciplineSub = (() => {
    if (disciplines.length === 0) return "暂无设项";
    if (disciplineStats.completed === disciplines.length) return "全部已完赛";
    const parts: string[] = [];
    if (disciplineStats.ongoing > 0) parts.push(`进行中 ${disciplineStats.ongoing}`);
    if (disciplineStats.unplanned > 0) parts.push(`待编排 ${disciplineStats.unplanned}`);
    if (disciplineStats.completed > 0) parts.push(`已完赛 ${disciplineStats.completed}`);
    return parts.join(" · ");
  })();

  const matchSub = (() => {
    if (allMatches.length === 0) return "暂无比赛";
    if (finishedMatches.length === allMatches.length) return "全部已完赛";
    if (unscheduledCount > 0) {
      return `已完 ${finishedMatches.length} · 待排 ${unscheduledCount}`;
    }
    return `已完赛 ${finishedMatches.length} 场`;
  })();

  const allDisciplinesClosed =
    disciplines.length > 0 && closedDisciplineIds.length === disciplines.length;
  const awardSub = allDisciplinesClosed
    ? "全部已颁"
    : readyToCloseDisciplines.length > 0
      ? `${readyToCloseDisciplines.length} 项可颁`
      : "可颁 0 项";

  // 与移动端首页 100% 对齐的四张核心指标卡
  const stats = [
    {
      label: "设项",
      value: `${disciplines.length} 项`,
      hint: disciplineSub,
      icon: Trophy,
      path: "/football/competitions",
    },
    {
      label: "参赛",
      value: `${entries.length} 队`,
      hint: `${totalPlayers} 人 · 已锁 ${lockedEntries} 队`,
      icon: Users,
      path: "/football/registration",
    },
    {
      label: "比赛",
      value: `${allMatches.length} 场`,
      hint: matchSub,
      icon: CalendarRange,
      path: "/football/matches",
    },
    {
      label: "表彰",
      value: `${closedDisciplineIds.length}/${disciplines.length}`,
      valueSuffix: "已颁",
      hint: awardSub,
      highlight: readyToCloseDisciplines.length > 0,
      icon: Award,
      path: "/football/awards",
    },
  ];

  // 纯客观数据驱动待办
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
      text: `${pendingScoreMatches.length} 场已排期比赛待录入成绩`,
      path: "/football/matches?tab=pending",
      urgent: true,
    });
  }
  if (unscheduledCount > 0) {
    dynamicTodos.push({
      id: "todo-schedule",
      type: "赛程排期",
      text: `${unscheduledCount} 场比赛尚未安排日期与场地`,
      path: "/football/schedule",
      urgent: true,
    });
  }
  if (unlockedEntries > 0) {
    dynamicTodos.push({
      id: "todo-roster",
      type: "名单审核",
      text: `${unlockedEntries} 支班级球队名单待审核锁定`,
      path: "/football/registration",
      urgent: false,
    });
  }
  if (!drawnStages.has("s4")) {
    dynamicTodos.push({
      id: "todo-draw",
      type: "阶段编排",
      text: "六年级淘汰赛待抽签落位、循环赛阶段待生成",
      path: "/football/stages/d4",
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
        path: `/football/awards?discipline=${d.id}`,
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

  const availableVenuesCount = venues.filter((v) => v.status === "可用").length;

  return (
    <div className="grid gap-5">
      {/* 1. 顶部赛事名片卡（吸收原「赛事资料」全部基本信息、封面与资源摘要） */}
      <Card className="surface">
        <CardContent className="p-5">
          <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
            {/* 16:9 赛事封面缩略图 */}
            <div
              className={cn(
                "relative aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br shadow-xs transition-all",
                COVER_THEMES[coverIdx].bg
              )}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_22%,rgba(255,255,255,0.28),transparent_58%)]" />
              <div className="absolute bottom-2.5 left-3 right-3">
                <div className="text-[10px] text-white/75">
                  2026 秋季 · {COVER_THEMES[coverIdx].label}
                </div>
                <div className="truncate text-[12px] font-semibold text-white">{info.name}</div>
              </div>
            </div>

            {/* 右侧赛事信息与操作 */}
            <div className="flex min-w-0 flex-col justify-between gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-[16px] font-semibold tracking-tight">{info.name}</h2>
                    <Badge variant="secondary" className="text-[10.5px]">
                      {info.term}
                    </Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] md:grid-cols-4">
                    <div>
                      <span className="text-muted-foreground">主办学校：</span>
                      <span className="font-medium">{info.school}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">学校落款：</span>
                      <span className="font-medium">{info.signature}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">赛期：</span>
                      <span className="font-medium tabular-nums">
                        {info.start} 至 {info.end}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">常规比赛日：</span>
                      <span className="font-medium">
                        {regularWeekdays.length === 5 ? "周一至周五" : regularWeekdays.join("、")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => {
                      const next = (coverIdx + 1) % COVER_THEMES.length;
                      setCoverIdx(next);
                      toast.info(`已切换封面样式：${COVER_THEMES[next].label}`);
                    }}
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    更换封面
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={openEdit}>
                    <Pencil className="h-3.5 w-3.5" />
                    编辑资料
                  </Button>
                </div>
              </div>

              {/* 共享场地/时段/禁赛日速览条 */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11.5px]">
                <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    可用场地 <strong className="text-foreground">{availableVenuesCount}</strong> 块
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 text-primary" />
                    开放时段 <strong className="text-foreground">{timeSlots.length}</strong> 个
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldBan className="h-3.5 w-3.5 text-amber-600" />
                    特殊禁赛日 <strong className="text-foreground">{blackouts.length}</strong> 处
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/football/resources")}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  管理场地与时段
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. 四张核心指标卡（与移动端首页完全对齐：设项 / 参赛 / 比赛 / 表彰） */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card
              key={s.label}
              className="surface cursor-pointer transition-colors hover:border-primary/40"
              onClick={() => navigate(s.path)}
            >
              <CardContent className="flex items-start justify-between p-5">
                <div>
                  <div className="text-[11.5px] text-muted-foreground">{s.label}</div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-[22px] font-semibold leading-none tracking-tight tabular-nums">
                      {s.value}
                    </span>
                    {s.valueSuffix && (
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {s.valueSuffix}
                      </span>
                    )}
                  </div>
                  <div
                    className={cn(
                      "mt-1.5 text-[11px]",
                      s.highlight ? "font-medium text-primary" : "text-muted-foreground"
                    )}
                  >
                    {s.hint}
                  </div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 3. 中区：客观待处理事项 + 高频快捷入口与整体进度 */}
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
                  path: "/football/schedule",
                },
                {
                  label: "赛果录入",
                  desc: "录比分事件与更正",
                  icon: ClipboardCheck,
                  path: "/football/matches",
                },
                {
                  label: "数据统计",
                  desc: "积分射手与停赛预警",
                  icon: Award,
                  path: "/football/stats",
                },
                {
                  label: "导出秩序册",
                  desc: "PDF / Word 产物",
                  icon: BookOpen,
                  path: "/football/handbook",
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

      {/* 4. 下区：各设项独立进度（互不阻塞，可独立结项） */}
      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-4">
          <CardTitle>各设项独立进度</CardTitle>
          <Button size="sm" variant="outline" onClick={() => navigate("/football/competitions")}>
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
                      onClick={() => navigate(`/football/awards?discipline=${d.id}`)}
                    >
                      去确认奖项
                    </Button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">独立推进中</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => navigate("/football/schedule")}>
                    排期
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/football/matches?discipline=${d.id}`)}
                  >
                    录分
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/football/registration?discipline=${d.id}`)}
                  >
                    名单
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/football/stats?discipline=${d.id}`)}
                  >
                    榜单
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* 编辑赛事资料弹窗 */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑赛事资料</DialogTitle>
            <DialogDescription>保存后立即生效，用于展示站头图与秩序册封面。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>赛事名称</Label>
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>学年 / 学期</Label>
              <Input value={draft.term} onChange={(e) => setDraft({ ...draft, term: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>开始日期</Label>
                <Input value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label>结束日期</Label>
                <Input value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>主办学校</Label>
              <Input value={draft.school} onChange={(e) => setDraft({ ...draft, school: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>学校名称（落款）</Label>
              <Input
                value={draft.signature}
                onChange={(e) => setDraft({ ...draft, signature: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              取消
            </Button>
            <Button onClick={saveEdit}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
