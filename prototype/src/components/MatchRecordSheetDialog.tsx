import * as React from "react";
import { FileStack, Printer, QrCode, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { competition, type MatchItem, type Student } from "@/lib/data";
import type { DisciplineRules, JerseyColorMeta } from "@/lib/prototypeStore";
import { formatMatchDisplayName, isMatchExecutable } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { RECORD_SHEET_CSS, RecordSheetPages } from "@/components/record-sheet/RecordSheetPages";
import {
  buildRecordSheetData,
  computeRecordSheetLayout,
  sheetBlockReason,
} from "@/components/record-sheet/recordSheetModel";
import { printRecordSheets } from "@/components/record-sheet/printRecordSheets";

interface MatchRecordSheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  match: MatchItem;
  disciplineName: string;
  formatLabel: string;
  durationLabel: string;
  periodsCount?: number;
  periodMinutes?: number;
  knockoutTieRule?: DisciplineRules["knockoutTieRule"];
  homeRoster: Student[];
  awayRoster: Student[];
  homeJersey: JerseyColorMeta;
  awayJersey: JerseyColorMeta;
  isKnockout?: boolean;
}

const DEMO_SURNAMES = ["李", "王", "张", "刘", "陈", "杨", "赵", "黄", "周", "吴", "徐", "孙", "胡", "朱", "高", "林"];
const DEMO_GIVENS = ["明轩", "浩宇", "思远", "子涵", "一诺", "梓豪", "雨泽", "嘉懿", "俊杰", "天佑", "宇航", "博文", "晨曦", "泽洋", "奕辰", "沐阳"];

/** 演示用：把名单补足到目标人数，验证全班参赛（30+ 人）时的版式 */
function buildExpandedRoster(base: Student[], targetCount: number, prefix: string): Student[] {
  if (base.length >= targetCount) return base;
  const used = new Set(base.map((s) => s.number));
  const list = [...base];
  let num = 1;
  for (let i = base.length; i < targetCount; i += 1) {
    while (used.has(num)) num += 1;
    used.add(num);
    list.push({
      id: `${prefix}-demo-${i + 1}`,
      name:
        DEMO_SURNAMES[(i * 3 + prefix.length) % DEMO_SURNAMES.length] +
        DEMO_GIVENS[(i * 5 + 2) % DEMO_GIVENS.length],
      studentNo: `2026${String(i + 1).padStart(4, "0")}`,
      number: num,
      position: (["门将", "后卫", "中场", "前锋"] as const)[i % 4],
      status: "已通过",
      source: "教师代报",
      insured: true,
    });
  }
  return list;
}

export function MatchRecordSheetDialog({
  open,
  onOpenChange,
  match,
  disciplineName,
  formatLabel,
  durationLabel,
  periodsCount = 2,
  periodMinutes,
  knockoutTieRule,
  homeRoster,
  awayRoster,
  homeJersey,
  awayJersey,
  isKnockout,
}: MatchRecordSheetDialogProps) {
  const [simulateLarge, setSimulateLarge] = React.useState(false);

  const minutes =
    periodMinutes ?? (Number(/×(\d+)/.exec(durationLabel)?.[1]) || 15);

  const data = React.useMemo(
    () =>
      buildRecordSheetData({
        match,
        competitionName: competition.name,
        host: competition.host,
        disciplineName,
        formatLabel,
        periods: periodsCount,
        periodMinutes: minutes,
        isKnockout: Boolean(isKnockout),
        knockoutTieRule,
        homeRoster: simulateLarge ? buildExpandedRoster(homeRoster, 32, "h") : homeRoster,
        awayRoster: simulateLarge ? buildExpandedRoster(awayRoster, 34, "a") : awayRoster,
        homeJersey,
        awayJersey,
      }),
    [
      match,
      disciplineName,
      formatLabel,
      periodsCount,
      minutes,
      isKnockout,
      knockoutTieRule,
      homeRoster,
      awayRoster,
      homeJersey,
      awayJersey,
      simulateLarge,
    ]
  );

  const layout = computeRecordSheetLayout(data);
  const blockReason = sheetBlockReason(match, isMatchExecutable(match));

  const handlePrint = () => {
    if (blockReason) {
      toast.warning(blockReason);
      return;
    }
    const ok = printRecordSheets([data], `场${match.code} 比赛记录单 - ${match.home} vs ${match.away}`);
    if (!ok) {
      toast.warning("浏览器拦截了打印窗口，请允许弹窗后重试");
      return;
    }
    toast.success(`已调起 场${match.code}《比赛记录单》打印（${layout.totalPages} 页 · 请选择双面打印）`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] max-w-[860px] gap-3 overflow-hidden p-0">
        <div className="border-b px-6 pb-4 pt-5">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-primary" />
              比赛记录单 · {formatMatchDisplayName(match, { disciplineName })}
            </DialogTitle>
            <DialogDescription>
              A4 正反面 · 每场固定 {layout.totalPages} 页（{layout.leaves.length} 张纸）· 正面阵容与计数、反面关键事件与签字 ·
              每页带二维码与四角定位块，APP 扫码直达本场并校验正反面是否同一场。
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-md border bg-muted/50 px-2 py-0.5">
                <Users className="h-3 w-3" />
                主 {data.home.players.length} 人 · 客 {data.away.players.length} 人
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border bg-muted/50 px-2 py-0.5">
                <FileStack className="h-3 w-3" />
                {layout.leaves.length > 1 ? "名单超出单面容量，已自动追加续页" : "单张正反面"}
              </span>
              {isKnockout && (
                <span className="rounded-md border bg-muted/50 px-2 py-0.5">
                  淘汰赛：含点球大战区（{data.penaltyRounds} 轮 + 突然死亡）
                </span>
              )}
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted-foreground">
              <Switch checked={simulateLarge} onCheckedChange={setSimulateLarge} />
              演示全班参赛（每队 30+ 人）
            </label>
          </div>
        </div>

        <div className="max-h-[62vh] overflow-y-auto bg-neutral-200/70 px-4 py-5 dark:bg-neutral-900">
          <style>{RECORD_SHEET_CSS}</style>
          <div className="rs-doc rs-preview" style={{ zoom: 0.92 }}>
            <RecordSheetPages data={data} />
          </div>
        </div>

        <DialogFooter className="items-center border-t px-6 pb-5 pt-1 sm:justify-between">
          <span className="text-[11.5px] text-muted-foreground">
            {blockReason ?? "打印时请选择「双面打印 · 沿长边翻页」；浏览器打印窗口可直接另存为 PDF。"}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
            <Button className="gap-1.5" onClick={handlePrint} disabled={Boolean(blockReason)}>
              <Printer className="h-3.5 w-3.5" />
              打印 / 导出 PDF
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
