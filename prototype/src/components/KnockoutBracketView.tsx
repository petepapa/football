import * as React from "react";
import { Trophy } from "lucide-react";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { matches as initialMatches, type MatchItem } from "@/lib/data";
import {
  computeKnockoutPodiumSlots,
  getMatchExecution,
  getMatchWinnerLoser,
  isMatchExecutable,
  isPlaceholderTeamName,
} from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";

const CARD_W = 208;
const CARD_H = 78;
const COL_GAP = 54;
const ROW_GAP = 22;
const PODIUM_W = 192;
const PODIUM_H = 56;
const PODIUM_GAP = 10;

const initialMatchById = new Map(initialMatches.map((m) => [m.id, m]));

export interface KnockoutBracketViewProps {
  matches: MatchItem[];
  onSelectMatch?: (match: MatchItem) => void;
}

/**
 * PC 端只读淘汰赛 SVG 对阵晋级图（含轮次列、胜/负正交连线与最右侧最终名次列）
 * 结构连线优先依据 initialMatches 的原始占位槽位推算，确保赛果落位后连线与居中对齐依然稳定。
 */
export function KnockoutBracketView({ matches, onSelectMatch }: KnockoutBracketViewProps) {
  const columns = React.useMemo(() => {
    const cols: { key: string; title: string; cards: MatchItem[] }[] = [];
    matches.forEach((m) => {
      const isFinal = m.round === "决赛" || m.round === "季军赛";
      const key = isFinal ? "final" : m.round;
      let group = cols.find((g) => g.key === key);
      if (!group) {
        group = { key, title: isFinal ? "决赛 / 季军赛" : m.round, cards: [] };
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
    const baseMatchesW = columns.length * CARD_W + Math.max(0, columns.length - 1) * COL_GAP;
    const hasPodium = podiumSlots.length > 0;
    const podiumX = columns.length * (CARD_W + COL_GAP);
    const canvasW = hasPodium ? podiumX + PODIUM_W : baseMatchesW;
    const positions = new Map<string, { x: number; y: number }>();

    columns.forEach((col, ci) => {
      const height = col.cards.length * CARD_H + (col.cards.length - 1) * ROW_GAP;
      const start = (baseH - height) / 2;
      col.cards.forEach((m, i) => {
        positions.set(m.id, { x: ci * (CARD_W + COL_GAP), y: start + i * (CARD_H + ROW_GAP) });
      });
    });

    const byCode = new Map(matches.map((m) => [m.code, m]));
    const sourceOf = (label: string) => {
      const hit = /^场([0-9]+)(胜者|负者)$/.exec(label);
      return hit ? byCode.get(hit[1]) : undefined;
    };
    const structuralLabelsOf = (m: MatchItem): [string, string] => {
      const orig = initialMatchById.get(m.id);
      return orig ? [orig.home, orig.away] : [m.home, m.away];
    };

    columns.forEach((col, ci) => {
      if (ci === 0) return;
      const finalMatch = col.cards.find((m) => m.round === "决赛");
      col.cards.forEach((m) => {
        const pos = positions.get(m.id);
        if (!pos) return;
        if (m.round === "季军赛" && finalMatch) {
          const fp = positions.get(finalMatch.id);
          if (fp) positions.set(m.id, { x: pos.x, y: fp.y + CARD_H + ROW_GAP });
          return;
        }
        const sources = structuralLabelsOf(m).map(sourceOf).filter(Boolean) as MatchItem[];
        if (sources.length === 2) {
          const centers = sources.map((s) => (positions.get(s.id)?.y ?? 0) + CARD_H / 2);
          positions.set(m.id, { x: pos.x, y: (centers[0] + centers[1]) / 2 - CARD_H / 2 });
        } else if (sources.length === 1) {
          const sy = positions.get(sources[0].id)?.y;
          if (sy !== undefined) positions.set(m.id, { x: pos.x, y: sy });
        }
      });
    });

    const links: { d: string; kind: "win" | "lose" }[] = [];
    matches.forEach((m) => {
      const dst = positions.get(m.id);
      if (!dst) return;
      structuralLabelsOf(m).forEach((label) => {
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

      const minThirdY = runnerUpY + PODIUM_H + PODIUM_GAP + 6;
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
      ...Array.from(positions.values()).map((p) => p.y + CARD_H + 8),
      ...Array.from(podiumPositions.values()).map((p) => p.y + PODIUM_H + 8)
    );

    return { canvasH, canvasW, positions, podiumPositions, podiumX, hasPodium, links };
  }, [columns, matches, podiumSlots]);

  if (matches.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-10 text-center text-[12px] text-muted-foreground">
        本阶段暂未生成淘汰赛对阵
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border bg-muted/15 p-4">
        <div className="mx-auto" style={{ width: layout.canvasW }}>
          <div className="relative mb-3" style={{ height: 22 }}>
            {columns.map((col, ci) => (
              <div
                key={col.key}
                className="absolute truncate text-center text-[11.5px] font-semibold text-muted-foreground"
                style={{ left: ci * (CARD_W + COL_GAP), width: CARD_W }}
              >
                {col.title}
              </div>
            ))}
            {layout.hasPodium && (
              <div
                className="absolute truncate text-center text-[11.5px] font-semibold text-amber-600 dark:text-amber-400"
                style={{ left: layout.podiumX, width: PODIUM_W }}
              >
                最终名次
              </div>
            )}
          </div>

          <div className="relative" style={{ height: layout.canvasH, width: layout.canvasW }}>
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
                  className={
                    link.kind === "win"
                      ? "stroke-primary/55"
                      : "stroke-amber-600/75 dark:stroke-amber-400/75"
                  }
                  strokeWidth={1.6}
                  strokeDasharray={link.kind === "lose" ? "4 3" : undefined}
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
                const done = rec.state === "FINISHED";
                const lockedBye = m.status === "locked" || m.away === "轮空";
                const executable = isMatchExecutable(m);
                const clickable = Boolean(onSelectMatch && !lockedBye && (done || executable));
                const { winner } = done ? getMatchWinnerLoser(m, rec) : {};
                const isFinalCol = ci === columns.length - 1;
                const hs = rec.homeScore ?? 0;
                const as = rec.awayScore ?? 0;

                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && onSelectMatch?.(m)}
                    style={{ left: pos.x, top: pos.y, width: CARD_W, height: CARD_H }}
                    className={cn(
                      "absolute flex flex-col justify-between rounded-lg border bg-card px-2.5 py-[7px] text-left shadow-sm transition-all",
                      lockedBye && "border-dashed opacity-75",
                      !lockedBye && isFinalCol && "border-primary/40",
                      clickable ? "cursor-pointer hover:z-10 hover:border-primary/60 hover:shadow-md" : "cursor-default"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground">
                      <span className="truncate font-mono">
                        场{m.code}
                        {m.round === "季军赛" ? " · 季军赛" : m.venue ? ` · ${m.venue}` : ""}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {lockedBye
                          ? "轮空"
                          : done && rec.penaltyHome !== undefined
                            ? `点 ${rec.penaltyHome}:${rec.penaltyAway}`
                            : m.date
                              ? `${m.date} ${m.time ?? ""}`.trim()
                              : "待排期"}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      {[
                        { side: "home" as const, name: m.home, score: hs },
                        { side: "away" as const, name: m.away, score: as },
                      ].map((row, idx) => {
                        const isWinner = done && winner === row.name;
                        const isPending = isPlaceholderTeamName(row.name);
                        return (
                          <React.Fragment key={row.side}>
                            {idx === 1 && <div className="my-[2px] h-px bg-border/60" />}
                            <div
                              className={cn(
                                "flex items-center justify-between gap-1.5 text-[12px] leading-tight",
                                isWinner
                                  ? "font-bold text-primary"
                                  : isPending
                                    ? "text-muted-foreground"
                                    : "font-medium text-foreground"
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                {row.name !== "轮空" && (
                                  <TeamSideBadge side={row.side} matchId={m.id} size="xs" />
                                )}
                                <span className="truncate">{row.name}</span>
                              </span>
                              {done && !lockedBye && (
                                <span
                                  className={cn(
                                    "shrink-0 font-mono text-[12px]",
                                    isWinner ? "font-bold text-primary" : "text-muted-foreground"
                                  )}
                                >
                                  {row.score}
                                </span>
                              )}
                            </div>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </button>
                );
              })
            )}

            {layout.hasPodium &&
              podiumSlots.map((slot) => {
                const pos = layout.podiumPositions.get(slot.key);
                if (!pos) return null;
                const isChamp = slot.key === "champion";
                return (
                  <div
                    key={slot.key}
                    style={{ left: pos.x, top: pos.y, width: PODIUM_W, height: PODIUM_H }}
                    className={cn(
                      "absolute flex flex-col justify-center rounded-lg border px-3 py-1.5 shadow-sm",
                      slot.settled
                        ? isChamp
                          ? "border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/15"
                          : slot.key === "runnerUp"
                            ? "border-primary/40 bg-primary/5"
                            : "bg-card"
                        : "border-dashed bg-muted/20 opacity-85"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-semibold",
                          isChamp
                            ? "text-amber-700 dark:text-amber-300"
                            : slot.settled
                              ? "text-primary"
                              : "text-muted-foreground"
                        )}
                      >
                        {isChamp && <Trophy className="h-3 w-3 shrink-0" />}
                        {slot.rankLabel}
                      </span>
                      {slot.settled && slot.scoreHint ? (
                        <span className="truncate text-[9.5px] text-muted-foreground">
                          {slot.scoreHint}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-0.5 truncate text-[13px] font-bold text-foreground">
                      {slot.settled ? (
                        slot.teams.join(" / ")
                      ) : (
                        <span className="text-[11.5px] font-normal text-muted-foreground">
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

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded bg-primary/60" />
            晋级线路
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 border-t border-dashed border-amber-600 dark:border-amber-400" />
            季军赛 / 负者线路
          </span>
        </div>
        <span>点击已落位或已完赛场次可查看战报 / 录分</span>
      </div>
    </div>
  );
}
