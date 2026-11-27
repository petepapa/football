import * as React from "react";
import { Bell, Copy, Link2, QrCode, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { publishStats } from "@/lib/data";

const unsubmitted = [
  { className: "五（2）班", leader: "李强", last: "11-19 已提醒 1 次" },
  { className: "六（3）班", leader: "张丽", last: "尚未查看链接" },
  { className: "六（5）班", leader: "陈晨", last: "11-20 已提醒 1 次" },
];

export function PublishPage() {
  const [copied, setCopied] = React.useState(false);

  return (
    <div className="grid gap-5">

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>报名进度</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3.5">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-[11.5px] text-muted-foreground">整体提交</div>
                <div className="mt-0.5 text-[24px] font-semibold leading-none">
                  {publishStats.submitted}
                  <span className="ml-1 text-[12px] font-normal text-muted-foreground">/ {publishStats.total} 个班</span>
                </div>
              </div>
              <div className="flex gap-4 text-[11px] text-muted-foreground">
                <span>审核中 {publishStats.reviewing}</span>
                <span>未提交 {publishStats.none}</span>
              </div>
            </div>

            {publishStats.byGrade.map((g) => (
              <div key={g.grade} className="grid gap-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span>{g.grade}</span>
                  <span className="text-[11px] text-muted-foreground">
                    提交 {g.submitted}/{g.total} · 锁定 {g.locked}/{g.total}
                  </span>
                </div>
                <Progress value={(g.submitted / g.total) * 100} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>报名入口</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-lg border bg-white">
                <QrCode className="h-16 w-16 text-foreground/80" strokeWidth={1.2} />
              </div>
              <div className="grid gap-1.5">
                <div className="text-[12.5px] font-medium">四年级混合五人制</div>
                <div className="break-all rounded bg-muted px-2 py-1 text-[10.5px] text-muted-foreground">
                  https://football.school.cn/r/4A7K2
                </div>
                <div className="text-[10.5px] text-muted-foreground">有效期至 11-22 20:00</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "已复制" : "复制链接"}
              </Button>
              <Button size="sm" variant="outline">
                <Link2 className="h-3.5 w-3.5" />
                下载二维码
              </Button>
              <Button size="sm" variant="outline">
                <Send className="h-3.5 w-3.5" />
                转发到班级群
              </Button>
              <Button size="sm" variant="outline">
                <Bell className="h-3.5 w-3.5" />
                一键提醒
              </Button>
            </div>
            <div className="rounded-lg bg-muted/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              报名截止后链接自动失效，已提交家长仍可查看报名记录。
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="surface">
        <CardHeader className="pb-4">
          <CardTitle>未报名班级</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {unsubmitted.map((u) => (
            <div key={u.className} className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
              <div className="flex items-center gap-3">
                <span className="text-[12.5px] font-medium">{u.className}</span>
                <span className="text-[11px] text-muted-foreground">领队 {u.leader}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-muted-foreground">{u.last}</span>
                <Badge variant="muted">未提交</Badge>
                <Button size="sm" variant="ghost">
                  提醒
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
