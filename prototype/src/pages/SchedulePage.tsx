import * as React from "react";
import { AlertTriangle, CalendarDays, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { matches } from "@/lib/data";

const dates = Array.from(new Set(matches.map((m) => m.date).filter(Boolean))) as string[];

const statusText: Record<string, { label: string; variant: "secondary" | "warning" | "muted" }> = {
  scheduled: { label: "已排期", variant: "secondary" },
  placeholder: { label: "待定", variant: "warning" },
  locked: { label: "轮空", variant: "muted" },
};

export function SchedulePage() {
  const [view, setView] = React.useState("day");
  const [activeDate, setActiveDate] = React.useState(dates[0]);

  const dayMatches = matches.filter((m) => m.date === activeDate);
  const noon = dayMatches.filter((m) => m.time === "11:20");
  const evening = dayMatches.filter((m) => m.time === "16:50");

  return (
    <div className="grid gap-5">

      <Card className="surface">
        <CardContent className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <Tabs value={view} onValueChange={setView}>
              <TabsList>
                <TabsTrigger value="day">按比赛日</TabsTrigger>
                <TabsTrigger value="slot">按时段</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex gap-1">
              {dates.slice(0, 6).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDate(d)}
                  className={`rounded-md px-2.5 py-1 text-[11.5px] transition-colors ${
                    activeDate === d ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  {d}
                </button>
              ))}
              <span className="px-1 text-[11px] text-muted-foreground">…</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">
              冲突检查
            </Button>
            <Button size="sm" variant="outline">
              导出赛程
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="grid gap-3">
          {[
            { label: "午间时段", time: "11:20–11:45", list: noon },
            { label: "放学后时段", time: "16:50–17:15", list: evening },
          ].map((slot) => (
            <Card key={slot.label} className="surface">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="flex items-center gap-2 text-[13.5px]">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  {slot.label}
                  <span className="text-[11px] font-normal text-muted-foreground">{slot.time}</span>
                </CardTitle>
                <span className="text-[11px] text-muted-foreground">{slot.list.length} 场</span>
              </CardHeader>
              <CardContent className="grid gap-2">
                {slot.list.length === 0 && (
                  <div className="rounded-lg border border-dashed px-3 py-4 text-center text-[11.5px] text-muted-foreground">
                    该时段暂无比赛，可将比赛拖入或批量排入
                  </div>
                )}
                {slot.list.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {m.venue}
                    </div>
                    <div className="flex-1 text-[12.5px]">
                      <span className="font-medium">{m.home}</span>
                      <span className="mx-1.5 text-muted-foreground">vs</span>
                      <span className="font-medium">{m.away}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {m.stage}
                    </Badge>
                    <Badge variant={statusText[m.status].variant}>{statusText[m.status].label}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid content-start gap-4">
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-1.5 text-[13.5px]">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                排期冲突
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-[12px]">
              <div className="rounded-lg bg-amber-50 px-3 py-2.5 leading-relaxed text-amber-800">
                五年级半决赛 2 场尚未排期，需在 11-30 前落位。
              </div>
              <div className="rounded-lg bg-muted/60 px-3 py-2.5 leading-relaxed text-muted-foreground">
                11-25 午间东场地已排四年级 1 场，西场地有 1 场待定。
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[13.5px]">排期统计</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-[12px]">
              {[
                ["总场次", "30"],
                ["已排期", "25"],
                ["待定 / 未排", "5"],
                ["使用比赛日", "10"],
                ["使用场地", "2"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
