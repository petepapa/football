import * as React from "react";

export interface SlotAssignment {
  matchId: string;
  home?: string;
  away?: string;
}

type AssignmentMap = Record<string, { home?: string; away?: string }>;

const STORAGE_KEY = "campus-football.prototype.draw.v1";

interface Persisted {
  assignments: AssignmentMap;
  stages: string[];
}

function load(): Persisted {
  if (typeof window === "undefined") return { assignments: {}, stages: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { assignments: {}, stages: [] };
    const parsed = JSON.parse(raw) as Persisted;
    return {
      assignments: parsed.assignments ?? {},
      stages: Array.isArray(parsed.stages) ? parsed.stages : [],
    };
  } catch {
    return { assignments: {}, stages: [] };
  }
}

const initial = load();
let assignments: AssignmentMap = initial.assignments;
const drawnStages = new Set<string>(initial.stages);
const listeners = new Set<() => void>();

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ assignments, stages: [...drawnStages] })
    );
  } catch {
    // 存储不可用时只保留内存态
  }
}

export function commitDraw(stageId: string, items: SlotAssignment[]) {
  const next = { ...assignments };
  items.forEach(({ matchId, home, away }) => {
    next[matchId] = { home, away };
  });
  assignments = next;
  drawnStages.add(stageId);
  persist();
  listeners.forEach((fn) => fn());
}

/** 清空某阶段的抽签结果，回到待抽签 */
export function clearDraw(stageId: string, matchIds: string[]) {
  const next = { ...assignments };
  matchIds.forEach((id) => {
    delete next[id];
  });
  assignments = next;
  drawnStages.delete(stageId);
  persist();
  listeners.forEach((fn) => fn());
}

/** 对调已抽签场次的官方主客位 */
export function swapDrawAssignment(matchId: string): boolean {
  const cur = assignments[matchId];
  if (!cur || (cur.home === undefined && cur.away === undefined)) {
    return false;
  }
  assignments = {
    ...assignments,
    [matchId]: {
      home: cur.away,
      away: cur.home,
    },
  };
  persist();
  listeners.forEach((fn) => fn());
  return true;
}

/** 订阅抽签结果；对阵页与阶段页共用同一份状态 */
export function useDrawState() {
  const [, force] = React.useState(0);
  React.useEffect(() => {
    const fn = () => force((v) => v + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return { assignments, drawnStages };
}
