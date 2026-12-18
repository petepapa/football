import * as React from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeftRight, CalendarDays, Check, ChevronRight, Grid3X3, List, MapPin, SlidersHorizontal, Trophy } from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { disciplines, stages, type MatchItem } from "@/lib/data";
import { commitDraw, useDrawState } from "@/lib/drawStore";
import { computeKnockoutPodiumSlots, getMergedMatches, swapMatchHomeAway, usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const CARD_W = 196;
const CARD_H = 74;
const COL_GAP = 56;
const ROW_GAP = 24;
const PODIUM_W = 188;
const PODIUM_H = 56;
const PODIUM_GAP = 10;

const seedSet = ["三1", "三5", "四9", "四4", "四1", "五7", "五1", "五5", "六6", "六3", "六5"];

const isPendingSlot = (team: string) =>
  team.includes("胜") ||
  team.includes("负") ||
  team === "轮空" ||
  team.includes("签位") ||
  team.includes("组第") ||
  team.includes("积分第");

function MatchCard({
  m,
  x,
  y,
  isFinalCol,
  slotNos,
  adjustMode,
  selectedSlot,
  onPickSlot,
  canSwapHomeAway,
  onSwapHomeAway,
}: {
  m: MatchItem;
  x: number;
  y: number;
  isFinalCol: boolean;
  slotNos?: [number, number];
  adjustMode?: boolean;
  selectedSlot?: { matchId: string; side: "home" | "away" } | null;
  onPickSlot?: (matchId: string, side: "home" | "away", team: string) => void;
  canSwapHomeAway?: boolean;
  onSwapHomeAway?: (matchId: string) => void;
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
        <span className="truncate">场{m.code}{m.venue ? ` · ${m.venue}` : ""}</span>
        <span className="flex shrink-0 items-center gap-1">
          <span className="tabular-nums">{m.date ? `${m.date} ${m.time}` : "待排期"}</span>
          {canSwapHomeAway && !adjustMode && onSwapHomeAway && (
            <button
              type="button"
              title="主客对调"
              onClick={() => onSwapHomeAway(m.id)}
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeftRight className="h-2.5 w-2.5" />
            </button>
          )}
        </span>
      </div>
      {([
        { side: "home" as const, team: m.home, slotNo: slotNos?.[0] },
        { side: "away" as const, team: m.away, slotNo: slotNos?.[1] },
      ]).map(({ side, team, slotNo }, idx) => {
        const canSwap = Boolean(adjustMode && slotNo && team !== "轮空");
        const isPicked = selectedSlot?.matchId === m.id && selectedSlot?.side === side;
        return (
          <React.Fragment key={side}>
            {idx === 1 && <div className="my-[3px] h-px bg-border" />}
            <div
              role={canSwap ? "button" : undefined}
              tabIndex={canSwap ? 0 : undefined}
              onClick={canSwap ? () => onPickSlot?.(m.id, side, team) : undefined}
              className={cn(
                "flex items-center justify-between gap-1 rounded px-1 text-[11.5px] transition-colors",
                seedSet.includes(team) &&
                  "bg-amber-50 font-medium text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
                isPendingSlot(team) && "text-muted-foreground",
                canSwap && "cursor-pointer hover:bg-primary/15",
                isPicked && "bg-primary text-primary-foreground ring-1 ring-primary"
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {slotNo && (
                  <span
                    className={cn(
                      "inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[8.5px] font-semibold tabular-nums",
                      isPicked
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {slotNo}
                  </span>
                )}
                {team !== "轮空" && <TeamSideBadge side={side} matchId={m.id} size="xs" />}
                <span className="truncate">{team}</span>
              </span>
              {seedSet.includes(team) && !isPendingSlot(team) && (
                <span className={cn("shrink-0 text-[9px]", isPicked ? "text-primary-foreground/85" : "text-amber-600")}>
                  种子
                </span>
              )}
              {isPendingSlot(team) && (
                <span className={cn("shrink-0 text-[9px]", isPicked ? "text-primary-foreground/80" : "text-primary/70")}>
                  {team.includes("签位") ? "待抽签" : team === "轮空" ? "轮空" : "晋级位"}
                </span>
              )}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

export function BracketPage() {
  const navigate = useNavigate();
  const { disciplineId: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const [disciplineId, setDisciplineId] = React.useState(paramId ?? "d2");
  const [groupFilter, setGroupFilter] = React.useState("all");
  const [groupSwapMode, setGroupSwapMode] = React.useState(false);
  const [pickedGroupTeam, setPickedGroupTeam] = React.useState<{ group: string; team: string } | null>(null);

  React.useEffect(() => {
    if (paramId && disciplines.some((d) => d.id === paramId)) {
      setDisciplineId(paramId);
    }
  }, [paramId]);

  const { closedDisciplineIds } = usePrototypeState();
  const isClosed = closedDisciplineIds.includes(disciplineId);
  const discipline = disciplines.find((d) => d.id === disciplineId);
  const { assignments, drawnStages } = useDrawState();

  const handleSwapMatchHomeAway = (matchId: string) => {
    const res = swapMatchHomeAway(matchId);
    if (!res.ok) {
      toast.warning(res.error ?? "当前场次不可对调");
      return;
    }
    toast.success("已对调主客");
  };
  const list = getMergedMatches()
    .filter((m) => m.disciplineId === disciplineId)
    .map((m) => ({ ...m, ...(assignments[m.id] ?? {}) }));
  const stageList = stages
    .filter((s) => s.disciplineId === disciplineId)
    .sort((a, b) => a.seq - b.seq);

  const [activeStageId, setActiveStageId] = React.useState(
    () => searchParams.get("stage") ?? ""
  );
  const [rrView, setRrView] = React.useState<"list" | "matrix">("list");
  const [roundFilter, setRoundFilter] = React.useState<string>("all");
  const [teamFilter, setTeamFilter] = React.useState<string>("all");
  const [hoverCell, setHoverCell] = React.useState<{ row: string; col: string } | null>(null);
  const [adjustMode, setAdjustMode] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState<{ matchId: string; side: "home" | "away"; team: string } | null>(null);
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

  const podiumSlots = isKnockout ? computeKnockoutPodiumSlots(activeMatches) : [];

  const layout = (() => {
    const maxRows = Math.max(1, ...columns.map((c) => c.cards.length));
    const canvasH = maxRows * CARD_H + (maxRows - 1) * ROW_GAP;
    const baseMatchesW = columns.length * CARD_W + Math.max(0, columns.length - 1) * COL_GAP;
    const hasPodium = podiumSlots.length > 0;
    const podiumX = columns.length * (CARD_W + COL_GAP);
    const canvasW = hasPodium ? podiumX + PODIUM_W : baseMatchesW;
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
      const newHit = /^场([0-9]+)(胜者|负者)$/.exec(label);
      if (newHit) return byCode.get(newHit[1]);
      const legacyHit = /^(胜|负)\s*([A-Za-z0-9]+)$/.exec(label);
      return legacyHit ? byCode.get(legacyHit[2]) : undefined;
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
          kind: label.includes("胜") ? "win" : "lose",
        });
      });
    });

    const podiumPositions = new Map<string, { x: number; y: number }>();
    if (hasPodium) {
      const finalMatch = activeMatches.find((m) => m.round === "决赛");
      const thirdMatch = activeMatches.find((m) => m.round === "季军赛");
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

    const actualCanvasH = Math.max(
      canvasH,
      ...Array.from(positions.values()).map((p) => p.y + CARD_H + 8),
      ...Array.from(podiumPositions.values()).map((p) => p.y + PODIUM_H + 8)
    );

    return { canvasH: actualCanvasH, canvasW, positions, podiumPositions, podiumX, hasPodium, links };
  })();

  const handlePickSlot = (matchId: string, side: "home" | "away", team: string) => {
    if (!activeStage) return;
    if (!selectedSlot) {
      setSelectedSlot({ matchId, side, team });
      return;
    }
    if (selectedSlot.matchId === matchId && selectedSlot.side === side) {
      setSelectedSlot(null);
      return;
    }
    const firstColCards = columns[0]?.cards ?? [];
    const updated = firstColCards.map((m) => {
      let home = m.home;
      let away = m.away;
      if (m.id === selectedSlot.matchId) {
        if (selectedSlot.side === "home") home = team;
        else away = team;
      }
      if (m.id === matchId) {
        if (side === "home") home = selectedSlot.team;
        else away = selectedSlot.team;
      }
      return { matchId: m.id, home, away };
    });
    commitDraw(activeStage.id, updated);
    toast.success(`已在对阵图中互换「${selectedSlot.team}」与「${team}」（赛程时间场地不变）`);
    setSelectedSlot(null);
  };

  return (
    <div className="grid gap-5 [&>*]:min-w-0">
      <DisciplineSwitcher
        value={disciplineId}
        onChange={(id) => {
          setDisciplineId(id);
          setActiveStageId("");
          navigate(`/football/bracket/${id}`);
        }}
        hint="切换不同设项查看对应对阵图与签位"
        badgeFor={(id) => {
          const cnt = getMergedMatches().filter((m) => m.disciplineId === id && m.away !== "轮空").length;
          return { text: `${cnt} 场`, tone: cnt > 0 ? "success" : "muted" };
        }}
        rightExtra={
          <div className="flex items-center gap-3">
            {isKnockout && (
              <div className="hidden items-center gap-3 text-[11px] text-muted-foreground md:flex">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-amber-300 bg-amber-50" />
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
            <Button size="sm" variant="outline" onClick={() => navigate(`/football/stages/${disciplineId}`)}>
              返回编排
            </Button>
          </div>
        }
      />

      {stageList.length === 0 ? (
        <Card className="surface">
          <CardContent className="grid place-items-center gap-2 py-16 text-center">
            <Trophy className="h-5 w-5 text-muted-foreground" />
            <div className="text-[12.5px] text-muted-foreground">
              该设项尚未生成对阵，请先在「阶段与编排」中生成。
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate(`/football/stages/${disciplineId}`)}>
              返回编排
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="surface">
          <CardHeader className="border-b py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {stageList.map((s, idx) => {
                  const activeTab = s.id === activeStage?.id;
                  const stageStatus =
                    s.status === "待生成"
                      ? "待确认对阵"
                      : s.status === "待抽签" && !drawnStages.has(s.id)
                        ? "待抽签落位"
                        : "已落位";
                  const isPending = stageStatus !== "已落位";
                  return (
                    <React.Fragment key={s.id}>
                      {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStageId(s.id);
                          setRoundFilter("all");
                          setTeamFilter("all");
                          setGroupFilter("all");
                          setGroupSwapMode(false);
                          setPickedGroupTeam(null);
                          navigate(`/football/bracket/${disciplineId}?stage=${s.id}`, { replace: true });
                        }}
                        aria-pressed={activeTab}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-all",
                          activeTab
                            ? "border-primary bg-primary/10 text-foreground shadow-sm ring-1 ring-primary/20"
                            : "border-border/70 bg-muted/30 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                            activeTab
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {s.seq}
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className={cn("text-[12.5px]", activeTab ? "font-semibold text-primary" : "font-medium")}>
                            {s.name}
                          </span>
                          <Badge variant="secondary" className="h-4 px-1.5 text-[9.5px] font-normal">
                            {s.format}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground">{s.matches} 场</span>
                          <Badge
                            variant={isPending ? "warning" : "success"}
                            className="h-4 px-1.5 text-[9.5px] font-normal"
                          >
                            {stageStatus}
                          </Badge>
                        </span>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-[11.5px] text-muted-foreground">
                  {activeStage?.scope}
                  {activeStage?.advance ? ` · 晋级去向：${activeStage.advance}` : " · 末阶段产生奖项"}
                </span>
                {isKnockout && activeMatches.length > 0 && (
                  <Button
                    size="sm"
                    variant={adjustMode ? "default" : "outline"}
                    onClick={() => {
                      setAdjustMode((v) => !v);
                      setSelectedSlot(null);
                    }}
                  >
                    {adjustMode ? <Check className="h-3.5 w-3.5" /> : <ArrowLeftRight className="h-3.5 w-3.5" />}
                    {adjustMode ? "完成调整" : "调整对阵"}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>

          {activeMatches.length === 0 ? (
            <CardContent className="py-16 text-center text-[12.5px] text-muted-foreground">
              该阶段尚未生成比赛。
            </CardContent>
          ) : isKnockout ? (
            <CardContent className="overflow-x-auto px-5 pb-6 pt-3">
              {adjustMode && (
                <div className="mb-3 flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2 text-[11.5px] text-primary">
                  <span>
                    {selectedSlot
                      ? `已选中「${selectedSlot.team}」，请再点击首轮另一支球队完成位置互换（已排赛程时间与场地保留不变）。`
                      : "对阵微调模式已开启：直接点击首轮卡片上的任意两支球队即可互换签位，直观调整上下半区格局。"}
                  </span>
                  {selectedSlot && (
                    <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px]" onClick={() => setSelectedSlot(null)}>
                      取消选中
                    </Button>
                  )}
                </div>
              )}
              <div style={{ width: layout.canvasW }}>
                {(showColumnHeaders || layout.hasPodium) && (
                  <div className="relative mb-3" style={{ height: 26 }}>
                    {showColumnHeaders &&
                      columns.map((col, ci) => (
                        <div
                          key={col.key}
                          className="absolute text-center"
                          style={{ left: ci * (CARD_W + COL_GAP), width: CARD_W }}
                        >
                          <div className="text-[11.5px] font-medium">{col.title}</div>
                          <div className="text-[10px] text-muted-foreground">{col.cards.length} 场</div>
                        </div>
                      ))}
                    {layout.hasPodium && (
                      <div
                        className="absolute text-center"
                        style={{ left: layout.podiumX, width: PODIUM_W }}
                      >
                        <div className="text-[11.5px] font-semibold text-amber-600 dark:text-amber-400">
                          最终名次
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {podiumSlots.filter((s) => s.settled).length}/{podiumSlots.length} 席落位
                        </div>
                      </div>
                    )}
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
                    col.cards.map((m, cardIdx) => {
                      const p = layout.positions.get(m.id);
                      if (!p) return null;
                      return (
                        <MatchCard
                          key={m.id}
                          m={m}
                          x={p.x}
                          y={p.y}
                          isFinalCol={ci === columns.length - 1}
                          slotNos={ci === 0 ? [cardIdx * 2 + 1, cardIdx * 2 + 2] : undefined}
                          adjustMode={ci === 0 && adjustMode}
                          selectedSlot={selectedSlot}
                          onPickSlot={handlePickSlot}
                          canSwapHomeAway={
                            !isClosed &&
                            m.status !== "locked" &&
                            m.home !== "轮空" &&
                            m.away !== "轮空"
                          }
                          onSwapHomeAway={handleSwapMatchHomeAway}
                        />
                      );
                    })
                  )}
                  {layout.hasPodium &&
                    podiumSlots.map((slot) => {
                      const p = layout.podiumPositions.get(slot.key);
                      if (!p) return null;
                      const isChamp = slot.key === "champion";
                      return (
                        <div
                          key={slot.key}
                          style={{ left: p.x, top: p.y, width: PODIUM_W, height: PODIUM_H }}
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
                              <span className="text-[9.5px] text-muted-foreground">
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
            </CardContent>
          ) : activeStage?.format === "分组循环" ? (
            (() => {
              const groupNames = Array.from(new Set(activeMatches.map((m) => m.group ?? "A 组")));
              const groupsData = groupNames.map((gName) => {
                const gMatches = activeMatches.filter((m) => (m.group ?? "A 组") === gName);
                const gTeams = Array.from(new Set(gMatches.flatMap((m) => [m.home, m.away])));
                return { name: gName, teams: gTeams, matches: gMatches };
              });
              const visibleGroups =
                groupFilter === "all" ? groupsData : groupsData.filter((g) => g.name === groupFilter);
              const visibleGroupMatches = activeMatches.filter((m) => {
                const gName = m.group ?? "A 组";
                if (groupFilter !== "all" && gName !== groupFilter) return false;
                if (roundFilter !== "all" && m.round !== roundFilter) return false;
                if (teamFilter !== "all" && m.home !== teamFilter && m.away !== teamFilter) return false;
                return true;
              });
              const allGroupTeams = Array.from(new Set(activeMatches.flatMap((m) => [m.home, m.away])));

              const handlePickGroupTeam = (gName: string, team: string) => {
                if (!groupSwapMode || !activeStage) return;
                if (!pickedGroupTeam) {
                  setPickedGroupTeam({ group: gName, team });
                  return;
                }
                if (pickedGroupTeam.team === team) {
                  setPickedGroupTeam(null);
                  return;
                }
                const teamA = pickedGroupTeam.team;
                const teamB = team;
                const updated = activeMatches.map((m) => ({
                  matchId: m.id,
                  home: m.home === teamA ? teamB : m.home === teamB ? teamA : m.home,
                  away: m.away === teamA ? teamB : m.away === teamB ? teamA : m.away,
                }));
                commitDraw(activeStage.id, updated);
                toast.success(`已互换「${teamA}」与「${teamB}」的分组签位，组内对阵已同步更新`);
                setPickedGroupTeam(null);
              };

              return (
                <CardContent className="grid gap-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11.5px] text-muted-foreground">
                      {activeStage.config}（上游全组完赛锁榜后自动回填至下一阶段）
                    </span>
                    <Button
                      size="sm"
                      variant={groupSwapMode ? "default" : "outline"}
                      onClick={() => {
                        setGroupSwapMode((v) => !v);
                        setPickedGroupTeam(null);
                      }}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      {groupSwapMode ? "完成微调" : "微调分组签位"}
                    </Button>
                  </div>

                  {groupSwapMode && (
                    <div className="rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2 text-[11.5px] text-foreground">
                      {pickedGroupTeam
                        ? `已选中「${pickedGroupTeam.group} · ${pickedGroupTeam.team}」，再点击任意一支球队（支持跨组）即可互换签位。`
                        : "签位微调已开启：点击下方分组名单中任意两支球队，即可组内或跨组互换，赛程时间与场地保留不变。"}
                    </div>
                  )}

                  {/* 分组名单卡 */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {groupsData.map((g) => (
                      <div key={g.name} className="rounded-lg border bg-muted/20 p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{g.name}</Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {g.teams.length} 队 · 组内单循环 {g.matches.length} 场
                            </span>
                          </div>
                          <span className="text-[10.5px] text-primary">前 2 名出线</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {g.teams.map((t, idx) => {
                            const isPicked = pickedGroupTeam?.team === t;
                            return (
                              <button
                                key={`${g.name}-${t}`}
                                type="button"
                                onClick={() => handlePickGroupTeam(g.name, t)}
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] transition-colors",
                                  seedSet.includes(t) && !isPicked && "border-amber-300 bg-amber-50 font-medium text-amber-700",
                                  !seedSet.includes(t) && !isPicked && "bg-card",
                                  groupSwapMode && "cursor-pointer hover:border-primary",
                                  !groupSwapMode && "cursor-default",
                                  isPicked && "border-primary bg-primary text-primary-foreground"
                                )}
                              >
                                <span className="text-[10px] opacity-70">{idx + 1}</span>
                                <span>{t}</span>
                                {seedSet.includes(t) && !isPicked && (
                                  <span className="text-[9.5px] opacity-80">种子</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 工具栏：小组切换 + 双视图 + 轮次/球队筛选 */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                        {[
                          { id: "all", label: "全部小组" },
                          ...groupsData.map((g) => ({ id: g.name, label: `${g.name}（${g.teams.length} 队）` })),
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setGroupFilter(tab.id)}
                            className={cn(
                              "rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                              groupFilter === tab.id
                                ? "bg-card font-medium text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                        <button
                          type="button"
                          onClick={() => setRrView("list")}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                            rrView === "list"
                              ? "bg-card font-medium text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <List className="h-3.5 w-3.5" />
                          轮次对阵
                        </button>
                        <button
                          type="button"
                          onClick={() => setRrView("matrix")}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                            rrView === "matrix"
                              ? "bg-card font-medium text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Grid3X3 className="h-3.5 w-3.5" />
                          交叉对阵表
                        </button>
                      </div>

                      {rrView === "list" && (
                        <>
                          <div className="h-4 w-px bg-border" />
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setRoundFilter("all")}
                              className={cn(
                                "rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                                roundFilter === "all"
                                  ? "bg-primary/10 font-medium text-primary"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                              )}
                            >
                              全部轮次
                            </button>
                            {roundOrder.map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setRoundFilter(r)}
                                className={cn(
                                  "rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                                  roundFilter === r
                                    ? "bg-primary/10 font-medium text-primary"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                )}
                              >
                                {r}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    {rrView === "list" && (
                      <Select
                        value={teamFilter}
                        onChange={(e) => setTeamFilter(e.target.value)}
                        className="h-8 w-[145px] text-[11.5px]"
                      >
                        <option value="all">全部球队（{allGroupTeams.length} 队）</option>
                        {allGroupTeams.map((t) => (
                          <option key={t} value={t}>
                            仅看：{t}
                          </option>
                        ))}
                      </Select>
                    )}
                  </div>

                  {rrView === "list" ? (
                    <div className="grid gap-3">
                      {visibleGroupMatches.length === 0 ? (
                        <div className="rounded-lg border py-8 text-center text-[12px] text-muted-foreground">
                          当前筛选条件下暂无比赛。
                        </div>
                      ) : (
                        (roundFilter === "all" ? roundOrder : [roundFilter]).map((round) => {
                          const rMatches = visibleGroupMatches.filter((m) => m.round === round);
                          if (rMatches.length === 0) return null;
                          return (
                            <div key={round} className="overflow-hidden rounded-lg border">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3.5 py-2 text-[11.5px]">
                                <span className="font-medium text-foreground">
                                  {round}
                                  <span className="ml-2 font-normal text-muted-foreground">共 {rMatches.length} 场</span>
                                </span>
                                <span className="text-[11px] text-muted-foreground">组内单循环</span>
                              </div>
                              <div className="divide-y">
                                {rMatches.map((m) => {
                                  const pending = isPendingSlot(m.home) || isPendingSlot(m.away);
                                  return (
                                    <div
                                      key={m.id}
                                      className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-[12px]"
                                    >
                                      <div className="flex min-w-[220px] flex-1 items-center gap-2.5">
                                        {m.group && (
                                          <Badge variant="secondary" className="text-[10px]">
                                            {m.group}
                                          </Badge>
                                        )}
                                        <Badge variant="outline" className="min-w-[44px] justify-center font-mono text-[10.5px]">
                                          场{m.code}
                                        </Badge>
                                        <span className="inline-flex items-center gap-1.5">
                                          <span className={cn("font-medium", isPendingSlot(m.home) && "text-muted-foreground")}>
                                            {m.home}
                                          </span>
                                          <TeamSideBadge side="home" matchId={m.id} size="sm" />
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">vs</span>
                                        <span className="inline-flex items-center gap-1.5">
                                          <TeamSideBadge side="away" matchId={m.id} size="sm" />
                                          <span className={cn("font-medium", isPendingSlot(m.away) && "text-muted-foreground")}>
                                            {m.away}
                                          </span>
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                          <CalendarDays className="h-3 w-3 shrink-0" />
                                          {m.date ? `${m.date} ${m.time}` : "待排期"}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                          <MapPin className="h-3 w-3 shrink-0" />
                                          {m.venue ?? "未定"}
                                        </span>
                                        <Badge variant={pending ? "warning" : "secondary"}>
                                          {pending ? "待定对阵" : "已落位"}
                                        </Badge>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          disabled={
                                            isClosed ||
                                            m.status === "locked" ||
                                            m.home === "轮空" ||
                                            m.away === "轮空"
                                          }
                                          title="主客对调"
                                          onClick={() => handleSwapMatchHomeAway(m.id)}
                                        >
                                          <ArrowLeftRight className="h-3 w-3" />
                                          对调
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => navigate("/football/schedule?view=discipline")}
                                        >
                                          <SlidersHorizontal className="h-3 w-3" />
                                          调场
                                        </Button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    /* 分组循环交锋矩阵：单列全宽纵向排列 + 单循环仅显示上三角，避免多队拥挤 */
                    <div className="grid grid-cols-1 gap-4">
                      {visibleGroups.map((g) => {
                        const findM = (a: string, b: string) =>
                          g.matches.find((m) => (m.home === a && m.away === b) || (m.home === b && m.away === a));
                        return (
                          <div key={g.name} className="overflow-x-auto rounded-lg border">
                            <div className="flex items-center justify-between border-b bg-muted/40 px-3.5 py-2 text-[12px]">
                              <span className="font-medium">
                                {g.name} 交叉对阵表（{g.teams.length} 队单循环）
                              </span>
                              <span className="text-[11px] text-muted-foreground">每组前 2 名出线</span>
                            </div>
                            <table className="w-full min-w-[480px] border-collapse text-center text-[11.5px]">
                              <thead>
                                <tr>
                                  <th className="sticky left-0 z-10 w-[112px] border-b border-r bg-muted px-3 py-2 text-left font-medium text-muted-foreground">
                                    球队 \ 对手
                                  </th>
                                  {g.teams.map((t) => (
                                    <th
                                      key={t}
                                      className="min-w-[96px] border-b border-r bg-muted/40 px-2.5 py-2 font-medium last:border-r-0"
                                    >
                                      {t}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {g.teams.map((rowT, rowIdx) => (
                                  <tr key={rowT}>
                                    <td className="sticky left-0 z-10 border-b border-r bg-card px-3 py-2.5 text-left font-medium">
                                      {rowT}
                                    </td>
                                    {g.teams.map((colT, colIdx) => {
                                      if (rowIdx === colIdx) {
                                        return (
                                          <td
                                            key={colT}
                                            className="border-b border-r bg-muted/30 px-2 py-2.5 text-muted-foreground/40 last:border-r-0"
                                          >
                                            —
                                          </td>
                                        );
                                      }
                                      if (colIdx < rowIdx) {
                                        return (
                                          <td
                                            key={colT}
                                            className="border-b border-r bg-muted/15 px-2 py-2.5 text-muted-foreground/25 last:border-r-0"
                                          >
                                            ·
                                          </td>
                                        );
                                      }
                                      const gm = findM(rowT, colT);
                                      return (
                                        <td key={colT} className="border-b border-r px-2.5 py-2 last:border-r-0">
                                          {gm ? (
                                            <div className="leading-tight">
                                              <div className="font-medium text-primary">
                                                {gm.round} · 场{gm.code}
                                              </div>
                                              <div className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                                                {gm.date ? `${gm.date} ${gm.time}` : "待排期"}
                                              </div>
                                            </div>
                                          ) : (
                                            <span className="text-muted-foreground/40">—</span>
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3.5 py-2 text-[11px] text-muted-foreground">
                    <span>
                      单循环交叉对阵表仅展示右上半区（避免同一场次重复显示）；各组独立全宽排版，适配 4–8 队小组。
                    </span>
                    <span>全组完赛锁榜后自动将 A组第1、B组第2 等占位回填至下一阶段</span>
                  </div>
                </CardContent>
              );
            })()
          ) : (
            (() => {
              const rrTeams = Array.from(
                new Set(activeMatches.flatMap((m) => [m.home, m.away]))
              );
              const visibleMatches = activeMatches.filter((m) => {
                if (roundFilter !== "all" && m.round !== roundFilter) return false;
                if (teamFilter !== "all" && m.home !== teamFilter && m.away !== teamFilter) return false;
                return true;
              });

              const findMatchBetween = (a: string, b: string) =>
                activeMatches.find(
                  (m) => (m.home === a && m.away === b) || (m.home === b && m.away === a)
                );

              return (
                <CardContent className="grid gap-4 p-5">
                  {/* 顶部全宽工具栏：双视图切换 + 轮次/球队筛选 */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                        <button
                          type="button"
                          onClick={() => setRrView("list")}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                            rrView === "list"
                              ? "bg-card font-medium text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <List className="h-3.5 w-3.5" />
                          轮次对阵
                        </button>
                        <button
                          type="button"
                          onClick={() => setRrView("matrix")}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                            rrView === "matrix"
                              ? "bg-card font-medium text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Grid3X3 className="h-3.5 w-3.5" />
                          交叉对阵表
                        </button>
                      </div>

                      {rrView === "list" && (
                        <>
                          <div className="h-4 w-px bg-border" />
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setRoundFilter("all")}
                              className={cn(
                                "rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                                roundFilter === "all"
                                  ? "bg-primary/10 font-medium text-primary"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                              )}
                            >
                              全部轮次
                            </button>
                            {roundOrder.map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setRoundFilter(r)}
                                className={cn(
                                  "rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                                  roundFilter === r
                                    ? "bg-primary/10 font-medium text-primary"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                )}
                              >
                                {r}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {rrView === "list" && (
                        <Select
                          value={teamFilter}
                          onChange={(e) => setTeamFilter(e.target.value)}
                          className="h-8 w-[145px] text-[11.5px]"
                        >
                          <option value="all">全部球队（{rrTeams.length} 队）</option>
                          {rrTeams.map((t) => (
                            <option key={t} value={t}>
                              仅看：{t}
                            </option>
                          ))}
                        </Select>
                      )}
                      <span className="text-[11px] text-muted-foreground">{activeStage?.config}</span>
                    </div>
                  </div>

                  {rrView === "list" ? (
                    <div className="grid gap-3">
                      {visibleMatches.length === 0 ? (
                        <div className="rounded-lg border py-8 text-center text-[12px] text-muted-foreground">
                          当前筛选条件下暂无比赛。
                        </div>
                      ) : (
                        (roundFilter === "all" ? roundOrder : [roundFilter]).map((round) => {
                          const rMatches = visibleMatches.filter((m) => m.round === round);
                          if (rMatches.length === 0) return null;
                          const roundAllMatches = activeMatches.filter((m) => m.round === round);
                          const playingInRound = new Set(roundAllMatches.flatMap((m) => [m.home, m.away]));
                          const byeTeams = rrTeams.filter((t) => !playingInRound.has(t));
                          return (
                            <div key={round} className="overflow-hidden rounded-lg border">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3.5 py-2 text-[11.5px]">
                                <span className="font-medium text-foreground">
                                  {round}
                                  <span className="ml-2 font-normal text-muted-foreground">
                                    共 {rMatches.length} 场
                                  </span>
                                </span>
                                {byeTeams.length > 0 && (
                                  <span className="text-[11px] text-muted-foreground">
                                    本轮轮空：<strong className="font-medium text-foreground">{byeTeams.join("、")}</strong>
                                  </span>
                                )}
                              </div>
                              <div className="divide-y">
                                {rMatches.map((m) => {
                                  const pending = isPendingSlot(m.home) || isPendingSlot(m.away);
                                  return (
                                    <div
                                      key={m.id}
                                      className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-[12px]"
                                    >
                                      <div className="flex min-w-[220px] flex-1 items-center gap-2.5">
                                        <Badge variant="outline" className="min-w-[44px] justify-center font-mono text-[10.5px]">
                                          场{m.code}
                                        </Badge>
                                        <span className="inline-flex items-center gap-1.5">
                                          <span className={cn("font-medium", isPendingSlot(m.home) && "text-muted-foreground")}>
                                            {m.home}
                                          </span>
                                          <TeamSideBadge side="home" matchId={m.id} size="sm" />
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">vs</span>
                                        <span className="inline-flex items-center gap-1.5">
                                          <TeamSideBadge side="away" matchId={m.id} size="sm" />
                                          <span className={cn("font-medium", isPendingSlot(m.away) && "text-muted-foreground")}>
                                            {m.away}
                                          </span>
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                          <CalendarDays className="h-3 w-3 shrink-0" />
                                          {m.date ? `${m.date} ${m.time}` : "待排期"}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                          <MapPin className="h-3 w-3 shrink-0" />
                                          {m.venue ?? "未定"}
                                        </span>
                                        <Badge variant={pending ? "warning" : "secondary"}>
                                          {pending ? "待定对阵" : "已落位"}
                                        </Badge>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          disabled={
                                            isClosed ||
                                            m.status === "locked" ||
                                            m.home === "轮空" ||
                                            m.away === "轮空"
                                          }
                                          title="主客对调"
                                          onClick={() => handleSwapMatchHomeAway(m.id)}
                                        >
                                          <ArrowLeftRight className="h-3 w-3" />
                                          对调
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => navigate("/football/schedule?view=discipline")}
                                        >
                                          <SlidersHorizontal className="h-3 w-3" />
                                          调场
                                        </Button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    /* 交锋矩阵：全宽承载 + 首列 sticky 冻结 + 横向滚动（适配 8-12 队大循环） */
                    <div className="overflow-x-auto rounded-lg border">
                      <table className="w-full min-w-[480px] border-collapse text-center text-[11.5px]">
                        <thead>
                          <tr>
                            <th className="sticky left-0 z-10 w-[112px] border-b border-r bg-muted px-3 py-2 text-left font-medium text-muted-foreground">
                              球队 \ 对手
                            </th>
                            {rrTeams.map((t) => (
                              <th
                                key={t}
                                className={cn(
                                  "min-w-[96px] border-b border-r px-2.5 py-2 font-medium last:border-r-0",
                                  hoverCell?.col === t ? "bg-primary/10 text-primary" : "bg-muted/50"
                                )}
                              >
                                {t}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rrTeams.map((rowTeam, rowIdx) => (
                            <tr key={rowTeam}>
                              <td
                                className={cn(
                                  "sticky left-0 z-10 border-b border-r px-3 py-2.5 text-left font-medium",
                                  hoverCell?.row === rowTeam ? "bg-primary/10 text-primary" : "bg-card"
                                )}
                              >
                                {rowTeam}
                              </td>
                              {rrTeams.map((colTeam, colIdx) => {
                                if (rowIdx === colIdx) {
                                  return (
                                    <td
                                      key={colTeam}
                                      className="border-b border-r bg-muted/30 px-2 py-2.5 text-muted-foreground/40 last:border-r-0"
                                    >
                                      —
                                    </td>
                                  );
                                }
                                if (colIdx < rowIdx) {
                                  return (
                                    <td
                                      key={colTeam}
                                      className="border-b border-r bg-muted/15 px-2 py-2.5 text-muted-foreground/25 last:border-r-0"
                                    >
                                      ·
                                    </td>
                                  );
                                }
                                const match = findMatchBetween(rowTeam, colTeam);
                                const isCross = hoverCell?.row === rowTeam || hoverCell?.col === colTeam;
                                return (
                                  <td
                                    key={colTeam}
                                    onMouseEnter={() => setHoverCell({ row: rowTeam, col: colTeam })}
                                    onMouseLeave={() => setHoverCell(null)}
                                    className={cn(
                                      "border-b border-r px-2.5 py-2 transition-colors last:border-r-0",
                                      isCross && "bg-primary/5"
                                    )}
                                  >
                                    {match ? (
                                      <div className="leading-tight">
                                        <div className="font-medium text-primary">
                                          {match.round} · 场{match.code}
                                        </div>
                                        <div className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                                          {match.date ? `${match.date} ${match.time}` : "待排期"}
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-muted-foreground/40">—</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* 底部一行轻提示 */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3.5 py-2 text-[11px] text-muted-foreground">
                    <span>
                      单循环积分制（胜 3 · 平 1 · 负 0），每两支球队交手 1 次；上游完赛后占位自动回填真实球队，无需重排。
                    </span>
                    <span>支持 8–12 队大循环：交叉对阵表首列冻结可横向滚动</span>
                  </div>
                </CardContent>
              );
            })()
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
