import * as React from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { disciplines, matches, stages, type MatchItem } from "@/lib/data";
import { useDrawState } from "@/lib/drawStore";
import { cn } from "@/lib/utils";

const CARD_W = 196;
const CARD_H = 74;
const COL_GAP = 56;
const ROW_GAP = 24;

const seedSet = ["四9", "四4", "四1", "五7", "五1", "五5", "六6", "六3", "六5"];

const isPendingSlot = (team: string) =>
  team.includes("胜") || team.includes("负") || team === "轮空" || team.includes("签位");

function MatchCard({
  m,
  x,
  y,
  isFinalCol,
}: {
  m: MatchItem;
  x: number;
  y: number;
  isFinalCol: boolean;
}) {
  return (
    <div
      className={cn(
        "absolute rounded-lg border bg-card px-2.5 py-[7px] shadow-sm transition-shadow hover:z-10 hover:shadow-md",
        isFinalCol && "border-primary/40"
      )}
      style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
    >
      <div className="mb-1 flex items-center justify-between gap-1 text-[9.5px] text-muted-foreground">
        <span className="truncate">第 {m.code} 场{m.venue ? ` · ${m.venue}` : ""}</span>
        <span className="shrink-0 tabular-nums">{m.date ? `${m.date} ${m.time}` : "待排期"}</span>
      </div>
      {[m.home, m.away].map((team, idx) => (
        <React.Fragment key={idx}>
          {idx === 1 && <div className="my-[3px] h-px bg-border" />}
          <div
            className={cn(
              "flex items-center justify-between gap-1 rounded px-1 text-[11.5px]",
              seedSet.includes(team) &&
                "bg-amber-50 font-medium text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
              isPendingSlot(team) && "text-muted-foreground"
            )}
          >
            <span className="truncate">{team}</span>
            {isPendingSlot(team) && (
              <span className="shrink-0 text-[9px] text-primary/70">
                {team.includes("签位") ? "待抽签" : "晋级位"}
              </span>
            )}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

function TeamCrest({ name }: { name: string }) {
  const no = name.match(/\d+/)?.[0] ?? name.slice(0, 1);
  return (
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-[9.5px] font-semibold text-primary">
      {no}
    </span>
  );
}

export function BracketPage() {
  const navigate = useNavigate();
  const { disciplineId: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const [disciplineId, setDisciplineId] = React.useState(paramId ?? "d2");

  const discipline = disciplines.find((d) => d.id === disciplineId);
  const { assignments, drawnStages } = useDrawState();
  const list = matches
    .filter((m) => m.disciplineId === disciplineId)
    .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }));
  const stageList = stages
    .filter((s) => s.disciplineId === disciplineId)
    .sort((a, b) => a.seq - b.seq);

  const [activeStageId, setActiveStageId] = React.useState(
    () => searchParams.get("stage") ?? ""
  );
  const activeStage =
    stageList.find((s) => s.id === activeStageId) ??
    [...stageList].reverse().find((s) => s.status !== "待生成") ??
    stageList[0];

  const activeMatches = activeStage ? list.filter((m) => m.stageId === activeStage.id) : [];
  const isKnockout = activeStage?.format === "淘汰赛";
  const roundOrder = Array.from(new Set(activeMatches.map((m) => m.round)));
  // 每个阶段单独成图：列 = 该阶段内的轮次
  const columns: { key: string; title: string; cards: MatchItem[] }[] = [];
  activeMatches.forEach((m) => {
    const isFinal = m.round === "决赛" || m.round === "季军赛";
    const key = isFinal ? "final" : m.round;
    let group = columns.find((g) => g.key === key);
    if (!group) {
      group = { key, title: isFinal ? "决赛 / 季军赛" : m.round, cards: [] };
      columns.push(group);
    }
    group.cards.push(m);
  });

  // 单个轮次且与阶段同名时，列标题与分栏重复，不再显示
  const showColumnHeaders = !(columns.length === 1 && columns[0].title === activeStage?.name);

  const layout = (() => {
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

    // 让后续轮次的对阵对齐到其来源两场的中间，季军赛固定在决赛下方
    const byCode = new Map(activeMatches.map((m) => [m.code, m]));
    const sourceOf = (label: string) => {
      const hit = /^(胜|负)\s*([A-Za-z0-9]+)$/.exec(label);
      return hit ? byCode.get(hit[2]) : undefined;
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

    const links: { d: string; kind: "win" | "lose" }[] = [];
    activeMatches.forEach((m) => {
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
          kind: label.startsWith("胜") ? "win" : "lose",
        });
      });
    });

    return { canvasH, canvasW, positions, links };
  })();

  return (
    <div className="grid gap-5 [&>*]:min-w-0">
      <Card className="surface">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={disciplineId}
              onChange={(e) => {
                setDisciplineId(e.target.value);
                setActiveStageId("");
                navigate(`/bracket/${e.target.value}`);
              }}
              className="w-[210px]"
            >
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Badge variant="secondary">{list.filter((m) => m.away !== "轮空").length} 场</Badge>
            {isKnockout && (
              <div className="ml-2 hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-primary/30 bg-accent" />
                  种子队
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-0.5 w-4 rounded bg-primary/50" />
                  晋级线路
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-0.5 w-4 rounded border-t border-dashed border-amber-600" />
                  季军赛线路
                </span>
              </div>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate(`/stages/${disciplineId}`)}>
            返回阶段与编排
          </Button>
        </CardContent>
      </Card>

      {stageList.length === 0 ? (
        <Card className="surface">
          <CardContent className="grid place-items-center gap-2 py-16 text-center">
            <Trophy className="h-5 w-5 text-muted-foreground" />
            <div className="text-[12.5px] text-muted-foreground">
              该设项尚未生成对阵，请先在「阶段与编排」中生成。
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate(`/stages/${disciplineId}`)}>
              返回阶段与编排
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="surface">
          <CardHeader className="gap-0 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-start gap-6 border-b">
                {stageList.map((s) => {
                  const activeTab = s.id === activeStage?.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => {
                        setActiveStageId(s.id);
                        navigate(`/bracket/${disciplineId}?stage=${s.id}`, { replace: true });
                      }}
                      aria-pressed={activeTab}
                      className={cn(
                        "relative -mb-px flex items-start gap-2.5 pb-2.5 text-left transition-colors",
                        activeTab ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "text-[22px] font-semibold leading-none tabular-nums",
                          activeTab ? "text-primary" : "text-muted-foreground/50"
                        )}
                      >
                        {s.seq}
                      </span>
                      <span className="grid gap-0.5 pt-0.5">
                        <span className={cn("text-[13px]", activeTab && "font-medium")}>{s.name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {s.format} · {s.matches} 场
                          {s.status === "待生成"
                            ? " · 待生成"
                            : s.status === "待抽签" && !drawnStages.has(s.id)
                              ? " · 待抽签"
                              : ""}
                        </span>
                      </span>
                      {activeTab && (
                        <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-muted-foreground">
                {activeStage?.scope}
                {activeStage?.advance ? ` · 晋级去向：${activeStage.advance}` : " · 产生奖项"}
              </span>
            </div>
          </CardHeader>

          {activeMatches.length === 0 ? (
            <CardContent className="py-16 text-center text-[12.5px] text-muted-foreground">
              该阶段尚未生成比赛。
            </CardContent>
          ) : isKnockout ? (
            <CardContent className="overflow-x-auto px-5 pb-6 pt-2">
              <div style={{ width: layout.canvasW }}>
                {showColumnHeaders && (
                  <div className="relative mb-3" style={{ height: 26 }}>
                    {columns.map((col, ci) => (
                      <div
                        key={col.key}
                        className="absolute text-center"
                        style={{ left: ci * (CARD_W + COL_GAP), width: CARD_W }}
                      >
                        <div className="text-[11.5px] font-medium">{col.title}</div>
                        <div className="text-[10px] text-muted-foreground">{col.cards.length} 场</div>
                      </div>
                    ))}
                  </div>
                )}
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
                        stroke={link.kind === "win" ? "hsl(var(--primary))" : "#d97706"}
                        strokeOpacity={link.kind === "win" ? 0.45 : 0.6}
                        strokeWidth={1.4}
                        strokeDasharray={link.kind === "lose" ? "4 4" : undefined}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                  </svg>
                  {columns.map((col, ci) =>
                    col.cards.map((m) => {
                      const p = layout.positions.get(m.id);
                      if (!p) return null;
                      return (
                        <MatchCard
                          key={m.id}
                          m={m}
                          x={p.x}
                          y={p.y}
                          isFinalCol={ci === columns.length - 1}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            </CardContent>
          ) : (
            <CardContent className="p-0">
              {roundOrder.map((round) => {
                const roundMatches = activeMatches.filter((m) => m.round === round);
                return (
                  <div key={round}>
                    <div className="flex items-center justify-between border-y bg-muted/40 px-5 py-2 text-[11px]">
                      <span className="font-medium">{round}</span>
                      <span className="text-muted-foreground">{roundMatches.length} 场</span>
                    </div>
                    <div className="divide-y">
                      {roundMatches.map((m) => (
                        <div key={m.id} className="px-5 py-3.5">
                          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                            <div className="flex items-center justify-end gap-2 text-right text-[12.5px] font-medium">
                              <span className="truncate">{m.home}</span>
                              <TeamCrest name={m.home} />
                            </div>
                            <div className="min-w-[92px] rounded-md bg-muted px-3 py-1 text-center">
                              <div className="text-[12px] font-semibold tabular-nums">
                                {m.time ?? "--:--"}
                              </div>
                              <div className="text-[9.5px] text-muted-foreground">
                                {m.venue ?? "待定场地"}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 text-left text-[12.5px] font-medium">
                              <TeamCrest name={m.away} />
                              <span className="truncate">{m.away}</span>
                            </div>
                          </div>
                          <div className="mt-1.5 text-center text-[10px] text-muted-foreground">
                            第 {m.code} 场 · {discipline?.name} · {m.round} ·{" "}
                            {m.date ? `${m.date} ${m.time}` : "待排期"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          )}
        </Card>
      )}

      {disciplineId === "d2" && (
        <div className="text-[11px] text-muted-foreground">
          注：汉峪小学四年级为 9 队，阶段 1 资格赛由四7 与四8 争夺 8 强席位；三支种子队首轮均对阵非种子队。
        </div>
      )}
    </div>
  );
}
