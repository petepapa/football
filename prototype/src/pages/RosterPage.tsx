import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, Lock } from "lucide-react";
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
import { Select } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { disciplines, entries, rosterOf } from "@/lib/data";

export function RosterPage() {
  const navigate = useNavigate();
  const { entryId: paramId } = useParams();
  const candidates = entries.filter((e) => e.disciplineId === "d2");
  const [entryId, setEntryId] = React.useState(paramId ?? candidates[0]?.id ?? "");
  const [open, setOpen] = React.useState(false);

  const entry = candidates.find((e) => e.id === entryId) ?? candidates[0];
  const roster = entry ? rosterOf(entry) : [];
  const passed = roster.filter((s) => s.status === "已通过").length;
  const pending = roster.filter((s) => s.status === "待审核").length;
  const uninsured = roster.filter((s) => !s.insured).length;

  return (
    <div className="grid gap-5">

      <Card className="surface">
        <CardContent className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2">
            <Select
              value={entryId}
              onChange={(e) => {
                setEntryId(e.target.value);
                navigate(`/roster/${e.target.value}`);
              }}
              className="w-[200px]"
            >
              {candidates.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.className}
                </option>
              ))}
            </Select>
            <Badge variant={entry?.rosterStatus === "locked" ? "success" : "warning"}>
              {entry?.rosterStatus === "locked" ? "名单已锁定" : "审核中"}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">
              导入名单
            </Button>
            <Button size="sm" variant="outline">
              导出名单
            </Button>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Lock className="h-3.5 w-3.5" />
              锁定名单
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-4 gap-4">
        {[
          ["名单人数", `${roster.length}`, "人"],
          ["已通过", `${passed}`, "人"],
          ["待审核", `${pending}`, "人"],
          ["保险未覆盖", `${uninsured}`, "人"],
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>参赛名单</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>姓名</TableHead>
                  <TableHead>号码</TableHead>
                  <TableHead>位置</TableHead>
                  <TableHead>来源</TableHead>
                  <TableHead>保险</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roster.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">
                      {s.name}
                      {s.captain && (
                        <Badge variant="outline" className="ml-1.5 h-4 px-1 text-[9.5px]">
                          队长
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{s.number}</TableCell>
                    <TableCell className="text-muted-foreground">{s.position}</TableCell>
                    <TableCell className="text-muted-foreground">{s.source}</TableCell>
                    <TableCell>
                      <Badge variant={s.insured ? "success" : "warning"}>{s.insured ? "有效" : "待补"}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.status === "已通过" ? "secondary" : "warning"}>{s.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost">
                        {s.status === "待审核" ? "通过" : "编辑"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid content-start gap-4">
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-1.5 text-[13.5px]">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                锁定前校验
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-[12px]">
              {[
                ["人数在 6–12 人之间", true],
                ["球衣号码无重复", true],
                ["所有学生审核已通过", false],
                ["免责条款已签署", true],
                ["保险覆盖赛事全程", false],
              ].map(([label, ok]) => (
                <div key={String(label)} className="flex items-center justify-between">
                  <span className="text-muted-foreground">{label}</span>
                  <Badge variant={ok ? "success" : "warning"}>{ok ? "通过" : "待处理"}</Badge>
                </div>
              ))}
              <div className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                有 1 名学生待审核、2 名学生保险未覆盖赛期。可继续锁定，但需管理员确认并留痕。
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[13.5px]">变更日志</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5 text-[11.5px]">
              {[
                ["11-20 09:12", "李老师", "新增 张示例，号码 9，来源：家长报名"],
                ["11-19 16:40", "王老师", "驳回 刘示例，原因：学号不匹配"],
                ["11-18 10:20", "驻校专员", "Excel 导入 10 人"],
              ].map(([time, who, text]) => (
                <div key={time} className="grid gap-0.5 border-l-2 border-primary/20 pl-2.5">
                  <div className="flex gap-2 text-[10.5px] text-muted-foreground">
                    <span>{time}</span>
                    <span>{who}</span>
                  </div>
                  <div>{text}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>锁定名单</DialogTitle>
            <DialogDescription>
              锁定后家长报名入口关闭，后台修改需解锁；建议在首场比赛检录前完成。
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-[12px] leading-relaxed text-amber-800">
            当前有 2 名学生保险未覆盖赛期、1 名学生待审核。确认锁定后，以上情况将记入操作日志。
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              返回处理
            </Button>
            <Button onClick={() => setOpen(false)}>确认锁定</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
