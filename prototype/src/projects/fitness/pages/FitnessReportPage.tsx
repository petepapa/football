import * as React from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { METRIC_MAP } from "../scoring";
import {
  getStudentBestOfficialSummary,
  markReportExported,
  signOffOfficialReport,
  useFitnessState,
} from "../store";

export function FitnessReportPage() {
  const state = useFitnessState();
  const [signer, setSigner] = React.useState("李建国（主管副校长）");

  const anomalyCount = state.roundRecords.filter(
    (r) =>
      (r.source === "official_pre" || r.source === "official_challenge") &&
      r.anomalyFlags.length > 0
  ).length;
  const normalCount = state.students.filter((s) => s.exemption === "normal").length;
  const officialBestList = state.students
    .filter((s) => s.exemption === "normal")
    .map((s) => getStudentBestOfficialSummary(s.id))
    .filter(Boolean);

  const checkinIsolatedCount = state.roundRecords.filter(
    (r) => r.source === "self_checkin"
  ).length;

  return (
    <div className="space-y-6">
      {/* 上报前置校验与数据源隔离声明 */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">国标上报前合规与完整性校验</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[12.5px]">
            <div className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
              <span>正式测试覆盖人数（取预选 + 挑战赛最优）</span>
              <Badge variant="secondary">
                {officialBestList.length} / {normalCount} 人
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
              <span>异常值（缺测 / 超范围）核对清零</span>
              {anomalyCount === 0 ? (
                <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300">
                  已清零
                </Badge>
              ) : (
                <Badge variant="destructive">仍有 {anomalyCount} 条异常待处理</Badge>
              )}
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
              <span>隔离剔除：抽样淘汰赛 / {checkinIsolatedCount} 条打卡 / {state.featuredEvents.length} 个特色项目</span>
              <Badge variant="outline" className="gap-1">
                <ShieldCheck className="h-3 w-3 text-primary" />
                已严格隔离不上报
              </Badge>
            </div>

            {anomalyCount > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-[11.5px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                建议先到「成绩采集与核对 → 异常核对视图」修正异常值再导出最终上报包（原型演示允许继续导出预览）。
              </div>
            )}
          </CardContent>
        </Card>

        {/* 学校签字确认与导出 */}
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px]">学校签字确认与三类产物导出</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-[12.5px]">
            <div className="space-y-2">
              <div className="text-[11.5px] text-muted-foreground">学校确认人签章（责任主体为学校）</div>
              <div className="flex gap-2">
                <Input value={signer} onChange={(e) => setSigner(e.target.value)} />
                <Button
                  variant={state.schoolSignedBy ? "secondary" : "default"}
                  onClick={() => {
                    signOffOfficialReport(signer);
                    toast.success("学校已完成上报数据签字确认");
                  }}
                >
                  <FileCheck2 className="mr-1.5 h-3.5 w-3.5" />
                  {state.schoolSignedBy ? "已签字确认" : "签字确认"}
                </Button>
              </div>
              {state.schoolSignedBy && (
                <div className="flex items-center gap-1.5 text-[11.5px] text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  已由 {state.schoolSignedBy} 于 {state.schoolSignedAt} 签字确认
                </div>
              )}
            </div>

            <div className="grid gap-2 border-t pt-3">
              <Button
                className="justify-between"
                onClick={() => {
                  markReportExported();
                  toast.success(
                    "已导出《北京市第十五中学-学体网兼容国标上报数据_20261202.xlsx》（仅含正式测试最优数据）"
                  );
                }}
              >
                <span>导出学体网兼容上报文件（Excel）</span>
                <Download className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="justify-between"
                onClick={() =>
                  toast.success("已生成《2026学年体测联赛数据分析报告.pdf》")
                }
              >
                <span>生成学期体测联赛数据分析报告（PDF）</span>
                <Download className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="justify-between"
                onClick={() =>
                  toast.success("已批量打包全校班级及个人荣誉电子奖状（PDF）")
                }
              >
                <span>批量导出班级/个人奖状（PDF）</span>
                <Award className="h-4 w-4" />
              </Button>
            </div>
            {state.lastExportedAt && (
              <div className="text-[11px] text-muted-foreground">
                最近导出时间：{state.lastExportedAt}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 第四级：区域质量抽测比对视图 */}
      <Card className="surface">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-[15px]">
                第四级：区域质量抽测比对（教育局视角 · 仅检数据真实性，不做校际排名）
              </CardTitle>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                对照学校上报均分与教育局入校抽测均分，防范数据美化。
              </p>
            </div>
            <Badge variant="outline">严守校际不排名红线</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>抽测年级与班级</TableHead>
                <TableHead>抽测项目</TableHead>
                <TableHead>学校上报均分</TableHead>
                <TableHead>区域抽测均分</TableHead>
                <TableHead>偏差幅度</TableHead>
                <TableHead>真实性比对结论</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.districtSpotChecks.map((item) => {
                const clsName = state.classes.find((c) => c.id === item.classId)?.name;
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{clsName}</TableCell>
                    <TableCell>{METRIC_MAP[item.metric].label}</TableCell>
                    <TableCell className="font-mono">{item.schoolReportedAvg}</TableCell>
                    <TableCell className="font-mono">{item.districtSpotAvg}</TableCell>
                    <TableCell className="font-mono">{item.deviationPct}%</TableCell>
                    <TableCell>
                      <Badge
                        variant={item.verdict === "一致通过" ? "secondary" : "outline"}
                      >
                        {item.verdict}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
