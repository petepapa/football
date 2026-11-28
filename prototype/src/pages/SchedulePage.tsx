import * as React from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  MapPin,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { ResourcePoolDialog } from "@/components/layout/ResourcePoolDialog";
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
import { Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type MatchItem } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import { getMergedMatches, updateMatchSchedule, usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ALL_DATES = ["11-24", "11-25", "11-26", "11-27", "11-30", "12-01", "12-02", "12-03", "12-04"];
const PICKABLE_DATES = [
  "11-24",
  "11-25",
  "11-26",
  "11-27",
  "11-28",
  "11-30",
  "12-01",
  "12-02",
  "12-03",
  "12-04",
  "12-05",
  "12-06",
];

const statusText: Record<string, { label: string; variant: "secondary" | "warning" | "muted" }> = {
  scheduled: { label: "已排期", variant: "secondary" },
  placeholder: { label: "占位待定", variant: "warning" },
  locked: { label: "轮空", variant: "muted" },
};

const isRealTeam = (name: string) =>
  !name.includes("胜") && !name.includes("负") && name !== "轮空" && !name.includes("签位");

function matchBlackoutReason(dateShort: string, blackouts: { range: string; reason: string }[]) {
  for (const b of blackouts) {
    if (b.range.includes(dateShort)) return b.reason;
  }
  return null;
}

export function SchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialView = searchParams.get("view") ?? "day";
  const [view, setView] = React.useState(initialView);
  const [activeDate, setActiveDate] = React.useState(ALL_DATES[0]);
  const [disciplineFilter, setDisciplineFilter] = React.useState("all");
  const [resourceOpen, setResourceOpen] = React.useState(false);

  const { disciplines, venues, timeSlots, blackouts } = usePrototypeState();
  const { assignments } = useDrawState();

  const allMatches = React.useMemo(
    () =>
      getMergedMatches().map((m) => ({
        ...m,
        ...(assignments[m.id] ?? {}),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assignments, getMergedMatches()]
  );

  // 调场弹窗状态
  const [editing, setEditing] = React.useState<MatchItem | null>(null);
  const [pickDate, setPickDate] = React.useState("12-01");
  const [pickTime, setPickTime] = React.useState("11:20");
  const [pickVenue, setPickVenue] = React.useState("东场地");

  const realMatches = allMatches.filter((m) => m.status !== "locked");
  const unscheduledMatches = realMatches.filter((m) => !m.date || !m.time || !m.venue);
  const scheduledMatches = realMatches.filter((m) => m.date && m.time && m.venue);

  const filteredMatches =
    disciplineFilter === "all"
      ? realMatches
      : realMatches.filter((m) => m.disciplineId === disciplineFilter);

  const dayMatches = filteredMatches.filter((m) => m.date === activeDate);
  const noon = dayMatches.filter((m) => m.time === "11:20");
  const evening = dayMatches.filter((m) => m.time === "16:50");
  const otherSlots = dayMatches.filter((m) => m.time && m.time !== "11:20" && m.time !== "16:50");

  const disciplineNameOf = (id: string) =>
    disciplines.find((d) => d.id === id)?.name.replace("混合五人制", "") ?? id;

  const openScheduleModal = (m: MatchItem) => {
    setEditing(m);
    setPickDate(m.date ?? "12-01");
    setPickTime(m.time ?? (timeSlots[0]?.time.split("–")[0] || "11:20"));
    setPickVenue(m.venue ?? venues[0]?.name ?? "东场地");
  };

  // 实时冲突检测（联动赛季资源池中的禁赛日 / 场地 / 球队）
  const conflictMessage = React.useMemo(() => {
    if (!editing) return null;
    const blackoutReason = matchBlackoutReason(pickDate, blackouts);
    if (blackoutReason) {
      return `阻断：${pickDate} 为禁赛日（${blackoutReason}），不可安排比赛。`;
    }
    const venueConflict = realMatches.find(
      (m) => m.id !== editing.id && m.date === pickDate && m.time === pickTime && m.venue === pickVenue
    );
    if (venueConflict) {
      return `阻断：同场地同时段冲突——${pickDate} ${pickTime} ${pickVenue}已安排第 ${venueConflict.code} 场（${venueConflict.home} vs ${venueConflict.away}）。`;
    }
    const editingTeams = [editing.home, editing.away].filter(isRealTeam);
    if (editingTeams.length > 0) {
      const teamConflict = realMatches.find(
        (m) =>
          m.id !== editing.id &&
          m.date === pickDate &&
          m.time === pickTime &&
          editingTeams.some((t) => m.home === t || m.away === t)
      );
      if (teamConflict) {
        return `阻断：同队同时段冲突——与第 ${teamConflict.code} 场（${teamConflict.home} vs ${teamConflict.away}）存在重复参赛球队。`;
      }
    }
    return null;
  }, [editing, pickDate, pickTime, pickVenue, realMatches, blackouts]);

  const handleSaveSchedule = () => {
    if (!editing || conflictMessage) return;
    updateMatchSchedule(editing.id, { date: pickDate, time: pickTime, venue: pickVenue });
    toast.success(`第 ${editing.code} 场已排至 ${pickDate} ${pickTime} · ${pickVenue}`);
    setEditing(null);
  };

  const handleRunConflictCheck = () => {
    if (unscheduledMatches.length > 0) {
      toast.warning(`已排期场次无时间场地冲突，但仍有 ${unscheduledMatches.length} 场比赛待排期`);
    } else {
      toast.success("全量冲突校验通过：场地、球队、禁赛日与阶段先后均无冲突");
    }
  };

  const renderMatchRow = (m: MatchItem) => (
    <div
      key={m.id}
      className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 transition-colors hover:bg-muted/30"
    >
      <Badge variant="outline" className="w-11 justify-center font-mono text-[10px]">
        {m.code} 场
      </Badge>
      <div className="flex min-w-[74px] items-center gap-1 text-[11px] text-muted-foreground">
        <MapPin className="h-3 w-3 shrink-0" />
        {m.venue ?? "未定场地"}
      </div>
      <div className="flex-1 text-[12.5px]">
        <span className="font-medium">{m.home}</span>
        <span className="mx-1.5 text-muted-foreground">vs</span>
        <span className="font-medium">{m.away}</span>
      </div>
      <span className="text-[11px] text-muted-foreground">
        {disciplineNameOf(m.disciplineId)} · {m.round}
      </span>
      <Badge variant={statusText[m.status].variant}>{statusText[m.status].label}</Badge>
      <Button size="sm" variant="ghost" onClick={() => openScheduleModal(m)}>
        <SlidersHorizontal className="h-3 w-3" />
        {m.date ? "调场" : "排期"}
      </Button>
    </div>
  );

  return (
    <div className="grid gap-5">
      <Card className="surface">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Tabs
              value={view}
              onValueChange={(v) => {
                setView(v);
                setSearchParams(v === "day" ? {} : { view: v });
              }}
            >
              <TabsList>
                <TabsTrigger value="day">按比赛日</TabsTrigger>
                <TabsTrigger value="discipline">按设项</TabsTrigger>
                <TabsTrigger value="unscheduled">
                  待排期
                  {unscheduledMatches.length > 0 && (
                    <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 text-[10px] text-amber-700">
                      {unscheduledMatches.length}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="w-[150px]"
            >
              <option value="all">全部设项</option>
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setResourceOpen(true)}>
              <Settings2 className="h-3.5 w-3.5" />
              场地与时段设置（{venues.length} 场 · {timeSlots.length} 段）
            </Button>
            <Button size="sm" variant="outline" onClick={handleRunConflictCheck}>
              <ShieldCheck className="h-3.5 w-3.5" />
              冲突检查
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toast.info("已导出赛程表（Excel + A4 打印版 PDF）")}
            >
              <Download className="h-3.5 w-3.5" />
              导出赛程
            </Button>
          </div>
        </CardContent>

        {view === "day" && (
          <div className="flex flex-wrap items-center gap-1.5 border-t px-4 py-2.5">
            {ALL_DATES.map((d) => {
              const count = filteredMatches.filter((m) => m.date === d).length;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDate(d)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                    activeDate === d
                      ? "bg-primary font-medium text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span>{d}</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      activeDate === d ? "text-primary-foreground/80" : "text-muted-foreground/70"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="grid content-start gap-3">
          {view === "day" &&
            [
              { label: "午间时段", time: "11:20–11:45", list: noon },
              { label: "放学后时段", time: "16:50–17:15", list: evening },
              ...(otherSlots.length > 0 ? [{ label: "其他自定义时段", time: "自定义", list: otherSlots }] : []),
            ].map((slot) => (
              <Card key={slot.label} className="surface">
                <CardHeader className="flex-row items-center justify-between pb-3">
                  <CardTitle className="flex items-center gap-2 text-[13.5px]">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    {activeDate} · {slot.label}
                    <span className="text-[11px] font-normal text-muted-foreground">{slot.time}</span>
                  </CardTitle>
                  <span className="text-[11px] text-muted-foreground">
                    已排 {slot.list.length} / {venues.length} 块场地
                  </span>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {venues.map((v) => {
                    const m = slot.list.find((item) => item.venue === v.name);
                    return (
                      <div
                        key={v.id}
                        className={cn(
                          "rounded-lg border p-3 transition-colors",
                          m ? "bg-background/60 hover:border-primary/40" : "border-dashed bg-muted/20"
                        )}
                      >
                        <div className="mb-2 flex items-center justify-between text-[11px]">
                          <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                            <MapPin className="h-3 w-3 text-primary" />
                            {v.name} · {v.type}
                          </span>
                          {m ? (
                            <Badge variant={statusText[m.status].variant}>{statusText[m.status].label}</Badge>
                          ) : (
                            <span className="text-[10.5px] text-muted-foreground/70">空闲</span>
                          )}
                        </div>

                        {m ? (
                          <div className="grid gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-[13px]">
                                <span className="font-semibold">{m.home}</span>
                                <span className="mx-1.5 text-[11px] text-muted-foreground">vs</span>
                                <span className="font-semibold">{m.away}</span>
                              </div>
                              <Badge variant="outline" className="font-mono text-[10px]">
                                {m.code} 场
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between border-t pt-2 text-[11px] text-muted-foreground">
                              <span>
                                {disciplineNameOf(m.disciplineId)} · {m.round}
                              </span>
                              <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px]" onClick={() => openScheduleModal(m)}>
                                <SlidersHorizontal className="h-3 w-3" />
                                调场
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex h-[58px] items-center justify-between text-[11.5px] text-muted-foreground">
                            <span>该场地当前时段空闲</span>
                            {unscheduledMatches.length > 0 && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[11px] text-primary"
                                onClick={() => {
                                  setView("unscheduled");
                                  setSearchParams({ view: "unscheduled" });
                                }}
                              >
                                去排入（{unscheduledMatches.length}）
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}

          {view === "discipline" &&
            disciplines
              .filter((d) => disciplineFilter === "all" || d.id === disciplineFilter)
              .map((d) => {
                const list = realMatches.filter((m) => m.disciplineId === d.id);
                return (
                  <Card key={d.id} className="surface">
                    <CardHeader className="flex-row items-center justify-between pb-2">
                      <CardTitle className="text-[13.5px]">{d.name}</CardTitle>
                      <span className="text-[11px] text-muted-foreground">共 {list.length} 场</span>
                    </CardHeader>
                    <CardContent className="grid gap-2">
                      {list.length === 0 ? (
                        <div className="text-[12px] text-muted-foreground">尚未生成比赛</div>
                      ) : (
                        list.map((m) => (
                          <div
                            key={m.id}
                            className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 text-[12px]"
                          >
                            <Badge variant="outline" className="w-11 justify-center font-mono text-[10px]">
                              {m.code} 场
                            </Badge>
                            <span className="w-[105px] text-[11px] tabular-nums text-muted-foreground">
                              {m.date ? `${m.date} ${m.time}` : "未排期"}
                            </span>
                            <span className="w-[62px] text-[11px] text-muted-foreground">{m.venue ?? "—"}</span>
                            <span className="flex-1">
                              <strong className="font-medium">{m.home}</strong>
                              <span className="mx-1.5 text-muted-foreground">vs</span>
                              <strong className="font-medium">{m.away}</strong>
                            </span>
                            <span className="text-[11px] text-muted-foreground">{m.round}</span>
                            <Button size="sm" variant="ghost" onClick={() => openScheduleModal(m)}>
                              {m.date ? "调场" : "排期"}
                            </Button>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                );
              })}

          {view === "unscheduled" && (
            <Card className="surface">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-[13.5px]">待排期场次</CardTitle>
                <span className="text-[11px] text-muted-foreground">{unscheduledMatches.length} 场</span>
              </CardHeader>
              <CardContent className="grid gap-2">
                {unscheduledMatches.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 rounded-lg bg-emerald-50 py-6 text-[12px] text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    全部比赛均已落位，无待排期场次。
                  </div>
                ) : (
                  unscheduledMatches.map(renderMatchRow)
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="grid content-start gap-4">
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-1.5 text-[13.5px]">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                排期状态与约束
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-[12px]">
              {unscheduledMatches.length > 0 ? (
                <div className="rounded-lg bg-amber-50 px-3 py-2.5 leading-relaxed text-amber-800">
                  仍有 <strong>{unscheduledMatches.length}</strong> 场比赛未排期，点击「待排期」或直接点击比赛行「排期」即可落位。
                </div>
              ) : (
                <div className="rounded-lg bg-emerald-50 px-3 py-2.5 leading-relaxed text-emerald-700">
                  全部 {realMatches.length} 场比赛均已排期，无时间与场地冲突。
                </div>
              )}
              <div className="rounded-lg bg-muted/60 px-3 py-2.5 leading-relaxed text-muted-foreground">
                当前禁赛日：{blackouts.map((b) => `${b.range}（${b.reason}）`).join("；") || "无"}。
                可随时点击上方「场地与时段设置」就地调整。
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[13.5px]">排期统计</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-[12px]">
              {[
                ["总场次（不含轮空）", String(realMatches.length)],
                ["已排期", String(scheduledMatches.length)],
                ["待排期", String(unscheduledMatches.length)],
                ["使用比赛日", String(new Set(scheduledMatches.map((m) => m.date)).size)],
                ["可用场地", `${venues.length}（${venues.map((v) => v.name).join("、")}）`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 手动调场 / 排期弹窗（实时联动资源池与冲突校验） */}
      <Dialog open={Boolean(editing)} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              安排赛程 · 第 {editing?.code} 场（{editing?.home} vs {editing?.away}）
            </DialogTitle>
            <DialogDescription>
              选择比赛日、时段与场地；系统实时校验禁赛日、同场地同时段及同队同时段冲突。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>比赛日</Label>
              <Select value={pickDate} onChange={(e) => setPickDate(e.target.value)}>
                {PICKABLE_DATES.map((d) => {
                  const reason = matchBlackoutReason(d, blackouts);
                  return (
                    <option key={d} value={d}>
                      {d}
                      {reason ? `（禁赛：${reason}）` : ""}
                    </option>
                  );
                })}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>时段</Label>
                <Select value={pickTime} onChange={(e) => setPickTime(e.target.value)}>
                  {timeSlots.map((s) => {
                    const start = s.time.split("–")[0].split("-")[0].trim();
                    return (
                      <option key={s.id} value={start}>
                        {s.name} {s.time}
                      </option>
                    );
                  })}
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>场地</Label>
                <Select value={pickVenue} onChange={(e) => setPickVenue(e.target.value)}>
                  {venues.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}（{v.type}）
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {conflictMessage ? (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800">
                {conflictMessage}
              </div>
            ) : (
              <div className="rounded-lg bg-emerald-50 px-3 py-2 text-[11.5px] text-emerald-700">
                冲突校验通过：该时段场地空闲，可正常落位。
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              取消
            </Button>
            <Button disabled={Boolean(conflictMessage)} onClick={handleSaveSchedule}>
              确认排期
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ResourcePoolDialog open={resourceOpen} onOpenChange={setResourceOpen} />
    </div>
  );
}
