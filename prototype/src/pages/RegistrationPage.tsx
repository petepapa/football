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
  Link2,
  Lock,
  QrCode,
  Send,
  Smartphone,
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
import { publishStats, type Student } from "@/lib/data";
import {
  addStudentToRoster,
  batchApproveRoster,
  getLogsForEntry,
  getRosterForEntry,
  importStudentsToRoster,
  toggleDisciplineRegistration,
  updateStudentStatus,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface ImportPreviewRow {
  rowNo: number;
  name: string;
  studentNo: string;
  number: number;
  position: Student["position"];
  insured: boolean;
  error?: string;
}

const initialUnsubmitted = [
  { id: "u1", className: "五（2）班", leader: "李强", last: "11-19 已提醒 1 次", reminded: false },
  { id: "u2", className: "六（3）班", leader: "张丽", last: "尚未查看链接", reminded: false },
  { id: "u3", className: "六（5）班", leader: "陈晨", last: "11-20 已提醒 1 次", reminded: false },
];

const shortCodeMap: Record<string, string> = {
  d1: "3A1M8",
  d2: "4A7K2",
  d3: "5B9P4",
  d4: "6C3Q9",
};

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
  const [addOpen, setAddOpen] = React.useState(false);
  const [h5Open, setH5Open] = React.useState(false);
  const [rejectTarget, setRejectTarget] = React.useState<Student | null>(null);
  const [rejectReason, setRejectReason] = React.useState("学号与本班名册不符");

  // 逐个添加表单
  const [newName, setNewName] = React.useState("");
  const [newStudentNo, setNewStudentNo] = React.useState("");
  const [newNumber, setNewNumber] = React.useState("");
  const [newPos, setNewPos] = React.useState<Student["position"]>("前锋");
  const [newInsured, setNewInsured] = React.useState(true);

  // 分发与催报状态
  const [copied, setCopied] = React.useState(false);
  const [unsubmitted, setUnsubmitted] = React.useState(initialUnsubmitted);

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
  const uninsured = roster.filter((s) => !s.insured).length;
  const duplicateNumbers = roster.length !== new Set(roster.map((s) => s.number)).size;
  const countValid = roster.length >= 6 && roster.length <= 12;

  const checks = [
    { label: "人数在 6–12 人之间", ok: countValid },
    { label: "球衣号码无重复", ok: !duplicateNumbers },
    { label: "所有学生审核已通过", ok: pending === 0 && roster.length > 0 },
    { label: "免责条款已签署", ok: roster.length > 0 },
    { label: "保险覆盖赛事全程", ok: uninsured === 0 && roster.length > 0 },
  ];

  const nextBaseNo = roster.reduce((acc, s) => Math.max(acc, s.number), 0) + 1;
  const conflictNo = roster[0]?.number ?? 1;
  const importPreviewRows: ImportPreviewRow[] = [
    { rowNo: 2, name: "林子墨", studentNo: "20224011", number: nextBaseNo, position: "前锋", insured: true },
    { rowNo: 3, name: "许嘉禾", studentNo: "20224012", number: nextBaseNo + 1, position: "中场", insured: true },
    {
      rowNo: 4,
      name: "马晨曦",
      studentNo: "20224013",
      number: conflictNo,
      position: "后卫",
      insured: false,
      error: `号码 ${conflictNo} 与现有队员重复`,
    },
  ];
  const validImportRows = importPreviewRows.filter((r) => !r.error);

  const shortUrl = `https://football.school.cn/r/${shortCodeMap[selectedDiscipline.id] ?? selectedDiscipline.id.toUpperCase()}`;

  const handleDisciplineChange = (nextId: string) => {
    setDisciplineId(nextId);
    const first = entries.find((e) => e.disciplineId === nextId);
    if (first) setEntryId(first.id);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(shortUrl).catch(() => {});
    setCopied(true);
    toast.success(`已复制「${selectedDiscipline.name}」领队/家长群报名链接`);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleConfirmAdd = () => {
    if (!entry) return;
    const parsedNo = Number(newNumber);
    if (!newName.trim() || !parsedNo) {
      toast.warning("请填写学生姓名和有效球衣号码");
      return;
    }
    if (roster.some((s) => s.number === parsedNo)) {
      toast.error(`球衣号码 ${parsedNo} 已被占用，请更换号码`);
      return;
    }
    addStudentToRoster(entry.id, {
      id: `${entry.id}-add-${Date.now()}`,
      name: newName.trim(),
      studentNo: newStudentNo.trim() || `20224${String(parsedNo).padStart(3, "0")}`,
      number: parsedNo,
      position: newPos,
      status: "已通过",
      source: "教师代报",
      insured: newInsured,
    });
    setAddOpen(false);
    setNewName("");
    setNewStudentNo("");
    setNewNumber("");
    toast.success(`已添加 ${newName.trim()}（${parsedNo} 号）至 ${entry.className}`);
  };

  const handleConfirmImport = () => {
    if (!entry) return;
    const newStudents: Student[] = validImportRows.map((r, idx) => ({
      id: `${entry.id}-imp-${Date.now()}-${idx}`,
      name: r.name,
      studentNo: r.studentNo,
      number: r.number,
      position: r.position,
      status: "已通过",
      source: "Excel 导入",
      insured: r.insured,
    }));
    importStudentsToRoster(entry.id, newStudents);
    setImportOpen(false);
    toast.success(`已跳过 1 条错误行，成功导入 ${newStudents.length} 名学生`);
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

  const remindOne = (id: string, className: string) => {
    setUnsubmitted((prev) =>
      prev.map((u) => (u.id === id ? { ...u, last: "刚刚已提醒领队", reminded: true } : u))
    );
    toast.success(`已向 ${className} 领队发送催报名提醒`);
  };

  const remindAll = () => {
    setUnsubmitted((prev) => prev.map((u) => ({ ...u, last: "刚刚已提醒领队", reminded: true })));
    toast.success(`已向全部 ${unsubmitted.length} 个未报名班级领队发送催报名提醒`);
  };

  return (
    <div className="grid gap-5">
      {/* 1. 显性设项切换条：一眼看到全部设项与报名状态 */}
      <DisciplineSwitcher
        value={selectedDiscipline.id}
        onChange={handleDisciplineChange}
        hint="请逐个设项审核名单；到截止时间或点击右侧按钮可一键截止本设项外部报名"
        badgeFor={(id) => {
          const d = disciplines.find((x) => x.id === id);
          const dList = entries.filter((e) => e.disciplineId === id);
          const ready = dList.filter((e) => e.rosterStatus === "locked").length;
          if (d?.registrationClosed) return { text: "已截止", tone: "success" };
          return { text: `已审齐 ${ready}/${dList.length}`, tone: ready === dList.length && dList.length > 0 ? "success" : "warning" };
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
                  <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 text-[10px] text-amber-700">
                    {unsubmitted.length}
                  </span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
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

      {/* 2. 显性球队切换条（仅在名单审核模式下展示） */}
      {activeTab === "roster" && (
        <Card className="surface">
          <CardContent className="p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  切换球队（{selectedDiscipline.name} · 共 {candidates.length} 支）
                </span>
                <span className="text-muted-foreground">
                  · 绿勾表示已审齐，橙点表示待审核/未提交
                </span>
              </div>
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
            </div>

            <div className="flex flex-wrap gap-1.5">
              {candidates.map((e) => {
                const active = e.id === entry?.id;
                const teamLocked = e.rosterStatus === "locked";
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
                    {teamLocked ? (
                      <Check className="h-3 w-3 shrink-0 text-emerald-600" />
                    ) : (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    )}
                    <span>{e.className}</span>
                    <span className="text-[10.5px] opacity-65">{e.rosterCount}人</span>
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
                      {pending === 0 && roster.length > 0 ? "已审齐" : entry?.rosterStatus === "pending" ? "未提交" : "待审核"}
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
                    <span className={uninsured > 0 ? "font-medium text-amber-600" : ""}>保险待补 {uninsured}</span>
                  </div>
                </div>

                {/* 三种名单录入方式：管理员后台随时可补录，自动记操作日志 */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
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
                    领队 H5 收集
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
                    <TableHead>保险</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roster.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="py-8 text-center text-[12px] text-muted-foreground">
                        该队暂无名单，可通过上方「Excel 导入」「逐个添加」或「领队 H5 收集」录入。
                      </TableCell>
                    </TableRow>
                  )}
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
                        <Badge
                          variant={
                            s.status === "已通过" ? "secondary" : s.status === "已驳回" ? "muted" : "warning"
                          }
                        >
                          {s.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {s.status === "待审核" ? (
                          <div className="inline-flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (!entry) return;
                                updateStudentStatus(entry.id, s.id, "已通过");
                                toast.success(`已审核通过 ${s.name}`);
                              }}
                            >
                              通过
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setRejectTarget(s)}>
                              驳回
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (!entry) return;
                              updateStudentStatus(entry.id, s.id, "待审核");
                              toast.info(`已将 ${s.name} 置回待审核`);
                            }}
                          >
                            重审
                          </Button>
                        )}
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
                    本队名单各项核对正常，可直接用于检录与秩序册导出。
                  </div>
                ) : (
                  <div className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                    当前有 {pending} 名学生待审核、{uninsured} 名学生保险待补。截止报名后管理员仍可在后台微调，所有改动自动记日志。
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
        /* Tab 2：领队分发与催报 */
        <div className="grid gap-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr]">
            <Card className="surface">
              <CardHeader className="pb-4">
                <CardTitle>各年级报名与锁定进度</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3.5">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-[11.5px] text-muted-foreground">整体提交</div>
                    <div className="mt-0.5 text-[24px] font-semibold leading-none">
                      {publishStats.submitted}
                      <span className="ml-1 text-[12px] font-normal text-muted-foreground">
                        / {entries.length} 支球队
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-4 text-[11px] text-muted-foreground">
                    <span>审核中 {publishStats.reviewing}</span>
                    <span>未提交 {publishStats.none}</span>
                  </div>
                </div>

                {disciplines.map((d, i) => {
                  const dEntries = entries.filter((e) => e.disciplineId === d.id);
                  const dLocked = dEntries.filter((e) => e.rosterStatus === "locked").length;
                  const stat = publishStats.byGrade[i];
                  const submitted = stat
                    ? Math.max(stat.submitted, dLocked)
                    : dEntries.filter((e) => e.rosterStatus !== "pending").length;
                  const pct = dEntries.length ? (submitted / dEntries.length) * 100 : 0;
                  return (
                    <div key={d.id} className="grid gap-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span>{d.name}</span>
                        <span className="text-[11px] text-muted-foreground">
                          提交 {submitted}/{dEntries.length} · 锁定 {dLocked}/{dEntries.length}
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
                <CardTitle>领队 / 家长群报名入口</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-lg border !bg-white text-slate-900">
                    <QrCode className="h-16 w-16" strokeWidth={1.2} />
                  </div>
                  <div className="grid gap-1.5">
                    <div className="text-[12.5px] font-medium">{selectedDiscipline.name}</div>
                    <div className="break-all rounded bg-muted px-2 py-1 font-mono text-[10.5px] text-muted-foreground">
                      {shortUrl}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">
                      有效期至 11-22 20:00 · 领队转发至家长群收集后确认提交
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="outline" onClick={handleCopyLink}>
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? "已复制" : "复制链接"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.info(`已下载「${selectedDiscipline.name}」报名二维码 PNG`)}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    下载二维码
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.success(`已复制发给领队（班主任）的转发话术`)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    复制群通知话术
                  </Button>
                  <Button size="sm" variant="outline" onClick={remindAll}>
                    <Bell className="h-3.5 w-3.5" />
                    一键提醒未报班
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="surface">
            <CardHeader className="flex-row items-center justify-between pb-4">
              <CardTitle>未提交名单的球队</CardTitle>
              <span className="text-[11px] text-muted-foreground">共 {unsubmitted.length} 支</span>
            </CardHeader>
            <CardContent className="grid gap-2">
              {unsubmitted.map((u) => (
                <div key={u.id} className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="text-[12.5px] font-medium">{u.className}</span>
                    <span className="text-[11px] text-muted-foreground">领队 {u.leader}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-muted-foreground">{u.last}</span>
                    <Badge variant={u.reminded ? "info" : "muted"}>{u.reminded ? "已提醒" : "未提交"}</Badge>
                    <Button size="sm" variant="ghost" onClick={() => remindOne(u.id, u.className)}>
                      {u.reminded ? "再次提醒" : "提醒领队"}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 弹窗 1：Excel 模板下载与导入校验 */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-[640px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              Excel 模板导入与行级校验
            </DialogTitle>
            <DialogDescription>
              下载标准模板填写后上传；系统自动校验学号、重复报名、球衣号码与人数上限。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-[11.5px]">
              <span>
                已解析「模板-参赛名单.xlsx」共 <strong>{importPreviewRows.length}</strong> 行：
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
                    <TableHead>姓名</TableHead>
                    <TableHead>学号</TableHead>
                    <TableHead>号码</TableHead>
                    <TableHead>位置</TableHead>
                    <TableHead>校验结果</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {importPreviewRows.map((r) => (
                    <TableRow key={r.rowNo} className={r.error ? "bg-amber-50/50" : ""}>
                      <TableCell className="text-muted-foreground">第 {r.rowNo} 行</TableCell>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-muted-foreground">{r.studentNo}</TableCell>
                      <TableCell>{r.number}</TableCell>
                      <TableCell>{r.position}</TableCell>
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
            <DialogDescription>后台直接补录本班学生，添加后默认状态为已通过并记入变更日志。</DialogDescription>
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
                <Label>球衣号码</Label>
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
            <label className="flex items-center gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={newInsured}
                onChange={(e) => setNewInsured(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#12664F]"
              />
              已核验有效保险覆盖赛期
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              取消
            </Button>
            <Button onClick={handleConfirmAdd}>确认添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 4：领队转发家长群收集 */}
      <Dialog open={h5Open} onOpenChange={setH5Open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>领队转发家长群收集 · {entry?.className}</DialogTitle>
            <DialogDescription>
              通过 H5 / 小程序在班级家长群自助收集，再由本班领队（{entry?.leader}）核对确认后提交。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
              协作链路：① 管理员转发入口给领队（班主任） → ② 领队发至班级家长群收集 → ③ 领队核对无误后「确认提交本班名单」 → ④ 管理员抽查并锁定。
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md border !bg-white text-slate-900">
                <QrCode className="h-12 w-12" strokeWidth={1.2} />
              </div>
              <div className="grid gap-1">
                <div className="text-[12.5px] font-medium">
                  {selectedDiscipline.name} · {entry?.className}
                </div>
                <div className="break-all font-mono text-[10.5px] text-muted-foreground">{shortUrl}</div>
                <div className="text-[10.5px] text-muted-foreground">微信扫码或点击直达，无需下载与登录</div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setH5Open(false)}>
              关闭
            </Button>
            <Button onClick={handleCopyLink}>
              <Copy className="h-3.5 w-3.5" />
              复制链接发给领队
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 5：驳回原因 */}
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
