import * as React from "react";
import {
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Medal,
  ShieldAlert,
  Sparkles,
  Trophy,
} from "lucide-react";
import { stages, type MatchItem } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  closeDisciplineAwards,
  getMatchExecution,
  getMatchWinnerLoser,
  getMergedMatches,
  isMatchExecutable,
  isPersonalGoalEvent,
  isPlaceholderTeamName,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  setSelectedMobileMatchEntryMode,
  setSelectedMobileMatchId,
  useSelectedMobileDataTarget,
  useSelectedMobileMatchId,
} from "../mobileSelection";
import type { MobileScreenContext } from "../types";

type DataSegment = "standings" | "bracket" | "scorers" | "stats";
type TeamSortMode = "attack" | "defense" | "discipline";

interface StandingRow {
  team: string;
  played: number;
  win: number;
  draw: number;
  loss: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
}

const SEED_TEAMS = new Set([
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

function buildStandings(
  teams: string[],
  matches: MatchItem[],
  pointsRule: { win: number; draw: number; loss: number }
): StandingRow[] {
  const map = new Map<string, StandingRow>();
  teams.forEach((t) => {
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
    });
  });

  matches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    if (rec.state !== "FINISHED") return;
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
      awayRow.loss += 1;
      awayRow.pts += pointsRule.loss;
    } else if (hs < as) {
      awayRow.win += 1;
      awayRow.pts += pointsRule.win;
      homeRow.loss += 1;
      homeRow.pts += pointsRule.loss;
    } else {
      homeRow.draw += 1;
      awayRow.draw += 1;
      homeRow.pts += pointsRule.draw;
      awayRow.pts += pointsRule.draw;
    }
  });

  return Array.from(map.values()).sort(
    (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf
  );
}

/** 标准竞技并列排名（1, 2, 2, 4） */
function assignCompetitionRanks<T>(
  items: T[],
  getValue: (item: T) => number
): (T & { rank: number })[] {
  let prevVal: number | null = null;
  let prevRank = 1;
  return items.map((item, idx) => {
    const val = getValue(item);
    const rank = prevVal !== null && val === prevVal ? prevRank : idx + 1;
    prevVal = val;
    prevRank = rank;
    return { ...item, rank };
  });
}

function getRankBadgeClass(rank: number): string {
  if (rank === 1) {
    return "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)] border border-[var(--m-amber-border)]";
  }
  if (rank <= 3) {
    return "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)] border border-[var(--m-brand-border)]";
  }
  return "bg-[var(--m-subtle)] text-[var(--m-fg-muted)]";
}

const CARD_W = 148;
const CARD_H = 62;
const COL_GAP = 22;
const ROW_GAP = 12;

function MobileBracketTree({
  matches,
  onSelectMatch,
}: {
  matches: MatchItem[];
  onSelectMatch: (m: MatchItem) => void;
}) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  const columns = React.useMemo(() => {
    const cols: { key: string; title: string; cards: MatchItem[] }[] = [];
    matches.forEach((m) => {
      const isFinal = m.round === "决赛" || m.round === "季军赛";
      const key = isFinal ? "final" : m.round;
      let group = cols.find((c) => c.key === key);
      if (!group) {
        group = { key, title: isFinal ? "决赛/季军" : m.round, cards: [] };
        cols.push(group);
      }
      group.cards.push(m);
    });
    return cols;
  }, [matches]);

  const layout = React.useMemo(() => {
    const maxRows = Math.max(1, ...columns.map((c) => c.cards.length));
    const baseH = maxRows * CARD_H + (maxRows - 1) * ROW_GAP;
    const canvasW =
      columns.length * CARD_W + Math.max(0, columns.length - 1) * COL_GAP;
    const positions = new Map<string, { x: number; y: number }>();

    columns.forEach((col, ci) => {
      const colH = col.cards.length * CARD_H + (col.cards.length - 1) * ROW_GAP;
      const startY = (baseH - colH) / 2;
      col.cards.forEach((m, i) => {
        positions.set(m.id, {
          x: ci * (CARD_W + COL_GAP),
          y: startY + i * (CARD_H + ROW_GAP),
        });
      });
    });

    const byCode = new Map(matches.map((m) => [m.code, m]));
    const sourceOf = (label: string) => {
      const hit = /^场([0-9]+)(胜者|负者)$/.exec(label);
      return hit ? byCode.get(hit[1]) : undefined;
    };

    columns.forEach((col, ci) => {
      if (ci === 0) return;
      const finalMatch = col.cards.find((m) => m.round === "决赛");
      col.cards.forEach((m) => {
        const pos = positions.get(m.id);
        if (!pos) return;
        if (m.round === "季军赛" && finalMatch) {
          const fp = positions.get(finalMatch.id);
          if (fp) {
            positions.set(m.id, { x: pos.x, y: fp.y + CARD_H + ROW_GAP });
          }
          return;
        }
        const sources = [m.home, m.away]
          .map(sourceOf)
          .filter(Boolean) as MatchItem[];
        if (sources.length !== 2) return;
        const centers = sources.map(
          (s) => (positions.get(s.id)?.y ?? 0) + CARD_H / 2
        );
        positions.set(m.id, {
          x: pos.x,
          y: (centers[0] + centers[1]) / 2 - CARD_H / 2,
        });
      });
    });

    const links: { d: string; kind: "win" | "lose" }[] = [];
    matches.forEach((m) => {
      const dst = positions.get(m.id);
      if (!dst) return;
      [m.home, m.away].forEach((label) => {
        const src = sourceOf(label);
        if (!src) return;
        const sp = positions.get(src.id);
        if (!sp) return;
        const x1 = sp.x + CARD_W;
        const y1 = sp.y + CARD_H / 2;
        const x2 = dst.x;
        const y2 = dst.y + CARD_H / 2;
        const midX = x1 + (x2 - x1) / 2;
        links.push({
          d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`,
          kind: label.includes("胜") ? "win" : "lose",
        });
      });
    });

    const canvasH = Math.max(
      baseH,
      ...Array.from(positions.values()).map((p) => p.y + CARD_H + 4)
    );

    return { canvasH, canvasW, positions, links };
  }, [columns, matches]);

  const jumpToCol = (ci: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      left: Math.max(0, ci * (CARD_W + COL_GAP) - 8),
      behavior: "smooth",
    });
  };

  if (matches.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--m-border)] bg-[var(--m-surface)] py-10 text-center text-[12px] text-[var(--m-fg-muted)]">
        暂无淘汰赛对阵
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {columns.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {columns.map((col, ci) => (
            <button
              key={col.key}
              type="button"
              onClick={() => jumpToCol(ci)}
              className="shrink-0 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] px-2 py-1 text-[10.5px] font-medium text-[var(--m-fg-muted)] active:bg-[var(--m-subtle)]"
            >
              {col.title} · {col.cards.length}场
            </button>
          ))}
        </div>
      )}

      <div
        ref={scrollRef}
        className="overflow-x-auto rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
      >
        <div className="mx-auto" style={{ width: layout.canvasW }}>
          <div className="relative mb-2" style={{ height: 18 }}>
            {columns.map((col, ci) => (
              <div
                key={col.key}
                className="absolute truncate text-center text-[10.5px] font-semibold text-[var(--m-fg-muted)]"
                style={{ left: ci * (CARD_W + COL_GAP), width: CARD_W }}
              >
                {col.title}
              </div>
            ))}
          </div>

          <div
            className="relative"
            style={{ height: layout.canvasH, width: layout.canvasW }}
          >
            <svg
              className="pointer-events-none absolute inset-0 overflow-visible"
              width={layout.canvasW}
              height={layout.canvasH}
            >
              {layout.links.map((link, i) => (
                <path
                  key={i}
                  d={link.d}
                  fill="none"
                  stroke={
                    link.kind === "win"
                      ? "var(--m-brand-text)"
                      : "var(--m-amber-text)"
                  }
                  strokeOpacity={link.kind === "win" ? 0.55 : 0.7}
                  strokeWidth={1.3}
                  strokeDasharray={link.kind === "lose" ? "3 3" : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </svg>

            {columns.map((col, ci) =>
              col.cards.map((m) => {
                const pos = layout.positions.get(m.id);
                if (!pos) return null;
                const rec = getMatchExecution(m.id);
                const finished = rec.state === "FINISHED";
                const lockedBye = m.status === "locked" || m.away === "轮空";
                const { winner } = finished ? getMatchWinnerLoser(m, rec) : {};
                const isFinalCol = ci === columns.length - 1;
                const hs = rec.homeScore ?? 0;
                const as = rec.awayScore ?? 0;

                return (
                  <button
                    key={m.id}
                    type="button"
                    data-hotspot="true"
                    disabled={lockedBye}
                    onClick={() => onSelectMatch(m)}
                    style={{
                      left: pos.x,
                      top: pos.y,
                      width: CARD_W,
                      height: CARD_H,
                    }}
                    className={`absolute flex flex-col justify-between rounded-lg border px-2 py-1.5 text-left transition-colors ${
                      lockedBye
                        ? "border-dashed border-[var(--m-border)] bg-[var(--m-canvas)] opacity-75"
                        : isFinalCol
                          ? "border-[var(--m-brand-border)] bg-[var(--m-canvas)] active:bg-[var(--m-subtle)]"
                          : "border-[var(--m-border)] bg-[var(--m-canvas)] active:bg-[var(--m-subtle)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[9px] text-[var(--m-fg-faint)]">
                      <span className="truncate font-mono">
                        #{m.code} {m.round === "季军赛" ? "季军" : ""}
                      </span>
                      <span className="shrink-0 font-mono">
                        {lockedBye
                          ? "轮空"
                          : finished && rec.penaltyHome !== undefined
                            ? `点${rec.penaltyHome}:${rec.penaltyAway}`
                            : m.date
                              ? `${m.date} ${m.time ?? ""}`.trim()
                              : "待排期"}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      {[
                        { name: m.home, score: hs },
                        { name: m.away, score: as },
                      ].map((row, rIdx) => {
                        const isWinner = finished && winner === row.name;
                        const isPending = isPlaceholderTeamName(row.name);
                        const isSeed = SEED_TEAMS.has(row.name);
                        return (
                          <div
                            key={`${m.id}-${rIdx}`}
                            className={`flex items-center justify-between gap-1 text-[10.5px] leading-tight ${
                              isWinner
                                ? "font-bold text-[var(--m-brand-text)]"
                                : isPending
                                  ? "text-[var(--m-fg-faint)]"
                                  : "font-medium text-[var(--m-fg)]"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-1">
                              {row.name !== "轮空" && (
                                <TeamSideBadge
                                  side={rIdx === 0 ? "home" : "away"}
                                  matchId={m.id}
                                  size="xs"
                                />
                              )}
                              <span className="truncate">{row.name}</span>
                              {isSeed && !finished && (
                                <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1 text-[8px] font-semibold text-[var(--m-amber-text)]">
                                  种
                                </span>
                              )}
                            </span>
                            {finished && !lockedBye && (
                              <span className="shrink-0 font-mono text-[10.5px]">
                                {row.score}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-0.5 text-[10px] text-[var(--m-fg-faint)]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-[2px] w-3 rounded bg-[var(--m-brand-text)] opacity-70" />
            晋级
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 border-t border-dashed border-[var(--m-amber-text)]" />
            季军赛
          </span>
        </div>
        <span>左右滑动查看完整晋级树</span>
      </div>
    </div>
  );
}

/** F-03 数据：按设项自适应呈现积分榜、对阵图、射手榜与技术统计 */
export function DataFoundationScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines, entries, closedDisciplineIds } = usePrototypeState();
  const { assignments, drawnStages } = useDrawState();

  const [disciplineId, setDisciplineId] = React.useState<string>(
    disciplines[0]?.id ?? "d1"
  );
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);
  const [seg, setSeg] = React.useState<DataSegment>("standings");

  const [bracketStageId, setBracketStageId] = React.useState<string>("");
  const [bracketView, setBracketView] = React.useState<"tree" | "list">("tree");
  const [previewMatch, setPreviewMatch] = React.useState<MatchItem | null>(null);

  const [expandScorers, setExpandScorers] = React.useState(false);
  const [expandCards, setExpandCards] = React.useState(false);
  const [expandTeams, setExpandTeams] = React.useState(false);
  const [expandMvps, setExpandMvps] = React.useState(false);
  const [teamSort, setTeamSort] = React.useState<TeamSortMode>("attack");
  const [awardsSheetOpen, setAwardsSheetOpen] = React.useState(false);

  const dataTarget = useSelectedMobileDataTarget();
  React.useEffect(() => {
    if (!dataTarget) return;
    setDisciplineId(dataTarget.disciplineId);
    if (dataTarget.segment) {
      setSeg(dataTarget.segment);
    }
  }, [dataTarget?.nonce]);

  const currentDiscipline =
    disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];

  const dStages = React.useMemo(
    () =>
      stages
        .filter((s) => s.disciplineId === currentDiscipline.id)
        .sort((a, b) => a.seq - b.seq),
    [currentDiscipline.id]
  );

  const mergedWithDraws = React.useMemo(
    () =>
      getMergedMatches()
        .filter((m) => m.disciplineId === currentDiscipline.id)
        .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) })),
    [currentDiscipline.id, assignments]
  );

  const realMatches = React.useMemo(
    () => mergedWithDraws.filter((m) => m.status !== "locked"),
    [mergedWithDraws]
  );
  const finishedMatches = React.useMemo(
    () => realMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED"),
    [realMatches]
  );

  const groupStage = dStages.find((s) => s.format === "分组循环");
  const roundRobinStage = dStages.find((s) => s.format === "循环赛");
  const knockoutStages = React.useMemo(
    () => dStages.filter((s) => s.format === "淘汰赛"),
    [dStages]
  );

  const hasStandings = Boolean(groupStage || roundRobinStage);
  const hasBracket = knockoutStages.length > 0;

  const availableSegments = React.useMemo(() => {
    const list: { id: DataSegment; label: string }[] = [];
    if (hasStandings) list.push({ id: "standings", label: "积分榜" });
    if (hasBracket) list.push({ id: "bracket", label: "对阵图" });
    list.push({ id: "scorers", label: "射手榜" });
    list.push({ id: "stats", label: "统计" });
    return list;
  }, [hasStandings, hasBracket]);

  // 切换设项时：若当前分栏在新设项不可用，自动切回首个可用分栏，并重置展开状态
  React.useEffect(() => {
    if (!availableSegments.some((s) => s.id === seg)) {
      setSeg(availableSegments[0]?.id ?? "scorers");
    }
  }, [availableSegments, seg]);

  React.useEffect(() => {
    setExpandScorers(false);
    setExpandCards(false);
    setExpandTeams(false);
    setExpandMvps(false);
    const defaultKo =
      [...knockoutStages].reverse().find((s) => s.status !== "待生成") ??
      knockoutStages[0];
    setBracketStageId(defaultKo?.id ?? "");
  }, [currentDiscipline.id, knockoutStages]);

  const activeKnockoutStage =
    knockoutStages.find((s) => s.id === bracketStageId) ?? knockoutStages[0];
  const activeKnockoutMatches = React.useMemo(
    () =>
      activeKnockoutStage
        ? mergedWithDraws.filter((m) => m.stageId === activeKnockoutStage.id)
        : [],
    [activeKnockoutStage, mergedWithDraws]
  );

  const groupTables = React.useMemo(() => {
    if (!groupStage) return [];
    const sMatches = realMatches.filter((m) => m.stageId === groupStage.id);
    const groupNames = Array.from(new Set(sMatches.map((m) => m.group ?? "A 组")));
    return groupNames.map((gName) => {
      const gm = sMatches.filter((m) => (m.group ?? "A 组") === gName);
      const teams = Array.from(new Set(gm.flatMap((m) => [m.home, m.away]))).filter(
        Boolean
      );
      return {
        groupName: gName,
        finishedCount: gm.filter((m) => getMatchExecution(m.id).state === "FINISHED")
          .length,
        totalCount: gm.length,
        rows: buildStandings(teams, gm, currentDiscipline.rules.pointsRule),
      };
    });
  }, [groupStage, realMatches, currentDiscipline.rules.pointsRule]);

  const roundRobinStandings = React.useMemo(() => {
    if (!roundRobinStage) return [];
    const sMatches = realMatches.filter((m) => m.stageId === roundRobinStage.id);
    const teams = Array.from(
      new Set(sMatches.flatMap((m) => [m.home, m.away]))
    ).filter((t) => Boolean(t) && !isPlaceholderTeamName(t));
    return buildStandings(teams, sMatches, currentDiscipline.rules.pointsRule);
  }, [roundRobinStage, realMatches, currentDiscipline.rules.pointsRule]);

  // 实时聚合射手、红黄牌、MVP、球队攻防与纪律数据
  const derivedStats = React.useMemo(() => {
    const scorerMap = new Map<
      string,
      {
        player: string;
        team: string;
        goals: number;
        freeKick: number;
        penalty: number;
      }
    >();
    const cardMap = new Map<
      string,
      { player: string; team: string; yellow: number; red: number }
    >();
    const mvpMap = new Map<string, { player: string; count: number }>();
    const playerTeamGuess = new Map<string, string>();

    const disciplineTeams = entries
      .filter((e) => e.disciplineId === currentDiscipline.id)
      .map((e) => e.shortName);
    const teamMap = new Map<
      string,
      {
        team: string;
        played: number;
        gf: number;
        ga: number;
        shots: number;
        corners: number;
        fouls: number;
        yellow: number;
        red: number;
      }
    >();
    disciplineTeams.forEach((t) => {
      teamMap.set(t, {
        team: t,
        played: 0,
        gf: 0,
        ga: 0,
        shots: 0,
        corners: 0,
        fouls: 0,
        yellow: 0,
        red: 0,
      });
    });

    let totalGoals = 0;
    let totalYellow = 0;
    let totalRed = 0;

    finishedMatches.forEach((m) => {
      const rec = getMatchExecution(m.id);
      const hs = rec.homeScore ?? 0;
      const as = rec.awayScore ?? 0;
      totalGoals += hs + as;

      const ht = teamMap.get(m.home);
      const at = teamMap.get(m.away);
      if (ht) {
        ht.played += 1;
        ht.gf += hs;
        ht.ga += as;
      }
      if (at) {
        at.played += 1;
        at.gf += as;
        at.ga += hs;
      }

      if (rec.mvp) {
        const prev = mvpMap.get(rec.mvp) ?? { player: rec.mvp, count: 0 };
        prev.count += 1;
        mvpMap.set(rec.mvp, prev);
      }

      rec.events.forEach((ev) => {
        const teamName = ev.team === "home" ? m.home : m.away;
        const ts = teamMap.get(teamName);
        if (ev.player) {
          playerTeamGuess.set(ev.player, teamName);
        }

        if (isPersonalGoalEvent(ev)) {
          if (ts) ts.shots += 1;
          if (ev.player && rec.resultType !== "forfeit") {
            const key = `${teamName}-${ev.player}`;
            const prev = scorerMap.get(key) ?? {
              player: ev.player,
              team: teamName,
              goals: 0,
              freeKick: 0,
              penalty: 0,
            };
            prev.goals += 1;
            if (ev.type === "free_kick_goal") prev.freeKick += 1;
            if (ev.type === "penalty_goal") prev.penalty += 1;
            scorerMap.set(key, prev);
          }
        } else if (ev.type === "shot_miss") {
          if (ts) ts.shots += 1;
        } else if (ev.type === "corner") {
          if (ts) ts.corners += 1;
        } else if (ev.type === "foul") {
          if (ts) ts.fouls += 1;
        } else if (ev.type === "yellow" || ev.type === "red") {
          if (ev.type === "yellow") {
            totalYellow += 1;
            if (ts) ts.yellow += 1;
          } else {
            totalRed += 1;
            if (ts) ts.red += 1;
          }
          if (ev.player) {
            const key = `${teamName}-${ev.player}`;
            const prev = cardMap.get(key) ?? {
              player: ev.player,
              team: teamName,
              yellow: 0,
              red: 0,
            };
            if (ev.type === "yellow") prev.yellow += 1;
            if (ev.type === "red") prev.red += 1;
            cardMap.set(key, prev);
          }
        }
      });
    });

    const sortedScorers = Array.from(scorerMap.values()).sort(
      (a, b) => b.goals - a.goals || a.team.localeCompare(b.team)
    );
    const rankedScorers = assignCompetitionRanks(sortedScorers, (s) => s.goals);

    const susp = currentDiscipline.rules.suspensionRule;
    const sortedCards = Array.from(cardMap.values())
      .map((c) => {
        const suspended = c.red >= 1 || c.yellow >= susp.yellowCardThreshold;
        const nearBan =
          !suspended &&
          susp.yellowCardThreshold > 1 &&
          c.yellow === susp.yellowCardThreshold - 1;
        return { ...c, suspended, nearBan };
      })
      .sort(
        (a, b) =>
          Number(b.suspended) - Number(a.suspended) ||
          Number(b.nearBan) - Number(a.nearBan) ||
          b.red * 3 + b.yellow - (a.red * 3 + a.yellow)
      );

    const sortedMvps = Array.from(mvpMap.values())
      .map((item) => ({
        ...item,
        team: playerTeamGuess.get(item.player),
      }))
      .sort((a, b) => b.count - a.count);
    const rankedMvps = assignCompetitionRanks(sortedMvps, (m) => m.count);

    const teamList = Array.from(teamMap.values());

    return {
      totalGoals,
      avgGoals:
        finishedMatches.length > 0
          ? (totalGoals / finishedMatches.length).toFixed(1)
          : "0.0",
      totalYellow,
      totalRed,
      rankedScorers,
      sortedCards,
      rankedMvps,
      teamList,
    };
  }, [currentDiscipline, entries, finishedMatches]);

  const sortedTeams = React.useMemo(() => {
    const list = [...derivedStats.teamList];
    if (teamSort === "attack") {
      return list.sort(
        (a, b) => b.gf - a.gf || b.shots - a.shots || b.corners - a.corners
      );
    }
    if (teamSort === "defense") {
      return list.sort((a, b) => {
        const aPlayed = a.played > 0 ? 0 : 1;
        const bPlayed = b.played > 0 ? 0 : 1;
        return aPlayed - bPlayed || a.ga - b.ga || b.gf - a.gf;
      });
    }
    return list.sort(
      (a, b) =>
        b.red * 3 + b.yellow - (a.red * 3 + a.yellow) ||
        b.fouls - a.fouls ||
        b.played - a.played
    );
  }, [derivedStats.teamList, teamSort]);

  const handleOpenMatch = (m: MatchItem) => {
    if (m.status === "locked" || m.away === "轮空") return;
    if (!isMatchExecutable(m)) {
      setPreviewMatch(m);
      return;
    }
    setSelectedMobileMatchId(m.id);
    setSelectedMobileMatchEntryMode("live");
    const rec = getMatchExecution(m.id);
    ctx.navigate(rec.state === "FINISHED" ? "F-05" : "F-05A", "push");
  };

  const isClosed = closedDisciplineIds.includes(currentDiscipline.id);
  const allFinished =
    realMatches.length > 0 && finishedMatches.length === realMatches.length;
  const pts = currentDiscipline.rules.pointsRule;
  const susp = currentDiscipline.rules.suspensionRule;

  const visibleScorers = expandScorers
    ? derivedStats.rankedScorers
    : derivedStats.rankedScorers.slice(0, 10);
  const visibleCards = expandCards
    ? derivedStats.sortedCards
    : derivedStats.sortedCards.slice(0, 5);
  const visibleTeams = expandTeams ? sortedTeams : sortedTeams.slice(0, 6);
  const visibleMvps = expandMvps
    ? derivedStats.rankedMvps
    : derivedStats.rankedMvps.slice(0, 5);

  return (
    <PhoneViewport
      platform="app"
      title="数据"
      activeTab="data"
      onNavigate={ctx.navigate}
    >
      <div className="space-y-3 p-3.5">
        {/* 设项切换栏：下拉触发 + 右侧完赛进度 */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-hotspot="true"
            onClick={() => setShowDisciplineSheet(true)}
            className="flex min-w-0 max-w-[248px] items-center gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-1.5 text-left text-[12px] font-semibold text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
          >
            <span className="truncate">{currentDiscipline.name}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--m-fg-muted)]" />
          </button>

          <span
            className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold ${
              allFinished
                ? "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                : "bg-[var(--m-subtle)] text-[var(--m-fg-muted)]"
            }`}
          >
            {finishedMatches.length}/{realMatches.length} 完赛
          </span>
        </div>

        {/* 自适应二级分段条 */}
        <div
          className="grid rounded-xl bg-[var(--m-subtle)] p-1 text-[11.5px] font-medium"
          style={{
            gridTemplateColumns: `repeat(${availableSegments.length}, minmax(0, 1fr))`,
          }}
        >
          {availableSegments.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSeg(tab.id)}
              className={`rounded-lg py-1.5 transition-colors ${
                seg === tab.id
                  ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                  : "text-[var(--m-fg-muted)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 分栏 1：积分榜（全量展示，支持分组循环与单循环） */}
        {seg === "standings" && (
          <div className="space-y-3">
            {groupStage &&
              groupTables.map((gt) => (
                <div
                  key={gt.groupName}
                  className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                        {groupStage.name} · {gt.groupName}
                      </span>
                      <span className="rounded bg-[var(--m-brand-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--m-brand-text)]">
                        前2出线
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[var(--m-fg-muted)]">
                      {gt.finishedCount}/{gt.totalCount} 场
                    </span>
                  </div>

                  <div className="grid grid-cols-[24px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                    <span>#</span>
                    <span>球队</span>
                    <span className="text-center">赛</span>
                    <span className="text-center">胜平负</span>
                    <span className="text-center">净</span>
                    <span className="text-right">积分</span>
                  </div>

                  <div className="divide-y divide-[var(--m-border-subtle)]">
                    {gt.rows.map((row, idx) => {
                      const qualified = idx < 2;
                      return (
                        <div
                          key={row.team}
                          className={`grid grid-cols-[24px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 border-l-2 px-2.5 py-2 text-[11.5px] ${
                            qualified
                              ? "border-l-[var(--m-brand-text)] bg-[var(--m-brand-soft)]/50"
                              : "border-l-transparent"
                          }`}
                        >
                          <span
                            className={`font-mono text-[11px] font-bold ${
                              qualified
                                ? "text-[var(--m-brand-text)]"
                                : "text-[var(--m-fg-muted)]"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="flex min-w-0 items-center gap-1">
                            <span className="truncate font-semibold text-[var(--m-fg)]">
                              {row.team}
                            </span>
                            {qualified && (
                              <span className="shrink-0 rounded bg-[var(--m-brand-soft)] px-1 text-[8.5px] font-semibold text-[var(--m-brand-text)]">
                                晋
                              </span>
                            )}
                          </div>
                          <span className="text-center font-mono text-[11px] text-[var(--m-fg-muted)]">
                            {row.played}
                          </span>
                          <span className="text-center font-mono text-[10.5px] text-[var(--m-fg-muted)]">
                            {row.win}/{row.draw}/{row.loss}
                          </span>
                          <span className="text-center font-mono text-[11px] text-[var(--m-fg-muted)]">
                            {row.gd > 0 ? `+${row.gd}` : row.gd}
                          </span>
                          <span className="text-right font-mono text-[12px] font-bold text-[var(--m-fg)]">
                            {row.pts}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

            {roundRobinStage && (
              <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
                <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                  <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                    {roundRobinStage.name}积分榜
                  </span>
                  <span className="text-[10px] text-[var(--m-fg-muted)]">
                    胜{pts.win} 平{pts.draw} 负{pts.loss}
                  </span>
                </div>

                {roundRobinStandings.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[11.5px] text-[var(--m-fg-muted)]">
                    待上游淘汰赛晋级落位后生成榜单
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-[24px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                      <span>#</span>
                      <span>球队</span>
                      <span className="text-center">赛</span>
                      <span className="text-center">胜平负</span>
                      <span className="text-center">净</span>
                      <span className="text-right">积分</span>
                    </div>
                    <div className="divide-y divide-[var(--m-border-subtle)]">
                      {roundRobinStandings.map((row, idx) => (
                        <div
                          key={row.team}
                          className="grid grid-cols-[24px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 px-2.5 py-2 text-[11.5px]"
                        >
                          <span className="font-mono text-[11px] font-bold text-[var(--m-brand-text)]">
                            {idx + 1}
                          </span>
                          <span className="truncate font-semibold text-[var(--m-fg)]">
                            {row.team}
                          </span>
                          <span className="text-center font-mono text-[11px] text-[var(--m-fg-muted)]">
                            {row.played}
                          </span>
                          <span className="text-center font-mono text-[10.5px] text-[var(--m-fg-muted)]">
                            {row.win}/{row.draw}/{row.loss}
                          </span>
                          <span className="text-center font-mono text-[11px] text-[var(--m-fg-muted)]">
                            {row.gd > 0 ? `+${row.gd}` : row.gd}
                          </span>
                          <span className="text-right font-mono text-[12px] font-bold text-[var(--m-fg)]">
                            {row.pts}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {(groupStage || roundRobinStage) && (
              <div className="flex items-center justify-between px-1 text-[10px] text-[var(--m-fg-faint)]">
                <span>积分规则：胜{pts.win} 平{pts.draw} 负{pts.loss}</span>
                <span>同分先比胜负关系，次比净胜球</span>
              </div>
            )}
          </div>
        )}

        {/* 分栏 2：淘汰赛对阵图（复用 KnockoutBracketBrowser） */}
        {seg === "bracket" && (
          <KnockoutBracketBrowser
            knockoutStages={knockoutStages}
            activeKnockoutStage={activeKnockoutStage}
            bracketStageId={bracketStageId}
            setBracketStageId={setBracketStageId}
            bracketView={bracketView}
            setBracketView={setBracketView}
            drawnStages={drawnStages}
            activeKnockoutMatches={activeKnockoutMatches}
            onSelectMatch={handleOpenMatch}
          />
        )}

        {/* 分栏 3：射手榜（标准并列排名 · 默认 Top 10 可展开） */}
        {seg === "scorers" && (
          <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
              <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                射手榜
              </span>
              <span className="text-[10.5px] text-[var(--m-fg-muted)]">
                {derivedStats.rankedScorers.length > 0
                  ? `已进球 ${derivedStats.rankedScorers.length} 人`
                  : "零值隐藏"}
              </span>
            </div>

            {derivedStats.rankedScorers.length === 0 ? (
              <div className="px-4 py-10 text-center text-[12px] text-[var(--m-fg-muted)]">
                暂无个人进球记录
              </div>
            ) : (
              <>
                <div className="divide-y divide-[var(--m-border-subtle)]">
                  {visibleScorers.map((s) => (
                    <div
                      key={`${s.team}-${s.player}`}
                      className="flex items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${getRankBadgeClass(
                            s.rank
                          )}`}
                        >
                          {s.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[12.5px] font-semibold text-[var(--m-fg)]">
                              {s.player}
                            </span>
                            {s.freeKick > 0 && (
                              <span className="shrink-0 rounded bg-[var(--m-sky-soft)] px-1 py-0.5 text-[9px] font-medium text-[var(--m-sky-text)]">
                                任意球{s.freeKick}
                              </span>
                            )}
                            {s.penalty > 0 && (
                              <span className="shrink-0 rounded bg-[var(--m-amber-soft)] px-1 py-0.5 text-[9px] font-medium text-[var(--m-amber-text)]">
                                点球{s.penalty}
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-[var(--m-fg-muted)]">
                            {s.team}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="font-mono text-[15px] font-bold text-[var(--m-brand-text)]">
                          {s.goals}
                        </span>
                        <span className="ml-0.5 text-[10.5px] text-[var(--m-fg-muted)]">
                          球
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {derivedStats.rankedScorers.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setExpandScorers((v) => !v)}
                    className="w-full border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] py-2 text-center text-[11.5px] font-semibold text-[var(--m-brand-text)] active:bg-[var(--m-subtle)]"
                  >
                    {expandScorers
                      ? "收起至前 10"
                      : `展开全部（共 ${derivedStats.rankedScorers.length} 人）`}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* 分栏 4：统计（赛况总览 + 红黄牌停赛 + 球队攻防纪律 + MVP + 表彰闭环） */}
        {seg === "stats" && (
          <div className="space-y-3">
            {/* 4 格核心指标条 */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: "总进球", val: String(derivedStats.totalGoals) },
                { label: "场均球", val: derivedStats.avgGoals },
                {
                  label: "黄/红牌",
                  val: `${derivedStats.totalYellow}/${derivedStats.totalRed}`,
                },
                {
                  label: "已完赛",
                  val: `${finishedMatches.length}/${realMatches.length}`,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-2 py-2 text-center"
                >
                  <div className="font-mono text-[14px] font-bold text-[var(--m-fg)]">
                    {kpi.val}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[var(--m-fg-muted)]">
                    {kpi.label}
                  </div>
                </div>
              ))}
            </div>

            {/* 红黄牌与停赛预警 */}
            <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
              <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--m-amber-text)]" />
                  <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                    纪律与停赛预警
                  </span>
                </div>
                <span className="text-[10px] text-[var(--m-fg-muted)]">
                  {susp.yellowCardThreshold}黄停{susp.yellowBanMatches}场 · 1红停
                  {susp.redBanMatches}场
                </span>
              </div>

              {derivedStats.sortedCards.length === 0 ? (
                <div className="px-4 py-6 text-center text-[11.5px] text-[var(--m-fg-muted)]">
                  暂无红黄牌记录
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[var(--m-border-subtle)]">
                    {visibleCards.map((c) => (
                      <div
                        key={`${c.team}-${c.player}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-[11.5px]"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[var(--m-fg)]">
                            {c.player}
                          </span>
                          <span className="ml-1.5 text-[10.5px] text-[var(--m-fg-muted)]">
                            {c.team}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {c.yellow > 0 && (
                            <span className="rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--m-amber-text)]">
                              {c.yellow}黄
                            </span>
                          )}
                          {c.red > 0 && (
                            <span className="rounded bg-[var(--m-rose-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--m-rose-text)]">
                              {c.red}红
                            </span>
                          )}
                          {c.suspended && (
                            <span className="rounded bg-[var(--m-rose-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--m-rose-text)]">
                              下场停赛
                            </span>
                          )}
                          {c.nearBan && (
                            <span className="rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--m-amber-text)]">
                              差1黄停赛
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {derivedStats.sortedCards.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setExpandCards((v) => !v)}
                      className="w-full border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] py-2 text-center text-[11px] font-semibold text-[var(--m-brand-text)]"
                    >
                      {expandCards
                        ? "收起"
                        : `展开全部（${derivedStats.sortedCards.length} 人）`}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* 球队攻防与纪律榜 */}
            <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                  球队攻防统计
                </span>
                <div className="flex rounded-lg bg-[var(--m-subtle)] p-0.5 text-[10px]">
                  {[
                    { id: "attack" as const, label: "进攻" },
                    { id: "defense" as const, label: "防守" },
                    { id: "discipline" as const, label: "纪律" },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setTeamSort(mode.id)}
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        teamSort === mode.id
                          ? "bg-[var(--m-elevated)] font-semibold text-[var(--m-fg)] shadow-sm"
                          : "text-[var(--m-fg-muted)]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_48px_36px_36px_36px_42px] items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                <span>球队</span>
                <span className="text-center">进/失</span>
                <span className="text-center">射门</span>
                <span className="text-center">角球</span>
                <span className="text-center">犯规</span>
                <span className="text-right">黄/红</span>
              </div>

              <div className="divide-y divide-[var(--m-border-subtle)]">
                {visibleTeams.map((t) => (
                  <div
                    key={t.team}
                    className="grid grid-cols-[minmax(0,1fr)_48px_36px_36px_36px_42px] items-center gap-1 px-2.5 py-2 text-[11px]"
                  >
                    <span className="truncate font-semibold text-[var(--m-fg)]">
                      {t.team}
                    </span>
                    <span className="text-center font-mono text-[var(--m-fg)]">
                      {t.gf}/{t.ga}
                    </span>
                    <span className="text-center font-mono text-[var(--m-fg-muted)]">
                      {t.shots}
                    </span>
                    <span className="text-center font-mono text-[var(--m-fg-muted)]">
                      {t.corners}
                    </span>
                    <span className="text-center font-mono text-[var(--m-fg-muted)]">
                      {t.fouls}
                    </span>
                    <span className="text-right font-mono text-[var(--m-fg-muted)]">
                      {t.yellow}/{t.red}
                    </span>
                  </div>
                ))}
              </div>

              {sortedTeams.length > 6 && (
                <button
                  type="button"
                  onClick={() => setExpandTeams((v) => !v)}
                  className="w-full border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] py-2 text-center text-[11px] font-semibold text-[var(--m-brand-text)]"
                >
                  {expandTeams ? "收起" : `展开全部（${sortedTeams.length} 队）`}
                </button>
              )}
            </div>

            {/* 全场 MVP 榜 */}
            <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
              <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <Medal className="h-3.5 w-3.5 text-[var(--m-brand-text)]" />
                  <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                    全场 MVP 榜
                  </span>
                </div>
                <span className="text-[10px] text-[var(--m-fg-muted)]">
                  {derivedStats.rankedMvps.length} 人获奖
                </span>
              </div>

              {derivedStats.rankedMvps.length === 0 ? (
                <div className="px-4 py-6 text-center text-[11.5px] text-[var(--m-fg-muted)]">
                  暂无全场 MVP 记录
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[var(--m-border-subtle)]">
                    {visibleMvps.map((item) => (
                      <div
                        key={item.player}
                        className="flex items-center justify-between px-3 py-2 text-[11.5px]"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${getRankBadgeClass(
                              item.rank
                            )}`}
                          >
                            {item.rank}
                          </span>
                          <span className="font-semibold text-[var(--m-fg)]">
                            {item.player}
                          </span>
                          {item.team && (
                            <span className="text-[10.5px] text-[var(--m-fg-muted)]">
                              {item.team}
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-[var(--m-brand-text)]">
                          {item.count} 次
                        </span>
                      </div>
                    ))}
                  </div>
                  {derivedStats.rankedMvps.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setExpandMvps((v) => !v)}
                      className="w-full border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] py-2 text-center text-[11px] font-semibold text-[var(--m-brand-text)]"
                    >
                      {expandMvps
                        ? "收起"
                        : `展开全部（${derivedStats.rankedMvps.length} 人）`}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* 设项表彰与结项卡片 */}
            <button
              type="button"
              data-hotspot="true"
              onClick={() => setAwardsSheetOpen(true)}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3.5 py-3 text-left active:bg-[var(--m-subtle)]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                    表彰与奖项预览
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[var(--m-fg-muted)]">
                    {isClosed
                      ? "本设项已正式结项并颁发表彰"
                      : allFinished
                        ? "全部比赛已完赛，可发布本设项表彰"
                        : `还差 ${realMatches.length - finishedMatches.length} 场完赛后可颁`}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isClosed || allFinished
                      ? "bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                      : "bg-[var(--m-subtle)] text-[var(--m-fg-muted)]"
                  }`}
                >
                  {isClosed ? "已颁" : allFinished ? "可颁" : "进行中"}
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--m-fg-faint)]" />
              </div>
            </button>
          </div>
        )}
      </div>

      {/* 设项选择抽屉 */}
      <MobileBottomSheet
        open={showDisciplineSheet}
        onClose={() => setShowDisciplineSheet(false)}
        title="选择设项"
      >
        <div className="space-y-2 text-[12.5px]">
          {disciplines.map((d) => {
            const list = getMergedMatches().filter(
              (m) => m.disciplineId === d.id && m.status !== "locked"
            );
            const done = list.filter(
              (m) => getMatchExecution(m.id).state === "FINISHED"
            ).length;
            const active = d.id === currentDiscipline.id;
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
                  <div className="mt-0.5 text-[10.5px] opacity-80">
                    {d.stages} · {done}/{list.length} 完赛
                  </div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>

      {/* 待落位对阵来源说明抽屉 */}
      <MobileBottomSheet
        open={Boolean(previewMatch)}
        onClose={() => setPreviewMatch(null)}
        title={previewMatch ? `场#${previewMatch.code} · 待落位` : "对阵说明"}
      >
        {previewMatch && (
          <div className="space-y-3 text-[12px]">
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] p-3 text-center">
              <div className="text-[11px] font-semibold text-[var(--m-brand-text)]">
                {currentDiscipline.name} · {previewMatch.round}
              </div>
              <div className="mt-2 flex items-center justify-center gap-1.5 text-[14px] font-bold text-[var(--m-fg)]">
                <span>{previewMatch.home}</span>
                <TeamSideBadge side="home" matchId={previewMatch.id} size="sm" />
                <span className="mx-0.5 text-[11px] font-normal text-[var(--m-fg-muted)]">
                  vs
                </span>
                <TeamSideBadge side="away" matchId={previewMatch.id} size="sm" />
                <span>{previewMatch.away}</span>
              </div>
              <div className="mt-2 text-[11px] text-[var(--m-fg-muted)]">
                {previewMatch.date
                  ? `${previewMatch.date} ${previewMatch.time ?? ""} · ${previewMatch.venue ?? ""}`
                  : "时间场地待排期"}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewMatch(null)}
              className="w-full rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
            >
              知道了
            </button>
          </div>
        )}
      </MobileBottomSheet>

      {/* 表彰与结项预览抽屉 */}
      <MobileBottomSheet
        open={awardsSheetOpen}
        onClose={() => setAwardsSheetOpen(false)}
        title="设项表彰预览"
      >
        <div className="space-y-3 text-[12px]">
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-canvas)] p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--m-fg)]">
                {currentDiscipline.name}
              </span>
              <span className="font-mono text-[11px] text-[var(--m-brand-text)]">
                {finishedMatches.length}/{realMatches.length} 完赛
              </span>
            </div>

            <div className="mt-2.5 space-y-2 border-t border-[var(--m-border-subtle)] pt-2.5 text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[var(--m-fg-muted)]">
                  <Trophy className="h-3.5 w-3.5 text-[var(--m-amber-text)]" />
                  最佳射手
                </span>
                <span className="font-semibold text-[var(--m-fg)]">
                  {derivedStats.rankedScorers[0]
                    ? `${derivedStats.rankedScorers[0].player} (${derivedStats.rankedScorers[0].team} · ${derivedStats.rankedScorers[0].goals}球)`
                    : "待产生"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[var(--m-fg-muted)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--m-brand-text)]" />
                  MVP 领先
                </span>
                <span className="font-semibold text-[var(--m-fg)]">
                  {derivedStats.rankedMvps[0]
                    ? `${derivedStats.rankedMvps[0].player} (${derivedStats.rankedMvps[0].count}次)`
                    : "待产生"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[var(--m-fg-muted)]">
                  <GitBranch className="h-3.5 w-3.5 text-[var(--m-sky-text)]" />
                  赛制阶段
                </span>
                <span className="text-[var(--m-fg-muted)]">
                  {currentDiscipline.stages}
                </span>
              </div>
            </div>
          </div>

          {!isClosed && allFinished ? (
            <button
              type="button"
              onClick={() => {
                const res = closeDisciplineAwards(currentDiscipline.id);
                if (res.ok) {
                  toast.success(`已为「${currentDiscipline.name}」正式结项并颁发表彰`);
                  setAwardsSheetOpen(false);
                }
              }}
              className="w-full rounded-xl bg-[var(--m-brand)] py-2.5 text-[12.5px] font-semibold text-[var(--m-brand-fg)]"
            >
              确认结项并发布表彰
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAwardsSheetOpen(false)}
              className="w-full rounded-xl bg-[var(--m-subtle)] py-2.5 text-[12.5px] font-semibold text-[var(--m-fg)]"
            >
              关闭
            </button>
          )}
        </div>
      </MobileBottomSheet>
    </PhoneViewport>
  );
}

/** 复用对阵树图与轮次视图（供 DataFoundationScreen 与 F-02D 对阵图二级页共用） */
function KnockoutBracketBrowser({
  knockoutStages,
  activeKnockoutStage,
  bracketStageId,
  setBracketStageId,
  bracketView,
  setBracketView,
  drawnStages,
  activeKnockoutMatches,
  onSelectMatch,
}: {
  knockoutStages: (typeof stages)[number][];
  activeKnockoutStage: (typeof stages)[number] | undefined;
  bracketStageId: string;
  setBracketStageId: (id: string) => void;
  bracketView: "tree" | "list";
  setBracketView: (v: "tree" | "list") => void;
  drawnStages: Set<string>;
  activeKnockoutMatches: MatchItem[];
  onSelectMatch: (m: MatchItem) => void;
}) {
  if (knockoutStages.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--m-border)] bg-[var(--m-surface)] px-4 py-10 text-center text-[12px] text-[var(--m-fg-muted)]">
        当前设项暂未配置淘汰赛对阵图
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto">
          {knockoutStages.map((ks) => {
            const active = ks.id === (activeKnockoutStage?.id ?? bracketStageId);
            const stageTag =
              ks.status === "待生成"
                ? "待生成"
                : ks.status === "待抽签" && !drawnStages.has(ks.id)
                  ? "待抽签"
                  : null;
            return (
              <button
                key={ks.id}
                type="button"
                onClick={() => setBracketStageId(ks.id)}
                className={`flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                  active
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg-muted)]"
                }`}
              >
                <span>{ks.name}</span>
                {stageTag && (
                  <span className="rounded bg-[var(--m-amber-soft)] px-1 text-[9px] text-[var(--m-amber-text)]">
                    {stageTag}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-0.5 text-[10.5px]">
          <button
            type="button"
            onClick={() => setBracketView("tree")}
            className={`rounded-md px-2 py-0.5 font-medium ${
              bracketView === "tree"
                ? "bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                : "text-[var(--m-fg-muted)]"
            }`}
          >
            树图
          </button>
          <button
            type="button"
            onClick={() => setBracketView("list")}
            className={`rounded-md px-2 py-0.5 font-medium ${
              bracketView === "list"
                ? "bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                : "text-[var(--m-fg-muted)]"
            }`}
          >
            轮次
          </button>
        </div>
      </div>

      {bracketView === "tree" ? (
        <MobileBracketTree matches={activeKnockoutMatches} onSelectMatch={onSelectMatch} />
      ) : (
        <div className="space-y-2">
          {activeKnockoutMatches.map((m) => {
            const rec = getMatchExecution(m.id);
            const finished = rec.state === "FINISHED";
            const lockedBye = m.status === "locked" || m.away === "轮空";
            const executable = isMatchExecutable(m);
            return (
              <button
                key={m.id}
                type="button"
                disabled={lockedBye}
                onClick={() => onSelectMatch(m)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-left ${
                  lockedBye ? "opacity-70" : "active:bg-[var(--m-subtle)]"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] font-medium text-[var(--m-brand-text)]">
                    {m.round} · #{m.code}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] font-semibold text-[var(--m-fg)]">
                    <span className="truncate">{m.home}</span>
                    <TeamSideBadge side="home" matchId={m.id} size="xs" />
                    <span className="font-normal text-[var(--m-fg-muted)]">vs</span>
                    <TeamSideBadge side="away" matchId={m.id} size="xs" />
                    <span className="truncate">{m.away}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {lockedBye ? (
                    <span className="rounded-full bg-[var(--m-subtle)] px-2 py-0.5 text-[10px] text-[var(--m-fg-muted)]">
                      轮空晋级
                    </span>
                  ) : finished ? (
                    <span className="rounded-full bg-[var(--m-brand-soft)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--m-brand-text)]">
                      {rec.homeScore}:{rec.awayScore}
                      {rec.penaltyHome !== undefined
                        ? ` (点${rec.penaltyHome}:${rec.penaltyAway})`
                        : ""}
                    </span>
                  ) : (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        executable
                          ? "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                          : "bg-[var(--m-subtle)] text-[var(--m-fg-muted)]"
                      }`}
                    >
                      {executable ? "未开赛" : "待落位"}
                    </span>
                  )}
                  {!lockedBye && <ChevronRight className="h-4 w-4 text-[var(--m-fg-faint)]" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** F-02D 独立设项对阵图二级页（点「对阵」卡片 push 进入，左上角 ‹ 无损返回比赛列表） */
export function MatchBracketMobileScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments, drawnStages } = useDrawState();
  const dataTarget = useSelectedMobileDataTarget();
  const selectedMatchId = useSelectedMobileMatchId();

  const allMerged = getMergedMatches();
  const fallbackMatch = allMerged.find((m) => m.id === selectedMatchId);
  const discipline =
    disciplines.find((d) => d.id === dataTarget?.disciplineId) ??
    disciplines.find((d) => d.id === fallbackMatch?.disciplineId) ??
    disciplines[0];

  const knockoutStages = React.useMemo(
    () =>
      stages
        .filter((s) => s.disciplineId === discipline.id && s.format === "淘汰赛")
        .sort((a, b) => a.seq - b.seq),
    [discipline.id]
  );

  const [bracketStageId, setBracketStageId] = React.useState<string>("");
  const [bracketView, setBracketView] = React.useState<"tree" | "list">("tree");

  React.useEffect(() => {
    const defaultKo =
      [...knockoutStages].reverse().find((s) => s.status !== "待生成") ?? knockoutStages[0];
    setBracketStageId(defaultKo?.id ?? "");
  }, [discipline.id, knockoutStages]);

  const activeKnockoutStage =
    knockoutStages.find((s) => s.id === bracketStageId) ?? knockoutStages[0];

  const activeKnockoutMatches = React.useMemo(() => {
    if (!activeKnockoutStage) return [];
    return getMergedMatches()
      .filter((m) => m.disciplineId === discipline.id && m.stageId === activeKnockoutStage.id)
      .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }));
  }, [activeKnockoutStage, discipline.id, assignments]);

  const handleSelectMatch = (m: MatchItem) => {
    if (m.status === "locked" || m.away === "轮空") return;
    if (!isMatchExecutable(m)) {
      toast.info(`场${m.code} 尚未落位（${m.home} vs ${m.away}）`);
      return;
    }
    setSelectedMobileMatchId(m.id);
    setSelectedMobileMatchEntryMode("live");
    const rec = getMatchExecution(m.id);
    ctx.navigate(rec.state === "FINISHED" ? "F-05" : "F-05A", "push");
  };

  return (
    <PhoneViewport platform="app" title="对阵图" canBack onBack={() => ctx.goBack("F-02")}>
      <div className="space-y-3 p-3.5">
        <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5">
          <div className="text-[12.5px] font-semibold text-[var(--m-fg)]">{discipline.name}</div>
          <div className="mt-0.5 text-[10.5px] text-[var(--m-fg-muted)]">
            {activeKnockoutStage?.status === "待抽签" && !drawnStages.has(activeKnockoutStage.id)
              ? "当前阶段尚未在 PC 端完成抽签，落位后自动解锁录分"
              : "查看签位与晋级关系，点击已落位比赛可直接查看或录入"}
          </div>
        </div>

        <KnockoutBracketBrowser
          knockoutStages={knockoutStages}
          activeKnockoutStage={activeKnockoutStage}
          bracketStageId={bracketStageId}
          setBracketStageId={setBracketStageId}
          bracketView={bracketView}
          setBracketView={setBracketView}
          drawnStages={drawnStages}
          activeKnockoutMatches={activeKnockoutMatches}
          onSelectMatch={handleSelectMatch}
        />
      </div>
    </PhoneViewport>
  );
}
