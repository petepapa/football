import * as React from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  History,
  WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { formatSecondsAsMinSec, METRIC_MAP } from "../scoring";
import {
  getStudentBestOfficialSummary,
  syncOfflineRecords,
  upsertRoundMetricScore,
  useFitnessState,
} from "../store";
import type { FitnessGradeId, FitnessMetricKey } from "../types";

export function FitnessScoringPage() {
  const [searchParams] = useSearchParams();
  const state = useFitnessState();

  const initGrade = (searchParams.get("grade") as FitnessGradeId) || "g10";
  const [gradeId, setGradeId] = React.useState<FitnessGradeId>(initGrade);
  const [classId, setClassId] = React.useState<string>("c10-3");
  const [roundFilter, setRoundFilter] = React.useState<"r-pre" | "r-ch1" | "r-checkin">("r-pre");
  const [onlyAnomaly, setOnlyAnomaly] = React.useState(
    searchParams.get("filter") === "anomaly"
  );
  const [detailStudentId, setDetailStudentId] = React.useState<string | null>(null);

  const gradeClasses = state.classes.filter((c) => c.gradeId === gradeId);
  React.useEffect(() => {
    if (!onlyAnomaly && !gradeClasses.some((c) => c.id === classId) && gradeClasses[0]) {
      setClassId(gradeClasses[0].id);
    }
  }, [classId, gradeClasses, onlyAnomaly]);

  const rows = React.useMemo(() => {
    if (onlyAnomaly) {
      return state.roundRecords
        .filter((r) => r.anomalyFlags.length > 0)
        .map((rec) => ({
          student: state.students.find((s) => s.id === rec.studentId)!,
          record: rec,
        }))
        .filter((x) => Boolean(x.student));
    }

    const classStudents = state.students.filter(
      (s) => s.classId === classId && s.exemption === "normal"
    );
    return classStudents.map((st) => {
      const rec = state.roundRecords.find(
        (r) => r.studentId === st.id && r.roundId === roundFilter
      );
      return { student: st, record: rec };
    });
  }, [classId, onlyAnomaly, roundFilter, state.roundRecords, state.students]);

  const handleEditMetric = (
    studentId: string,
    metric: FitnessMetricKey,
    rawInput: string,
    recRoundId: string,
    recRoundLabel: string,
    recSource: "official_pre" | "official_challenge" | "self_checkin"
  ) => {
    const val = Number(rawInput);
    if (Number.isNaN(val)) return;
    upsertRoundMetricScore({
      studentId,
      roundId: recRoundId,
      roundLabel: recRoundLabel,
      source: recSource,
      metric,
      value: val,
    });
    toast.success(`已更新 ${METRIC_MAP[metric].label} 成绩并按国标重算全能得分`);
  };

  const detailStudent = detailStudentId
    ? state.students.find((s) => s.id === detailStudentId)
    : null;
  const detailBest = detailStudentId
    ? getStudentBestOfficialSummary(detailStudentId)
    : null;
  const detailHistory = detailStudentId
    ? state.roundRecords.filter((r) => r.studentId === detailStudentId)
    : [];

  return (
    <div className="space-y-5">
      {/* 顶部控制条 + 离线暂存 & 数据源隔离 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1">
            {(
              [
                { id: "r-pre", label: "预选赛（正式上报）" },
                { id: "r-ch1", label: "第 1 轮挑战赛（正式取优）" },
                { id: "r-checkin", label: "课外自测打卡（仅激励/不上报）" },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setOnlyAnomaly(false);
                  setRoundFilter(r.id);
                }}
                className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  !onlyAnomaly && roundFilter === r.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <Button
            size="sm"
            variant={onlyAnomaly ? "destructive" : "outline"}
            onClick={() => setOnlyAnomaly((v) => !v)}
          >
            <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
            异常核对视图
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {state.offlinePendingCount > 0 ? (
            <Button
              size="sm"
              variant="outline"
              className="border-amber-300 text-amber-700"
              onClick={() => {
                syncOfflineRecords();
                toast.success("已将操场离线暂存成绩同步校验入库");
              }}
            >
              <WifiOff className="mr-1.5 h-3.5 w-3.5" />
              同步 {state.offlinePendingCount} 批离线暂存
            </Button>
          ) : (
            <Badge variant="secondary" className="gap-1">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              离线暂存已清零
            </Badge>
          )}
        </div>
      </div>

      {/* 年级与班级筛选 */}
      {!onlyAnomaly && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {state.grades.map((g) => (
              <Button
                key={g.id}
                size="sm"
                variant={gradeId === g.id ? "default" : "outline"}
                onClick={() => setGradeId(g.id)}
              >
                {g.name}
              </Button>
            ))}
            <span className="mx-1 text-muted-foreground">|</span>
            {gradeClasses.map((c) => (
              <Button
                key={c.id}
                size="sm"
                variant={classId === c.id ? "secondary" : "ghost"}
                onClick={() => setClassId(c.id)}
              >
                {c.name}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Database className="h-3.5 w-3.5 text-primary" />
            手工录入为主 · 修改数值立即按高中《国标》重算
          </div>
        </div>
      )}

      {/* 成绩录入表 */}
      <Card className="surface">
        <CardHeader className="pb-3">
          <CardTitle className="text-[15px]">
            {onlyAnomaly
              ? "全校异常值核对列表（缺测 / 超范围）"
              : roundFilter === "r-checkin"
              ? "课外锻炼自测打卡记录（与正式测试字段隔离，不进上报）"
              : "测试成绩录入与国标实时折算"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>学生</TableHead>
                <TableHead>50米(秒)</TableHead>
                <TableHead>体前屈(cm)</TableHead>
                <TableHead>立定跳远(cm)</TableHead>
                <TableHead>引体/仰卧(次)</TableHead>
                <TableHead>1000/800米(秒)</TableHead>
                <TableHead>全能分 / 等级</TableHead>
                <TableHead>状态与溯源</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ student, record }) => {
                const recRoundId = record?.roundId ?? roundFilter;
                const recRoundLabel =
                  record?.roundLabel ??
                  (roundFilter === "r-pre"
                    ? "预选赛（全员基准）"
                    : roundFilter === "r-ch1"
                    ? "第 1 轮挑战赛"
                    : "课外自测打卡");
                const recSource =
                  record?.source ??
                  (roundFilter === "r-pre"
                    ? "official_pre"
                    : roundFilter === "r-ch1"
                    ? "official_challenge"
                    : "self_checkin");

                return (
                  <TableRow key={student.id}>
                    <TableCell>
                      <div className="font-medium">{student.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {student.gender} · {state.classes.find((c) => c.id === student.classId)?.name}
                      </div>
                    </TableCell>
                    {(
                      [
                        "sprint50m",
                        "sitAndReach",
                        "standingLongJump",
                        "pullUpOrSitUp",
                        "enduranceRun",
                      ] as FitnessMetricKey[]
                    ).map((mk) => (
                      <TableCell key={mk} className="w-[104px]">
                        <Input
                          type="number"
                          step={mk === "sprint50m" || mk === "sitAndReach" ? "0.1" : "1"}
                          defaultValue={record?.metrics[mk] ?? ""}
                          placeholder="待录"
                          onBlur={(e) => {
                            if (e.target.value !== "" && Number(e.target.value) !== record?.metrics[mk]) {
                              handleEditMetric(
                                student.id,
                                mk,
                                e.target.value,
                                recRoundId,
                                recRoundLabel,
                                recSource === "knockout_demo" ? "official_pre" : recSource
                              );
                            }
                          }}
                          className="h-8 w-[86px] text-[12px]"
                        />
                        {mk === "enduranceRun" && record?.metrics.enduranceRun && (
                          <div className="mt-0.5 text-[10px] text-muted-foreground">
                            {formatSecondsAsMinSec(record.metrics.enduranceRun)}
                          </div>
                        )}
                      </TableCell>
                    ))}
                    <TableCell>
                      {record ? (
                        <div>
                          <span className="font-semibold text-primary">{record.totalScore}</span>
                          <Badge variant="outline" className="ml-1.5 text-[10px]">
                            {record.gradeLevel}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-[11.5px] text-muted-foreground">本轮未参与</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        {record?.anomalyFlags.length ? (
                          <Badge variant="destructive" className="text-[10px]">
                            {record.anomalyFlags.join("；")}
                          </Badge>
                        ) : record ? (
                          <Badge variant="secondary" className="text-[10px]">
                            {record.source === "self_checkin" ? "打卡仅激励" : "正常留痕"}
                          </Badge>
                        ) : null}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-1.5 text-[11px] text-primary"
                          onClick={() => setDetailStudentId(student.id)}
                        >
                          <History className="mr-1 h-3 w-3" />
                          取最优溯源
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

      {/* 个人多轮成绩取最优溯源弹窗 */}
      <Dialog open={Boolean(detailStudentId)} onOpenChange={() => setDetailStudentId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {detailStudent?.name} · 多轮次独立留痕与「取最优」溯源
            </DialogTitle>
          </DialogHeader>
          {detailBest && (
            <div className="space-y-4 text-[12.5px]">
              <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                <div className="font-semibold">
                  当前国标上报最优全能分：{detailBest.totalScore} 分（{detailBest.gradeLevel}）
                </div>
                <div className="mt-1 text-[11.5px] text-muted-foreground">
                  仅汇总「预选赛 / 挑战赛」正式测试轮次；课外打卡与抽样淘汰赛已自动隔离。
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(Object.keys(detailBest.bestSources) as FitnessMetricKey[]).map((mk) => (
                    <Badge key={mk} variant="outline" className="text-[11px]">
                      {METRIC_MAP[mk].label}：{detailBest.bestMetrics[mk]}
                      {METRIC_MAP[mk].unit}（取自 {detailBest.bestSources[mk]}）
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold">历史轮次明细（独立存储，永不覆盖）</div>
                {detailHistory.map((rec) => (
                  <div key={rec.id} className="rounded-lg border p-3 text-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {rec.roundLabel}
                        <Badge
                          variant={rec.source === "self_checkin" ? "outline" : "secondary"}
                          className="ml-2 text-[10px]"
                        >
                          {rec.source === "self_checkin" ? "课外打卡（不上报）" : "正式测试"}
                        </Badge>
                      </span>
                      <span className="font-semibold text-primary">
                        全能 {rec.totalScore} 分
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      采集：{rec.recordedBy} · {rec.recordedAt}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
