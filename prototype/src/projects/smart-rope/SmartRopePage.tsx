import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  Eye,
  FastForward,
  Layers,
  Moon,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Users,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { PhoneMiniCard } from "@/mobile-showcase/PhoneChrome";
import type {
  PhoneThemePreference,
  ResolvedPhoneTheme,
} from "@/mobile-showcase/types";
import { MasterThemeToggle } from "@/projects/master-platform/MasterThemeToggle";
import "@/projects/master-platform/masterPlatform.css";
import {
  ACTIVE_TEST_META,
  buildBatches,
  computeDeterministicTargetCount,
  createInitialDevices,
  createInitialStudents,
  type RosterPresetCount,
} from "./mockData";
import { STORYBOARD_SCREENS, SmartRopeAppView } from "./SmartRopeAppView";
import type {
  AdjustReason,
  BatchGroup,
  BatchPhase,
  CaptureSpeedMode,
  RopeDevice,
  RopeScreenId,
  SortStrategy,
  StudentScoreRecord,
  TestStudent,
} from "./types";

const STEP_ITEMS: { id: RopeScreenId; num: number; label: string }[] = [
  { id: "entry", num: 1, label: "数据录入" },
  { id: "device-check", num: 2, label: "设备检查" },
  { id: "batch-plan", num: 3, label: "分批编排" },
  { id: "batch-capture", num: 4, label: "分批录入" },
  { id: "complete", num: 5, label: "测试完成" },
];

const SCREEN_SPEC_NOTES: Record<
  RopeScreenId,
  { title: string; points: string[] }
> = {
  entry: {
    title: "1. 数据录入（首页）· 当前事件与录入方式",
    points: [
      "顶部展示从列表点入的当前测试事件（标题、操作人员、参与人数、场地与日期信息），无冗余事件列表。",
      "事件信息下方紧接「待测人员 / 已测人员」进度卡片与完成度进度条，点击即可查看详细名单。",
      "底部提供「设备录入」（主入口）、「手工录入」与「OCR 录入」三种现场录入方式。",
    ],
  },
  "device-check": {
    title: "2. 设备检查 · 确认可用设备数量",
    points: [
      "点击设备录入后自动扫描周边蓝牙智能跳绳，突出显示当前「可用设备数量」。",
      "支持单台开关启用/停用、低电量预警提醒、「闪灯」核对实物编号，以及离线设备一键重连。",
      "底部实时测算：按当前已选可用设备数与待测人数，需要分几批完成测试。",
    ],
  },
  "batch-plan": {
    title: "3. 自动分批 · 按设备数量切分人员",
    points: [
      "严格按照可用设备数量把待测人员自动切分为多个批次（如 14 人 / 4 台 = 4 批）。",
      "每批设备编号固定为 1、2、3、4……不变，仅轮换人员；支持按学号/性别排序、点击换位与临时请假。",
      "末批人数不足设备数时保留空设备槽位标注「本批轮空」，避免现场发错绳。",
    ],
  },
  "batch-capture": {
    title: "4. 分批录入 · 开始/录中/结束/调分/下一批",
    points: [
      "录入前（等待开始）：老师按 1、2、3… 编号发绳就位，核对人员后点击「开始本批录入」。",
      "录入中：60 秒倒计时与各设备实时计数同步跳动，可重来或提前结束。",
      "结束阶段：点击学生右侧「调整」可手工修改数据并记录原因与原始值；确认后自动进入下一批，设备编号不变、人员切换为下一批。",
    ],
  },
  complete: {
    title: "5. 全部测试完成 · 核对与提交",
    points: [
      "全员测试完成后待测人员归零，展示班级均分、评级分布与手工调整留痕人数。",
      "提交前仍支持点击任意学生「调整」复核数据；确认无误后点击「提交并同步成绩」。",
    ],
  },
};

function nowClockString(): string {
  const d = new Date();
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

function useGlobalDarkMode(): boolean {
  const [isDark, setIsDark] = React.useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark")
  );

  React.useEffect(() => {
    const el = document.documentElement;
    const sync = () => setIsDark(el.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

export function SmartRopePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewMode: "interactive" | "storyboard" =
    searchParams.get("view") === "storyboard" ? "storyboard" : "interactive";

  const globalDark = useGlobalDarkMode();
  const [phoneThemePref, setPhoneThemePref] =
    React.useState<PhoneThemePreference>("auto");
  const resolvedPhoneTheme: ResolvedPhoneTheme =
    phoneThemePref === "auto" ? (globalDark ? "dark" : "light") : phoneThemePref;
  const [showHotspots, setShowHotspots] = React.useState(false);

  // 核心流程状态
  const [screen, setScreen] = React.useState<RopeScreenId>("entry");
  const [batchPhase, setBatchPhase] = React.useState<BatchPhase>("ready");
  const [rosterPreset, setRosterPreset] = React.useState<RosterPresetCount>(14);
  const [devices, setDevices] = React.useState<RopeDevice[]>(() =>
    createInitialDevices()
  );
  const [students, setStudents] = React.useState<TestStudent[]>(() =>
    createInitialStudents(14)
  );
  const [sortStrategy, setSortStrategy] = React.useState<SortStrategy>("studentNo");
  const [batches, setBatches] = React.useState<BatchGroup[]>(() =>
    buildBatches(
      createInitialStudents(14),
      createInitialDevices().filter((d) => d.selected && d.status !== "offline"),
      "studentNo"
    )
  );
  const [currentBatchIdx, setCurrentBatchIdx] = React.useState<number>(0);

  // 采集模拟控制
  const [speedMode, setSpeedMode] = React.useState<CaptureSpeedMode>("demo");
  const [countdownSec, setCountdownSec] = React.useState<number>(
    ACTIVE_TEST_META.durationSec
  );
  const [liveCounts, setLiveCounts] = React.useState<Record<string, number>>({});
  const [records, setRecords] = React.useState<Record<string, StudentScoreRecord>>({});
  const [scanningDevices, setScanningDevices] = React.useState<boolean>(false);
  const [submitted, setSubmitted] = React.useState<boolean>(false);
  const [submittedAt, setSubmittedAt] = React.useState<string | null>(null);

  const scanTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, []);

  // 计算统计值
  const eligibleStudents = React.useMemo(
    () => students.filter((s) => !s.absent),
    [students]
  );
  const testedCount = React.useMemo(
    () => eligibleStudents.filter((s) => Boolean(records[s.id])).length,
    [eligibleStudents, records]
  );
  const pendingStudents = React.useMemo(
    () => eligibleStudents.filter((s) => !records[s.id]),
    [eligibleStudents, records]
  );
  const pendingCount = pendingStudents.length;
  const activeDevices = React.useMemo(
    () =>
      devices
        .filter((d) => d.selected && d.status !== "offline")
        .sort((a, b) => a.code - b.code),
    [devices]
  );
  const adjustedCount = React.useMemo(
    () => Object.values(records).filter((r) => r.adjusted).length,
    [records]
  );

  // 当在 device-check 或 batch-plan 时，保持 batches 与当前可用设备/待测人员同步（除非刚刚手动换位）
  const recomputeBatches = React.useCallback(
    (
      nextStudents: TestStudent[],
      nextDevices: RopeDevice[],
      nextSort: SortStrategy,
      nextRecords: Record<string, StudentScoreRecord>,
      preserveOrder = false
    ) => {
      const nextPending = nextStudents.filter(
        (s) => !s.absent && !nextRecords[s.id]
      );
      const nextActiveDevs = nextDevices
        .filter((d) => d.selected && d.status !== "offline")
        .sort((a, b) => a.code - b.code);
      setBatches(
        buildBatches(nextPending, nextActiveDevs, nextSort, preserveOrder)
      );
    },
    []
  );

  // 把指定批次的实时计数落入 records（当录满结束或提前结束时调用）
  const commitCurrentBatchToRecords = React.useCallback(
    (finalLiveCounts: Record<string, number>) => {
      const group = batches[currentBatchIdx];
      if (!group) return;
      const timeStr = nowClockString();
      setRecords((prev) => {
        const next = { ...prev };
        group.slots.forEach((slot) => {
          if (!slot.student) return;
          const cnt = finalLiveCounts[slot.student.id] ?? 0;
          next[slot.student.id] = {
            studentId: slot.student.id,
            batchNumber: group.batchNumber,
            deviceCode: slot.deviceCode,
            rawCount: cnt,
            finalCount: cnt,
            adjusted: false,
            recordedAt: timeStr,
          };
        });
        return next;
      });
    },
    [batches, currentBatchIdx]
  );

  // 倒计时与蓝牙实时跳绳次数模拟
  const liveCountsRef = React.useRef(liveCounts);
  liveCountsRef.current = liveCounts;

  React.useEffect(() => {
    if (screen !== "batch-capture" || batchPhase !== "recording") return;
    const group = batches[currentBatchIdx];
    if (!group) return;

    const totalSec = ACTIVE_TEST_META.durationSec;
    const tickMs = speedMode === "demo" ? 100 : 1000;
    let remaining = countdownSec;

    const timer = window.setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      const elapsed = totalSec - remaining;
      const progress = elapsed / totalSec;

      const updated: Record<string, number> = { ...liveCountsRef.current };
      group.slots.forEach((slot, slotIdx) => {
        if (!slot.student) return;
        const target = computeDeterministicTargetCount(slot.student.id);
        // 微微非线性起步与收尾，模拟真实跳绳节奏
        const wobble = Math.sin(elapsed * 0.45 + slotIdx * 1.7) * 1.8;
        const nextVal =
          remaining === 0
            ? target
            : Math.max(0, Math.min(target, Math.round(target * progress + wobble)));
        updated[slot.student.id] = nextVal;
      });

      liveCountsRef.current = updated;
      setLiveCounts(updated);
      setCountdownSec(remaining);

      if (remaining <= 0) {
        window.clearInterval(timer);
        commitCurrentBatchToRecords(updated);
        setBatchPhase("finished");
        toast.success(`第 ${group.batchNumber} 批采集结束，请核对数据`);
      }
    }, tickMs);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, batchPhase, currentBatchIdx, speedMode]);

  // 导航与扫描
  const triggerDeviceScan = React.useCallback(() => {
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    setScanningDevices(true);
    scanTimerRef.current = window.setTimeout(() => {
      setScanningDevices(false);
    }, 600);
  }, []);

  const handleNavigateScreen = (target: RopeScreenId) => {
    if (target === "device-check") {
      triggerDeviceScan();
    }
    if (target === "batch-plan") {
      recomputeBatches(students, devices, sortStrategy, records, false);
    }
    setScreen(target);
  };

  const handleToggleDevice = (deviceId: string) => {
    setDevices((prev) => {
      const next = prev.map((d) =>
        d.id === deviceId ? { ...d, selected: !d.selected } : d
      );
      recomputeBatches(students, next, sortStrategy, records, false);
      return next;
    });
  };

  const handleReconnectDevice = (deviceId: string) => {
    toast.info("正在尝试重连 6号跳绳…");
    window.setTimeout(() => {
      setDevices((prev) => {
        const next = prev.map((d) =>
          d.id === deviceId
            ? {
                ...d,
                status: "ready" as const,
                battery: 74,
                signal: 3 as const,
                selected: true,
              }
            : d
        );
        recomputeBatches(students, next, sortStrategy, records, false);
        return next;
      });
      toast.success("6号跳绳已连接并加入可用设备");
    }, 450);
  };

  const handlePingDevice = (dev: RopeDevice) => {
    toast.info(`${dev.label}已发出蜂鸣闪灯，请核对实物编号`);
  };

  const handleChangeSortStrategy = (nextSort: SortStrategy) => {
    setSortStrategy(nextSort);
    recomputeBatches(students, devices, nextSort, records, false);
  };

  const handleSwapStudents = (studentIdA: string, studentIdB: string) => {
    // 基于当前 batches 展平待测顺序后交换两个学生，并按 preserveOrder 重建批次
    const flatPending = batches.flatMap((g) =>
      g.slots.map((s) => s.student).filter((s): s is TestStudent => Boolean(s))
    );
    const idxA = flatPending.findIndex((s) => s.id === studentIdA);
    const idxB = flatPending.findIndex((s) => s.id === studentIdB);
    if (idxA < 0 || idxB < 0) return;
    const swapped = [...flatPending];
    [swapped[idxA], swapped[idxB]] = [swapped[idxB], swapped[idxA]];
    setBatches(buildBatches(swapped, activeDevices, sortStrategy, true));
    toast.success(`已交换 ${swapped[idxA].name} 与 ${swapped[idxB].name} 的批次位置`);
  };

  const handleToggleAbsent = (studentId: string) => {
    const nextStudents = students.map((s) =>
      s.id === studentId ? { ...s, absent: !s.absent } : s
    );
    setStudents(nextStudents);
    recomputeBatches(nextStudents, devices, sortStrategy, records, false);
    const target = nextStudents.find((s) => s.id === studentId);
    if (target) {
      toast.info(
        target.absent
          ? `已将 ${target.name} 标记为请假，不进入后续分批`
          : `已恢复 ${target.name} 参与测试`
      );
    }
  };

  const handleConfirmBatchesAndEnterCapture = () => {
    if (batches.length === 0) return;
    setCurrentBatchIdx(0);
    setBatchPhase("ready");
    setCountdownSec(ACTIVE_TEST_META.durationSec);
    setLiveCounts({});
    setScreen("batch-capture");
  };

  const handleStartBatchRecording = () => {
    const group = batches[currentBatchIdx];
    if (!group) return;
    const initCounts: Record<string, number> = {};
    group.slots.forEach((slot) => {
      if (slot.student) initCounts[slot.student.id] = 0;
    });
    liveCountsRef.current = initCounts;
    setLiveCounts(initCounts);
    setCountdownSec(ACTIVE_TEST_META.durationSec);
    setBatchPhase("recording");
  };

  const handleStopBatchRecording = () => {
    commitCurrentBatchToRecords(liveCountsRef.current);
    setBatchPhase("finished");
    toast.info(`已提前结束第 ${batches[currentBatchIdx]?.batchNumber ?? currentBatchIdx + 1} 批采集`);
  };

  const handleRestartCurrentBatch = () => {
    const group = batches[currentBatchIdx];
    if (group) {
      setRecords((prev) => {
        const next = { ...prev };
        group.slots.forEach((slot) => {
          if (slot.student) delete next[slot.student.id];
        });
        return next;
      });
    }
    liveCountsRef.current = {};
    setLiveCounts({});
    setCountdownSec(ACTIVE_TEST_META.durationSec);
    setBatchPhase("ready");
    toast.info("已重置本批计数，可重新开始录入");
  };

  const handleConfirmBatchAndAdvance = () => {
    const isLast = currentBatchIdx >= batches.length - 1;
    if (isLast) {
      setScreen("complete");
      toast.success("全部批次测试已完成，请汇总核对");
      return;
    }
    const nextIdx = currentBatchIdx + 1;
    setCurrentBatchIdx(nextIdx);
    setBatchPhase("ready");
    setCountdownSec(ACTIVE_TEST_META.durationSec);
    setLiveCounts({});
    toast.success(
      `第 ${currentBatchIdx + 1} 批已确认，已切换第 ${nextIdx + 1} 批测试人员（设备编号不变）`
    );
  };

  const handleSaveAdjustment = (
    studentId: string,
    newCount: number,
    reason?: AdjustReason,
    note?: string
  ) => {
    setRecords((prev) => {
      const existing = prev[studentId];
      if (!existing) return prev;
      const isSameAsRaw = newCount === existing.rawCount;
      return {
        ...prev,
        [studentId]: {
          ...existing,
          finalCount: newCount,
          adjusted: !isSameAsRaw,
          adjustReason: !isSameAsRaw ? reason ?? "其他" : undefined,
          adjustNote: !isSameAsRaw ? note : undefined,
        },
      };
    });
    toast.success("已保存手工调整成绩并留痕");
  };

  const handleRestoreRawCount = (studentId: string) => {
    setRecords((prev) => {
      const existing = prev[studentId];
      if (!existing) return prev;
      return {
        ...prev,
        [studentId]: {
          ...existing,
          finalCount: existing.rawCount,
          adjusted: false,
          adjustReason: undefined,
          adjustNote: undefined,
        },
      };
    });
    toast.info("已恢复为设备原始采集值");
  };

  const handleSubmitAll = () => {
    const ts = nowClockString();
    setSubmitted(true);
    setSubmittedAt(ts);
    toast.success(`成绩已提交同步（${ts}）`);
  };

  // 重置整个演示
  const resetDemo = (nextPreset: RosterPresetCount = rosterPreset) => {
    const freshDevs = createInitialDevices();
    const freshStus = createInitialStudents(nextPreset);
    setRosterPreset(nextPreset);
    setDevices(freshDevs);
    setStudents(freshStus);
    setSortStrategy("studentNo");
    setRecords({});
    setLiveCounts({});
    setCountdownSec(ACTIVE_TEST_META.durationSec);
    setBatchPhase("ready");
    setCurrentBatchIdx(0);
    setSubmitted(false);
    setSubmittedAt(null);
    setBatches(
      buildBatches(
        freshStus,
        freshDevs.filter((d) => d.selected && d.status !== "offline"),
        "studentNo"
      )
    );
    setScreen("entry");
  };

  // 演示辅助：一键模拟采集完成
  const handleQuickFinishRecording = () => {
    const group = batches[currentBatchIdx];
    if (!group) return;
    const completedCounts: Record<string, number> = {};
    group.slots.forEach((slot) => {
      if (slot.student) {
        completedCounts[slot.student.id] = computeDeterministicTargetCount(
          slot.student.id
        );
      }
    });
    liveCountsRef.current = completedCounts;
    setLiveCounts(completedCounts);
    setCountdownSec(0);
    commitCurrentBatchToRecords(completedCounts);
    setBatchPhase("finished");
    toast.success(`已模拟第 ${group.batchNumber} 批采集完成`);
  };

  // 演示辅助：模拟 2 号设备漏计，便于立即体验「手工调整」
  const handleSimulateDeviceMiss = () => {
    const group = batches[currentBatchIdx];
    const slot2 = group?.slots[1];
    if (!group || !slot2?.student) {
      toast.info("当前批次暂无 2 号设备对应人员");
      return;
    }
    const targetId = slot2.student.id;
    setRecords((prev) => {
      const existing = prev[targetId];
      if (!existing) return prev;
      return {
        ...prev,
        [targetId]: {
          ...existing,
          rawCount: 92,
          finalCount: 92,
          adjusted: false,
          adjustReason: undefined,
        },
      };
    });
    setLiveCounts((prev) => ({ ...prev, [targetId]: 92 }));
    toast.info(
      `已模拟 2号设备(${slot2.student.name})漏计为 92 次，可点右侧「调整」手工修正`
    );
  };

  // 从分镜卡点击直接跳转到真机体验对应屏幕
  const openInteractiveFromStoryboard = (
    targetScreen: RopeScreenId,
    targetPhase?: BatchPhase
  ) => {
    setSearchParams({});
    if (targetScreen === "entry" || targetScreen === "device-check" || targetScreen === "batch-plan") {
      if (targetScreen === "batch-plan") {
        recomputeBatches(students, devices, sortStrategy, records, false);
      }
      setScreen(targetScreen);
      return;
    }

    // 如果跳转到分批录入或完成页时还没有批次或尚未有数据，构造合理演示态
    const activeDevs = devices
      .filter((d) => d.selected && d.status !== "offline")
      .sort((a, b) => a.code - b.code);
    const plan =
      batches.length > 0
        ? batches
        : buildBatches(students.filter((s) => !s.absent), activeDevs, sortStrategy);
    setBatches(plan);

    if (targetScreen === "batch-capture") {
      const idx = Math.min(1, Math.max(0, plan.length - 1));
      // 确保前面批次已测，便于展示已测/待测人数
      const seededRecords: Record<string, StudentScoreRecord> = {};
      for (let b = 0; b < idx; b++) {
        plan[b]?.slots.forEach((slot) => {
          if (!slot.student) return;
          const cnt = computeDeterministicTargetCount(slot.student.id);
          seededRecords[slot.student.id] = {
            studentId: slot.student.id,
            batchNumber: plan[b].batchNumber,
            deviceCode: slot.deviceCode,
            rawCount: cnt,
            finalCount: cnt,
            adjusted: false,
            recordedAt: nowClockString(),
          };
        });
      }
      const phase = targetPhase ?? "ready";
      const curCounts: Record<string, number> = {};
      if (phase === "recording") {
        plan[idx]?.slots.forEach((slot) => {
          if (slot.student) {
            curCounts[slot.student.id] = Math.round(
              computeDeterministicTargetCount(slot.student.id) * 0.58
            );
          }
        });
        setCountdownSec(25);
      } else if (phase === "finished") {
        plan[idx]?.slots.forEach((slot, sIdx) => {
          if (!slot.student) return;
          const raw =
            sIdx === 1
              ? 96
              : computeDeterministicTargetCount(slot.student.id);
          curCounts[slot.student.id] = raw;
          seededRecords[slot.student.id] = {
            studentId: slot.student.id,
            batchNumber: plan[idx].batchNumber,
            deviceCode: slot.deviceCode,
            rawCount: raw,
            finalCount: raw,
            adjusted: false,
            recordedAt: nowClockString(),
          };
        });
        setCountdownSec(0);
      } else {
        setCountdownSec(ACTIVE_TEST_META.durationSec);
      }
      setRecords(seededRecords);
      setLiveCounts(curCounts);
      setCurrentBatchIdx(idx);
      setBatchPhase(phase);
      setScreen("batch-capture");
      return;
    }

    if (targetScreen === "complete") {
      const allRecs: Record<string, StudentScoreRecord> = {};
      plan.forEach((g) => {
        g.slots.forEach((slot, sIdx) => {
          if (!slot.student) return;
          const raw = computeDeterministicTargetCount(slot.student.id);
          const adjusted = g.batchNumber === 2 && sIdx === 1;
          allRecs[slot.student.id] = {
            studentId: slot.student.id,
            batchNumber: g.batchNumber,
            deviceCode: slot.deviceCode,
            rawCount: raw,
            finalCount: adjusted ? raw + 8 : raw,
            adjusted,
            adjustReason: adjusted ? "绳体漏计" : undefined,
            recordedAt: nowClockString(),
          };
        });
      });
      setRecords(allRecs);
      setCurrentBatchIdx(Math.max(0, plan.length - 1));
      setBatchPhase("finished");
      setScreen("complete");
    }
  };

  const setView = (nextView: "interactive" | "storyboard") => {
    if (nextView === "storyboard") setSearchParams({ view: "storyboard" });
    else setSearchParams({});
  };

  const specInfo = SCREEN_SPEC_NOTES[screen];

  return (
    <div className="mp-root flex min-h-screen flex-col">
      {/* 统一皇室蓝渐变顶栏 */}
      <header className="mp-header sticky top-0 z-40 h-[52px] shrink-0">
        <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="mp-header-btn inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>原型中心</span>
            </button>

            <span className="hidden text-white/35 sm:inline">/</span>

            <div className="flex min-w-0 items-center gap-2">
              <Bluetooth className="hidden h-4 w-4 shrink-0 text-sky-200 sm:inline" />
              <span className="truncate text-[14px] font-semibold tracking-tight text-white">
                智能跳绳 · App 端设备录入原型
              </span>
              <span className="hidden rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/90 md:inline">
                独立手机原型
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* 视图切换：真机交互 / 全流程分镜 */}
            <div className="mp-mode-switch hidden sm:inline-flex">
              <button
                type="button"
                onClick={() => setView("interactive")}
                className={cn(
                  "mp-mode-btn inline-flex items-center gap-1",
                  viewMode === "interactive" && "mp-mode-btn-active"
                )}
              >
                <Smartphone className="h-3 w-3" />
                <span>真机交互体验</span>
              </button>
              <button
                type="button"
                onClick={() => setView("storyboard")}
                className={cn(
                  "mp-mode-btn inline-flex items-center gap-1",
                  viewMode === "storyboard" && "mp-mode-btn-active"
                )}
              >
                <Layers className="h-3 w-3" />
                <span>全流程分镜 (7屏)</span>
              </button>
            </div>

            {/* 手机壳主题（默认跟随全局暗黑模式，也可独立切换） */}
            <div className="mp-mode-switch hidden md:inline-flex">
              {(
                [
                  { id: "auto" as const, label: "跟随" },
                  { id: "light" as const, label: "浅色", icon: Sun },
                  { id: "dark" as const, label: "深色", icon: Moon },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPhoneThemePref(opt.id)}
                  className={cn(
                    "mp-mode-btn inline-flex items-center gap-1",
                    phoneThemePref === opt.id && "mp-mode-btn-active"
                  )}
                >
                  {"icon" in opt && <opt.icon className="h-3 w-3" />}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                resetDemo(rosterPreset);
                toast.info("已重置智能跳绳测试演示");
              }}
              className="mp-header-btn inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12px] font-medium"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">重置演示</span>
            </button>

            <MasterThemeToggle />
          </div>
        </div>
      </header>

      {/* ============================================================
          VIEW 1: 真机交互体验
         ============================================================ */}
      {viewMode === "interactive" ? (
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6">
          {/* 移动端视图快捷切换条（小屏显示） */}
          <div className="mb-4 flex items-center justify-between gap-2 sm:hidden">
            <div className="flex gap-1 rounded-lg border border-[var(--mp-border)] bg-[var(--mp-card-bg)] p-1 text-[12px]">
              <button
                type="button"
                onClick={() => setView("interactive")}
                className="rounded-md bg-[var(--mp-primary)] px-2.5 py-1 font-medium text-white"
              >
                真机交互
              </button>
              <button
                type="button"
                onClick={() => setView("storyboard")}
                className="rounded-md px-2.5 py-1 font-medium"
                style={{ color: "var(--mp-text-muted)" }}
              >
                7屏分镜
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                setPhoneThemePref(
                  resolvedPhoneTheme === "light" ? "dark" : "light"
                )
              }
              className="mp-btn-secondary px-2.5 py-1 text-[12px]"
            >
              {resolvedPhoneTheme === "light" ? "切换深色手机" : "切换浅色手机"}
            </button>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[424px_1fr]">
            {/* 左侧：真实手机壳 + 主题/热区快捷控制 */}
            <div className="mp-card flex flex-col items-center px-4 py-4 lg:sticky lg:top-[68px]">
              <div className="mb-2.5 flex w-full flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span
                  className="inline-flex items-center gap-1.5 font-medium"
                  style={{ color: "var(--mp-text-secondary)" }}
                >
                  <Smartphone className="h-3.5 w-3.5 text-[#3461d9]" />
                  App 端真机原型（{resolvedPhoneTheme === "dark" ? "暗黑" : "浅色"}）
                </span>
                <div className="flex items-center gap-1.5">
                  <div
                    className="inline-flex rounded-md border p-0.5 text-[10.5px]"
                    style={{
                      borderColor: "var(--mp-border)",
                      backgroundColor: "var(--mp-card-subtle)",
                    }}
                  >
                    {(
                      [
                        { id: "auto" as const, label: "跟随" },
                        { id: "light" as const, label: "浅" },
                        { id: "dark" as const, label: "暗" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPhoneThemePref(opt.id)}
                        className={cn(
                          "rounded px-1.5 py-0.5 font-medium transition-colors",
                          phoneThemePref === opt.id
                            ? "bg-[var(--mp-primary)] text-white"
                            : "text-[var(--mp-text-muted)]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHotspots((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors",
                      showHotspots
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-[var(--mp-border)] text-[var(--mp-text-muted)]"
                    )}
                  >
                    <Eye className="h-3 w-3" />
                    <span>{showHotspots ? "热区中" : "热区"}</span>
                  </button>
                </div>
              </div>

              <div className="phone-shell shrink-0">
                <div className="phone-notch" />
                <div
                  data-phone-theme={resolvedPhoneTheme}
                  className={cn(
                    "phone-screen rope-phone-screen",
                    showHotspots && "hotspot-active"
                  )}
                >
                  <SmartRopeAppView
                    screen={screen}
                    batchPhase={batchPhase}
                    devices={devices}
                    students={students}
                    batches={batches}
                    currentBatchIdx={currentBatchIdx}
                    countdownSec={countdownSec}
                    liveCounts={liveCounts}
                    records={records}
                    sortStrategy={sortStrategy}
                    scanningDevices={scanningDevices}
                    submitted={submitted}
                    submittedAt={submittedAt}
                    interactive
                    onBackFromEntry={() =>
                      toast.info("模拟返回上一级测试/比赛列表")
                    }
                    onNavigateScreen={handleNavigateScreen}
                    onStartDeviceScan={triggerDeviceScan}
                    onToggleDevice={handleToggleDevice}
                    onReconnectDevice={handleReconnectDevice}
                    onPingDevice={handlePingDevice}
                    onChangeSortStrategy={handleChangeSortStrategy}
                    onSwapStudents={handleSwapStudents}
                    onToggleAbsent={handleToggleAbsent}
                    onConfirmBatchesAndEnterCapture={handleConfirmBatchesAndEnterCapture}
                    onStartBatchRecording={handleStartBatchRecording}
                    onStopBatchRecording={handleStopBatchRecording}
                    onRestartCurrentBatch={handleRestartCurrentBatch}
                    onConfirmBatchAndAdvance={handleConfirmBatchAndAdvance}
                    onSaveAdjustment={handleSaveAdjustment}
                    onRestoreRawCount={handleRestoreRawCount}
                    onSubmitAll={handleSubmitAll}
                    onUnsupportedModeClick={(mode) =>
                      toast.info(`当前原型聚焦「设备录入」流程，${mode}暂未展开`)
                    }
                  />
                </div>
              </div>
            </div>

            {/* 右侧：流程进度 + 实时状态遥测 + 演示模拟器控制台 */}
            <div className="min-w-0 space-y-5">
              {/* 5 步流程导航卡 */}
              <section className="mp-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-semibold">操作流程步骤</h2>
                    <p
                      className="mt-0.5 text-[12px]"
                      style={{ color: "var(--mp-text-muted)" }}
                    >
                      建议直接在左侧手机屏幕内依次点击完成全流程，也可点击下方步骤快速预览对应界面。
                    </p>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--mp-primary-soft)",
                      color: "var(--mp-primary)",
                    }}
                  >
                    设备录入主链路
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {STEP_ITEMS.map((item) => {
                    const active = screen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.id === "batch-capture") {
                            openInteractiveFromStoryboard("batch-capture", "ready");
                          } else if (item.id === "complete") {
                            openInteractiveFromStoryboard("complete");
                          } else {
                            handleNavigateScreen(item.id);
                          }
                        }}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition-all",
                          active
                            ? "border-[#3461d9] bg-[var(--mp-primary-soft)] font-semibold"
                            : "border-[var(--mp-border)] bg-[var(--mp-card-subtle)] hover:border-[var(--mp-border-strong)]"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                            active
                              ? "bg-[#3461d9] text-white"
                              : "bg-[var(--mp-border)] text-[var(--mp-text-secondary)]"
                          )}
                        >
                          {item.num}
                        </span>
                        <span className="truncate text-[12.5px]">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 实时数据状态遥测 */}
              <section className="mp-card p-5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#3461d9]" />
                  <h2 className="text-[15px] font-semibold">现场采集实时状态</h2>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="mp-subtle-panel p-3">
                    <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      已测人员
                    </div>
                    <div
                      className="mt-1 text-[20px] font-bold tabular-nums"
                      style={{ color: "var(--mp-success)" }}
                    >
                      {testedCount} 人
                    </div>
                  </div>

                  <div className="mp-subtle-panel p-3">
                    <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      待测人员
                    </div>
                    <div
                      className="mt-1 text-[20px] font-bold tabular-nums"
                      style={{ color: "var(--mp-warning)" }}
                    >
                      {pendingCount} 人
                    </div>
                  </div>

                  <div className="mp-subtle-panel p-3">
                    <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      可用设备数
                    </div>
                    <div
                      className="mt-1 text-[20px] font-bold tabular-nums"
                      style={{ color: "var(--mp-primary)" }}
                    >
                      {activeDevices.length} 台
                    </div>
                  </div>

                  <div className="mp-subtle-panel p-3">
                    <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      当前批次
                    </div>
                    <div className="mt-1 text-[20px] font-bold tabular-nums">
                      {batches.length > 0
                        ? `${Math.min(currentBatchIdx + 1, batches.length)} / ${batches.length}`
                        : "—"}
                    </div>
                  </div>

                  <div className="mp-subtle-panel p-3">
                    <div className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
                      手工调整记录
                    </div>
                    <div
                      className="mt-1 text-[20px] font-bold tabular-nums"
                      style={{ color: "var(--mp-purple)" }}
                    >
                      {adjustedCount} 人
                    </div>
                  </div>
                </div>
              </section>

              {/* 演示模拟器控制 */}
              <section className="mp-card p-5">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-[#3461d9]" />
                  <h2 className="text-[15px] font-semibold">原型演示模拟器</h2>
                </div>

                <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <div
                      className="mb-1.5 text-[12px] font-medium"
                      style={{ color: "var(--mp-text-secondary)" }}
                    >
                      1分钟倒计时倍速
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: "demo" as const, label: "演示加速 (6秒)" },
                          { id: "realtime" as const, label: "真实 60 秒" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSpeedMode(opt.id)}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-[12px] font-medium transition-colors",
                            speedMode === opt.id
                              ? "border-[#3461d9] bg-[var(--mp-primary-soft)] text-[var(--mp-primary)]"
                              : "border-[var(--mp-border)] bg-[var(--mp-card-subtle)]"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div
                      className="mb-1.5 flex items-center gap-1 text-[12px] font-medium"
                      style={{ color: "var(--mp-text-secondary)" }}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>切换待测班级人数（重置批次）</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { count: 8 as const, label: "8人 (2批)" },
                          { count: 14 as const, label: "14人 (4批)" },
                          { count: 22 as const, label: "22人 (6批)" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.count}
                          type="button"
                          onClick={() => {
                            resetDemo(opt.count);
                            toast.info(`已切换为 ${opt.count} 名待测学生`);
                          }}
                          className={cn(
                            "rounded-lg border px-2 py-2 text-[12px] font-medium transition-colors",
                            rosterPreset === opt.count
                              ? "border-[#3461d9] bg-[var(--mp-primary-soft)] text-[var(--mp-primary)]"
                              : "border-[var(--mp-border)] bg-[var(--mp-card-subtle)]"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 分批录入阶段快捷模拟动作 */}
                {screen === "batch-capture" && (
                  <div
                    className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4"
                    style={{ borderColor: "var(--mp-border)" }}
                  >
                    <span
                      className="text-[12px] font-medium"
                      style={{ color: "var(--mp-text-secondary)" }}
                    >
                      当前批次快捷调试：
                    </span>
                    {batchPhase === "recording" && (
                      <button
                        type="button"
                        onClick={handleQuickFinishRecording}
                        className="mp-btn-primary inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium"
                      >
                        <FastForward className="h-3.5 w-3.5" />
                        <span>一键模拟本批采集完成</span>
                      </button>
                    )}
                    {batchPhase === "finished" && (
                      <button
                        type="button"
                        onClick={handleSimulateDeviceMiss}
                        className="mp-btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        <span>模拟 2号设备漏计（92次）</span>
                      </button>
                    )}
                    {batchPhase === "ready" && (
                      <span
                        className="text-[12px]"
                        style={{ color: "var(--mp-text-muted)" }}
                      >
                        请点击手机底部的「开始第 {currentBatchIdx + 1} 批录入」进入实时计数状态。
                      </span>
                    )}
                  </div>
                )}
              </section>

              {/* 当前页面交互规则说明 */}
              <section className="mp-card p-5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#3461d9]" />
                  <h2 className="text-[15px] font-semibold">{specInfo.title}</h2>
                </div>
                <ul
                  className="mt-3 space-y-2 text-[13px] leading-relaxed"
                  style={{ color: "var(--mp-text-secondary)" }}
                >
                  {specInfo.points.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </main>
      ) : (
        /* ============================================================
           VIEW 2: 全流程分镜 (7屏横向故事板)
           ============================================================ */
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          <div className="mp-card p-5">
            <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: "var(--mp-border)" }}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--mp-primary-soft)",
                      color: "var(--mp-primary)",
                    }}
                  >
                    APP 端 · 7 屏完整故事板
                  </span>
                  <h2 className="text-[16px] font-semibold">
                    智能跳绳设备录入全流程分镜
                  </h2>
                </div>
                <p
                  className="mt-1 text-[12.5px]"
                  style={{ color: "var(--mp-text-muted)" }}
                >
                  入口选择 → 设备数量检查 → 按设备自动分批 → 录入前 / 录入中 / 结束手工调整（切下一批固定编号不变）→ 全部完成。点击任意缩略手机即可进入真机交互。
                </p>
              </div>

              <button
                type="button"
                onClick={() => setView("interactive")}
                className="mp-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 px-3.5 text-[12.5px] font-medium"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>进入真机交互体验</span>
              </button>
            </div>

            <div className="mt-5 flex items-start gap-3 overflow-x-auto pb-3">
              {STORYBOARD_SCREENS.map((item, idx) => (
                <React.Fragment key={item.id}>
                  <PhoneMiniCard
                    platform="app"
                    code={item.code}
                    title={item.title}
                    shortDesc={item.shortDesc}
                    phoneTheme={resolvedPhoneTheme}
                    onClick={() =>
                      openInteractiveFromStoryboard(
                        item.targetScreen,
                        item.targetPhase
                      )
                    }
                  >
                    {item.renderPreview()}
                  </PhoneMiniCard>

                  {idx < STORYBOARD_SCREENS.length - 1 && (
                    <div className="mt-[220px] flex shrink-0 items-center justify-center">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--mp-border)] bg-[var(--mp-card-subtle)] text-[var(--mp-text-muted)]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
