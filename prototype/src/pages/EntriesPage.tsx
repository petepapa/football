import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Plus, Search, Star, UserPlus } from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  addSubTeamForEntry,
  registerEntries,
  toggleEntrySeed,
  updateDiscipline,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";

const rosterBadge = {
  locked: { label: "名单已锁定", variant: "success" as const },
  reviewing: { label: "审核中", variant: "warning" as const },
  pending: { label: "未提交", variant: "muted" as const },
};

function candidateClassesForGrades(grades: string[]) {
  return grades.flatMap((grade) => {
    const prefix = grade.replace("年级", "");
    return Array.from({ length: 10 }, (_, idx) => ({
      grade,
      className: `${prefix}（${idx + 1}）班`,
    }));
  });
}

export function EntriesPage() {
  const navigate = useNavigate();
  const { disciplineId: paramId } = useParams();
  const { disciplines, entries } = usePrototypeState();

  const [disciplineId, setDisciplineId] = React.useState(paramId ?? "d2");
  const [keyword, setKeyword] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [selectedClasses, setSelectedClasses] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (paramId && disciplines.some((d) => d.id === paramId)) {
      setDisciplineId(paramId);
    }
  }, [paramId, disciplines]);

  const currentDiscipline = disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];
  const allDisciplineEntries = entries.filter((e) => e.disciplineId === currentDiscipline.id);
  const list = allDisciplineEntries.filter(
    (e) =>
      !keyword.trim() ||
      e.shortName.includes(keyword.trim()) ||
      e.className.includes(keyword.trim()) ||
      e.leader.includes(keyword.trim())
  );

  const locked = allDisciplineEntries.filter((e) => e.rosterStatus === "locked").length;
  const seedsCount = allDisciplineEntries.filter((e) => e.seed).length;
  const allowMulti = Boolean(currentDiscipline.allowMulti);

  const classOptions = React.useMemo(
    () => candidateClassesForGrades(currentDiscipline.grades),
    [currentDiscipline.grades]
  );
  const existingClassSet = React.useMemo(
    () => new Set(allDisciplineEntries.map((e) => e.className)),
    [allDisciplineEntries]
  );

  const openRegisterDialog = () => {
    setSelectedClasses([]);
    setOpen(true);
  };

  const handleConfirmRegister = () => {
    if (selectedClasses.length === 0) {
      toast.warning("请至少勾选一个未登记的班级");
      return;
    }
    let addedTotal = 0;
    currentDiscipline.grades.forEach((grade) => {
      const prefix = grade.replace("年级", "");
      const matched = selectedClasses.filter((c) => c.startsWith(`${prefix}（`));
      if (matched.length > 0) {
        addedTotal += registerEntries(currentDiscipline.id, matched, grade);
      }
    });
    setOpen(false);
    if (addedTotal > 0) {
      toast.success(`已为「${currentDiscipline.name}」生成 ${addedTotal} 支参赛球队`);
    }
  };

  return (
    <div className="grid gap-5">
      <DisciplineSwitcher
        value={currentDiscipline.id}
        onChange={(id) => {
          setDisciplineId(id);
          navigate(`/entries/${id}`);
        }}
        hint="请逐个设项确认参赛班级、领队与种子队"
        badgeFor={(id) => {
          const dList = entries.filter((e) => e.disciplineId === id);
          const sCount = dList.filter((e) => e.seed).length;
          return {
            text: `${dList.length} 队${sCount ? ` · ${sCount} 种` : ""}`,
            tone: dList.length > 0 ? "success" : "muted",
          };
        }}
        rightExtra={
          <Button size="sm" variant="outline" onClick={() => navigate(`/stages/${currentDiscipline.id}`)}>
            去阶段编排
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["参赛球队", `${allDisciplineEntries.length}`, "支"],
          ["种子队", `${seedsCount}`, "支"],
          ["名单已锁定", `${locked}`, "支"],
          ["待提交 / 审核", `${allDisciplineEntries.length - locked}`, "支"],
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
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={`在「${currentDiscipline.name}」中搜索班级或领队`}
                  className="w-[260px] pl-8"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[11.5px]">
                <span className="text-muted-foreground">一班多队</span>
                <Switch
                  checked={allowMulti}
                  onCheckedChange={(checked) => {
                    updateDiscipline(currentDiscipline.id, { allowMulti: checked });
                    toast.info(checked ? "已开启一班多队，可点击行内「加队」生成 B 队" : "已关闭一班多队");
                  }}
                />
              </label>
              <Button size="sm" onClick={openRegisterDialog}>
                <Plus className="h-3.5 w-3.5" />
                勾选班级生成球队
              </Button>
            </div>
          </div>

          <div className="max-h-[520px] overflow-auto rounded-lg border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/40">
                <TableRow>
                  <TableHead>参赛球队（班级）</TableHead>
                  <TableHead>简称</TableHead>
                  <TableHead>年级</TableHead>
                  <TableHead>领队（班主任）</TableHead>
                  <TableHead>教练（选填）</TableHead>
                  <TableHead>种子</TableHead>
                  <TableHead>报名状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="py-8 text-center text-[12px] text-muted-foreground">
                      暂无参赛球队，请点击右上角「勾选班级生成球队」。
                    </TableCell>
                  </TableRow>
                )}
                {list.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">
                      <span>{e.className}</span>
                      {e.teamNo > 1 && (
                        <Badge variant="info" className="ml-1.5 h-4 px-1 text-[9.5px]">
                          第 {e.teamNo} 队
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{e.shortName}</TableCell>
                    <TableCell className="text-muted-foreground">{e.grade}</TableCell>
                    <TableCell className="font-medium">{e.leader}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {e.coach ? e.coach : <span className="text-[11px] opacity-60">未填（选填）</span>}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => {
                          toggleEntrySeed(e.id);
                          toast.info(e.seed ? `已取消「${e.shortName}」种子资格` : `已将「${e.shortName}」设为种子队`);
                        }}
                        className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-muted"
                        title="点击切换种子队"
                      >
                        {e.seed ? (
                          <Badge variant="warning">种 {e.seed}</Badge>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                            <Star className="h-3 w-3" />
                            设种子
                          </span>
                        )}
                      </button>
                    </TableCell>
                    <TableCell>
                      <Badge variant={rosterBadge[e.rosterStatus].variant}>
                        {rosterBadge[e.rosterStatus].label}（{e.rosterCount}人）
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {allowMulti && e.teamNo === 1 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const created = addSubTeamForEntry(e.id);
                              if (created) {
                                toast.success(`已为 ${e.className} 生成「${created.shortName}」`);
                              }
                            }}
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            加队
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => navigate(`/registration?entry=${e.id}`)}
                        >
                          报名名单
                        </Button>
                      </div>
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
            <DialogTitle>勾选班级生成参赛球队 · {currentDiscipline.name}</DialogTitle>
            <DialogDescription>
              直接读取平台「{currentDiscipline.grades.join("、")}」班级数据，默认带出班主任作为领队；确定球队后即可直接编排，不必等待名单。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <Label>选择班级</Label>
                <span className="text-[11px] text-muted-foreground">
                  已新选 {selectedClasses.length} 个班
                </span>
              </div>
              <div className="grid max-h-[240px] grid-cols-2 gap-1 overflow-auto rounded-lg border p-2">
                {classOptions.map((c) => {
                  const already = existingClassSet.has(c.className);
                  const checked = already || selectedClasses.includes(c.className);
                  return (
                    <label
                      key={c.className}
                      className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[12.5px] hover:bg-muted"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          disabled={already}
                          checked={checked}
                          onChange={(ev) => {
                            setSelectedClasses((prev) =>
                              ev.target.checked
                                ? [...prev, c.className]
                                : prev.filter((x) => x !== c.className)
                            );
                          }}
                          className="h-3.5 w-3.5 accent-[#12664F]"
                        />
                        <span className={already ? "text-muted-foreground" : ""}>{c.className}</span>
                      </span>
                      {already && (
                        <Badge variant="muted" className="h-4 px-1 text-[9.5px]">
                          已生成
                        </Badge>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={handleConfirmRegister}>确认生成球队</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
