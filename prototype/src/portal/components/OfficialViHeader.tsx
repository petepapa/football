import { Link } from "react-router-dom";
import { Share2 } from "lucide-react";
import huoliLogo from "@/assets/huoli-logo.svg";
import { season } from "@/lib/data";
import { usePortalContext } from "../portalUtils";

/**
 * 官方文书 VI 三层抬头（纯白底顶栏 + 活力赛原版无描边 Logo）
 */
export function OfficialViHeader() {
  const { sportConfig, openShareModal } = usePortalContext();

  return (
    <header className="bp-surface relative z-30 border-b border-[var(--bp-line)]">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
        <Link to="/football/portal" className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
          <img
            src={huoliLogo}
            alt="全国健康活力大赛官方标志"
            className="h-9 w-9 shrink-0 object-contain sm:h-11 sm:w-11"
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="truncate text-[15px] font-extrabold tracking-[0.04em] text-[#0F172A] sm:text-[17px]">
                全国健康活力大赛
              </span>
              <span className="hidden h-4 w-px bg-[#CBD5E1] sm:inline-block" aria-hidden="true" />
              <span className="hidden text-[13px] font-semibold text-[#334155] sm:inline">
                {sportConfig.projectName}
              </span>
            </div>
            <div className="mt-0.5 truncate text-[11px] font-medium text-[#64748B] sm:text-[12px]">
              {season.school} · {season.name} · {season.term}
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={openShareModal}
          className="bp-btn-outline shrink-0"
        >
          <Share2 className="h-3.5 w-3.5 text-[#009944]" />
          <span className="hidden sm:inline">分享海报</span>
          <span className="sm:hidden">分享</span>
        </button>
      </div>
    </header>
  );
}
