import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarArrowUp,
  CalendarDays,
  CheckCircle2,
  Download,
  MapPin,
  SlidersHorizontal,
  Sparkles,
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
import { Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type MatchItem } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  batchUpdateMatchSchedules,
  calcDurationMinutes,
  formatBlackoutRange,
  getMergedMatches,
  isDateInBlackout,
  updateMatchSchedule,
  usePrototypeState,
  type BlackoutItem,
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

function findBlackoutReason(dateShort: string, blackouts: BlackoutItem[]) {
  for (const b of blackouts) {
    if (isDateInBlackout(dateShort, b)) return b.reason;
  }
  return null;
}

export function SchedulePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialView = searchParams.get("view") ?? "day";
  const [view, setView] = React.useState(initialView);
  const [activeDate, setActiveDate] = React.useState("11-24");
  const [disciplineFilter, setDisciplineFilter] = React.useState("all");

  // 一键自动排期弹窗
  const [autoOpen, setAutoOpen] = React.useState(false);
  const [autoScope, setAutoScope] = React.useState<"unscheduled" | "reset">("unscheduled");
  const [autoDiscipline, setAutoDiscipline] = React.useState("all");
  const [autoStartDate, setAutoStartDate] = React.useState("12-01");
  const [avoidSameDay, setAvoidSameDay] = React.useState(true);

  // 批量顺延弹窗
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

  // 单场调场弹窗
  const [editing, setEditing] = React.useState<MatchItem | null>(null);
  const [pickDate, setPickDate] = React.useState("12-01");
  const [pickTime, setPickTime] = React.useState("11:20");
  const [pickVenue, setPickVenue] = React.useState("东场地");

  const realMatches = allMatches.filter((m) => m.status !== "locked");
  const unscheduledMatches = realMatches.filter((m) => !m.date || !m.time || !m.venue);
  const scheduledMatches = realMatches.filter((m) => m.date && m.time && m.venue);

  const validCalendarDates = React.useMemo(
    () => BASE_DATES.filter((d) => !findBlackoutReason(d, blackouts)),
    [blackouts]
  );

  const visibleDates = React.useMemo(() => {
    const used = new Set(scheduledMatches.map((m) => m.date).filter(Boolean) as string[]);
    return Array.from(new Set([...BASE_DATES.slice(0, 9), ...used])).sort();
  }, [scheduledMatches]);

  const disciplineOf = (id: string) => disciplines.find((d) => d.id === id);
  const disciplineNameOf = (id: string) =>
    disciplineOf(id)?.name.replace("混合五人制", "") ?? id;

  // 检查某场已排比赛是否存在「资源失效 / 禁赛冲突」（修改场地或禁赛日时不自动删比赛，只标警示）
  const resourceWarningOf = React.useCallback(
    (m: MatchItem): string | null => {
      if (!m.date || !m.time || !m.venue) return null;
      const bReason = findBlackoutReason(m.date, blackouts);
      if (bReason) return `落在禁赛日（${bReason}）`;
      const v = venues.find((x) => x.name === m.venue);
      if (!v || v.status !== "可用") return `场地「${m.venue}」已停用`;
      const d = disciplines.find((x) => x.id === m.disciplineId);
      if (d && !v.supportedFormats.includes(d.format)) return `场地不支持${d.format}`;
      const slot = timeSlots.find((s) => s.startTime === m.time);
      if (slot && !slot.venueIds.includes(v.id)) return `该时段未开放${v.name}`;
      return null;
    },
    [blackouts, venues, disciplines, timeSlots]
  );

  const resourceConflicts = React.useMemo(
    () =>
      scheduledMatches
        .map((m) => ({ match: m, warning: resourceWarningOf(m) }))
        .filter((x) => Boolean(x.warning)),
    [scheduledMatches, resourceWarningOf]
  );

  const filteredMatches =
    disciplineFilter === "all"
      ? realMatches
      : realMatches.filter((m) => m.disciplineId === disciplineFilter);

  const dayMatches = filteredMatches.filter((m) => m.date === activeDate);

  const openScheduleModal = (m: MatchItem) => {
    setEditing(m);
    setPickDate(m.date ?? "12-01");
    setPickTime(m.time ?? timeSlots[0]?.startTime ?? "11:20");
    setPickVenue(m.venue ?? venues.find((v) => v.status === "可用")?.name ?? "东场地");
  };

  // 单场调场实时冲突校验（禁赛日 / 场地停用 / 时段未开放该场地 / 人制不兼容 / 同场地同时段 / 同队同时段）
  const conflictMessage = React.useMemo(() => {
    if (!editing) return null;
    const blackoutReason = findBlackoutReason(pickDate, blackouts);
    if (blackoutReason) {
      return `阻断：${pickDate} 为特殊禁赛日（${blackoutReason}），不可安排比赛。`;
    }
    const venueObj = venues.find((v) => v.name === pickVenue);
    if (!venueObj || venueObj.status !== "可用") {
      return `阻断：场地「${pickVenue}」当前已停用，请先在「场地与时段」中启用或改选其他场地。`;
    }
    const disc = disciplines.find((d) => d.id === editing.disciplineId);
    if (disc && !venueObj.supportedFormats.includes(disc.format)) {
      return `阻断：场地「${pickVenue}」仅支持 ${venueObj.supportedFormats.join("、")}，不兼容本场${disc.format}。`;
    }
    const slotObj = timeSlots.find((s) => s.startTime === pickTime);
    if (slotObj && !slotObj.venueIds.includes(venueObj.id)) {
      return `阻断：「${slotObj.name}」未开放「${venueObj.name}」，请调整时段或场地。`;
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
  }, [editing, pickDate, pickTime, pickVenue, realMatches, blackouts, venues, disciplines, timeSlots]);

  const handleSaveSchedule = () => {
    if (!editing || conflictMessage) return;
    updateMatchSchedule(editing.id, { date: pickDate, time: pickTime, venue: pickVenue });
    toast.success(`第 ${editing.code} 场已排至 ${pickDate} ${pickTime} · ${pickVenue}`);
    setEditing(null);
  };

  // 一键自动排期（严格读取「场地与时段」结构化绑定关系）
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

    const startIdx = Math.max(0, validCalendarDates.indexOf(autoStartDate));
    const candidateDates = validCalendarDates.slice(startIdx);
    const updates: Record<string, { date: string; time: string; venue: string }> = {};
    let scheduledCount = 0;

    for (const m of autoTargetMatches) {
      const disc = disciplines.find((d) => d.id === m.disciplineId);
      const teams = [m.home, m.away].filter(isRealTeam);
      let placed = false;

      for (const date of candidateDates) {
        if (avoidSameDay && teams.some((t) => teamDateMap.get(t)?.has(date))) {
          continue;
        }
        for (const slot of timeSlots) {
          const time = slot.startTime;
          if (teams.some((t) => teamSlotMap.get(t)?.has(`${date}|${time}`))) {
            continue;
          }
          // 仅遍历该时段实际开放、状态可用、且兼容设项人制的场地
          const eligibleVenues = venues.filter(
            (v) =>
              v.status === "可用" &&
              slot.venueIds.includes(v.id) &&
              (!disc || v.supportedFormats.includes(disc.format))
          );

          for (const venue of eligibleVenues) {
            const key = `${date}|${time}|${venue.name}`;
            if (occupiedSlots.has(key)) continue;

            occupiedSlots.add(key);
            teams.forEach((t) => {
              if (!teamDateMap.has(t)) teamDateMap.set(t, new Set());
              teamDateMap.get(t)!.add(date);
              if (!teamSlotMap.has(t)) teamSlotMap.set(t, new Set());
              teamSlotMap.get(t)!.add(`${date}|${time}`);
            });
            updates[m.id] = { date, time, venue: venue.name };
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
      toast.success(`一键自动排期完成：已落位 ${scheduledCount} 场比赛（可随时单场调场微调）`);
    } else {
      toast.warning("当前可用场地或时段槽位不足，请前往「场地与时段」检查配置");
    }
    setAutoOpen(false);
  };

  // 按日批量顺延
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
    toast.success(`已将 ${shiftFromDate} 起的 ${shiftAffectedMatches.length} 场比赛顺延 ${shiftDays} 个有效比赛日`);
    setShiftOpen(false);
  };

  const renderMatchRow = (m: MatchItem) => {
    const warn = resourceWarningOf(m);
    return (
      <div
        key={m.id}
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 transition-colors hover:bg-muted/30",
          warn && "border-amber-300 bg-amber-50/50"
        )}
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
        {warn ? (
          <Badge variant="warning">{warn}</Badge>
        ) : (
          <Badge variant={statusText[m.status].variant}>{statusText[m.status].label}</Badge>
        )}
        <Button size="sm" variant="ghost" onClick={() => openScheduleModal(m)}>
          <SlidersHorizontal className="h-3 w-3" />
          {m.date ? "调场" : "排期"}
        </Button>
      </div>
    );
  };

  return (
    <div className="grid gap-5">
      {/* 精简清爽的顶部操作栏：只保留 3 个核心动作 */}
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
              className="w-[155px]"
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
              variant="outline"
              onClick={() => toast.info("已导出赛程表（Excel + A4 打印版 PDF）")}
            >
              <Download className="h-3.5 w-3.5" />
              导出赛程
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShiftOpen(true)}>
              <CalendarArrowUp className="h-3.5 w-3.5" />
              批量顺延
            </Button>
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
          </div>
        </CardContent>

        {view === "day" && (
          <div className="flex flex-wrap items-center gap-1.5 border-t px-4 py-2.5">
            {visibleDates.map((d) => {
              const count = filteredMatches.filter((m) => m.date === d).length;
              const isBlackout = Boolean(findBlackoutReason(d, blackouts));
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDate(d)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                    activeDate === d
                      ? "bg-primary font-medium text-primary-foreground"
                      : isBlackout
                        ? "bg-amber-50 text-amber-800"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span>{d}</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      activeDate === d ? "text-primary-foreground/80" : "opacity-70"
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
            timeSlots.map((slot) => {
              const slotMatches = dayMatches.filter((m) => m.time === slot.startTime);
              const openVenues = venues.filter((v) => slot.venueIds.includes(v.id));
              return (
                <Card key={slot.id} className="surface">
                  <CardHeader className="flex-row items-center justify-between pb-3">
                    <CardTitle className="flex items-center gap-2 text-[13.5px]">
                      <CalendarDays className="h-4 w-4 text-primary" />
                      {activeDate} · {slot.name}
                      <span className="text-[11px] font-normal tabular-nums text-muted-foreground">
                        {slot.startTime}–{slot.endTime}（{calcDurationMinutes(slot.startTime, slot.endTime)} 分钟）
                      </span>
                    </CardTitle>
                    <span className="text-[11px] text-muted-foreground">
                      已排 {slotMatches.length} / {openVenues.length} 块开放场地
                    </span>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {openVenues.map((v) => {
                      const m = slotMatches.find((item) => item.venue === v.name);
                      const warn = m ? resourceWarningOf(m) : null;
                      return (
                        <div
                          key={v.id}
                          className={cn(
                            "rounded-lg border p-3 transition-colors",
                            warn
                              ? "border-amber-300 bg-amber-50/50"
                              : m
                                ? "bg-background/60 hover:border-primary/40"
                                : "border-dashed bg-muted/20"
                          )}
                        >
                          <div className="mb-2 flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                              <MapPin className="h-3 w-3 text-primary" />
                              {v.name} · {v.supportedFormats.join("/")}
                            </span>
                            {warn ? (
                              <Badge variant="warning">{warn}</Badge>
                            ) : m ? (
                              <Badge variant={statusText[m.status].variant}>{statusText[m.status].label}</Badge>
                            ) : v.status !== "可用" ? (
                              <Badge variant="muted">已停用</Badge>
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
                              <span>{v.status === "可用" ? "该场地当前时段空闲" : "场地已停用，不可排赛"}</span>
                              {v.status === "可用" && unscheduledMatches.length > 0 && (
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
              );
            })}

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
                        list.map((m) => {
                          const warn = resourceWarningOf(m);
                          return (
                            <div
                              key={m.id}
                              className={cn(
                                "flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 text-[12px]",
                                warn && "border-amber-300 bg-amber-50/50"
                              )}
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
                              {warn ? (
                                <Badge variant="warning">{warn}</Badge>
                              ) : (
                                <span className="text-[11px] text-muted-foreground">{m.round}</span>
                              )}
                              <Button size="sm" variant="ghost" onClick={() => openScheduleModal(m)}>
                                {m.date ? "调场" : "排期"}
                              </Button>
                            </div>
                          );
                        })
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
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-1.5 text-[13.5px]">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                排期状态与冲突提醒
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5 text-[12px]">
              {resourceConflicts.length > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 leading-relaxed text-amber-800">
                  检测到 <strong>{resourceConflicts.length}</strong> 场已排比赛与当前「场地与时段」配置冲突（如场地停用或落在禁赛日），请手动调场或批量顺延。
                </div>
              )}
              {unscheduledMatches.length > 0 ? (
                <div className="rounded-lg bg-amber-50 px-3 py-2.5 leading-relaxed text-amber-800">
                  仍有 <strong>{unscheduledMatches.length}</strong> 场比赛待排期，可点上方「一键自动排期」快速铺盘，或逐场点「排期」手动落位。
                </div>
              ) : resourceConflicts.length === 0 ? (
                <div className="rounded-lg bg-emerald-50 px-3 py-2.5 leading-relaxed text-emerald-700">
                  全部 {realMatches.length} 场比赛均已合规落位，无场地、时段、人制或禁赛冲突。
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="text-[13.5px]">当前引用场地与时段</CardTitle>
              <Button size="sm" variant="ghost" className="h-7 px-2 text-[11.5px] text-primary" onClick={() => navigate("/resources")}>
                去调整
                <ArrowRight className="h-3 w-3" />
              </Button>
            </CardHeader>
            <CardContent className="grid gap-2 text-[12px]">
              {[
                ["总场次（不含轮空）", String(realMatches.length)],
                ["已排期 / 待排期", `${scheduledMatches.length} / ${unscheduledMatches.length}`],
                ["可用场地", `${venues.filter((v) => v.status === "可用").length} 块`],
                ["开放时段", `${timeSlots.length} 个 / 日`],
                ["特殊禁赛日", blackouts.map(formatBlackoutRange).join("、") || "无"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="truncate font-medium">{v}</span>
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
              严格按「场地与时段」配置的开放场地、兼容人制与禁赛日自动填充；落位后任意场次仍可手动「调场」。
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
              自动校验场地人制兼容与时段开放场地并跳过特殊禁赛日。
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

      {/* 弹窗 2：按日批量顺延 */}
      <Dialog open={shiftOpen} onOpenChange={setShiftOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarArrowUp className="h-4 w-4 text-primary" />
              按日批量顺延
            </DialogTitle>
            <DialogDescription>
              遇到下雨或全校临时活动时，可将指定日期及之后的已排比赛整体向后平移，自动跳过常规非比赛日与特殊禁赛日。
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

      {/* 弹窗 3：单场手动调场 / 排期（严格校验场地/时段/人制/禁赛日/冲突） */}
      <Dialog open={Boolean(editing)} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              安排赛程 · 第 {editing?.code} 场（{editing?.home} vs {editing?.away}）
            </DialogTitle>
            <DialogDescription>
              实时校验特殊禁赛日、场地人制兼容、时段开放场地、同场地与同队冲突。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>比赛日</Label>
              <Select value={pickDate} onChange={(e) => setPickDate(e.target.value)}>
                {PICKABLE_DATES.map((d) => {
                  const reason = findBlackoutReason(d, blackouts);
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
                <Label>开放时段</Label>
                <Select value={pickTime} onChange={(e) => setPickTime(e.target.value)}>
                  {timeSlots.map((s) => (
                    <option key={s.id} value={s.startTime}>
                      {s.name} {s.startTime}–{s.endTime}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>比赛场地</Label>
                <Select value={pickVenue} onChange={(e) => setPickVenue(e.target.value)}>
                  {venues.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}（{v.supportedFormats.join("/")}）{v.status !== "可用" ? " [已停用]" : ""}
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
                全部规则校验通过：该时段场地开放、人制兼容且无时间冲突。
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
    </div>
  );
}
