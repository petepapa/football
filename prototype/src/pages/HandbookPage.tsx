import * as React from "react";
import { FileText, Download, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { handbookVersions } from "@/lib/data";

export function HandbookPage() {
  const [level, setLevel] = React.useState("discipline");
  const [mask, setMask] = React.useState(false);

  return (
    <div className="grid gap-5">

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.4fr]">
        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>生成设置</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="grid gap-1.5">
              <Label>生成层级</Label>
              <Select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="discipline">设项秩序册（四年级）</option>
                <option value="season">赛季秩序册（全部 4 个设项）</option>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>输出格式</Label>
              <Select defaultValue="pdf">
                <option value="pdf">PDF（打印下发，含目录页码）</option>
                <option value="word">Word（可改版）</option>
                <option value="both">PDF + Word</option>
              </Select>
            </div>
            <div className="flex items-start justify-between rounded-lg border px-3.5 py-3">
              <div>
                <div className="text-[12.5px] font-medium">姓名脱敏</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  内部下发默认全名；公开转发时开启，姓名显示为「李○○」。
                </div>
              </div>
              <Switch checked={mask} onCheckedChange={setMask} />
            </div>
            <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800">
              四年级名单仍有 4 个班未锁定，本次生成将标记为草稿版并带水印。
            </div>
            <Button className="w-full">
              <FileText className="h-4 w-4" />
              生成秩序册
            </Button>
          </CardContent>
        </Card>

        <div className="grid content-start gap-4">
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle>版本记录</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>版本</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>范围</TableHead>
                    <TableHead>生成时间</TableHead>
                    <TableHead>备注</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {handbookVersions.map((v) => (
                    <TableRow key={v.version}>
                      <TableCell className="font-medium">{v.version}</TableCell>
                      <TableCell>
                        <Badge variant={v.watermark ? "warning" : "success"}>
                          {v.watermark && <Lock className="mr-1 h-2.5 w-2.5" />}
                          {v.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{v.scope}</TableCell>
                      <TableCell className="text-muted-foreground">{v.time}</TableCell>
                      <TableCell className="text-muted-foreground">{v.note}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost">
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
              <CardTitle className="text-[13.5px]">秩序册包含</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] text-muted-foreground">
              {[
                "封面与赛事简介",
                "组织委员会",
                "竞赛规程",
                "参赛队与名单",
                "分组与对阵图",
                "完整赛程",
                "场地与时段",
                "参赛须知",
              ].map((x) => (
                <div key={x} className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-primary/50" />
                  {x}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
