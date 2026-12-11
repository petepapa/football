import * as React from "react";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  Sparkles,
} from "lucide-react";
import { useDrawState } from "@/lib/drawStore";
import {
  batchUpdateMatchSchedules,
  clearMatchSchedule,
  formatMatchDisplayName,
  getMergedMatches,
  isMatchLockedForSchedule,
  updateMatchSchedule,
  usePrototypeState,
} from "@/lib/prototypeStore";
import {
  checkSingleMatchConflict,
  computeAutoSchedulePreview,
  findBlackoutReason,
  getAutoTargetStats,
  getWeekdayLabel,
  PICKABLE_DATES,
  SIMULATED_TODAY,
  type PreviewPlan,
} from "@/lib/scheduleEngine";
import { toast } from "@/lib/toast";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  setSelectedMobileMatchId,
  useSelectedMobileMatchId,
} from "../mobileSelection";
import type { MobileScreenContext, MobileScreenDef } from "../types";

/** F-02A 待排期列表 */
function PendingScheduleScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments } = useDrawState();
  const [disciplineId, setDisciplineId] = React.useState<string>("all");
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);

  const mergedMatches = getMergedMatches().map((m) => ({
    ...m,
    ...(assignments[m.id] ?? {}),
  }));

  const realMatches = mergedMatches.filter((m) => m.status !== "locked");
  const allUnscheduled = realMatches.filter((m) => !m.date || !m.time || !m.venue);
  const scopedUnscheduled =
    disciplineId === "all"
      ? allUnscheduled
      : allUnscheduled.filter((m) => m.disciplineId === disciplineId);

  const disciplineFullNameMap = React.useMemo(
    () => Object.fromEntries(disciplines.map((d) => [d.id, d.name])),
    [disciplines]
  );

  const currentDisciplineLabel =
    disciplineId === "all"
      ? `全部设项 (${allUnscheduled.length})`
      : disciplineFullNameMap[disciplineId] ?? "全部设项";

  return (
    <PhoneViewport
      platform="app"
      title="待排期"
      canBack
      onBack={() => ctx.goBack("F-02")}
      footer={
        <button
          type="button"
          data-hotspot="true"
          onClick={() => ctx.navigate("F-02C", "push")}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--m-brand)] py-2.5 text-[13px] font-semibold text-[var(--m-brand-fg)] active:opacity-90"
        >
          <Sparkles className="h-4 w-4" />
          自动排期
        </button>
      }
    >
      <div className="space-y-3 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-hotspot="true"
            onClick={() => setShowDisciplineSheet(true)}
            className="flex min-w-0 max-w-[245px] items-center gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-1.5 text-left text-[12px] font-semibold text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
          >
            <span className="truncate">{currentDisciplineLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--m-fg-muted)]" />
          </button>

          <span className="text-[11px] font-medium text-[var(--m-fg-muted)]">
            共 {scopedUnscheduled.length} 场
          </span>
        </div>

        {scopedUnscheduled.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--m-border)] bg-[var(--m-surface)] py-12 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--m-brand-text)] opacity-80" />
            <div className="mt-2 text-[12.5px] font-medium text-[var(--m-fg-muted)]">
              暂无待排期比赛
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {scopedUnscheduled.map((m) => (
              <button
                key={m.id}
                type="button"
                data-hotspot="true"
                onClick={() => {
                  setSelectedMobileMatchId(m.id);
                  ctx.navigate("F-02B", "push");
                }}
                className="flex w-full flex-col gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-left transition-colors active:bg-[var(--m-subtle)]"
              >
                <div className="w-full truncate text-[10.5px] font-semibold text-[var(--m-brand-text)]">
                  {formatMatchDisplayName(m, {
                    disciplineName: disciplineFullNameMap[m.disciplineId],
                  })}
                </div>

                <div className="flex w-full items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-semibold text-[var(--m-fg)]">
                      <span className="truncate">{m.home}</span>
                      <TeamSideBadge side="home" matchId={m.id} size="xs" />
                      <span className="shrink-0 font-mono text-[12.5px] text-[var(--m-brand-text)]">
                        vs
                      </span>
                      <TeamSideBadge side="away" matchId={m.id} size="xs" />
                      <span className="truncate">{m.away}</span>
                    </div>
                    <div className="truncate text-[10.5px] text-[var(--m-fg-muted)]">
                      时间场地待排期
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex min-w-[44px] items-center justify-center rounded-full bg-[var(--m-sky-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--m-sky-text)]">
                      排期
                    </span>
                    <ChevronRight className="h-[18px] w-[18px] text-[var(--m-fg-faint)]" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <MobileBottomSheet
        open={showDisciplineSheet}
        onClose={() => setShowDisciplineSheet(false)}
        title="选择设项"
      >
        <div className="space-y-2 text-[12.5px]">
          <button
            type="button"
            onClick={() => {
              setDisciplineId("all");
              setShowDisciplineSheet(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
              disciplineId === "all"
                ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
            }`}
          >
            <div>
              <div className="font-semibold">全部设项</div>
              <div className="mt-0.5 text-[10.5px] opacity-80">
                待排 {allUnscheduled.length} 场
              </div>
            </div>
            {disciplineId === "all" && <Check className="h-4 w-4 shrink-0" />}
          </button>

          {disciplines.map((d) => {
            const cnt = allUnscheduled.filter((m) => m.disciplineId === d.id).length;
            const active = disciplineId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDisciplineId(d.id);
                  setShowDisciplineSheet(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                  active
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="truncate font-semibold">{d.name}</div>
                  <div className="mt-0.5 text-[10.5px] opacity-80">待排 {cnt} 场</div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>
    </PhoneViewport>
  );
}

/** F-02B 编辑时间与场地（单场排期/调场，6重实时冲突校验） */
function EditMatchScheduleScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines, venues, timeSlots, blackouts } = usePrototypeState();
  const { assignments } = useDrawState();
  const selectedId = useSelectedMobileMatchId();

  const mergedMatches = getMergedMatches().map((m) => ({
    ...m,
    ...(assignments[m.id] ?? {}),
  }));
  const realMatches = mergedMatches.filter((m) => m.status !== "locked");
  const match =
    realMatches.find((m) => m.id === selectedId) ??
    realMatches.find((m) => !m.date || !m.time || !m.venue) ??
    realMatches[0];

  const [pickDate, setPickDate] = React.useState(match?.date ?? "12-01");
  const [pickTime, setPickTime] = React.useState(
    match?.time ?? timeSlots[0]?.startTime ?? "11:20"
  );
  const [pickVenue, setPickVenue] = React.useState(
    match?.venue ?? venues.find((v) => v.status === "可用")?.name ?? "东场地"
  );

  React.useEffect(() => {
    if (!match) return;
    setPickDate(match.date ?? "12-01");
    setPickTime(match.time ?? timeSlots[0]?.startTime ?? "11:20");
    setPickVenue(match.venue ?? venues.find((v) => v.status === "可用")?.name ?? "东场地");
  }, [match?.id, match?.date, match?.time, match?.venue, timeSlots, venues]);

  const locked = match ? isMatchLockedForSchedule(match.id) : false;
  const conflict = match
    ? checkSingleMatchConflict({
        match,
        date: pickDate,
        time: pickTime,
        venue: pickVenue,
        allRealMatches: realMatches,
        blackouts,
        venues,
        disciplines,
        timeSlots,
      })
    : null;

  const disciplineName =
    disciplines.find((d) => d.id === match?.disciplineId)?.name ?? "";
  const hasExistingSchedule = Boolean(match?.date && match?.time && match?.venue);

  const handleSave = () => {
    if (!match || conflict || locked) return;
    updateMatchSchedule(match.id, {
      date: pickDate,
      time: pickTime,
      venue: pickVenue,
      manual: true,
    });
    toast.success(`场${match.code} 已排至 ${pickDate} ${pickTime} · ${pickVenue}`);
    ctx.goBack("F-02A");
  };

  const handleClear = () => {
    if (!match || locked) return;
    clearMatchSchedule(match.id);
    toast.info(`场${match.code} 已移回待排期`);
    ctx.goBack("F-02A");
  };

  return (
    <PhoneViewport
      platform="app"
      title="编辑时间与场地"
      canBack
      onBack={() => ctx.goBack("F-02A")}
      footer={
        <div className="grid grid-cols-2 gap-2">
          {hasExistingSchedule && !locked ? (
            <button
              type="button"
              data-hotspot="true"
              onClick={handleClear}
              className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
            >
              移回待排期
            </button>
          ) : (
            <button
              type="button"
              onClick={() => ctx.goBack("F-02A")}
              className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
            >
              取消
            </button>
          )}
          <button
            type="button"
            data-hotspot="true"
            disabled={Boolean(conflict) || locked || !match}
            onClick={handleSave}
            className={`rounded-xl py-2.5 text-[12.5px] font-semibold transition-opacity ${
              conflict || locked
                ? "cursor-not-allowed bg-[var(--m-subtle)] text-[var(--m-fg-faint)]"
                : "bg-[var(--m-brand)] text-[var(--m-brand-fg)] active:opacity-90"
            }`}
          >
            保存排期
          </button>
        </div>
      }
    >
      {match && (
        <div className="space-y-3 p-3.5">
          {/* 场次摘要卡 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="truncate font-semibold text-[var(--m-brand-text)]">
                {formatMatchDisplayName(match, { disciplineName })}
              </span>
              <span className="text-[var(--m-fg-muted)]">
                {hasExistingSchedule ? `${match.date} ${match.time} ${match.venue}` : "未排期"}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[15px] font-semibold text-[var(--m-fg)]">
              <span>{match.home}</span>
              <TeamSideBadge side="home" matchId={match.id} size="sm" />
              <span className="mx-0.5 text-[12.5px] text-[var(--m-fg-faint)]">vs</span>
              <TeamSideBadge side="away" matchId={match.id} size="sm" />
              <span>{match.away}</span>
            </div>
          </div>

          {locked && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] px-3 py-2.5 text-[11.5px] text-[var(--m-amber-text)]">
              <Lock className="h-4 w-4 shrink-0" />
              <span>已检录或已完赛，不可重排</span>
            </div>
          )}

          {/* 比赛日期 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="mb-2 text-[12px] font-semibold text-[var(--m-fg)]">比赛日期</div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {PICKABLE_DATES.map((d) => {
                const active = pickDate === d;
                const bReason = findBlackoutReason(d, blackouts);
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={locked}
                    onClick={() => setPickDate(d)}
                    className={`flex min-w-[54px] shrink-0 flex-col items-center rounded-xl border py-1.5 ${
                      active
                        ? "border-transparent bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                        : bReason
                        ? "border-[var(--m-rose-border)] bg-[var(--m-rose-soft)] text-[var(--m-rose-text)]"
                        : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                    }`}
                  >
                    <span className="text-[9.5px] opacity-80">
                      {bReason ? "禁赛" : getWeekdayLabel(d)}
                    </span>
                    <span className="text-[11.5px] font-semibold">{d}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 开放时段 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="mb-2 text-[12px] font-semibold text-[var(--m-fg)]">开放时段</div>
            <div className="grid grid-cols-2 gap-2">
              {timeSlots.map((slot) => {
                const active = pickTime === slot.startTime;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setPickTime(slot.startTime)}
                    className={`rounded-xl border px-3 py-2 text-left ${
                      active
                        ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                        : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                    }`}
                  >
                    <div className="text-[12px] font-semibold">{slot.name}</div>
                    <div className="mt-0.5 font-mono text-[10.5px] opacity-85">
                      {slot.startTime}–{slot.endTime}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 比赛场地 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="mb-2 text-[12px] font-semibold text-[var(--m-fg)]">比赛场地</div>
            <div className="grid grid-cols-2 gap-2">
              {venues.map((v) => {
                const active = pickVenue === v.name;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setPickVenue(v.name)}
                    className={`rounded-xl border px-3 py-2 text-left ${
                      active
                        ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                        : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold">{v.name}</span>
                      {v.status !== "可用" && (
                        <span className="text-[9.5px] text-[var(--m-rose-text)]">停用</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10.5px] opacity-80">
                      {v.supportedFormats.join("/")}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 实时校验条 */}
          {conflict ? (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--m-rose-border)] bg-[var(--m-rose-soft)] p-3 text-[11px] text-[var(--m-rose-text)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{conflict}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] p-3 text-[11px] text-[var(--m-brand-text)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>无冲突，可保存排期</span>
            </div>
          )}
        </div>
      )}
    </PhoneViewport>
  );
}

/** F-02C 自动排期（配置 → 试排预览确认） */
function RescheduleScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines, venues, timeSlots, blackouts, matchSchedules } =
    usePrototypeState();
  const { assignments } = useDrawState();

  const [step, setStep] = React.useState<"config" | "preview">("config");
  const [scope, setScope] = React.useState<"unscheduled" | "reset">("unscheduled");
  const [disciplineId, setDisciplineId] = React.useState<string>("all");
  const [startDate, setStartDate] = React.useState<string>(SIMULATED_TODAY);
  const [avoidSameDay, setAvoidSameDay] = React.useState(true);
  const [skipManual, setSkipManual] = React.useState(false);
  const [includePastDates, setIncludePastDates] = React.useState(false);
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);
  const [previewPlan, setPreviewPlan] = React.useState<PreviewPlan | null>(null);

  const realMatches = getMergedMatches()
    .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }))
    .filter((m) => m.status !== "locked");

  const stats = getAutoTargetStats({
    scope,
    disciplineId,
    startDate,
    avoidSameDay,
    skipManual,
    includePastDates,
    allRealMatches: realMatches,
    matchSchedules,
    blackouts,
    venues,
    disciplines,
    timeSlots,
  });

  const disciplineFullNameMap = React.useMemo(
    () => Object.fromEntries(disciplines.map((d) => [d.id, d.name])),
    [disciplines]
  );

  const handlePreview = () => {
    if (stats.targetMatches.length === 0) {
      toast.info("当前范围无可排场次");
      return;
    }
    const plan = computeAutoSchedulePreview({
      scope,
      disciplineId,
      startDate,
      avoidSameDay,
      skipManual,
      includePastDates,
      allRealMatches: realMatches,
      matchSchedules,
      blackouts,
      venues,
      disciplines,
      timeSlots,
    });
    setPreviewPlan(plan);
    setStep("preview");
  };

  const handleApply = () => {
    if (!previewPlan || previewPlan.placed.length === 0) return;
    if (scope === "reset" && previewPlan.unplaced.length > 0) return;

    const updates: Record<
      string,
      { date: string; time: string; venue: string; manual: boolean }
    > = {};
    previewPlan.placed.forEach((p) => {
      updates[p.match.id] = {
        date: p.newDate,
        time: p.newTime,
        venue: p.newVenue,
        manual: false,
      };
    });
    batchUpdateMatchSchedules(updates);
    toast.success(`已写入 ${previewPlan.placed.length} 场排期`);
    setStep("config");
    setPreviewPlan(null);
    ctx.goBack("F-02A");
  };

  const blockedReset =
    scope === "reset" && Boolean(previewPlan && previewPlan.unplaced.length > 0);

  return (
    <PhoneViewport
      platform="app"
      title={step === "config" ? "自动排期" : "试排预览"}
      canBack
      onBack={() => {
        if (step === "preview") {
          setStep("config");
          return;
        }
        ctx.goBack("F-02A");
      }}
      footer={
        step === "config" ? (
          <button
            type="button"
            data-hotspot="true"
            disabled={stats.targetMatches.length === 0}
            onClick={handlePreview}
            className={`w-full rounded-xl py-2.5 text-[13px] font-semibold ${
              stats.targetMatches.length === 0
                ? "cursor-not-allowed bg-[var(--m-subtle)] text-[var(--m-fg-faint)]"
                : "bg-[var(--m-brand)] text-[var(--m-brand-fg)] active:opacity-90"
            }`}
          >
            试排预览（{stats.targetMatches.length} 场）
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStep("config")}
              className="rounded-xl border border-[var(--m-border)] bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
            >
              返回调整
            </button>
            <button
              type="button"
              data-hotspot="true"
              disabled={!previewPlan || previewPlan.placed.length === 0 || blockedReset}
              onClick={handleApply}
              className={`rounded-xl py-2.5 text-[12.5px] font-semibold ${
                !previewPlan || previewPlan.placed.length === 0 || blockedReset
                  ? "cursor-not-allowed bg-[var(--m-subtle)] text-[var(--m-fg-faint)]"
                  : "bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
              }`}
            >
              确认应用 ({previewPlan?.placed.length ?? 0})
            </button>
          </div>
        )
      }
    >
      {step === "config" ? (
        <div className="space-y-3 p-3.5">
          {/* 排期范围 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="mb-2 text-[12px] font-semibold text-[var(--m-fg)]">排期范围</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScope("unscheduled")}
                className={`rounded-xl border py-2 text-[12px] font-semibold ${
                  scope === "unscheduled"
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                }`}
              >
                仅排待排期
              </button>
              <button
                type="button"
                onClick={() => setScope("reset")}
                className={`rounded-xl border py-2 text-[12px] font-semibold ${
                  scope === "reset"
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                }`}
              >
                范围内重排
              </button>
            </div>
          </div>

          {/* 目标设项 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="mb-2 text-[12px] font-semibold text-[var(--m-fg)]">目标设项</div>
            <button
              type="button"
              data-hotspot="true"
              onClick={() => setShowDisciplineSheet(true)}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] px-3 py-2 text-[12px] font-semibold text-[var(--m-fg)]"
            >
              <span className="truncate">
                {disciplineId === "all"
                  ? "全部设项"
                  : disciplineFullNameMap[disciplineId] ?? "全部设项"}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[var(--m-fg-muted)]" />
            </button>
          </div>

          {/* 起始日期 */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="mb-2 text-[12px] font-semibold text-[var(--m-fg)]">起始日期</div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {PICKABLE_DATES.filter((d) => !findBlackoutReason(d, blackouts)).map((d) => {
                const active = startDate === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setStartDate(d)}
                    className={`flex min-w-[54px] shrink-0 flex-col items-center rounded-xl border py-1.5 ${
                      active
                        ? "border-transparent bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                        : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                    }`}
                  >
                    <span className="text-[9.5px] opacity-80">{getWeekdayLabel(d)}</span>
                    <span className="text-[11.5px] font-semibold">{d}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 约束选项 */}
          <div className="divide-y divide-[var(--m-border-subtle)] rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3.5">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[12px] font-medium text-[var(--m-fg)]">
                避开同队同日多赛
              </span>
              <button
                type="button"
                onClick={() => setAvoidSameDay((v) => !v)}
                className={`h-6 w-10 rounded-full p-0.5 transition-colors ${
                  avoidSameDay ? "bg-[var(--m-brand)]" : "bg-[var(--m-border)]"
                }`}
              >
                <div
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    avoidSameDay ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {scope === "reset" && (
              <>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[12px] font-medium text-[var(--m-fg)]">
                    跳过已手工调场 ({stats.manualCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSkipManual((v) => !v)}
                    className={`h-6 w-10 rounded-full p-0.5 transition-colors ${
                      skipManual ? "bg-[var(--m-brand)]" : "bg-[var(--m-border)]"
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        skipManual ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[12px] font-medium text-[var(--m-fg)]">
                    重排过赛期未录场次 ({stats.pastUnrecordedCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => setIncludePastDates((v) => !v)}
                    className={`h-6 w-10 rounded-full p-0.5 transition-colors ${
                      includePastDates ? "bg-[var(--m-brand)]" : "bg-[var(--m-border)]"
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        includePastDates ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 p-3.5">
          {/* 预览统计 */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] py-2 text-center">
              <div className="font-mono text-[15px] font-bold text-[var(--m-brand-text)]">
                {previewPlan?.placed.length ?? 0}
              </div>
              <div className="text-[10px] text-[var(--m-fg-muted)]">可排入</div>
            </div>
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] py-2 text-center">
              <div className="font-mono text-[15px] font-bold text-[var(--m-rose-text)]">
                {previewPlan?.unplaced.length ?? 0}
              </div>
              <div className="text-[10px] text-[var(--m-fg-muted)]">未排下</div>
            </div>
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] py-2 text-center">
              <div className="font-mono text-[15px] font-bold text-[var(--m-fg)]">
                {(previewPlan?.skippedPastCount ?? 0) +
                  (previewPlan?.skippedManualCount ?? 0)}
              </div>
              <div className="text-[10px] text-[var(--m-fg-muted)]">已跳过</div>
            </div>
          </div>

          {previewPlan?.unplaced.map((u) => (
            <div
              key={u.match.id}
              className="rounded-xl border border-[var(--m-rose-border)] bg-[var(--m-rose-soft)] p-3 text-[11.5px] text-[var(--m-rose-text)]"
            >
              <div className="text-[10.5px] font-semibold opacity-90">
                {formatMatchDisplayName(u.match, {
                  disciplineName: disciplineFullNameMap[u.match.disciplineId],
                })}
              </div>
              <div className="mt-0.5 font-semibold">
                {u.match.home} vs {u.match.away}
              </div>
              <div className="mt-0.5 text-[10.5px] opacity-90">{u.reason}</div>
            </div>
          ))}

          <div className="space-y-2">
            {previewPlan?.placed.map((p) => (
              <div
                key={p.match.id}
                className="flex flex-col gap-1 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="truncate font-semibold text-[var(--m-brand-text)]">
                    {formatMatchDisplayName(p.match, {
                      disciplineName: disciplineFullNameMap[p.match.disciplineId],
                    })}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9.5px] font-medium ${
                      !p.wasScheduled
                        ? "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                        : "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                    }`}
                  >
                    {!p.wasScheduled ? "新增" : p.changed ? "调整" : "不变"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1 text-[13px] font-semibold text-[var(--m-fg)]">
                    <span className="truncate">{p.match.home}</span>
                    <TeamSideBadge side="home" matchId={p.match.id} size="xs" />
                    <span className="text-[11px] font-normal text-[var(--m-fg-muted)]">vs</span>
                    <TeamSideBadge side="away" matchId={p.match.id} size="xs" />
                    <span className="truncate">{p.match.away}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-medium text-[var(--m-fg-muted)]">
                    {p.newDate} {p.newTime} · {p.newVenue}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <MobileBottomSheet
        open={showDisciplineSheet}
        onClose={() => setShowDisciplineSheet(false)}
        title="选择设项"
      >
        <div className="space-y-2 text-[12.5px]">
          <button
            type="button"
            onClick={() => {
              setDisciplineId("all");
              setShowDisciplineSheet(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
              disciplineId === "all"
                ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
            }`}
          >
            <span className="font-semibold">全部设项</span>
            {disciplineId === "all" && <Check className="h-4 w-4 shrink-0" />}
          </button>

          {disciplines.map((d) => {
            const active = disciplineId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDisciplineId(d.id);
                  setShowDisciplineSheet(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                  active
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-canvas)] text-[var(--m-fg)]"
                }`}
              >
                <span className="truncate font-semibold">{d.name}</span>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>
    </PhoneViewport>
  );
}

export const scheduleMobileScreens: MobileScreenDef[] = [
  {
    id: "F-02A",
    code: "F-02A",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "待排期列表",
    shortDesc: "点击「待排期」后展示未排期比赛，支持按设项筛选、单场编辑或自动排期",
    render: (ctx) => <PendingScheduleScreen ctx={ctx} />,
    spec: {
      goal: "承接从「比赛」页点击「待排期」角标后的所有排期动作：可点单场单独定时间场地，也可一键进入自动排期。",
      pcCounterpart: "赛程排期（SchedulePage.tsx 待排期视图）",
      mobileOptimization: [
        "数据完全直连 prototypeStore，与 PC 端赛程排期页共用同一份 matchSchedules 状态，任一端排完后另一端实时同步。",
        "设项筛选继续复用「下拉触发 + 底部抽屉」兼容长设项名称；卡片沿用「上设项下对阵 + 右时间状态」两行对齐规范。",
      ],
      phaseEvolution: [
        "存在未排期比赛时列出全部待排场次；全部排完后展示简洁完成空态，仍可通过底部进入「自动排期」。",
      ],
      entryAndCarrier: [
        "从「比赛」Tab 右上角「待排期 N ›」或「首页」待排期事项向左滑入。",
      ],
      interactions: [
        {
          trigger: "点击任意待排期比赛卡片",
          action: "记录选中场次 ID，向左滑入「编辑时间与场地」",
          transition: "push",
          targetScreenId: "F-02B",
          targetLabel: "F-02B 编辑时间与场地",
        },
        {
          trigger: "点击底部「自动排期」按钮",
          action: "向左滑入两步式自动排期配置页",
          transition: "push",
          targetScreenId: "F-02C",
          targetLabel: "F-02C 自动排期",
        },
        {
          trigger: "点击左上角「‹」返回图标",
          action: "向右滑回上一页",
          transition: "pop",
          targetScreenId: "F-02",
          targetLabel: "F-02 比赛",
        },
      ],
      dataRules: [
        "仅过滤非轮空（status !== 'locked'）且缺日期、时段或场地的比赛。",
      ],
      edgeCases: [
        "所有比赛均已排期时展示空态，但保留「自动排期」入口方便雨天或临时批量重调。",
      ],
    },
  },
  {
    id: "F-02B",
    code: "F-02B",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "编辑时间与场地",
    shortDesc: "单场选日期/时段/场地，复用 PC 端 6 重实时冲突校验并回写",
    render: (ctx) => <EditMatchScheduleScreen ctx={ctx} />,
    spec: {
      goal: "让管理员在手机上安全地为单场比赛指定或修改日期、时段与场地，严格执行与 PC 端完全一致的冲突阻断规则。",
      pcCounterpart: "赛程排期（单场调场弹窗）",
      mobileOptimization: [
        "用双行周几+日期横滑芯片、开放时段块和场地块替代 PC 端多列下拉框，点选瞬间出校验结果。",
        "复用 PC 端 isMatchLockedForSchedule：已检录或已完赛场次锁定不可改期。",
      ],
      phaseEvolution: [
        "未排期场次左下角按钮为「取消」；已排期且未锁场次支持「移回待排期」释放场地。",
      ],
      entryAndCarrier: [
        "从「待排期列表」或「比赛」页点击待排期卡片向左滑入。",
      ],
      interactions: [
        {
          trigger: "点击「保存排期」或「移回待排期」",
          action: "写入 prototypeStore 并向右滑返回上一页",
          transition: "pop",
          targetScreenId: "F-02A",
          targetLabel: "F-02A 待排期列表",
        },
      ],
      dataRules: [
        "6 重实时校验：特殊禁赛日、场地停用、人制不兼容、时段未开放场地、同场地同时段冲突、同队同时段冲突。",
      ],
      edgeCases: [
        "存在任意阻断冲突时，「保存排期」按钮自动置灰禁用。",
      ],
    },
  },
  {
    id: "F-02C",
    code: "F-02C",
    flowId: "flow-schedule-score",
    platform: "app",
    title: "自动排期（配置与预览）",
    shortDesc: "支持仅排待排期 / 范围内重排、防误洗保护与内存试排预览",
    render: (ctx) => <RescheduleScreen ctx={ctx} />,
    spec: {
      goal: "把 PC 端强大的「两步式自动排期与安全重排」完整迁移到移动端：先配置参数与保护开关，再看试排结果预览，最后一次确认写入。",
      pcCounterpart: "赛程排期（一键自动排期 / 范围重排两步弹窗）",
      mobileOptimization: [
        "拆为移动端清晰的「配置 → 试排预览」两步：配置页用分段按钮、抽屉与开关，预览页用红绿统计与变更对照卡，避免小屏误操作。",
      ],
      phaseEvolution: [
        "「仅排待排期」不覆盖已有排期；切到「范围内重排」才展开「跳过手工调场」与「重排过赛期未录场次」两个防呆保护开关。",
      ],
      entryAndCarrier: [
        "从「待排期列表」点击底部「自动排期」按钮向左滑入。",
      ],
      interactions: [
        {
          trigger: "点击「试排预览」",
          action: "在内存中执行试排算法并切到第 2 步预览结果（不改动原有数据）",
          transition: "tab",
          targetLabel: "步骤 2：试排预览",
        },
        {
          trigger: "点击「确认应用」",
          action: "调用 batchUpdateMatchSchedules 批量写入 prototypeStore 并右滑返回",
          transition: "pop",
          targetScreenId: "F-02A",
          targetLabel: "F-02A 待排期列表",
        },
      ],
      dataRules: [
        "默认跳过早于模拟今日（11-26）且未录成绩的场次，防止误洗线下已踢完待补录比赛；范围内重排若存在「未排下」场次则禁止应用。",
      ],
      edgeCases: [
        "已检录或已完赛场次始终自动锁定排除，只作为固定场地占用参与避让计算。",
      ],
    },
  },
];
