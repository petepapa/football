import * as React from "react";
import { ImagePlus, Pencil, Plus } from "lucide-react";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { blackouts, season, timeSlots, venues } from "@/lib/data";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

/** 连续三天以上合并为「周一至周五」，短段用顿号 */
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
  const [tab, setTab] = React.useState("venues");
  const [editOpen, setEditOpen] = React.useState(false);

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
  };

  return (
    <div className="grid gap-5">
      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-4">
          <CardTitle>赛事资料</CardTitle>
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
              ["比赛日", formatWeekdays(info.days)],
            ].map(([k, v]) => (
              <div key={k}>
                <div className="text-[11px] text-muted-foreground">{k}</div>
                <div className="mt-1 text-[12.5px] font-medium leading-relaxed">{v}</div>
              </div>
            ))}
          </div>

          <div>
            <div className="text-[11px] text-muted-foreground">赛事封面</div>
            <div className="relative mt-2 aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br from-emerald-900 via-emerald-700 to-emerald-500">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_22%,rgba(255,255,255,0.28),transparent_58%)]" />
              <div className="absolute bottom-2.5 left-3 right-3">
                <div className="text-[10px] text-white/70">2026 秋季</div>
                <div className="text-[12px] font-semibold text-white">校园足球赛季</div>
              </div>
            </div>
            <Button size="sm" variant="outline" className="mt-2 w-full">
              <ImagePlus className="h-3.5 w-3.5" />
              更换封面
            </Button>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
              建议 16:9，用于展示站头图与秩序册封面。
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-4">
          <CardTitle>资源池</CardTitle>
          <Button size="sm" variant="outline">
            <Plus className="h-3.5 w-3.5" />
            新增
          </Button>
        </CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="venues">场地</TabsTrigger>
              <TabsTrigger value="slots">可比赛时段</TabsTrigger>
              <TabsTrigger value="blackouts">禁赛日</TabsTrigger>
            </TabsList>

            <TabsContent value="venues">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>场地</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>可用说明</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {venues.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-medium">{v.name}</TableCell>
                      <TableCell>{v.type}</TableCell>
                      <TableCell className="text-muted-foreground">{v.note}</TableCell>
                      <TableCell>
                        <Badge variant="success">{v.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost">
                          编辑
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="slots">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>时段</TableHead>
                    <TableHead>时间</TableHead>
                    <TableHead>说明</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {timeSlots.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.time}</TableCell>
                      <TableCell className="text-muted-foreground">{s.note}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost">
                          编辑
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="blackouts">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>日期</TableHead>
                    <TableHead>原因</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {blackouts.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-medium">{b.range}</TableCell>
                      <TableCell className="text-muted-foreground">{b.reason}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost">
                          编辑
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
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
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>学年 / 学期</Label>
              <Input
                value={draft.term}
                onChange={(e) => setDraft({ ...draft, term: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>开始日期</Label>
                <Input
                  value={draft.start}
                  onChange={(e) => setDraft({ ...draft, start: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>结束日期</Label>
                <Input
                  value={draft.end}
                  onChange={(e) => setDraft({ ...draft, end: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>主办学校</Label>
              <Input
                value={draft.school}
                onChange={(e) => setDraft({ ...draft, school: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>学校名称（落款）</Label>
              <Input
                value={draft.signature}
                onChange={(e) => setDraft({ ...draft, signature: e.target.value })}
              />
              <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                用于秩序册、奖状与赛事报告的落款。
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label>比赛日</Label>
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
                          days: on
                            ? draft.days.filter((x) => x !== d)
                            : [...draft.days, d],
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
              <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                用于赛程编排的默认可比赛日，未勾选的日期默认不排比赛。
              </p>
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
