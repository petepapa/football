import * as React from "react";
import { AlertTriangle, CalendarPlus, Printer } from "lucide-react";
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
import { METRIC_MAP, STANDARD_METRICS } from "../scoring";
import { addScheduleSession, useFitnessState } from "../store";
import type { FitnessGradeId, FitnessMetricKey } from "../types";

export function FitnessSchedulePage() {
  const { grades, classes, sessions, season } = useFitnessState();
  const [showAdd, setShowAdd] = React.useState(false);
  const [showOrderSheet, setShowOrderSheet] = React.useState(false);

  const [title, setTitle] = React.useState("高二集中体测补测专场");
  const [gradeId, setGradeId] = React.useState<FitnessGradeId>("g11");
  const [mode, setMode] = React.useState<"随堂测" | "集中赛会式" | "合并校运会专区">(
    season.mergeWithSportsMeet ? "合并校运会专区" : "集中赛会式"
  );
  const [date, setDate] = React.useState("2026-11-06");
  const [slot, setSlot] = React.useState("14:30 - 16:30");
  const [zone, setZone] = React.useState("校运会体测专区 A1 通道");
  const [selectedMetric, setSelectedMetric] = React.useState<FitnessMetricKey>("enduranceRun");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addScheduleSession({
      title,
      gradeId,
      roundType: "pre",
      mode,
      date,
      slot,
      zone,
      metrics: [selectedMetric],
      status: "已排期",
    });
    if (res.ok) {
      toast.success(res.message);
      setShowAdd(false);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex items-start gap-2.5 text-[12px]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">现场秩序与排测硬规则：</span>
            <span className="text-muted-foreground">
              ① 准备区 + 测试区 + 位置编号分区进场；② 每班配 1 名引导教师；③ 中长跑（1000/800米）不得与高强度项目同日排测。
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowOrderSheet(true)}>
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            预览可打印秩序单
          </Button>
          <Button size="sm" onClick={() => setShowAdd(true)}>
            <CalendarPlus className="mr-1.5 h-3.5 w-3.5" />
            新增排测日程
          </Button>
        </div>
      </div>

      <div className="grid gap-4">
        {sessions.map((s) => {
          const gradeName = grades.find((g) => g.id === s.gradeId)?.name ?? s.gradeId;
          return (
            <Card key={s.id} className="surface">
              <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{gradeName}</Badge>
                    <Badge variant="outline">{s.mode}</Badge>
                    <span className="text-[14px] font-semibold">{s.title}</span>
                  </div>
                  <div className="text-[12px] text-muted-foreground">
                    时间：{s.date} {s.slot} · 分区位置：{s.zone}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {s.metrics.map((mk) => (
                      <Badge key={mk} variant="secondary" className="text-[11px]">
                        {METRIC_MAP[mk]?.label ?? mk}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Badge
                  className={
                    s.status === "已完成"
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : ""
                  }
                  variant={s.status === "已完成" ? "default" : "secondary"}
                >
                  {s.status}
                </Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 新增排测弹窗（自带中长跑冲突检验） */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>新增体测排测日程（自动校验中长跑错日）</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3.5 text-[13px]">
            <div className="space-y-1">
              <Label>场次名称</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>年级</Label>
                <select
                  value={gradeId}
                  onChange={(e) => setGradeId(e.target.value as FitnessGradeId)}
                  className="flex h-9 w-full rounded-md border bg-background px-2.5"
                >
                  {grades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>组织模式</Label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as typeof mode)}
                  className="flex h-9 w-full rounded-md border bg-background px-2.5"
                >
                  <option value="随堂测">随堂测</option>
                  <option value="集中赛会式">集中赛会式</option>
                  <option value="合并校运会专区">合并校运会专区</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>测试日期（高二 11-06 已有挑战赛可测冲突）</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>时段</Label>
                <Input value={slot} onChange={(e) => setSlot(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>测试项目</Label>
              <select
                value={selectedMetric}
                onChange={(e) => setSelectedMetric(e.target.value as FitnessMetricKey)}
                className="flex h-9 w-full rounded-md border bg-background px-2.5"
              >
                {STANDARD_METRICS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>分区与通道编号</Label>
              <Input value={zone} onChange={(e) => setZone(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>
                取消
              </Button>
              <Button type="submit">保存排测日程</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 可打印秩序单预览 */}
      <Dialog open={showOrderSheet} onOpenChange={setShowOrderSheet}>
        <DialogContent className="max-h-[82vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>北京市第十五中学体测联赛 · 现场秩序单（打印张贴版）</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 rounded-xl border bg-muted/20 p-5 text-[12px]">
            <div className="border-b pb-3 text-center">
              <div className="text-[16px] font-bold">北京市第十五中学（高中部）体测联赛秩序单</div>
              <div className="mt-1 text-muted-foreground">
                检录流程：准备区按号列队 → 引导教师带入测试区 → 现场手工记录与核对
              </div>
            </div>
            <div className="space-y-2">
              <div className="font-semibold">一、分班引导教师与分区编排（高一年级示例）</div>
              <div className="grid grid-cols-2 gap-2">
                {classes
                  .filter((c) => c.gradeId === "g10")
                  .map((c, idx) => (
                    <div key={c.id} className="rounded border bg-card p-2">
                      <strong>{c.name}</strong> · 通道 #{idx + 1} · 引导：{c.guideTeacher}
                    </div>
                  ))}
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => {
                  toast.success("已生成《体测联赛现场秩序单.pdf》打印任务");
                  setShowOrderSheet(false);
                }}
              >
                确认打印 / 导出 PDF
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
