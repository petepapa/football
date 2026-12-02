import * as React from "react";
import { Flame, Plus, TrendingUp } from "lucide-react";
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
import { METRIC_MAP, RANKABLE_METRICS } from "../scoring";
import { createChallenge, useFitnessState } from "../store";
import type { FitnessGradeId, FitnessMetricKey } from "../types";

export function FitnessChallengePage() {
  const state = useFitnessState();
  const [gradeId, setGradeId] = React.useState<FitnessGradeId>("g10");
  const [showNew, setShowNew] = React.useState(false);

  const gradeClasses = state.classes.filter((c) => c.gradeId === gradeId);
  const [challengerClassId, setChallengerClassId] = React.useState(gradeClasses[0]?.id ?? "c10-3");
  const [targetClassId, setTargetClassId] = React.useState<string>("self");
  const [focusMetric, setFocusMetric] = React.useState<FitnessMetricKey>("sprint50m");
  const [trainDays, setTrainDays] = React.useState(14);
  const [date, setDate] = React.useState("2026-12-12");
  const [note, setNote] = React.useState("体育课与大课间专项强化训练后复测挑战");

  // 基于预选赛计算各运动表现项目的全年级薄弱项诊断
  const weakDiagnosis = React.useMemo(() => {
    const gradeStudentIds = new Set(
      state.students.filter((s) => s.gradeId === gradeId).map((s) => s.id)
    );
    const preRecs = state.roundRecords.filter(
      (r) => r.source === "official_pre" && gradeStudentIds.has(r.studentId)
    );
    return RANKABLE_METRICS.map((m) => {
      const vals = preRecs
        .map((r) => r.metricScores[m.key])
        .filter((v): v is number => typeof v === "number");
      const avg = vals.length
        ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1))
        : 0;
      return { metric: m, avg };
    }).sort((a, b) => a.avg - b.avg);
  }, [gradeId, state.roundRecords, state.students]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createChallenge({
      gradeId,
      challengerClassId,
      targetClassId,
      focusMetric,
      trainIntervalDays: trainDays,
      date,
      note,
    });
    toast.success("已发起班级挑战赛，进入训练间隔期");
    setShowNew(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {state.grades.map((g) => (
            <Button
              key={g.id}
              size="sm"
              variant={gradeId === g.id ? "default" : "outline"}
              onClick={() => {
                setGradeId(g.id);
                const first = state.classes.find((c) => c.gradeId === g.id);
                if (first) setChallengerClassId(first.id);
              }}
            >
              {g.name}
            </Button>
          ))}
        </div>
        <Button size="sm" onClick={() => setShowNew(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          发起班级挑战
        </Button>
      </div>

      {/* 预选赛薄弱项自动诊断 */}
      <Card className="surface">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-[15px]">
            <TrendingUp className="h-4 w-4 text-primary" />
            预选赛薄弱项诊断（推荐作为挑战赛重点项目）
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {weakDiagnosis.map((item, idx) => (
            <div
              key={item.metric.key}
              className={`rounded-xl border p-3.5 ${
                idx < 2 ? "border-amber-300 bg-amber-50/50 dark:bg-amber-950/30" : "bg-card"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold">{item.metric.label}</span>
                {idx < 2 && (
                  <Badge variant="outline" className="border-amber-400 text-[10px] text-amber-700">
                    薄弱重点
                  </Badge>
                )}
              </div>
              <div className="mt-2 text-[20px] font-bold text-primary">{item.avg} 分</div>
              <div className="text-[11px] text-muted-foreground">预选赛年级平均得分</div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 挑战赛记录 */}
      <div className="grid gap-4">
        {state.challenges.map((ch) => {
          const challenger = state.classes.find((c) => c.id === ch.challengerClassId)?.name;
          const target =
            ch.targetClassId === "self"
              ? "向本班历史最好成绩挑战"
              : state.classes.find((c) => c.id === ch.targetClassId)?.name;
          const delta =
            ch.afterAvg !== undefined
              ? Number((ch.afterAvg - ch.beforeAvg).toFixed(1))
              : undefined;

          return (
            <Card key={ch.id} className="surface">
              <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Flame className="h-4 w-4 text-amber-500" />
                    <span className="font-semibold">{challenger}</span>
                    <span className="text-muted-foreground">→</span>
                    <span className="font-medium">{target}</span>
                    <Badge variant="outline">{METRIC_MAP[ch.focusMetric].label}</Badge>
                    <Badge variant={ch.status === "已完成" ? "default" : "secondary"}>
                      {ch.status}
                    </Badge>
                  </div>
                  <div className="text-[12px] text-muted-foreground">
                    训练间隔期：{ch.trainIntervalDays} 天 · 复测日期：{ch.date} · {ch.note}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4 text-right">
                  <div>
                    <div className="text-[11px] text-muted-foreground">挑战前均分</div>
                    <div className="font-semibold">{ch.beforeAvg}</div>
                  </div>
                  {ch.afterAvg !== undefined && (
                    <div>
                      <div className="text-[11px] text-muted-foreground">刷新后均分</div>
                      <div className="font-bold text-emerald-600">
                        {ch.afterAvg}（+{delta}）
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>发起班级挑战赛</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3.5 text-[13px]">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>发起班级</Label>
                <select
                  value={challengerClassId}
                  onChange={(e) => setChallengerClassId(e.target.value)}
                  className="flex h-9 w-full rounded-md border bg-background px-2.5"
                >
                  {gradeClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>挑战目标</Label>
                <select
                  value={targetClassId}
                  onChange={(e) => setTargetClassId(e.target.value)}
                  className="flex h-9 w-full rounded-md border bg-background px-2.5"
                >
                  <option value="self">本班自我突破</option>
                  {gradeClasses
                    .filter((c) => c.id !== challengerClassId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        挑战 {c.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>聚焦项目（仅限运动表现）</Label>
                <select
                  value={focusMetric}
                  onChange={(e) => setFocusMetric(e.target.value as FitnessMetricKey)}
                  className="flex h-9 w-full rounded-md border bg-background px-2.5"
                >
                  {RANKABLE_METRICS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>训练间隔天数</Label>
                <Input
                  type="number"
                  min={5}
                  value={trainDays}
                  onChange={(e) => setTrainDays(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>挑战测试日期</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>训练安排说明</Label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowNew(false)}>
                取消
              </Button>
              <Button type="submit">创建挑战</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
