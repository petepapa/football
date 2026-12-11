import * as React from "react";
import { useNavigate } from "react-router-dom";
import { GitBranch, Layers, Trophy } from "lucide-react";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { type Entry, type MatchItem } from "@/lib/data";
import {
  getMatchExecution,
  getMatchWinnerLoser,
  isPlaceholderTeamName,
} from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { PlaceholderCrest, TeamCrest } from "./TeamCrest";

const CARD_W = 224;
const CARD_H = 94;
const COL_GAP = 56;
const ROW_GAP = 26;

function BracketMatchNode({
  match,
  entries,
  x,
  y,
  isFinal,
}: {
  match: MatchItem;
  entries: Entry[];
  x: number;
  y: number;
  isFinal: boolean;
}) {
  const navigate = useNavigate();
  const exec = getMatchExecution(match.id);
  const finished = exec.state === "FINISHED" && match.status !== "locked";
  const isBye = match.status === "locked";
  const { winner } = finished ? getMatchWinnerLoser(match, exec) : {};

  const homeEntry = entries.find(
    (e) => e.disciplineId === match.disciplineId && e.shortName === match.home
  );
  const awayEntry = entries.find(
    (e) => e.disciplineId === match.disciplineId && e.shortName === match.away
  );

  return (
    <button
      type="button"
      onClick={() => navigate(`/football/portal/matches/${match.id}`)}
      style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
      className={cn(
        "absolute flex flex-col justify-between rounded-xl border bg-[#FFFFFF] px-3 py-2 text-left shadow-[0_3px_12px_-4px_rgba(15,23,42,0.1)] transition-all hover:z-10 hover:border-[#009944] hover:shadow-[0_10px_24px_-8px_rgba(0,153,68,0.22)]",
        isFinal
          ? "border-[#F59E0B] ring-2 ring-[#F59E0B]/20"
          : "border-[#DCE6E0]",
        isBye && "border-dashed bg-[#F8FAFC]"
      )}
    >
      <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-[#64748B]">
        <span className="flex items-center gap-1 truncate">
          {isFinal && <Trophy className="h-3 w-3 text-[#F59E0B]" />}
          {match.round} · 场{match.code}
        </span>
        <span className="shrink-0 font-mono tabular-nums">
          {isBye
            ? "轮空"
            : finished
              ? "已完赛"
              : match.date
                ? `${match.date} ${match.time ?? ""}`
                : "待排期"}
        </span>
      </div>

      {([
        {
          side: "home" as const,
          team: match.home,
          entry: homeEntry,
          score: exec.homeScore,
          won: finished && winner === match.home,
        },
        {
          side: "away" as const,
          team: match.away,
          entry: awayEntry,
          score: exec.awayScore,
          won: finished && winner === match.away,
        },
      ]).map((row, idx) => {
        const placeholder = isPlaceholderTeamName(row.team);
        return (
          <div
            key={row.side}
            className={cn(
              "flex items-center justify-between gap-1.5 rounded-lg px-1.5 py-0.5 text-[12px]",
              idx === 0 ? "mt-1" : "mt-0.5",
              row.won && "bg-[#ECFDF5] font-extrabold text-[#047857]",
              placeholder && "text-[#64748B]"
            )}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {placeholder ? (
                <PlaceholderCrest label={row.team} size="xs" className="h-5 w-5" />
              ) : (
                <TeamCrest
                  shortName={row.team}
                  grade={row.entry?.grade}
                  seed={row.entry?.seed}
                  size="xs"
                  className="h-5 w-5"
                />
              )}
              {!placeholder && !isBye && <TeamSideBadge side={row.side} matchId={match.id} size="xs" />}
              <span className="truncate font-bold">{row.team}</span>
            </span>
            {finished ? (
              <span className="shrink-0 font-mono text-[13px] font-black tabular-nums">
                {row.score ?? 0}
              </span>
            ) : row.entry?.seed && !placeholder ? (
              <span className="shrink-0 rounded bg-[#FEF3C7] px-1 text-[9px] font-bold text-[#92400E]">
                种子
              </span>
            ) : null}
          </div>
        );
      })}
    </button>
  );
}

export function PortalBracketTree({
  matches,
  entries,
}: {
  matches: MatchItem[];
  entries: Entry[];
}) {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = React.useState<"auto" | "tree" | "rounds">("auto");

  const columns = React.useMemo(() => {
    const cols: { key: string; title: string; cards: MatchItem[] }[] = [];
    matches.forEach((m) => {
      const isFinal = m.round === "决赛" || m.round === "季军赛";
      const key = isFinal ? "final" : m.round;
      let col = cols.find((c) => c.key === key);
      if (!col) {
        col = { key, title: isFinal ? "决赛 / 季军赛" : m.round, cards: [] };
        cols.push(col);
      }
      col.cards.push(m);
    });
    return cols;
  }, [matches]);

  const layout = React.useMemo(() => {
    const maxRows = Math.max(1, ...columns.map((c) => c.cards.length));
    const canvasH = maxRows * CARD_H + (maxRows - 1) * ROW_GAP;
    const canvasW = columns.length * CARD_W + Math.max(0, columns.length - 1) * COL_GAP;
    const positions = new Map<string, { x: number; y: number }>();

    columns.forEach((col, ci) => {
      const height = col.cards.length * CARD_H + (col.cards.length - 1) * ROW_GAP;
      const start = (canvasH - height) / 2;
      col.cards.forEach((m, i) => {
        positions.set(m.id, { x: ci * (CARD_W + COL_GAP), y: start + i * (CARD_H + ROW_GAP) });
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
          if (fp) positions.set(m.id, { x: pos.x, y: fp.y + CARD_H + ROW_GAP });
          return;
        }
        const sources = [m.home, m.away].map(sourceOf).filter(Boolean) as MatchItem[];
        if (sources.length !== 2) return;
        const centers = sources.map((s) => (positions.get(s.id)?.y ?? 0) + CARD_H / 2);
        positions.set(m.id, { x: pos.x, y: (centers[0] + centers[1]) / 2 - CARD_H / 2 });
      });
    });

    const links: { d: string; kind: "win" | "lose"; decided: boolean }[] = [];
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
        const decided = getMatchExecution(src.id).state === "FINISHED";
        links.push({
          d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`,
          kind: label.includes("胜") ? "win" : "lose",
          decided,
        });
      });
    });

    const actualCanvasH = Math.max(
      canvasH,
      ...Array.from(positions.values()).map((p) => p.y + CARD_H + 8)
    );
    return { canvasH: actualCanvasH, canvasW, positions, links };
  }, [columns, matches]);

  const showTreeOnMobile = viewMode === "tree";
  const showRoundsOnDesktop = viewMode === "rounds";

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-[11.5px] font-semibold text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded bg-[#009944]" />
            胜者晋级线
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#F59E0B]" />
            季军赛路径
          </span>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--bp-line-strong)] bg-[#F2F8F4] p-0.5 text-[11.5px]">
          <button
            type="button"
            onClick={() => setViewMode("tree")}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold transition-colors",
              viewMode === "tree" || viewMode === "auto"
                ? "bg-[#009944] text-white"
                : "text-[#334155]"
            )}
          >
            <GitBranch className="h-3.5 w-3.5" />
            晋级树
          </button>
          <button
            type="button"
            onClick={() => setViewMode("rounds")}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold transition-colors",
              viewMode === "rounds" ? "bg-[#009944] text-white" : "text-[#334155]"
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            轮次列表
          </button>
        </div>
      </div>

      {/* 横向晋级树 */}
      <div
        className={cn(
          "bp-bracket-canvas overflow-x-auto rounded-2xl border border-[var(--bp-line)] p-4 sm:p-5",
          showTreeOnMobile ? "block" : showRoundsOnDesktop ? "hidden" : "hidden sm:block"
        )}
      >
        <div
          className="mb-3.5 grid gap-0"
          style={{
            width: layout.canvasW,
            gridTemplateColumns: columns.map(() => `${CARD_W}px`).join(" "),
            columnGap: `${COL_GAP}px`,
          }}
        >
          {columns.map((c) => (
            <div
              key={c.key}
              className="flex items-center justify-between rounded-lg border border-[#D1E7DA] bg-[#ECFDF5] px-3 py-1.5 text-[11.5px] font-bold text-[#047857]"
            >
              <span>{c.title}</span>
              <span className="font-mono text-[10.5px] opacity-80">{c.cards.length} 场</span>
            </div>
          ))}
        </div>

        <div className="relative" style={{ width: layout.canvasW, height: layout.canvasH }}>
          <svg
            width={layout.canvasW}
            height={layout.canvasH}
            className="pointer-events-none absolute inset-0"
          >
            {layout.links.map((lk, idx) => (
              <path
                key={idx}
                d={lk.d}
                fill="none"
                stroke={
                  lk.kind === "lose"
                    ? "#F59E0B"
                    : lk.decided
                      ? "#009944"
                      : "#CBD5E1"
                }
                strokeWidth={lk.decided ? 2.2 : 1.5}
                strokeDasharray={lk.kind === "lose" ? "4 4" : undefined}
              />
            ))}
          </svg>

          {matches.map((m) => {
            const pos = layout.positions.get(m.id);
            if (!pos) return null;
            return (
              <BracketMatchNode
                key={m.id}
                match={m}
                entries={entries}
                x={pos.x}
                y={pos.y}
                isFinal={m.round === "决赛"}
              />
            );
          })}
        </div>
      </div>

      {/* 移动端默认轮次卡片视图 */}
      <div
        className={cn(
          "space-y-4",
          showRoundsOnDesktop ? "block" : showTreeOnMobile ? "hidden" : "block sm:hidden"
        )}
      >
        {columns.map((col) => (
          <div key={col.key} className="space-y-2">
            <div className="flex items-center justify-between rounded-lg border border-[#D1E7DA] bg-[#ECFDF5] px-3 py-1.5 text-[#047857]">
              <span className="text-[12.5px] font-bold">{col.title}</span>
              <span className="text-[11px] font-semibold opacity-80">{col.cards.length} 场</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {col.cards.map((m) => {
                const exec = getMatchExecution(m.id);
                const finished = exec.state === "FINISHED" && m.status !== "locked";
                const isBye = m.status === "locked";
                const { winner } = finished ? getMatchWinnerLoser(m, exec) : {};
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => navigate(`/football/portal/matches/${m.id}`)}
                    className="bp-card flex items-center justify-between gap-3 px-3.5 py-2.5 text-left"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[10.5px] font-semibold text-[#64748B]">
                        {m.round ? `${m.round} · ` : ""}场{m.code} ·{" "}
                        {isBye ? "轮空" : m.date ? `${m.date} ${m.time ?? ""}` : "待排期"}
                      </div>
                      <div className="flex items-center gap-2 text-[13.5px]">
                        <span
                          className={cn(
                            "truncate font-extrabold",
                            winner === m.home ? "text-[#047857]" : "text-[#0F172A]"
                          )}
                        >
                          {m.home}
                        </span>
                        <span className="text-[11px] font-bold text-[#94A3B8]">VS</span>
                        <span
                          className={cn(
                            "truncate font-extrabold",
                            winner === m.away ? "text-[#047857]" : "text-[#0F172A]"
                          )}
                        >
                          {m.away}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 rounded-lg border border-[#D1E7DA] bg-[#F2F8F4] px-2.5 py-1 font-mono text-[13px] font-black tabular-nums text-[#0F172A]">
                      {isBye
                        ? "晋级"
                        : finished
                          ? `${exec.homeScore ?? 0}:${exec.awayScore ?? 0}`
                          : "—"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
