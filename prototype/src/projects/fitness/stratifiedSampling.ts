import type {
  FitnessClass,
  FitnessGradeId,
  FitnessStudent,
  KnockoutTeamSample,
  SampledSlot,
  StratumTier,
} from "./types";

/** Mulberry32 可复现伪随机数生成器（传入相同 seed 100% 复现抽签结果） */
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandomWithPriority<T extends { studentId: string }>(
  pool: T[],
  count: number,
  playedIds: Set<string>,
  rng: () => number
): { picked: T[]; remaining: T[] } {
  const unplayed = pool.filter((item) => !playedIds.has(item.studentId));
  const played = pool.filter((item) => playedIds.has(item.studentId));

  const shuffle = (arr: T[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const ordered = [...shuffle(unplayed), ...shuffle(played)];
  const picked = ordered.slice(0, count);
  const pickedSet = new Set(picked.map((x) => x.studentId));
  const remaining = pool.filter((x) => !pickedSet.has(x.studentId));
  return { picked, remaining };
}

interface CandidateStudent {
  studentId: string;
  studentName: string;
  gender: "男" | "女";
  preTotalScore: number;
}

function splitThreeTiers(sortedDesc: CandidateStudent[]): {
  high: CandidateStudent[];
  mid: CandidateStudent[];
  low: CandidateStudent[];
} {
  const n = sortedDesc.length;
  if (n === 0) return { high: [], mid: [], low: [] };
  const base = Math.floor(n / 3);
  const rem = n % 3;
  // 不能整除时向中间层取整（Word 方案 3.2.3 ②）
  const highCount = base;
  const lowCount = base;
  const midCount = base + rem;
  return {
    high: sortedDesc.slice(0, highCount),
    mid: sortedDesc.slice(highCount, highCount + midCount),
    low: sortedDesc.slice(highCount + midCount, highCount + midCount + lowCount),
  };
}

function sampleOneGender(
  candidates: CandidateStudent[],
  playedIds: Set<string>,
  rng: () => number
): { starters: SampledSlot[]; reserves: SampledSlot[] } {
  const sorted = [...candidates].sort((a, b) => b.preTotalScore - a.preTotalScore);
  const tiers = splitThreeTiers(sorted);
  const quotas: { tier: StratumTier; starters: number; reserves: number }[] = [
    { tier: "high", starters: 2, reserves: 1 },
    { tier: "mid", starters: 2, reserves: 1 },
    { tier: "low", starters: 1, reserves: 1 },
  ];

  const starters: SampledSlot[] = [];
  const reserves: SampledSlot[] = [];

  for (const q of quotas) {
    const tierPool = tiers[q.tier];
    const sRes = pickRandomWithPriority(tierPool, q.starters, playedIds, rng);
    sRes.picked.forEach((st, idx) => {
      starters.push({
        slotId: `${st.gender}-${q.tier}-S${idx + 1}`,
        studentId: st.studentId,
        studentName: st.studentName,
        gender: st.gender,
        tier: q.tier,
        role: "starter",
        preTotalScore: st.preTotalScore,
        previouslyPlayed: playedIds.has(st.studentId),
      });
    });

    const rRes = pickRandomWithPriority(sRes.remaining, q.reserves, playedIds, rng);
    rRes.picked.forEach((st, idx) => {
      reserves.push({
        slotId: `${st.gender}-${q.tier}-R${idx + 1}`,
        studentId: st.studentId,
        studentName: st.studentName,
        gender: st.gender,
        tier: q.tier,
        role: "reserve",
        preTotalScore: st.preTotalScore,
        previouslyPlayed: playedIds.has(st.studentId),
      });
    });
  }

  return { starters, reserves };
}

function sampleClassOnce(
  cls: FitnessClass,
  roundNo: number,
  candidates: CandidateStudent[],
  playedIds: Set<string>,
  seed: number,
  redrawCount: number
): KnockoutTeamSample {
  const rng = createRng(seed);
  const males = candidates.filter((c) => c.gender === "男");
  const females = candidates.filter((c) => c.gender === "女");

  const maleRes = sampleOneGender(males, playedIds, rng);
  const femaleRes = sampleOneGender(females, playedIds, rng);

  const starters = [...maleRes.starters, ...femaleRes.starters];
  const reserves = [...maleRes.reserves, ...femaleRes.reserves];

  const classAvgScore =
    candidates.length > 0
      ? Number(
          (
            candidates.reduce((acc, s) => acc + s.preTotalScore, 0) /
            candidates.length
          ).toFixed(1)
        )
      : 0;
  const sampleAvgScore =
    starters.length > 0
      ? Number(
          (
            starters.reduce((acc, s) => acc + s.preTotalScore, 0) /
            starters.length
          ).toFixed(1)
        )
      : 0;

  return {
    id: `sample-${cls.id}-r${roundNo}`,
    roundNo,
    gradeId: cls.gradeId,
    classId: cls.id,
    seed,
    redrawCount,
    classAvgScore,
    sampleAvgScore,
    diffFromClass: Number(Math.abs(sampleAvgScore - classAvgScore).toFixed(1)),
    starters,
    reserves,
    substitutions: [],
    locked: false,
    sampledAt: new Date().toLocaleString("zh-CN", { hour12: false }),
  };
}

export function runGradeStratifiedSampling(params: {
  gradeId: FitnessGradeId;
  roundNo: number;
  classes: FitnessClass[];
  students: FitnessStudent[];
  preScoresByStudent: Record<string, number>;
  previouslyPlayedIds: Set<string>;
  baseSeed: number;
}): { samples: KnockoutTeamSample[]; rangeDiff: number; notes: string[] } {
  const {
    gradeId,
    roundNo,
    classes,
    students,
    preScoresByStudent,
    previouslyPlayedIds,
    baseSeed,
  } = params;
  const gradeClasses = classes.filter((c) => c.gradeId === gradeId);
  const notes: string[] = [];

  const buildCandidates = (classId: string): CandidateStudent[] =>
    students
      .filter((s) => s.classId === classId && s.exemption === "normal")
      .map((s) => ({
        studentId: s.id,
        studentName: s.name,
        gender: s.gender,
        preTotalScore: preScoresByStudent[s.id] ?? 75,
      }));

  // 第一步：各班代表性检验 |sampleAvg - classAvg| <= 3.0，最多重抽 3 次
  let samples: KnockoutTeamSample[] = gradeClasses.map((cls, idx) => {
    const candidates = buildCandidates(cls.id);
    let redraws = 0;
    let seed = baseSeed + idx * 97;
    let sample = sampleClassOnce(cls, roundNo, candidates, previouslyPlayedIds, seed, 0);
    while (sample.diffFromClass > 3.0 && redraws < 3) {
      redraws += 1;
      seed += 131;
      sample = sampleClassOnce(cls, roundNo, candidates, previouslyPlayedIds, seed, redraws);
    }
    if (redraws > 0) {
      notes.push(`${cls.name} 触发代表性重抽 ${redraws} 次（最终班均差 ${sample.diffFromClass} 分）`);
    }
    return sample;
  });

  // 第二步：队间均衡检验（全年级各代表队均分极差 <= 6.0 分，最多重抽偏差最大队 3 次）
  const computeRange = (arr: KnockoutTeamSample[]) => {
    const vals = arr.map((s) => s.sampleAvgScore);
    return vals.length ? Number((Math.max(...vals) - Math.min(...vals)).toFixed(1)) : 0;
  };

  let rangeDiff = computeRange(samples);
  let gradeRedraws = 0;
  while (rangeDiff > 6.0 && gradeRedraws < 3 && samples.length >= 2) {
    gradeRedraws += 1;
    const meanOfAll =
      samples.reduce((acc, s) => acc + s.sampleAvgScore, 0) / samples.length;
    let worstIdx = 0;
    let maxDev = -1;
    samples.forEach((s, i) => {
      const dev = Math.abs(s.sampleAvgScore - meanOfAll);
      if (dev > maxDev) {
        maxDev = dev;
        worstIdx = i;
      }
    });
    const targetCls = gradeClasses[worstIdx];
    const candidates = buildCandidates(targetCls.id);
    const prev = samples[worstIdx];
    const nextSeed = prev.seed + 503 * gradeRedraws;
    samples[worstIdx] = sampleClassOnce(
      targetCls,
      roundNo,
      candidates,
      previouslyPlayedIds,
      nextSeed,
      prev.redrawCount + 1
    );
    rangeDiff = computeRange(samples);
    notes.push(`队间极差超 6 分，第 ${gradeRedraws} 次重抽偏差最大队「${targetCls.name}」`);
  }

  return { samples, rangeDiff, notes };
}
