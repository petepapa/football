import * as React from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  GitBranch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { stages, type MatchItem } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import {
  computeDisciplineCardStats,
  computeDisciplineMvps,
  computeDisciplineScorers,
  computeDisciplineTeamStats,
  computeKnockoutPodiumSlots,
  formatMatchDisplayName,
  getMatchExecution,
  getMatchWinnerLoser,
  getMergedMatches,
  isMatchExecutable,
  isMatchToFinish,
  isPlaceholderTeamName,
  sortTeamStatsByMode,
  usePrototypeState,
  type TeamStatMode,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  getSelectedMobileDataTarget,
  setSelectedMobileMatchEntryMode,
  setSelectedMobileMatchId,
  useSelectedMobileDataTarget,
  useSelectedMobileMatchId,
} from "../mobileSelection";
import type { MobileScreenContext } from "../types";

type DataSegment = "stage" | "players" | "stats";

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
const PODIUM_W = 132;
const PODIUM_H = 44;
const PODIUM_GAP = 8;

function MobileBracketTree({
  matches,
  onSelectMatch,
}: {
  matches: MatchItem[];
  onSelectMatch: (m: MatchItem) => void;
}) {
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

  const podiumSlots = React.useMemo(() => computeKnockoutPodiumSlots(matches), [matches]);

  const layout = React.useMemo(() => {
    const maxRows = Math.max(1, ...columns.map((c) => c.cards.length));
    const baseH = maxRows * CARD_H + (maxRows - 1) * ROW_GAP;
    const baseMatchesW =
      columns.length * CARD_W + Math.max(0, columns.length - 1) * COL_GAP;
    const hasPodium = podiumSlots.length > 0;
    const podiumX = columns.length * (CARD_W + COL_GAP);
    const canvasW = hasPodium ? podiumX + PODIUM_W : baseMatchesW;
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

    // 最右侧「最终名次」卡片坐标与连线（确保绝不重叠）
    const podiumPositions = new Map<string, { x: number; y: number }>();
    if (hasPodium) {
      const finalMatch = matches.find((m) => m.round === "决赛");
      const thirdMatch = matches.find((m) => m.round === "季军赛");
      const finalPos = finalMatch ? positions.get(finalMatch.id) : undefined;
      const thirdPos = thirdMatch ? positions.get(thirdMatch.id) : undefined;

      const finalCenterY = (finalPos?.y ?? 0) + CARD_H / 2;
      const championY = Math.max(0, finalCenterY - PODIUM_H - PODIUM_GAP / 2);
      const runnerUpY = championY + PODIUM_H + PODIUM_GAP;
      podiumPositions.set("champion", { x: podiumX, y: championY });
      podiumPositions.set("runnerUp", { x: podiumX, y: runnerUpY });

      const minThirdY = runnerUpY + PODIUM_H + PODIUM_GAP + 4;
      if (thirdMatch && thirdPos) {
        const thirdCenterY = thirdPos.y + CARD_H / 2;
        const thirdY = Math.max(minThirdY, thirdCenterY - PODIUM_H - PODIUM_GAP / 2);
        const fourthY = thirdY + PODIUM_H + PODIUM_GAP;
        podiumPositions.set("third", { x: podiumX, y: thirdY });
        podiumPositions.set("fourth", { x: podiumX, y: fourthY });
      } else {
        podiumPositions.set("third", { x: podiumX, y: minThirdY });
      }

      podiumSlots.forEach((slot) => {
        if (!slot.sourceMatch || (slot.key === "third" && !thirdMatch)) return;
        const sp = positions.get(slot.sourceMatch.id);
        const dp = podiumPositions.get(slot.key);
        if (!sp || !dp) return;
        const x1 = sp.x + CARD_W;
        const y1 = sp.y + CARD_H / 2;
        const x2 = dp.x;
        const y2 = dp.y + PODIUM_H / 2;
        const midX = x1 + (x2 - x1) / 2;
        links.push({
          d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`,
          kind: slot.linkKind,
        });
      });
    }

    const canvasH = Math.max(
      baseH,
      ...Array.from(positions.values()).map((p) => p.y + CARD_H + 4),
      ...Array.from(podiumPositions.values()).map((p) => p.y + PODIUM_H + 4)
    );

    return { canvasH, canvasW, positions, podiumPositions, podiumX, hasPodium, links };
  }, [columns, matches, podiumSlots]);

  if (matches.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--m-border)] bg-[var(--m-surface)] py-10 text-center text-[12px] text-[var(--m-fg-muted)]">
        暂无淘汰赛对阵
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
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
            {layout.hasPodium && (
              <div
                className="absolute truncate text-center text-[10.5px] font-semibold text-[var(--m-amber-text)]"
                style={{ left: layout.podiumX, width: PODIUM_W }}
              >
                最终名次
              </div>
            )}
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
                        {m.round === "季军赛" ? "季军 · " : ""}场{m.code}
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

            {/* 最右侧最终名次结果卡片（冠军 / 亚军 / 季军 / 殿军） */}
            {layout.hasPodium &&
              podiumSlots.map((slot) => {
                const pos = layout.podiumPositions.get(slot.key);
                if (!pos) return null;
                const isChamp = slot.key === "champion";
                return (
                  <div
                    key={slot.key}
                    style={{ left: pos.x, top: pos.y, width: PODIUM_W, height: PODIUM_H }}
                    className={`absolute flex flex-col justify-center rounded-lg border px-2 py-1 ${
                      slot.settled
                        ? isChamp
                          ? "border-[var(--m-amber-border)] bg-[var(--m-amber-soft)]"
                          : slot.key === "runnerUp"
                            ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)]"
                            : "border-[var(--m-border)] bg-[var(--m-canvas)]"
                        : "border-dashed border-[var(--m-border)] bg-[var(--m-canvas)] opacity-85"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[9.5px]">
                      <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                          isChamp
                            ? "text-[var(--m-amber-text)]"
                            : slot.settled
                              ? "text-[var(--m-brand-text)]"
                              : "text-[var(--m-fg-muted)]"
                        }`}
                      >
                        {isChamp && <Trophy className="h-2.5 w-2.5 shrink-0" />}
                        {slot.rankLabel}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-bold text-[var(--m-fg)]">
                      {slot.settled ? (
                        slot.teams.join(" / ")
                      ) : (
                        <span className="text-[10px] font-normal text-[var(--m-fg-faint)]">
                          {slot.placeholder}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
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

/** F-03 数据：一级固定 3 栏（赛况 | 球员榜 | 统计），赛况多阶段配自适应下划线阶段栏，球员榜含射手榜/MVP榜 */
export function DataFoundationScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const { assignments, drawnStages } = useDrawState();

  const [disciplineId, setDisciplineId] = React.useState<string>(
    () => getSelectedMobileDataTarget()?.disciplineId ?? disciplines[0]?.id ?? "d1"
  );
  const pendingStageIdRef = React.useRef<string | null>(null);
  const [showDisciplineSheet, setShowDisciplineSheet] = React.useState(false);
  const [seg, setSeg] = React.useState<DataSegment>("stage");

  const [activeStageId, setActiveStageId] = React.useState<string>("");
  const [roundRobinView, setRoundRobinView] = React.useState<"standings" | "rounds">("standings");
  const [roundGroupFilter, setRoundGroupFilter] = React.useState<string>("all");
  const [bracketView, setBracketView] = React.useState<"tree" | "list">("tree");
  const [previewMatch, setPreviewMatch] = React.useState<MatchItem | null>(null);

  const [expandScorers, setExpandScorers] = React.useState(false);
  const [expandCards, setExpandCards] = React.useState(false);
  const [expandTeams, setExpandTeams] = React.useState(false);
  const [expandMvps, setExpandMvps] = React.useState(false);
  const [teamSort, setTeamSort] = React.useState<TeamStatMode>("attack");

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

  // 一级分栏全设项固定为 3 项：赛况 | 球员榜 | 统计
  const availableSegments = React.useMemo(
    () => [
      { id: "stage" as const, label: "赛况" },
      { id: "players" as const, label: "球员榜" },
      { id: "stats" as const, label: "统计" },
    ],
    []
  );

  // 切换设项时自动定位到“正在进行中”或“最新已开赛”阶段，避免漏看当前阶段
  React.useEffect(() => {
    setExpandScorers(false);
    setExpandCards(false);
    setExpandTeams(false);
    setExpandMvps(false);

    if (
      pendingStageIdRef.current &&
      dStages.some((st) => st.id === pendingStageIdRef.current)
    ) {
      setActiveStageId(pendingStageIdRef.current);
      pendingStageIdRef.current = null;
      return;
    }

    const inProgress = dStages.find((st) => {
      const sm = realMatches.filter((m) => m.stageId === st.id);
      if (sm.length === 0) return false;
      const done = sm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
      return done > 0 && done < sm.length;
    });
    const latestActive = [...dStages].reverse().find((st) => {
      const sm = realMatches.filter((m) => m.stageId === st.id);
      return st.status !== "待生成" && sm.some(isMatchExecutable);
    });
    const fallback = [...dStages].reverse().find((st) => st.status !== "待生成") ?? dStages[0];
    setActiveStageId((inProgress ?? latestActive ?? fallback)?.id ?? "");
  }, [currentDiscipline.id, dStages]);

  React.useEffect(() => {
    setRoundGroupFilter("all");
  }, [activeStageId, currentDiscipline.id]);

  const dataTarget = useSelectedMobileDataTarget();
  React.useEffect(() => {
    if (!dataTarget) return;
    setDisciplineId(dataTarget.disciplineId);
    const targetStages = stages
      .filter((s) => s.disciplineId === dataTarget.disciplineId)
      .sort((a, b) => a.seq - b.seq);
    if (dataTarget.segment === "stats") {
      pendingStageIdRef.current = null;
      setSeg("stats");
      return;
    }
    if (
      dataTarget.segment === "players" ||
      dataTarget.segment === "scorers" ||
      dataTarget.segment === "mvp"
    ) {
      pendingStageIdRef.current = null;
      setSeg("players");
      return;
    }
    setSeg("stage");
    if (
      dataTarget.stageId &&
      targetStages.some((s) => s.id === dataTarget.stageId)
    ) {
      if (dataTarget.disciplineId !== currentDiscipline.id) {
        pendingStageIdRef.current = dataTarget.stageId;
      } else {
        pendingStageIdRef.current = null;
      }
      setActiveStageId(dataTarget.stageId);
    } else if (dataTarget.segment === "standings") {
      pendingStageIdRef.current = null;
      const st = targetStages.find((s) => s.format === "分组循环" || s.format === "循环赛");
      if (st) setActiveStageId(st.id);
    } else if (dataTarget.segment === "bracket") {
      pendingStageIdRef.current = null;
      const ko = [...targetStages].reverse().find((s) => s.format === "淘汰赛");
      if (ko) setActiveStageId(ko.id);
    } else {
      pendingStageIdRef.current = null;
    }
  }, [dataTarget?.nonce]);

  const activeStage = dStages.find((s) => s.id === activeStageId) ?? dStages[0];
  const activeStageMatches = React.useMemo(
    () =>
      activeStage
        ? mergedWithDraws.filter((m) => m.stageId === activeStage.id)
        : [],
    [activeStage, mergedWithDraws]
  );

  const groupTables = React.useMemo(() => {
    if (!activeStage || activeStage.format !== "分组循环") return [];
    const sMatches = activeStageMatches.filter((m) => m.status !== "locked");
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
  }, [activeStage, activeStageMatches, currentDiscipline.rules.pointsRule]);

  const roundRobinStandings = React.useMemo(() => {
    if (!activeStage || activeStage.format !== "循环赛") return [];
    const sMatches = activeStageMatches.filter((m) => m.status !== "locked");
    const teams = Array.from(
      new Set(sMatches.flatMap((m) => [m.home, m.away]))
    ).filter((t) => Boolean(t) && !isPlaceholderTeamName(t));
    return buildStandings(teams, sMatches, currentDiscipline.rules.pointsRule);
  }, [activeStage, activeStageMatches, currentDiscipline.rules.pointsRule]);

  const roundRobinMatches = React.useMemo(() => {
    if (!activeStage || (activeStage.format !== "分组循环" && activeStage.format !== "循环赛")) {
      return [];
    }
    return activeStageMatches.filter((m) => m.status !== "locked");
  }, [activeStage, activeStageMatches]);

  // 共享口径计算全设项射手榜（三优先级 + 并列）、红黄牌（两黄变一红去重 + 核销）与 MVP 榜
  const derivedStats = React.useMemo(() => {
    let totalGoals = 0;
    finishedMatches.forEach((m) => {
      const rec = getMatchExecution(m.id);
      totalGoals += (rec.homeScore ?? 0) + (rec.awayScore ?? 0);
    });

    const rankedScorers = computeDisciplineScorers(currentDiscipline.id, realMatches);
    const cardBundle = computeDisciplineCardStats(currentDiscipline.id, realMatches);
    const rankedMvps = computeDisciplineMvps(currentDiscipline.id, realMatches);

    return {
      totalGoals,
      avgGoals:
        finishedMatches.length > 0
          ? (totalGoals / finishedMatches.length).toFixed(1)
          : "0.0",
      totalYellow: cardBundle.totalYellow,
      totalRed: cardBundle.totalRed,
      rankedScorers,
      sortedCards: cardBundle.items,
      rankedMvps,
    };
  }, [currentDiscipline.id, finishedMatches, realMatches]);

  const teamStats = React.useMemo(
    () => computeDisciplineTeamStats(currentDiscipline.id, realMatches),
    [currentDiscipline.id, realMatches]
  );

  const sortedTeams = React.useMemo(
    () => sortTeamStatsByMode(teamStats.rows, teamSort),
    [teamStats.rows, teamSort]
  );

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

  const allFinished =
    realMatches.length > 0 && finishedMatches.length === realMatches.length;
  const pts = currentDiscipline.rules.pointsRule;
  const susp = currentDiscipline.rules.suspensionRule;

  const visibleScorers = expandScorers
    ? derivedStats.rankedScorers
    : derivedStats.rankedScorers.slice(0, 5);
  const visibleCards = expandCards
    ? derivedStats.sortedCards
    : derivedStats.sortedCards.slice(0, 5);
  const visibleTeams = expandTeams ? sortedTeams : sortedTeams.slice(0, 6);
  const hasZeroCardTeam = sortedTeams.some(
    (t) => t.qualified && t.red === 0 && t.yellow === 0
  );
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

        {/* 分栏 1：赛况（多阶段采用自适应下划线二级栏，阶段参数置于底部） */}
        {seg === "stage" && (
          <div className="space-y-3">
            {dStages.length >= 2 && (
              <div className="border-b border-[var(--m-border-subtle)]">
                <div
                  className={
                    dStages.length <= 3
                      ? "grid"
                      : "flex overflow-x-auto no-scrollbar gap-4 px-1"
                  }
                  style={
                    dStages.length <= 3
                      ? { gridTemplateColumns: `repeat(${dStages.length}, minmax(0, 1fr))` }
                      : undefined
                  }
                >
                  {dStages.map((st) => {
                    const active = st.id === activeStage?.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setActiveStageId(st.id)}
                        className={`relative flex items-center justify-center py-2 text-[11.5px] transition-colors ${
                          dStages.length >= 4 ? "shrink-0 px-1" : "min-w-0 px-2"
                        } ${
                          active
                            ? "font-semibold text-[var(--m-brand-text)]"
                            : "font-medium text-[var(--m-fg-muted)]"
                        }`}
                      >
                        <span className="truncate">
                          阶段{st.seq} · {st.name}
                        </span>
                        {active && (
                          <span className="absolute bottom-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-[var(--m-brand-text)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeStage?.format === "分组循环" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[12px] font-semibold text-[var(--m-fg)]">
                    {activeStage.name}赛况
                  </div>
                  <div className="flex shrink-0 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-0.5 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => setRoundRobinView("standings")}
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        roundRobinView === "standings"
                          ? "bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                          : "text-[var(--m-fg-muted)]"
                      }`}
                    >
                      积分榜
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoundRobinView("rounds")}
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        roundRobinView === "rounds"
                          ? "bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                          : "text-[var(--m-fg-muted)]"
                      }`}
                    >
                      轮次
                    </button>
                  </div>
                </div>

                {roundRobinView === "standings" ? (
                  groupTables.map((gt) => {
                    const groupCompleted = gt.totalCount > 0 && gt.finishedCount === gt.totalCount;
                    const advanceCount = activeStage.isLast
                      ? 0
                      : Math.max(
                          1,
                          Math.round((activeStage.advanceTeams ?? 4) / Math.max(1, groupTables.length))
                        );
                    return (
                      <div
                        key={gt.groupName}
                        className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]"
                      >
                        <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                              {activeStage.name} · {gt.groupName}
                            </span>
                            {advanceCount > 0 && (
                              <span className="rounded bg-[var(--m-brand-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--m-brand-text)]">
                                前{advanceCount}出线
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setRoundGroupFilter(gt.groupName);
                              setRoundRobinView("rounds");
                            }}
                            className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[var(--m-brand-text)] active:opacity-75"
                          >
                            <span>{gt.finishedCount}/{gt.totalCount} 场</span>
                            <span className="font-sans font-medium">· 赛程</span>
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="grid grid-cols-[20px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                          <span>#</span>
                          <span>球队</span>
                          <span className="text-center">赛</span>
                          <span className="text-center">胜平负</span>
                          <span className="text-center">净</span>
                          <span className="text-right">积分</span>
                        </div>

                        <div>
                          {gt.rows.map((row, idx) => {
                            const rank = idx + 1;
                            const qualified = advanceCount > 0 && rank <= advanceCount;
                            return (
                              <div
                                key={row.team}
                                className="relative grid grid-cols-[20px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 border-b border-[var(--m-border-subtle)] pl-3 pr-2.5 py-2 text-[11.5px] last:border-b-0"
                              >
                                {qualified && (
                                  <span
                                    aria-hidden
                                    className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[var(--m-brand-text)]"
                                  />
                                )}
                                <span className="font-mono text-[11px] font-medium text-[var(--m-fg-muted)]">
                                  {rank}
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
                            );
                          })}
                        </div>

                        {advanceCount > 0 && (
                          <div className="flex items-center gap-3 border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] px-3 py-1.5 text-[10px] text-[var(--m-fg-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <span className="h-2.5 w-[3px] bg-[var(--m-brand-text)]" />
                              {groupCompleted
                                ? `已晋级（前${advanceCount}出线）`
                                : `晋级区（前${advanceCount}出线）`}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <MobileRoundMatchGroups
                    key={activeStage.id}
                    matches={roundRobinMatches}
                    groupOptions={groupTables.map((g) => g.groupName)}
                    selectedGroup={roundGroupFilter}
                    onSelectGroup={setRoundGroupFilter}
                    disciplineName={currentDiscipline.name}
                    onSelectMatch={handleOpenMatch}
                    minRoundsForFilter={3}
                    minMatchesForFilter={8}
                  />
                )}
              </div>
            )}

            {activeStage?.format === "循环赛" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[12px] font-semibold text-[var(--m-fg)]">
                    {activeStage.name}赛况
                  </div>
                  <div className="flex shrink-0 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-0.5 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => setRoundRobinView("standings")}
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        roundRobinView === "standings"
                          ? "bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                          : "text-[var(--m-fg-muted)]"
                      }`}
                    >
                      积分榜
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoundRobinView("rounds")}
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        roundRobinView === "rounds"
                          ? "bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                          : "text-[var(--m-fg-muted)]"
                      }`}
                    >
                      轮次
                    </button>
                  </div>
                </div>

                {roundRobinView === "standings" ? (
                  <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
                    <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                      <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                        {activeStage.name}积分榜
                      </span>
                      <span className="text-[10px] text-[var(--m-fg-muted)]">
                        胜{pts.win} 平{pts.draw} 负{pts.loss}
                      </span>
                    </div>

                    {roundRobinStandings.length === 0 ? (
                      <div className="px-4 py-8 text-center text-[11.5px] text-[var(--m-fg-muted)]">
                        待上游阶段晋级落位后生成榜单
                      </div>
                    ) : (
                      (() => {
                        const rrAdvanceCount = !activeStage.isLast ? activeStage.advanceTeams ?? 0 : 0;
                        return (
                          <>
                            <div className="grid grid-cols-[20px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                              <span>#</span>
                              <span>球队</span>
                              <span className="text-center">赛</span>
                              <span className="text-center">胜平负</span>
                              <span className="text-center">净</span>
                              <span className="text-right">积分</span>
                            </div>
                            <div>
                              {roundRobinStandings.map((row, idx) => {
                                const rank = idx + 1;
                                const qualified = rrAdvanceCount > 0 && rank <= rrAdvanceCount;
                                return (
                                  <div
                                    key={row.team}
                                    className="relative grid grid-cols-[20px_minmax(0,1fr)_28px_52px_34px_34px] items-center gap-1 border-b border-[var(--m-border-subtle)] pl-3 pr-2.5 py-2 text-[11.5px] last:border-b-0"
                                  >
                                    {qualified && (
                                      <span
                                        aria-hidden
                                        className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[var(--m-brand-text)]"
                                      />
                                    )}
                                    <span className="font-mono text-[11px] font-medium text-[var(--m-fg-muted)]">
                                      {rank}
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
                                );
                              })}
                            </div>
                          </>
                        );
                      })()
                    )}
                  </div>
                ) : (
                  <MobileRoundMatchGroups
                    key={activeStage.id}
                    matches={roundRobinMatches}
                    disciplineName={currentDiscipline.name}
                    onSelectMatch={handleOpenMatch}
                    minRoundsForFilter={4}
                    minMatchesForFilter={8}
                  />
                )}
              </div>
            )}

            {activeStage?.format === "淘汰赛" && (
              <KnockoutBracketBrowser
                disciplineName={currentDiscipline.name}
                knockoutStages={[activeStage]}
                activeKnockoutStage={activeStage}
                bracketStageId={activeStage.id}
                setBracketStageId={setActiveStageId}
                bracketView={bracketView}
                setBracketView={setBracketView}
                drawnStages={drawnStages}
                activeKnockoutMatches={activeStageMatches}
                onSelectMatch={handleOpenMatch}
                hideStagePills={dStages.length >= 2}
              />
            )}

            {activeStage && (
              <div className="space-y-1 rounded-lg bg-[var(--m-subtle)] px-2.5 py-2 text-[10px] text-[var(--m-fg-faint)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--m-fg-muted)]">
                    {activeStage.format}
                  </span>
                  <span className="truncate">{activeStage.config}</span>
                </div>
                {(activeStage.format === "分组循环" || activeStage.format === "循环赛") && (
                  <div className="flex items-center justify-between border-t border-[var(--m-border-subtle)] pt-1">
                    <span>积分规则：胜{pts.win} 平{pts.draw} 负{pts.loss}</span>
                    <span>同分先比胜负关系，次比净胜球</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 分栏 2：球员榜（全设项累计 · 射手榜 + MVP榜直接平铺，不设二级分栏） */}
        {seg === "players" && (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
              <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                  射手榜
                </span>
                <span className="text-[10.5px] text-[var(--m-fg-muted)]">
                  {derivedStats.rankedScorers.length > 0
                    ? `全设项累计 · ${derivedStats.rankedScorers.length} 人 · 同球少点球居前`
                    : "全设项累计 · 零值隐藏"}
                </span>
              </div>

              {derivedStats.rankedScorers.length === 0 ? (
                <div className="px-4 py-8 text-center text-[12px] text-[var(--m-fg-muted)]">
                  暂无个人进球记录
                </div>
              ) : (
                <>
                  <div>
                    {visibleScorers.map((s) => (
                      <div
                        key={`${s.team}-${s.player}`}
                        className="relative flex items-center justify-between gap-2 border-b border-[var(--m-border-subtle)] pl-3.5 pr-3 py-2.5 last:border-b-0"
                      >
                        {s.rank === 1 && (
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[var(--m-brand-text)]"
                          />
                        )}
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${getRankBadgeClass(
                              s.rank
                            )}`}
                          >
                            {s.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-semibold text-[var(--m-fg)]">
                              {s.player}
                            </div>
                            <div className="text-[10.5px] text-[var(--m-fg-muted)]">
                              {s.team} · 出场{s.matchesPlayed}场
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="leading-none">
                            <span className="font-mono text-[15px] font-bold text-[var(--m-brand-text)]">
                              {s.goals}
                            </span>
                            <span className="ml-0.5 text-[10.5px] text-[var(--m-fg-muted)]">
                              球
                            </span>
                          </div>
                          {(s.penaltyGoals > 0 || s.freeKickGoals > 0) && (
                            <div className="mt-1 flex items-center justify-end gap-1 whitespace-nowrap text-[10px] leading-none">
                              {s.penaltyGoals > 0 && (
                                <span className="font-medium text-[var(--m-amber-text)]">
                                  点球 {s.penaltyGoals}
                                </span>
                              )}
                              {s.penaltyGoals > 0 && s.freeKickGoals > 0 && (
                                <span className="text-[var(--m-fg-faint)]">·</span>
                              )}
                              {s.freeKickGoals > 0 && (
                                <span className="font-medium text-[var(--m-sky-text)]">
                                  任意球 {s.freeKickGoals}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {derivedStats.rankedScorers.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setExpandScorers((v) => !v)}
                      className="w-full border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] py-2 text-center text-[11.5px] font-semibold text-[var(--m-brand-text)] active:bg-[var(--m-subtle)]"
                    >
                      {expandScorers
                        ? "收起至前 5"
                        : `展开全部（共 ${derivedStats.rankedScorers.length} 人）`}
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
              <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                  MVP榜
                </span>
                <span className="text-[10.5px] text-[var(--m-fg-muted)]">
                  {derivedStats.rankedMvps.length > 0
                    ? `全设项累计 · ${derivedStats.rankedMvps.length} 人 · 同次并列排名`
                    : "全设项累计 · 按单场最佳"}
                </span>
              </div>

              {derivedStats.rankedMvps.length === 0 ? (
                <div className="px-4 py-8 text-center text-[12px] text-[var(--m-fg-muted)]">
                  暂无 MVP 记录
                </div>
              ) : (
                <>
                  <div>
                    {visibleMvps.map((item) => (
                      <div
                        key={`${item.team ?? ""}-${item.player}`}
                        className="relative flex items-center justify-between gap-2 border-b border-[var(--m-border-subtle)] pl-3.5 pr-3 py-2.5 last:border-b-0"
                      >
                        {item.rank === 1 && (
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[var(--m-brand-text)]"
                          />
                        )}
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${getRankBadgeClass(
                              item.rank
                            )}`}
                          >
                            {item.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-semibold text-[var(--m-fg)]">
                              {item.player}
                            </div>
                            <div className="text-[10.5px] text-[var(--m-fg-muted)]">
                              {item.team ? `${item.team} · ` : ""}出场{item.matchesPlayed}场
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="leading-none">
                            <span className="font-mono text-[15px] font-bold text-[var(--m-brand-text)]">
                              {item.count}
                            </span>
                            <span className="ml-0.5 text-[10.5px] text-[var(--m-fg-muted)]">
                              次
                            </span>
                          </div>
                          {item.goals > 0 && (
                            <div className="mt-1 whitespace-nowrap text-[10px] leading-none text-[var(--m-fg-muted)]">
                              进球 {item.goals}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {derivedStats.rankedMvps.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setExpandMvps((v) => !v)}
                      className="w-full border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] py-2 text-center text-[11.5px] font-semibold text-[var(--m-brand-text)] active:bg-[var(--m-subtle)]"
                    >
                      {expandMvps
                        ? "收起至前 5"
                        : `展开全部（共 ${derivedStats.rankedMvps.length} 人）`}
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="rounded-lg bg-[var(--m-subtle)] px-2.5 py-2 text-[10px] leading-relaxed text-[var(--m-fg-faint)]">
              射手榜与 MVP 榜均为全设项贯通累计（不按阶段拆分）；射手榜总进球 = 运动战 + 任意球 + 常规/加时点球，同球少点球、少场次居前。
            </div>
          </div>
        )}

        {/* 分栏 3：统计（赛况总览 + 红黄牌停赛 + 球队攻防纪律） */}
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

            {/* 停赛名单与红黄牌 */}
            {(() => {
              const suspendedCards = derivedStats.sortedCards.filter((c) => c.suspended);
              return (
                <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
                  <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 text-[var(--m-rose-text)]" />
                      <span className="text-[12.5px] font-semibold text-[var(--m-fg)]">
                        停赛与红黄牌
                      </span>
                    </div>
                    <span className="text-[10px] text-[var(--m-fg-muted)]">
                      {susp.yellowCardThreshold}黄停{susp.yellowBanMatches}场 · 1红停
                      {susp.redBanMatches}场
                    </span>
                  </div>

                  {/* 上区：当前停赛名单（老师赛前核对核心） */}
                  <div className="border-b border-[var(--m-border-subtle)] bg-[var(--m-canvas)]/70 px-3 py-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[10.5px]">
                      <span className="font-semibold text-[var(--m-fg-muted)]">
                        当前停赛名单
                      </span>
                      {suspendedCards.length > 0 && (
                        <span className="font-semibold text-[var(--m-rose-text)]">
                          共 {suspendedCards.length} 人下场不可出场
                        </span>
                      )}
                    </div>
                    {suspendedCards.length === 0 ? (
                      <div className="rounded-lg bg-[var(--m-brand-soft)]/50 px-2.5 py-1.5 text-[11px] font-medium text-[var(--m-brand-text)]">
                        当前无停赛球员，所有球员均可正常出场
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {suspendedCards.map((c) => (
                          <div
                            key={`ban-${c.team}-${c.player}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--m-rose-border)]/60 bg-[var(--m-rose-soft)]/60 px-2.5 py-2 text-[11.5px]"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[var(--m-fg)]">
                                {c.player}
                              </span>
                              <span className="ml-1.5 text-[10.5px] text-[var(--m-fg-muted)]">
                                {c.team}
                              </span>
                            </div>
                            <span className="shrink-0 rounded bg-[var(--m-rose-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--m-rose-text)]">
                              下场停赛 {c.pendingBanMatches} 场
                              {c.banReason ? ` · ${c.banReason}` : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 下区：客观红黄牌记录（不展示“差1黄停赛”冗余标签） */}
                  {derivedStats.sortedCards.length === 0 ? (
                    <div className="px-4 py-5 text-center text-[11.5px] text-[var(--m-fg-muted)]">
                      暂无红黄牌记录
                    </div>
                  ) : (
                    <>
                      <div className="px-3 pt-2 pb-1 text-[10.5px] font-semibold text-[var(--m-fg-muted)]">
                        红黄牌记录
                      </div>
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
                              {c.red > 0 && (
                                <span className="rounded bg-[var(--m-rose-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--m-rose-text)]">
                                  {c.red}红
                                </span>
                              )}
                              {c.yellow > 0 && (
                                <span className="rounded bg-[var(--m-amber-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--m-amber-text)]">
                                  {c.yellow}黄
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
              );
            })()}

            {/* 球队数据榜：三维度联动切列 + 零值列自适应 */}
            <div className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--m-border-subtle)] px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 text-[12.5px] font-semibold text-[var(--m-fg)]">
                    球队数据榜
                  </span>
                  {teamSort === "discipline" && teamStats.hasPlayedMatches && hasZeroCardTeam && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--m-brand-soft)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--m-brand-text)]">
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      <span>零牌文明队</span>
                    </span>
                  )}
                </div>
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
                      className={`rounded-md px-2 py-0.5 font-medium transition ${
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

              {!teamStats.hasPlayedMatches ? (
                <div className="px-4 py-6 text-center text-[11.5px] text-[var(--m-fg-muted)]">
                  暂无已完赛场次，首场完赛后自动生成攻防与纪律榜
                </div>
              ) : (
                <>
                  {teamSort === "attack" && (() => {
                    const attackCols =
                      teamStats.hasShots && teamStats.hasCorners
                        ? "grid-cols-[18px_minmax(0,1fr)_22px_36px_32px_30px_30px]"
                        : teamStats.hasShots || teamStats.hasCorners
                        ? "grid-cols-[18px_minmax(0,1fr)_24px_42px_36px_36px]"
                        : "grid-cols-[18px_minmax(0,1fr)_28px_46px_44px]";
                    return (
                      <>
                        <div
                          className={`grid items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)] ${attackCols}`}
                        >
                          <span>#</span>
                          <span>球队</span>
                          <span className="text-center">场</span>
                          <span className="text-center font-semibold text-[var(--m-brand-text)]">
                            进球↓
                          </span>
                          <span className="text-center">场均</span>
                          {teamStats.hasShots && <span className="text-center">射门</span>}
                          {teamStats.hasCorners && <span className="text-right">角球</span>}
                        </div>
                        <div className="divide-y divide-[var(--m-border-subtle)]">
                          {visibleTeams.map((t, idx) => (
                            <div
                              key={t.team}
                              className={`grid items-center gap-1 px-2.5 py-2 text-[11px] ${attackCols} ${
                                t.played === 0 ? "opacity-65" : ""
                              }`}
                            >
                              <span
                                className={`font-mono text-[11px] font-medium ${
                                  t.played > 0
                                    ? "text-[var(--m-fg-muted)]"
                                    : "text-[var(--m-fg-faint)]"
                                }`}
                              >
                                {t.played > 0 ? idx + 1 : "-"}
                              </span>
                              <span className="truncate font-semibold text-[var(--m-fg)]">
                                {t.team}
                              </span>
                              <span className="text-center font-mono text-[var(--m-fg-muted)]">
                                {t.played}
                              </span>
                              <span className="text-center font-mono font-bold text-[var(--m-brand-text)]">
                                {t.played > 0 ? t.gf : "-"}
                              </span>
                              <span className="text-center font-mono text-[var(--m-fg-muted)]">
                                {t.played > 0 ? t.goalsPerMatch.toFixed(1) : "-"}
                              </span>
                              {teamStats.hasShots && (
                                <span className="text-center font-mono text-[var(--m-fg-muted)]">
                                  {t.played > 0 ? t.shots : "-"}
                                </span>
                              )}
                              {teamStats.hasCorners && (
                                <span className="text-right font-mono text-[var(--m-fg-muted)]">
                                  {t.played > 0 ? t.corners : "-"}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    );
                  })()}

                  {teamSort === "defense" && (
                    <>
                      <div className="grid grid-cols-[18px_minmax(0,1fr)_24px_48px_32px_36px] items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
                        <span>#</span>
                        <span>球队</span>
                        <span className="text-center">场</span>
                        <span className="text-center font-semibold text-[var(--m-brand-text)]">
                          场均失↑
                        </span>
                        <span className="text-center">失球</span>
                        <span className="text-right">0失球</span>
                      </div>
                      <div className="divide-y divide-[var(--m-border-subtle)]">
                        {visibleTeams.map((t, idx) => {
                          const belowThreshold = t.played > 0 && !t.qualified;
                          return (
                            <div
                              key={t.team}
                              className={`grid grid-cols-[18px_minmax(0,1fr)_24px_48px_32px_36px] items-center gap-1 px-2.5 py-2 text-[11px] ${
                                belowThreshold || t.played === 0 ? "opacity-65" : ""
                              }`}
                            >
                              <span
                                className={`font-mono text-[11px] font-medium ${
                                  t.qualified
                                    ? "text-[var(--m-fg-muted)]"
                                    : "text-[var(--m-fg-faint)]"
                                }`}
                              >
                                {t.qualified ? idx + 1 : "-"}
                              </span>
                              <span className="truncate font-semibold text-[var(--m-fg)]">
                                {t.team}
                              </span>
                              <span className="text-center font-mono text-[var(--m-fg-muted)]">
                                {t.played}
                              </span>
                              <span className="text-center font-mono font-bold text-[var(--m-brand-text)]">
                                {t.played > 0 ? t.concededPerMatch.toFixed(1) : "-"}
                              </span>
                              <span className="text-center font-mono text-[var(--m-fg-muted)]">
                                {t.played > 0 ? t.ga : "-"}
                              </span>
                              <span className="text-right font-mono text-[var(--m-fg-muted)]">
                                {t.played > 0 ? t.cleanSheets : "-"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {teamSort === "discipline" && (
                    <>
                      <div
                        className={`grid items-center gap-1 border-b border-[var(--m-border-subtle)] bg-[var(--m-subtle)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--m-fg-muted)] ${
                          teamStats.hasFouls
                            ? "grid-cols-[18px_minmax(0,1fr)_20px_28px_54px_58px]"
                            : "grid-cols-[18px_minmax(0,1fr)_22px_58px_62px]"
                        }`}
                      >
                        <span>#</span>
                        <span className={hasZeroCardTeam ? "pl-[18px]" : ""}>球队</span>
                        <span className="text-center">场</span>
                        {teamStats.hasFouls && <span className="text-center">犯规</span>}
                        <span className="whitespace-nowrap text-center font-semibold text-[var(--m-brand-text)]">
                          黄(均/总)
                        </span>
                        <span className="whitespace-nowrap text-right font-semibold text-[var(--m-brand-text)]">
                          红(均/总)↑
                        </span>
                      </div>
                      <div className="divide-y divide-[var(--m-border-subtle)]">
                        {visibleTeams.map((t, idx) => {
                          const belowThreshold = t.played > 0 && !t.qualified;
                          const zeroCards = t.qualified && t.red === 0 && t.yellow === 0;
                          return (
                            <div
                              key={t.team}
                              className={`grid items-center gap-1 px-2.5 py-2 text-[11px] ${
                                teamStats.hasFouls
                                  ? "grid-cols-[18px_minmax(0,1fr)_20px_28px_54px_58px]"
                                  : "grid-cols-[18px_minmax(0,1fr)_22px_58px_62px]"
                              } ${belowThreshold || t.played === 0 ? "opacity-65" : ""}`}
                            >
                              <span
                                className={`font-mono text-[11px] font-medium ${
                                  t.qualified
                                    ? "text-[var(--m-fg-muted)]"
                                    : "text-[var(--m-fg-faint)]"
                                }`}
                              >
                                {t.qualified ? idx + 1 : "-"}
                              </span>
                              <div className="flex min-w-0 items-center gap-1">
                                {hasZeroCardTeam && (
                                  <span className="inline-flex w-3.5 shrink-0 items-center justify-center">
                                    {zeroCards && (
                                      <ShieldCheck
                                        className="h-3.5 w-3.5 text-[var(--m-brand-text)]"
                                        aria-label="零牌文明队"
                                      />
                                    )}
                                  </span>
                                )}
                                <span className="truncate font-semibold text-[var(--m-fg)]">
                                  {t.team}
                                </span>
                              </div>
                              <span className="text-center font-mono text-[var(--m-fg-muted)]">
                                {t.played}
                              </span>
                              {teamStats.hasFouls && (
                                <span className="text-center font-mono text-[var(--m-fg-muted)]">
                                  {t.played > 0 ? t.fouls : "-"}
                                </span>
                              )}
                              <span
                                className={`whitespace-nowrap text-center font-mono font-bold ${
                                  zeroCards
                                    ? "text-[var(--m-brand-text)]"
                                    : t.yellow > 0
                                    ? "text-[var(--m-amber-text)]"
                                    : "text-[var(--m-fg-muted)]"
                                }`}
                              >
                                {t.played > 0 ? (
                                  <>
                                    {t.yellowPerMatch.toFixed(1)}
                                    <span className="text-[9.5px] font-normal opacity-65">
                                      /{t.yellow}
                                    </span>
                                  </>
                                ) : (
                                  "-"
                                )}
                              </span>
                              <span
                                className={`whitespace-nowrap text-right font-mono font-bold ${
                                  zeroCards
                                    ? "text-[var(--m-brand-text)]"
                                    : t.red > 0
                                    ? "text-[var(--m-rose-text)]"
                                    : "text-[var(--m-fg-muted)]"
                                }`}
                              >
                                {t.played > 0 ? (
                                  <>
                                    {t.redPerMatch.toFixed(1)}
                                    <span className="text-[9.5px] font-normal opacity-65">
                                      /{t.red}
                                    </span>
                                  </>
                                ) : (
                                  "-"
                                )}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  <div className="border-t border-[var(--m-border-subtle)] bg-[var(--m-canvas)] px-3 py-1.5 text-[10px] text-[var(--m-fg-faint)]">
                    {teamSort === "attack" &&
                      (() => {
                        const hiddenCols = [
                          !teamStats.hasShots && "射偏/被扑",
                          !teamStats.hasCorners && "角球",
                        ].filter(Boolean);
                        return hiddenCols.length > 0
                          ? `按总进球降序 · 未录入${hiddenCols.join("、")}，对应零值列已隐藏`
                          : "按总进球降序 · 射门含主动进球与射偏/被扑（不含乌龙球）";
                      })()}
                    {teamSort === "defense" &&
                      (teamStats.minQualifiedMatches >= 2
                        ? `已赛 ≥ ${teamStats.minQualifiedMatches} 场入主榜，按场均失球升序（同均场次多优先）`
                        : "按场均失球升序排序 · 辅助评选金手套奖")}
                    {teamSort === "discipline" &&
                      (teamStats.minQualifiedMatches >= 2
                        ? `已赛 ≥ ${teamStats.minQualifiedMatches} 场入主榜，按场均红→黄升序（同均场次多优先）`
                        : "按场均红→黄→犯规升序，辅助评选道德风尚奖")}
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
                </>
              )}
            </div>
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
    </PhoneViewport>
  );
}

/** 复用移动端赛况比赛卡片（供淘汰赛轮次视图与循环赛轮次视图共用） */
function MobileStageMatchCard({
  match: m,
  disciplineName,
  onSelectMatch,
}: {
  match: MatchItem;
  disciplineName?: string;
  onSelectMatch: (m: MatchItem) => void;
}) {
  const rec = getMatchExecution(m.id);
  const finished = rec.state === "FINISHED";
  const toFinish = !finished && isMatchToFinish(rec);
  const lockedBye = m.status === "locked" || m.away === "轮空";
  const executable = isMatchExecutable(m);
  return (
    <button
      type="button"
      disabled={lockedBye}
      onClick={() => onSelectMatch(m)}
      className={`flex w-full flex-col gap-1.5 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-left ${
        lockedBye ? "opacity-70" : "active:bg-[var(--m-subtle)]"
      }`}
    >
      <div className="w-full truncate text-[10.5px] font-semibold text-[var(--m-brand-text)]">
        {formatMatchDisplayName(m, { disciplineName })}
      </div>

      <div className="flex w-full items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-semibold text-[var(--m-fg)]">
            <span className="truncate">{m.home}</span>
            <TeamSideBadge side="home" matchId={m.id} size="xs" />
            <span
              className={`shrink-0 font-mono text-[12.5px] ${
                toFinish ? "text-[var(--m-amber-text)]" : "text-[var(--m-brand-text)]"
              }`}
            >
              {finished || toFinish
                ? `${rec.homeScore ?? 0} : ${rec.awayScore ?? 0}${
                    finished && rec.penaltyHome !== undefined
                      ? ` (点${rec.penaltyHome}:${rec.penaltyAway})`
                      : ""
                  }`
                : "vs"}
            </span>
            <TeamSideBadge side="away" matchId={m.id} size="xs" />
            <span className="truncate">{m.away}</span>
          </div>
          <div className="truncate text-[10.5px] text-[var(--m-fg-muted)]">
            {lockedBye
              ? "首轮轮空自动晋级"
              : m.date
                ? `${m.date} ${m.time ?? ""} · ${m.venue ?? ""}`
                : "时间待排"}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {lockedBye ? (
            <span className="inline-flex min-w-[44px] items-center justify-center rounded-full bg-[var(--m-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--m-fg-muted)]">
              轮空
            </span>
          ) : finished ? (
            <span className="inline-flex min-w-[44px] items-center justify-center rounded-full bg-[var(--m-brand-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--m-brand-text)]">
              查看
            </span>
          ) : toFinish ? (
            <span className="inline-flex min-w-[44px] items-center justify-center rounded-full border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--m-amber-text)]">
              待完赛
            </span>
          ) : (
            <span
              className={`inline-flex min-w-[44px] items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                executable
                  ? "bg-[var(--m-amber-soft)] text-[var(--m-amber-text)]"
                  : "bg-[var(--m-subtle)] text-[var(--m-fg-muted)]"
              }`}
            >
              {executable ? "录入" : "待定"}
            </span>
          )}
          {!lockedBye && (
            <ChevronRight className="h-[18px] w-[18px] text-[var(--m-fg-faint)]" />
          )}
        </div>
      </div>
    </button>
  );
}

function groupMatchesByRound(
  matches: MatchItem[],
  defaultRound = "第 1 轮"
): { round: string; matches: MatchItem[] }[] {
  const groups: { round: string; matches: MatchItem[] }[] = [];
  matches.forEach((m) => {
    const key = m.round || defaultRound;
    let bucket = groups.find((g) => g.round === key);
    if (!bucket) {
      bucket = { round: key, matches: [] };
      groups.push(bucket);
    }
    bucket.matches.push(m);
  });
  return groups;
}

/** 按轮次分组渲染阶段赛程与赛果卡片（支持单行「组别下拉 + 轮次横滑」筛选与进行中圆点标记） */
function MobileRoundMatchGroups({
  matches,
  groupOptions,
  selectedGroup: controlledGroup,
  onSelectGroup,
  disciplineName,
  onSelectMatch,
  minRoundsForFilter = 4,
  minMatchesForFilter = 8,
  emptyText = "暂无已生成比赛场次",
}: {
  matches: MatchItem[];
  groupOptions?: string[];
  selectedGroup?: string;
  onSelectGroup?: (group: string) => void;
  disciplineName?: string;
  onSelectMatch: (m: MatchItem) => void;
  minRoundsForFilter?: number;
  minMatchesForFilter?: number;
  emptyText?: string;
}) {
  const [internalGroup, setInternalGroup] = React.useState<string>("all");
  const [selectedRound, setSelectedRound] = React.useState<string>("all");
  const [groupMenuOpen, setGroupMenuOpen] = React.useState(false);

  const hasGroups = (groupOptions?.length ?? 0) > 1;
  const activeGroupRaw = controlledGroup ?? internalGroup;
  const activeGroup =
    hasGroups && activeGroupRaw !== "all" && groupOptions?.includes(activeGroupRaw)
      ? activeGroupRaw
      : "all";

  const handleGroupChange = (nextGroup: string) => {
    if (onSelectGroup) {
      onSelectGroup(nextGroup);
    } else {
      setInternalGroup(nextGroup);
    }
    setSelectedRound("all");
    setGroupMenuOpen(false);
  };

  const groupFilteredMatches = React.useMemo(() => {
    if (!hasGroups || activeGroup === "all") return matches;
    return matches.filter((m) => (m.group ?? "A 组") === activeGroup);
  }, [matches, hasGroups, activeGroup]);

  const roundBuckets = React.useMemo(
    () => groupMatchesByRound(groupFilteredMatches),
    [groupFilteredMatches]
  );

  const activeRound =
    selectedRound !== "all" && roundBuckets.some((r) => r.round === selectedRound)
      ? selectedRound
      : "all";

  const currentRoundLabel = React.useMemo(
    () =>
      roundBuckets.find((grp) =>
        grp.matches.some(
          (m) => m.status !== "locked" && getMatchExecution(m.id).state !== "FINISHED"
        )
      )?.round,
    [roundBuckets]
  );

  const showRoundPills =
    roundBuckets.length >= minRoundsForFilter &&
    matches.length >= minMatchesForFilter;
  const showFilterBar = hasGroups || showRoundPills;

  const visibleBuckets =
    activeRound === "all"
      ? roundBuckets
      : roundBuckets.filter((grp) => grp.round === activeRound);

  if (matches.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--m-border)] bg-[var(--m-surface)] px-4 py-8 text-center text-[11.5px] text-[var(--m-fg-muted)]">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {showFilterBar && (
        <div className="relative flex items-center gap-1.5">
          {hasGroups && groupOptions && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setGroupMenuOpen((v) => !v)}
                className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                  activeGroup !== "all"
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg)]"
                }`}
              >
                <span>{activeGroup === "all" ? "全部组" : activeGroup}</span>
                <ChevronDown className="h-3 w-3 opacity-75" />
              </button>

              {groupMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setGroupMenuOpen(false)}
                  />
                  <div className="absolute left-0 top-8 z-30 min-w-[116px] overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-elevated)] p-1 shadow-lg">
                    {["all", ...groupOptions].map((opt) => {
                      const selected = opt === activeGroup;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleGroupChange(opt)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] ${
                            selected
                              ? "bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                              : "text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                          }`}
                        >
                          <span>{opt === "all" ? "全部组" : opt}</span>
                          {selected && <Check className="h-3 w-3 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {hasGroups && showRoundPills && (
            <span className="h-3.5 w-px shrink-0 bg-[var(--m-border)]" />
          )}

          {showRoundPills && (
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setSelectedRound("all")}
                className={`inline-flex h-7 shrink-0 items-center rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                  activeRound === "all"
                    ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                    : "border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg-muted)]"
                }`}
              >
                全部
              </button>
              {roundBuckets.map((grp) => {
                const selected = activeRound === grp.round;
                const isOngoing = grp.round === currentRoundLabel;
                return (
                  <button
                    key={grp.round}
                    type="button"
                    onClick={() => setSelectedRound(grp.round)}
                    className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                      selected
                        ? "border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] font-semibold text-[var(--m-brand-text)]"
                        : "border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-fg-muted)]"
                    }`}
                  >
                    <span>{grp.round}</span>
                    {isOngoing && (
                      <span
                        title="当前进行轮"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--m-brand-text)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        {visibleBuckets.map((grp) => {
          const doneCount = grp.matches.filter(
            (m) => getMatchExecution(m.id).state === "FINISHED"
          ).length;
          return (
            <div key={grp.round} className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5 text-[11px]">
                <span className="font-semibold text-[var(--m-fg)]">
                  {hasGroups && activeGroup !== "all"
                    ? `${activeGroup} · ${grp.round}`
                    : grp.round}
                </span>
                <span className="font-mono text-[10px] text-[var(--m-fg-muted)]">
                  {doneCount}/{grp.matches.length} 完赛
                </span>
              </div>
              <div className="space-y-2">
                {grp.matches.map((m) => (
                  <MobileStageMatchCard
                    key={m.id}
                    match={m}
                    disciplineName={disciplineName}
                    onSelectMatch={onSelectMatch}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 复用对阵树图与轮次视图（供 DataFoundationScreen 与 F-02D 对阵图二级页共用） */
function KnockoutBracketBrowser({
  disciplineName,
  knockoutStages,
  activeKnockoutStage,
  bracketStageId,
  setBracketStageId,
  bracketView,
  setBracketView,
  drawnStages,
  activeKnockoutMatches,
  onSelectMatch,
  hideStagePills = false,
}: {
  disciplineName?: string;
  knockoutStages: (typeof stages)[number][];
  activeKnockoutStage: (typeof stages)[number] | undefined;
  bracketStageId: string;
  setBracketStageId: (id: string) => void;
  bracketView: "tree" | "list";
  setBracketView: (v: "tree" | "list") => void;
  drawnStages: Set<string>;
  activeKnockoutMatches: MatchItem[];
  onSelectMatch: (m: MatchItem) => void;
  hideStagePills?: boolean;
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
        {hideStagePills ? (
          <div className="text-[12px] font-semibold text-[var(--m-fg)]">
            {activeKnockoutStage?.name ?? "淘汰赛"}赛况
          </div>
        ) : (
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
        )}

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
          {(() => {
            const listPodium = computeKnockoutPodiumSlots(activeKnockoutMatches);
            if (listPodium.length === 0) return null;
            return (
              <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-2.5">
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[var(--m-fg)]">
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="h-3.5 w-3.5 text-[var(--m-amber-text)]" />
                    最终名次落位
                  </span>
                  {(() => {
                    const settledCount = listPodium.filter((s) => s.settled).length;
                    const allSettled = settledCount === listPodium.length;
                    return (
                      <span
                        className={`text-[10px] font-medium ${
                          allSettled
                            ? "text-[var(--m-brand-text)]"
                            : "text-[var(--m-fg-muted)]"
                        }`}
                      >
                        {allSettled ? "已全部决出" : `已决出 ${settledCount}/${listPodium.length}`}
                      </span>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {listPodium.map((slot) => (
                    <div
                      key={slot.key}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                        slot.settled
                          ? slot.key === "champion"
                            ? "border-[var(--m-amber-border)] bg-[var(--m-amber-soft)]"
                            : "border-[var(--m-border)] bg-[var(--m-canvas)]"
                          : "border-dashed border-[var(--m-border)] bg-[var(--m-canvas)] opacity-80"
                      }`}
                    >
                      <div className="text-[9.5px] font-medium text-[var(--m-fg-muted)]">
                        {slot.rankLabel}
                      </div>
                      <div className="mt-0.5 truncate font-bold text-[var(--m-fg)]">
                        {slot.settled ? (
                          slot.teams.join(" / ")
                        ) : (
                          <span className="font-normal text-[var(--m-fg-faint)]">
                            {slot.placeholder}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          <MobileRoundMatchGroups
            key={activeKnockoutStage?.id ?? "ko"}
            matches={activeKnockoutMatches}
            disciplineName={disciplineName}
            onSelectMatch={onSelectMatch}
            minRoundsForFilter={4}
            minMatchesForFilter={12}
            emptyText="本阶段暂未生成对阵场次"
          />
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
          disciplineName={discipline.name}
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
