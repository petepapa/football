import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarClock,
  Check,
  MapPin,
  Pencil,
  Plus,
  ShieldBan,
  Trash2,
} from "lucide-react";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  calcDurationMinutes,
  formatBlackoutRange,
  removeBlackout,
  removeTimeSlot,
  setRegularWeekdays,
  upsertBlackout,
  upsertTimeSlot,
  upsertVenue,
  usePrototypeState,
  type TimeSlotItem,
  type VenueItem,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ALL_FORMATS = ["五人制", "七人制", "八人制", "十一人制"];
const ALL_WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export function ResourcesPage() {
  const navigate = useNavigate();
  const { venues, timeSlots, blackouts, regularWeekdays } = usePrototypeState();

  // 场地弹窗
  const [venueOpen, setVenueOpen] = React.useState(false);
  const [editingVenueId, setEditingVenueId] = React.useState<string | null>(null);
  const [vName, setVName] = React.useState("");
  const [vFormats, setVFormats] = React.useState<string[]>(["五人制"]);
  const [vStatus, setVStatus] = React.useState<"可用" | "停用">("可用");
  const [vNote, setVNote] = React.useState("");

  // 时段弹窗
  const [slotOpen, setSlotOpen] = React.useState(false);
  const [editingSlotId, setEditingSlotId] = React.useState<string | null>(null);
  const [sName, setSName] = React.useState("");
  const [sStart, setSStart] = React.useState("15:30");
  const [sEnd, setSEnd] = React.useState("16:00");
  const [sWeekdays, setSWeekdays] = React.useState<string[]>(ALL_WEEKDAYS.slice(0, 5));
  const [sVenueIds, setSVenueIds] = React.useState<string[]>([]);

  // 特殊禁赛日弹窗
  const [blackoutOpen, setBlackoutOpen] = React.useState(false);
  const [bStart, setBStart] = React.useState("2026-12-06");
  const [bEnd, setBEnd] = React.useState("2026-12-06");
  const [bReason, setBReason] = React.useState("");

  const activeVenues = venues.filter((v) => v.status === "可用");
  const activeVenueIds = new Set(activeVenues.map((v) => v.id));
  const dailyCapacity = timeSlots.reduce(
    (sum, s) => sum + s.venueIds.filter((id) => activeVenueIds.has(id)).length,
    0
  );

  const openCreateVenue = () => {
    setEditingVenueId(null);
    setVName("");
    setVFormats(["五人制"]);
    setVStatus("可用");
    setVNote("");
    setVenueOpen(true);
  };

  const openEditVenue = (v: VenueItem) => {
    setEditingVenueId(v.id);
    setVName(v.name);
    setVFormats(v.supportedFormats);
    setVStatus(v.status);
    setVNote(v.note ?? "");
    setVenueOpen(true);
  };

  const handleSaveVenue = () => {
    if (!vName.trim() || vFormats.length === 0) {
      toast.warning("请填写场地名称并至少选择一种兼容人制");
      return;
    }
    upsertVenue({
      id: editingVenueId ?? `v-${Date.now()}`,
      name: vName.trim(),
      supportedFormats: ALL_FORMATS.filter((f) => vFormats.includes(f)),
      status: vStatus,
      note: vNote.trim(),
    });
    setVenueOpen(false);
    toast.success(
      vStatus === "停用"
        ? `已停用「${vName.trim()}」（已有排期不会删除，将在赛程页标出冲突提示）`
        : `已保存场地「${vName.trim()}」`
    );
  };

  const openCreateSlot = () => {
    setEditingSlotId(null);
    setSName("");
    setSStart("15:30");
    setSEnd("16:00");
    setSWeekdays(regularWeekdays.length ? regularWeekdays : ALL_WEEKDAYS.slice(0, 5));
    setSVenueIds(activeVenues.map((v) => v.id));
    setSlotOpen(true);
  };

  const openEditSlot = (s: TimeSlotItem) => {
    setEditingSlotId(s.id);
    setSName(s.name);
    setSStart(s.startTime);
    setSEnd(s.endTime);
    setSWeekdays(s.weekdays);
    setSVenueIds(s.venueIds);
    setSlotOpen(true);
  };

  const handleSaveSlot = () => {
    const dur = calcDurationMinutes(sStart, sEnd);
    if (!sName.trim() || dur <= 0) {
      toast.warning("请填写时段名称与有效的起止时间（结束时间须晚于开始时间）");
      return;
    }
    if (sVenueIds.length === 0) {
      toast.warning("请至少为该时段绑定 1 块开放场地");
      return;
    }
    upsertTimeSlot({
      id: editingSlotId ?? `slot-${Date.now()}`,
      name: sName.trim(),
      startTime: sStart,
      endTime: sEnd,
      weekdays: ALL_WEEKDAYS.filter((d) => sWeekdays.includes(d)),
      venueIds: sVenueIds,
    });
    setSlotOpen(false);
    toast.success(`已保存时段「${sName.trim()}」（${dur} 分钟 · 开放 ${sVenueIds.length} 块场地）`);
  };

  const handleSaveBlackout = () => {
    if (!bStart.trim() || !bReason.trim()) {
      toast.warning("请填写禁赛日期与原因");
      return;
    }
    const end = bEnd.trim() || bStart.trim();
    upsertBlackout({
      id: `b-${Date.now()}`,
      startDate: bStart.trim(),
      endDate: end < bStart.trim() ? bStart.trim() : end,
      reason: bReason.trim(),
    });
    setBlackoutOpen(false);
    setBReason("");
    toast.success("已新增特殊禁赛日（自动排期与调场将实时阻断）");
  };

  const venueNameOf = (id: string) => venues.find((v) => v.id === id)?.name ?? id;

  return (
    <div className="grid gap-5">
      {/* 顶部排期容量总览 + 下一步引导 */}
      <Card className="surface">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-[11px] text-muted-foreground">可用场地</div>
              <div className="mt-0.5 text-[18px] font-semibold leading-none">
                {activeVenues.length} <span className="text-[11px] font-normal text-muted-foreground">/ {venues.length} 块</span>
              </div>
            </div>
            <div className="h-7 w-px bg-border" />
            <div>
              <div className="text-[11px] text-muted-foreground">开放时段</div>
              <div className="mt-0.5 text-[18px] font-semibold leading-none">
                {timeSlots.length} <span className="text-[11px] font-normal text-muted-foreground">个 / 日</span>
              </div>
            </div>
            <div className="h-7 w-px bg-border" />
            <div>
              <div className="text-[11px] text-muted-foreground">单日最大可排</div>
              <div className="mt-0.5 text-[18px] font-semibold leading-none text-primary">
                {dailyCapacity} <span className="text-[11px] font-normal text-muted-foreground">场 / 天</span>
              </div>
            </div>
            <div className="h-7 w-px bg-border" />
            <div>
              <div className="text-[11px] text-muted-foreground">常规比赛日</div>
              <div className="mt-0.5 text-[13px] font-medium">
                每周 {regularWeekdays.length} 天 · 特殊禁赛 {blackouts.length} 处
              </div>
            </div>
          </div>

          <Button size="sm" onClick={() => navigate("/football/schedule")}>
            去排期
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardContent>
      </Card>

      {/* 区块 1：比赛场地 */}
      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              第一步：比赛场地
            </CardTitle>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              支持为每块场地多选兼容人制（如七人制场地同时兼容五人制）；停用场地不会删除已排比赛，仅在排期页标出冲突提醒。
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={openCreateVenue}>
            <Plus className="h-3.5 w-3.5" />
            新增场地
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>场地名称</TableHead>
                <TableHead>兼容人制（可多选）</TableHead>
                <TableHead>备注</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {venues.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="font-medium">{v.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {v.supportedFormats.map((f) => (
                        <Badge key={f} variant="secondary" className="text-[10.5px] font-normal">
                          {f}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{v.note || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={v.status === "可用" ? "success" : "muted"}>{v.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEditVenue(v)}>
                        <Pencil className="h-3 w-3" />
                        编辑
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const next = v.status === "可用" ? "停用" : "可用";
                          upsertVenue({ ...v, status: next });
                          toast.info(
                            next === "停用"
                              ? `已停用「${v.name}」，已有排期将在赛程页标出提示`
                              : `已重新启用「${v.name}」`
                          );
                        }}
                      >
                        {v.status === "可用" ? "停用" : "启用"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 区块 2：开放时段（显式绑定开放场地与适用星期） */}
      <Card className="surface">
        <CardHeader className="flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" />
              第二步：开放时段（绑定可用场地与适用星期）
            </CardTitle>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              明确每个时段开放哪些场地（如午间仅开东场地、放学后开东西两场），系统自动计算可用时长并用于排期校验。
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={openCreateSlot}>
            <Plus className="h-3.5 w-3.5" />
            新增时段
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>时段名称</TableHead>
                <TableHead>起止时间与时长</TableHead>
                <TableHead>适用星期</TableHead>
                <TableHead>开放场地</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {timeSlots.map((s) => {
                const dur = calcDurationMinutes(s.startTime, s.endTime);
                return (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="tabular-nums">
                      <span>
                        {s.startTime}–{s.endTime}
                      </span>
                      <Badge variant="outline" className="ml-2 text-[10px] font-normal">
                        {dur} 分钟
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[12px] text-muted-foreground">
                      {s.weekdays.length === 5 && !s.weekdays.includes("周六") && !s.weekdays.includes("周日")
                        ? "周一至周五"
                        : s.weekdays.join("、")}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {s.venueIds.map((id) => {
                          const disabled = !activeVenueIds.has(id);
                          return (
                            <Badge key={id} variant={disabled ? "warning" : "info"} className="text-[10.5px] font-normal">
                              {venueNameOf(id)}
                              {disabled ? "（已停用）" : ""}
                            </Badge>
                          );
                        })}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openEditSlot(s)}>
                          <Pencil className="h-3 w-3" />
                          编辑
                        </Button>
                        {timeSlots.length > 1 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label="删除时段"
                            onClick={() => {
                              removeTimeSlot(s.id);
                              toast.info(`已删除时段「${s.name}」`);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 区块 3：常规比赛日与特殊禁赛日（解耦两层规则） */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[14px]">第三步：每周常规比赛日</CardTitle>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              未勾选的星期（如周六、周日）默认不排比赛，无需在右侧重复添加禁赛日。
            </p>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              {ALL_WEEKDAYS.map((d) => {
                const active = regularWeekdays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? regularWeekdays.filter((x) => x !== d)
                        : ALL_WEEKDAYS.filter((x) => [...regularWeekdays, d].includes(x));
                      setRegularWeekdays(next);
                      toast.info(`常规比赛日已更新为：${next.length ? next.join("、") : "未选择"}`);
                    }}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] transition-colors",
                      active
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "border-border text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {d}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-1.5 text-[14px]">
                <ShieldBan className="h-4 w-4 text-amber-600" />
                特殊禁赛日（例外日期）
              </CardTitle>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                仅填写教研活动、期中检测、运动会等临时停赛日期或区间。
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setBlackoutOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              新增禁赛日
            </Button>
          </CardHeader>
          <CardContent className="grid gap-2">
            {blackouts.length === 0 ? (
              <div className="rounded-lg border border-dashed py-5 text-center text-[12px] text-muted-foreground">
                暂无特殊禁赛日
              </div>
            ) : (
              blackouts.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-[12px]"
                >
                  <div>
                    <span className="font-medium tabular-nums">{formatBlackoutRange(b)}</span>
                    <span className="ml-2.5 text-muted-foreground">{b.reason}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="删除禁赛日"
                    onClick={() => {
                      removeBlackout(b.id);
                      toast.info(`已移除特殊禁赛日「${formatBlackoutRange(b)}」`);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* 弹窗：新增 / 编辑场地 */}
      <Dialog open={venueOpen} onOpenChange={setVenueOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingVenueId ? "编辑场地" : "新增场地"}</DialogTitle>
            <DialogDescription>场地属于当前赛季，所有设项共享；支持勾选多种兼容人制。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>场地名称</Label>
              <Input value={vName} onChange={(e) => setVName(e.target.value)} placeholder="如：南侧半场" />
            </div>
            <div className="grid gap-1.5">
              <Label>兼容人制（可多选）</Label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_FORMATS.map((f) => {
                  const on = vFormats.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() =>
                        setVFormats((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))
                      }
                      className={cn(
                        "flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[12px] transition-colors",
                        on
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {on && <Check className="h-3 w-3" />}
                      {f}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>状态</Label>
                <Select value={vStatus} onChange={(e) => setVStatus(e.target.value as "可用" | "停用")}>
                  <option value="可用">可用</option>
                  <option value="停用">停用</option>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>备注（选填）</Label>
                <Input value={vNote} onChange={(e) => setVNote(e.target.value)} placeholder="如：靠近教学楼东侧" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVenueOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveVenue}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗：新增 / 编辑开放时段 */}
      <Dialog open={slotOpen} onOpenChange={setSlotOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSlotId ? "编辑开放时段" : "新增开放时段"}</DialogTitle>
            <DialogDescription>结构化设置起止时间，并明确勾选该时段开放哪些场地与星期。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>时段名称</Label>
              <Input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="如：大课间时段" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>开始时间</Label>
                <Input value={sStart} onChange={(e) => setSStart(e.target.value)} placeholder="11:20" />
              </div>
              <div className="grid gap-1.5">
                <Label>结束时间（可用 {calcDurationMinutes(sStart, sEnd)} 分钟）</Label>
                <Input value={sEnd} onChange={(e) => setSEnd(e.target.value)} placeholder="11:45" />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>开放场地（决定该时段可排哪些场地）</Label>
              <div className="flex flex-wrap gap-1.5">
                {venues.map((v) => {
                  const on = sVenueIds.includes(v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        setSVenueIds((prev) => (prev.includes(v.id) ? prev.filter((x) => x !== v.id) : [...prev, v.id]))
                      }
                      className={cn(
                        "flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[12px] transition-colors",
                        on
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {on && <Check className="h-3 w-3" />}
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>适用星期</Label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_WEEKDAYS.map((d) => {
                  const on = sWeekdays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setSWeekdays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))
                      }
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-[11.5px] transition-colors",
                        on
                          ? "border-primary/50 bg-primary/10 font-medium text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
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
            <Button variant="outline" onClick={() => setSlotOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveSlot}>保存时段</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗：新增特殊禁赛日 */}
      <Dialog open={blackoutOpen} onOpenChange={setBlackoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新增特殊禁赛日</DialogTitle>
            <DialogDescription>仅填写临时停赛的例外日期（如校级教研、运动会），周末由常规比赛日自动排除。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>开始日期</Label>
                <Input value={bStart} onChange={(e) => setBStart(e.target.value)} placeholder="2026-12-06" />
              </div>
              <div className="grid gap-1.5">
                <Label>结束日期</Label>
                <Input value={bEnd} onChange={(e) => setBEnd(e.target.value)} placeholder="2026-12-06" />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>禁赛原因</Label>
              <Input value={bReason} onChange={(e) => setBReason(e.target.value)} placeholder="如：全校教研活动 / 期中检测" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBlackoutOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveBlackout}>确认新增</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
