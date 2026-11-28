import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarClock, ImagePlus, MapPin, Pencil, ShieldBan, SlidersHorizontal } from "lucide-react";
import { ResourcePoolDialog } from "@/components/layout/ResourcePoolDialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { season } from "@/lib/data";
import { usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

const COVER_THEMES = [
  { label: "绿茵深青", bg: "from-emerald-900 via-emerald-700 to-emerald-500" },
  { label: "阳光赛场", bg: "from-teal-900 via-emerald-800 to-lime-600" },
  { label: "夜战灯光", bg: "from-slate-900 via-emerald-900 to-teal-700" },
];

function formatWeekdays(days: string[]) {
  if (days.length === 0) return "未设置";
  const sorted = WEEKDAYS.filter((d) => days.includes(d));
  const parts: string[] = [];
  let run: string[] = [];
  const flush = () => {
    if (run.length === 0) return;
    parts.push(run.length >= 3 ? `${run[0]}至${run[run.length - 1]}` : run.join("、"));
    run = [];
  };
  sorted.forEach((d) => {
    if (run.length === 0) {
      run = [d];
      return;
    }
    const prevIndex = WEEKDAYS.indexOf(run[run.length - 1]);
    if (WEEKDAYS.indexOf(d) === prevIndex + 1) {
      run.push(d);
      return;
    }
    flush();
    run = [d];
  });
  flush();
  return parts.join("、");
}

export function SeasonPage() {
  const navigate = useNavigate();
  const { venues, timeSlots, blackouts } = usePrototypeState();
  const [editOpen, setEditOpen] = React.useState(false);
  const [resourceOpen, setResourceOpen] = React.useState(false);
  const [coverIdx, setCoverIdx] = React.useState(0);

  const initial = {
    name: season.name,
    term: season.term,
    start: season.start,
    end: season.end,
    school: season.school,
    signature: season.school,
    days: WEEKDAYS.slice(0, 5),
  };
  const [info, setInfo] = React.useState(initial);
  const [draft, setDraft] = React.useState(initial);

  const openEdit = () => {
    setDraft(info);
    setEditOpen(true);
  };
  const saveEdit = () => {
    setInfo({ ...draft, days: WEEKDAYS.filter((d) => draft.days.includes(d)) });
    setEditOpen(false);
    toast.success("赛事资料已更新");
  };

  return (
    <div className="grid gap-5">
      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-4">
          <CardTitle>赛季基本信息</CardTitle>
          <Button size="sm" variant="outline" onClick={openEdit}>
            <Pencil className="h-3.5 w-3.5" />
            编辑
          </Button>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-[1fr_260px]">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3">
            {[
              ["赛季名称", info.name],
              ["学年 / 学期", info.term],
              ["起止日期", `${info.start} 至 ${info.end}`],
              ["主办学校", info.school],
              ["学校名称（落款）", info.signature],
              ["默认比赛日", formatWeekdays(info.days)],
            ].map(([k, v]) => (
              <div key={k}>
                <div className="text-[11px] text-muted-foreground">{k}</div>
                <div className="mt-1 text-[12.5px] font-medium leading-relaxed">{v}</div>
              </div>
            ))}
          </div>

          <div>
            <div className="text-[11px] text-muted-foreground">赛事封面</div>
            <div
              className={cn(
                "relative mt-2 aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br transition-all",
                COVER_THEMES[coverIdx].bg
              )}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_22%,rgba(255,255,255,0.28),transparent_58%)]" />
              <div className="absolute bottom-2.5 left-3 right-3">
                <div className="text-[10px] text-white/70">2026 秋季 · {COVER_THEMES[coverIdx].label}</div>
                <div className="text-[12px] font-semibold text-white">{info.name}</div>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 w-full"
              onClick={() => {
                const next = (coverIdx + 1) % COVER_THEMES.length;
                setCoverIdx(next);
                toast.info(`已切换封面样式：${COVER_THEMES[next].label}`);
              }}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              更换封面
            </Button>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
              建议 16:9，用于展示站头图与秩序册封面。
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 轻量资源摘要：建赛不强迫配置，排期时也可就地调整 */}
      <Card className="surface">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-4">
          <div>
            <CardTitle>赛季共享资源（已预设默认值）</CardTitle>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              建赛阶段无需逐项维护，也可在「赛程排期」页右上角随排随改。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setResourceOpen(true)}>
              <SlidersHorizontal className="h-3.5 w-3.5" />
              调整场地与时段
            </Button>
            <Button size="sm" variant="ghost" onClick={() => navigate("/schedule")}>
              前往赛程排期
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border p-3.5">
            <div className="flex items-center justify-between text-[12px] font-medium">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                可用场地
              </span>
              <Badge variant="secondary">{venues.length} 块</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {venues.map((v) => (
                <Badge key={v.id} variant="outline" className="text-[11px] font-normal">
                  {v.name} · {v.type}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-3.5">
            <div className="flex items-center justify-between text-[12px] font-medium">
              <span className="flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-primary" />
                可比赛时段
              </span>
              <Badge variant="secondary">{timeSlots.length} 个</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {timeSlots.map((s) => (
                <Badge key={s.id} variant="outline" className="text-[11px] font-normal">
                  {s.name} {s.time}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-3.5">
            <div className="flex items-center justify-between text-[12px] font-medium">
              <span className="flex items-center gap-1.5">
                <ShieldBan className="h-3.5 w-3.5 text-amber-600" />
                禁赛日
              </span>
              <Badge variant="warning">{blackouts.length} 处</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {blackouts.map((b) => (
                <Badge key={b.id} variant="outline" className="text-[11px] font-normal">
                  {b.range}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑赛事资料</DialogTitle>
            <DialogDescription>保存后立即生效；已生成的秩序册需要重新生成。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>赛季名称</Label>
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>学年 / 学期</Label>
              <Input value={draft.term} onChange={(e) => setDraft({ ...draft, term: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>开始日期</Label>
                <Input value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label>结束日期</Label>
                <Input value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>主办学校</Label>
              <Input value={draft.school} onChange={(e) => setDraft({ ...draft, school: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>学校名称（落款）</Label>
              <Input value={draft.signature} onChange={(e) => setDraft({ ...draft, signature: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>默认比赛日</Label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d) => {
                  const on = draft.days.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          days: on ? draft.days.filter((x) => x !== d) : [...draft.days, d],
                        })
                      }
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-[11.5px] transition-colors",
                        on
                          ? "border-primary/40 bg-primary/10 font-medium text-primary"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              取消
            </Button>
            <Button onClick={saveEdit}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ResourcePoolDialog open={resourceOpen} onOpenChange={setResourceOpen} />
    </div>
  );
}
