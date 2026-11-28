import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Download, FileText } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { addHandbookExport, getMergedMatches, usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";

export function HandbookPage() {
  const [searchParams] = useSearchParams();
  const { disciplines, entries, handbookExports } = usePrototypeState();

  const [level, setLevel] = React.useState<"discipline" | "season">("discipline");
  const [disciplineId, setDisciplineId] = React.useState(searchParams.get("discipline") ?? "d2");
  const [format, setFormat] = React.useState("pdf");
  const [mask, setMask] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const selectedDiscipline = disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];

  const scopedEntries =
    level === "season"
      ? entries
      : entries.filter((e) => e.disciplineId === selectedDiscipline.id);
  const incompleteTeams = scopedEntries.filter((e) => e.rosterStatus !== "locked").length;

  const scopedMatches = getMergedMatches().filter(
    (m) => m.status !== "locked" && (level === "season" || m.disciplineId === selectedDiscipline.id)
  );
  const unscheduledCount = scopedMatches.filter((m) => !m.date || !m.time || !m.venue).length;
  const hasIncomplete = scopedEntries.length === 0 || incompleteTeams > 0 || unscheduledCount > 0;

  const executeExport = () => {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mi = String(now.getMinutes()).padStart(2, "0");
    const time = `${mm}-${dd} ${hh}:${mi}`;
    const stamp = `${mm}${dd}_${hh}${mi}`;

    const ext = format === "word" ? "docx" : format === "both" ? "zip" : "pdf";
    const prefix =
      level === "season"
        ? "校长杯全赛季秩序册"
        : `${selectedDiscipline.name.replace("混合五人制", "")}秩序册`;
    const fileName = `${prefix}_${stamp}.${ext}`;
    const scope =
      level === "season"
        ? `赛季：全部 ${disciplines.length} 个设项`
        : `设项：${selectedDiscipline.name.replace("混合五人制", "")}`;
    const formatText = format === "both" ? "PDF + Word" : format === "word" ? "Word" : "PDF";

    const notes: string[] = [];
    if (incompleteTeams > 0) notes.push(`${incompleteTeams} 支球队待审`);
    if (unscheduledCount > 0) notes.push(`${unscheduledCount} 场待排期`);
    if (notes.length === 0) notes.push("资料齐全");
    if (mask) notes.push("姓名脱敏");

    addHandbookExport({
      id: `exp-${Date.now()}`,
      fileName,
      time,
      scope,
      format: formatText,
      note: notes.join(" · "),
    });

    setConfirmOpen(false);
    toast.success(`已导出「${fileName}」`);
  };

  const handleExportClick = () => {
    if (hasIncomplete) {
      setConfirmOpen(true);
    } else {
      executeExport();
    }
  };

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.4fr]">
        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>导出设置</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="grid gap-1.5">
              <Label>导出范围</Label>
              <Select
                value={level}
                onChange={(e) => setLevel(e.target.value as "discipline" | "season")}
              >
                <option value="discipline">设项秩序册（单个设项）</option>
                <option value="season">赛季秩序册（全部 {disciplines.length} 个设项打包）</option>
              </Select>
            </div>

            {level === "discipline" && (
              <div className="grid gap-1.5">
                <Label>选择设项</Label>
                <Select value={selectedDiscipline.id} onChange={(e) => setDisciplineId(e.target.value)}>
                  {disciplines.map((d) => {
                    const list = entries.filter((e) => e.disciplineId === d.id);
                    const ready = list.filter((e) => e.rosterStatus === "locked").length;
                    return (
                      <option key={d.id} value={d.id}>
                        {d.name}（名单已审齐 {ready}/{list.length}）
                      </option>
                    );
                  })}
                </Select>
              </div>
            )}

            <div className="grid gap-1.5">
              <Label>输出格式</Label>
              <Select value={format} onChange={(e) => setFormat(e.target.value)}>
                <option value="pdf">PDF（打印下发，含目录页码）</option>
                <option value="word">Word（可二次排版）</option>
                <option value="both">PDF + Word（打包 ZIP）</option>
              </Select>
            </div>

            <div className="flex items-start justify-between rounded-lg border px-3.5 py-3">
              <div>
                <div className="text-[12.5px] font-medium">姓名脱敏</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  校内打印默认全名；对外转发时开启，姓名显示为「张* / 李**」。
                </div>
              </div>
              <Switch checked={mask} onCheckedChange={setMask} />
            </div>

            {hasIncomplete ? (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  当前数据尚未完全齐备：
                  {incompleteTeams > 0 && `有 ${incompleteTeams} 支球队名单待审核`}
                  {incompleteTeams > 0 && unscheduledCount > 0 && "，"}
                  {unscheduledCount > 0 && `有 ${unscheduledCount} 场比赛待排期`}
                  。仍可直接导出，建议核对后再发群或印刷。
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-emerald-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  当前范围内全部 {scopedEntries.length} 支球队名单与赛程均已齐备，可直接导出打印。
                </span>
              </div>
            )}

            <Button className="w-full" onClick={handleExportClick}>
              <FileText className="h-4 w-4" />
              导出秩序册
            </Button>
          </CardContent>
        </Card>

        <div className="grid content-start gap-4">
          {/* 封面实时预览 */}
          <Card className="surface overflow-hidden">
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="text-[13.5px]">封面预览</CardTitle>
              <Badge variant={hasIncomplete ? "warning" : "success"}>
                {hasIncomplete ? "部分资料待补齐" : "资料齐全"}
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 px-6 py-5 text-white">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="text-[10.5px] tracking-wider text-emerald-200/80">
                      2026 年秋季校园足球赛季 · {level === "season" ? "赛季总秩序册" : "设项秩序册"}
                    </div>
                    <div className="mt-1.5 text-[16px] font-semibold leading-snug">
                      第四届「校长杯」班级足球联赛
                    </div>
                    <div className="mt-1 text-[12px] text-emerald-100/90">
                      {level === "season"
                        ? `全部 ${disciplines.length} 个设项 · ${scopedEntries.length} 支参赛球队`
                        : `${selectedDiscipline.name} · ${scopedEntries.length} 支参赛球队`}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-[10.5px] text-emerald-100/80">
                    <div>济南市汉峪小学</div>
                    <div className="mt-0.5">{mask ? "姓名脱敏（李**）" : "校内全名版"}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="flex-row items-center justify-between pb-4">
              <CardTitle>最近导出记录</CardTitle>
              <span className="text-[11px] text-muted-foreground">文件名自动带时间戳，方便区分最新稿</span>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>文件名</TableHead>
                    <TableHead>范围</TableHead>
                    <TableHead>导出时间</TableHead>
                    <TableHead>说明</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {handbookExports.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-[11.5px] font-medium">{item.fileName}</TableCell>
                      <TableCell className="text-muted-foreground">{item.scope}</TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">{item.time}</TableCell>
                      <TableCell className="text-muted-foreground">{item.note}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toast.info(`正在下载 ${item.fileName}`)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          下载
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[13.5px]">秩序册包含章节</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] text-muted-foreground">
              {(level === "season"
                ? [
                    "赛季概览与仪式项",
                    "设项目录（全部设项）",
                    "多设项总赛程",
                    "统一场地时段表",
                    "各设项分组与对阵图",
                    "总联系人与应急须知",
                  ]
                : [
                    "封面与赛事简介",
                    "组织委员会",
                    "竞赛规程",
                    "参赛球队与名单（含领队）",
                    "分组与对阵图",
                    "完整赛程",
                    "场地与时段",
                    "参赛须知",
                  ]
              ).map((x) => (
                <div key={x} className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-primary/50" />
                  {x}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 资料不完整时的轻量导出确认弹窗 */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>部分数据尚未齐备，确认继续导出？</DialogTitle>
            <DialogDescription>
              系统将按当前最新已录入的数据生成秩序册，后续补齐名单或调场后可随时重新导出。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5 rounded-lg bg-amber-50 px-3.5 py-2.5 text-[12px] text-amber-800">
            {incompleteTeams > 0 && <div>· 仍有 {incompleteTeams} 支球队的名单未审核完毕</div>}
            {unscheduledCount > 0 && <div>· 仍有 {unscheduledCount} 场比赛尚未安排时间与场地</div>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              先去补齐
            </Button>
            <Button onClick={executeExport}>仍要导出</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
