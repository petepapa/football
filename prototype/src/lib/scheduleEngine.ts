import type { MatchItem } from "@/lib/data";
import {
  isDateInBlackout,
  isMatchLockedForSchedule,
  type BlackoutItem,
  type PrototypeDiscipline,
  type TimeSlotItem,
  type VenueItem,
} from "@/lib/prototypeStore";

export const BASE_DATES = [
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

export const PICKABLE_DATES = [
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

/** 原型模拟当前日期：早于该日期且未录成绩的比赛重排默认跳过 */
export const SIMULATED_TODAY = "11-26";

const WEEKDAY_NAMES = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function getWeekdayLabel(mmdd: string): string {
  if (mmdd === SIMULATED_TODAY) return "今日";
  const [mm, dd] = mmdd.split("-").map(Number);
  if (!mm || !dd) return "";
  const dayIdx = new Date(2026, mm - 1, dd).getDay();
  return WEEKDAY_NAMES[dayIdx] ?? "";
}

export function isRealTeam(name: string): boolean {
  return (
    !name.includes("胜") &&
    !name.includes("负") &&
    name !== "轮空" &&
    !name.includes("签位") &&
    !name.includes("组第") &&
    !name.includes("积分第")
  );
}

export function findBlackoutReason(dateShort: string, blackouts: BlackoutItem[]): string | null {
  for (const b of blackouts) {
    if (isDateInBlackout(dateShort, b)) return b.reason;
  }
  return null;
}

export interface SingleMatchConflictParams {
  match: MatchItem;
  date: string;
  time: string;
  venue: string;
  allRealMatches: MatchItem[];
  blackouts: BlackoutItem[];
  venues: VenueItem[];
  disciplines: PrototypeDiscipline[];
  timeSlots: TimeSlotItem[];
}

/** 6 重单场冲突校验（与 PC SchedulePage 完全一致） */
export function checkSingleMatchConflict({
  match,
  date,
  time,
  venue,
  allRealMatches,
  blackouts,
  venues,
  disciplines,
  timeSlots,
}: SingleMatchConflictParams): string | null {
  const blackoutReason = findBlackoutReason(date, blackouts);
  if (blackoutReason) {
    return `${date} 为禁赛日（${blackoutReason}）`;
  }
  const venueObj = venues.find((v) => v.name === venue);
  if (!venueObj || venueObj.status !== "可用") {
    return `场地「${venue}」已停用`;
  }
  const disc = disciplines.find((d) => d.id === match.disciplineId);
  if (disc && !venueObj.supportedFormats.includes(disc.format)) {
    return `「${venue}」不支持${disc.format}`;
  }
  const slotObj = timeSlots.find((s) => s.startTime === time);
  if (slotObj && !slotObj.venueIds.includes(venueObj.id)) {
    return `「${slotObj.name}」未开放${venueObj.name}`;
  }
  const venueConflict = allRealMatches.find(
    (m) => m.id !== match.id && m.date === date && m.time === time && m.venue === venue
  );
  if (venueConflict) {
    return `同场地冲突：与第 ${venueConflict.code} 场（${venueConflict.home} vs ${venueConflict.away}）撞期`;
  }
  const editingTeams = [match.home, match.away].filter(isRealTeam);
  if (editingTeams.length > 0) {
    const teamConflict = allRealMatches.find(
      (m) =>
        m.id !== match.id &&
        m.date === date &&
        m.time === time &&
        editingTeams.some((t) => m.home === t || m.away === t)
    );
    if (teamConflict) {
      return `同队冲突：与第 ${teamConflict.code} 场（${teamConflict.home} vs ${teamConflict.away}）同队同时段`;
    }
  }
  return null;
}

export interface PreviewPlacedItem {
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

export interface PreviewPlan {
  placed: PreviewPlacedItem[];
  unplaced: { match: MatchItem; reason: string }[];
  skippedPastCount: number;
  skippedManualCount: number;
}

export interface AutoScheduleParams {
  scope: "unscheduled" | "reset";
  disciplineId: string;
  startDate: string;
  avoidSameDay: boolean;
  skipManual: boolean;
  includePastDates: boolean;
  allRealMatches: MatchItem[];
  matchSchedules: Record<string, { date?: string; time?: string; venue?: string; manual?: boolean }>;
  blackouts: BlackoutItem[];
  venues: VenueItem[];
  disciplines: PrototypeDiscipline[];
  timeSlots: TimeSlotItem[];
}

export function getAutoTargetStats(params: AutoScheduleParams) {
  const {
    scope,
    disciplineId,
    skipManual,
    includePastDates,
    allRealMatches,
    matchSchedules,
  } = params;

  const pastUnrecorded = allRealMatches.filter((m) => {
    if (isMatchLockedForSchedule(m.id)) return false;
    if (disciplineId !== "all" && m.disciplineId !== disciplineId) return false;
    return Boolean(m.date && m.date < SIMULATED_TODAY);
  });

  const manualList = allRealMatches.filter((m) => {
    if (isMatchLockedForSchedule(m.id)) return false;
    if (disciplineId !== "all" && m.disciplineId !== disciplineId) return false;
    return Boolean(m.date && matchSchedules[m.id]?.manual);
  });

  const targetMatches = allRealMatches.filter((m) => {
    if (isMatchLockedForSchedule(m.id)) return false;
    if (disciplineId !== "all" && m.disciplineId !== disciplineId) return false;
    if (scope === "unscheduled") return !m.date || !m.time || !m.venue;
    if (!includePastDates && m.date && m.date < SIMULATED_TODAY) return false;
    if (skipManual && m.date && matchSchedules[m.id]?.manual) return false;
    return true;
  });

  return {
    targetMatches,
    pastUnrecordedCount: pastUnrecorded.length,
    manualCount: manualList.length,
  };
}

/** 内存试排预览（不改动旧赛程，与 PC SchedulePage 算法一致） */
export function computeAutoSchedulePreview(params: AutoScheduleParams): PreviewPlan {
  const {
    scope,
    startDate,
    avoidSameDay,
    skipManual,
    includePastDates,
    allRealMatches,
    matchSchedules,
    blackouts,
    venues,
    disciplines,
    timeSlots,
  } = params;

  const { targetMatches, pastUnrecordedCount, manualCount } = getAutoTargetStats(params);
  const targetIds = new Set(targetMatches.map((m) => m.id));
  const occupiedSlots = new Set<string>();
  const teamDateMap = new Map<string, Set<string>>();
  const teamSlotMap = new Map<string, Set<string>>();

  allRealMatches.forEach((m) => {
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

  const validCalendarDates = BASE_DATES.filter((d) => !findBlackoutReason(d, blackouts));
  const startIdx = Math.max(0, validCalendarDates.indexOf(startDate));
  const candidateDates = validCalendarDates.slice(startIdx);
  const placed: PreviewPlacedItem[] = [];
  const unplaced: { match: MatchItem; reason: string }[] = [];

  for (const m of targetMatches) {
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
          const changed =
            !wasScheduled || m.date !== date || m.time !== time || m.venue !== venue.name;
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
        reason: `自 ${startDate} 起无满足人制兼容与防撞场的空闲场地时段`,
      });
    }
  }

  return {
    placed,
    unplaced,
    skippedPastCount: scope === "reset" && !includePastDates ? pastUnrecordedCount : 0,
    skippedManualCount: scope === "reset" && skipManual ? manualCount : 0,
  };
}
