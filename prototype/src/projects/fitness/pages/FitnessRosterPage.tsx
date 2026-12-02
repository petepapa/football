import * as React from "react";
import { Upload, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { updateStudentExemption, useFitnessState } from "../store";
import type { FitnessGradeId } from "../types";

export function FitnessRosterPage() {
  const { grades, classes, students } = useFitnessState();
  const [gradeId, setGradeId] = React.useState<FitnessGradeId>("g10");
  const [selectedClassId, setSelectedClassId] = React.useState<string>("c10-1");

  const gradeClasses = classes.filter((c) => c.gradeId === gradeId);
  React.useEffect(() => {
    if (!gradeClasses.some((c) => c.id === selectedClassId) && gradeClasses[0]) {
      setSelectedClassId(gradeClasses[0].id);
    }
  }, [gradeId, gradeClasses, selectedClassId]);

  const classStudents = students.filter((s) => s.classId === selectedClassId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {grades.map((g) => (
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

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              toast.success("已校验学体网 Excel 名单模板格式（共 368 名学生与大赛底座一致）")
            }
          >
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            学体网模板导入校验
          </Button>
        </div>
      </div>

      {/* 班级概览 */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {gradeClasses.map((cls) => {
          const list = students.filter((s) => s.classId === cls.id);
          const exemptCnt = list.filter((s) => s.exemption !== "normal").length;
          const active = cls.id === selectedClassId;
          return (
            <Card
              key={cls.id}
              onClick={() => setSelectedClassId(cls.id)}
              className={`surface cursor-pointer transition-all ${
                active ? "border-primary ring-1 ring-primary/30" : ""
              }`}
            >
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold">
                    <Users className="h-4 w-4 text-primary" />
                    {cls.name}
                  </div>
                  <Badge variant={exemptCnt > 0 ? "outline" : "secondary"}>
                    应测 {list.length - exemptCnt} / {list.length} 人
                  </Badge>
                </div>
                <div className="flex justify-between text-[11.5px] text-muted-foreground">
                  <span>班主任：{cls.leadTeacher}</span>
                  <span>引导教师：{cls.guideTeacher}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 班级花名册与免测/缓测管理 */}
      <Card className="surface">
        <CardHeader className="pb-3">
          <CardTitle className="text-[15px]">
            {classes.find((c) => c.id === selectedClassId)?.name} · 名单与免测/缓测核准（
            {classStudents.length} 人）
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>学籍号</TableHead>
                <TableHead>姓名</TableHead>
                <TableHead>性别</TableHead>
                <TableHead>测试资格状态</TableHead>
                <TableHead>操作（实时扣减应测基数）</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classStudents.map((st) => (
                <TableRow key={st.id}>
                  <TableCell className="font-mono text-[12px] text-muted-foreground">
                    {st.studentNo}
                  </TableCell>
                  <TableCell className="font-medium">{st.name}</TableCell>
                  <TableCell>{st.gender}</TableCell>
                  <TableCell>
                    {st.exemption === "normal" ? (
                      <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300">
                        正常参测
                      </Badge>
                    ) : st.exemption === "deferred" ? (
                      <Badge variant="outline">缓测 · {st.exemptionReason}</Badge>
                    ) : (
                      <Badge variant="secondary">免测 · {st.exemptionReason}</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1.5">
                      {(
                        [
                          { id: "normal", label: "正常" },
                          { id: "deferred", label: "设缓测", reason: "校医建议临时缓测" },
                          { id: "exempt", label: "设免测", reason: "医院免体证明已核" },
                        ] as const
                      ).map((opt) => (
                        <Button
                          key={opt.id}
                          size="sm"
                          variant={st.exemption === opt.id ? "default" : "ghost"}
                          className="h-7 px-2 text-[11px]"
                          onClick={() => {
                            updateStudentExemption(
                              st.id,
                              opt.id,
                              "reason" in opt ? opt.reason : undefined
                            );
                            toast.success(`已更新 ${st.name} 参测状态为「${opt.label}」`);
                          }}
                        >
                          {opt.label}
                        </Button>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
