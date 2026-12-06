import { CalendarDays, MapPin, Users } from "lucide-react";
import { competition, season, type Entry, type MatchItem } from "@/lib/data";
import { getMatchExecution, usePrototypeState } from "@/lib/prototypeStore";
import {
  computeDisciplineAnalytics,
  getTotalPlayersCount,
  usePortalContext,
} from "../portalUtils";

/**
 * 轻量化阳光球场封面横幅：
 * 实景白昼封面图 + 通透明快绿荫渐变叠加 + 赛季全称与关键赛事参数（一行收口，首屏直达赛程）
 */
export function BroadcastHero({
  matches,
  entries,
  selectedDisciplineId,
}: {
  matches: MatchItem[];
  entries: Entry[];
  selectedDisciplineId: string;
}) {
  const { sportConfig } = usePortalContext();
  const { timeSlots, regularWeekdays } = usePrototypeState();
  const analytics = computeDisciplineAnalytics(selectedDisciplineId, matches, entries);

  const scopedEntries =
    selectedDisciplineId === "all"
      ? entries
      : entries.filter((e) => e.disciplineId === selectedDisciplineId);
  const totalPlayers = getTotalPlayersCount(scopedEntries);
  const finishedTotal = matches.filter(
    (m) => m.status !== "locked" && getMatchExecution(m.id).state === "FINISHED"
  ).length;
  const execTotal = matches.filter((m) => m.status !== "locked").length;
  const slotLabel = timeSlots.map((s) => s.startTime).join(" / ");

  return (
    <section className="relative overflow-hidden bg-[#047857] text-white">
      <img
        src={sportConfig.coverImage}
        alt="校园绿茵足球赛场"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        className="absolute inset-0"
        style={{ background: sportConfig.theme.heroOverlay }}
      />

      <div className="relative mx-auto max-w-[1240px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="max-w-[740px]">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="rounded-full bg-[#ffffff]/20 px-2.5 py-0.5 text-white backdrop-blur-sm">
              {season.term}
            </span>
            <span className="rounded-full bg-[#ffffff]/20 px-2.5 py-0.5 text-white backdrop-blur-sm">
              {competition.scope} · {sportConfig.formatSummary}
            </span>
          </div>

          <h1 className="mt-2.5 text-[24px] font-black leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.22)] sm:text-[32px]">
            {season.school} · {season.name}
          </h1>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] font-medium text-white/95 sm:text-[13px]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#FDE047]" />
              {competition.period}（{regularWeekdays.length === 5 ? "周一至周五" : regularWeekdays.join("、")} {slotLabel}）
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#A7F3D0]" />
              东 / 西球场
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#FDE047]" />
              {scopedEntries.length} 支班级 · {totalPlayers} 名小将 · 已完赛 {selectedDisciplineId === "all" ? `${finishedTotal}/${execTotal}` : `${analytics.finishedCount}/${analytics.totalExecutableCount}`} 场
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
