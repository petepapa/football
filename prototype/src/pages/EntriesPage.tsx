import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { disciplines, entries } from "@/lib/data";

const rosterBadge = {
  locked: { label: "名单已锁定", variant: "success" as const },
  reviewing: { label: "审核中", variant: "warning" as const },
  pending: { label: "未提交", variant: "muted" as const },
};

export function EntriesPage() {
  const navigate = useNavigate();
  const { disciplineId: paramId } = useParams();
  const [disciplineId, setDisciplineId] = React.useState(paramId ?? "d2");
  const [keyword, setKeyword] = React.useState("");
  const [open, setOpen] = React.useState(false);

  const list = entries.filter(
    (e) => e.disciplineId === disciplineId && (e.shortName.includes(keyword) || e.className.includes(keyword))
  );
  const locked = list.filter((e) => e.rosterStatus === "locked").length;

  return (
    <div className="grid gap-5">

      <div className="grid grid-cols-4 gap-4">
        {[
          ["已登记参赛队", `${list.length}`, "支"],
          ["名单已锁定", `${locked}`, "支"],
          ["名单审核中", `${list.length - locked}`, "支"],
          ["种子队", `${list.filter((e) => e.seed).length}`, "支"],
        ].map(([label, value, unit]) => (
          <Card key={label} className="surface">
            <CardContent className="p-4">
              <div className="text-[11.5px] text-muted-foreground">{label}</div>
              <div className="mt-1 text-[20px] font-semibold leading-none">
                {value}
                <span className="ml-1 text-[11px] font-normal text-muted-foreground">{unit}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="surface">
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Select
                value={disciplineId}
                onChange={(e) => {
                  setDisciplineId(e.target.value);
                  navigate(`/entries/${e.target.value}`);
                }}
                className="w-[190px]"
              >
                {disciplines.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="搜索班级或简称"
                  className="w-[200px] pl-8"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                登记班级
              </Button>
            </div>
          </div>

          <div className="max-h-[520px] overflow-auto rounded-lg border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/40">
                <TableRow>
                  <TableHead>班级</TableHead>
                  <TableHead>简称</TableHead>
                  <TableHead>年级</TableHead>
                  <TableHead>领队</TableHead>
                  <TableHead>教练</TableHead>
                  <TableHead>名单人数</TableHead>
                  <TableHead>名单状态</TableHead>
                  <TableHead>种子</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.className}</TableCell>
                    <TableCell>{e.shortName}</TableCell>
                    <TableCell className="text-muted-foreground">{e.grade}</TableCell>
                    <TableCell>{e.leader}</TableCell>
                    <TableCell className="text-muted-foreground">{e.coach}</TableCell>
                    <TableCell>{e.rosterCount}</TableCell>
                    <TableCell>
                      <Badge variant={rosterBadge[e.rosterStatus].variant}>
                        {rosterBadge[e.rosterStatus].label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {e.seed ? <Badge variant="warning">种 {e.seed}</Badge> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/roster/${e.id}`)}>
                        查看名单
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>登记参赛单位</DialogTitle>
            <DialogDescription>从平台班级数据中勾选参赛班级，勾选即生成参赛队。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>选择班级</Label>
              <div className="grid max-h-[220px] gap-1 overflow-auto rounded-lg border p-2">
                {["四（1）班", "四（2）班", "四（3）班", "四（4）班", "四（5）班", "四（6）班", "四（7）班", "四（8）班", "四（9）班"].map(
                  (c) => (
                    <label key={c} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] hover:bg-muted">
                      <input type="checkbox" className="h-3.5 w-3.5 accent-[#12664F]" />
                      {c}
                    </label>
                  )
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={() => setOpen(false)}>确认登记</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
