import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarClock, ImagePlus, MapPin, Pencil, ShieldBan } from "lucide-react";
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
import { formatBlackoutRange, usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const COVER_THEMES = [
  { label: "绿茵深青", bg: "from-emerald-900 via-emerald-700 to-emerald-500" },
  { label: "阳光赛场", bg: "from-teal-900 via-emerald-800 to-lime-600" },
  { label: "夜战灯光", bg: "from-slate-900 via-emerald-900 to-teal-700" },
];

export function SeasonPage() {
  const navigate = useNavigate();
  const { venues, timeSlots, blackouts, regularWeekdays } = usePrototypeState();
  const [editOpen, setEditOpen] = React.useState(false);
  const [coverIdx, setCoverIdx] = React.useState(0);

  const initial = {
    name: season.name,
    term: season.term,
    start: season.start,
    end: season.end,
    school: season.school,
    signature: season.school,
  };
  const [info, setInfo] = React.useState(initial);
  const [draft, setDraft] = React.useState(initial);

  const openEdit = () => {
    setDraft(info);
    setEditOpen(true);
  };
  const saveEdit = () => {
    setInfo(draft);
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
              ["常规比赛日", regularWeekdays.length === 5 ? "周一至周五" : regularWeekdays.join("、")],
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

      {/* 轻量摘要：直达独立的「场地与时段」页 */}
      <Card className="surface">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-4">
          <div>
            <CardTitle>赛季场地与时段（全设项共享）</CardTitle>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              已预设默认场地与时段，排赛程前可前往独立的「场地与时段」页细化管理。
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate("/football/resources")}>
            管理场地与时段
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border p-3.5">
            <div className="flex items-center justify-between text-[12px] font-medium">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                可用场地
              </span>
              <Badge variant="secondary">{venues.filter((v) => v.status === "可用").length} 块</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {venues.map((v) => (
                <Badge key={v.id} variant="outline" className="text-[11px] font-normal">
                  {v.name}（{v.supportedFormats.join("/")}）
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-3.5">
            <div className="flex items-center justify-between text-[12px] font-medium">
              <span className="flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-primary" />
                开放时段
              </span>
              <Badge variant="secondary">{timeSlots.length} 个</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {timeSlots.map((s) => (
                <Badge key={s.id} variant="outline" className="text-[11px] font-normal">
                  {s.name} {s.startTime}–{s.endTime}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-3.5">
            <div className="flex items-center justify-between text-[12px] font-medium">
              <span className="flex items-center gap-1.5">
                <ShieldBan className="h-3.5 w-3.5 text-amber-600" />
                特殊禁赛日
              </span>
              <Badge variant="warning">{blackouts.length} 处</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {blackouts.map((b) => (
                <Badge key={b.id} variant="outline" className="text-[11px] font-normal">
                  {formatBlackoutRange(b)}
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
            <DialogDescription>保存后立即生效。</DialogDescription>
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              取消
            </Button>
            <Button onClick={saveEdit}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
