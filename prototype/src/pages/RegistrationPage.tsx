import * as React from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Link2,
  Lock,
  Pencil,
  Printer,
  QrCode,
  Send,
  Smartphone,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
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
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type Student } from "@/lib/data";
import {
  addStudentToRoster,
  batchApproveRoster,
  DISCIPLINE_END_DATE,
  getInsuranceStatus,
  getLogsForEntry,
  getRosterForEntry,
  importStudentsToRoster,
  removeStudentFromRoster,
  toggleDisciplineRegistration,
  updateStudentInRoster,
  updateStudentStatus,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface ImportPreviewRow {
  rowNo: number;
  className: string;
  name: string;
  studentNo: string;
  number: number;
  position: Student["position"];
  policyNo: string;
  policyValidTo: string;
  error?: string;
}

const shortCodeMap: Record<string, string> = {
  d1: "3A1M8",
  d2: "4A7K2",
  d3: "5B9P4",
  d4: "6C3Q9",
};

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escape = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function RegistrationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { disciplines, entries } = usePrototypeState();

  const tabParam = searchParams.get("tab") === "distribute" ? "distribute" : "roster";
  const entryParam = searchParams.get("entry");
  const disciplineParam = searchParams.get("discipline");

  const resolvedInitialEntry =
    entries.find((e) => e.id === entryParam) ??
    entries.find((e) => e.disciplineId === (disciplineParam ?? "d2")) ??
    entries[0];

  const [activeTab, setActiveTab] = React.useState<"roster" | "distribute">(tabParam);
  const [disciplineId, setDisciplineId] = React.useState(resolvedInitialEntry?.disciplineId ?? "d2");
  const [entryId, setEntryId] = React.useState(resolvedInitialEntry?.id ?? "");

  // 弹窗状态
  const [importOpen, setImportOpen] = React.useState(false);
  const [importScope, setImportScope] = React.useState<"entry" | "discipline">("entry");
  const [addOpen, setAddOpen] = React.useState(false);
  const [h5Open, setH5Open] = React.useState(false);
  const [teamExportOpen, setTeamExportOpen] = React.useState(false);
  const [rejectTarget, setRejectTarget] = React.useState<Student | null>(null);
  const [rejectReason, setRejectReason] = React.useState("学号与本班名册不符");

  // 编辑队员弹窗状态
  const [editTarget, setEditTarget] = React.useState<Student | null>(null);
  const [editNumber, setEditNumber] = React.useState("");
  const [editPos, setEditPos] = React.useState<Student["position"]>("前锋");
  const [editCaptain, setEditCaptain] = React.useState(false);
  const [editPolicyNo, setEditPolicyNo] = React.useState("");
  const [editPolicyValidTo, setEditPolicyValidTo] = React.useState("");

  // 逐个添加表单
  const [newName, setNewName] = React.useState("");
  const [newStudentNo, setNewStudentNo] = React.useState("");
  const [newNumber, setNewNumber] = React.useState("");
  const [newPos, setNewPos] = React.useState<Student["position"]>("前锋");
  const [newPolicyNo, setNewPolicyNo] = React.useState("PA20269901");
  const [newPolicyValidTo, setNewPolicyValidTo] = React.useState("2027-01-31");

  // 分发与催报状态
  const [copied, setCopied] = React.useState(false);
  const [remindedIds, setRemindedIds] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    if (searchParams.get("tab") === "distribute") {
      setActiveTab("distribute");
    } else if (searchParams.get("entry")) {
      setActiveTab("roster");
    }
    if (entryParam) {
      const found = entries.find((e) => e.id === entryParam);
      if (found) {
        setDisciplineId(found.disciplineId);
        setEntryId(found.id);
      }
    } else if (disciplineParam && disciplines.some((d) => d.id === disciplineParam)) {
      setDisciplineId(disciplineParam);
      const first = entries.find((e) => e.disciplineId === disciplineParam);
      if (first) setEntryId(first.id);
    }
  }, [entryParam, disciplineParam, searchParams, entries, disciplines]);

  const selectedDiscipline = disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];
  const candidates = entries.filter((e) => e.disciplineId === selectedDiscipline.id);
  const entry = candidates.find((e) => e.id === entryId) ?? candidates[0];
  const roster = entry ? getRosterForEntry(entry) : [];
  const logs = entry ? getLogsForEntry(entry.id) : [];

  const isRegistrationClosed = Boolean(selectedDiscipline.registrationClosed);
  const passed = roster.filter((s) => s.status === "已通过").length;
  const pending = roster.filter((s) => s.status === "待审核").length;
  const invalidInsurance = roster.filter((s) => getInsuranceStatus(s) !== "有效").length;
  const duplicateNumbers = roster.length !== new Set(roster.map((s) => s.number)).size;
  const countValid = roster.length >= 6 && roster.length <= 12;

  const checks = [
    { label: "人数在 6–12 人之间", ok: countValid },
    { label: "同队球衣号码无重复", ok: !duplicateNumbers },
    { label: "所有学生审核已通过", ok: pending === 0 && roster.length > 0 },
    { label: "免责条款已签署", ok: roster.length > 0 },
    { label: `保单有效期 ≥ ${DISCIPLINE_END_DATE}`, ok: invalidInsurance === 0 && roster.length > 0 },
  ];

  // 实时计算需要催报或待审核的球队（直接联动主数据）
  const attentionEntries = React.useMemo(() => {
    return entries.filter((e) => {
      const list = getRosterForEntry(e);
      const hasPending = list.some((s) => s.status === "待审核");
      return list.length === 0 || hasPending || e.rosterStatus !== "locked";
    });
  }, [entries]);

  const nextBaseNo = roster.reduce((acc, s) => Math.max(acc, s.number), 0) + 1;
  const conflictNo = roster[0]?.number ?? 1;
  const importPreviewRows: ImportPreviewRow[] =
    importScope === "entry"
      ? [
          {
            rowNo: 2,
            className: entry?.className ?? "四（1）班",
            name: "林子墨",
            studentNo: "20224011",
            number: nextBaseNo,
            position: "前锋",
            policyNo: "PA20261201",
            policyValidTo: "2027-01-31",
          },
          {
            rowNo: 3,
            className: entry?.className ?? "四（1）班",
            name: "许嘉禾",
            studentNo: "20224012",
            number: nextBaseNo + 1,
            position: "中场",
            policyNo: "PA20261202",
            policyValidTo: "2027-01-31",
          },
          {
            rowNo: 4,
            className: entry?.className ?? "四（1）班",
            name: "马晨曦",
            studentNo: "20224013",
            number: conflictNo,
            position: "后卫",
            policyNo: "",
            policyValidTo: "",
            error: `同队号码 ${conflictNo} 重复`,
          },
        ]
      : [
          {
            rowNo: 2,
            className: candidates[0]?.className ?? "四（1）班",
            name: "林子墨",
            studentNo: "20224011",
            number: 18,
            position: "前锋",
            policyNo: "PA20261201",
            policyValidTo: "2027-01-31",
          },
          {
            rowNo: 3,
            className: candidates[1]?.className ?? "四（2）班",
            name: "许嘉禾",
            studentNo: "20224022",
            number: 19,
            position: "中场",
            policyNo: "PA20261202",
            policyValidTo: "2027-01-31",
          },
          {
            rowNo: 4,
            className: candidates[0]?.className ?? "四（1）班",
            name: "周越",
            studentNo: "20224099",
            number: 20,
            position: "后卫",
            policyNo: "PA20261209",
            policyValidTo: "2027-01-31",
            error: "该学生年级不符（所属六年级）",
          },
        ];
  const validImportRows = importPreviewRows.filter((r) => !r.error);

  const disciplineUrl = `https://football.school.cn/r/${shortCodeMap[selectedDiscipline.id] ?? selectedDiscipline.id.toUpperCase()}`;
  const teamUrl = `${disciplineUrl}?entry=${entry?.id ?? ""}`;

  const handleDisciplineChange = (nextId: string) => {
    setDisciplineId(nextId);
    const first = entries.find((e) => e.disciplineId === nextId);
    if (first) setEntryId(first.id);
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    toast.success(`已复制${label}`);
    window.setTimeout(() => setCopied(false), 1500);
  };

  // 导出设项参赛总名单（真实 CSV，Excel 直接打开）
  const handleExportDisciplineRoster = () => {
    const headers = [
      "设项",
      "参赛球队",
      "简称",
      "领队（班主任）",
      "教练",
      "学生姓名",
      "学号",
      "球衣号码",
      "位置",
      "队长",
      "保单号",
      "保单到期日",
      "保险状态",
      "审核状态",
      "录入来源",
    ];
    const rows: string[][] = [];
    candidates.forEach((e) => {
      const list = getRosterForEntry(e);
      list.forEach((s) => {
        rows.push([
          selectedDiscipline.name,
          e.className,
          e.shortName,
          e.leader,
          e.coach || "",
          s.name,
          s.studentNo,
          String(s.number),
          s.position,
          s.captain ? "是" : "",
          s.policyNo || "",
          s.policyValidTo || "",
          getInsuranceStatus(s),
          s.status,
          s.source,
        ]);
      });
    });
    const stamp = new Date().toISOString().slice(5, 10).replace("-", "");
    downloadCsv(`${selectedDiscipline.name}_参赛总名单_${stamp}.csv`, headers, rows);
    toast.success(`已导出「${selectedDiscipline.name}」参赛总名单（共 ${candidates.length} 支球队 · ${rows.length} 人）`);
  };

  // 导出单个球队报名表（CSV / 打印版提示）
  const handleExportSingleTeam = (format: "pdf" | "word" | "csv") => {
    if (!entry) return;
    if (format === "csv") {
      const headers = ["序号", "姓名", "学号", "球衣号码", "位置", "队长", "保单号", "保单到期日", "保险状态", "状态"];
      const rows = roster.map((s, idx) => [
        String(idx + 1),
        s.name,
        s.studentNo,
        String(s.number),
        s.position,
        s.captain ? "队长" : "",
        s.policyNo || "",
        s.policyValidTo || "",
        getInsuranceStatus(s),
        s.status,
      ]);
      downloadCsv(`${entry.className}_球队报名表.csv`, headers, rows);
      toast.success(`已导出「${entry.className}」球队报名表 Excel（CSV）`);
    } else {
      toast.success(
        `已导出「${entry.className}」球队报名表（${format === "pdf" ? "A4 打印版 PDF" : "Word 可编辑版"}，含领队签字栏）`
      );
    }
    setTeamExportOpen(false);
  };

  const handleConfirmAdd = () => {
    if (!entry) return;
    const parsedNo = Number(newNumber);
    if (!newName.trim() || !parsedNo || parsedNo < 1 || parsedNo > 99) {
      toast.warning("请填写学生姓名和 1–99 之间的球衣号码");
      return;
    }
    if (roster.some((s) => s.number === parsedNo)) {
      toast.error(`球衣号码 ${parsedNo} 已被本队其他队员占用，请更换号码`);
      return;
    }
    const candidateStudentNo = newStudentNo.trim() || `20224${String(parsedNo).padStart(3, "0")}`;
    // 校验同设项跨队学号唯一
    const dupEntry = candidates.find((e) =>
      getRosterForEntry(e).some((s) => s.studentNo === candidateStudentNo)
    );
    if (dupEntry) {
      toast.error(`学号 ${candidateStudentNo} 已在「${dupEntry.className}」报名，同设项不可重复报名`);
      return;
    }
    addStudentToRoster(entry.id, {
      id: `${entry.id}-add-${Date.now()}`,
      name: newName.trim(),
      studentNo: candidateStudentNo,
      number: parsedNo,
      position: newPos,
      status: "已通过",
      source: "教师代报",
      insured: Boolean(newPolicyValidTo && newPolicyValidTo >= DISCIPLINE_END_DATE),
      policyNo: newPolicyNo.trim(),
      policyValidTo: newPolicyValidTo.trim(),
    });
    setAddOpen(false);
    setNewName("");
    setNewStudentNo("");
    setNewNumber("");
    toast.success(`已添加 ${newName.trim()}（${parsedNo} 号）至 ${entry.className}`);
  };

  const openEditStudent = (s: Student) => {
    setEditTarget(s);
    setEditNumber(String(s.number));
    setEditPos(s.position);
    setEditCaptain(Boolean(s.captain));
    setEditPolicyNo(s.policyNo ?? "");
    setEditPolicyValidTo(s.policyValidTo ?? "");
  };

  const handleConfirmEdit = () => {
    if (!entry || !editTarget) return;
    const parsedNo = Number(editNumber);
    if (!parsedNo || parsedNo < 1 || parsedNo > 99) {
      toast.warning("请输入 1–99 之间的球衣号码");
      return;
    }
    if (roster.some((s) => s.id !== editTarget.id && s.number === parsedNo)) {
      toast.error(`球衣号码 ${parsedNo} 与本队其他队员重复`);
      return;
    }
    updateStudentInRoster(entry.id, editTarget.id, {
      number: parsedNo,
      position: editPos,
      captain: editCaptain,
      policyNo: editPolicyNo.trim(),
      policyValidTo: editPolicyValidTo.trim(),
    });
    toast.success(`已更新 ${editTarget.name} 的报名信息`);
    setEditTarget(null);
  };

  const handleConfirmImport = () => {
    if (importScope === "entry") {
      if (!entry) return;
      const newStudents: Student[] = validImportRows.map((r, idx) => ({
        id: `${entry.id}-imp-${Date.now()}-${idx}`,
        name: r.name,
        studentNo: r.studentNo,
        number: r.number,
        position: r.position,
        status: "已通过",
        source: "Excel 导入",
        insured: r.policyValidTo >= DISCIPLINE_END_DATE,
        policyNo: r.policyNo,
        policyValidTo: r.policyValidTo,
      }));
      importStudentsToRoster(entry.id, newStudents);
      toast.success(`已跳过 1 条错误行，导入 ${newStudents.length} 名队员至 ${entry.className}`);
    } else {
      let total = 0;
      validImportRows.forEach((r, idx) => {
        const targetEntry = candidates.find((c) => c.className === r.className) ?? candidates[0];
        if (!targetEntry) return;
        importStudentsToRoster(targetEntry.id, [
          {
            id: `${targetEntry.id}-imp-${Date.now()}-${idx}`,
            name: r.name,
            studentNo: r.studentNo,
            number: r.number,
            position: r.position,
            status: "已通过",
            source: "Excel 导入",
            insured: r.policyValidTo >= DISCIPLINE_END_DATE,
            policyNo: r.policyNo,
            policyValidTo: r.policyValidTo,
          },
        ]);
        total += 1;
      });
      toast.success(`整设项批量导入完成：已按班级分发 ${total} 名有效队员（跳过 1 条年级不符记录）`);
    }
    setImportOpen(false);
  };

  const handleToggleRegistration = () => {
    const next = !isRegistrationClosed;
    toggleDisciplineRegistration(selectedDiscipline.id, next);
    toast.success(
      next
        ? `已截止「${selectedDiscipline.name}」外部报名，领队与家长 H5 入口已关闭（管理员后台仍可微调）`
        : `已重新开放「${selectedDiscipline.name}」报名入口`
    );
  };

  return (
    <div className="grid gap-5">
      {/* 1. 显性设项切换条 + 设项级导出与截止报名 */}
      <DisciplineSwitcher
        value={selectedDiscipline.id}
        onChange={handleDisciplineChange}
        hint="请逐个设项管理报名；支持导出设项参赛总名单或按单队导出报名表"
        badgeFor={(id) => {
          const d = disciplines.find((x) => x.id === id);
          const dList = entries.filter((e) => e.disciplineId === id);
          const ready = dList.filter((e) => e.rosterStatus === "locked").length;
          if (d?.registrationClosed) return { text: "已截止", tone: "success" };
          return {
            text: `已审齐 ${ready}/${dList.length}`,
            tone: ready === dList.length && dList.length > 0 ? "success" : "warning",
          };
        }}
        rightExtra={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                const next = v as "roster" | "distribute";
                setActiveTab(next);
                setSearchParams(next === "distribute" ? { tab: "distribute", discipline: selectedDiscipline.id } : {});
              }}
            >
              <TabsList>
                <TabsTrigger value="roster">名单录入与审核</TabsTrigger>
                <TabsTrigger value="distribute">
                  领队分发与催报
                  {attentionEntries.length > 0 && (
                    <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 text-[10px] text-amber-700">
                      {attentionEntries.length}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Button size="sm" variant="outline" onClick={handleExportDisciplineRoster}>
              <Download className="h-3.5 w-3.5" />
              导出参赛总名单
            </Button>
            <Button
              size="sm"
              variant={isRegistrationClosed ? "outline" : "default"}
              onClick={handleToggleRegistration}
            >
              {isRegistrationClosed ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {isRegistrationClosed ? "重新开放报名" : "截止本设项报名"}
            </Button>
          </div>
        }
      />

      {/* 2. 显性球队切换条 */}
      {activeTab === "roster" && (
        <Card className="surface">
          <CardContent className="p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  切换球队（{selectedDiscipline.name} · 共 {candidates.length} 支）
                </span>
                <span className="text-muted-foreground">· 绿勾表示已审齐，橙点表示待审核/未提交</span>
              </div>
              <div className="flex items-center gap-2">
                {pending > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!entry) return;
                      const count = batchApproveRoster(entry.id);
                      if (count > 0) toast.success(`已批量通过 ${count} 名待审核学生`);
                    }}
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    批量通过本队（{pending}）
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setImportScope("discipline");
                    setImportOpen(true);
                  }}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  整设项 Excel 导入
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {candidates.map((e) => {
                const active = e.id === entry?.id;
                const eRoster = getRosterForEntry(e);
                const teamReady = eRoster.length > 0 && eRoster.every((s) => s.status === "已通过");
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setEntryId(e.id)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] transition-all",
                      active
                        ? "border-primary bg-primary/10 font-medium text-primary ring-1 ring-primary/20"
                        : "border-border bg-background/60 text-foreground/80 hover:border-primary/40 hover:bg-muted/60"
                    )}
                  >
                    {teamReady ? (
                      <Check className="h-3 w-3 shrink-0 text-emerald-600" />
                    ) : (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    )}
                    <span>{e.className}</span>
                    <span className="text-[10.5px] opacity-65">{eRoster.length}人</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "roster" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.75fr_1fr]">
          <Card className="surface">
            <CardHeader className="gap-3 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <span>参赛名单 · {entry?.className}</span>
                    <Badge variant={pending === 0 && roster.length > 0 ? "success" : "warning"}>
                      {pending === 0 && roster.length > 0 ? "已审齐" : roster.length === 0 ? "未提交" : "待审核"}
                    </Badge>
                    {isRegistrationClosed && (
                      <Badge variant="muted" className="text-[10px]">
                        已截止外部报名
                      </Badge>
                    )}
                  </CardTitle>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-muted-foreground">
                    <span>领队：{entry?.leader}</span>
                    {entry?.coach && <span>教练：{entry.coach}</span>}
                    <span>·</span>
                    <span>共 {roster.length} 人</span>
                    <span>已通过 {passed}</span>
                    <span className={pending > 0 ? "font-medium text-amber-600" : ""}>待审核 {pending}</span>
                    <span className={invalidInsurance > 0 ? "font-medium text-amber-600" : ""}>
                      保单异常/未填 {invalidInsurance}
                    </span>
                  </div>
                </div>

                {/* 单队录入 + 单独导出本队报名表 */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setImportScope("entry");
                      setImportOpen(true);
                    }}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Excel 导入
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setNewNumber(String(nextBaseNo));
                      setAddOpen(true);
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    逐个添加
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setH5Open(true)}>
                    <Smartphone className="h-3.5 w-3.5" />
                    本队 H5 入口
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setTeamExportOpen(true)}>
                    <FileText className="h-3.5 w-3.5" />
                    导出本队报名表
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>姓名</TableHead>
                    <TableHead>号码</TableHead>
                    <TableHead>位置</TableHead>
                    <TableHead>录入来源</TableHead>
                    <TableHead>保单有效期</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roster.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="py-8 text-center text-[12px] text-muted-foreground">
                        该队暂无名单，可通过上方「Excel 导入」「逐个添加」或「本队 H5 入口」收集。
                      </TableCell>
                    </TableRow>
                  )}
                  {roster.map((s) => {
                    const insStatus = getInsuranceStatus(s);
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">
                          {s.name}
                          {s.captain && (
                            <Badge variant="outline" className="ml-1.5 h-4 px-1 text-[9.5px]">
                              队长
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">{s.number}</TableCell>
                        <TableCell className="text-muted-foreground">{s.position}</TableCell>
                        <TableCell className="text-muted-foreground">{s.source}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant={insStatus === "有效" ? "success" : "warning"}
                              className="text-[10px]"
                            >
                              {insStatus}
                            </Badge>
                            {s.policyValidTo && (
                              <span className="text-[10.5px] tabular-nums text-muted-foreground">
                                {s.policyValidTo}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              s.status === "已通过" ? "secondary" : s.status === "已驳回" ? "muted" : "warning"
                            }
                          >
                            {s.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-0.5">
                            {s.status === "待审核" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-[11.5px]"
                                  onClick={() => {
                                    if (!entry) return;
                                    updateStudentStatus(entry.id, s.id, "已通过");
                                    toast.success(`已审核通过 ${s.name}`);
                                  }}
                                >
                                  通过
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-[11.5px]"
                                  onClick={() => setRejectTarget(s)}
                                >
                                  驳回
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-[11.5px]"
                              onClick={() => openEditStudent(s)}
                            >
                              <Pencil className="h-3 w-3" />
                              编辑
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="移除队员"
                              className="h-7 px-1.5 text-muted-foreground hover:text-destructive"
                              onClick={() => {
                                if (!entry) return;
                                removeStudentFromRoster(entry.id, s.id);
                                toast.info(`已从 ${entry.className} 移除 ${s.name}`);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid content-start gap-4">
            <Card className="surface">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-1.5 text-[13.5px]">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  名单完整性核对
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 text-[12px]">
                {checks.map((c) => (
                  <div key={c.label} className="flex items-center justify-between">
                    <span className="text-muted-foreground">{c.label}</span>
                    <Badge variant={c.ok ? "success" : "warning"}>{c.ok ? "正常" : "待补"}</Badge>
                  </div>
                ))}
                {checks.every((c) => c.ok) ? (
                  <div className="mt-1 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed text-emerald-700">
                    本队名单各项核对正常，可直接导出报名表或用于检录与秩序册。
                  </div>
                ) : (
                  <div className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                    当前有 {pending} 人待审核、{invalidInsurance} 人保单未覆盖赛期（需 ≥ {DISCIPLINE_END_DATE}）。点行内「编辑」可补填保单有效期。
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="surface">
              <CardHeader className="pb-4">
                <CardTitle className="text-[13.5px]">变更日志</CardTitle>
              </CardHeader>
              <CardContent className="grid max-h-[260px] gap-2.5 overflow-auto text-[11.5px]">
                {logs.map((item, idx) => (
                  <div key={`${item.time}-${idx}`} className="grid gap-0.5 border-l-2 border-primary/20 pl-2.5">
                    <div className="flex gap-2 text-[10.5px] text-muted-foreground">
                      <span>{item.time}</span>
                      <span>{item.who}</span>
                    </div>
                    <div>{item.text}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        /* Tab 2：领队分发与催报（实时联动主数据） */
        <div className="grid gap-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr]">
            <Card className="surface">
              <CardHeader className="pb-4">
                <CardTitle>各设项报名进度（实时统计）</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3.5">
                {disciplines.map((d) => {
                  const dEntries = entries.filter((e) => e.disciplineId === d.id);
                  const submitted = dEntries.filter((e) => getRosterForEntry(e).length > 0).length;
                  const ready = dEntries.filter((e) => {
                    const r = getRosterForEntry(e);
                    return r.length > 0 && r.every((s) => s.status === "已通过");
                  }).length;
                  const pct = dEntries.length ? (ready / dEntries.length) * 100 : 0;
                  return (
                    <div key={d.id} className="grid gap-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span>{d.name}</span>
                        <span className="text-[11px] text-muted-foreground">
                          已提交 {submitted}/{dEntries.length} · 已审齐 {ready}/{dEntries.length}
                        </span>
                      </div>
                      <Progress value={pct} />
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="surface">
              <CardHeader className="pb-4">
                <CardTitle>设项级总报名入口（发年级组）</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-lg border !bg-white text-slate-900">
                    <QrCode className="h-16 w-16" strokeWidth={1.2} />
                  </div>
                  <div className="grid gap-1.5">
                    <div className="text-[12.5px] font-medium">{selectedDiscipline.name}</div>
                    <div className="break-all rounded bg-muted px-2 py-1 font-mono text-[10.5px] text-muted-foreground">
                      {disciplineUrl}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">
                      总入口先选班级再选孩子；如需锁定单班请在「名单录入与审核」点「本队 H5 入口」。
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(disciplineUrl, `「${selectedDiscipline.name}」设项总链接`)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? "已复制" : "复制总链接"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.info(`已下载「${selectedDiscipline.name}」总报名二维码 PNG`)}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    下载二维码
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.success("已复制发给年级领队（班主任）的通知话术")}
                  >
                    <Send className="h-3.5 w-3.5" />
                    复制群通知话术
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const next: Record<string, boolean> = {};
                      attentionEntries.forEach((e) => {
                        next[e.id] = true;
                      });
                      setRemindedIds((prev) => ({ ...prev, ...next }));
                      toast.success(`已向全部 ${attentionEntries.length} 支待跟进球队领队发送提醒`);
                    }}
                  >
                    <Bell className="h-3.5 w-3.5" />
                    一键提醒待办班
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="surface">
            <CardHeader className="flex-row items-center justify-between pb-4">
              <CardTitle>待提交 / 待审齐的球队（实时联动）</CardTitle>
              <span className="text-[11px] text-muted-foreground">共 {attentionEntries.length} 支</span>
            </CardHeader>
            <CardContent className="grid gap-2">
              {attentionEntries.length === 0 ? (
                <div className="rounded-lg bg-emerald-50 py-6 text-center text-[12px] text-emerald-700">
                  全部球队名单均已提交并审核完毕！
                </div>
              ) : (
                attentionEntries.slice(0, 10).map((e) => {
                  const list = getRosterForEntry(e);
                  const pendingCount = list.filter((s) => s.status === "待审核").length;
                  const reminded = Boolean(remindedIds[e.id]);
                  return (
                    <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="text-[12.5px] font-medium">{e.className}</span>
                        <span className="text-[11px] text-muted-foreground">领队 {e.leader}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {list.length === 0 ? "尚未提交名单" : `已交 ${list.length} 人（${pendingCount} 人待审）`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={reminded ? "info" : list.length === 0 ? "muted" : "warning"}>
                          {reminded ? "已提醒" : list.length === 0 ? "未提交" : "待审核"}
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setDisciplineId(e.disciplineId);
                            setEntryId(e.id);
                            setActiveTab("roster");
                            setSearchParams({});
                          }}
                        >
                          去处理 / 代录
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRemindedIds((prev) => ({ ...prev, [e.id]: true }));
                            toast.success(`已向 ${e.className} 领队（${e.leader}）发送提醒`);
                          }}
                        >
                          提醒领队
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 弹窗 1：单队报名表预览与导出（含领队签字栏） */}
      <Dialog open={teamExportOpen} onOpenChange={setTeamExportOpen}>
        <DialogContent className="max-w-[720px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Printer className="h-4 w-4 text-primary" />
              单队报名表预览 · {entry?.className}
            </DialogTitle>
            <DialogDescription>
              标准 A4 打印版式，包含领队信息、全体队员明细与底部签字栏，供班主任打印签字留档。
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[420px] overflow-auto rounded-lg border bg-card p-5 text-[12px]">
            <div className="border-b pb-3 text-center">
              <div className="text-[15px] font-bold">汉峪小学第四届「校长杯」班级足球联赛 · 球队报名表</div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                设项：{selectedDiscipline.name} · 参赛球队：{entry?.className}（简称：{entry?.shortName}）
              </div>
            </div>

            <div className="my-3 flex flex-wrap justify-between gap-2 text-[11.5px]">
              <span>领队（班主任）：<strong>{entry?.leader}</strong></span>
              {entry?.coach && <span>教练：<strong>{entry.coach}</strong></span>}
              <span>报名人数：<strong>{roster.length} 人</strong></span>
            </div>

            <div className="rounded border">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="w-[46px]">序号</TableHead>
                    <TableHead>姓名</TableHead>
                    <TableHead>学号</TableHead>
                    <TableHead>号码</TableHead>
                    <TableHead>位置</TableHead>
                    <TableHead>保单号 / 到期日</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roster.map((s, idx) => (
                    <TableRow key={s.id}>
                      <TableCell>{idx + 1}</TableCell>
                      <TableCell className="font-medium">
                        {s.name}
                        {s.captain ? "（队长）" : ""}
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">{s.studentNo}</TableCell>
                      <TableCell className="tabular-nums">{s.number}</TableCell>
                      <TableCell>{s.position}</TableCell>
                      <TableCell className="text-[11px] tabular-nums text-muted-foreground">
                        {s.policyNo ? `${s.policyNo}（至 ${s.policyValidTo}）` : "未填"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-5 flex items-center justify-between border-t pt-4 text-[11.5px] text-muted-foreground">
              <span>领队签字：________________</span>
              <span>体育组核验：________________</span>
              <span>日期：2026 年 ____ 月 ____ 日</span>
            </div>
          </div>

          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={() => setTeamExportOpen(false)}>
              关闭
            </Button>
            <Button variant="outline" onClick={() => handleExportSingleTeam("csv")}>
              导出 Excel（CSV）
            </Button>
            <Button variant="outline" onClick={() => handleExportSingleTeam("word")}>
              导出 Word
            </Button>
            <Button onClick={() => handleExportSingleTeam("pdf")}>
              <Download className="h-3.5 w-3.5" />
              导出打印版 PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 2：Excel 导入（支持单队导入 / 整设项按班级批量分发） */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-[680px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              {importScope === "entry"
                ? `Excel 单队导入 · ${entry?.className}`
                : `整设项 Excel 批量导入 · ${selectedDiscipline.name}`}
            </DialogTitle>
            <DialogDescription>
              自动校验同设项学号唯一、年级与性别资格、同队球衣号码冲突及保单有效期（≥ {DISCIPLINE_END_DATE}）。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-[11.5px]">
              <span>
                共解析 <strong>{importPreviewRows.length}</strong> 行：
                <span className="ml-1 text-emerald-700">{validImportRows.length} 行有效</span> ·
                <span className="ml-1 text-amber-700">
                  {importPreviewRows.length - validImportRows.length} 行异常（已定位）
                </span>
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toast.info("已下载标准模板《模板-参赛名单.xlsx》")}
              >
                <Download className="h-3.5 w-3.5" />
                下载模板
              </Button>
            </div>

            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>行号</TableHead>
                    {importScope === "discipline" && <TableHead>所属班级</TableHead>}
                    <TableHead>姓名</TableHead>
                    <TableHead>学号</TableHead>
                    <TableHead>号码</TableHead>
                    <TableHead>校验结果</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {importPreviewRows.map((r) => (
                    <TableRow key={r.rowNo} className={r.error ? "bg-amber-50/50" : ""}>
                      <TableCell className="text-muted-foreground">第 {r.rowNo} 行</TableCell>
                      {importScope === "discipline" && <TableCell>{r.className}</TableCell>}
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">{r.studentNo}</TableCell>
                      <TableCell className="tabular-nums">{r.number}</TableCell>
                      <TableCell>
                        {r.error ? (
                          <Badge variant="warning">{r.error}</Badge>
                        ) : (
                          <Badge variant="success">通过</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              取消
            </Button>
            <Button onClick={handleConfirmImport}>仅导入有效行（{validImportRows.length} 人）</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 3：逐个添加队员 */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>逐个添加队员 · {entry?.className}</DialogTitle>
            <DialogDescription>后台直接补录本班学生，自动校验同设项学号唯一与同队号码不重复。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>学生姓名</Label>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="如：赵宇轩" />
              </div>
              <div className="grid gap-1.5">
                <Label>学号（选填）</Label>
                <Input value={newStudentNo} onChange={(e) => setNewStudentNo(e.target.value)} placeholder="自动匹配班级学号" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>球衣号码（1–99）</Label>
                <Input
                  inputMode="numeric"
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value.replace(/[^\d]/g, ""))}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>场上位置</Label>
                <Select value={newPos} onChange={(e) => setNewPos(e.target.value as Student["position"])}>
                  <option value="前锋">前锋</option>
                  <option value="中场">中场</option>
                  <option value="后卫">后卫</option>
                  <option value="门将">门将</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>保单号（同赛季跨设项复用）</Label>
                <Input value={newPolicyNo} onChange={(e) => setNewPolicyNo(e.target.value)} placeholder="选填" />
              </div>
              <div className="grid gap-1.5">
                <Label>保单到期日（须 ≥ {DISCIPLINE_END_DATE}）</Label>
                <Input value={newPolicyValidTo} onChange={(e) => setNewPolicyValidTo(e.target.value)} placeholder="2027-01-31" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              取消
            </Button>
            <Button onClick={handleConfirmAdd}>确认添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 4：编辑队员信息（号码 / 位置 / 队长 / 保单有效期） */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(v) => !v && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑队员 · {editTarget?.name}</DialogTitle>
            <DialogDescription>修改号码、位置、队长身份或补录保单信息；保存后自动记入变更日志。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>球衣号码（1–99）</Label>
                <Input
                  inputMode="numeric"
                  value={editNumber}
                  onChange={(e) => setEditNumber(e.target.value.replace(/[^\d]/g, ""))}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>场上位置</Label>
                <Select value={editPos} onChange={(e) => setEditPos(e.target.value as Student["position"])}>
                  <option value="前锋">前锋</option>
                  <option value="中场">中场</option>
                  <option value="后卫">后卫</option>
                  <option value="门将">门将</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>保单号</Label>
                <Input value={editPolicyNo} onChange={(e) => setEditPolicyNo(e.target.value)} placeholder="如：PA20261101" />
              </div>
              <div className="grid gap-1.5">
                <Label>保单到期日（须 ≥ {DISCIPLINE_END_DATE}）</Label>
                <Input value={editPolicyValidTo} onChange={(e) => setEditPolicyValidTo(e.target.value)} placeholder="2027-01-31" />
              </div>
            </div>
            <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px]">
              <input
                type="checkbox"
                checked={editCaptain}
                onChange={(e) => setEditCaptain(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#12664F]"
              />
              <span>设为本队队长（每队仅 1 名队长，勾选后自动替换原队长）</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              取消
            </Button>
            <Button onClick={handleConfirmEdit}>保存修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 5：本队专属 H5 收集入口（带 entryId，打开直接锁定本班） */}
      <Dialog open={h5Open} onOpenChange={setH5Open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>本队专属 H5 报名入口 · {entry?.className}</DialogTitle>
            <DialogDescription>
              链接已绑定本班参赛球队，家长打开后仅展示本班学生名单（避免选错班），填报后由领队（{entry?.leader}）核对确认提交。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md border !bg-white text-slate-900">
                <QrCode className="h-12 w-12" strokeWidth={1.2} />
              </div>
              <div className="grid gap-1">
                <div className="text-[12.5px] font-medium">
                  {selectedDiscipline.name} · {entry?.className}（专属入口）
                </div>
                <div className="break-all font-mono text-[10.5px] text-muted-foreground">{teamUrl}</div>
                <div className="text-[10.5px] text-muted-foreground">微信扫码直达本班名单，无需下载与登录</div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setH5Open(false)}>
              关闭
            </Button>
            <Button onClick={() => copyText(teamUrl, `「${entry?.className}」专属报名链接`)}>
              <Copy className="h-3.5 w-3.5" />
              复制本队专属链接
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 6：驳回原因 */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(v) => !v && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>驳回报名 · {rejectTarget?.name}</DialogTitle>
            <DialogDescription>驳回原因将通知领队与对应家长，修改后可重新提交。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label>驳回原因</Label>
            <Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              取消
            </Button>
            <Button
              onClick={() => {
                if (entry && rejectTarget) {
                  updateStudentStatus(entry.id, rejectTarget.id, "已驳回", rejectReason.trim());
                  toast.info(`已驳回 ${rejectTarget.name} 的报名`);
                }
                setRejectTarget(null);
              }}
            >
              确认驳回
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
