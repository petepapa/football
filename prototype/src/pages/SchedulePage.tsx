import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarArrowUp,
  CalendarDays,
  CheckCircle2,
  Copy,
  Download,
  Filter,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Undo2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TeamSideBadge } from "@/components/TeamSideBadge";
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
  clearMatchSchedule,
  formatBlackoutRange,
  formatMatchDisplayName,
  getMatchExecution,
  getMergedMatches,
  isDateInBlackout,
  isMatchLockedForSchedule,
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
  placeholder: { label: "待定对阵", variant: "warning" },
  locked: { label: "轮空", variant: "muted" },
};

const isRealTeam = (name: string) =>
  !name.includes("胜") &&
  !name.includes("负") &&
  name !== "轮空" &&
  !name.includes("签位") &&
  !name.includes("组第") &&
  !name.includes("积分第");

function findBlackoutReason(dateShort: string, blackouts: BlackoutItem[]) {
  for (const b of blackouts) {
    if (isDateInBlackout(dateShort, b)) return b.reason;
  }
  return null;
}

/** 原型模拟当前日期：用于演示“排定日期早于今天且未录成绩的比赛默认跳过重排” */
const SIMULATED_TODAY = "11-26";

interface PreviewPlacedItem {
  match: MatchItem;
  oldDate?: string;
  oldTime?: string;
  oldVenue?: string;
  newDate: string;
  newTime: string;
  newVenue: string;
  changed: boolean;
  wasScheduled: boolean;
  wasManual: boolean;
}

interface PreviewPlan {
  placed: PreviewPlacedItem[];
  unplaced: { match: MatchItem; reason: string }[];
  skippedPastCount: number;
  skippedManualCount: number;
}

export function SchedulePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialView = searchParams.get("view") ?? "day";
  const [view, setView] = React.useState(initialView);
  const [activeDate, setActiveDate] = React.useState("11-24");
  const [disciplineFilter, setDisciplineFilter] = React.useState("all");

  // 一键自动排期 / 范围重排（两步：配置 → 试排预览）
  const [autoOpen, setAutoOpen] = React.useState(false);
  const [autoStep, setAutoStep] = React.useState<"config" | "preview">("config");
  const [autoScope, setAutoScope] = React.useState<"unscheduled" | "reset">("unscheduled");
  const [autoDiscipline, setAutoDiscipline] = React.useState("all");
  const [autoStartDate, setAutoStartDate] = React.useState(SIMULATED_TODAY);
  const [avoidSameDay, setAvoidSameDay] = React.useState(true);
  const [skipManual, setSkipManual] = React.useState(false);
  const [includePastDates, setIncludePastDates] = React.useState(false);
  const [previewPlan, setPreviewPlan] = React.useState<PreviewPlan | null>(null);

  // 批量顺延弹窗
  const [shiftOpen, setShiftOpen] = React.useState(false);
  const [shiftFromDate, setShiftFromDate] = React.useState("11-26");
  const [shiftDays, setShiftDays] = React.useState(1);

  const { disciplines, venues, timeSlots, blackouts, matchSchedules } = usePrototypeState();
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
    updateMatchSchedule(editing.id, { date: pickDate, time: pickTime, venue: pickVenue, manual: true });
    toast.success(`第 ${editing.code} 场已手动排至 ${pickDate} ${pickTime} · ${pickVenue}`);
    setEditing(null);
  };

  const handleUnscheduleSingle = () => {
    if (!editing) return;
    clearMatchSchedule(editing.id);
    toast.info(`第 ${editing.code} 场已移回「待排期」`);
    setEditing(null);
  };

  // 选定设项内「已过排定日期但未录成绩」的未开赛场次（默认跳过，防误洗已踢完待补录比赛）
  const pastUnrecordedInScope = React.useMemo(() => {
    return realMatches.filter((m) => {
      if (isMatchLockedForSchedule(m.id)) return false;
      if (autoDiscipline !== "all" && m.disciplineId !== autoDiscipline) return false;
      return Boolean(m.date && m.date < SIMULATED_TODAY);
    });
  }, [realMatches, autoDiscipline]);

  const manualInScope = React.useMemo(() => {
    return realMatches.filter((m) => {
      if (isMatchLockedForSchedule(m.id)) return false;
      if (autoDiscipline !== "all" && m.disciplineId !== autoDiscipline) return false;
      return Boolean(m.date && matchSchedules[m.id]?.manual);
    });
  }, [realMatches, autoDiscipline, matchSchedules]);

  // 一键自动排期 / 范围重排目标场次（仅限「未开始且未检录」场次）
  const autoTargetMatches = React.useMemo(() => {
    return realMatches.filter((m) => {
      if (isMatchLockedForSchedule(m.id)) return false;
      if (autoDiscipline !== "all" && m.disciplineId !== autoDiscipline) return false;
      if (autoScope === "unscheduled") return !m.date || !m.time || !m.venue;
      if (!includePastDates && m.date && m.date < SIMULATED_TODAY) return false;
      if (skipManual && m.date && matchSchedules[m.id]?.manual) return false;
      return true;
    });
  }, [realMatches, autoDiscipline, autoScope, includePastDates, skipManual, matchSchedules]);

  const autoScheduledInTarget = autoTargetMatches.filter((m) => m.date && m.time && m.venue).length;
  const autoManualInTarget = autoTargetMatches.filter((m) => m.date && matchSchedules[m.id]?.manual).length;

  /** 第一步：内存试排预览（不改动旧赛程） */
  const handleGeneratePreview = () => {
    if (autoTargetMatches.length === 0) {
      toast.info("当前范围内没有需要排期的未开赛比赛");
      return;
    }

    const targetIds = new Set(autoTargetMatches.map((m) => m.id));
    const occupiedSlots = new Set<string>();
    const teamDateMap = new Map<string, Set<string>>();
    const teamSlotMap = new Map<string, Set<string>>();

    // 未选中场次（以及被跳过保护的场次）均作为固定占用参与计算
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
    const placed: PreviewPlacedItem[] = [];
    const unplaced: { match: MatchItem; reason: string }[] = [];

    for (const m of autoTargetMatches) {
      const disc = disciplines.find((d) => d.id === m.disciplineId);
      const teams = [m.home, m.away].filter(isRealTeam);
      let ok = false;

      for (const date of candidateDates) {
        if (avoidSameDay && teams.some((t) => teamDateMap.get(t)?.has(date))) {
          continue;
        }
        for (const slot of timeSlots) {
          const time = slot.startTime;
          if (teams.some((t) => teamSlotMap.get(t)?.has(`${date}|${time}`))) {
            continue;
          }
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
            const wasScheduled = Boolean(m.date && m.time && m.venue);
            const changed = !wasScheduled || m.date !== date || m.time !== time || m.venue !== venue.name;
            placed.push({
              match: m,
              oldDate: m.date,
              oldTime: m.time,
              oldVenue: m.venue,
              newDate: date,
              newTime: time,
              newVenue: venue.name,
              changed,
              wasScheduled,
              wasManual: Boolean(matchSchedules[m.id]?.manual),
            });
            ok = true;
            break;
          }
          if (ok) break;
        }
        if (ok) break;
      }

      if (!ok) {
        unplaced.push({
          match: m,
          reason: `自 ${autoStartDate} 起无满足人制兼容与防撞场的空闲场地时段`,
        });
      }
    }

    setPreviewPlan({
      placed,
      unplaced,
      skippedPastCount: autoScope === "reset" && !includePastDates ? pastUnrecordedInScope.length : 0,
      skippedManualCount: autoScope === "reset" && skipManual ? manualInScope.length : 0,
    });
    setAutoStep("preview");
  };

  /** 第二步：确认一次替换写入（范围重排须全量排下才允许提交） */
  const handleConfirmApplyPreview = () => {
    if (!previewPlan || previewPlan.placed.length === 0) return;
    if (autoScope === "reset" && previewPlan.unplaced.length > 0) return;

    const updates: Record<string, { date: string; time: string; venue: string; manual: boolean }> = {};
    previewPlan.placed.forEach((p) => {
      updates[p.match.id] = {
        date: p.newDate,
        time: p.newTime,
        venue: p.newVenue,
        manual: false,
      };
    });
    batchUpdateMatchSchedules(updates);
    const firstDate = previewPlan.placed[0]?.newDate;
    if (firstDate) setActiveDate(firstDate);
    setAutoOpen(false);
    setAutoStep("config");
    setPreviewPlan(null);
    toast.success(
      autoScope === "reset"
        ? `范围重排已确认替换：共更新 ${previewPlan.placed.length} 场比赛`
        : `自动排期完成：已排入 ${previewPlan.placed.length} 场待排比赛`
    );
  };

  const handleCopyChangeNotice = () => {
    if (!previewPlan) return;
    const changedItems = previewPlan.placed.filter((p) => p.changed);
    if (changedItems.length === 0) {
      toast.info("本次方案无时间或场地变动的场次");
      return;
    }
    const lines = [
      "【校园足球赛程变更通知】以下比赛时间或场地有调整，请各位班主任/领队留意：",
      ...changedItems.map((p) => {
        const before = p.wasScheduled ? `${p.oldDate} ${p.oldTime} ${p.oldVenue}` : "待排期";
        return `• 场${p.match.code}（${p.match.home} vs ${p.match.away}）：原 ${before} → 改为 ${p.newDate} ${p.newTime} ${p.newVenue}`;
      }),
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    toast.success(`已复制 ${changedItems.length} 条变更通知，可直接粘贴至班主任群`);
  };

  // 按日批量顺延（跳过已完赛或已检录锁定场次）
  const shiftAffectedMatches = React.useMemo(
    () => scheduledMatches.filter((m) => m.date && m.date >= shiftFromDate && !isMatchLockedForSchedule(m.id)),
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
        <Badge variant="outline" className="justify-center text-[10.5px] font-medium">
          {formatMatchDisplayName(m, { disciplineName: disciplineNameOf(m.disciplineId) })}
        </Badge>
        <div className="flex min-w-[74px] items-center gap-1 text-[11px] text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" />
          {m.venue ?? "未定场地"}
        </div>
        <div className="flex flex-1 items-center gap-1.5 text-[12.5px]">
          <span className="font-medium">{m.home}</span>
          <TeamSideBadge side="home" matchId={m.id} size="sm" />
          <span className="mx-0.5 text-muted-foreground">vs</span>
          <TeamSideBadge side="away" matchId={m.id} size="sm" />
          <span className="font-medium">{m.away}</span>
        </div>
        {(() => {
          const exec = getMatchExecution(m.id);
          if (exec.state === "FINISHED") {
            return <Badge variant="success">已完赛 {exec.homeScore}:{exec.awayScore}</Badge>;
          }
          if (exec.checkedIn) {
            return <Badge variant="info">已检录锁定</Badge>;
          }
          if (warn) {
            return <Badge variant="warning">{warn}</Badge>;
          }
          return <Badge variant={statusText[m.status].variant}>{statusText[m.status].label}</Badge>;
        })()}
        <Button
          size="sm"
          variant="ghost"
          disabled={isMatchLockedForSchedule(m.id)}
          onClick={() => openScheduleModal(m)}
        >
          <SlidersHorizontal className="h-3 w-3" />
          {isMatchLockedForSchedule(m.id) ? "已锁定" : m.date ? "调场" : "排期"}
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
            <div className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/40 px-2.5 py-1">
              <Filter className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="text-[11.5px] font-medium text-muted-foreground">筛选</span>
              <Select
                value={disciplineFilter}
                onChange={(e) => setDisciplineFilter(e.target.value)}
                className="h-7 w-[148px] border-0 bg-transparent px-1 text-[12px] font-medium shadow-none focus-visible:ring-0"
              >
                <option value="all">全部设项</option>
                {disciplines.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>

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
                setAutoDiscipline(disciplineFilter);
                const defaultStart =
                  validCalendarDates.find((d) => d >= SIMULATED_TODAY) ?? validCalendarDates[0] ?? SIMULATED_TODAY;
                setAutoStartDate(defaultStart);
                setAutoStep("config");
                setPreviewPlan(null);
                setAutoOpen(true);
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              自动排期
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
                            {(() => {
                              const exec = m ? getMatchExecution(m.id) : undefined;
                              if (m && exec?.state === "FINISHED") {
                                return <Badge variant="success">已完赛 {exec.homeScore}:{exec.awayScore}</Badge>;
                              }
                              if (m && exec?.checkedIn) {
                                return <Badge variant="info">已检录锁定</Badge>;
                              }
                              if (warn) {
                                return <Badge variant="warning">{warn}</Badge>;
                              }
                              if (m) {
                                return <Badge variant={statusText[m.status].variant}>{statusText[m.status].label}</Badge>;
                              }
                              if (v.status !== "可用") {
                                return <Badge variant="muted">已停用</Badge>;
                              }
                              return <span className="text-[10.5px] text-muted-foreground/70">空闲</span>;
                            })()}
                          </div>

                          {m ? (
                            <div className="grid gap-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[13px]">
                                  <span className="font-semibold">{m.home}</span>
                                  <TeamSideBadge side="home" matchId={m.id} size="sm" />
                                  <span className="mx-0.5 text-[11px] text-muted-foreground">vs</span>
                                  <TeamSideBadge side="away" matchId={m.id} size="sm" />
                                  <span className="font-semibold">{m.away}</span>
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2 border-t pt-2 text-[11px] text-muted-foreground">
                                <span className="truncate">
                                  {formatMatchDisplayName(m, {
                                    disciplineName: disciplineNameOf(m.disciplineId),
                                  })}
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 px-2 text-[11px]"
                                  disabled={isMatchLockedForSchedule(m.id)}
                                  onClick={() => openScheduleModal(m)}
                                >
                                  <SlidersHorizontal className="h-3 w-3" />
                                  {isMatchLockedForSchedule(m.id) ? "已锁定" : "调场"}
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
                              <Badge variant="outline" className="justify-center text-[10.5px] font-medium">
                                {formatMatchDisplayName(m, { includeDiscipline: false })}
                              </Badge>
                              <span className="w-[105px] text-[11px] tabular-nums text-muted-foreground">
                                {m.date ? `${m.date} ${m.time}` : "未排期"}
                              </span>
                              <span className="w-[62px] text-[11px] text-muted-foreground">{m.venue ?? "—"}</span>
                              <span className="flex flex-1 items-center gap-1.5">
                                <strong className="font-medium">{m.home}</strong>
                                <TeamSideBadge side="home" matchId={m.id} size="sm" />
                                <span className="mx-0.5 text-muted-foreground">vs</span>
                                <TeamSideBadge side="away" matchId={m.id} size="sm" />
                                <strong className="font-medium">{m.away}</strong>
                              </span>
                              {(() => {
                                const exec = getMatchExecution(m.id);
                                if (exec.state === "FINISHED") {
                                  return <Badge variant="success">已完赛 {exec.homeScore}:{exec.awayScore}</Badge>;
                                }
                                if (exec.checkedIn) {
                                  return <Badge variant="info">已检录锁定</Badge>;
                                }
                                if (warn) {
                                  return <Badge variant="warning">{warn}</Badge>;
                                }
                                return <span className="text-[11px] text-muted-foreground">{m.round}</span>;
                              })()}
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isMatchLockedForSchedule(m.id)}
                                onClick={() => openScheduleModal(m)}
                              >
                                {isMatchLockedForSchedule(m.id) ? "已锁定" : m.date ? "调场" : "排期"}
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
              <Button size="sm" variant="ghost" className="h-7 px-2 text-[11.5px] text-primary" onClick={() => navigate("/football/resources")}>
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
          <Card className="surface">
            <CardHeader className="pb-3">
              <CardTitle className="text-[13.5px]">排期与重排规则</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
              <div>• 仅「未开始」且未检录的场次允许重排或调场，不按系统时钟自动锁死。</div>
              <div>• 范围重排采用「内存试排 → 差异预览 → 全量排下后一次替换」，旧排期在确认前不会丢失。</div>
              <div>• 排定日期早于今天的未录成绩场次默认跳过重排，防止误洗已踢完待补录的比赛。</div>
              <div>• 支持跳过已手工调场的重点场次，并支持在预览页一键复制变更通知发至班主任群。</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 弹窗 1：一键自动排期 / 范围重排（两步：配置 → 试排预览） */}
      <Dialog
        open={autoOpen}
        onOpenChange={(v) => {
          setAutoOpen(v);
          if (!v) {
            setAutoStep("config");
            setPreviewPlan(null);
          }
        }}
      >
        <DialogContent className={autoStep === "preview" ? "sm:max-w-[620px]" : undefined}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              {autoStep === "config"
                ? autoScope === "reset"
                  ? "重新排期"
                  : "自动排期"
                : autoScope === "reset"
                  ? "重新排期 · 差异预览"
                  : "自动排期 · 试排预览"}
            </DialogTitle>
            <DialogDescription>
              {autoStep === "config"
                ? "按「场地与时段」开放配置试算方案；点击最终确认前，旧赛程完整保留。"
                : "以下为后台试算方案，旧排期尚未改动；核对无误后点击右侧按钮一次生效。"}
            </DialogDescription>
          </DialogHeader>

          {autoStep === "config" ? (
            <div className="grid gap-3.5">
              <div className="grid gap-1.5">
                <Label>排期模式</Label>
                <Select
                  value={autoScope}
                  onChange={(e) => setAutoScope(e.target.value as "unscheduled" | "reset")}
                >
                  <option value="unscheduled">仅排待排场次（保留已有排期）</option>
                  <option value="reset">重排未开赛场次（先预览再替换）</option>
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
                  <Label>新赛程起始日</Label>
                  <Select value={autoStartDate} onChange={(e) => setAutoStartDate(e.target.value)}>
                    {validCalendarDates.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[12px]">
                <input
                  type="checkbox"
                  checked={avoidSameDay}
                  onChange={(e) => setAvoidSameDay(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#12664F]"
                />
                <span>优先避免同一支球队同日连赛</span>
              </label>

              {autoScope === "reset" && (
                <div className="grid gap-2">
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-[12px]",
                      manualInScope.length === 0 && "opacity-65"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={skipManual}
                      onChange={(e) => setSkipManual(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 accent-[#12664F]"
                    />
                    <div className="grid gap-0.5">
                      <div className="flex items-center gap-2">
                        <span>跳过已手工调场的比赛</span>
                        <Badge variant="muted" className="text-[10px]">
                          当前含 {manualInScope.length} 场
                        </Badge>
                      </div>
                      <span className="text-[10.5px] text-muted-foreground">
                        勾选后保留揭幕战、决赛等手动定好的重点场次不被重排覆盖
                      </span>
                    </div>
                  </label>
                  {pastUnrecordedInScope.length > 0 && (
                    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[12px] text-amber-800">
                      <input
                        type="checkbox"
                        checked={includePastDates}
                        onChange={(e) => setIncludePastDates(e.target.checked)}
                        className="mt-0.5 h-3.5 w-3.5 accent-[#12664F]"
                      />
                      <div className="grid gap-0.5">
                        <span className="font-medium">
                          同时重排 {pastUnrecordedInScope.length} 场已过比赛日（早于 {SIMULATED_TODAY}）但未录成绩的场次
                        </span>
                        <span className="text-[10.5px] opacity-85">
                          默认跳过，防止误改已踢完待补录的比赛；如确系因雨未赛可勾选纳入
                        </span>
                      </div>
                    </label>
                  )}
                </div>
              )}

              <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                本次预计试排 <strong className="text-foreground">{autoTargetMatches.length}</strong> 场未开赛比赛
                {autoScope === "reset" && (
                  <>
                    （含 <strong className="text-foreground">{autoScheduledInTarget}</strong> 场已有排期
                    {autoManualInTarget > 0 ? `，其中 ${autoManualInTarget} 场为手工调场` : ""}）
                  </>
                )}
                ；新排期将最早从 <strong className="text-foreground">{autoStartDate}</strong> 起排入空闲合规场地。
              </div>
            </div>
          ) : (
            previewPlan && (
              <div className="grid gap-3">
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <Badge variant="success">试排成功 {previewPlan.placed.length} 场</Badge>
                  <Badge variant="warning">
                    变更/新增 {previewPlan.placed.filter((p) => p.changed).length} 场
                  </Badge>
                  <Badge variant="muted">
                    保持不变 {previewPlan.placed.filter((p) => !p.changed).length} 场
                  </Badge>
                  {previewPlan.unplaced.length > 0 && (
                    <Badge variant="destructive">无法排入 {previewPlan.unplaced.length} 场</Badge>
                  )}
                </div>

                {(previewPlan.skippedPastCount > 0 || previewPlan.skippedManualCount > 0) && (
                  <div className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">
                    已自动保护跳过：
                    {previewPlan.skippedPastCount > 0 && ` ${previewPlan.skippedPastCount} 场已过比赛日未录成绩场次`}
                    {previewPlan.skippedPastCount > 0 && previewPlan.skippedManualCount > 0 && "、"}
                    {previewPlan.skippedManualCount > 0 && ` ${previewPlan.skippedManualCount} 场手工调场重点场次`}
                    （保持原排期作为固定占用）。
                  </div>
                )}

                {autoScope === "reset" && previewPlan.unplaced.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-[11.5px] leading-relaxed text-destructive">
                    <span className="flex-1">
                      存在 <strong>{previewPlan.unplaced.length}</strong> 场无法排入，范围重排须<strong>全量排下</strong>才允许替换，旧赛程已完整保留；请调早起始日或补充开放时段后重试。
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAutoOpen(false);
                        navigate("/football/resources");
                      }}
                    >
                      去补充场地/时段
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </div>
                )}

                {autoScope === "reset" &&
                  previewPlan.unplaced.length === 0 &&
                  previewPlan.placed.some((p) => p.wasScheduled && p.changed) && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800">
                      确认替换后将覆盖上述已排赛程；<strong>如已通知相关班级或打印纸质记录单</strong>，建议点击左下角「复制变更通知」发至班主任群，并重新打印变动场次记录单。
                    </div>
                  )}

                <div className="max-h-[260px] divide-y overflow-y-auto rounded-lg border text-[11.5px]">
                  {previewPlan.unplaced.map((u) => (
                    <div key={u.match.id} className="flex items-center justify-between gap-2 bg-destructive/5 px-3 py-2">
                      <div className="min-w-0">
                        <span className="font-medium">
                          {formatMatchDisplayName(u.match, {
                            disciplineName: disciplineNameOf(u.match.disciplineId),
                          })}
                        </span>
                        <span className="ml-2">
                          {u.match.home} vs {u.match.away}
                        </span>
                        <div className="text-[10.5px] text-destructive">{u.reason}</div>
                      </div>
                      <Badge variant="destructive">排不下</Badge>
                    </div>
                  ))}
                  {previewPlan.placed.map((p) => (
                    <div key={p.match.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-muted-foreground">
                            {formatMatchDisplayName(p.match, {
                              disciplineName: disciplineNameOf(p.match.disciplineId),
                            })}
                          </span>
                          <span className="truncate font-medium">
                            {p.match.home} vs {p.match.away}
                          </span>
                          {p.wasManual && p.changed && (
                            <Badge variant="warning" className="text-[10px]">
                              覆盖原手排
                            </Badge>
                          )}
                        </div>
                        <div className="mt-0.5 text-[10.5px] tabular-nums text-muted-foreground">
                          {p.wasScheduled ? `${p.oldDate} ${p.oldTime} ${p.oldVenue}` : "待排期"}
                          <span className="mx-1.5">→</span>
                          <span className={p.changed ? "font-medium text-foreground" : ""}>
                            {p.newDate} {p.newTime} {p.newVenue}
                          </span>
                        </div>
                      </div>
                      <Badge variant={!p.wasScheduled ? "success" : p.changed ? "warning" : "muted"}>
                        {!p.wasScheduled ? "新排入" : p.changed ? "改期/换场" : "不变"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          <DialogFooter className={autoStep === "preview" ? "sm:justify-between" : undefined}>
            {autoStep === "config" ? (
              <>
                <Button variant="outline" onClick={() => setAutoOpen(false)}>
                  取消
                </Button>
                <Button disabled={autoTargetMatches.length === 0} onClick={handleGeneratePreview}>
                  预览排期（{autoTargetMatches.length} 场）
                </Button>
              </>
            ) : (
              <>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setAutoStep("config")}>
                    返回调整
                  </Button>
                  {previewPlan && previewPlan.placed.some((p) => p.changed) && (
                    <Button variant="outline" onClick={handleCopyChangeNotice}>
                      <Copy className="h-3.5 w-3.5" />
                      复制变更通知
                    </Button>
                  )}
                </div>
                <Button
                  disabled={
                    !previewPlan ||
                    previewPlan.placed.length === 0 ||
                    (autoScope === "reset" && previewPlan.unplaced.length > 0)
                  }
                  onClick={handleConfirmApplyPreview}
                >
                  {autoScope === "reset"
                    ? `确认替换赛程（${previewPlan?.placed.length ?? 0} 场）`
                    : `确认排入（${previewPlan?.placed.length ?? 0} 场）`}
                </Button>
              </>
            )}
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
              安排赛程 ·{" "}
              {editing
                ? formatMatchDisplayName(editing, {
                    disciplineName: disciplineNameOf(editing.disciplineId),
                  })
                : ""}
              （{editing?.home} vs {editing?.away}）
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
          <DialogFooter className="sm:justify-between">
            <div>
              {editing?.date && (
                <Button variant="ghost" className="text-muted-foreground" onClick={handleUnscheduleSingle}>
                  <Undo2 className="h-3.5 w-3.5" />
                  移回待排
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>
                取消
              </Button>
              <Button disabled={Boolean(conflictMessage)} onClick={handleSaveSchedule}>
                确认排期
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
