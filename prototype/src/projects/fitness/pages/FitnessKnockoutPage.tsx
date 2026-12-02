import * as React from "react";
import {
  CheckCircle2,
  ClipboardEdit,
  History,
  Lock,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/toast";
import { METRIC_MAP } from "../scoring";
import {
  lockKnockoutSample,
  redrawKnockoutRound,
  submitKnockoutMatchScore,
  substituteKnockoutStarter,
  useFitnessState,
} from "../store";
import type { KnockoutPairing, KnockoutTeamSample, StratumTier } from "../types";

const TIER_LABEL: Record<StratumTier, string> = {
  high: "高分组(前1/3)",
  mid: "中分组(中1/3)",
  low: "低分组(后1/3)",
};

export function FitnessKnockoutPage() {
  const state = useFitnessState();
  const [roundNo, setRoundNo] = React.useState<1 | 2>(2);
  const [selectedSampleId, setSelectedSampleId] = React.useState<string | null>(null);
  const [subTarget, setSubTarget] = React.useState<{
    sample: KnockoutTeamSample;
    starterId: string;
    starterName: string;
    tier: StratumTier;
  } | null>(null);
  const [reserveId, setReserveId] = React.useState("");
  const [subReason, setSubReason] = React.useState("赛前身体不适，班主任申请同层替补顶替");

  const [scoringPairing, setScoringPairing] = React.useState<KnockoutPairing | null>(null);
  const [homeScore, setHomeScore] = React.useState("266.5");
  const [awayScore, setAwayScore] = React.useState("261.0");
  const [tieNote, setTieNote] = React.useState("平局顺位比对：单项最高分高一(3)班胜出");

  const roundSamples = state.knockoutSamples.filter((s) => s.roundNo === roundNo);
  const roundPairings = state.knockoutPairings.filter((p) => p.roundNo === roundNo);

  const rangeDiff = React.useMemo(() => {
    const vals = roundSamples.map((s) => s.sampleAvgScore);
    return vals.length >= 2 ? Number((Math.max(...vals) - Math.min(...vals)).toFixed(1)) : 0;
  }, [roundSamples]);

  const activeSample =
    roundSamples.find((s) => s.id === selectedSampleId) ?? roundSamples[0];

  const handleRedraw = () => {
    const res = redrawKnockoutRound("g10", roundNo);
    toast.success(
      `已按分层规则重新抽样第 ${roundNo} 轮（队间极差 ${res.rangeDiff} 分，已写入留痕）`
    );
  };

  const handleSubmitSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTarget || !reserveId) return;
    const res = substituteKnockoutStarter({
      sampleId: subTarget.sample.id,
      starterStudentId: subTarget.starterId,
      reserveStudentId: reserveId,
      reason: subReason,
    });
    if (res.ok) {
      toast.success(res.message);
      setSubTarget(null);
    } else {
      toast.error(res.message);
    }
  };

  const handleSaveScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoringPairing) return;
    submitKnockoutMatchScore({
      pairingId: scoringPairing.id,
      homeScore: Number(homeScore),
      awayScore: Number(awayScore),
      tieBreakerNote: Number(homeScore) === Number(awayScore) ? tieNote : undefined,
    });
    toast.success(`已录入 ${scoringPairing.code} 成绩（仅竞赛展示，不进上报）`);
    setScoringPairing(null);
  };

  return (
    <div className="space-y-6">
      {/* 算法规范摘要与轮次切换 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>高一年级（6 班示范）</Badge>
            <span className="text-[13px] font-semibold">
              分层抽样淘汰赛：10 主力（男5女5）+ 6 替补（每层各1）· 不设让分 · 每轮换人
            </span>
          </div>
          <div className="text-[11.5px] text-muted-foreground">
            校验标准：代表队均分与班均分差 ≤ 3.0 分；全年级队间极差 ≤ 6.0 分（当前第 {roundNo} 轮极差{" "}
            <strong className="text-primary">{rangeDiff} 分</strong>）。淘汰赛成绩不进国标上报。
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={roundNo === 1 ? "default" : "outline"}
            onClick={() => setRoundNo(1)}
          >
            第 1 轮（6 进 3）
          </Button>
          <Button
            size="sm"
            variant={roundNo === 2 ? "default" : "outline"}
            onClick={() => setRoundNo(2)}
          >
            第 2 轮（3 队含 1 轮空）
          </Button>
          <Button size="sm" variant="outline" onClick={handleRedraw}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            重新分层抽样
          </Button>
        </div>
      </div>

      {/* 对阵与轮空展示 */}
      <div className="grid gap-4 md:grid-cols-3">
        {roundPairings.map((p) => {
          const homeName = state.classes.find((c) => c.id === p.homeClassId)?.name;
          const awayName =
            p.awayClassId === "BYE"
              ? "轮空（直接晋级）"
              : state.classes.find((c) => c.id === p.awayClassId)?.name;

          return (
            <Card key={p.id} className="surface">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{p.code}</Badge>
                  <Badge variant={p.status === "FINISHED" ? "default" : "secondary"}>
                    {p.awayClassId === "BYE" ? "轮空晋级" : p.status === "FINISHED" ? "已完赛" : "待开赛"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-[12.5px]">
                <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
                  <span className="font-semibold">{homeName}</span>
                  <span className="font-mono font-bold text-primary">
                    {p.homeScore ?? (p.awayClassId === "BYE" ? "轮空" : "-")}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
                  <span className={p.awayClassId === "BYE" ? "text-muted-foreground" : "font-semibold"}>
                    {awayName}
                  </span>
                  <span className="font-mono font-bold text-primary">
                    {p.awayScore ?? "-"}
                  </span>
                </div>

                {p.byeReason && (
                  <div className="rounded-lg bg-emerald-50/70 p-2 text-[11px] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {p.byeReason}
                  </div>
                )}

                <div className="flex flex-wrap gap-1">
                  {p.metrics.map((mk) => (
                    <Badge key={mk} variant="secondary" className="text-[10px]">
                      {METRIC_MAP[mk].label}
                    </Badge>
                  ))}
                </div>

                {p.awayClassId !== "BYE" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setScoringPairing(p);
                      setHomeScore(String(p.homeScore ?? 266.5));
                      setAwayScore(String(p.awayScore ?? 261.0));
                    }}
                  >
                    <ClipboardEdit className="mr-1.5 h-3.5 w-3.5" />
                    {p.status === "FINISHED" ? "查看 / 更正比分" : "录入本场成绩"}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 抽样代表队详情（10主力 + 6替补 + 随机种子 + 同层替补顶替） */}
      <div className="grid gap-5 lg:grid-cols-[290px_1fr]">
        <Card className="surface h-fit">
          <CardHeader className="pb-2">
            <CardTitle className="text-[14px]">本轮参赛代表队（点选核对）</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {roundSamples.map((sp) => {
              const clsName = state.classes.find((c) => c.id === sp.classId)?.name;
              const isSelected = activeSample?.id === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSelectedSampleId(sp.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    isSelected ? "border-primary bg-primary/5" : "hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{clsName}</span>
                    {sp.locked ? (
                      <Badge variant="secondary" className="gap-1 text-[10px]">
                        <Lock className="h-2.5 w-2.5" />
                        已锁定
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">
                        赛前可调替补
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
                    <span>队均 {sp.sampleAvgScore} / 班均 {sp.classAvgScore}</span>
                    <span className={sp.diffFromClass <= 3 ? "text-emerald-600" : "text-amber-600"}>
                      差 {sp.diffFromClass} 分
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                    Seed: {sp.seed} · 重抽 {sp.redrawCount} 次
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {activeSample && (
          <Card className="surface">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-[15px]">
                  {state.classes.find((c) => c.id === activeSample.classId)?.name} · 第{" "}
                  {activeSample.roundNo} 轮分层名单（10 主力 + 6 替补）
                </CardTitle>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
                  <span className="font-mono">随机种子 Seed: {activeSample.seed}</span>
                  <span>·</span>
                  <span>代表性偏差 {activeSample.diffFromClass} 分（标准 ≤3.0）</span>
                  <span>·</span>
                  <span>
                    未参赛优先轮换：
                    {activeSample.starters.filter((s) => !s.previouslyPlayed).length}/10 人本赛季首次上场
                  </span>
                </div>
              </div>
              {!activeSample.locked && (
                <Button
                  size="sm"
                  onClick={() => {
                    lockKnockoutSample(activeSample.id);
                    toast.success("已开赛锁定本队名单，赛中不可再更换");
                  }}
                >
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                  开赛锁定名单
                </Button>
              )}
            </CardHeader>

            <CardContent className="space-y-5">
              <div>
                <div className="mb-2 text-[12.5px] font-semibold">主力 10 人（男 5 + 女 5）</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {activeSample.starters.map((st) => (
                    <div
                      key={st.slotId}
                      className="flex items-center justify-between rounded-lg border px-3 py-2 text-[12px]"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 font-medium">
                          <span>{st.studentName}</span>
                          <Badge variant="outline" className="text-[10px]">
                            {st.gender} · {TIER_LABEL[st.tier]}
                          </Badge>
                        </div>
                        <div className="text-[10.5px] text-muted-foreground">
                          预选全能 {st.preTotalScore} 分 · {st.previouslyPlayed ? "曾出场" : "首次出场"}
                        </div>
                      </div>
                      {!activeSample.locked && activeSample.reserves.length > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[11px] text-primary"
                          onClick={() => {
                            const sameTierReserve = activeSample.reserves.find(
                              (r) => r.tier === st.tier && r.gender === st.gender
                            ) ?? activeSample.reserves[0];
                            setReserveId(sameTierReserve.studentId);
                            setSubTarget({
                              sample: activeSample,
                              starterId: st.studentId,
                              starterName: st.studentName,
                              tier: st.tier,
                            });
                          }}
                        >
                          <UserCheck className="mr-1 h-3 w-3" />
                          替补顶替
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[12.5px] font-semibold">
                  替补 6 人（男 3 + 女 3 · 每层各 1 人 · 未顶替不计入本场成绩）
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {activeSample.reserves.map((r) => (
                    <div
                      key={r.slotId}
                      className="rounded-lg border border-dashed bg-muted/25 px-3 py-2 text-[12px]"
                    >
                      <div className="font-medium">
                        {r.studentName}（{r.gender}）
                      </div>
                      <div className="text-[10.5px] text-muted-foreground">
                        {TIER_LABEL[r.tier]} · 预选 {r.preTotalScore} 分
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {activeSample.substitutions.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-[12px] dark:bg-amber-950/30">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold">
                    <History className="h-3.5 w-3.5" />
                    赛前替补顶替留痕
                  </div>
                  {activeSample.substitutions.map((sub) => (
                    <div key={sub.id} className="text-[11.5px] text-muted-foreground">
                      · [{sub.time}] {sub.inStudentName} 顶替 {sub.outStudentName}（{sub.reason}）
                      {sub.crossTierNote && ` · ${sub.crossTierNote}`}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* 留痕日志 */}
      <Card className="surface">
        <CardHeader className="pb-2">
          <CardTitle className="text-[14px]">抽样、轮空与替补全过程留痕（可追溯可复现）</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 text-[12px]">
          {state.auditLogs.slice(0, 6).map((log) => (
            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-1.5 last:border-b-0">
              <span>
                <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-primary" />
                <strong>{log.action}</strong>
                {log.detail && <span className="text-muted-foreground"> — {log.detail}</span>}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {log.operator} · {log.time}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 替补顶替弹窗 */}
      <Dialog open={Boolean(subTarget)} onOpenChange={() => setSubTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>赛前替补顶替申报（同层顶替优先）</DialogTitle>
          </DialogHeader>
          {subTarget && (
            <form onSubmit={handleSubmitSub} className="space-y-3.5 text-[13px]">
              <div className="rounded-lg bg-muted/50 p-3 text-[12px]">
                被顶替主力：<strong>{subTarget.starterName}</strong>（{TIER_LABEL[subTarget.tier]}）
              </div>
              <div className="space-y-1">
                <Label>选择候补队员</Label>
                <select
                  value={reserveId}
                  onChange={(e) => setReserveId(e.target.value)}
                  className="flex h-9 w-full rounded-md border bg-background px-2.5"
                >
                  {subTarget.sample.reserves.map((r) => (
                    <option key={r.studentId} value={r.studentId}>
                      {r.studentName}（{r.gender} · {TIER_LABEL[r.tier]} · {r.preTotalScore}分
                      {r.tier === subTarget.tier ? " · 同层推荐" : " · 跨层"}）
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>替换原因（必填留痕）</Label>
                <Input value={subReason} onChange={(e) => setSubReason(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setSubTarget(null)}>
                  取消
                </Button>
                <Button type="submit">确认顶替并留痕</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* 淘汰赛录分弹窗 */}
      <Dialog open={Boolean(scoringPairing)} onOpenChange={() => setScoringPairing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>录入抽样淘汰赛成绩（{scoringPairing?.code} · 不让分）</DialogTitle>
          </DialogHeader>
          {scoringPairing && (
            <form onSubmit={handleSaveScore} className="space-y-3.5 text-[13px]">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>{state.classes.find((c) => c.id === scoringPairing.homeClassId)?.name}</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={homeScore}
                    onChange={(e) => setHomeScore(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>{state.classes.find((c) => c.id === scoringPairing.awayClassId)?.name}</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={awayScore}
                    onChange={(e) => setAwayScore(e.target.value)}
                  />
                </div>
              </div>
              {Number(homeScore) === Number(awayScore) && (
                <div className="space-y-1">
                  <Label>平局三级判定（单项最高分 → 预选均分 → 加赛）</Label>
                  <Input value={tieNote} onChange={(e) => setTieNote(e.target.value)} />
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setScoringPairing(null)}>
                  取消
                </Button>
                <Button type="submit">保存本场结果</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
