import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronRight, Plus } from "lucide-react";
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
import { competition } from "@/lib/data";
import { addDiscipline, usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ALL_GRADES = ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级"];

const statusMap: Record<string, { label: string; variant: "success" | "warning" | "info" | "muted" }> = {
  ready: { label: "可生成秩序册", variant: "success" },
  reviewing: { label: "名单审核中", variant: "warning" },
  registering: { label: "报名进行中", variant: "info" },
  draft: { label: "草稿", variant: "muted" },
};

function buildAutoName(grades: string[], gender: string, format: string) {
  const gText = grades.length ? `${grades.map((g) => g.replace("年级", "")).join("、")}年级` : "未选年级";
  return `${gText}${gender}${format}`;
}

export function CompetitionsPage() {
  const navigate = useNavigate();
  const { disciplines, entries } = usePrototypeState();
  const [open, setOpen] = React.useState(false);

  const [grades, setGrades] = React.useState<string[]>(["二年级"]);
  const [gender, setGender] = React.useState<"男子" | "女子" | "混合">("混合");
  const [format, setFormat] = React.useState("五人制");
  const [name, setName] = React.useState(() => buildAutoName(["二年级"], "混合", "五人制"));
  const [customName, setCustomName] = React.useState(false);

  React.useEffect(() => {
    if (!customName) {
      setName(buildAutoName(grades, gender, format));
    }
  }, [grades, gender, format, customName]);

  const toggleGrade = (g: string) => {
    setGrades((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const handleCreate = () => {
    if (grades.length === 0) {
      toast.warning("请至少选择一个适用年级");
      return;
    }
    const created = addDiscipline({
      name: name.trim() || buildAutoName(grades, gender, format),
      grades: ALL_GRADES.filter((g) => grades.includes(g)),
      gender,
      format,
    });
    setOpen(false);
    setCustomName(false);
    toast.success(`已创建设项「${created.name}」`);
    navigate(`/discipline/${created.id}`);
  };

  const totalMatches = disciplines.reduce((acc, d) => acc + d.matches, 0);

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
                {disciplines.length} 个设项 · {entries.length} 支参赛队 · {totalMatches} 场比赛
              </span>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setGrades(["二年级"]);
              setGender("混合");
              setFormat("五人制");
              setCustomName(false);
              setOpen(true);
            }}
          >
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
              {disciplines.map((d) => {
                const st = statusMap[d.status] ?? statusMap.draft;
                return (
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
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/discipline/${d.id}`)}>
                        配置
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建设项</DialogTitle>
            <DialogDescription>年级（可多选支持跨年级）、性别、人制三项确定一个竞赛单元。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>适用年级（可多选）</Label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_GRADES.map((g) => {
                  const active = grades.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleGrade(g)}
                      className={cn(
                        "flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12px] transition-colors",
                        active
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "hover:border-primary/50 hover:bg-muted"
                      )}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>性别</Label>
                <Select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "男子" | "女子" | "混合")}
                >
                  <option value="男子">男子</option>
                  <option value="女子">女子</option>
                  <option value="混合">混合</option>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>比赛形式</Label>
                <Select value={format} onChange={(e) => setFormat(e.target.value)}>
                  <option>五人制</option>
                  <option>七人制</option>
                  <option>八人制</option>
                  <option>十一人制</option>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>设项名称（自动生成，可修改）</Label>
              <Input
                value={name}
                onChange={(e) => {
                  setCustomName(true);
                  setName(e.target.value);
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreate}>创建并配置</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
