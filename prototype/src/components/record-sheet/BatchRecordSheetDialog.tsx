import * as React from "react";
import { CalendarDays, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { competition, type MatchItem } from "@/lib/data";
import {
  getJerseyColor,
  getMatchExecution,
  getRosterForEntry,
  isMatchExecutable,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { buildRecordSheetData, type RecordSheetData } from "./recordSheetModel";
import { printRecordSheets, totalPagesOf } from "./printRecordSheets";

interface BatchRecordSheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 候选比赛（已按当前设项筛选） */
  matches: MatchItem[];
  defaultDate?: string;
}

/** 按比赛日批量合并打印《比赛记录单》：每场固定偶数页，双面打印不错位；对阵未定场次禁止出单 */
export function BatchRecordSheetDialog({ open, onOpenChange, matches, defaultDate }: BatchRecordSheetDialogProps) {
  const { disciplines, entries } = usePrototypeState();

  const dates = React.useMemo(
    () => Array.from(new Set(matches.map((m) => m.date).filter(Boolean) as string[])).sort(),
    [matches]
  );
  const [date, setDate] = React.useState<string>(defaultDate && dates.includes(defaultDate) ? defaultDate : dates[0] ?? "");
  const dayMatches = React.useMemo(
    () =>
      matches
        .filter((m) => m.date === date)
        .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || Number(a.code) - Number(b.code)),
    [matches, date]
  );
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    if (open && defaultDate && dates.includes(defaultDate)) setDate(defaultDate);
  }, [open, defaultDate, dates]);

  React.useEffect(() => {
    setSelected(
      new Set(
        dayMatches
          .filter((m) => isMatchExecutable(m) && getMatchExecution(m.id).state !== "FINISHED")
          .map((m) => m.id)
      )
    );
  }, [dayMatches]);

  const buildData = React.useCallback(
    (m: MatchItem): RecordSheetData => {
      const disc = disciplines.find((d) => d.id === m.disciplineId);
      const rec = getMatchExecution(m.id);
      const hEntry = entries.find((e) => e.disciplineId === m.disciplineId && e.shortName === m.home);
      const aEntry = entries.find((e) => e.disciplineId === m.disciplineId && e.shortName === m.away);
      return buildRecordSheetData({
        match: m,
        competitionName: competition.name,
        host: competition.host,
        disciplineName: disc?.name ?? m.disciplineId,
        formatLabel: disc?.format ?? "五人制",
        periods: disc?.rules.matchDuration.periods ?? 2,
        periodMinutes: disc?.rules.matchDuration.periodMinutes ?? 15,
        isKnockout: m.stage.includes("淘汰") || m.stage.includes("资格"),
        knockoutTieRule: disc?.rules.knockoutTieRule,
        homeRoster: hEntry ? getRosterForEntry(hEntry).filter((s) => s.status !== "已驳回") : [],
        awayRoster: aEntry ? getRosterForEntry(aEntry).filter((s) => s.status !== "已驳回") : [],
        homeJersey: getJerseyColor(rec.homeJersey, "red"),
        awayJersey: getJerseyColor(rec.awayJersey, "blue"),
      });
    },
    [disciplines, entries]
  );

  const chosen = dayMatches.filter((m) => selected.has(m.id));
  const sheets = React.useMemo(() => chosen.map(buildData), [chosen, buildData]);
  const pages = totalPagesOf(sheets);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handlePrint = () => {
    if (sheets.length === 0) {
      toast.warning("请至少选择 1 场可打印的比赛");
      return;
    }
    const ok = printRecordSheets(sheets, `${date} 比赛记录单（${sheets.length} 场）`);
    if (!ok) {
      toast.warning("浏览器拦截了打印窗口，请允许弹窗后重试");
      return;
    }
    toast.success(`已合并 ${sheets.length} 场记录单 · 共 ${pages} 页（${pages / 2} 张纸，双面打印）`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[640px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-primary" />
            按比赛日批量打印记录单
          </DialogTitle>
          <DialogDescription>
            同一比赛日的记录单合并为一个文件；每场固定偶数页，双面打印不会错位。对阵未确定的场次不可出单。
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {dates.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDate(d)}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[12px] transition-colors",
                d === date
                  ? "border-primary/40 bg-primary/10 font-medium text-primary"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              <CalendarDays className="h-3 w-3" />
              {d}
              <span className="text-[10.5px] opacity-70">{matches.filter((m) => m.date === d).length}</span>
            </button>
          ))}
        </div>

        <div className="max-h-[46vh] overflow-y-auto rounded-xl border">
          {dayMatches.length === 0 && (
            <div className="p-6 text-center text-[12.5px] text-muted-foreground">该日暂无场次</div>
          )}
          {dayMatches.map((m) => {
            const executable = isMatchExecutable(m);
            const finished = getMatchExecution(m.id).state === "FINISHED";
            return (
              <label
                key={m.id}
                className={cn(
                  "flex items-center gap-3 border-b px-3.5 py-2.5 text-[12.5px] last:border-b-0",
                  executable ? "cursor-pointer hover:bg-muted/40" : "cursor-not-allowed opacity-60"
                )}
              >
                <Checkbox
                  checked={selected.has(m.id)}
                  disabled={!executable}
                  onCheckedChange={() => executable && toggle(m.id)}
                />
                <span className="w-[46px] font-mono text-[11.5px] text-muted-foreground">{m.time}</span>
                <span className="w-[44px] font-medium">场{m.code}</span>
                <span className="min-w-0 flex-1 truncate">
                  {m.home} <span className="text-muted-foreground">vs</span> {m.away}
                  <span className="ml-2 text-[11px] text-muted-foreground">
                    {m.stage}
                    {m.round && m.round !== m.stage ? ` · ${m.round}` : ""} · {m.venue}
                  </span>
                </span>
                {!executable ? (
                  <span className="shrink-0 text-[11px] text-amber-700">对阵未确定</span>
                ) : finished ? (
                  <span className="shrink-0 text-[11px] text-muted-foreground">已完赛</span>
                ) : null}
              </label>
            );
          })}
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <span className="text-[12px] text-muted-foreground">
            已选 <b className="text-foreground">{sheets.length}</b> 场 · 共 <b className="text-foreground">{pages}</b> 页（
            {pages / 2} 张纸 · 双面）
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button className="gap-1.5" onClick={handlePrint} disabled={sheets.length === 0}>
              <Printer className="h-3.5 w-3.5" />
              合并打印 / 导出 PDF
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
