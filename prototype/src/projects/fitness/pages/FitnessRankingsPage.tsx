import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { Printer, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { METRIC_MAP, RANKABLE_METRICS } from "../scoring";
import { getStudentBestOfficialSummary, useFitnessState } from "../store";
import type { FitnessGradeId, FitnessMetricKey } from "../types";

type BoardTab = "allround" | "single" | "personal" | "progress" | "participation" | "featured";

export function FitnessRankingsPage() {
  const [searchParams] = useSearchParams();
  const state = useFitnessState();
  const [gradeId, setGradeId] = React.useState<FitnessGradeId>(
    (searchParams.get("grade") as FitnessGradeId) || "g10"
  );
  const [tab, setTab] = React.useState<BoardTab>("allround");
  const [singleMetric, setSingleMetric] = React.useState<FitnessMetricKey>("sprint50m");
  const [showPoster, setShowPoster] = React.useState(false);

  const gradeClasses = state.classes.filter((c) => c.gradeId === gradeId);

  const classRankings = React.useMemo(() => {
    return gradeClasses.map((cls) => {
      const allClsStudents = state.students.filter((s) => s.classId === cls.id);
      const shouldTest = allClsStudents.filter((s) => s.exemption === "normal");
      const summaries = shouldTest
        .map((s) => getStudentBestOfficialSummary(s.id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const allroundAvg = summaries.length
        ? Number((summaries.reduce((a, b) => a + b.totalScore, 0) / summaries.length).toFixed(1))
        : 0;

      const singleAvg = summaries.length
        ? Number(
            (
              summaries.reduce((a, b) => a + (b.metricScores[singleMetric] ?? 0), 0) /
              summaries.length
            ).toFixed(1)
          )
        : 0;

      const preRecs = state.roundRecords.filter(
        (r) => r.source === "official_pre" && shouldTest.some((s) => s.id === r.studentId)
      );
      const preAvg = preRecs.length
        ? Number((preRecs.reduce((a, b) => a + b.totalScore, 0) / preRecs.length).toFixed(1))
        : allroundAvg;

      const progressDelta = Number((allroundAvg - preAvg).toFixed(1));
      const participationPct = shouldTest.length
        ? Math.round((summaries.length / shouldTest.length) * 100)
        : 0;
      const passRate = summaries.length
        ? Math.round((summaries.filter((s) => s.totalScore >= 60).length / summaries.length) * 100)
        : 0;

      return {
        cls,
        shouldCount: shouldTest.length,
        testedCount: summaries.length,
        allroundAvg,
        singleAvg,
        preAvg,
        progressDelta,
        participationPct,
        passRate,
      };
    });
  }, [gradeClasses, singleMetric, state.roundRecords, state.students]);

  const personalTop = React.useMemo(() => {
    return state.students
      .filter((s) => s.gradeId === gradeId && s.exemption === "normal")
      .map((s) => getStudentBestOfficialSummary(s.id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 15);
  }, [gradeId, state.students]);

  const featuredBoard = React.useMemo(() => {
    return state.featuredEvents.map((ev) => {
      const rows = gradeClasses
        .map((cls) => {
          const recs = state.featuredRecords.filter((r) => {
            const st = state.students.find((s) => s.id === r.studentId);
            return r.eventId === ev.id && st?.classId === cls.id;
          });
          const avg = recs.length
            ? Number((recs.reduce((a, b) => a + b.score, 0) / recs.length).toFixed(1))
            : 0;
          return { clsName: cls.name, count: recs.length, avg };
        })
        .sort((a, b) => b.avg - a.avg);
      return { event: ev, rows };
    });
  }, [gradeClasses, state.featuredEvents, state.featuredRecords, state.students]);

  const sortedAllround = [...classRankings].sort((a, b) => b.allroundAvg - a.allroundAvg);
  const sortedSingle = [...classRankings].sort((a, b) => b.singleAvg - a.singleAvg);
  const sortedProgress = [...classRankings].sort((a, b) => b.progressDelta - a.progressDelta);
  const sortedParticipation = [...classRankings].sort(
    (a, b) => b.participationPct - a.participationPct || b.allroundAvg - a.allroundAvg
  );

  return (
    <div className="space-y-5">
      {/* 合规红线说明 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[12px] text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            榜单红线：仅限<strong>本校同年级内</strong>排名，严禁校际排名；身高/体重/BMI/肺活量不进任何榜单；特色项目独立出榜。
          </span>
        </div>
        <Button size="sm" variant="outline" className="bg-background" onClick={() => setShowPoster(true)}>
          <Printer className="mr-1.5 h-3.5 w-3.5" />
          宣传栏打印张贴版
        </Button>
      </div>

      {/* 年级与榜单切换 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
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
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border bg-muted/40 p-1 text-[12px]">
          {(
            [
              { id: "allround", label: "班级全能榜" },
              { id: "single", label: "班级单项榜" },
              { id: "personal", label: "个人荣誉榜" },
              { id: "progress", label: "班级进步榜" },
              { id: "participation", label: "参与率榜" },
              { id: "featured", label: "特色项目独立榜" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                tab === item.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "allround" && (
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">班级全能均分榜（年级内 · 含多轮最优刷新）</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>排名</TableHead>
                  <TableHead>班级</TableHead>
                  <TableHead>班主任</TableHead>
                  <TableHead>实测 / 应测</TableHead>
                  <TableHead>国标达标率</TableHead>
                  <TableHead>全能均分</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedAllround.map((r, i) => (
                  <TableRow key={r.cls.id}>
                    <TableCell className="font-bold text-primary">#{i + 1}</TableCell>
                    <TableCell className="font-semibold">{r.cls.name}</TableCell>
                    <TableCell>{r.cls.leadTeacher}</TableCell>
                    <TableCell>
                      {r.testedCount} / {r.shouldCount}
                    </TableCell>
                    <TableCell>{r.passRate}%</TableCell>
                    <TableCell className="font-mono text-[14px] font-bold text-primary">
                      {r.allroundAvg}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === "single" && (
        <Card className="surface">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <CardTitle className="text-[15px]">
              班级单项榜 · {METRIC_MAP[singleMetric].label}（仅运动表现类）
            </CardTitle>
            <div className="flex flex-wrap gap-1.5">
              {RANKABLE_METRICS.map((m) => (
                <Button
                  key={m.key}
                  size="sm"
                  variant={singleMetric === m.key ? "default" : "outline"}
                  onClick={() => setSingleMetric(m.key)}
                >
                  {m.label}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>排名</TableHead>
                  <TableHead>班级</TableHead>
                  <TableHead>单项国标均分</TableHead>
                  <TableHead>参测人数</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedSingle.map((r, i) => (
                  <TableRow key={r.cls.id}>
                    <TableCell className="font-bold text-primary">#{i + 1}</TableCell>
                    <TableCell className="font-semibold">{r.cls.name}</TableCell>
                    <TableCell className="font-mono font-bold">{r.singleAvg}</TableCell>
                    <TableCell>{r.testedCount} 人</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === "personal" && (
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">年级个人体测荣誉榜（前 15 名 · 取正式测试最优）</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名次</TableHead>
                  <TableHead>姓名</TableHead>
                  <TableHead>班级</TableHead>
                  <TableHead>性别</TableHead>
                  <TableHead>国标等级</TableHead>
                  <TableHead>全能最优分</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {personalTop.map((item, idx) => (
                  <TableRow key={item.student.id}>
                    <TableCell className="font-bold text-primary">#{idx + 1}</TableCell>
                    <TableCell className="font-medium">{item.student.name}</TableCell>
                    <TableCell>
                      {state.classes.find((c) => c.id === item.student.classId)?.name}
                    </TableCell>
                    <TableCell>{item.student.gender}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{item.gradeLevel}</Badge>
                    </TableCell>
                    <TableCell className="font-mono font-bold text-primary">
                      {item.totalScore}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === "progress" && (
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">班级进步榜（鼓励弱班通过挑战赛提升）</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>进步排名</TableHead>
                  <TableHead>班级</TableHead>
                  <TableHead>预选基准均分</TableHead>
                  <TableHead>当前最优均分</TableHead>
                  <TableHead>进步增量</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedProgress.map((r, i) => (
                  <TableRow key={r.cls.id}>
                    <TableCell className="font-bold text-primary">#{i + 1}</TableCell>
                    <TableCell className="font-semibold">{r.cls.name}</TableCell>
                    <TableCell>{r.preAvg}</TableCell>
                    <TableCell>{r.allroundAvg}</TableCell>
                    <TableCell className="font-mono font-bold text-emerald-600">
                      {r.progressDelta > 0 ? `+${r.progressDelta}` : r.progressDelta}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === "participation" && (
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">班级参与率榜（实测 ÷ 应测 · 防止漏测）</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>排名</TableHead>
                  <TableHead>班级</TableHead>
                  <TableHead>应测人数</TableHead>
                  <TableHead>已测人数</TableHead>
                  <TableHead>参与率</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedParticipation.map((r, i) => (
                  <TableRow key={r.cls.id}>
                    <TableCell className="font-bold text-primary">#{i + 1}</TableCell>
                    <TableCell className="font-semibold">{r.cls.name}</TableCell>
                    <TableCell>{r.shouldCount}</TableCell>
                    <TableCell>{r.testedCount}</TableCell>
                    <TableCell className="font-bold text-primary">{r.participationPct}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === "featured" && (
        <div className="grid gap-4 md:grid-cols-2">
          {featuredBoard.map(({ event, rows }) => (
            <Card key={event.id} className="surface">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-[15px]">{event.name}</CardTitle>
                  <Badge variant="outline">独立榜单 · 不进上报</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>名次</TableHead>
                      <TableHead>班级</TableHead>
                      <TableHead>参与人数</TableHead>
                      <TableHead>班级特色均分</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r, i) => (
                      <TableRow key={r.clsName}>
                        <TableCell className="font-bold text-primary">#{i + 1}</TableCell>
                        <TableCell className="font-medium">{r.clsName}</TableCell>
                        <TableCell>{r.count} 人</TableCell>
                        <TableCell className="font-mono font-semibold">{r.avg}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* 宣传栏可打印张贴版预览 */}
      <Dialog open={showPoster} onOpenChange={setShowPoster}>
        <DialogContent className="max-h-[84vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>校园宣传栏张贴版预览（A3/A4 可打印）</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 rounded-xl border-2 border-primary/30 bg-muted/20 p-6 text-[12.5px]">
            <div className="border-b pb-3 text-center">
              <div className="text-[18px] font-bold">
                北京市第十五中学体测联赛 · {state.grades.find((g) => g.id === gradeId)?.name}光荣榜
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                一次测试 · 全员参与 · 仅统计运动表现类与国标全能均分（不含校际对比）
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border bg-card p-3">
                <div className="mb-2 font-bold text-primary">班级全能前三名</div>
                {sortedAllround.slice(0, 3).map((r, i) => (
                  <div key={r.cls.id} className="flex justify-between py-1">
                    <span>
                      第 {i + 1} 名 · {r.cls.name}
                    </span>
                    <strong>{r.allroundAvg} 分</strong>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border bg-card p-3">
                <div className="mb-2 font-bold text-emerald-600">班级进步前三名</div>
                {sortedProgress.slice(0, 3).map((r, i) => (
                  <div key={r.cls.id} className="flex justify-between py-1">
                    <span>
                      第 {i + 1} 名 · {r.cls.name}
                    </span>
                    <strong>+{r.progressDelta} 分</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => {
                  toast.success("已生成《体测联赛宣传栏张贴版.pdf》");
                  setShowPoster(false);
                }}
              >
                下载可打印张贴 PDF
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
