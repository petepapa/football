import type { MatchItem, Student } from "@/lib/data";
import type { DisciplineRules, JerseyColorMeta } from "@/lib/prototypeStore";

/**
 * 《比赛记录单》数据模型与版式规则（模板版本 RS-2）
 *
 * 版式：A4 正反面，每场固定偶数页（1 张纸 = 正面 + 反面）
 * - 正面：表头 + 比分结果 + 主客队阵容（首发 / 号码 / 姓名 / 射门未进计数 / 犯规计数）+ 角球计数
 * - 反面：关键事件流水（进球、点球、任意球直接破门、乌龙、红黄牌、换人）+ 点球大战 + 全场最佳 + 签字
 * - 任一队名单超过单面容量时，自动追加 1 张续页（正面续名单 / 反面续事件），仍保持偶数页
 */
export const RECORD_SHEET_TEMPLATE_VERSION = "RS-2";

/** 正面单栏阵容最大行数（按 6mm 行高推算） */
export const ROSTER_ROWS_PER_PAGE = 36;
/** 每人射门未进计数格 */
export const MISSED_SHOT_BOXES = 6;
/** 每人犯规计数格 */
export const FOUL_BOXES = 4;
/** 每队角球计数格 */
export const CORNER_BOXES = 12;
/** 点球大战突然死亡附加轮数 */
export const SUDDEN_DEATH_ROUNDS = 3;

export interface RecordSheetPlayer {
  id: string;
  number: number;
  name: string;
  captain?: boolean;
  suspended?: boolean;
}

export interface RecordSheetTeam {
  side: "home" | "away";
  name: string;
  jersey: JerseyColorMeta;
  players: RecordSheetPlayer[];
}

export interface RecordSheetData {
  matchId: string;
  matchCode: string;
  competitionName: string;
  host: string;
  disciplineName: string;
  formatLabel: string;
  stageLabel: string;
  dateLabel: string;
  timeLabel: string;
  venueLabel: string;
  durationLabel: string;
  /** 场节勾选项（短标签，如 上 / 下 / 加1 / 加2） */
  periodTokens: string[];
  isKnockout: boolean;
  hasExtraTime: boolean;
  penaltyRounds: number;
  home: RecordSheetTeam;
  away: RecordSheetTeam;
}

/** 一张纸（正面 + 反面） */
export interface RecordSheetLeaf {
  /** 第几张纸，从 1 开始 */
  leafIndex: number;
  homePlayers: RecordSheetPlayer[];
  awayPlayers: RecordSheetPlayer[];
  /** 是否为首张（含比分、阵容表头完整信息） */
  isFirst: boolean;
  /** 是否为末张（含点球大战、全场最佳、签字） */
  isLast: boolean;
  eventStartNo: number;
  eventRows: number;
}

export interface RecordSheetLayout {
  leaves: RecordSheetLeaf[];
  totalPages: number;
}

export function buildPeriodTokens(periods: number, hasExtraTime: boolean, extraPeriods = 2): string[] {
  const count = Math.max(1, periods || 2);
  const base =
    count === 1
      ? ["全"]
      : count === 2
        ? ["上", "下"]
        : Array.from({ length: count }, (_, i) => `${i + 1}`);
  if (!hasExtraTime) return base;
  const extra = Math.max(1, extraPeriods || 2);
  return [...base, ...Array.from({ length: extra }, (_, i) => (extra === 1 ? "加" : `加${i + 1}`))];
}

export function toSheetPlayers(roster: Student[], suspendedIds: string[] = []): RecordSheetPlayer[] {
  return [...roster]
    .sort((a, b) => a.number - b.number)
    .map((s) => ({
      id: s.id,
      number: s.number,
      name: s.name,
      captain: s.captain,
      suspended: suspendedIds.includes(s.id),
    }));
}

export interface BuildRecordSheetInput {
  match: MatchItem;
  competitionName: string;
  host: string;
  disciplineName: string;
  formatLabel: string;
  periods: number;
  periodMinutes: number;
  isKnockout: boolean;
  knockoutTieRule?: DisciplineRules["knockoutTieRule"];
  homeRoster: Student[];
  awayRoster: Student[];
  homeJersey: JerseyColorMeta;
  awayJersey: JerseyColorMeta;
  suspendedIds?: string[];
}

export function buildRecordSheetData(input: BuildRecordSheetInput): RecordSheetData {
  const { match } = input;
  const hasExtraTime =
    input.isKnockout && input.knockoutTieRule?.mode === "extra_time_then_penalties";
  const penaltyRounds =
    input.knockoutTieRule?.penaltyRounds ?? (input.formatLabel === "五人制" ? 3 : 5);
  const stageLabel = [match.stage, match.group, match.round && match.round !== match.stage ? match.round : null]
    .filter(Boolean)
    .join(" · ");
  const periodLabel =
    input.periods === 2 ? `上下半场各 ${input.periodMinutes} 分钟` : `${input.periods} 节 × ${input.periodMinutes} 分钟`;
  const extraLabel = hasExtraTime
    ? ` · 平局加时 ${input.knockoutTieRule?.extraPeriods ?? 2}×${input.knockoutTieRule?.extraPeriodMinutes ?? 5}′ 后点球`
    : input.isKnockout
      ? " · 平局直接点球决胜"
      : "";

  return {
    matchId: match.id,
    matchCode: match.code,
    competitionName: input.competitionName,
    host: input.host,
    disciplineName: input.disciplineName,
    formatLabel: input.formatLabel,
    stageLabel,
    dateLabel: match.date ?? "待排期",
    timeLabel: match.time ?? "",
    venueLabel: match.venue ?? "待定场地",
    durationLabel: `${periodLabel}${extraLabel}`,
    periodTokens: buildPeriodTokens(
      input.periods,
      hasExtraTime,
      input.knockoutTieRule?.extraPeriods
    ),
    isKnockout: input.isKnockout,
    hasExtraTime,
    penaltyRounds,
    home: {
      side: "home",
      name: match.home,
      jersey: input.homeJersey,
      players: toSheetPlayers(input.homeRoster, input.suspendedIds),
    },
    away: {
      side: "away",
      name: match.away,
      jersey: input.awayJersey,
      players: toSheetPlayers(input.awayRoster, input.suspendedIds),
    },
  };
}

/** 反面事件行数：末张需给点球大战/签字留位，淘汰赛再扣点球大战区 */
function eventRowsFor(isLast: boolean, isKnockout: boolean): number {
  if (!isLast) return 30;
  return isKnockout ? 17 : 23;
}

export function computeRecordSheetLayout(data: RecordSheetData): RecordSheetLayout {
  const maxLen = Math.max(data.home.players.length, data.away.players.length, 1);
  const leafCount = Math.max(1, Math.ceil(maxLen / ROSTER_ROWS_PER_PAGE));
  const leaves: RecordSheetLeaf[] = [];
  let eventNo = 1;
  for (let i = 0; i < leafCount; i += 1) {
    const isLast = i === leafCount - 1;
    const rows = eventRowsFor(isLast, data.isKnockout);
    leaves.push({
      leafIndex: i + 1,
      homePlayers: data.home.players.slice(i * ROSTER_ROWS_PER_PAGE, (i + 1) * ROSTER_ROWS_PER_PAGE),
      awayPlayers: data.away.players.slice(i * ROSTER_ROWS_PER_PAGE, (i + 1) * ROSTER_ROWS_PER_PAGE),
      isFirst: i === 0,
      isLast,
      eventStartNo: eventNo,
      eventRows: rows,
    });
    eventNo += rows;
  }
  return { leaves, totalPages: leafCount * 2 };
}

/** 二维码载荷：matchId + 页码 + 模板版本，APP 据此定位场次并校验正反面是否同一场 */
export function qrPayloadFor(matchId: string, page: number, total: number): string {
  return `campus-fc://sheet/${matchId}?p=${page}/${total}&v=${RECORD_SHEET_TEMPLATE_VERSION}`;
}

/** 印刷短编号（二维码无法识别时手输兜底） */
export function shortCodeFor(matchId: string, matchCode: string): string {
  const digits = matchId.replace(/\D/g, "").padStart(4, "0");
  return `M-${digits}·场${matchCode}`;
}

/** 名单中凡有内容即视为可打印；任一方为占位队名（场N胜者等）时禁止出单 */
export function sheetBlockReason(match: MatchItem, executable: boolean): string | null {
  if (!executable) return `对阵未确定（${match.home} vs ${match.away}），待对阵落位后再打印`;
  return null;
}
