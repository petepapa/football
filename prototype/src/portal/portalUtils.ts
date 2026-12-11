import * as React from "react";
import { type Entry, type MatchItem, type Student } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  getMatchExecution,
  getMatchWinnerLoser,
  getMergedMatches,
  getRosterForEntry,
  isMatchExecutable,
  isPersonalGoalEvent,
  isPlaceholderTeamName,
  shouldCountMatchPersonalGoals,
  type MatchExecutionRecord,
  type PrototypeDiscipline,
} from "@/lib/prototypeStore";
import { FOOTBALL_PORTAL_CONFIG, type SportPortalConfig } from "./sportConfig";

export const SEED_TEAMS = new Set([
  "三1",
  "三5",
  "四9",
  "四4",
  "四1",
  "五7",
  "五1",
  "五5",
  "六6",
  "六3",
  "六5",
]);

export interface PortalContextValue {
  sportConfig: SportPortalConfig;
  selectedDisciplineId: string;
  setSelectedDisciplineId: (id: string) => void;
  pinnedEntryId: string | null;
  setPinnedEntryId: (id: string | null) => void;
  openShareModal: () => void;
}

export const PortalContext = React.createContext<PortalContextValue>({
  sportConfig: FOOTBALL_PORTAL_CONFIG,
  selectedDisciplineId: "all",
  setSelectedDisciplineId: () => {},
  pinnedEntryId: null,
  setPinnedEntryId: () => {},
  openShareModal: () => {},
});

export function usePortalContext() {
  return React.useContext(PortalContext);
}

/**
 * 实时合并赛程、抽签落位与晋级占位结果，与赛事管理数据保持 100% 同步
 */
export function usePortalMatches(): MatchItem[] {
  const { assignments } = useDrawState();
  return React.useMemo(
    () =>
      getMergedMatches().map((m) => {
        const override = assignments[m.id];
        if (!override) return m;
        const nextHome = override.home ?? m.home;
        const nextAway = override.away ?? m.away;
        const resolved = !isPlaceholderTeamName(nextHome) && !isPlaceholderTeamName(nextAway);
        return {
          ...m,
          home: nextHome,
          away: nextAway,
          status: m.status === "locked" ? "locked" : resolved ? "scheduled" : m.status,
        };
      }),
    [assignments]
  );
}

/**
 * 自动姓名脱敏（始终开启）：保留队名与球衣号码，仅对学生姓名做中间掩码
 */
function maskSingleChineseName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  const chars = Array.from(trimmed);
  if (chars.length <= 1) return trimmed;
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}

export function maskPlayerName(raw: string): string {
  if (!raw) return "";
  const teamSplit = raw.split(" · ");
  if (teamSplit.length === 2) {
    return `${teamSplit[0]} · ${maskPlayerName(teamSplit[1])}`;
  }
  const numMatch = /^(\d+号)\s+(.+)$/.exec(raw.trim());
  if (numMatch) {
    return `${numMatch[1]} ${maskSingleChineseName(numMatch[2])}`;
  }
  return maskSingleChineseName(raw);
}

export function formatMatchDateLabel(date?: string): string {
  if (!date) return "待排期";
  const matched = /^(\d{2})-(\d{2})$/.exec(date);
  if (!matched) return date;
  const month = Number(matched[1]);
  const day = Number(matched[2]);
  const dt = new Date(2026, month - 1, day);
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const wd = Number.isNaN(dt.getTime()) ? "" : ` ${weekdays[dt.getDay()]}`;
  return `${month}月${day}日${wd}`;
}

export function formatMatchDateShort(date?: string): string {
  if (!date) return "待排期";
  const matched = /^(\d{2})-(\d{2})$/.exec(date);
  if (!matched) return date;
  return `${Number(matched[1])}/${Number(matched[2])}`;
}

export function getEntryByShortName(
  entries: Entry[],
  disciplineId: string,
  shortName: string
): Entry | undefined {
  return entries.find((e) => e.disciplineId === disciplineId && e.shortName === shortName);
}

export function getTotalPlayersCount(entries: Entry[]): number {
  return entries.reduce((sum, e) => sum + e.rosterCount, 0);
}

export function getFeaturedMatch(matches: MatchItem[]): MatchItem | undefined {
  const executable = matches.filter((m) => m.status !== "locked" && isMatchExecutable(m));
  const finished = executable.filter((m) => getMatchExecution(m.id).state === "FINISHED");
  if (finished.length > 0) {
    // 优先挑选最近一场高比分焦点战
    return [...finished].sort((a, b) => {
      const ra = getMatchExecution(a.id);
      const rb = getMatchExecution(b.id);
      const ga = (ra.homeScore ?? 0) + (ra.awayScore ?? 0);
      const gb = (rb.homeScore ?? 0) + (rb.awayScore ?? 0);
      return (b.date ?? "").localeCompare(a.date ?? "") || gb - ga;
    })[0];
  }
  return executable[0];
}

export function getMatchdayDates(matches: MatchItem[]): string[] {
  return Array.from(
    new Set(matches.map((m) => m.date).filter((d): d is string => Boolean(d)))
  ).sort((a, b) => a.localeCompare(b));
}

export type FormToken = "W" | "D" | "L";

export interface PortalStandingRow {
  team: string;
  played: number;
  win: number;
  draw: number;
  loss: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  form: FormToken[];
}

export function buildPortalStandings(
  teams: string[],
  matches: MatchItem[],
  pointsRule: { win: number; draw: number; loss: number }
): PortalStandingRow[] {
  const map = new Map<string, PortalStandingRow>();
  teams.forEach((t) => {
    if (!t || isPlaceholderTeamName(t)) return;
    map.set(t, {
      team: t,
      played: 0,
      win: 0,
      draw: 0,
      loss: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      form: [],
    });
  });

  const sortedFinished = [...matches]
    .filter((m) => getMatchExecution(m.id).state === "FINISHED")
    .sort((a, b) => (a.date ?? "99-99").localeCompare(b.date ?? "99-99") || Number(a.code) - Number(b.code));

  sortedFinished.forEach((m) => {
    const rec = getMatchExecution(m.id);
    const hs = rec.homeScore ?? 0;
    const as = rec.awayScore ?? 0;
    const homeRow = map.get(m.home);
    const awayRow = map.get(m.away);
    if (!homeRow || !awayRow) return;

    homeRow.played += 1;
    awayRow.played += 1;
    homeRow.gf += hs;
    homeRow.ga += as;
    awayRow.gf += as;
    awayRow.ga += hs;
    homeRow.gd = homeRow.gf - homeRow.ga;
    awayRow.gd = awayRow.gf - awayRow.ga;

    if (hs > as) {
      homeRow.win += 1;
      homeRow.pts += pointsRule.win;
      homeRow.form.push("W");
      awayRow.loss += 1;
      awayRow.pts += pointsRule.loss;
      awayRow.form.push("L");
    } else if (hs < as) {
      awayRow.win += 1;
      awayRow.pts += pointsRule.win;
      awayRow.form.push("W");
      homeRow.loss += 1;
      homeRow.pts += pointsRule.loss;
      homeRow.form.push("L");
    } else {
      homeRow.draw += 1;
      awayRow.draw += 1;
      homeRow.pts += pointsRule.draw;
      awayRow.pts += pointsRule.draw;
      homeRow.form.push("D");
      awayRow.form.push("D");
    }
  });

  return Array.from(map.values())
    .map((r) => ({ ...r, form: r.form.slice(-5) }))
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.team.localeCompare(b.team));
}

export interface MatchStatComparisonItem {
  key: string;
  label: string;
  home: number;
  away: number;
}

export function computeMatchStats(
  _match: MatchItem,
  exec: MatchExecutionRecord
): {
  rows: MatchStatComparisonItem[];
  halfScore: { home: number; away: number };
} {
  const counts = {
    goals: { home: exec.homeScore ?? 0, away: exec.awayScore ?? 0 },
    shots: { home: 0, away: 0 },
    freeKicks: { home: 0, away: 0 },
    penalties: { home: 0, away: 0 },
    corners: { home: 0, away: 0 },
    fouls: { home: 0, away: 0 },
    yellow: { home: 0, away: 0 },
    red: { home: 0, away: 0 },
    subs: { home: 0, away: 0 },
  };

  let halfHome = 0;
  let halfAway = 0;

  exec.events.forEach((ev) => {
    const side = ev.team;
    const other = side === "home" ? "away" : "home";
    const isFirstHalf = ev.period === "全场" || ev.period === "上半场" || ev.period === "第1节";

    if (ev.type === "goal") {
      counts.shots[side] += 1;
      if (isFirstHalf) {
        if (side === "home") halfHome += 1;
        else halfAway += 1;
      }
    } else if (ev.type === "free_kick_goal") {
      counts.shots[side] += 1;
      counts.freeKicks[side] += 1;
      if (isFirstHalf) {
        if (side === "home") halfHome += 1;
        else halfAway += 1;
      }
    } else if (ev.type === "penalty_goal") {
      counts.shots[side] += 1;
      counts.penalties[side] += 1;
      if (isFirstHalf) {
        if (side === "home") halfHome += 1;
        else halfAway += 1;
      }
    } else if (ev.type === "own_goal") {
      if (isFirstHalf) {
        if (other === "home") halfHome += 1;
        else halfAway += 1;
      }
    } else if (ev.type === "shot_miss" || ev.type === "penalty_miss") {
      counts.shots[side] += 1;
    } else if (ev.type === "corner") {
      counts.corners[side] += 1;
    } else if (ev.type === "foul") {
      counts.fouls[side] += 1;
    } else if (ev.type === "yellow") {
      counts.yellow[side] += 1;
    } else if (ev.type === "red") {
      counts.red[side] += 1;
    } else if (ev.type === "sub") {
      counts.subs[side] += 1;
    }
  });

  const allRows: MatchStatComparisonItem[] = [
    { key: "goals", label: "进球", home: counts.goals.home, away: counts.goals.away },
    { key: "shots", label: "射门次数", home: counts.shots.home, away: counts.shots.away },
    { key: "freeKicks", label: "任意球破门", home: counts.freeKicks.home, away: counts.freeKicks.away },
    { key: "penalties", label: "点球进", home: counts.penalties.home, away: counts.penalties.away },
    { key: "corners", label: "角球", home: counts.corners.home, away: counts.corners.away },
    { key: "fouls", label: "犯规", home: counts.fouls.home, away: counts.fouls.away },
    { key: "yellow", label: "黄牌", home: counts.yellow.home, away: counts.yellow.away },
    { key: "red", label: "红牌", home: counts.red.home, away: counts.red.away },
    { key: "subs", label: "换人", home: counts.subs.home, away: counts.subs.away },
  ];

  const nonZeroRows = allRows.filter((r) => r.home > 0 || r.away > 0);
  return {
    rows: nonZeroRows,
    halfScore: { home: halfHome, away: halfAway },
  };
}

const POSITION_ORDER: Record<Student["position"], number> = {
  门将: 0,
  后卫: 1,
  中场: 2,
  前锋: 3,
};

export function getDefaultStarters(
  entry: Entry | undefined,
  exec: MatchExecutionRecord,
  side: "home" | "away",
  expectedCount = 5
): string[] {
  const saved = side === "home" ? exec.homeStarters : exec.awayStarters;
  if (saved && saved.length > 0) return saved;
  if (!entry) return [];
  const valid = getRosterForEntry(entry)
    .filter((s) => s.status !== "已驳回")
    .sort((a, b) => POSITION_ORDER[a.position] - POSITION_ORDER[b.position] || a.number - b.number);
  return valid.slice(0, expectedCount).map((s) => `${s.number}号 ${s.name}`);
}

export interface ScorerRankItem {
  key: string;
  player: string;
  team: string;
  disciplineId: string;
  normalGoals: number;
  freeKickGoals: number;
  penaltyGoals: number;
  totalGoals: number;
}

export interface TeamAnalyticsRow {
  team: string;
  disciplineId: string;
  entryId?: string;
  played: number;
  win: number;
  draw: number;
  loss: number;
  gf: number;
  ga: number;
  gd: number;
  cleanSheets: number;
  yellow: number;
  red: number;
  fouls: number;
  fairPlayPenalty: number;
}

export interface MvpLeaderItem {
  label: string;
  count: number;
  team?: string;
  disciplineId: string;
}

export function computeDisciplineAnalytics(
  disciplineId: string,
  allMatches: MatchItem[],
  entries: Entry[]
) {
  const scoped = allMatches.filter(
    (m) =>
      m.status !== "locked" &&
      (disciplineId === "all" || m.disciplineId === disciplineId)
  );
  const finished = scoped.filter((m) => getMatchExecution(m.id).state === "FINISHED");
  const upcoming = scoped.filter(
    (m) => getMatchExecution(m.id).state !== "FINISHED" && isMatchExecutable(m)
  );

  let totalGoals = 0;
  let yellowCount = 0;
  let redCount = 0;

  const scorerMap = new Map<string, ScorerRankItem>();
  const mvpMap = new Map<string, MvpLeaderItem>();
  const teamMap = new Map<string, TeamAnalyticsRow>();

  const ensureTeam = (discId: string, teamName: string): TeamAnalyticsRow | undefined => {
    if (!teamName || isPlaceholderTeamName(teamName)) return undefined;
    const key = `${discId}|${teamName}`;
    if (!teamMap.has(key)) {
      const entry = getEntryByShortName(entries, discId, teamName);
      teamMap.set(key, {
        team: teamName,
        disciplineId: discId,
        entryId: entry?.id,
        played: 0,
        win: 0,
        draw: 0,
        loss: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        cleanSheets: 0,
        yellow: 0,
        red: 0,
        fouls: 0,
        fairPlayPenalty: 0,
      });
    }
    return teamMap.get(key);
  };

  entries
    .filter((e) => disciplineId === "all" || e.disciplineId === disciplineId)
    .forEach((e) => ensureTeam(e.disciplineId, e.shortName));

  finished.forEach((m) => {
    const rec = getMatchExecution(m.id);
    const hs = rec.homeScore ?? 0;
    const as = rec.awayScore ?? 0;
    totalGoals += hs + as;

    const hRow = ensureTeam(m.disciplineId, m.home);
    const aRow = ensureTeam(m.disciplineId, m.away);
    if (hRow && aRow) {
      hRow.played += 1;
      aRow.played += 1;
      hRow.gf += hs;
      hRow.ga += as;
      aRow.gf += as;
      aRow.ga += hs;
      hRow.gd = hRow.gf - hRow.ga;
      aRow.gd = aRow.gf - aRow.ga;
      if (as === 0) hRow.cleanSheets += 1;
      if (hs === 0) aRow.cleanSheets += 1;

      const { winner } = getMatchWinnerLoser(m, rec);
      if (hs > as) {
        hRow.win += 1;
        aRow.loss += 1;
      } else if (as > hs) {
        aRow.win += 1;
        hRow.loss += 1;
      } else if (winner === m.home || winner === m.away) {
        hRow.draw += 1;
        aRow.draw += 1;
      } else {
        hRow.draw += 1;
        aRow.draw += 1;
      }
    }

    if (rec.mvp) {
      const mvpKey = `${m.disciplineId}|${rec.mvp}`;
      const prev = mvpMap.get(mvpKey) ?? {
        label: rec.mvp,
        count: 0,
        team: rec.mvp.includes(" · ") ? rec.mvp.split(" · ")[0] : undefined,
        disciplineId: m.disciplineId,
      };
      prev.count += 1;
      mvpMap.set(mvpKey, prev);
    }

    rec.events.forEach((ev) => {
      const teamName = ev.team === "home" ? m.home : m.away;
      const tRow = ensureTeam(m.disciplineId, teamName);
      if (ev.type === "yellow") {
        yellowCount += 1;
        if (tRow) {
          tRow.yellow += 1;
          tRow.fairPlayPenalty += 1;
        }
      } else if (ev.type === "red") {
        redCount += 1;
        if (tRow) {
          tRow.red += 1;
          tRow.fairPlayPenalty += 3;
        }
      } else if (ev.type === "foul" && tRow) {
        tRow.fouls += 1;
      }

      if (ev.player && isPersonalGoalEvent(ev) && shouldCountMatchPersonalGoals(rec)) {
        const sKey = `${m.disciplineId}|${teamName}|${ev.player}`;
        const prev = scorerMap.get(sKey) ?? {
          key: sKey,
          player: ev.player,
          team: teamName,
          disciplineId: m.disciplineId,
          normalGoals: 0,
          freeKickGoals: 0,
          penaltyGoals: 0,
          totalGoals: 0,
        };
        if (ev.type === "goal") prev.normalGoals += 1;
        if (ev.type === "free_kick_goal") prev.freeKickGoals += 1;
        if (ev.type === "penalty_goal") prev.penaltyGoals += 1;
        prev.totalGoals += 1;
        scorerMap.set(sKey, prev);
      }
    });
  });

  const scorers = Array.from(scorerMap.values()).sort(
    (a, b) =>
      b.totalGoals - a.totalGoals ||
      b.normalGoals - a.normalGoals ||
      a.team.localeCompare(b.team)
  );
  const mvpLeaders = Array.from(mvpMap.values()).sort((a, b) => b.count - a.count);
  const teamStats = Array.from(teamMap.values());

  return {
    finishedCount: finished.length,
    totalExecutableCount: scoped.length,
    upcomingCount: upcoming.length,
    totalGoals,
    avgGoals: finished.length > 0 ? (totalGoals / finished.length).toFixed(1) : "0.0",
    yellowCount,
    redCount,
    scorers,
    mvpLeaders,
    teamStats,
  };
}

export interface PlayerTournamentStat {
  student: Student;
  label: string;
  goals: number;
  yellow: number;
  red: number;
  mvpCount: number;
}

export function getTeamProfile(
  entry: Entry,
  allMatches: MatchItem[],
  disciplines: PrototypeDiscipline[]
) {
  const discipline = disciplines.find((d) => d.id === entry.disciplineId);
  const teamMatches = allMatches
    .filter(
      (m) =>
        m.disciplineId === entry.disciplineId &&
        (m.home === entry.shortName || m.away === entry.shortName)
    )
    .sort((a, b) => (a.date ?? "99-99").localeCompare(b.date ?? "99-99") || Number(a.code) - Number(b.code));

  const finishedMatches = teamMatches.filter(
    (m) => m.status !== "locked" && getMatchExecution(m.id).state === "FINISHED"
  );
  const upcomingMatches = teamMatches.filter(
    (m) => m.status !== "locked" && getMatchExecution(m.id).state !== "FINISHED"
  );
  const byeMatches = teamMatches.filter((m) => m.status === "locked");

  let win = 0;
  let draw = 0;
  let loss = 0;
  let gf = 0;
  let ga = 0;
  let yellow = 0;
  let red = 0;

  const roster = getRosterForEntry(entry).filter((s) => s.status !== "已驳回");
  const playerStatMap = new Map<string, PlayerTournamentStat>();
  roster.forEach((s) => {
    const label = `${s.number}号 ${s.name}`;
    playerStatMap.set(label, { student: s, label, goals: 0, yellow: 0, red: 0, mvpCount: 0 });
  });

  finishedMatches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    const isHome = m.home === entry.shortName;
    const myScore = isHome ? rec.homeScore ?? 0 : rec.awayScore ?? 0;
    const oppScore = isHome ? rec.awayScore ?? 0 : rec.homeScore ?? 0;
    gf += myScore;
    ga += oppScore;

    if (myScore > oppScore) win += 1;
    else if (myScore < oppScore) loss += 1;
    else draw += 1;

    if (rec.mvp && rec.mvp.includes(entry.shortName)) {
      playerStatMap.forEach((ps, label) => {
        if (rec.mvp?.includes(label)) ps.mvpCount += 1;
      });
    }

    rec.events.forEach((ev) => {
      const evSide = ev.team;
      if ((isHome && evSide !== "home") || (!isHome && evSide !== "away")) return;
      if (ev.type === "yellow") yellow += 1;
      if (ev.type === "red") red += 1;
      if (!ev.player) return;
      const ps = playerStatMap.get(ev.player);
      if (!ps) return;
      if (isPersonalGoalEvent(ev) && shouldCountMatchPersonalGoals(rec)) ps.goals += 1;
      if (ev.type === "yellow") ps.yellow += 1;
      if (ev.type === "red") ps.red += 1;
    });
  });

  return {
    discipline,
    teamMatches,
    finishedMatches,
    upcomingMatches,
    byeMatches,
    played: finishedMatches.length,
    win,
    draw,
    loss,
    gf,
    ga,
    gd: gf - ga,
    yellow,
    red,
    rosterStats: Array.from(playerStatMap.values()),
  };
}
