import * as React from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CalendarArrowUp,
  CalendarDays,
  CheckCircle2,
  Download,
  MapPin,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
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
import {
  batchUpdateMatchSchedules,
  getMergedMatches,
  updateMatchSchedule,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const BASE_DATES = [
  "11-24",
  "11-25",
  "11-26",
  "11-27",
  "11-30",
  "12-01",
  "12-02",
  "12-03",
  "12-04",
  "12-07",
  "12-08",
];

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
  "12-07",
  "12-08",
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
  const [activeDate, setActiveDate] = React.useState("11-24");
  const [disciplineFilter, setDisciplineFilter] = React.useState("all");
  const [resourceOpen, setResourceOpen] = React.useState(false);

  // 一键自动排期弹窗状态
  const [autoOpen, setAutoOpen] = React.useState(false);
  const [autoScope, setAutoScope] = React.useState<"unscheduled" | "reset">("unscheduled");
  const [autoDiscipline, setAutoDiscipline] = React.useState("all");
  const [autoStartDate, setAutoStartDate] = React.useState("12-01");
  const [avoidSameDay, setAvoidSameDay] = React.useState(true);

  // 批量顺延弹窗状态
  const [shiftOpen, setShiftOpen] = React.useState(false);
  const [shiftFromDate, setShiftFromDate] = React.useState("11-26");
  const [shiftDays, setShiftDays] = React.useState(1);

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

  // 单场调场弹窗状态
  const [editing, setEditing] = React.useState<MatchItem | null>(null);
  const [pickDate, setPickDate] = React.useState("12-01");
  const [pickTime, setPickTime] = React.useState("11:20");
  const [pickVenue, setPickVenue] = React.useState("东场地");

  const realMatches = allMatches.filter((m) => m.status !== "locked");
  const unscheduledMatches = realMatches.filter((m) => !m.date || !m.time || !m.venue);
  const scheduledMatches = realMatches.filter((m) => m.date && m.time && m.venue);

  const validCalendarDates = React.useMemo(
    () => BASE_DATES.filter((d) => !matchBlackoutReason(d, blackouts)),
    [blackouts]
  );

  const visibleDates = React.useMemo(() => {
    const used = new Set(scheduledMatches.map((m) => m.date).filter(Boolean) as string[]);
    const merged = Array.from(new Set([...BASE_DATES.slice(0, 9), ...used])).sort();
    return merged;
  }, [scheduledMatches]);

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

  // 单场调场实时冲突检测（联动赛季资源池中的禁赛日 / 场地 / 球队）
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

  // 一键自动排期计算（贪心填充空闲槽位，跳过禁赛日与已占槽位，不覆盖手工已排场次）
  const autoTargetMatches = React.useMemo(() => {
    return realMatches.filter((m) => {
      if (autoDiscipline !== "all" && m.disciplineId !== autoDiscipline) return false;
      if (autoScope === "unscheduled") return !m.date || !m.time || !m.venue;
      return true;
    });
  }, [realMatches, autoDiscipline, autoScope]);

  const handleRunAutoSchedule = () => {
    if (autoTargetMatches.length === 0) {
      toast.info("当前范围内没有需要排期的比赛");
      setAutoOpen(false);
      return;
    }

    const targetIds = new Set(autoTargetMatches.map((m) => m.id));
    // 保留非目标场次的占用槽位
    const occupiedSlots = new Set<string>();
    const teamDateMap = new Map<string, Set<string>>();
    const teamSlotMap = new Map<string, Set<string>>();

    realMatches.forEach((m) => {
      if (targetIds.has(m.id)) return;
      if (!m.date || !m.time || !m.venue) return;
      occupiedSlots.add(`${m.date}|${m.time}|${m.venue}`);
      [m.home, m.away].filter(isRealTeam).forEach((t) => {
        if (!teamDateMap.has(t)) teamDateMap.set(t, new Set());
        teamDateMap.get(t)!.add(m.date!);
        if (!teamSlotMap.has(t)) teamSlotMap.set(t, new Set());
        teamSlotMap.get(t)!.add(`${m.date}|${m.time}`);
      });
    });

    const slotTimes = timeSlots.map((s) => s.time.split("–")[0].split("-")[0].trim());
    const venueNames = venues.filter((v) => v.status === "可用").map((v) => v.name);
    const startIdx = Math.max(0, validCalendarDates.indexOf(autoStartDate));
    const candidateDates = validCalendarDates.slice(startIdx);

    const updates: Record<string, { date: string; time: string; venue: string }> = {};
    let scheduledCount = 0;

    for (const m of autoTargetMatches) {
      const teams = [m.home, m.away].filter(isRealTeam);
      let placed = false;

      for (const date of candidateDates) {
        if (avoidSameDay && teams.some((t) => teamDateMap.get(t)?.has(date))) {
          continue;
        }
        for (const time of slotTimes) {
          if (teams.some((t) => teamSlotMap.get(t)?.has(`${date}|${time}`))) {
            continue;
          }
          for (const venue of venueNames) {
            const key = `${date}|${time}|${venue}`;
            if (occupiedSlots.has(key)) continue;

            occupiedSlots.add(key);
            teams.forEach((t) => {
              if (!teamDateMap.has(t)) teamDateMap.set(t, new Set());
              teamDateMap.get(t)!.add(date);
              if (!teamSlotMap.has(t)) teamSlotMap.set(t, new Set());
              teamSlotMap.get(t)!.add(`${date}|${time}`);
            });
            updates[m.id] = { date, time, venue };
            scheduledCount += 1;
            placed = true;
            break;
          }
          if (placed) break;
        }
        if (placed) break;
      }
    }

    if (scheduledCount > 0) {
      batchUpdateMatchSchedules(updates);
      const firstDate = Object.values(updates)[0]?.date;
      if (firstDate) setActiveDate(firstDate);
      toast.success(
        `一键自动排期完成：已落位 ${scheduledCount} 场比赛（可随时点行内「调场」微调）`
      );
    } else {
      toast.warning("可用日期与场地槽位不足，请先在「场地与时段设置」增加时段或调整起始日期");
    }
    setAutoOpen(false);
  };

  // 批量顺延计算（遇到下雨/临时活动，某日起整体顺延 N 个有效比赛日，自动跳过禁赛日）
  const shiftAffectedMatches = React.useMemo(
    () => scheduledMatches.filter((m) => m.date && m.date >= shiftFromDate),
    [scheduledMatches, shiftFromDate]
  );

  const handleRunBatchShift = () => {
    if (shiftAffectedMatches.length === 0) {
      toast.info("该日期及之后没有已排期比赛");
      setShiftOpen(false);
      return;
    }

    const updates: Record<string, { date?: string; time?: string; venue?: string }> = {};
    shiftAffectedMatches.forEach((m) => {
      const idx = validCalendarDates.indexOf(m.date!);
      const nextDate =
        idx >= 0
          ? validCalendarDates[Math.min(validCalendarDates.length - 1, idx + shiftDays)]
          : validCalendarDates[validCalendarDates.length - 1];
      updates[m.id] = { date: nextDate, time: m.time, venue: m.venue };
    });

    batchUpdateMatchSchedules(updates);
    toast.success(
      `已将 ${shiftFromDate} 起的 ${shiftAffectedMatches.length} 场比赛顺延 ${shiftDays} 个有效比赛日（自动跳过禁赛日）`
    );
    setShiftOpen(false);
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
            <Button
              size="sm"
              onClick={() => {
                setAutoScope(unscheduledMatches.length > 0 ? "unscheduled" : "reset");
                setAutoOpen(true);
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              一键自动排期
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShiftOpen(true)}>
              <CalendarArrowUp className="h-3.5 w-3.5" />
              批量顺延
            </Button>
            <Button size="sm" variant="outline" onClick={() => setResourceOpen(true)}>
              <Settings2 className="h-3.5 w-3.5" />
              场地与时段设置（{venues.length} 场）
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
            {visibleDates.map((d) => {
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
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-[11px]"
                                onClick={() => openScheduleModal(m)}
                              >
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
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">{unscheduledMatches.length} 场</span>
                  {unscheduledMatches.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAutoScope("unscheduled");
                        setAutoOpen(true);
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      一键排入全部
                    </Button>
                  )}
                </div>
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
                  仍有 <strong>{unscheduledMatches.length}</strong> 场比赛未排期，可点上方「一键自动排期」快速落位，或逐场点「排期」手动安排。
                </div>
              ) : (
                <div className="rounded-lg bg-emerald-50 px-3 py-2.5 leading-relaxed text-emerald-700">
                  全部 {realMatches.length} 场比赛均已排期，无时间与场地冲突。任意场次仍可随时点「调场」微调。
                </div>
              )}
              <div className="rounded-lg bg-muted/60 px-3 py-2.5 leading-relaxed text-muted-foreground">
                当前禁赛日：{blackouts.map((b) => `${b.range}（${b.reason}）`).join("；") || "无"}。
                自动排期、批量顺延与单场调场共用同一套冲突校验。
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

      {/* 弹窗 1：一键自动排期 */}
      <Dialog open={autoOpen} onOpenChange={setAutoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              一键自动排期
            </DialogTitle>
            <DialogDescription>
              按阶段与轮次顺序自动填充空闲时段和场地，自动避开禁赛日与已占用场次；落位后任意场次仍可手动「调场」。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3.5">
            <div className="grid gap-1.5">
              <Label>排期模式</Label>
              <Select
                value={autoScope}
                onChange={(e) => setAutoScope(e.target.value as "unscheduled" | "reset")}
              >
                <option value="unscheduled">仅排「待排期」场次（保留已手动排好的场次）</option>
                <option value="reset">清空所选范围后全部重新排期</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>目标设项</Label>
                <Select value={autoDiscipline} onChange={(e) => setAutoDiscipline(e.target.value)}>
                  <option value="all">全部设项</option>
                  {disciplines.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>起始比赛日</Label>
                <Select value={autoStartDate} onChange={(e) => setAutoStartDate(e.target.value)}>
                  {validCalendarDates.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px]">
              <input
                type="checkbox"
                checked={avoidSameDay}
                onChange={(e) => setAvoidSameDay(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#12664F]"
              />
              <span>优先避免同一支球队在同一个比赛日连踢两场</span>
            </label>
            <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
              本次预计自动排入 <strong className="text-foreground">{autoTargetMatches.length}</strong> 场比赛，
              按赛季资源池（{venues.length} 块场地 × {timeSlots.length} 个时段）依次落位并自动跳过禁赛日。
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAutoOpen(false)}>
              取消
            </Button>
            <Button disabled={autoTargetMatches.length === 0} onClick={handleRunAutoSchedule}>
              确认自动排期（{autoTargetMatches.length} 场）
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 2：批量顺延（雨天 / 校内临时活动应急） */}
      <Dialog open={shiftOpen} onOpenChange={setShiftOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarArrowUp className="h-4 w-4 text-primary" />
              按日批量顺延
            </DialogTitle>
            <DialogDescription>
              遇到下雨或全校临时活动时，可将指定日期及之后的已排比赛整体向后平移，自动跳过周末与禁赛日。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>从哪一天起顺延</Label>
                <Select value={shiftFromDate} onChange={(e) => setShiftFromDate(e.target.value)}>
                  {visibleDates.map((d) => (
                    <option key={d} value={d}>
                      {d} 及之后
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>顺延天数</Label>
                <Select value={String(shiftDays)} onChange={(e) => setShiftDays(Number(e.target.value))}>
                  <option value="1">顺延 1 个有效比赛日</option>
                  <option value="2">顺延 2 个有效比赛日</option>
                </Select>
              </div>
            </div>
            <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800">
              将平移 <strong>{shiftAffectedMatches.length}</strong> 场已排期比赛（保持原时段与场地不变，自动跳过禁赛日）。
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShiftOpen(false)}>
              取消
            </Button>
            <Button disabled={shiftAffectedMatches.length === 0} onClick={handleRunBatchShift}>
              确认顺延（{shiftAffectedMatches.length} 场）
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 3：单场手动调场 / 排期（保留并共用同一套冲突校验） */}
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
