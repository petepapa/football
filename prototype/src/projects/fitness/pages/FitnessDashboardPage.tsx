import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Flame,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getStudentBestOfficialSummary, useFitnessState } from "../store";

export function FitnessDashboardPage() {
  const navigate = useNavigate();
  const state = useFitnessState();

  const normalStudents = state.students.filter((s) => s.exemption === "normal");
  const testedStudents = normalStudents.filter((s) =>
    state.roundRecords.some(
      (r) =>
        r.studentId === s.id &&
        (r.source === "official_pre" || r.source === "official_challenge")
    )
  );
  const anomalyRecords = state.roundRecords.filter(
    (r) =>
      (r.source === "official_pre" || r.source === "official_challenge") &&
      r.anomalyFlags.length > 0
  );
  const refreshedStudents = normalStudents.filter((s) =>
    state.roundRecords.some(
      (r) => r.studentId === s.id && r.source === "official_challenge"
    )
  );
  const finishedKnockouts = state.knockoutPairings.filter((p) => p.status === "FINISHED").length;

  const coveragePct = normalStudents.length
    ? Math.round((testedStudents.length / normalStudents.length) * 100)
    : 0;

  const stats = [
    {
      label: "正式测试覆盖率",
      value: `${coveragePct}%`,
      hint: `已测 ${testedStudents.length} / 应测 ${normalStudents.length} 人`,
      icon: CheckCircle2,
      path: "/fitness/scoring",
    },
    {
      label: "异常数据待核对",
      value: String(anomalyRecords.length),
      hint: anomalyRecords.length > 0 ? "含缺测与超范围值，上报前须清零" : "异常已全部清零",
      icon: AlertTriangle,
      path: "/fitness/scoring?filter=anomaly",
    },
    {
      label: "挑战赛刷新人次",
      value: String(refreshedStudents.length),
      hint: `${state.challenges.length} 场班级挑战 · 自动取最优`,
      icon: Flame,
      path: "/fitness/challenge",
    },
    {
      label: "抽样淘汰赛进程",
      value: `${finishedKnockouts} / ${state.knockoutPairings.length}`,
      hint: "高一 6 班示范中（含第 2 轮轮空）",
      icon: Shuffle,
      path: "/fitness/knockout",
    },
  ];

  const todos: { title: string; desc: string; path: string; urgent: boolean }[] = [];
  if (anomalyRecords.length > 0) {
    todos.push({
      title: "异常核对",
      desc: `${anomalyRecords.length} 条正式测试记录存在缺测或超范围异常值，需赛后核对修正`,
      path: "/fitness/scoring?filter=anomaly",
      urgent: true,
    });
  }
  if (state.offlinePendingCount > 0) {
    todos.push({
      title: "离线补传",
      desc: `操场离线暂存 ${state.offlinePendingCount} 批采集记录待同步校验入库`,
      path: "/fitness/scoring",
      urgent: true,
    });
  }
  const pendingKnockout = state.knockoutPairings.filter((p) => p.status !== "FINISHED");
  if (pendingKnockout.length > 0) {
    todos.push({
      title: "淘汰赛待赛",
      desc: `高一年级第 2 轮 ${pendingKnockout[0].code} 场待开赛（10主力+6替补已分层抽出）`,
      path: "/fitness/knockout",
      urgent: false,
    });
  }
  if (!state.schoolSignedBy) {
    todos.push({
      title: "上报签字",
      desc: "异常清零后由学校负责人签字确认，即可导出学体网兼容上报文件",
      path: "/fitness/report",
      urgent: false,
    });
  }

  return (
    <div className="space-y-6">
      {/* 两条铁律与合规红线提示卡 */}
      <div className="grid gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 md:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="text-[12px] leading-relaxed">
            <span className="font-semibold text-foreground">两条铁律：</span>
            <span className="text-muted-foreground">
              ① 一次正式测试同时用于国家体测上报与班级联赛排名（绝不测两遍）；② 测法、器材与《国标》评分口径完全不变。
            </span>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="text-[12px] leading-relaxed">
            <span className="font-semibold text-foreground">合规红线：</span>
            <span className="text-muted-foreground">
              校际绝对不排名 · 身高/体重/BMI/肺活量不进联赛榜 · 特色项目与课外打卡不进国标上报。
            </span>
          </div>
        </div>
      </div>

      {/* 顶部四张指标卡 */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card
              key={s.label}
              className="surface cursor-pointer transition-shadow hover:shadow-md"
              onClick={() => navigate(s.path)}
            >
              <CardContent className="flex items-start justify-between p-5">
                <div>
                  <div className="text-[12px] text-muted-foreground">{s.label}</div>
                  <div className="mt-1.5 text-[24px] font-bold tracking-tight">{s.value}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{s.hint}</div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 待办与快捷入口 */}
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">数据驱动待办事项</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {todos.map((t) => (
              <div
                key={t.title}
                onClick={() => navigate(t.path)}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors hover:bg-muted/50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Badge variant={t.urgent ? "destructive" : "secondary"} className="shrink-0">
                    {t.title}
                  </Badge>
                  <span className="truncate text-[12.5px]">{t.desc}</span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">高频操作入口</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2.5">
            <Button
              variant="outline"
              className="h-auto flex-col items-start gap-1 p-3 text-left"
              onClick={() => navigate("/fitness/scoring")}
            >
              <ClipboardCheck className="h-4 w-4 text-primary" />
              <span className="text-[12.5px] font-medium">成绩录入与核对</span>
              <span className="text-[10.5px] text-muted-foreground">手工录分 · 国标折算</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col items-start gap-1 p-3 text-left"
              onClick={() => navigate("/fitness/knockout")}
            >
              <Shuffle className="h-4 w-4 text-primary" />
              <span className="text-[12.5px] font-medium">分层抽样淘汰赛</span>
              <span className="text-[10.5px] text-muted-foreground">10主力+6替补 · 留痕</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col items-start gap-1 p-3 text-left"
              onClick={() => navigate("/fitness/rankings")}
            >
              <BarChart3 className="h-4 w-4 text-primary" />
              <span className="text-[12.5px] font-medium">五大榜单与张贴版</span>
              <span className="text-[10.5px] text-muted-foreground">宣传栏打印 · 进步榜</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col items-start gap-1 p-3 text-left"
              onClick={() => navigate("/fitness/report")}
            >
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              <span className="text-[12.5px] font-medium">国标上报与报告</span>
              <span className="text-[10.5px] text-muted-foreground">学体网导出 · 抽测比对</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 各年级独立推进情况 */}
      <Card className="surface">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-[15px]">各年级体测联赛推进看板（年级内独立排名）</CardTitle>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/fitness/schedule")}>
            <CalendarClock className="mr-1.5 h-3.5 w-3.5" />
            排测日程与秩序单
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {state.grades.map((g) => {
            const gClasses = state.classes.filter((c) => c.gradeId === g.id);
            const gStudents = state.students.filter(
              (s) => s.gradeId === g.id && s.exemption === "normal"
            );
            const summaries = gStudents
              .map((s) => getStudentBestOfficialSummary(s.id))
              .filter(Boolean);
            const avgScore = summaries.length
              ? Number(
                  (
                    summaries.reduce((acc, s) => acc + (s?.totalScore ?? 0), 0) /
                    summaries.length
                  ).toFixed(1)
                )
              : 0;
            const passCount = summaries.filter((s) => (s?.totalScore ?? 0) >= 60).length;
            const passPct = summaries.length
              ? Math.round((passCount / summaries.length) * 100)
              : 0;
            const gradeAnomalies = state.roundRecords.filter((r) => {
              const st = state.students.find((s) => s.id === r.studentId);
              return st?.gradeId === g.id && r.anomalyFlags.length > 0;
            }).length;

            return (
              <div key={g.id} className="rounded-xl border bg-background/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[14px] font-semibold">{g.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {gClasses.length} 个班 · 应测 {gStudents.length} 人
                    </div>
                  </div>
                  <Badge variant={gradeAnomalies > 0 ? "outline" : "secondary"}>
                    {gradeAnomalies > 0 ? `${gradeAnomalies} 异常待核` : "数据齐备"}
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-muted-foreground">国标及格率</span>
                    <span className="font-semibold text-primary">{passPct}%</span>
                  </div>
                  <Progress value={passPct} className="h-2" />
                </div>

                <div className="flex items-center justify-between border-t pt-2.5 text-[11.5px]">
                  <span className="text-muted-foreground">
                    全能均分 <strong className="text-foreground">{avgScore}</strong>
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => navigate(`/fitness/rankings?grade=${g.id}`)}
                    >
                      看榜单
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => navigate(`/fitness/scoring?grade=${g.id}`)}
                    >
                      录分
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
