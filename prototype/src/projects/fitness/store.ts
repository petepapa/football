import * as React from "react";
import { createInitialFitnessState } from "./data";
import { computeRecordScores, METRIC_MAP } from "./scoring";
import { runGradeStratifiedSampling } from "./stratifiedSampling";
import type {
  FeaturedEventDef,
  FitnessGradeId,
  FitnessMetricKey,
  FitnessRoundRecord,
  FitnessScheduleSession,
  FitnessState,
  ScoreDataSource,
  StratumTier,
} from "./types";

let state: FitnessState = createInitialFitnessState();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

function nowString() {
  return new Date().toLocaleString("zh-CN", { hour12: false });
}

export function useFitnessState(): FitnessState {
  return React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state
  );
}

/** 计算学生在正式测试（pre + challenge，不含淘汰赛和自报打卡）下的各项目最优成绩与总分 */
export function getStudentBestOfficialSummary(studentId: string) {
  const st = state.students.find((s) => s.id === studentId);
  if (!st) return null;
  const officialRecs = state.roundRecords.filter(
    (r) =>
      r.studentId === studentId &&
      (r.source === "official_pre" || r.source === "official_challenge")
  );
  if (officialRecs.length === 0) return null;

  const bestMetrics: Partial<Record<FitnessMetricKey, number>> = {};
  const bestSources: Partial<Record<FitnessMetricKey, string>> = {};

  (Object.keys(METRIC_MAP) as FitnessMetricKey[]).forEach((key) => {
    const def = METRIC_MAP[key];
    let bestVal: number | undefined;
    let bestRound = "";
    for (const rec of officialRecs) {
      const v = rec.metrics[key];
      if (v === undefined || Number.isNaN(v)) continue;
      if (v < def.validRange[0] || v > def.validRange[1]) continue;
      if (bestVal === undefined) {
        bestVal = v;
        bestRound = rec.roundLabel;
      } else if (def.lowerIsBetter ? v < bestVal : v > bestVal) {
        bestVal = v;
        bestRound = rec.roundLabel;
      }
    }
    if (bestVal !== undefined) {
      bestMetrics[key] = bestVal;
      bestSources[key] = bestRound;
    }
  });

  const computed = computeRecordScores(bestMetrics, st.gender, st.gradeId);
  return {
    student: st,
    bestMetrics,
    bestSources,
    ...computed,
    roundCount: officialRecs.length,
  };
}

export function toggleSeasonMergeSportsMeet(merged: boolean) {
  state = {
    ...state,
    season: { ...state.season, mergeWithSportsMeet: merged },
  };
  emit();
}

export function toggleDeliverableDone(deliverableId: string) {
  state = {
    ...state,
    season: {
      ...state.season,
      serviceDeliverables: state.season.serviceDeliverables.map((d) =>
        d.id === deliverableId ? { ...d, done: !d.done } : d
      ),
    },
  };
  emit();
}

export function toggleSeasonLevel(
  level: keyof FitnessState["season"]["enabledLevels"]
) {
  if (level === "pre") return; // 预选赛全员必做，不允许关闭
  state = {
    ...state,
    season: {
      ...state.season,
      enabledLevels: {
        ...state.season.enabledLevels,
        [level]: !state.season.enabledLevels[level],
      },
    },
  };
  emit();
}

export function addFeaturedEvent(ev: Omit<FeaturedEventDef, "id">) {
  if (state.featuredEvents.length >= 3) {
    return { ok: false, message: "合规上限：每校每赛季最多设置 3 个特色项目" };
  }
  const highRiskKeywords = ["攀岩", "极限", "格斗", "散打", "高空", "蹦极"];
  if (highRiskKeywords.some((kw) => ev.name.includes(kw))) {
    return {
      ok: false,
      message: "安全红线拦截：高风险或强对抗性项目不予报备通过",
    };
  }
  const created: FeaturedEventDef = {
    ...ev,
    id: `fe-${Date.now().toString(36)}`,
  };
  state = {
    ...state,
    featuredEvents: [...state.featuredEvents, created],
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        time: nowString(),
        operator: "陈思远",
        role: "赛事专员",
        action: `新增特色项目「${created.name}」（仅个人参与 · 不进上报）`,
      },
      ...state.auditLogs,
    ],
  };
  emit();
  return { ok: true, message: `已添加特色项目「${created.name}」` };
}

export function approveFeaturedEvent(eventId: string) {
  state = {
    ...state,
    featuredEvents: state.featuredEvents.map((e) =>
      e.id === eventId ? { ...e, approved: true, approvalNote: "专员核准备案通过" } : e
    ),
  };
  emit();
}

export function updateStudentExemption(
  studentId: string,
  exemption: "normal" | "exempt" | "deferred",
  reason?: string
) {
  state = {
    ...state,
    students: state.students.map((s) =>
      s.id === studentId ? { ...s, exemption, exemptionReason: reason } : s
    ),
  };
  emit();
}

export function upsertRoundMetricScore(params: {
  studentId: string;
  roundId: string;
  roundLabel: string;
  source: ScoreDataSource;
  metric: FitnessMetricKey;
  value: number;
  operator?: string;
}) {
  const st = state.students.find((s) => s.id === params.studentId);
  if (!st) return;

  const existing = state.roundRecords.find(
    (r) => r.studentId === params.studentId && r.roundId === params.roundId
  );

  if (existing) {
    const nextMetrics = { ...existing.metrics, [params.metric]: params.value };
    const scored = computeRecordScores(nextMetrics, st.gender, st.gradeId);
    const updated: FitnessRoundRecord = {
      ...existing,
      metrics: nextMetrics,
      metricScores: scored.metricScores,
      totalScore: scored.totalScore,
      gradeLevel: scored.gradeLevel,
      anomalyFlags: scored.anomalyFlags,
      recordedBy: params.operator ?? existing.recordedBy,
      recordedAt: nowString(),
    };
    state = {
      ...state,
      roundRecords: state.roundRecords.map((r) => (r.id === existing.id ? updated : r)),
    };
  } else {
    const nextMetrics = { [params.metric]: params.value };
    const scored = computeRecordScores(nextMetrics, st.gender, st.gradeId);
    const created: FitnessRoundRecord = {
      id: `rec-${Date.now().toString(36)}`,
      studentId: params.studentId,
      roundId: params.roundId,
      roundLabel: params.roundLabel,
      source: params.source,
      captureMode: "manual",
      metrics: nextMetrics,
      metricScores: scored.metricScores,
      totalScore: scored.totalScore,
      gradeLevel: scored.gradeLevel,
      anomalyFlags: scored.anomalyFlags,
      recordedBy: params.operator ?? "刘志刚",
      recordedAt: nowString(),
    };
    state = {
      ...state,
      roundRecords: [...state.roundRecords, created],
    };
  }
  emit();
}

export function syncOfflineRecords() {
  if (state.offlinePendingCount === 0) return;
  state = {
    ...state,
    offlinePendingCount: 0,
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        time: nowString(),
        operator: "刘志刚",
        role: "引导教师",
        action: "操场离线暂存成绩已补传校验入库",
      },
      ...state.auditLogs,
    ],
  };
  emit();
}

export function addScheduleSession(session: Omit<FitnessScheduleSession, "id">) {
  // 校验中长跑是否与其他高强度项目同日同年级
  const sameDayConflict = state.sessions.some(
    (s) =>
      s.gradeId === session.gradeId &&
      s.date === session.date &&
      ((session.metrics.includes("enduranceRun") &&
        s.metrics.some((m) => m !== "bmi" && m !== "vitalCapacity" && m !== "enduranceRun")) ||
        (s.metrics.includes("enduranceRun") &&
          session.metrics.some((m) => m !== "bmi" && m !== "vitalCapacity" && m !== "enduranceRun")))
  );
  if (sameDayConflict) {
    return {
      ok: false,
      message: "排测冲突阻断：中长跑（1000/800米）必须与速度/力量高强度项目错日安排",
    };
  }
  const created: FitnessScheduleSession = {
    ...session,
    id: `ses-${Date.now().toString(36)}`,
  };
  state = {
    ...state,
    sessions: [...state.sessions, created],
  };
  emit();
  return { ok: true, message: "已添加排测日程" };
}

export function createChallenge(params: {
  gradeId: FitnessGradeId;
  challengerClassId: string;
  targetClassId: string | "self";
  focusMetric: FitnessMetricKey;
  trainIntervalDays: number;
  date: string;
  note: string;
}) {
  const preRecs = state.roundRecords.filter((r) => {
    const st = state.students.find((s) => s.id === r.studentId);
    return st?.classId === params.challengerClassId && r.source === "official_pre";
  });
  const avg =
    preRecs.length > 0
      ? Number(
          (
            preRecs.reduce((acc, r) => acc + (r.metricScores[params.focusMetric] ?? 75), 0) /
            preRecs.length
          ).toFixed(1)
        )
      : 76.0;

  state = {
    ...state,
    challenges: [
      {
        id: `ch-${Date.now().toString(36)}`,
        ...params,
        status: "训练间隔中",
        beforeAvg: avg,
      },
      ...state.challenges,
    ],
  };
  emit();
}

export function redrawKnockoutRound(gradeId: FitnessGradeId, roundNo: number, customSeed?: number) {
  const preScoresByStudent: Record<string, number> = {};
  state.roundRecords
    .filter((r) => r.source === "official_pre")
    .forEach((r) => {
      preScoresByStudent[r.studentId] = r.totalScore;
    });

  const playedBefore = new Set<string>();
  state.knockoutSamples
    .filter((s) => s.gradeId === gradeId && s.roundNo < roundNo)
    .forEach((s) => s.starters.forEach((st) => playedBefore.add(st.studentId)));

  const targetClassIds = new Set(
    state.knockoutSamples
      .filter((s) => s.gradeId === gradeId && s.roundNo === roundNo)
      .map((s) => s.classId)
  );
  const targetClasses = state.classes.filter(
    (c) => c.gradeId === gradeId && (targetClassIds.size === 0 || targetClassIds.has(c.id))
  );

  const seed = customSeed ?? Math.floor(Date.now() % 100000000);
  const result = runGradeStratifiedSampling({
    gradeId,
    roundNo,
    classes: targetClasses,
    students: state.students,
    preScoresByStudent,
    previouslyPlayedIds: playedBefore,
    baseSeed: seed,
  });

  state = {
    ...state,
    knockoutSamples: [
      ...state.knockoutSamples.filter((s) => !(s.gradeId === gradeId && s.roundNo === roundNo)),
      ...result.samples,
    ],
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        time: nowString(),
        operator: "陈思远",
        role: "赛事专员",
        action: `重新执行第 ${roundNo} 轮分层随机抽样（Seed: ${seed}）`,
        detail: `队间极差 ${result.rangeDiff} 分；${result.notes.join("；") || "一次通过全部相近性校验"}`,
      },
      ...state.auditLogs,
    ],
  };
  emit();
  return result;
}

export function substituteKnockoutStarter(params: {
  sampleId: string;
  starterStudentId: string;
  reserveStudentId: string;
  reason: string;
}) {
  const target = state.knockoutSamples.find((s) => s.id === params.sampleId);
  if (!target || target.locked) {
    return { ok: false, message: "该队名单已开赛锁定，赛中不得更换替补" };
  }
  const starter = target.starters.find((s) => s.studentId === params.starterStudentId);
  const reserve = target.reserves.find((r) => r.studentId === params.reserveStudentId);
  if (!starter || !reserve) {
    return { ok: false, message: "未找到对应主力或替补席位" };
  }
  const sameTier = starter.tier === reserve.tier;
  const tierLabel = (t: StratumTier) => (t === "high" ? "高分组" : t === "mid" ? "中分组" : "低分组");

  const nextStarters = target.starters.map((s) =>
    s.studentId === starter.studentId
      ? { ...reserve, slotId: starter.slotId, role: "starter" as const }
      : s
  );
  const nextReserves = target.reserves.filter((r) => r.studentId !== reserve.studentId);

  const subLog = {
    id: `sub-${Date.now()}`,
    time: nowString(),
    tier: starter.tier,
    outStudentName: starter.studentName,
    inStudentName: reserve.studentName,
    reason: params.reason || "伤病/请假赛前顶替",
    operator: "周文博（班主任申报）",
    crossTierNote: sameTier
      ? undefined
      : `同层替补不足，由${tierLabel(reserve.tier)}跨层顶替${tierLabel(starter.tier)}（已标注偏差）`,
  };

  const nextSampleAvg = Number(
    (nextStarters.reduce((acc, s) => acc + s.preTotalScore, 0) / nextStarters.length).toFixed(1)
  );

  state = {
    ...state,
    knockoutSamples: state.knockoutSamples.map((s) =>
      s.id === target.id
        ? {
            ...s,
            starters: nextStarters,
            reserves: nextReserves,
            sampleAvgScore: nextSampleAvg,
            diffFromClass: Number(Math.abs(nextSampleAvg - s.classAvgScore).toFixed(1)),
            substitutions: [...s.substitutions, subLog],
          }
        : s
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        time: nowString(),
        operator: "周文博",
        role: "班主任",
        action: `替补顶替申报：${reserve.studentName} 顶替 ${starter.studentName}`,
        reason: subLog.reason,
        detail: subLog.crossTierNote ?? "同层顶替，符合分层公平要求",
      },
      ...state.auditLogs,
    ],
  };
  emit();
  return { ok: true, message: "已完成赛前替补顶替并留痕" };
}

export function lockKnockoutSample(sampleId: string) {
  state = {
    ...state,
    knockoutSamples: state.knockoutSamples.map((s) =>
      s.id === sampleId ? { ...s, locked: true } : s
    ),
  };
  emit();
}

export function submitKnockoutMatchScore(params: {
  pairingId: string;
  homeScore: number;
  awayScore: number;
  tieBreakerNote?: string;
}) {
  const pairing = state.knockoutPairings.find((p) => p.id === params.pairingId);
  if (!pairing || pairing.awayClassId === "BYE") return;

  const winner =
    params.homeScore > params.awayScore
      ? pairing.homeClassId
      : params.awayScore > params.homeScore
      ? pairing.awayClassId
      : pairing.homeClassId;

  state = {
    ...state,
    knockoutPairings: state.knockoutPairings.map((p) =>
      p.id === pairing.id
        ? {
            ...p,
            homeScore: params.homeScore,
            awayScore: params.awayScore,
            winnerClassId: winner,
            tieBreakerUsed: params.homeScore === params.awayScore ? params.tieBreakerNote : undefined,
            status: "FINISHED",
          }
        : p
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        time: nowString(),
        operator: "刘志刚",
        role: "现场主裁判",
        action: `录入淘汰赛 ${pairing.code} 成绩：${params.homeScore} : ${params.awayScore}`,
        detail: "淘汰赛成绩不进入国标上报数据源（仅竞赛展示）",
      },
      ...state.auditLogs,
    ],
  };
  emit();
}

export function signOffOfficialReport(signer: string) {
  state = {
    ...state,
    schoolSignedBy: signer,
    schoolSignedAt: nowString(),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        time: nowString(),
        operator: signer,
        role: "学校负责人",
        action: "学校签字确认《国家学生体质健康标准》正式测试上报汇总数据",
      },
      ...state.auditLogs,
    ],
  };
  emit();
}

export function markReportExported() {
  state = {
    ...state,
    lastExportedAt: nowString(),
  };
  emit();
}
