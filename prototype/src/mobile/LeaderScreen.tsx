import { Bell, Copy, Send, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export function LeaderScreen() {
  return (
    <div className="flex h-full flex-col bg-[#F6F8F7]">
      <div className="bg-gradient-to-br from-[#0F4F3C] to-[#1B7F62] px-5 pb-4 pt-9 text-white">
        <div className="text-[10.5px] opacity-75">汉峪小学 · 第四届校长杯</div>
        <div className="mt-0.5 text-[15px] font-semibold">五（1）班 · 领队工作台</div>
        <div className="mt-1 text-[10.5px] opacity-80">四年级混合五人制 · 报名截止 11-22 20:00</div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="rounded-xl border bg-white p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              本班报名进度
            </div>
            <span className="text-[12px] font-medium">4 / 8</span>
          </div>
          <Progress value={50} className="mt-2" />
          <div className="mt-2 flex gap-3 text-[10.5px] text-muted-foreground">
            <span>待审核 1</span>
            <span>已通过 3</span>
            <span>未提交 4</span>
          </div>
        </div>

        <div className="mt-3 rounded-xl border bg-white p-3.5">
          <div className="mb-2 text-[11.5px] font-medium">未报名的学生</div>
          <div className="grid gap-1.5">
            {["王梓豪", "刘雨泽", "陈嘉懿", "张俊杰"].map((n) => (
              <div key={n} className="flex items-center justify-between rounded-lg bg-muted/50 px-2.5 py-1.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[10px] font-medium text-muted-foreground">
                    {n.slice(0, 1)}
                  </span>
                  <span className="text-[11.5px]">{n}</span>
                </div>
                <Badge variant="muted">待家长提交</Badge>
              </div>
            ))}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Button size="sm" variant="outline">
              <Copy className="h-3.5 w-3.5" />
              复制链接
            </Button>
            <Button size="sm" variant="outline">
              <Bell className="h-3.5 w-3.5" />
              催报名
            </Button>
          </div>
        </div>

        <div className="mt-3 rounded-xl border bg-white p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11.5px] font-medium">已提交名单</span>
            <span className="text-[10px] text-muted-foreground">共 4 人</span>
          </div>
          <div className="grid gap-1">
            {[
              ["李明轩", "9", "前锋", "已通过"],
              ["王子涵", "7", "中场", "已通过"],
              ["刘思远", "1", "门将", "已通过"],
              ["赵一诺", "5", "后卫", "待审核"],
            ].map(([name, no, pos, status]) => (
              <div key={name} className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[11.5px]">
                <span className="w-5 text-center font-medium text-muted-foreground">{no}</span>
                <span className="flex-1">{name}</span>
                <span className="text-[10.5px] text-muted-foreground">{pos}</span>
                <Badge variant={status === "已通过" ? "success" : "warning"} className="h-4 px-1.5 text-[9.5px]">
                  {status}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 rounded-lg bg-[#F1F8F4] px-3 py-2 text-[10.5px] leading-relaxed text-[#0F4F3C]">
          提醒：系统每天最多提醒一次；家长提交后无需再确认，管理员审核通过即进入正式名单。
        </div>
      </div>

      <div className="border-t bg-white px-4 py-3">
        <Button size="sm" className="w-full bg-[#12664F] hover:bg-[#0F4F3C]">
          <Send className="h-3.5 w-3.5" />
          转发报名链接到班级群
        </Button>
      </div>
    </div>
  );
}
