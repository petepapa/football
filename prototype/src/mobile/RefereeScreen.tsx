import * as React from "react";
import { AlertTriangle, Check, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const homePlayers = [
  { no: 1, name: "刘思远", pos: "门将" },
  { no: 4, name: "张子涵", pos: "后卫" },
  { no: 6, name: "王雨泽", pos: "后卫" },
  { no: 7, name: "李思远", pos: "中场" },
  { no: 9, name: "李明轩", pos: "前锋" },
];

const awayPlayers = [
  { no: 1, name: "陈一诺", pos: "门将" },
  { no: 3, name: "赵梓豪", pos: "后卫" },
  { no: 5, name: "孙俊杰", pos: "中场" },
  { no: 8, name: "周天佑", pos: "中场" },
  { no: 10, name: "吴博文", pos: "前锋" },
];

export function RefereeScreen() {
  const [checked, setChecked] = React.useState<string[]>(
    [...homePlayers, ...awayPlayers].map((p) => p.name)
  );
  const [starters, setStarters] = React.useState<string[]>(
    [...homePlayers, ...awayPlayers].slice(0, 6).map((p) => p.name)
  );
  const [locked, setLocked] = React.useState(false);

  const toggle = (name: string, list: string[], setList: (v: string[]) => void) => {
    setList(list.includes(name) ? list.filter((x) => x !== name) : [...list, name]);
  };

  return (
    <div className="flex h-full flex-col bg-[#F6F8F7]">
      <div className="bg-gradient-to-br from-[#0F4F3C] to-[#1B7F62] px-5 pb-4 pt-9 text-white">
        <div className="text-[10.5px] opacity-75">四年级 1/4决赛 · 第 E 场</div>
        <div className="mt-0.5 text-[15px] font-semibold">四（9）班 vs 四（5）班</div>
        <div className="mt-1 text-[10.5px] opacity-80">11-25 11:20 · 东场地 · 主裁判 张老师</div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        <div className="flex items-center justify-between rounded-xl border bg-white px-3.5 py-2.5">
          <div className="text-center">
            <div className="text-[11px] text-muted-foreground">四（9）班</div>
            <div className="text-[20px] font-semibold leading-tight">—</div>
          </div>
          <div className="text-[10.5px] text-muted-foreground">赛前检录</div>
          <div className="text-center">
            <div className="text-[11px] text-muted-foreground">四（5）班</div>
            <div className="text-[20px] font-semibold leading-tight">—</div>
          </div>
        </div>

        <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          四（9）班 1 名球员累计 3 张黄牌，本场停赛。如确认放行，需填写原因并留痕。
        </div>

        {[
          { title: "四（9）班", players: homePlayers, tone: "primary" },
          { title: "四（5）班", players: awayPlayers, tone: "muted" },
        ].map((team) => (
          <div key={team.title} className="mt-2.5 rounded-xl border bg-white p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11.5px] font-medium">{team.title}</span>
              <span className="text-[10px] text-muted-foreground">
                应到 10 · 实到 {team.players.length + 5}
              </span>
            </div>
            <div className="grid gap-1">
              {team.players.map((p) => {
                const isIn = checked.includes(p.name);
                const isStarter = starters.includes(p.name);
                return (
                  <div key={p.name} className="flex items-center gap-2 rounded-md px-1 py-1">
                    <button
                      type="button"
                      onClick={() => toggle(p.name, checked, setChecked)}
                      disabled={locked}
                      className={cn(
                        "flex h-4 w-4 items-center justify-center rounded border",
                        isIn ? "border-[#12664F] bg-[#12664F] text-white" : "border-border"
                      )}
                    >
                      {isIn && <Check className="h-2.5 w-2.5" />}
                    </button>
                    <span className="w-5 text-center text-[10.5px] font-medium text-muted-foreground">{p.no}</span>
                    <span className="flex-1 text-[11.5px]">{p.name}</span>
                    <span className="text-[10px] text-muted-foreground">{p.pos}</span>
                    <button
                      type="button"
                      onClick={() => toggle(p.name, starters, setStarters)}
                      disabled={locked}
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[9.5px]",
                        isStarter ? "bg-[#F1F8F4] text-[#0F4F3C]" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {isStarter ? "首发" : "替补"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div className="mt-2.5 rounded-lg bg-white px-3 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
          检录通过后锁定本场阵容，比赛记录只能从已检录球员中选择；锁定后阵容不可变更。
        </div>
      </div>

      <div className="border-t bg-white px-4 py-3">
        <Button
          size="sm"
          className="w-full bg-[#12664F] hover:bg-[#0F4F3C]"
          onClick={() => setLocked(true)}
          disabled={locked}
        >
          <Lock className="h-3.5 w-3.5" />
          {locked ? "阵容已锁定" : "确认检录并锁定阵容"}
        </Button>
        <div className="mt-1.5 text-center text-[10px] text-muted-foreground">
          {locked ? "可前往记录单页面填写比赛数据" : "锁定后才能开始记录比赛"}
        </div>
      </div>
    </div>
  );
}
