import * as React from "react";
import { CheckCircle2, Lock, Plus, ShieldAlert, Sparkles } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { PRESET_FEATURED_LIBRARY } from "../data";
import { STANDARD_METRICS } from "../scoring";
import { addFeaturedEvent, approveFeaturedEvent, useFitnessState } from "../store";
import type { FeaturedScoringMode } from "../types";

export function FitnessEventsPage() {
  const { featuredEvents } = useFitnessState();
  const [showCustomModal, setShowCustomModal] = React.useState(false);
  const [customName, setCustomName] = React.useState("");
  const [customMode, setCustomMode] = React.useState<FeaturedScoringMode>("计数");
  const [customUnit, setCustomUnit] = React.useState("次");

  const handleAddPreset = (preset: (typeof PRESET_FEATURED_LIBRARY)[number]) => {
    if (featuredEvents.some((e) => e.name === preset.name)) {
      toast.info(`「${preset.name}」已在当前赛季特色赛道中`);
      return;
    }
    const res = addFeaturedEvent({
      ...preset,
      approved: true,
      approvalNote: "从平台预置特色库选用",
    });
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) {
      toast.error("请输入自建特色项目名称");
      return;
    }
    const res = addFeaturedEvent({
      name: customName.trim(),
      category: "学校自建",
      scoringMode: customMode,
      unit: customUnit.trim() || "分",
      sourcePriority: 3,
      approved: false,
      approvalNote: "待专员安全备案审核",
      isolatedFromReport: true,
      personalOnly: true,
    });
    if (res.ok) {
      toast.success("已提交学校自建特色项目备案申请");
      setCustomName("");
      setShowCustomModal(false);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* 赛道一：国家体质健康标准必做项目 */}
      <Card className="surface">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-[15px]">
                赛道一：国家体质健康标准必做项目（高中口径 · 权重合计 100%）
              </CardTitle>
              <p className="mt-1 text-[12px] text-muted-foreground">
                测法与评分表完全沿用《国家学生体质健康标准（2014 修订）》；身体形态/机能类照测照报，严禁进联赛榜。
              </p>
            </div>
            <Badge variant="outline" className="gap-1">
              <Lock className="h-3 w-3" />
              国标口径锁定
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>测试项目</TableHead>
                <TableHead>类别</TableHead>
                <TableHead>国标权重</TableHead>
                <TableHead>计量单位</TableHead>
                <TableHead>是否进联赛排名</TableHead>
                <TableHead>业务约束说明</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {STANDARD_METRICS.map((m) => (
                <TableRow key={m.key}>
                  <TableCell className="font-medium">
                    {m.label}
                    {m.genderNote && (
                      <div className="text-[11px] text-muted-foreground">{m.genderNote}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{m.category}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-[12px]">{Math.round(m.weight * 100)}%</TableCell>
                  <TableCell>{m.unit}</TableCell>
                  <TableCell>
                    {m.rankable ? (
                      <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300">
                        可排名 · 可挑战
                      </Badge>
                    ) : (
                      <Badge variant="destructive">禁止进联赛榜（仅上报）</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">{m.note}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 赛道二：学校特色项目 */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="surface">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-[15px]">
                赛道二：学校自选特色项目（{featuredEvents.length} / 3 项 · 仅个人参与）
              </CardTitle>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                一期采用「独立榜单（方案 A）」：单独出榜，不掺入体测主榜，字段与国标上报完全隔离。
              </p>
            </div>
            <Button size="sm" onClick={() => setShowCustomModal(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              自建报备
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {featuredEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{ev.name}</span>
                    <Badge variant="outline">{ev.category}</Badge>
                    <Badge variant="secondary">
                      {ev.scoringMode}（{ev.unit}）
                    </Badge>
                    <Badge className="bg-sky-50 text-sky-700 hover:bg-sky-50 dark:bg-sky-950/60 dark:text-sky-300">
                      不进国标上报
                    </Badge>
                  </div>
                  <div className="text-[11.5px] text-muted-foreground">
                    来源优先级 #{ev.sourcePriority} · 个人独立完成累计班级均分 · {ev.approvalNote}
                  </div>
                </div>
                {ev.approved ? (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                    已核准生效
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      approveFeaturedEvent(ev.id);
                      toast.success(`已备案核准「${ev.name}」`);
                    }}
                  >
                    专员核准备案
                  </Button>
                )}
              </div>
            ))}

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-[11.5px] text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                特色边界红线：不替代国标体测、不进上报导出、仅限个人参与（不收团队协作对抗项）、高风险项目不予报备、不推销器材。
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-1.5 text-[15px]">
              <Sparkles className="h-4 w-4 text-primary" />
              平台预置特色项目库（一键选用）
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {PRESET_FEATURED_LIBRARY.map((p) => {
              const added = featuredEvents.some((e) => e.name === p.name);
              return (
                <div
                  key={p.name}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5"
                >
                  <div>
                    <div className="text-[12.5px] font-medium">{p.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {p.category} · {p.scoringMode}（{p.unit}）
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={added ? "secondary" : "outline"}
                    disabled={added}
                    onClick={() => handleAddPreset(p)}
                  >
                    {added ? "已选用" : "添加"}
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Dialog open={showCustomModal} onOpenChange={setShowCustomModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>学校自建特色项目报备</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitCustom} className="space-y-4">
            <div className="space-y-1.5">
              <Label>项目名称（仅限个人独立完成，如：校园定向折返跑）</Label>
              <Input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="输入项目名称（输入“攀岩”可测试安全红线拦截）"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>计分方式</Label>
                <select
                  value={customMode}
                  onChange={(e) => setCustomMode(e.target.value as FeaturedScoringMode)}
                  className="flex h-9 w-full rounded-md border bg-background px-3 text-[13px]"
                >
                  <option value="计时">计时</option>
                  <option value="计数">计数</option>
                  <option value="达标">达标</option>
                  <option value="评委评分">评委评分</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>计量单位</Label>
                <Input
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  placeholder="次 / 秒 / 分"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCustomModal(false)}>
                取消
              </Button>
              <Button type="submit">提交安全备案</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
