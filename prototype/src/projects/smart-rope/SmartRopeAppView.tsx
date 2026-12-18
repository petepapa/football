import * as React from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Battery,
  BatteryLow,
  Bluetooth,
  BluetoothSearching,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Edit3,
  Lightbulb,
  MapPin,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Signal,
  Sparkles,
  Square,
  User,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MobileBottomSheet, PhoneViewport } from "@/mobile-showcase/PhoneChrome";
import {
  ACTIVE_TEST_META,
  ADJUST_REASONS,
  buildBatches,
  calculateJumpRopeGrade,
  createInitialDevices,
  createInitialStudents,
} from "./mockData";
import "./smartRope.css";
import type {
  AdjustReason,
  BatchGroup,
  BatchPhase,
  RopeDevice,
  RopeScreenId,
  SortStrategy,
  StudentScoreRecord,
  TestStudent,
} from "./types";

export interface SmartRopeAppViewProps {
  screen: RopeScreenId;
  batchPhase: BatchPhase;
  devices: RopeDevice[];
  students: TestStudent[];
  batches: BatchGroup[];
  currentBatchIdx: number;
  countdownSec: number;
  liveCounts: Record<string, number>;
  records: Record<string, StudentScoreRecord>;
  sortStrategy: SortStrategy;
  scanningDevices: boolean;
  submitted: boolean;
  submittedAt: string | null;
  interactive?: boolean;
  /** 操作回调 */
  onBackFromEntry: () => void;
  onNavigateScreen: (target: RopeScreenId) => void;
  onStartDeviceScan: () => void;
  onToggleDevice: (deviceId: string) => void;
  onReconnectDevice: (deviceId: string) => void;
  onPingDevice: (device: RopeDevice) => void;
  onChangeSortStrategy: (strategy: SortStrategy) => void;
  onSwapStudents: (studentIdA: string, studentIdB: string) => void;
  onToggleAbsent: (studentId: string) => void;
  onConfirmBatchesAndEnterCapture: () => void;
  onStartBatchRecording: () => void;
  onStopBatchRecording: () => void;
  onRestartCurrentBatch: () => void;
  onConfirmBatchAndAdvance: () => void;
  onSaveAdjustment: (
    studentId: string,
    newCount: number,
    reason?: AdjustReason,
    note?: string
  ) => void;
  onRestoreRawCount: (studentId: string) => void;
  onSubmitAll: () => void;
  onUnsupportedModeClick: (mode: "手工录入" | "OCR 录入") => void;
}

const GRADE_STYLE: Record<
  "emerald" | "sky" | "amber" | "rose",
  React.CSSProperties
> = {
  emerald: {
    backgroundColor: "var(--sr-success-soft)",
    color: "var(--sr-success-text)",
    borderColor: "var(--sr-success-border)",
  },
  sky: {
    backgroundColor: "var(--sr-primary-soft)",
    color: "var(--sr-primary-text)",
    borderColor: "var(--sr-primary-border)",
  },
  amber: {
    backgroundColor: "var(--sr-amber-soft)",
    color: "var(--sr-amber-text)",
    borderColor: "var(--sr-amber-border)",
  },
  rose: {
    backgroundColor: "var(--sr-rose-soft)",
    color: "var(--sr-rose-text)",
    borderColor: "var(--sr-rose-border)",
  },
};

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function SmartRopeAppView({
  screen,
  batchPhase,
  devices,
  students,
  batches,
  currentBatchIdx,
  countdownSec,
  liveCounts,
  records,
  sortStrategy,
  scanningDevices,
  submitted,
  submittedAt,
  interactive = true,
  onBackFromEntry,
  onNavigateScreen,
  onStartDeviceScan,
  onToggleDevice,
  onReconnectDevice,
  onPingDevice,
  onChangeSortStrategy,
  onSwapStudents,
  onToggleAbsent,
  onConfirmBatchesAndEnterCapture,
  onStartBatchRecording,
  onStopBatchRecording,
  onRestartCurrentBatch,
  onConfirmBatchAndAdvance,
  onSaveAdjustment,
  onRestoreRawCount,
  onSubmitAll,
  onUnsupportedModeClick,
}: SmartRopeAppViewProps) {
  // 手机内部交互状态
  const [pingingId, setPingingId] = React.useState<string | null>(null);
  const [swapSelectedId, setSwapSelectedId] = React.useState<string | null>(null);
  const [showAbsentList, setShowAbsentList] = React.useState(false);

  // 已测 / 待测名单抽屉
  const [rosterOpen, setRosterOpen] = React.useState(false);
  const [rosterTab, setRosterTab] = React.useState<"pending" | "tested">("pending");

  // 手工调整抽屉
  const [adjustTarget, setAdjustTarget] = React.useState<{
    student: TestStudent;
    deviceCode: number;
    rawCount: number;
    currentCount: number;
    reason?: AdjustReason;
    note?: string;
  } | null>(null);
  const [draftCount, setDraftCount] = React.useState<number>(0);
  const [draftReason, setDraftReason] = React.useState<AdjustReason>("绳体漏计");
  const [draftNote, setDraftNote] = React.useState<string>("");

  // 完成页排序
  const [completeSort, setCompleteSort] = React.useState<"no" | "scoreDesc">("no");

  // 统计口径
  const eligibleStudents = React.useMemo(
    () => students.filter((s) => !s.absent),
    [students]
  );
  const absentStudents = React.useMemo(
    () => students.filter((s) => s.absent),
    [students]
  );
  const testedStudents = React.useMemo(
    () => eligibleStudents.filter((s) => Boolean(records[s.id])),
    [eligibleStudents, records]
  );
  const pendingStudents = React.useMemo(
    () => eligibleStudents.filter((s) => !records[s.id]),
    [eligibleStudents, records]
  );

  const testedCount = testedStudents.length;
  const pendingCount = pendingStudents.length;
  const totalEligible = eligibleStudents.length;
  const progressPct =
    totalEligible > 0 ? Math.round((testedCount / totalEligible) * 100) : 0;

  const activeDevices = React.useMemo(
    () =>
      devices
        .filter((d) => d.selected && d.status !== "offline")
        .sort((a, b) => a.code - b.code),
    [devices]
  );
  const availableDeviceCount = activeDevices.length;
  const estimatedBatchCount =
    availableDeviceCount > 0
      ? Math.ceil(pendingStudents.length / availableDeviceCount)
      : 0;

  const currentBatch = batches[currentBatchIdx];
  const totalBatches = batches.length;
  const isLastBatch = currentBatchIdx >= totalBatches - 1;

  const selectedSwapStudent = React.useMemo(
    () => students.find((s) => s.id === swapSelectedId) ?? null,
    [students, swapSelectedId]
  );

  React.useEffect(() => {
    if (screen !== "batch-plan") setSwapSelectedId(null);
  }, [screen]);

  const openRosterSheet = (defaultTab: "pending" | "tested") => {
    if (!interactive) return;
    setRosterTab(defaultTab);
    setRosterOpen(true);
  };

  const openAdjustSheet = (
    student: TestStudent,
    deviceCode: number,
    rawCount: number,
    currentCount: number,
    existingReason?: AdjustReason,
    existingNote?: string
  ) => {
    if (!interactive) return;
    setAdjustTarget({
      student,
      deviceCode,
      rawCount,
      currentCount,
      reason: existingReason,
      note: existingNote,
    });
    setDraftCount(currentCount);
    setDraftReason(existingReason ?? "绳体漏计");
    setDraftNote(existingNote ?? "");
  };

  const handleTriggerPing = (dev: RopeDevice) => {
    if (!interactive) return;
    setPingingId(dev.id);
    onPingDevice(dev);
    window.setTimeout(() => {
      setPingingId((prev) => (prev === dev.id ? null : prev));
    }, 1100);
  };

  const handleSelectForSwap = (stuId: string) => {
    if (!interactive) return;
    if (!swapSelectedId) {
      setSwapSelectedId(stuId);
      return;
    }
    if (swapSelectedId === stuId) {
      setSwapSelectedId(null);
      return;
    }
    onSwapStudents(swapSelectedId, stuId);
    setSwapSelectedId(null);
  };

  // 顶部栏配置
  const navConfig = (() => {
    switch (screen) {
      case "entry":
        return {
          title: "数据录入",
          canBack: true,
          onBack: onBackFromEntry,
          rightAction: undefined,
        };
      case "device-check":
        return {
          title: "设备检查",
          canBack: true,
          onBack: () => onNavigateScreen("entry"),
          rightAction: (
            <button
              type="button"
              onClick={onStartDeviceScan}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-opacity active:opacity-75"
              style={{
                backgroundColor: "var(--sr-primary-soft)",
                color: "var(--sr-primary-text)",
              }}
            >
              <RefreshCw
                className={cn("h-3 w-3", scanningDevices && "animate-spin")}
              />
              <span>重扫</span>
            </button>
          ),
        };
      case "batch-plan":
        return {
          title: "分批编排",
          canBack: true,
          onBack: () => onNavigateScreen("device-check"),
          rightAction: (
            <button
              type="button"
              onClick={() => openRosterSheet("pending")}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: "var(--sr-surface-2)",
                color: "var(--sr-fg-secondary)",
              }}
            >
              <Users className="h-3 w-3" />
              <span>名单</span>
            </button>
          ),
        };
      case "batch-capture":
        return {
          title: `第 ${currentBatchIdx + 1}/${Math.max(1, totalBatches)} 批 · 设备录入`,
          canBack: batchPhase !== "recording",
          onBack: () => {
            if (batchPhase !== "recording") onNavigateScreen("batch-plan");
          },
          rightAction: (
            <button
              type="button"
              onClick={() => openRosterSheet("tested")}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: "var(--sr-surface-2)",
                color: "var(--sr-fg-secondary)",
              }}
            >
              <ClipboardList className="h-3 w-3" />
              <span>名单</span>
            </button>
          ),
        };
      case "complete":
        return {
          title: "测试完成",
          canBack: true,
          onBack: () => onNavigateScreen("entry"),
          rightAction: (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
              style={{
                backgroundColor: "var(--sr-success-soft)",
                color: "var(--sr-success-text)",
              }}
            >
              <CheckCircle2 className="h-3 w-3" />
              <span>{submitted ? "已同步" : "待提交"}</span>
            </span>
          ),
        };
    }
  })();

  // 底部吸底操作区
  const footerContent = (() => {
    if (screen === "entry") return null;

    if (screen === "device-check") {
      return (
        <div className="space-y-2">
          <div
            className="flex items-center justify-between text-[11px]"
            style={{ color: "var(--sr-fg-muted)" }}
          >
            <span>
              已启用{" "}
              <strong style={{ color: "var(--sr-fg)" }}>
                {availableDeviceCount} 台
              </strong>
              （{activeDevices.map((d) => `${d.code}号`).join("·") || "无"}）
            </span>
            <span>
              待测{" "}
              <strong style={{ color: "var(--sr-fg)" }}>{pendingCount} 人</strong>{" "}
              ·{" "}
              <strong style={{ color: "var(--sr-primary-text)" }}>
                分 {estimatedBatchCount} 批
              </strong>
            </span>
          </div>
          <button
            type="button"
            data-hotspot="true"
            disabled={availableDeviceCount === 0 || pendingCount === 0}
            onClick={() => onNavigateScreen("batch-plan")}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-semibold transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor:
                availableDeviceCount > 0 && pendingCount > 0
                  ? "var(--sr-primary)"
                  : "var(--sr-surface-2)",
              color:
                availableDeviceCount > 0 && pendingCount > 0
                  ? "#ffffff"
                  : "var(--sr-fg-faint)",
            }}
          >
            <span>
              {availableDeviceCount === 0
                ? "请至少启用 1 台可用设备"
                : `下一步 · 自动分批（${estimatedBatchCount} 批）`}
            </span>
          </button>
        </div>
      );
    }

    if (screen === "batch-plan") {
      return (
        <button
          type="button"
          data-hotspot="true"
          disabled={batches.length === 0}
          onClick={onConfirmBatchesAndEnterCapture}
          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-semibold text-white shadow-sm transition-transform active:scale-[0.99] disabled:opacity-50"
          style={{ backgroundColor: "var(--sr-primary)" }}
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>确认分批，开始第 1 批（共 {batches.length} 批）</span>
        </button>
      );
    }

    if (screen === "batch-capture") {
      if (batchPhase === "ready") {
        return (
          <button
            type="button"
            data-hotspot="true"
            onClick={onStartBatchRecording}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold text-white shadow-sm transition-transform active:scale-[0.99]"
            style={{ backgroundColor: "var(--sr-primary)" }}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>开始第 {currentBatchIdx + 1} 批录入</span>
          </button>
        );
      }
      if (batchPhase === "recording") {
        return (
          <div className="grid grid-cols-[92px_1fr] gap-2">
            <button
              type="button"
              data-hotspot="true"
              onClick={onRestartCurrentBatch}
              className="flex h-11 items-center justify-center gap-1 rounded-xl border text-[12.5px] font-semibold transition-opacity active:opacity-80"
              style={{
                backgroundColor: "var(--sr-surface)",
                borderColor: "var(--sr-border)",
                color: "var(--sr-fg)",
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重来</span>
            </button>
            <button
              type="button"
              data-hotspot="true"
              onClick={onStopBatchRecording}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-semibold text-white shadow-sm transition-transform active:scale-[0.99]"
              style={{ backgroundColor: "var(--sr-rose)" }}
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>结束本批录入</span>
            </button>
          </div>
        );
      }
      return (
        <div className="grid grid-cols-[92px_1fr] gap-2">
          <button
            type="button"
            data-hotspot="true"
            onClick={onRestartCurrentBatch}
            className="flex h-11 items-center justify-center gap-1 rounded-xl border text-[12.5px] font-semibold transition-opacity active:opacity-80"
            style={{
              backgroundColor: "var(--sr-surface)",
              borderColor: "var(--sr-border)",
              color: "var(--sr-fg)",
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重测</span>
          </button>
          <button
            type="button"
            data-hotspot="true"
            onClick={onConfirmBatchAndAdvance}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-semibold text-white shadow-sm transition-transform active:scale-[0.99]"
            style={{ backgroundColor: "var(--sr-success)" }}
          >
            <Check className="h-4 w-4" />
            <span>
              {isLastBatch
                ? "确认并完成全部测试"
                : `开始下一批（${currentBatchIdx + 2}/${totalBatches}）`}
            </span>
          </button>
        </div>
      );
    }

    if (screen === "complete") {
      return (
        <div className="grid grid-cols-[112px_1fr] gap-2">
          <button
            type="button"
            data-hotspot="true"
            onClick={() => onNavigateScreen("entry")}
            className="flex h-11 items-center justify-center rounded-xl border text-[12.5px] font-semibold"
            style={{
              backgroundColor: "var(--sr-surface)",
              borderColor: "var(--sr-border)",
              color: "var(--sr-fg)",
            }}
          >
            返回数据录入
          </button>
          <button
            type="button"
            data-hotspot="true"
            onClick={onSubmitAll}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-semibold text-white shadow-sm transition-transform active:scale-[0.99]"
            style={{
              backgroundColor: submitted
                ? "var(--sr-success)"
                : "var(--sr-primary)",
            }}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{submitted ? "已提交同步 · 再次更新" : "提交成绩"}</span>
          </button>
        </div>
      );
    }
    return null;
  })();

  // 完成页统计
  const completeStats = React.useMemo(() => {
    const vals = testedStudents
      .map((s) => records[s.id])
      .filter((r): r is StudentScoreRecord => Boolean(r));
    if (vals.length === 0) {
      return { avg: 0, max: 0, excellentRate: 0, adjustedNum: 0 };
    }
    const sum = vals.reduce((acc, r) => acc + r.finalCount, 0);
    const max = Math.max(...vals.map((r) => r.finalCount));
    const adjustedNum = vals.filter((r) => r.adjusted).length;
    const excellentCount = testedStudents.filter((s) => {
      const r = records[s.id];
      return r && calculateJumpRopeGrade(r.finalCount, s.gender).label === "优秀";
    }).length;
    return {
      avg: Math.round(sum / vals.length),
      max,
      excellentRate: Math.round((excellentCount / vals.length) * 100),
      adjustedNum,
    };
  }, [records, testedStudents]);

  const sortedCompleteStudents = React.useMemo(() => {
    return [...testedStudents].sort((a, b) => {
      if (completeSort === "scoreDesc") {
        const ca = records[a.id]?.finalCount ?? 0;
        const cb = records[b.id]?.finalCount ?? 0;
        if (cb !== ca) return cb - ca;
      }
      return a.no.localeCompare(b.no, "zh-CN");
    });
  }, [completeSort, records, testedStudents]);

  return (
    <div className="rope-phone flex h-full w-full flex-col">
      <PhoneViewport
        platform="app"
        title={navConfig.title}
        canBack={navConfig.canBack}
        onBack={navConfig.onBack}
        rightAction={navConfig.rightAction}
        footer={footerContent}
      >
        {/* ============================================================
            SCREEN 1: 数据录入（首页：事件信息 -> 待测/已测 -> 录入方式）
           ============================================================ */}
        {screen === "entry" && (
          <div className="space-y-3.5 p-3.5">
            {/* 1. 事件头卡：事件标题 + 操作人员 + 参与人数 + 场地 + 日期 */}
            <section
              className="rounded-2xl border p-4 shadow-sm"
              style={{
                backgroundColor: "var(--sr-surface)",
                borderColor: "var(--sr-border)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: "var(--sr-primary-soft)",
                    color: "var(--sr-primary-text)",
                  }}
                >
                  <Activity className="h-3 w-3" />
                  {ACTIVE_TEST_META.eventTag}
                </span>

                <span
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold"
                  style={
                    submitted || pendingCount === 0
                      ? {
                          backgroundColor: "var(--sr-success-soft)",
                          borderColor: "var(--sr-success-border)",
                          color: "var(--sr-success-text)",
                        }
                      : testedCount > 0
                      ? {
                          backgroundColor: "var(--sr-primary-soft)",
                          borderColor: "var(--sr-primary-border)",
                          color: "var(--sr-primary-text)",
                        }
                      : {
                          backgroundColor: "var(--sr-amber-soft)",
                          borderColor: "var(--sr-amber-border)",
                          color: "var(--sr-amber-text)",
                        }
                  }
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor:
                        submitted || pendingCount === 0
                          ? "var(--sr-success)"
                          : testedCount > 0
                          ? "var(--sr-primary)"
                          : "#f59e0b",
                    }}
                  />
                  {submitted
                    ? "已提交"
                    : pendingCount === 0
                    ? "全员已测"
                    : testedCount > 0
                    ? "录入中"
                    : "待录入"}
                </span>
              </div>

              <h1
                className="mt-2.5 text-[17px] font-bold leading-snug tracking-tight"
                style={{ color: "var(--sr-fg)" }}
              >
                {ACTIVE_TEST_META.title}
              </h1>

              {/* 2×2 基础现场信息网格 */}
              <div
                className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-[11.5px]"
                style={{ borderColor: "var(--sr-border-subtle)" }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <User
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: "var(--sr-fg-faint)" }}
                  />
                  <span className="truncate" style={{ color: "var(--sr-fg-muted)" }}>
                    操作：
                    <strong
                      className="font-medium"
                      style={{ color: "var(--sr-fg)" }}
                    >
                      {ACTIVE_TEST_META.operatorName}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <Users
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: "var(--sr-fg-faint)" }}
                  />
                  <span className="truncate" style={{ color: "var(--sr-fg-muted)" }}>
                    人数：
                    <strong
                      className="font-medium tabular-nums"
                      style={{ color: "var(--sr-fg)" }}
                    >
                      {totalEligible} 人
                    </strong>
                    {absentStudents.length > 0
                      ? `（假${absentStudents.length}）`
                      : ""}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: "var(--sr-fg-faint)" }}
                  />
                  <span
                    className="truncate font-medium"
                    style={{ color: "var(--sr-fg-secondary)" }}
                  >
                    {ACTIVE_TEST_META.venue}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <Calendar
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: "var(--sr-fg-faint)" }}
                  />
                  <span
                    className="truncate font-medium tabular-nums"
                    style={{ color: "var(--sr-fg-secondary)" }}
                  >
                    {ACTIVE_TEST_META.date} {ACTIVE_TEST_META.timeSlot}
                  </span>
                </div>
              </div>
            </section>

            {/* 2. 待测 / 已测进度卡（严格位于事件信息之下） */}
            <section
              className="rounded-2xl border p-3.5 shadow-sm"
              style={{
                backgroundColor: "var(--sr-surface)",
                borderColor: "var(--sr-border)",
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-[12px] font-semibold"
                  style={{ color: "var(--sr-fg)" }}
                >
                  测试人员进度
                </span>
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => openRosterSheet("pending")}
                  className="inline-flex items-center gap-0.5 text-[11.5px] font-medium"
                  style={{ color: "var(--sr-primary-text)" }}
                >
                  <span>查看名单</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => openRosterSheet("pending")}
                  className="flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: "var(--sr-amber-soft)",
                    borderColor: "var(--sr-amber-border)",
                  }}
                >
                  <div>
                    <div
                      className="text-[11px] font-medium"
                      style={{ color: "var(--sr-amber-text)" }}
                    >
                      待测人员
                    </div>
                    <div
                      className="mt-1 flex items-baseline gap-0.5 font-mono text-[22px] font-bold leading-none tabular-nums"
                      style={{ color: "var(--sr-amber-text)" }}
                    >
                      <span>{pendingCount}</span>
                      <span className="text-[11px] font-medium">人</span>
                    </div>
                  </div>
                  <Clock
                    className="h-4 w-4 opacity-75"
                    style={{ color: "var(--sr-amber-text)" }}
                  />
                </button>

                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => openRosterSheet("tested")}
                  className="flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: "var(--sr-success-soft)",
                    borderColor: "var(--sr-success-border)",
                  }}
                >
                  <div>
                    <div
                      className="text-[11px] font-medium"
                      style={{ color: "var(--sr-success-text)" }}
                    >
                      已测人员
                    </div>
                    <div
                      className="mt-1 flex items-baseline gap-0.5 font-mono text-[22px] font-bold leading-none tabular-nums"
                      style={{ color: "var(--sr-success-text)" }}
                    >
                      <span>{testedCount}</span>
                      <span className="text-[11px] font-medium">人</span>
                    </div>
                  </div>
                  <CheckCircle2
                    className="h-4 w-4 opacity-75"
                    style={{ color: "var(--sr-success-text)" }}
                  />
                </button>
              </div>

              {/* 简洁进度条 */}
              <div className="mt-3">
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--sr-surface-2)" }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: "var(--sr-primary)",
                    }}
                  />
                </div>
                <div
                  className="mt-1.5 flex items-center justify-between text-[10.5px]"
                  style={{ color: "var(--sr-fg-muted)" }}
                >
                  <span>计时标准：{ACTIVE_TEST_META.durationSec} 秒单摇</span>
                  <span className="tabular-nums font-medium">
                    完成度 {testedCount}/{totalEligible}（{progressPct}%）
                  </span>
                </div>
              </div>
            </section>

            {/* 3. 选择录入方式（无冗余赛事列表） */}
            <section className="space-y-2.5 pt-0.5">
              <div
                className="px-0.5 text-[11.5px] font-semibold"
                style={{ color: "var(--sr-fg-muted)" }}
              >
                选择录入方式
              </div>

              {/* 主入口：设备录入（或查看全部成绩） */}
              {pendingCount > 0 ? (
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => onNavigateScreen("device-check")}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left text-white shadow-sm transition-transform active:scale-[0.99]"
                  style={{
                    background:
                      "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                  }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/18">
                      <Bluetooth className="h-5 w-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold leading-tight">
                        {testedCount > 0
                          ? `继续设备录入（待测 ${pendingCount} 人）`
                          : "设备录入"}
                      </div>
                      <div className="mt-1 truncate text-[11.5px] text-blue-100">
                        连接智能跳绳 · 自动分批实时计数
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-white/80" />
                </button>
              ) : (
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => onNavigateScreen("complete")}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left text-white shadow-sm transition-transform active:scale-[0.99]"
                  style={{ backgroundColor: "var(--sr-success)" }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/18">
                      <CheckCircle2 className="h-5 w-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold leading-tight">
                        查看全部成绩（{testedCount} 人）
                      </div>
                      <div className="mt-1 truncate text-[11.5px] text-emerald-100">
                        全员已完成测试，可复核或提交同步
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-white/80" />
                </button>
              )}

              {/* 次入口：手工录入 & OCR 录入 */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => onUnsupportedModeClick("手工录入")}
                  className="flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: "var(--sr-surface)",
                    borderColor: "var(--sr-border)",
                  }}
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: "var(--sr-surface-2)",
                      color: "var(--sr-fg-secondary)",
                    }}
                  >
                    <Edit3 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-[13px] font-semibold"
                      style={{ color: "var(--sr-fg)" }}
                    >
                      手工录入
                    </div>
                    <div
                      className="text-[10px]"
                      style={{ color: "var(--sr-fg-muted)" }}
                    >
                      逐人输入次数
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  data-hotspot="true"
                  onClick={() => onUnsupportedModeClick("OCR 录入")}
                  className="flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: "var(--sr-surface)",
                    borderColor: "var(--sr-border)",
                  }}
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: "var(--sr-surface-2)",
                      color: "var(--sr-fg-secondary)",
                    }}
                  >
                    <Camera className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-[13px] font-semibold"
                      style={{ color: "var(--sr-fg)" }}
                    >
                      OCR 录入
                    </div>
                    <div
                      className="text-[10px]"
                      style={{ color: "var(--sr-fg-muted)" }}
                    >
                      拍照识别成绩单
                    </div>
                  </div>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            SCREEN 2: 设备检查（检查可用设备数量）
           ============================================================ */}
        {screen === "device-check" && (
          <div className="space-y-3 p-3.5">
            {/* 可用设备数量 Hero 卡 */}
            <div
              className="rounded-2xl p-3.5 text-white shadow-sm"
              style={{
                background:
                  "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
              }}
            >
              <div className="flex items-center justify-between text-[11px] text-blue-100">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {scanningDevices ? (
                    <BluetoothSearching className="h-3.5 w-3.5 animate-pulse" />
                  ) : (
                    <Bluetooth className="h-3.5 w-3.5" />
                  )}
                  {scanningDevices ? "正在扫描蓝牙跳绳…" : "可用设备检查"}
                </span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
                  共发现 {devices.length} 台
                </span>
              </div>

              <div className="mt-2.5 flex items-end justify-between">
                <div>
                  <div className="text-[11px] text-blue-100">可用设备数量</div>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="font-mono text-[32px] font-bold leading-none tabular-nums">
                      {availableDeviceCount}
                    </span>
                    <span className="text-[12.5px] text-blue-100">
                      台可用（每批 {availableDeviceCount} 人）
                    </span>
                  </div>
                </div>
                <div className="text-right text-[11px] text-blue-100">
                  <div>待测 {pendingCount} 人</div>
                  <div className="font-semibold text-white">
                    预计 {estimatedBatchCount} 批
                  </div>
                </div>
              </div>
            </div>

            <div
              className="flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px]"
              style={{
                backgroundColor: "var(--sr-primary-soft)",
                borderColor: "var(--sr-primary-border)",
                color: "var(--sr-primary-text)",
              }}
            >
              <Lightbulb className="h-3.5 w-3.5 shrink-0" />
              <span>编号 1~6 号与实物跳绳一一对应，可点「闪灯」快速定位。</span>
            </div>

            {scanningDevices ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="flex h-[58px] animate-pulse items-center justify-between rounded-xl border px-3"
                    style={{
                      backgroundColor: "var(--sr-surface)",
                      borderColor: "var(--sr-border)",
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="h-9 w-9 rounded-xl"
                        style={{ backgroundColor: "var(--sr-surface-2)" }}
                      />
                      <div className="space-y-1.5">
                        <div
                          className="h-3 w-24 rounded"
                          style={{ backgroundColor: "var(--sr-surface-2)" }}
                        />
                        <div
                          className="h-2.5 w-28 rounded"
                          style={{ backgroundColor: "var(--sr-surface-2)" }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {devices.map((dev) => {
                  const isOffline = dev.status === "offline";
                  const isLow = dev.status === "low-battery";
                  const isPinging = pingingId === dev.id;

                  return (
                    <div
                      key={dev.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all",
                        !dev.selected && !isOffline && "opacity-75"
                      )}
                      style={{
                        backgroundColor: "var(--sr-surface)",
                        borderColor: isPinging
                          ? "var(--sr-primary)"
                          : "var(--sr-border)",
                        boxShadow: isPinging
                          ? "0 0 0 2px rgba(59,130,246,0.24)"
                          : undefined,
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl text-[12px] font-bold leading-none"
                          style={
                            isOffline || !dev.selected
                              ? {
                                  backgroundColor: "var(--sr-surface-2)",
                                  color: "var(--sr-fg-muted)",
                                }
                              : {
                                  backgroundColor: "var(--sr-primary)",
                                  color: "#ffffff",
                                }
                          }
                        >
                          <span>{dev.code}</span>
                          <span className="mt-0.5 text-[8.5px] font-medium opacity-85">
                            号
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-[13px] font-semibold"
                              style={{ color: "var(--sr-fg)" }}
                            >
                              {dev.label}
                            </span>
                            <span
                              className="rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold"
                              style={
                                isOffline
                                  ? {
                                      backgroundColor: "var(--sr-rose-soft)",
                                      color: "var(--sr-rose-text)",
                                    }
                                  : isLow
                                  ? {
                                      backgroundColor: "var(--sr-amber-soft)",
                                      color: "var(--sr-amber-text)",
                                    }
                                  : {
                                      backgroundColor: "var(--sr-success-soft)",
                                      color: "var(--sr-success-text)",
                                    }
                              }
                            >
                              {isOffline
                                ? "未连接"
                                : isLow
                                ? "低电量"
                                : "已就绪"}
                            </span>
                          </div>

                          <div
                            className="mt-0.5 flex items-center gap-2.5 text-[10.5px]"
                            style={{ color: "var(--sr-fg-muted)" }}
                          >
                            <span className="font-mono">{dev.mac}</span>
                            {!isOffline && (
                              <span className="inline-flex items-center gap-0.5">
                                {isLow ? (
                                  <BatteryLow
                                    className="h-3 w-3"
                                    style={{ color: "var(--sr-amber-text)" }}
                                  />
                                ) : (
                                  <Battery
                                    className="h-3 w-3"
                                    style={{ color: "var(--sr-success-text)" }}
                                  />
                                )}
                                {dev.battery}%
                              </span>
                            )}
                            {!isOffline && (
                              <span className="inline-flex items-center gap-0.5">
                                <Signal className="h-3 w-3" />
                                {dev.signal === 3 ? "信号强" : "信号中"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {isOffline ? (
                          <button
                            type="button"
                            data-hotspot="true"
                            onClick={() => onReconnectDevice(dev.id)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold active:scale-95"
                            style={{
                              backgroundColor: "var(--sr-surface-2)",
                              borderColor: "var(--sr-border)",
                              color: "var(--sr-fg)",
                            }}
                          >
                            <WifiOff
                              className="h-3 w-3"
                              style={{ color: "var(--sr-rose-text)" }}
                            />
                            <span>重连</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleTriggerPing(dev)}
                              className="rounded-lg border px-2 py-1 text-[10.5px] font-medium transition-colors"
                              style={
                                isPinging
                                  ? {
                                      backgroundColor: "var(--sr-primary-soft)",
                                      borderColor: "var(--sr-primary)",
                                      color: "var(--sr-primary-text)",
                                    }
                                  : {
                                      backgroundColor: "var(--sr-surface-2)",
                                      borderColor: "var(--sr-border)",
                                      color: "var(--sr-fg-muted)",
                                    }
                              }
                            >
                              {isPinging ? "闪灯中" : "闪灯"}
                            </button>

                            <button
                              type="button"
                              data-hotspot="true"
                              aria-label={`切换${dev.label}启用状态`}
                              onClick={() => onToggleDevice(dev.id)}
                              className="relative h-6 w-10 rounded-full transition-colors"
                              style={{
                                backgroundColor: dev.selected
                                  ? "var(--sr-primary)"
                                  : "var(--sr-border)",
                              }}
                            >
                              <span
                                className={cn(
                                  "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                                  dev.selected ? "left-[18px]" : "left-0.5"
                                )}
                              />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            SCREEN 3: 分批编排（紧凑 2 列设备槽位网格，一眼看完各批）
           ============================================================ */}
        {screen === "batch-plan" && (
          <div className="space-y-3 p-3.5">
            {/* 汇总与排序条 */}
            <div
              className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5"
              style={{
                backgroundColor: "var(--sr-surface)",
                borderColor: "var(--sr-border)",
              }}
            >
              <div className="flex items-center gap-2 text-[11.5px]">
                <span style={{ color: "var(--sr-fg-muted)" }}>
                  待测{" "}
                  <strong style={{ color: "var(--sr-amber-text)" }}>
                    {pendingCount}人
                  </strong>
                </span>
                <span style={{ color: "var(--sr-fg-faint)" }}>·</span>
                <span style={{ color: "var(--sr-fg-muted)" }}>
                  设备{" "}
                  <strong style={{ color: "var(--sr-primary-text)" }}>
                    {availableDeviceCount}台
                  </strong>
                </span>
                <span style={{ color: "var(--sr-fg-faint)" }}>→</span>
                <strong style={{ color: "var(--sr-fg)" }}>
                  分 {batches.length} 批
                </strong>
              </div>

              {testedCount > 0 && (
                <span
                  className="rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: "var(--sr-success-soft)",
                    color: "var(--sr-success-text)",
                  }}
                >
                  已测 {testedCount}人
                </span>
              )}
            </div>

            {/* 排序与固定编号说明 */}
            <div className="flex items-center justify-between gap-2">
              <div
                className="inline-flex rounded-xl border p-0.5 text-[11px]"
                style={{
                  backgroundColor: "var(--sr-surface)",
                  borderColor: "var(--sr-border)",
                }}
              >
                {(
                  [
                    { id: "studentNo" as const, label: "按学号" },
                    { id: "gender" as const, label: "按性别" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSwapSelectedId(null);
                      onChangeSortStrategy(opt.id);
                    }}
                    className="rounded-lg px-2.5 py-1 font-medium transition-colors"
                    style={
                      sortStrategy === opt.id
                        ? {
                            backgroundColor: "var(--sr-primary)",
                            color: "#ffffff",
                          }
                        : { color: "var(--sr-fg-muted)" }
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div
                className="flex items-center gap-1 text-[10.5px]"
                style={{ color: "var(--sr-fg-muted)" }}
              >
                <ArrowLeftRight className="h-3 w-3" />
                <span>点人员可换位 / 标请假</span>
              </div>
            </div>

            {/* 选中换位/请假上下文操作条 */}
            {selectedSwapStudent && (
              <div
                className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px]"
                style={{
                  backgroundColor: "var(--sr-primary-soft)",
                  borderColor: "var(--sr-primary-border)",
                  color: "var(--sr-primary-text)",
                }}
              >
                <span className="truncate font-medium">
                  已选「{selectedSwapStudent.name}」· 点另一位换位
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedSwapStudent.id;
                      setSwapSelectedId(null);
                      onToggleAbsent(id);
                    }}
                    className="rounded-md border px-2 py-0.5 text-[10.5px] font-semibold"
                    style={{
                      backgroundColor: "var(--sr-surface)",
                      borderColor: "var(--sr-rose-border)",
                      color: "var(--sr-rose-text)",
                    }}
                  >
                    标请假
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwapSelectedId(null)}
                    className="rounded-md p-0.5"
                    aria-label="取消选中"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* 批次卡片（紧凑 2 列槽位网格，设备编号固定不变） */}
            <div className="space-y-2.5">
              {batches.map((group) => {
                const filledCount = group.slots.filter((s) => s.student).length;
                return (
                  <div
                    key={group.batchNumber}
                    className="overflow-hidden rounded-2xl border shadow-sm"
                    style={{
                      backgroundColor: "var(--sr-surface)",
                      borderColor: "var(--sr-border)",
                    }}
                  >
                    <div
                      className="flex items-center justify-between border-b px-3 py-2"
                      style={{
                        backgroundColor: "var(--sr-surface-2)",
                        borderColor: "var(--sr-border-subtle)",
                      }}
                    >
                      <span
                        className="text-[12px] font-bold"
                        style={{ color: "var(--sr-fg)" }}
                      >
                        第 {group.batchNumber} 批
                      </span>
                      <span
                        className="text-[10.5px] font-medium"
                        style={{ color: "var(--sr-fg-muted)" }}
                      >
                        {filledCount} 人 · 设备{" "}
                        {group.slots.map((s) => s.deviceCode).join("/")} 号
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 p-2">
                      {group.slots.map((slot) => {
                        const stu = slot.student;
                        const isSelected = stu && swapSelectedId === stu.id;

                        return (
                          <button
                            key={`${group.batchNumber}-${slot.deviceCode}`}
                            type="button"
                            disabled={!stu}
                            onClick={() => stu && handleSelectForSwap(stu.id)}
                            className={cn(
                              "flex items-center gap-2 rounded-xl border px-2 py-2 text-left transition-all",
                              !stu && "cursor-default opacity-50"
                            )}
                            style={{
                              backgroundColor: isSelected
                                ? "var(--sr-primary-soft)"
                                : "var(--sr-canvas)",
                              borderColor: isSelected
                                ? "var(--sr-primary)"
                                : "var(--sr-border-subtle)",
                            }}
                          >
                            <span
                              className="inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md text-[10.5px] font-bold text-white"
                              style={{
                                backgroundColor: stu
                                  ? "var(--sr-primary)"
                                  : "var(--sr-fg-faint)",
                              }}
                            >
                              {slot.deviceCode}号
                            </span>

                            {stu ? (
                              <div className="min-w-0">
                                <div
                                  className="truncate text-[12.5px] font-semibold leading-tight"
                                  style={{ color: "var(--sr-fg)" }}
                                >
                                  {stu.name}
                                </div>
                                <div
                                  className="mt-0.5 text-[10px]"
                                  style={{ color: "var(--sr-fg-muted)" }}
                                >
                                  {stu.no}号 · {stu.gender === "M" ? "男" : "女"}
                                </div>
                              </div>
                            ) : (
                              <span
                                className="text-[11px]"
                                style={{ color: "var(--sr-fg-faint)" }}
                              >
                                本批轮空
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {absentStudents.length > 0 && (
              <div
                className="rounded-xl border p-2.5"
                style={{
                  backgroundColor: "var(--sr-surface)",
                  borderColor: "var(--sr-border)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowAbsentList((v) => !v)}
                  className="flex w-full items-center justify-between text-[11.5px] font-semibold"
                  style={{ color: "var(--sr-fg-muted)" }}
                >
                  <span>已标请假（{absentStudents.length} 人）</span>
                  <span style={{ color: "var(--sr-primary-text)" }}>
                    {showAbsentList ? "收起" : "展开"}
                  </span>
                </button>
                {showAbsentList && (
                  <div
                    className="mt-2 flex flex-wrap gap-1.5 border-t pt-2"
                    style={{ borderColor: "var(--sr-border-subtle)" }}
                  >
                    {absentStudents.map((stu) => (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => onToggleAbsent(stu.id)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px]"
                        style={{
                          backgroundColor: "var(--sr-surface-2)",
                          borderColor: "var(--sr-border)",
                          color: "var(--sr-fg)",
                        }}
                      >
                        <span>
                          {stu.name}({stu.no})
                        </span>
                        <span style={{ color: "var(--sr-primary-text)" }}>
                          恢复
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            SCREEN 4: 分批次录入主界面（录入前 / 录入中 / 结束 / 手工调整 / 下一批）
           ============================================================ */}
        {screen === "batch-capture" && currentBatch && (
          <div className="space-y-3 p-3.5">
            {/* 常驻进度条：待测 / 已测人数 */}
            <div
              className="rounded-2xl border p-2.5 shadow-sm"
              style={{
                backgroundColor: "var(--sr-surface)",
                borderColor: "var(--sr-border)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-lg px-2 py-1 text-[11.5px] font-bold"
                  style={{
                    backgroundColor: "var(--sr-surface-2)",
                    color: "var(--sr-fg)",
                  }}
                >
                  第 {currentBatchIdx + 1} / {totalBatches} 批
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-hotspot="true"
                    onClick={() => openRosterSheet("pending")}
                    className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--sr-amber-soft)",
                      borderColor: "var(--sr-amber-border)",
                      color: "var(--sr-amber-text)",
                    }}
                  >
                    <span>待测</span>
                    <span className="tabular-nums font-bold">{pendingCount}人</span>
                  </button>
                  <button
                    type="button"
                    data-hotspot="true"
                    onClick={() => openRosterSheet("tested")}
                    className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--sr-success-soft)",
                      borderColor: "var(--sr-success-border)",
                      color: "var(--sr-success-text)",
                    }}
                  >
                    <span>已测</span>
                    <span className="tabular-nums font-bold">{testedCount}人</span>
                  </button>
                </div>
              </div>

              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--sr-surface-2)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: "var(--sr-success)",
                  }}
                />
              </div>
            </div>

            {/* 3态状态横幅 */}
            {batchPhase === "ready" && (
              <div
                className="rounded-2xl border p-3"
                style={{
                  backgroundColor: "var(--sr-primary-soft)",
                  borderColor: "var(--sr-primary-border)",
                  color: "var(--sr-primary-text)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold text-white"
                    style={{ backgroundColor: "var(--sr-primary)" }}
                  >
                    第 {currentBatch.batchNumber} 批 · 等待开始
                  </span>
                  <span className="font-mono text-[20px] font-bold tabular-nums">
                    {formatClock(ACTIVE_TEST_META.durationSec)}
                  </span>
                </div>
                <p className="mt-2 text-[11.5px] leading-relaxed">
                  {currentBatchIdx > 0
                    ? "已切换下一批人员，设备编号保持不变。请学生按 1、2、3… 号拿绳就位。"
                    : "请学生按设备编号（1、2、3…）对应持绳就位，核对无误后点击下方开始。"}
                </p>
              </div>
            )}

            {batchPhase === "recording" && (
              <div
                className="rounded-2xl p-3.5 text-white shadow-sm"
                style={{
                  background:
                    "linear-gradient(135deg, #1d4ed8 0%, #4338ca 100%)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold">
                    <span className="h-2 w-2 animate-ping rounded-full bg-emerald-300" />
                    采集中 · 蓝牙实时计数
                  </span>
                  <span className="text-[11px] text-blue-100">
                    第 {currentBatch.batchNumber} 批
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <div>
                    <div className="text-[10.5px] text-blue-100">剩余倒计时</div>
                    <div className="font-mono text-[34px] font-bold leading-none tabular-nums">
                      {formatClock(countdownSec)}
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-blue-100">
                    <div>本批上场</div>
                    <div className="text-[15px] font-bold text-white">
                      {currentBatch.slots.filter((s) => s.student).length} 人
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-emerald-300 transition-all duration-150"
                    style={{
                      width: `${Math.round(
                        ((ACTIVE_TEST_META.durationSec - countdownSec) /
                          ACTIVE_TEST_META.durationSec) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {batchPhase === "finished" && (
              <div
                className="rounded-2xl border p-3"
                style={{
                  backgroundColor: "var(--sr-success-soft)",
                  borderColor: "var(--sr-success-border)",
                  color: "var(--sr-success-text)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold">
                    <CheckCircle2 className="h-4 w-4" />
                    第 {currentBatch.batchNumber} 批采集结束
                  </span>
                  <span className="text-[11px] font-semibold">请核对成绩</span>
                </div>
                <p className="mt-1 text-[11px] opacity-90">
                  如有漏计或误触发，点右侧「调整」手工修改数据并保留原始值。
                </p>
              </div>
            )}

            {/* 固定编号设备-人员列表 */}
            <div className="space-y-2">
              <div
                className="flex items-center justify-between px-0.5 text-[11px]"
                style={{ color: "var(--sr-fg-muted)" }}
              >
                <span className="font-semibold">固定设备编号（编号不变 · 人员轮换）</span>
                <span>
                  {batchPhase === "ready"
                    ? "就绪"
                    : batchPhase === "recording"
                    ? "实时计数"
                    : "可调整"}
                </span>
              </div>

              {currentBatch.slots.map((slot) => {
                const stu = slot.student;
                const rec = stu ? records[stu.id] : undefined;
                const rawCount = stu
                  ? rec?.rawCount ?? liveCounts[stu.id] ?? 0
                  : 0;
                const finalCount = stu ? rec?.finalCount ?? rawCount : 0;
                const isAdjusted = Boolean(rec?.adjusted);
                const grade =
                  stu && batchPhase === "finished"
                    ? calculateJumpRopeGrade(finalCount, stu.gender)
                    : null;
                const isSuspiciousLow =
                  stu && batchPhase === "finished" && finalCount < 105;

                return (
                  <div
                    key={`capture-${currentBatch.batchNumber}-${slot.deviceCode}`}
                    className={cn(
                      "flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 shadow-sm transition-all",
                      !stu && "opacity-55"
                    )}
                    style={{
                      backgroundColor: "var(--sr-surface)",
                      borderColor: isAdjusted
                        ? "var(--sr-amber-border)"
                        : batchPhase === "recording" && stu
                        ? "var(--sr-primary-border)"
                        : "var(--sr-border)",
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl font-bold leading-none"
                        style={
                          stu
                            ? {
                                backgroundColor: "var(--sr-primary)",
                                color: "#ffffff",
                              }
                            : {
                                backgroundColor: "var(--sr-surface-2)",
                                color: "var(--sr-fg-faint)",
                              }
                        }
                      >
                        <span className="text-[15px] tabular-nums">
                          {slot.deviceCode}
                        </span>
                        <span className="mt-0.5 text-[9px] font-medium opacity-90">
                          号设备
                        </span>
                      </div>

                      {stu ? (
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="text-[14.5px] font-bold"
                              style={{ color: "var(--sr-fg)" }}
                            >
                              {stu.name}
                            </span>
                            <span
                              className="text-[10.5px]"
                              style={{ color: "var(--sr-fg-muted)" }}
                            >
                              {stu.no}号 · {stu.gender === "M" ? "男" : "女"}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {batchPhase === "ready" && (
                              <span
                                className="inline-flex items-center gap-1 text-[10.5px]"
                                style={{ color: "var(--sr-success-text)" }}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: "var(--sr-success)" }}
                                />
                                持 {slot.deviceCode} 号绳就位
                              </span>
                            )}

                            {batchPhase === "recording" && (
                              <span
                                className="inline-flex items-center gap-1 text-[10.5px]"
                                style={{ color: "var(--sr-primary-text)" }}
                              >
                                <Activity className="h-3 w-3 animate-pulse" />
                                蓝牙同步中
                              </span>
                            )}

                            {batchPhase === "finished" && grade && (
                              <>
                                <span
                                  className="rounded-md border px-1.5 py-0.5 text-[9.5px] font-semibold"
                                  style={GRADE_STYLE[grade.tone]}
                                >
                                  {grade.label}
                                </span>

                                {isAdjusted ? (
                                  <span
                                    className="rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold"
                                    style={{
                                      backgroundColor: "var(--sr-amber-soft)",
                                      color: "var(--sr-amber-text)",
                                    }}
                                  >
                                    已调整（原 {rawCount}）
                                  </span>
                                ) : isSuspiciousLow ? (
                                  <span
                                    className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold"
                                    style={{
                                      backgroundColor: "var(--sr-rose-soft)",
                                      color: "var(--sr-rose-text)",
                                    }}
                                  >
                                    <AlertTriangle className="h-2.5 w-2.5" />
                                    偏低·建议复核
                                  </span>
                                ) : (
                                  <span
                                    className="text-[10px]"
                                    style={{ color: "var(--sr-fg-muted)" }}
                                  >
                                    设备原始采集
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <div
                            className="text-[13px] font-medium"
                            style={{ color: "var(--sr-fg-muted)" }}
                          >
                            本批轮空
                          </div>
                          <div
                            className="mt-0.5 text-[10.5px]"
                            style={{ color: "var(--sr-fg-faint)" }}
                          >
                            本批无对应测试人员
                          </div>
                        </div>
                      )}
                    </div>

                    {stu && (
                      <div className="flex shrink-0 items-center gap-2">
                        {batchPhase === "ready" && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: "var(--sr-success-soft)",
                              color: "var(--sr-success-text)",
                            }}
                          >
                            已连接
                          </span>
                        )}

                        {batchPhase === "recording" && (
                          <div className="text-right">
                            <div
                              className="font-mono text-[22px] font-bold leading-none tabular-nums"
                              style={{ color: "var(--sr-primary-text)" }}
                            >
                              {finalCount}
                            </div>
                            <div
                              className="mt-0.5 text-[9.5px]"
                              style={{ color: "var(--sr-fg-muted)" }}
                            >
                              次
                            </div>
                          </div>
                        )}

                        {batchPhase === "finished" && (
                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <div
                                className="font-mono text-[21px] font-bold leading-none tabular-nums"
                                style={{ color: "var(--sr-fg)" }}
                              >
                                {finalCount}
                              </div>
                              <div
                                className="mt-0.5 text-[9.5px]"
                                style={{ color: "var(--sr-fg-muted)" }}
                              >
                                次
                              </div>
                            </div>
                            <button
                              type="button"
                              data-hotspot="true"
                              onClick={() =>
                                openAdjustSheet(
                                  stu,
                                  slot.deviceCode,
                                  rawCount,
                                  finalCount,
                                  rec?.adjustReason,
                                  rec?.adjustNote
                                )
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold active:scale-95"
                              style={{
                                backgroundColor: "var(--sr-surface-2)",
                                borderColor: "var(--sr-border)",
                                color: "var(--sr-fg)",
                              }}
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>调整</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============================================================
            SCREEN 5: 全部测试完成汇总页
           ============================================================ */}
        {screen === "complete" && (
          <div className="space-y-3 p-3.5">
            <div
              className="rounded-2xl p-3.5 text-white shadow-sm"
              style={{
                background:
                  "linear-gradient(135deg, #059669 0%, #047857 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold">
                  <Sparkles className="h-3 w-3" />
                  {submitted ? "成绩已提交同步" : "全部批次测试完成"}
                </span>
                {submittedAt && (
                  <span className="text-[10px] text-emerald-100">
                    {submittedAt}
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-[15px] font-bold">
                {ACTIVE_TEST_META.title}
              </h2>

              <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-xl bg-white/15 p-2 text-center">
                <div>
                  <div className="text-[9.5px] text-emerald-100">已测</div>
                  <div className="mt-0.5 text-[15px] font-bold tabular-nums">
                    {testedCount}人
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] text-emerald-100">待测</div>
                  <div className="mt-0.5 text-[15px] font-bold tabular-nums">
                    {pendingCount}人
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] text-emerald-100">均分</div>
                  <div className="mt-0.5 text-[15px] font-bold tabular-nums">
                    {completeStats.avg}次
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] text-emerald-100">调整</div>
                  <div className="mt-0.5 text-[15px] font-bold tabular-nums">
                    {completeStats.adjustedNum}人
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div
                className="text-[12px] font-bold"
                style={{ color: "var(--sr-fg)" }}
              >
                全班成绩核对
              </div>
              <div
                className="inline-flex rounded-lg border p-0.5 text-[10.5px]"
                style={{
                  backgroundColor: "var(--sr-surface)",
                  borderColor: "var(--sr-border)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setCompleteSort("no")}
                  className="rounded-md px-2 py-0.5 font-medium"
                  style={
                    completeSort === "no"
                      ? { backgroundColor: "var(--sr-primary)", color: "#ffffff" }
                      : { color: "var(--sr-fg-muted)" }
                  }
                >
                  按学号
                </button>
                <button
                  type="button"
                  onClick={() => setCompleteSort("scoreDesc")}
                  className="rounded-md px-2 py-0.5 font-medium"
                  style={
                    completeSort === "scoreDesc"
                      ? { backgroundColor: "var(--sr-primary)", color: "#ffffff" }
                      : { color: "var(--sr-fg-muted)" }
                  }
                >
                  按成绩
                </button>
              </div>
            </div>

            <div
              className="divide-y overflow-hidden rounded-2xl border shadow-sm"
              style={{
                backgroundColor: "var(--sr-surface)",
                borderColor: "var(--sr-border)",
              }}
            >
              {sortedCompleteStudents.map((stu) => {
                const rec = records[stu.id];
                if (!rec) return null;
                const grade = calculateJumpRopeGrade(rec.finalCount, stu.gender);
                return (
                  <div
                    key={stu.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5"
                    style={{ borderColor: "var(--sr-border-subtle)" }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[13px] font-bold"
                          style={{ color: "var(--sr-fg)" }}
                        >
                          {stu.name}
                        </span>
                        <span
                          className="text-[10.5px]"
                          style={{ color: "var(--sr-fg-muted)" }}
                        >
                          {stu.no}号
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[9.5px]"
                          style={{
                            backgroundColor: "var(--sr-surface-2)",
                            color: "var(--sr-fg-muted)",
                          }}
                        >
                          第{rec.batchNumber}批 · {rec.deviceCode}号绳
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded border px-1.5 py-0.5 text-[9.5px] font-semibold"
                          style={GRADE_STYLE[grade.tone]}
                        >
                          {grade.label}
                        </span>
                        {rec.adjusted && (
                          <span
                            className="rounded px-1.5 py-0.5 text-[9.5px] font-medium"
                            style={{
                              backgroundColor: "var(--sr-amber-soft)",
                              color: "var(--sr-amber-text)",
                            }}
                          >
                            手工调整（原 {rec.rawCount} · {rec.adjustReason}）
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div
                        className="text-right font-mono text-[17px] font-bold tabular-nums"
                        style={{ color: "var(--sr-fg)" }}
                      >
                        {rec.finalCount}
                        <span
                          className="ml-0.5 text-[10px] font-normal"
                          style={{ color: "var(--sr-fg-muted)" }}
                        >
                          次
                        </span>
                      </div>
                      <button
                        type="button"
                        data-hotspot="true"
                        onClick={() =>
                          openAdjustSheet(
                            stu,
                            rec.deviceCode,
                            rec.rawCount,
                            rec.finalCount,
                            rec.adjustReason,
                            rec.adjustNote
                          )
                        }
                        className="rounded-lg border px-2 py-1 text-[10.5px] font-semibold"
                        style={{
                          backgroundColor: "var(--sr-surface-2)",
                          borderColor: "var(--sr-border)",
                          color: "var(--sr-fg)",
                        }}
                      >
                        调整
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============================================================
            BOTTOM SHEET 1: 手工调整数据抽屉
           ============================================================ */}
        <MobileBottomSheet
          open={Boolean(adjustTarget)}
          onClose={() => setAdjustTarget(null)}
          title="手工调整采集数据"
        >
          {adjustTarget && (
            <div className="space-y-3.5 pb-1">
              <div
                className="flex items-center justify-between rounded-xl border px-3 py-2.5"
                style={{
                  backgroundColor: "var(--sr-surface-2)",
                  borderColor: "var(--sr-border)",
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex h-7 w-9 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                    style={{ backgroundColor: "var(--sr-primary)" }}
                  >
                    {adjustTarget.deviceCode}号
                  </span>
                  <div>
                    <div
                      className="text-[13.5px] font-bold"
                      style={{ color: "var(--sr-fg)" }}
                    >
                      {adjustTarget.student.name}
                    </div>
                    <div
                      className="text-[10.5px]"
                      style={{ color: "var(--sr-fg-muted)" }}
                    >
                      {adjustTarget.student.no}号 ·{" "}
                      {adjustTarget.student.gender === "M" ? "男" : "女"}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className="text-[10px]"
                    style={{ color: "var(--sr-fg-muted)" }}
                  >
                    设备原始采集
                  </div>
                  <div
                    className="font-mono text-[14px] font-bold tabular-nums"
                    style={{ color: "var(--sr-fg)" }}
                  >
                    {adjustTarget.rawCount} 次
                  </div>
                </div>
              </div>

              <div>
                <div
                  className="mb-1.5 text-[11.5px] font-semibold"
                  style={{ color: "var(--sr-fg)" }}
                >
                  调整后成绩（次）
                </div>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: "-10", delta: -10 },
                    { label: "-1", delta: -1 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() =>
                        setDraftCount((v) => Math.max(0, v + btn.delta))
                      }
                      className="h-10 rounded-xl border px-2.5 text-[12px] font-semibold active:scale-95"
                      style={{
                        backgroundColor: "var(--sr-surface-2)",
                        borderColor: "var(--sr-border)",
                        color: "var(--sr-fg)",
                      }}
                    >
                      {btn.label}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    max={350}
                    value={draftCount}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      setDraftCount(
                        Number.isNaN(n) ? 0 : Math.min(350, Math.max(0, n))
                      );
                    }}
                    className="h-10 min-w-0 flex-1 rounded-xl border text-center font-mono text-[18px] font-bold tabular-nums focus:outline-none"
                    style={{
                      backgroundColor: "var(--sr-surface)",
                      borderColor: "var(--sr-primary)",
                      color: "var(--sr-fg)",
                    }}
                  />
                  {[
                    { label: "+1", delta: 1 },
                    { label: "+10", delta: 10 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() =>
                        setDraftCount((v) => Math.min(350, v + btn.delta))
                      }
                      className="h-10 rounded-xl border px-2.5 text-[12px] font-semibold active:scale-95"
                      style={{
                        backgroundColor: "var(--sr-surface-2)",
                        borderColor: "var(--sr-border)",
                        color: "var(--sr-fg)",
                      }}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
                <div
                  className="mt-1.5 flex items-center justify-between text-[10.5px]"
                  style={{ color: "var(--sr-fg-muted)" }}
                >
                  <span>
                    差值：
                    <strong style={{ color: "var(--sr-fg)" }}>
                      {draftCount - adjustTarget.rawCount >= 0
                        ? `+${draftCount - adjustTarget.rawCount}`
                        : draftCount - adjustTarget.rawCount}{" "}
                      次
                    </strong>
                  </span>
                  <span>
                    国标参考：
                    <strong style={{ color: "var(--sr-success-text)" }}>
                      {
                        calculateJumpRopeGrade(
                          draftCount,
                          adjustTarget.student.gender
                        ).label
                      }
                    </strong>
                  </span>
                </div>
              </div>

              <div>
                <div
                  className="mb-1.5 text-[11.5px] font-semibold"
                  style={{ color: "var(--sr-fg)" }}
                >
                  调整原因（留痕记录）
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ADJUST_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setDraftReason(reason)}
                      className="rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                      style={
                        draftReason === reason
                          ? {
                              backgroundColor: "var(--sr-primary-soft)",
                              borderColor: "var(--sr-primary)",
                              color: "var(--sr-primary-text)",
                            }
                          : {
                              backgroundColor: "var(--sr-surface)",
                              borderColor: "var(--sr-border)",
                              color: "var(--sr-fg-muted)",
                            }
                      }
                    >
                      {reason}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="补充备注（可选，如：前10秒绳结卡顿）"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  className="mt-2 h-9 w-full rounded-xl border px-3 text-[11.5px] focus:outline-none"
                  style={{
                    backgroundColor: "var(--sr-surface)",
                    borderColor: "var(--sr-border)",
                    color: "var(--sr-fg)",
                  }}
                />
              </div>

              <div className="grid grid-cols-[116px_1fr] gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onRestoreRawCount(adjustTarget.student.id);
                    setAdjustTarget(null);
                  }}
                  className="h-10 rounded-xl border text-[12px] font-semibold"
                  style={{
                    backgroundColor: "var(--sr-surface-2)",
                    borderColor: "var(--sr-border)",
                    color: "var(--sr-fg)",
                  }}
                >
                  恢复设备原值
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveAdjustment(
                      adjustTarget.student.id,
                      draftCount,
                      draftReason,
                      draftNote.trim() || undefined
                    );
                    setAdjustTarget(null);
                  }}
                  className="flex h-10 items-center justify-center gap-1 rounded-xl text-[13px] font-semibold text-white"
                  style={{ backgroundColor: "var(--sr-primary)" }}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>保存调整</span>
                </button>
              </div>
            </div>
          )}
        </MobileBottomSheet>

        {/* ============================================================
            BOTTOM SHEET 2: 待测 / 已测人员名单抽屉
           ============================================================ */}
        <MobileBottomSheet
          open={rosterOpen}
          onClose={() => setRosterOpen(false)}
          title="测试人员进度名单"
        >
          <div className="space-y-3 pb-1">
            <div
              className="grid grid-cols-2 gap-1 rounded-xl border p-1 text-[12px]"
              style={{
                backgroundColor: "var(--sr-surface-2)",
                borderColor: "var(--sr-border)",
              }}
            >
              <button
                type="button"
                onClick={() => setRosterTab("pending")}
                className="rounded-lg py-1.5 font-semibold transition-colors"
                style={
                  rosterTab === "pending"
                    ? {
                        backgroundColor: "var(--sr-surface)",
                        color: "var(--sr-amber-text)",
                      }
                    : { color: "var(--sr-fg-muted)" }
                }
              >
                待测人员 ({pendingCount})
              </button>
              <button
                type="button"
                onClick={() => setRosterTab("tested")}
                className="rounded-lg py-1.5 font-semibold transition-colors"
                style={
                  rosterTab === "tested"
                    ? {
                        backgroundColor: "var(--sr-surface)",
                        color: "var(--sr-success-text)",
                      }
                    : { color: "var(--sr-fg-muted)" }
                }
              >
                已测人员 ({testedCount})
              </button>
            </div>

            {rosterTab === "tested" ? (
              testedStudents.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed py-8 text-center text-[12px]"
                  style={{
                    borderColor: "var(--sr-border)",
                    color: "var(--sr-fg-muted)",
                  }}
                >
                  暂无已测人员，完成首批次录入后将在此显示
                </div>
              ) : (
                <div
                  className="divide-y rounded-xl border"
                  style={{
                    backgroundColor: "var(--sr-surface)",
                    borderColor: "var(--sr-border)",
                  }}
                >
                  {testedStudents.map((stu) => {
                    const rec = records[stu.id];
                    if (!rec) return null;
                    return (
                      <div
                        key={stu.id}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                        style={{ borderColor: "var(--sr-border-subtle)" }}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-[13px] font-semibold"
                              style={{ color: "var(--sr-fg)" }}
                            >
                              {stu.name}
                            </span>
                            <span
                              className="text-[10.5px]"
                              style={{ color: "var(--sr-fg-muted)" }}
                            >
                              {stu.no}号
                            </span>
                            {rec.adjusted && (
                              <span
                                className="rounded px-1 py-0.5 text-[9px] font-semibold"
                                style={{
                                  backgroundColor: "var(--sr-amber-soft)",
                                  color: "var(--sr-amber-text)",
                                }}
                              >
                                已调整
                              </span>
                            )}
                          </div>
                          <div
                            className="text-[10px]"
                            style={{ color: "var(--sr-fg-muted)" }}
                          >
                            第{rec.batchNumber}批 · {rec.deviceCode}号绳
                            {rec.adjusted ? ` · 原${rec.rawCount}次` : ""}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono text-[15px] font-bold tabular-nums"
                            style={{ color: "var(--sr-fg)" }}
                          >
                            {rec.finalCount}次
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setRosterOpen(false);
                              openAdjustSheet(
                                stu,
                                rec.deviceCode,
                                rec.rawCount,
                                rec.finalCount,
                                rec.adjustReason,
                                rec.adjustNote
                              );
                            }}
                            className="rounded-md border px-2 py-0.5 text-[10.5px] font-medium"
                            style={{
                              backgroundColor: "var(--sr-surface-2)",
                              borderColor: "var(--sr-border)",
                              color: "var(--sr-fg)",
                            }}
                          >
                            调整
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : pendingStudents.length === 0 ? (
              <div
                className="rounded-xl border border-dashed py-8 text-center text-[12px] font-semibold"
                style={{
                  backgroundColor: "var(--sr-success-soft)",
                  borderColor: "var(--sr-success-border)",
                  color: "var(--sr-success-text)",
                }}
              >
                全部应测人员已完成测试
              </div>
            ) : (
              <div
                className="divide-y rounded-xl border"
                style={{
                  backgroundColor: "var(--sr-surface)",
                  borderColor: "var(--sr-border)",
                }}
              >
                {pendingStudents.map((stu, idx) => {
                  const batchSize = Math.max(1, availableDeviceCount);
                  const estBatch = Math.floor(idx / batchSize) + 1;
                  const estDev =
                    activeDevices[idx % batchSize]?.code ?? (idx % batchSize) + 1;
                  return (
                    <div
                      key={stu.id}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                      style={{ borderColor: "var(--sr-border-subtle)" }}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[10.5px] font-bold"
                          style={{
                            backgroundColor: "var(--sr-surface-2)",
                            color: "var(--sr-fg-muted)",
                          }}
                        >
                          {stu.no}
                        </span>
                        <div>
                          <div
                            className="text-[13px] font-semibold"
                            style={{ color: "var(--sr-fg)" }}
                          >
                            {stu.name}
                          </div>
                          <div
                            className="text-[10px]"
                            style={{ color: "var(--sr-fg-muted)" }}
                          >
                            {stu.gender === "M" ? "男" : "女"} · 待测中
                          </div>
                        </div>
                      </div>

                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: "var(--sr-surface-2)",
                          color: "var(--sr-fg-muted)",
                        }}
                      >
                        预计第{estBatch}批 · {estDev}号绳
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </MobileBottomSheet>
      </PhoneViewport>
    </div>
  );
}

/* ============================================================
   全流程静态分镜数据（供「全流程分镜 (7屏)」泳道总览使用）
   ============================================================ */

export interface StoryboardItem {
  id: string;
  code: string;
  title: string;
  shortDesc: string;
  targetScreen: RopeScreenId;
  targetPhase?: BatchPhase;
  renderPreview: () => React.ReactNode;
}

const noop = () => {};

function createStoryboardPreviews(): StoryboardItem[] {
  const baseDevices = createInitialDevices();
  const baseStudents = createInitialStudents(14);
  const readyDevices = baseDevices.filter(
    (d) => d.selected && d.status !== "offline"
  );
  const allBatches = buildBatches(baseStudents, readyDevices, "studentNo");

  const batch1Records: Record<string, StudentScoreRecord> = {};
  allBatches[0]?.slots.forEach((slot, i) => {
    if (!slot.student) return;
    const raw = [164, 152, 138, 171][i] ?? 150;
    const adjusted = i === 1;
    batch1Records[slot.student.id] = {
      studentId: slot.student.id,
      batchNumber: 1,
      deviceCode: slot.deviceCode,
      rawCount: raw,
      finalCount: adjusted ? raw + 6 : raw,
      adjusted,
      adjustReason: adjusted ? "绳体漏计" : undefined,
      recordedAt: "10:12:30",
    };
  });

  const batch2Counts: Record<string, number> = {};
  const batch2Records: Record<string, StudentScoreRecord> = { ...batch1Records };
  allBatches[1]?.slots.forEach((slot, i) => {
    if (!slot.student) return;
    const raw = [158, 96, 149, 166][i] ?? 145;
    batch2Counts[slot.student.id] = raw;
    const adjusted = i === 1;
    batch2Records[slot.student.id] = {
      studentId: slot.student.id,
      batchNumber: 2,
      deviceCode: slot.deviceCode,
      rawCount: raw,
      finalCount: adjusted ? 142 : raw,
      adjusted,
      adjustReason: adjusted ? "绳体漏计" : undefined,
      recordedAt: "10:14:20",
    };
  });

  const allDoneRecords: Record<string, StudentScoreRecord> = {};
  allBatches.forEach((g) => {
    g.slots.forEach((slot, idx) => {
      if (!slot.student) return;
      const raw = 136 + ((g.batchNumber * 11 + idx * 7) % 42);
      const adjusted = g.batchNumber === 2 && idx === 1;
      allDoneRecords[slot.student.id] = {
        studentId: slot.student.id,
        batchNumber: g.batchNumber,
        deviceCode: slot.deviceCode,
        rawCount: raw,
        finalCount: adjusted ? raw + 8 : raw,
        adjusted,
        adjustReason: adjusted ? "绳体漏计" : undefined,
        recordedAt: "10:18:00",
      };
    });
  });

  const recordingLiveCounts: Record<string, number> = {};
  allBatches[1]?.slots.forEach((slot, i) => {
    if (slot.student)
      recordingLiveCounts[slot.student.id] = [94, 88, 81, 97][i] ?? 90;
  });

  const sharedProps = {
    devices: baseDevices,
    students: baseStudents,
    batches: allBatches,
    sortStrategy: "studentNo" as SortStrategy,
    scanningDevices: false,
    submitted: false,
    submittedAt: null,
    interactive: false,
    onBackFromEntry: noop,
    onNavigateScreen: noop,
    onStartDeviceScan: noop,
    onToggleDevice: noop,
    onReconnectDevice: noop,
    onPingDevice: noop,
    onChangeSortStrategy: noop,
    onSwapStudents: noop,
    onToggleAbsent: noop,
    onConfirmBatchesAndEnterCapture: noop,
    onStartBatchRecording: noop,
    onStopBatchRecording: noop,
    onRestartCurrentBatch: noop,
    onConfirmBatchAndAdvance: noop,
    onSaveAdjustment: noop,
    onRestoreRawCount: noop,
    onSubmitAll: noop,
    onUnsupportedModeClick: noop,
  };

  return [
    {
      id: "S-01",
      code: "S-01",
      title: "数据录入（首页）",
      shortDesc: "事件头信息 + 待测/已测进度 + 设备/手工/OCR 三入口",
      targetScreen: "entry",
      renderPreview: () => (
        <SmartRopeAppView
          {...sharedProps}
          screen="entry"
          batchPhase="ready"
          currentBatchIdx={0}
          countdownSec={60}
          liveCounts={{}}
          records={{}}
        />
      ),
    },
    {
      id: "S-02",
      code: "S-02",
      title: "设备检查 · 可用数量",
      shortDesc: "扫描周边蓝牙跳绳，确认可用设备数（4台），支持闪灯与重连",
      targetScreen: "device-check",
      renderPreview: () => (
        <SmartRopeAppView
          {...sharedProps}
          screen="device-check"
          batchPhase="ready"
          currentBatchIdx={0}
          countdownSec={60}
          liveCounts={{}}
          records={{}}
        />
      ),
    },
    {
      id: "S-03",
      code: "S-03",
      title: "分批编排 · 按设备切分",
      shortDesc: "14人按4台设备切为4批，2列紧凑视图，设备号固定1~4号",
      targetScreen: "batch-plan",
      renderPreview: () => (
        <SmartRopeAppView
          {...sharedProps}
          screen="batch-plan"
          batchPhase="ready"
          currentBatchIdx={0}
          countdownSec={60}
          liveCounts={{}}
          records={{}}
        />
      ),
    },
    {
      id: "S-04A",
      code: "S-04A",
      title: "分批录入 · 录入前",
      shortDesc: "固定设备号1~4对应本批学生，就位后点击「开始本批录入」",
      targetScreen: "batch-capture",
      targetPhase: "ready",
      renderPreview: () => (
        <SmartRopeAppView
          {...sharedProps}
          screen="batch-capture"
          batchPhase="ready"
          currentBatchIdx={1}
          countdownSec={60}
          liveCounts={{}}
          records={batch1Records}
        />
      ),
    },
    {
      id: "S-04B",
      code: "S-04B",
      title: "分批录入 · 录入中",
      shortDesc: "60秒倒计时与蓝牙实时计数同步，实时追踪待测/已测进度",
      targetScreen: "batch-capture",
      targetPhase: "recording",
      renderPreview: () => (
        <SmartRopeAppView
          {...sharedProps}
          screen="batch-capture"
          batchPhase="recording"
          currentBatchIdx={1}
          countdownSec={26}
          liveCounts={recordingLiveCounts}
          records={batch1Records}
        />
      ),
    },
    {
      id: "S-04C",
      code: "S-04C",
      title: "分批录入 · 结束与调整",
      shortDesc: "采集结束可点「调整」手工修正漏计并留痕，确认切下一批",
      targetScreen: "batch-capture",
      targetPhase: "finished",
      renderPreview: () => (
        <SmartRopeAppView
          {...sharedProps}
          screen="batch-capture"
          batchPhase="finished"
          currentBatchIdx={1}
          countdownSec={0}
          liveCounts={batch2Counts}
          records={batch2Records}
        />
      ),
    },
    {
      id: "S-05",
      code: "S-05",
      title: "测试完成 · 核对提交",
      shortDesc: "待测归零，汇总班级均分与调整记录，复核无误后提交成绩",
      targetScreen: "complete",
      renderPreview: () => (
        <SmartRopeAppView
          {...sharedProps}
          screen="complete"
          batchPhase="finished"
          currentBatchIdx={allBatches.length - 1}
          countdownSec={0}
          liveCounts={{}}
          records={allDoneRecords}
        />
      ),
    },
  ];
}

export const STORYBOARD_SCREENS: StoryboardItem[] = createStoryboardPreviews();
