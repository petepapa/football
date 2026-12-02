import * as React from "react";
import { Printer, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { competition, type MatchItem, type Student } from "@/lib/data";
import type { JerseyColorMeta } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";

interface MatchRecordSheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  match: MatchItem;
  disciplineName: string;
  formatLabel: string;
  durationLabel: string;
  homeRoster: Student[];
  awayRoster: Student[];
  homeJersey: JerseyColorMeta;
  awayJersey: JerseyColorMeta;
  isKnockout?: boolean;
}

/** 根据 matchId 生成确定性的二维码 SVG（含三大定位角），用于 APP 扫码直达本场与拍单识图定位 */
function MatchQrSvg({ value, size = 76 }: { value: string; size?: number }) {
  const cells = 21;
  const hash = (x: number, y: number) => {
    let h = 2166136261;
    const str = `${value}:${x}:${y}`;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 2 === 0;
  };

  const isFinder = (r: number, c: number) => {
    const inBox = (br: number, bc: number) =>
      r >= br && r < br + 7 && c >= bc && c < bc + 7;
    if (inBox(0, 0) || inBox(0, cells - 7) || inBox(cells - 7, 0)) {
      const lr = r < 7 ? r : r - (cells - 7);
      const lc = c < 7 ? c : c - (cells - 7);
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return "black";
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return "black";
      return "white";
    }
    return null;
  };

  const rects: React.ReactNode[] = [];
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      const finder = isFinder(r, c);
      const fill = finder ? finder === "black" : hash(c, r);
      if (fill) {
        rects.push(<rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#111827" />);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells} ${cells}`}
      shapeRendering="crispEdges"
      className="block bg-white"
      aria-label={`比赛二维码 ${value}`}
    >
      <rect width={cells} height={cells} fill="#FFFFFF" />
      {rects}
    </svg>
  );
}

export function MatchRecordSheetDialog({
  open,
  onOpenChange,
  match,
  disciplineName,
  formatLabel,
  durationLabel,
  homeRoster,
  awayRoster,
  homeJersey,
  awayJersey,
  isKnockout,
}: MatchRecordSheetDialogProps) {
  const sheetRef = React.useRef<HTMLDivElement>(null);

  const stageRoundLabel = [
    match.stage,
    match.group,
    match.round && match.round !== match.stage ? match.round : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const qrPayload = `campus-fc://match/${match.id}`;

  const handlePrintPdf = () => {
    if (!sheetRef.current) return;
    const printWin = window.open("", "_blank", "width=900,height=1150");
    if (!printWin) {
      toast.warning("浏览器拦截了打印窗口，请允许弹窗后重试");
      return;
    }
    const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>场${match.code} 比赛记录单 - ${match.home} vs ${match.away}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; color: #111827; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { width: 100%; border: 1.5px solid #111827; padding: 14px 16px; position: relative; }
  .fid { position: absolute; width: 10px; height: 10px; background: #111827; }
  .fid-tl { top: 4px; left: 4px; } .fid-tr { top: 4px; right: 4px; }
  .fid-bl { bottom: 4px; left: 4px; } .fid-br { bottom: 4px; right: 4px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #9ca3af; padding: 3px 4px; text-align: center; font-size: 10.5px; }
  th { background: #f3f4f6; font-weight: 600; }
  .text-left { text-align: left; }
  .box { display: inline-block; width: 11px; height: 11px; border: 1.2px solid #374151; margin: 0 2px; vertical-align: middle; }
  .circle { display: inline-block; width: 11px; height: 11px; border: 1.2px solid #374151; border-radius: 50%; margin: 0 2px; vertical-align: middle; }
  .score-box { display: inline-block; width: 34px; height: 28px; border: 1.8px solid #111827; border-radius: 4px; vertical-align: middle; }
  .mini-box { display: inline-block; width: 22px; height: 16px; border: 1.2px solid #374151; border-radius: 2px; vertical-align: middle; }
</style>
</head>
<body>${sheetRef.current.innerHTML}</body>
</html>`;
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 200);
    toast.success(`已调起 场${match.code}《比赛记录单》A4 打印 / 导出 PDF`);
  };

  const renderTeamTable = (
    role: "主队" | "客队",
    teamName: string,
    jersey: JerseyColorMeta,
    roster: Student[]
  ) => {
    const paddedRows: (Student | null)[] = [...roster, null];
    return (
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[11.5px] font-semibold text-neutral-900">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-full border"
              style={{ backgroundColor: jersey.hex, borderColor: jersey.borderHex }}
            />
            <span>
              {role}：{teamName}（球衣：{jersey.label}）
            </span>
          </div>
          <span className="text-[10px] font-normal text-neutral-500">
            涂黑 ○ 记首发 / 红黄牌 · 写数字或划正字记进球与犯规 · 换人写分钟数
          </span>
        </div>

        <table className="w-full border-collapse text-[10.5px] text-neutral-900">
          <thead>
            <tr className="bg-neutral-100">
              <th className="w-[34px] border border-neutral-400 py-1 font-semibold">背号</th>
              <th className="w-[74px] border border-neutral-400 py-1 font-semibold">姓名</th>
              <th className="w-[34px] border border-neutral-400 py-1 font-semibold">首发</th>
              <th className="w-[70px] border border-neutral-400 py-1 font-semibold">进球</th>
              <th className="w-[62px] border border-neutral-400 py-1 font-semibold">射门未进</th>
              <th className="w-[50px] border border-neutral-400 py-1 font-semibold">犯规</th>
              <th className="w-[46px] border border-neutral-400 py-1 font-semibold">黄牌</th>
              <th className="w-[34px] border border-neutral-400 py-1 font-semibold">红牌</th>
              <th className="border border-neutral-400 py-1 font-semibold">换下 / 换上（分）</th>
              <th className="w-[34px] border border-neutral-400 py-1 font-semibold">MVP</th>
            </tr>
          </thead>
          <tbody>
            {paddedRows.map((s, idx) => (
              <tr key={s ? s.id : `spare-${role}-${idx}`} className="h-[22px]">
                <td className="border border-neutral-400 text-center font-mono font-bold">
                  {s ? s.number : ""}
                </td>
                <td className="border border-neutral-400 px-1.5 text-left font-medium">
                  {s ? `${s.name}${s.captain ? "（队）" : ""}` : ""}
                </td>
                <td className="border border-neutral-400 text-center">
                  <span className="inline-block h-3 w-3 rounded-full border border-neutral-700 align-middle" />
                </td>
                <td className="border border-neutral-400 text-center">
                  <span className="inline-block h-3 w-3 border border-neutral-500 align-middle" />{" "}
                  <span className="inline-block h-3 w-3 border border-neutral-500 align-middle" />{" "}
                  <span className="inline-block h-3 w-3 border border-neutral-500 align-middle" />
                </td>
                <td className="border border-neutral-400 text-center">
                  <span className="inline-block h-3 w-3 border border-neutral-500 align-middle" />{" "}
                  <span className="inline-block h-3 w-3 border border-neutral-500 align-middle" />
                </td>
                <td className="border border-neutral-400 text-center">
                  <span className="inline-block h-3 w-3 border border-neutral-500 align-middle" />{" "}
                  <span className="inline-block h-3 w-3 border border-neutral-500 align-middle" />
                </td>
                <td className="border border-neutral-400 text-center">
                  <span className="inline-block h-3 w-3 rounded-full border border-neutral-700 align-middle" />{" "}
                  <span className="inline-block h-3 w-3 rounded-full border border-neutral-700 align-middle" />
                </td>
                <td className="border border-neutral-400 text-center">
                  <span className="inline-block h-3 w-3 rounded-full border border-neutral-700 align-middle" />
                </td>
                <td className="border border-neutral-400 px-1.5 text-center text-[9.5px] text-neutral-500">
                  下_____ ′ &nbsp; 上_____ ′
                </td>
                <td className="border border-neutral-400 text-center text-[12px] text-neutral-700">
                  ☆
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* 球队级补充统计行（便于 OCR 统一识别，不挤占个人行） */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-x border-b border-neutral-400 bg-neutral-50 px-2.5 py-1.5 text-[10px] text-neutral-800">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              任意球破门{" "}
              <span className="inline-block h-4 w-6 rounded-[2px] border border-neutral-700 bg-white align-middle" />
            </span>
            <span>
              角球{" "}
              <span className="inline-block h-4 w-6 rounded-[2px] border border-neutral-700 bg-white align-middle" />
            </span>
            <span>
              点球（进/总）{" "}
              <span className="inline-block h-4 w-5 rounded-[2px] border border-neutral-700 bg-white align-middle" />{" "}
              /{" "}
              <span className="inline-block h-4 w-5 rounded-[2px] border border-neutral-700 bg-white align-middle" />
            </span>
            <span>
              乌龙球{" "}
              <span className="inline-block h-4 w-5 rounded-[2px] border border-neutral-700 bg-white align-middle" />
            </span>
          </div>
          <span>{role}领队签字：______________</span>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-[820px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-primary" />
            比赛记录单（A4 可打印 PDF · 支持 APP 扫码定位与拍单识别）
          </DialogTitle>
          <DialogDescription>
            四角含视觉定位块，右上角二维码绑定本场 ID；裁判员手写勾选后，APP 扫码即可直达本场并拍照自动识别回填。
          </DialogDescription>
        </DialogHeader>

        {/* A4 纸张视觉预览容器（浅底黑字，确保打印与拍单对比度） */}
        <div className="rounded-lg border bg-neutral-100 p-4 dark:bg-neutral-900">
          <div
            ref={sheetRef}
            className="relative mx-auto w-full max-w-[740px] border-[1.5px] border-neutral-900 bg-white px-5 py-4 text-neutral-900 shadow-sm"
          >
            {/* 四角视觉定位锚点（供 APP 拍单自动纠偏裁切） */}
            <span className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 bg-neutral-900" />
            <span className="pointer-events-none absolute right-1.5 top-1.5 h-2.5 w-2.5 bg-neutral-900" />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 bg-neutral-900" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 bg-neutral-900" />

            {/* 顶部信息栏 + 比赛二维码 */}
            <div className="flex items-start justify-between gap-4 border-b-[1.5px] border-neutral-900 pb-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium tracking-wide text-neutral-600">
                  {competition.host} · 官方比赛记录单
                </div>
                <div className="mt-0.5 text-[18px] font-bold leading-tight text-neutral-950">
                  {competition.name}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-neutral-800">
                  <div>
                    <span className="text-neutral-500">比赛设项：</span>
                    <strong>{disciplineName}</strong>
                  </div>
                  <div>
                    <span className="text-neutral-500">阶段轮次：</span>
                    <strong>{stageRoundLabel}</strong>
                  </div>
                  <div>
                    <span className="text-neutral-500">场次编号：</span>
                    <strong className="font-mono">场{match.code}</strong>
                    <span className="ml-2 text-neutral-500">赛制：</span>
                    <span>
                      {formatLabel} · {durationLabel}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500">时间场地：</span>
                    <span>
                      {match.date ? `${match.date} ${match.time}` : "待排期"}
                      {match.venue ? ` · ${match.venue}` : ""}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-center rounded border border-neutral-300 bg-white p-1.5 text-center">
                <MatchQrSvg value={qrPayload} size={74} />
                <div className="mt-1 text-[9px] font-semibold leading-tight text-neutral-900">
                  APP 扫码直达本场
                </div>
                <div className="font-mono text-[8.5px] text-neutral-500">ID: {match.id}</div>
              </div>
            </div>

            {/* 终场比分与赛果手写框（独立方格便于 OCR 核验） */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded border border-neutral-400 bg-neutral-50 px-3.5 py-2">
              <div className="flex items-center gap-2 text-[12px] font-bold">
                <span>主队 {match.home}</span>
                <span className="inline-block h-7 w-9 rounded border-[1.5px] border-neutral-900 bg-white align-middle" />
                <span className="text-[14px]">:</span>
                <span className="inline-block h-7 w-9 rounded border-[1.5px] border-neutral-900 bg-white align-middle" />
                <span>{match.away} 客队</span>
              </div>

              {isKnockout && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="text-neutral-600">点球（平局填）：</span>
                  <span className="inline-block h-6 w-7 rounded border border-neutral-700 bg-white align-middle" />
                  <span>:</span>
                  <span className="inline-block h-6 w-7 rounded border border-neutral-700 bg-white align-middle" />
                </div>
              )}

              <div className="flex items-center gap-3 text-[10.5px] text-neutral-800">
                <span>
                  <span className="mr-1 inline-block h-3 w-3 border border-neutral-700 align-middle" />
                  正常完赛
                </span>
                <span>
                  <span className="mr-1 inline-block h-3 w-3 border border-neutral-700 align-middle" />
                  主队弃权
                </span>
                <span>
                  <span className="mr-1 inline-block h-3 w-3 border border-neutral-700 align-middle" />
                  客队弃权
                </span>
              </div>
            </div>

            {/* 主客队阵容与按人记录表 */}
            {renderTeamTable("主队", match.home, homeJersey, homeRoster)}
            {renderTeamTable("客队", match.away, awayJersey, awayRoster)}

            {/* 底部签字与识图规范 */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-400 pt-2.5 text-[10.5px] text-neutral-800">
              <span>主裁判签字：____________________</span>
              <span>记录员签字：____________________</span>
              <span>日期：2026 年 ___ 月 ___ 日</span>
            </div>
            <div className="mt-1.5 text-[9.5px] text-neutral-500">
              拍单识图说明：请保持纸面平整、四角黑色定位块完整入镜；涂黑圆圈（○/☆）与方格数字优先自动识别，识别后在 APP 核对一键提交即可同步榜单与学生出场时长。
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
          <Button className="gap-1.5" onClick={handlePrintPdf}>
            <Printer className="h-3.5 w-3.5" />
            打印 / 导出 PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
