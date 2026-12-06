import * as React from "react";
import { Check, Copy, Printer, X } from "lucide-react";
import huoliLogo from "@/assets/huoli-logo.svg";
import { competition, season, type Entry, type MatchItem } from "@/lib/data";
import { getMatchExecution } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import {
  computeDisciplineAnalytics,
  getFeaturedMatch,
  getTotalPlayersCount,
  usePortalContext,
} from "../portalUtils";

function DeterministicQrSvg({ value }: { value: string }) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inBox = (br: number, bc: number) =>
      r >= br && r < br + 7 && c >= bc && c < bc + 7;
    const isBoxOn = (br: number, bc: number) => {
      const dr = r - br;
      const dc = c - bc;
      return (
        dr === 0 ||
        dr === 6 ||
        dc === 0 ||
        dc === 6 ||
        (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
      );
    };
    if (inBox(0, 0)) return isBoxOn(0, 0);
    if (inBox(0, size - 7)) return isBoxOn(0, size - 7);
    if (inBox(size - 7, 0)) return isBoxOn(size - 7, 0);
    return null;
  };

  const cells: JSX.Element[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const finder = isFinder(r, c);
      let on = false;
      if (finder !== null) {
        on = finder;
      } else {
        const seed = (hash ^ (r * 73856093) ^ (c * 19349663)) >>> 0;
        on = seed % 11 < 5;
      }
      if (on) {
        cells.push(<rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0F172A" />);
      }
    }
  }

  return (
    <svg viewBox={`-1 -1 ${size + 2} ${size + 2}`} className="h-20 w-20 rounded-lg bg-[#ffffff] p-1 shadow-sm">
      <rect x="-1" y="-1" width={size + 2} height={size + 2} fill="#ffffff" />
      {cells}
    </svg>
  );
}

export function SharePosterDialog({
  open,
  onOpenChange,
  matches,
  entries,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matches: MatchItem[];
  entries: Entry[];
}) {
  const [copied, setCopied] = React.useState(false);
  const { sportConfig } = usePortalContext();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  const analytics = computeDisciplineAnalytics("all", matches, entries);
  const totalPlayers = getTotalPlayersCount(entries);
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/football/portal`
      : "/football/portal";

  const spotlight = getFeaturedMatch(matches);
  const spotlightExec = spotlight ? getMatchExecution(spotlight.id) : undefined;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("已复制赛事专题链接，可发送至家长微信群");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`专题地址：${shareUrl}`);
    }
  };

  return (
    <div
      className="bp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="赛事宣传海报"
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <div className="bp-surface w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#DCE6E0] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-extrabold text-[#0F172A]">分享赛事海报</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              可直接截图发至班级家长群，或复制链接查看赛程赛果
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="关闭弹窗"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE6E0] text-[#64748B] hover:bg-[#F2F8F4] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-[#DCE6E0] bg-[#ffffff] text-[#0F172A] shadow-md">
          {/* 纯白 VI 抬头（无描边 Logo） */}
          <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] px-4 py-3">
            <img src={huoliLogo} alt="全国健康活力大赛" className="h-9 w-9 shrink-0 object-contain" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-extrabold tracking-[0.04em] text-[#0F172A]">
                  全国健康活力大赛
                </span>
                <span className="text-[#CBD5E1]">|</span>
                <span className="text-[11px] font-semibold text-[#334155]">
                  {sportConfig.projectName}
                </span>
              </div>
              <div className="text-[10.5px] text-[#64748B]">{season.school}</div>
            </div>
          </div>

          {/* 明快白昼封面叠加区 */}
          <div className="relative overflow-hidden px-5 py-5 text-[#ffffff]">
            <img
              src={sportConfig.coverImage}
              alt="校园足球封面"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{ background: sportConfig.theme.heroOverlay }}
            />

            <div className="relative">
              <div className="text-[10.5px] font-bold text-[#FDE047]">{season.term}</div>
              <div className="mt-0.5 text-[20px] font-black leading-snug">{season.name}</div>
              <div className="mt-1 text-[11.5px] text-white/90">
                {competition.scope} · {competition.period}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-white/15 py-2 backdrop-blur-sm">
                  <div className="font-mono text-[15px] font-black">{entries.length} 队</div>
                  <div className="text-[10px] text-white/85">{totalPlayers} 名小将</div>
                </div>
                <div className="rounded-lg bg-white/15 py-2 backdrop-blur-sm">
                  <div className="font-mono text-[15px] font-black">
                    {analytics.finishedCount}/{analytics.totalExecutableCount}
                  </div>
                  <div className="text-[10px] text-white/85">已完赛场次</div>
                </div>
                <div className="rounded-lg bg-white/15 py-2 backdrop-blur-sm">
                  <div className="font-mono text-[15px] font-black">{analytics.totalGoals}</div>
                  <div className="text-[10px] text-white/85">累计进球</div>
                </div>
              </div>

              {spotlight && (
                <div className="mt-3.5 rounded-xl bg-white/15 px-3.5 py-2.5 text-[11.5px] backdrop-blur-md">
                  <div className="text-[10px] font-bold text-[#FDE047]">
                    {spotlightExec?.state === "FINISHED" ? "焦点赛果" : "下场焦点预告"} ·{" "}
                    {spotlight.stage}
                  </div>
                  <div className="mt-1 flex items-center justify-between font-extrabold text-white">
                    <span>{spotlight.home}</span>
                    <span className="font-mono text-[15px]">
                      {spotlightExec?.state === "FINISHED"
                        ? `${spotlightExec.homeScore ?? 0} : ${spotlightExec.awayScore ?? 0}`
                        : "VS"}
                    </span>
                    <span>{spotlight.away}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 bg-[#F6F9F7] px-4 py-3">
            <div className="min-w-0">
              <div className="text-[12px] font-extrabold text-[#0F172A]">扫码或点击进入专题</div>
              <div className="mt-0.5 text-[10.5px] leading-relaxed text-[#475569]">
                实时查看班级赛程、进球事件线、积分晋级与榜单
              </div>
            </div>
            <DeterministicQrSvg value={shareUrl} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => window.print()} className="bp-btn-outline">
            <Printer className="h-3.5 w-3.5" />
            打印 / PDF
          </button>
          <button type="button" onClick={handleCopy} className="bp-btn-primary">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "已复制链接" : "复制链接"}
          </button>
        </div>
      </div>
    </div>
  );
}
