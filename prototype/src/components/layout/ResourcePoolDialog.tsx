import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  removeBlackout,
  upsertBlackout,
  upsertTimeSlot,
  upsertVenue,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";

type ResourceTab = "venues" | "slots" | "blackouts";

export function ResourcePoolDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { venues, timeSlots, blackouts } = usePrototypeState();
  const [tab, setTab] = React.useState<ResourceTab>("venues");

  // 新增行内表单
  const [adding, setAdding] = React.useState(false);
  const [f1, setF1] = React.useState("");
  const [f2, setF2] = React.useState("");
  const [f3, setF3] = React.useState("");

  const startAdd = (currentTab: ResourceTab) => {
    setAdding(true);
    if (currentTab === "venues") {
      setF1("");
      setF2("五人制");
      setF3("午间与放学后可用");
    } else if (currentTab === "slots") {
      setF1("");
      setF2("15:30–16:00");
      setF3("单场 25 分钟");
    } else {
      setF1("2026-12-06");
      setF2("");
      setF3("");
    }
  };

  const handleSave = () => {
    if (!f1.trim()) {
      toast.warning("请填写必填内容");
      return;
    }
    if (tab === "venues") {
      upsertVenue({
        id: `v-${Date.now()}`,
        name: f1.trim(),
        type: f2,
        note: f3.trim() || "全天可用",
        status: "可用",
      });
      toast.success(`已新增场地「${f1.trim()}」，排期时立即可选`);
    } else if (tab === "slots") {
      upsertTimeSlot({
        id: `slot-${Date.now()}`,
        name: f1.trim(),
        time: f2.trim(),
        note: f3.trim() || "单场 25 分钟",
      });
      toast.success(`已新增可比赛时段「${f1.trim()}」`);
    } else {
      upsertBlackout({
        id: `b-${Date.now()}`,
        range: f1.trim(),
        reason: f2.trim() || "校内活动",
      });
      toast.success(`已新增禁赛日「${f1.trim()}」，排期将自动阻断`);
    }
    setAdding(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[700px]">
        <DialogHeader>
          <DialogTitle>场地、时段与禁赛日设置（赛季共享）</DialogTitle>
          <DialogDescription>
            系统已预设常用场地与午间/放学后时段，在此调整后全赛季各设项排期立即生效并实时校验冲突。
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => {
            setTab(v as ResourceTab);
            setAdding(false);
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="venues">场地（{venues.length}）</TabsTrigger>
              <TabsTrigger value="slots">可比赛时段（{timeSlots.length}）</TabsTrigger>
              <TabsTrigger value="blackouts">禁赛日（{blackouts.length}）</TabsTrigger>
            </TabsList>
            <Button size="sm" variant="outline" onClick={() => startAdd(tab)}>
              <Plus className="h-3.5 w-3.5" />
              新增
            </Button>
          </div>

          {adding && (
            <div className="mt-3 grid gap-2.5 rounded-lg border bg-muted/40 p-3">
              {tab === "venues" && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="grid gap-1">
                    <Label className="text-[11px]">场地名称</Label>
                    <Input value={f1} onChange={(e) => setF1(e.target.value)} placeholder="如：南侧半场" />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-[11px]">人制类型</Label>
                    <Select value={f2} onChange={(e) => setF2(e.target.value)}>
                      <option>五人制</option>
                      <option>七人制</option>
                      <option>八人制</option>
                      <option>十一人制</option>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-[11px]">可用说明</Label>
                    <Input value={f3} onChange={(e) => setF3(e.target.value)} placeholder="如：午间可用" />
                  </div>
                </div>
              )}
              {tab === "slots" && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="grid gap-1">
                    <Label className="text-[11px]">时段名称</Label>
                    <Input value={f1} onChange={(e) => setF1(e.target.value)} placeholder="如：大课间" />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-[11px]">起止时间</Label>
                    <Input value={f2} onChange={(e) => setF2(e.target.value)} placeholder="如：15:30–16:00" />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-[11px]">说明</Label>
                    <Input value={f3} onChange={(e) => setF3(e.target.value)} placeholder="单场 25 分钟" />
                  </div>
                </div>
              )}
              {tab === "blackouts" && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="grid gap-1">
                    <Label className="text-[11px]">禁赛日期（MM-DD 或 YYYY-MM-DD）</Label>
                    <Input value={f1} onChange={(e) => setF1(e.target.value)} placeholder="如：2026-12-06" />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-[11px]">原因</Label>
                    <Input value={f2} onChange={(e) => setF2(e.target.value)} placeholder="如：校级活动 / 检测" />
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
                  取消
                </Button>
                <Button size="sm" onClick={handleSave}>
                  确认添加
                </Button>
              </div>
            </div>
          )}

          <TabsContent value="venues" className="mt-3">
            <div className="max-h-[260px] overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>场地</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>可用说明</TableHead>
                    <TableHead>状态</TableHead>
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="slots" className="mt-3">
            <div className="max-h-[260px] overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>时段</TableHead>
                    <TableHead>起止时间</TableHead>
                    <TableHead>说明</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {timeSlots.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.time}</TableCell>
                      <TableCell className="text-muted-foreground">{s.note}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="blackouts" className="mt-3">
            <div className="max-h-[260px] overflow-auto rounded-lg border">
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
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="删除禁赛日"
                          onClick={() => {
                            removeBlackout(b.id);
                            toast.info(`已移除禁赛日「${b.range}」`);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>完成</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
