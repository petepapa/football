import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeftRight, ArrowRight, ChevronRight, Plus, RefreshCw, Trash2, Trophy } from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { disciplines, entries, matches, stages, type StageFormat, type StageItem } from "@/lib/data";
import { clearDraw, commitDraw, useDrawState } from "@/lib/drawStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type StageTarget = "奖项" | "下一阶段";

function shuffled<T>(list: T[]) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** 种子分散签位：8 签 3 种子 → 1、3、6 号签 */
function seedPositions(slotCount: number, seedCount: number) {
  return Array.from({ length: seedCount }, (_, i) => Math.floor((i * slotCount) / seedCount));
}

export function StagesPage() {
  const navigate = useNavigate();
  const { disciplineId: paramId } = useParams();
  const [disciplineId, setDisciplineId] = React.useState(paramId ?? "d2");
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (paramId && disciplines.some((d) => d.id === paramId)) {
      setDisciplineId(paramId);
    }
  }, [paramId]);

  const [format, setFormat] = React.useState<StageFormat>("淘汰赛");
  const [stageName, setStageName] = React.useState("淘汰赛");
  const [target, setTarget] = React.useState<StageTarget>("奖项");
  const [thirdPlace, setThirdPlace] = React.useState("设季军赛");
  const [doubleRound, setDoubleRound] = React.useState("单循环");
  const [groupCount, setGroupCount] = React.useState("2");
  const [advancePerGroup, setAdvancePerGroup] = React.useState("2");
  const [advanceCount, setAdvanceCount] = React.useState("3");
  const [crossGroup, setCrossGroup] = React.useState("交叉对阵");
  const [scope, setScope] = React.useState("本设项全部球队");
  const [slotStageId, setSlotStageId] = React.useState<string | null>(null);
  const [drawStageId, setDrawStageId] = React.useState<string | null>(null);
  const [drawMethod, setDrawMethod] = React.useState<"auto" | "manual">("auto");
  const [drawSlots, setDrawSlots] = React.useState<Record<string, string>>({});
  const [seedOrder, setSeedOrder] = React.useState<string[]>([]);
  const [rrOrder, setRrOrder] = React.useState<Record<string, string>>({});
  const [stageItems, setStageItems] = React.useState<StageItem[]>(() => stages);
  const [swapPick, setSwapPick] = React.useState<number[]>([]);
  const [deleteStageId, setDeleteStageId] = React.useState<string | null>(null);
  const { assignments, drawnStages } = useDrawState();

  const list = stageItems
    .filter((s) => s.disciplineId === disciplineId)
    .sort((a, b) => a.seq - b.seq);
  const discipline = disciplines.find((d) => d.id === disciplineId);
  const teams = discipline?.teams ?? 9;
  const lastAdvancingStage = [...list].reverse().find((s) => s.advanceTeams);
  const stageTeams =
    scope === "上一阶段晋级球队" ? (lastAdvancingStage?.advanceTeams ?? teams) : teams;

  const isGrouped = format === "分组循环";
  const groupAdvance = Math.max(1, Number(groupCount) || 2) * Math.max(1, Number(advancePerGroup) || 1);
  const noAdvancePath = format === "淘汰赛" && target === "下一阶段" && stageTeams <= 2;

  const invalid = (isGrouped && target === "奖项") || noAdvancePath;

  /** 晋级队数可取 1 至 N−1；留 1 队等于打到冠军，只在末阶段出现 */
  const advanceOptions = React.useMemo(() => {
    if (format === "循环赛") {
      return Array.from({ length: Math.max(1, stageTeams - 1) }, (_, i) => stageTeams - i);
    }
    const all = Array.from({ length: Math.max(1, stageTeams - 1) }, (_, i) => stageTeams - 1 - i);
    return target === "下一阶段" ? all.filter((v) => v >= 2) : all;
  }, [format, stageTeams, target]);

  const advanced = advanceOptions.includes(Number(advanceCount))
    ? Number(advanceCount)
    : (advanceOptions[0] ?? 1);

  const preview = React.useMemo(() => {
    if (format === "淘汰赛") {
      const goal = target === "奖项" ? 1 : advanced;
      let rest = stageTeams;
      let rounds = 0;
      while (rest > goal) {
        rest = Math.ceil(rest / 2);
        rounds += 1;
      }
      const total = stageTeams - goal + (goal === 1 && thirdPlace === "设季军赛" ? 1 : 0);
      return `${stageTeams} 队两两对决，打到剩 ${goal} 队：共 ${rounds} 轮 ${total} 场${
        goal === 1
          ? "，冠军在此阶段产生"
          : `，晋级的 ${goal} 队进入下一阶段`
      }。`;
    }
    if (format === "循环赛") {
      const rounds = stageTeams % 2 === 0 ? stageTeams - 1 : stageTeams;
      const total = (stageTeams * (stageTeams - 1)) / 2 * (doubleRound === "双循环" ? 2 : 1);
      return `${stageTeams} 队${doubleRound}：共 ${total} 场、${rounds * (doubleRound === "双循环" ? 2 : 1)} 轮，按积分排出全部名次${
        target === "下一阶段" ? `，前 ${advanced} 名进入下一阶段` : ""
      }。`;
    }
    const g = Math.max(2, Number(groupCount) || 2);
    const k = Math.max(1, Number(advancePerGroup) || 1);
    const perGroup = Math.ceil(stageTeams / g);
    const groupMatches = g * ((perGroup * (perGroup - 1)) / 2);
    return `${stageTeams} 队分 ${g} 组（每组约 ${perGroup} 队）：组内单循环 ${groupMatches} 场，每组前 ${k} 名出线共 ${
      g * k
    } 队，${crossGroup === "交叉对阵" ? "交叉" : "同组"}进入下一阶段。`;
  }, [
    format,
    stageTeams,
    thirdPlace,
    doubleRound,
    groupCount,
    advancePerGroup,
    crossGroup,
    target,
    advanced,
  ]);

  const totalStages = list.length;
  const totalMatches = list.reduce((n, s) => n + s.matches, 0);

  const slotStage = stageItems.find((s) => s.id === slotStageId);
  const slotMatches = slotStage ? matches.filter((m) => m.stageId === slotStage.id) : [];
  const firstRound = slotMatches[0]?.round;
  const firstRoundMatches = slotMatches.filter((m) => m.round === firstRound);
  const slotDetails = firstRoundMatches.flatMap((m) => [
    { matchId: m.id, sideKey: "home" as const, team: assignments[m.id]?.home ?? m.home, code: m.code, side: "主队" },
    { matchId: m.id, sideKey: "away" as const, team: assignments[m.id]?.away ?? m.away, code: m.code, side: "客队" },
  ]);

  const effectiveStatus = (s: StageItem) => (drawnStages.has(s.id) ? "已生成" : s.status);

  const drawStage = stageItems.find((s) => s.id === drawStageId);
  const drawMatches = drawStage ? matches.filter((m) => m.stageId === drawStage.id) : [];
  const drawRound = drawMatches[0]?.round;
  const drawRoundMatches = drawMatches.filter((m) => m.round === drawRound);
  const drawSlotCount = drawRoundMatches.length * 2;
  const drawTeams = drawStage
    ? entries.filter((e) => e.disciplineId === drawStage.disciplineId).map((e) => e.shortName)
    : [];
  const rrTeams = Array.from(
    new Set(drawMatches.flatMap((m) => [m.home, m.away]).filter((t) => t !== "轮空"))
  );
  const drawFilled = drawTeams.map((t) => (drawSlots[t] ?? "").trim()).filter(Boolean);
  const drawDuplicate = new Set(drawFilled).size !== drawFilled.length;
  const drawIncomplete = drawFilled.length < drawTeams.length;
  const drawOutOfRange = drawFilled.some((v) => {
    const n = Number(v);
    return Number.isNaN(n) || n < 1 || n > drawSlotCount;
  });
  const drawInvalid = drawMethod === "manual" && (drawDuplicate || drawIncomplete || drawOutOfRange);

  const rrFilled = rrTeams.map((t) => (rrOrder[t] ?? "").trim()).filter(Boolean);
  const rrDuplicate = new Set(rrFilled).size !== rrFilled.length;
  const rrIncomplete = rrFilled.length < rrTeams.length;
  const rrOutOfRange = rrFilled.some((v) => {
    const n = Number(v);
    return Number.isNaN(n) || n < 1 || n > rrTeams.length;
  });
  const rrInvalid = rrDuplicate || rrIncomplete || rrOutOfRange;

  const openGenerate = (stageId: string) => {
    const stage = stageItems.find((s) => s.id === stageId);
    setDrawStageId(stageId);
    setDrawMethod("auto");
    setDrawSlots({});
    setSeedOrder(discipline?.seeds ?? []);
    const teams = stage
      ? Array.from(
          new Set(
            matches
              .filter((m) => m.stageId === stage.id)
              .flatMap((m) => [m.home, m.away])
              .filter((t) => t !== "轮空")
          )
        )
      : [];
    setRrOrder(Object.fromEntries(teams.map((t, i) => [t, String(i + 1)])));
  };

  const moveSeed = (index: number, dir: -1 | 1) => {
    setSeedOrder((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const applyDraw = (slots: (string | null)[]) => {
    if (!drawStage) return;
    commitDraw(
      drawStage.id,
      drawRoundMatches.map((m, i) => {
        const home = slots[i * 2];
        const away = slots[i * 2 + 1];
        return {
          matchId: m.id,
          ...(home ? { home } : {}),
          ...(away ? { away } : {}),
        };
      })
    );
    setDrawStageId(null);
    setDrawSlots({});
    toast.success(`已完成「${drawStage.name}」抽签落位（已排赛程时间与场地保留不变）`);
  };

  const runConfirmRoundRobin = () => {
    if (!drawStage || rrInvalid) return;
    commitDraw(
      drawStage.id,
      drawMatches.map((m) => ({ matchId: m.id, home: m.home, away: m.away }))
    );
    setDrawStageId(null);
    toast.success(`已确认「${drawStage.name}」占位顺序，上游完赛后将自动回填真实球队`);
  };

  const toggleSwapSlot = (index: number) => {
    setSwapPick((prev) => {
      if (prev.includes(index)) return prev.filter((x) => x !== index);
      if (prev.length >= 2) return [prev[1], index];
      return [...prev, index];
    });
  };

  const handleSwapSlots = () => {
    if (!slotStage || swapPick.length !== 2) return;
    const [idxA, idxB] = swapPick;
    const nextSlots = slotDetails.map((s) => s.team);
    [nextSlots[idxA], nextSlots[idxB]] = [nextSlots[idxB], nextSlots[idxA]];
    commitDraw(
      slotStage.id,
      firstRoundMatches.map((m, i) => ({
        matchId: m.id,
        home: nextSlots[i * 2],
        away: nextSlots[i * 2 + 1],
      }))
    );
    toast.success(`已互换「${slotDetails[idxA].team}」与「${slotDetails[idxB].team}」的签位（赛程时间场地保持不变）`);
    setSwapPick([]);
  };

  const handleCreateStage = () => {
    if (invalid) return;
    const seq = list.length + 1;
    const created: StageItem = {
      id: `s-custom-${Date.now()}`,
      disciplineId,
      seq,
      name: stageName.trim() || format,
      format,
      scope,
      config:
        format === "淘汰赛"
          ? `单败淘汰${target === "奖项" && thirdPlace === "设季军赛" ? " · 设季军赛" : ""}`
          : format === "循环赛"
            ? `${doubleRound} · 积分排名`
            : `分 ${groupCount} 组 · 每组出线 ${advancePerGroup} 队`,
      rounds: format === "循环赛" ? "按轮次生成" : "按队数自动推算轮次",
      teams: stageTeams,
      advance: target === "下一阶段" ? `下一阶段 · ${isGrouped ? groupAdvance : advanced} 队` : undefined,
      advanceTeams: target === "下一阶段" ? (isGrouped ? groupAdvance : advanced) : undefined,
      draw: format === "循环赛" ? undefined : "待抽签落位",
      matches: Math.max(1, stageTeams - 1),
      status: format === "循环赛" ? "待生成" : "待抽签",
      isLast: target === "奖项",
    };
    setStageItems((prev) => [
      ...prev.map((s) => (s.disciplineId === disciplineId ? { ...s, isLast: false } : s)),
      created,
    ]);
    setOpen(false);
    toast.success(`已新建阶段「${created.name}」，占位骨架已自动生成`);
  };

  const handleConfirmDeleteStage = () => {
    if (!deleteStageId) return;
    const target = stageItems.find((s) => s.id === deleteStageId);
    setStageItems((prev) => {
      const remaining = prev.filter((s) => s.id !== deleteStageId);
      const sameDisc = remaining.filter((s) => s.disciplineId === disciplineId);
      const lastId = sameDisc[sameDisc.length - 1]?.id;
      return remaining.map((s) => (s.id === lastId ? { ...s, isLast: true } : s));
    });
    setDeleteStageId(null);
    if (target) toast.info(`已删除未开赛阶段「${target.name}」`);
  };

  const runAutoDraw = () => {
    if (!drawStage) return;
    const seeds = seedOrder.filter((t) => drawTeams.includes(t));
    const rest = shuffled(drawTeams.filter((t) => !seeds.includes(t)));
    const slots: (string | null)[] = Array(drawSlotCount).fill(null);
    seedPositions(drawSlotCount, seeds.length).forEach((pos, i) => {
      slots[pos] = seeds[i] ?? null;
    });
    slots.forEach((v, i) => {
      if (!v) slots[i] = rest.shift() ?? null;
    });
    applyDraw(slots);
  };

  const runManualDraw = () => {
    if (!drawStage || drawInvalid) return;
    const slots: (string | null)[] = Array(drawSlotCount).fill(null);
    drawTeams.forEach((t) => {
      const n = Number(drawSlots[t]);
      if (n >= 1 && n <= drawSlotCount) slots[n - 1] = t;
    });
    applyDraw(slots);
  };

  const handleFormatChange = (value: StageFormat) => {
    setFormat(value);
    setStageName(value);
    setTarget(value === "分组循环" ? "下一阶段" : "奖项");
  };

  const openDialog = () => {
    setScope(list.length > 0 ? "上一阶段晋级球队" : "本设项全部球队");
    setOpen(true);
  };

  return (
    <div className="grid gap-5">
      <DisciplineSwitcher
        value={disciplineId}
        onChange={(id) => {
          setDisciplineId(id);
          navigate(`/stages/${id}`);
        }}
        hint="请逐个设项配置赛制阶段并完成抽签落位"
        badgeFor={(id) => {
          const dStages = stages.filter((s) => s.disciplineId === id);
          if (dStages.length === 0) return { text: "待建阶段", tone: "muted" };
          const hasPending = dStages.some((s) => effectiveStatus(s) !== "已生成");
          return hasPending
            ? { text: "待抽签/落位", tone: "warning" }
            : { text: `${dStages.length} 阶段已落位`, tone: "success" };
        }}
        rightExtra={
          <>
            <span className="hidden text-[11.5px] text-muted-foreground md:inline">
              {discipline?.teams} 队 · {totalStages} 阶段 · {totalMatches} 场
            </span>
            <Button size="sm" variant="outline" onClick={() => navigate(`/bracket/${disciplineId}`)}>
              查看对阵图
            </Button>
            <Button size="sm" onClick={openDialog}>
              <Plus className="h-3.5 w-3.5" />
              新建阶段
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid content-start gap-3">
          {list.length === 0 && (
            <Card className="surface">
              <CardContent className="grid place-items-center gap-2 p-10 text-center">
                <div className="text-[13px] font-medium">该设项还没有阶段</div>
                <div className="text-[11.5px] text-muted-foreground">
                  新建一个阶段并选择赛制，系统会一次性生成该阶段的全部轮次与比赛。
                </div>
                <Button size="sm" onClick={openDialog}>
                  新建阶段
                </Button>
              </CardContent>
            </Card>
          )}

          {list.map((s) => (
            <Card key={s.id} className="surface">
              <CardContent className="flex items-start gap-3 p-4">
                <div className="w-12 shrink-0 pt-0.5 text-[11px] font-semibold text-primary">
                  阶段 {s.seq}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-medium">{s.name}</span>
                    {s.name !== s.format && <Badge variant="secondary">{s.format}</Badge>}
                    <Badge
                      variant={
                        effectiveStatus(s) === "已生成"
                          ? "success"
                          : effectiveStatus(s) === "待抽签"
                            ? "warning"
                            : "muted"
                      }
                    >
                      {effectiveStatus(s)}
                    </Badge>
                    {s.isLast && (
                      <Badge variant="warning" className="gap-1">
                        <Trophy className="h-3 w-3" />
                        产生奖项
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1.5 text-[11.5px] text-muted-foreground">
                    参赛范围：{s.scope}　·　{s.config}　·　{s.matches} 场
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground/90">轮次：{s.rounds}</div>
                  {s.draw && (
                    <div className="mt-1 text-[11px] text-muted-foreground/90">签位：{s.draw}</div>
                  )}
                  <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                    {s.advance ? (
                      <>
                        <ArrowRight className="h-3 w-3 text-primary" />
                        <span className="text-foreground">晋级去向：{s.advance}</span>
                      </>
                    ) : (
                      <>
                        <Trophy className="h-3 w-3 text-amber-600" />
                        <span className="text-muted-foreground">
                          冠军、亚军、季军与个人奖项在本阶段结束后产生
                        </span>
                      </>
                    )}
                  </div>
                  {effectiveStatus(s) === "待抽签" && (
                    <div className="mt-1.5 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] leading-relaxed text-amber-800">
                      比赛占位结构已就绪，点「抽签落位」将真实球队填入签位；落位前即可先排赛程。
                    </div>
                  )}
                  {s.status === "待生成" && (
                    <div className="mt-1.5 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] leading-relaxed text-amber-800">
                      比赛占位已建好，上一阶段决出晋级球队后可点「确认对阵」填入真实球队。
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 gap-1">
                  {s.draw && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSwapPick([]);
                        setSlotStageId(s.id);
                      }}
                    >
                      签位
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/bracket/${disciplineId}?stage=${s.id}`)}
                  >
                    对阵
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                  {effectiveStatus(s) === "已生成" ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={
                        s.draw && drawnStages.has(s.id)
                          ? () => {
                              clearDraw(
                                s.id,
                                matches.filter((m) => m.stageId === s.id).map((m) => m.id)
                              );
                              toast.info(`已清空「${s.name}」抽签结果，可重新抽签`);
                            }
                          : undefined
                      }
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {s.draw && drawnStages.has(s.id) ? "重抽" : "重生成"}
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => openGenerate(s.id)}>
                      {s.format === "循环赛" ? "确认对阵" : "抽签落位"}
                    </Button>
                  )}
                  {s.isLast && list.length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="删除阶段"
                      className="px-1.5 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteStageId(s.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid content-start gap-4">
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[13.5px]">阶段与轮次</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="rounded-lg border bg-muted/40 p-3 text-[11.5px] leading-relaxed">
                <div className="font-medium text-foreground">
                  设项 · {discipline?.name ?? "四年级混合五人制"}
                </div>
                <div className="mt-2 grid gap-2.5 border-l-2 border-primary/30 pl-3">
                  {list.map((s) => (
                    <div key={s.id}>
                      <div>
                        阶段 {s.seq}：{s.name} · {s.format}（{s.matches} 场）
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-muted-foreground">{s.rounds}</div>
                      {s.advance && (
                        <div className="mt-0.5 flex items-center gap-1 text-[10.5px] text-primary">
                          <ArrowRight className="h-2.5 w-2.5" />
                          晋级 {s.advance}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-[11px] leading-relaxed text-muted-foreground">
                轮次是阶段内的层级：淘汰赛的资格赛、1/4 决赛、半决赛、决赛逐层递减；循环赛的第 1–n
                轮只表示时间顺序。
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[13.5px]">编排规则</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
              <div>一个阶段一次性生成该赛制下的全部轮次，不按轮拆成多个阶段。</div>
              <div>赛制三选一：淘汰赛、循环赛、分组循环。</div>
              <div>
                添加阶段后即自动生成比赛占位结构（待落位），点「抽签落位 / 确认对阵」把真实球队填入签位；赛程可在落位前先排。
              </div>
              <div>
                淘汰赛抽签支持自动或录入线下签位，种子先落分散签位；循环赛不抽对手，只确认序号。
              </div>
              <div>
                阶段只填「晋级队数」：留 1 队即打到冠军，留 N 队就打到达标的那一轮；轮次由系统按队数推算，不手填。
              </div>
              <div>
                晋级队数可取 1 至 N−1 队，场次固定为队数减晋级队数：9 队留 8 队就是 1 场资格赛，留 1 队就打到冠军。
              </div>
              <div>分组循环只产生小组名次与出线名单，必须接一个下游阶段。</div>
              <div>末阶段的参赛球队必须同属一个组别，其名次即冠军、亚军、季军。</div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[13.5px]">复用</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2">
              <Button size="sm" variant="outline" className="justify-start">
                保存为阶段模板
              </Button>
              <Button size="sm" variant="outline" className="justify-start">
                复制到其他设项
              </Button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                复制只带阶段结构与规则，不带比赛结果；队数与种子需在新的设项里确认。
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建阶段</DialogTitle>
            <DialogDescription>
              先选赛制与参赛范围，再配置该阶段的规则；生成时只产出签位与比赛结构，抽签后确定球队。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>阶段名称</Label>
                <Input value={stageName} onChange={(e) => setStageName(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>赛制</Label>
                <Select value={format} onChange={(e) => handleFormatChange(e.target.value as StageFormat)}>
                  <option>淘汰赛</option>
                  <option>循环赛</option>
                  <option>分组循环</option>
                </Select>
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label>参赛范围</Label>
              <Select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option>本设项全部球队</option>
                <option>上一阶段晋级球队</option>
                <option>上一阶段落败球队</option>
              </Select>
            </div>

            {format === "淘汰赛" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>种子队</Label>
                  <Input defaultValue="四9、四4、四1" />
                </div>
                <div className="grid gap-1.5">
                  <Label>三四名决赛</Label>
                  <Select value={thirdPlace} onChange={(e) => setThirdPlace(e.target.value)}>
                    <option>设季军赛</option>
                    <option>不设</option>
                  </Select>
                </div>
              </div>
            )}

            {format === "循环赛" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>循环方式</Label>
                  <Select value={doubleRound} onChange={(e) => setDoubleRound(e.target.value)}>
                    <option>单循环</option>
                    <option>双循环</option>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>积分规则</Label>
                  <Select defaultValue="胜 3 平 1 负 0">
                    <option>胜 3 平 1 负 0</option>
                    <option>胜 2 平 1 负 0</option>
                  </Select>
                </div>
              </div>
            )}

            {format === "分组循环" && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="grid gap-1.5">
                    <Label>分组数</Label>
                    <Select value={groupCount} onChange={(e) => setGroupCount(e.target.value)}>
                      <option>2</option>
                      <option>3</option>
                      <option>4</option>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label>每组出线</Label>
                    <Select value={advancePerGroup} onChange={(e) => setAdvancePerGroup(e.target.value)}>
                      <option>1</option>
                      <option>2</option>
                      <option>3</option>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label>出线方式</Label>
                    <Select value={crossGroup} onChange={(e) => setCrossGroup(e.target.value)}>
                      <option>交叉对阵</option>
                      <option>同组对阵</option>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <Label>种子队</Label>
                  <Input defaultValue="四9、四4" />
                </div>
              </>
            )}

            <div className="grid gap-1.5">
              <Label>本阶段去向</Label>
              <Select value={target} onChange={(e) => setTarget(e.target.value as StageTarget)}>
                <option value="奖项">末阶段 · 产生冠军与奖项</option>
                <option value="下一阶段">晋级下一阶段</option>
              </Select>
            </div>

            {target === "下一阶段" && (
              <div className="grid gap-1.5">
                <Label>晋级队数</Label>
                {format === "分组循环" ? (
                  <>
                    <Input value={`${groupAdvance} 队`} disabled />
                    <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                      由分组数与每组出线队数自动计算，出线球队自动成为下一阶段的参赛范围。
                    </p>
                  </>
                ) : (
                  <>
                    <Select value={advanced} onChange={(e) => setAdvanceCount(e.target.value)}>
                      {advanceOptions.map((n) => (
                        <option key={n} value={n}>
                          留 {n} 队
                        </option>
                      ))}
                    </Select>
                    <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                      本阶段结束时留下几支队，轮次由 {stageTeams} 队推算；留下的球队自动成为下一阶段的参赛范围。
                    </p>
                  </>
                )}
              </div>
            )}

            <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
              {preview}
            </div>
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              生成后阶段为「待抽签」，只产出签位与比赛结构；抽签完成才写入具体球队。
            </p>

            {(isGrouped || noAdvancePath) && (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {isGrouped
                  ? "分组循环不能作为末阶段：请设置每组出线队数，并把本阶段去向改为「晋级下一阶段」。"
                  : "2 队打淘汰赛只能产生冠军，无法晋级下一阶段。"}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button disabled={invalid} onClick={handleCreateStage}>
              生成对阵结构
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!drawStageId} onOpenChange={(v) => !v && setDrawStageId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {drawStage?.format === "循环赛" ? "确认对阵" : "抽签落位"} · {drawStage?.name}
            </DialogTitle>
            <DialogDescription>
              {drawStage?.format === "循环赛"
                ? "循环赛不抽对手，确认序号后生成轮次；序号决定比赛先后顺序。"
                : "对阵结构已就绪，这一步只决定球队落位：种子先落固定签位，其余球队随机或按线下结果录入。"}
            </DialogDescription>
          </DialogHeader>

          {drawStage?.format === "循环赛" ? (
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>序号确认</Label>
                <span className="text-[10.5px] text-muted-foreground">
                  共 {rrTeams.length} 队 · 默认按上一阶段名次
                </span>
              </div>
              <div className="divide-y rounded-lg border">
                {rrTeams.map((team) => (
                  <div key={team} className="flex items-center gap-2 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{team}</span>
                    {discipline?.seeds.includes(team) && <Badge variant="warning">种子</Badge>}
                    <Input
                      inputMode="numeric"
                      className="h-8 w-16 shrink-0 text-center"
                      value={rrOrder[team] ?? ""}
                      onChange={(ev) =>
                        setRrOrder({
                          ...rrOrder,
                          [team]: ev.target.value.replace(/[^\d]/g, ""),
                        })
                      }
                    />
                  </div>
                ))}
              </div>
              <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                循环赛不产生抽签对手，序号只影响轮次与主客安排；调整序号即可调整赛程顺序。
              </p>
              {drawStage?.status === "待生成" && (
                <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800">
                  上一阶段晋级球队尚未决出，可先确认序号；球队产生后再生成轮次。
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>种子顺序</Label>
                  <span className="text-[10.5px] text-muted-foreground">
                    1 号种子落 1 号签，其余分散到不同半区
                  </span>
                </div>
                {seedOrder.length === 0 ? (
                  <p className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">
                    未设置种子队，全部球队参与抽签。
                  </p>
                ) : (
                  <div className="divide-y rounded-lg border">
                    {seedOrder.map((seed, i) => (
                      <div key={seed} className="flex items-center gap-2 px-3 py-1.5">
                        <span className="w-9 shrink-0 text-[10.5px] text-muted-foreground">
                          {i + 1} 号
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                          {seed}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={i === 0}
                          onClick={() => moveSeed(i, -1)}
                        >
                          上移
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={i === seedOrder.length - 1}
                          onClick={() => moveSeed(i, 1)}
                        >
                          下移
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-1 rounded-lg bg-muted/60 p-1">
                {[
                  { id: "auto" as const, label: "自动抽签" },
                  { id: "manual" as const, label: "录入线下签位" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setDrawMethod(m.id)}
                    className={cn(
                      "flex-1 rounded-md px-3 py-1.5 text-[11.5px] transition-colors",
                      drawMethod === m.id
                        ? "bg-card font-medium text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {drawMethod === "auto" ? (
                <div className="grid gap-1.5 rounded-lg bg-muted/40 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  <div>
                    共 {drawTeams.length} 支球队、{drawSlotCount} 个签位。
                  </div>
                  <div>种子：{seedOrder.join("、") || "无"}，按上面的顺序落入分散签位。</div>
                  <div>其余球队随机抽取剩余签位，确认后写入比赛。</div>
                </div>
              ) : (
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label>签位录入</Label>
                    <span className="text-[10.5px] text-muted-foreground">
                      共 {drawTeams.length} 队 · 填写 1–{drawSlotCount}
                    </span>
                  </div>
                  <div className="max-h-[220px] divide-y overflow-y-auto rounded-lg border">
                    {drawTeams.map((team) => (
                      <div key={team} className="flex items-center gap-2 px-3 py-2">
                        <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                          {team}
                        </span>
                        {discipline?.seeds.includes(team) && <Badge variant="warning">种子</Badge>}
                        <Input
                          inputMode="numeric"
                          placeholder="签位"
                          className="h-8 w-16 shrink-0 text-center"
                          value={drawSlots[team] ?? ""}
                          onChange={(ev) =>
                            setDrawSlots({
                              ...drawSlots,
                              [team]: ev.target.value.replace(/[^\d]/g, ""),
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                  {(drawDuplicate || drawIncomplete || drawOutOfRange) && (
                    <p className="text-[10.5px] leading-relaxed text-amber-700">
                      {drawOutOfRange
                        ? `签位必须落在 1–${drawSlotCount} 范围内，请检查超界数字。`
                        : drawDuplicate
                          ? "签位不能重复，请检查后再确认。"
                          : "请为每支球队填写签位后再确认（线下抽签以实际签位为准，可覆盖默认种子位）。"}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDrawStageId(null)}>
              取消
            </Button>
            {drawStage?.format === "循环赛" ? (
              <Button disabled={rrInvalid} onClick={runConfirmRoundRobin}>
                确认占位顺序
              </Button>
            ) : (
              <Button
                disabled={drawInvalid}
                onClick={drawMethod === "auto" ? runAutoDraw : runManualDraw}
              >
                {drawMethod === "auto" ? "确认自动抽签" : "确认线下签位"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 签位查看与两队互换微调弹窗 */}
      <Dialog open={!!slotStageId} onOpenChange={(v) => !v && setSlotStageId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>签位查看与微调 · {slotStage?.name}</DialogTitle>
            <DialogDescription>
              点选任意两个签位可一键互换球队（不破坏其他对阵，已排赛程的时间与场地保持不变）。
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[300px] gap-2 overflow-y-auto">
            {slotDetails.map((slot, i) => {
              const isBye = slot.team === "轮空";
              const picked = swapPick.includes(i);
              return (
                <button
                  key={`${slot.code}-${slot.side}`}
                  type="button"
                  disabled={isBye}
                  onClick={() => toggleSwapSlot(i)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors",
                    picked
                      ? "border-primary bg-primary/10 ring-1 ring-primary/25"
                      : isBye
                        ? "cursor-default border-dashed opacity-60"
                        : "hover:border-primary/40 hover:bg-muted/50"
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-medium",
                      picked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">
                    {slot.team.includes("胜") || slot.team.includes("负")
                      ? `${slot.team}（上游晋级占位）`
                      : slot.team}
                  </span>
                  {discipline?.seeds.includes(slot.team) && <Badge variant="warning">种子</Badge>}
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    第 {slot.code} 场 · {slot.side}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {swapPick.length === 2
              ? `已选「${slotDetails[swapPick[0]]?.team}」与「${slotDetails[swapPick[1]]?.team}」，点击右侧按钮互换签位。`
              : "提示：轮空位不生成赛程场次，优先分配给高顺位种子。"}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSlotStageId(null)}>
              关闭
            </Button>
            <Button disabled={swapPick.length !== 2} onClick={handleSwapSlots}>
              <ArrowLeftRight className="h-3.5 w-3.5" />
              互换所选两队签位
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除未开赛末阶段确认弹窗 */}
      <Dialog open={!!deleteStageId} onOpenChange={(v) => !v && setDeleteStageId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除阶段</DialogTitle>
            <DialogDescription>
              仅支持删除未开赛的末阶段；删除后将同步清理该阶段关联的占位赛程，已有比赛开赛的阶段禁止删除。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteStageId(null)}>
              取消
            </Button>
            <Button onClick={handleConfirmDeleteStage}>确认删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
