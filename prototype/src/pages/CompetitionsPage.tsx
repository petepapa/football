import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Plus } from "lucide-react";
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
import { competition, disciplines } from "@/lib/data";

const statusMap: Record<string, { label: string; variant: "success" | "warning" | "info" | "muted" }> = {
  ready: { label: "可生成秩序册", variant: "success" },
  reviewing: { label: "名单审核中", variant: "warning" },
  registering: { label: "报名进行中", variant: "info" },
  draft: { label: "草稿", variant: "muted" },
};

export function CompetitionsPage() {
  const [open, setOpen] = React.useState(false);
  const navigate = useNavigate();

  return (
    <div className="grid gap-5">

      <Card className="surface">
        <CardContent className="flex items-start justify-between p-5">
          <div className="grid gap-1">
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold">{competition.name}</h2>
              <Badge variant="success">{competition.status}</Badge>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-muted-foreground">
              <span>赛事范围：{competition.scope}</span>
              <span>主办：{competition.host}</span>
              <span>周期：{competition.period}</span>
              <span>
                {competition.disciplines} 个设项 · {competition.teams} 支参赛队 · {competition.matches} 场比赛
              </span>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            新建设项
          </Button>
        </CardContent>
      </Card>

      <Card className="surface">
        <CardHeader className="pb-4">
          <CardTitle>设项列表</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>设项</TableHead>
                <TableHead>年级</TableHead>
                <TableHead>性别</TableHead>
                <TableHead>人制</TableHead>
                <TableHead>参赛队</TableHead>
                <TableHead>种子队</TableHead>
                <TableHead>阶段配置</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {disciplines.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell>{d.grades.join("、")}</TableCell>
                  <TableCell>{d.gender}</TableCell>
                  <TableCell>{d.format}</TableCell>
                  <TableCell>{d.teams}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {d.seeds.length ? d.seeds.join("、") : "无"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{d.stages}</TableCell>
                  <TableCell>
                    <Badge variant={statusMap[d.status].variant}>{statusMap[d.status].label}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" onClick={() => navigate(`/discipline/${d.id}`)}>
                      配置
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建设项</DialogTitle>
            <DialogDescription>年级、性别、人制三项确定一个竞赛单元，保存后可继续配置规则。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>适用年级</Label>
              <div className="flex flex-wrap gap-1.5">
                {["一年级", "二年级", "三年级", "四年级", "五年级", "六年级"].map((g) => (
                  <button
                    key={g}
                    type="button"
                    className="rounded-md border px-2.5 py-1 text-[12px] transition-colors hover:border-primary hover:bg-accent"
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>性别</Label>
                <Select defaultValue="混合">
                  <option>男子</option>
                  <option>女子</option>
                  <option>混合</option>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>比赛形式</Label>
                <Select defaultValue="五人制">
                  <option>五人制</option>
                  <option>七人制</option>
                  <option>八人制</option>
                  <option>十一人制</option>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>设项名称（自动生成，可修改）</Label>
              <Input defaultValue="三年级混合五人制" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={() => setOpen(false)}>创建并配置</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
