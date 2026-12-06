import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CalendarDays, Search, Star, X } from "lucide-react";
import { getMatchExecution, isPlaceholderTeamName, usePrototypeState } from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { PortalMatchCard } from "../components/PortalMatchCard";
import { TeamCrest } from "../components/TeamCrest";
import {
  formatMatchDateLabel,
  formatMatchDateShort,
  getMatchdayDates,
  getTeamProfile,
  usePortalContext,
  usePortalMatches,
} from "../portalUtils";

type StatusFilter = "all" | "finished" | "upcoming" | "tbd";

export function PortalMatchesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { disciplines, entries } = usePrototypeState();
  const matches = usePortalMatches();
  const { selectedDisciplineId, pinnedEntryId, setPinnedEntryId } = usePortalContext();

  const initialStatus = (searchParams.get("status") as StatusFilter | null) ?? "all";
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>(
    ["all", "finished", "upcoming", "tbd"].includes(initialStatus) ? initialStatus : "all"
  );
  const [dateFilter, setDateFilter] = React.useState<string>("all");
  const [venueFilter, setVenueFilter] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");
  const [onlyPinned, setOnlyPinned] = React.useState(false);

  const pinnedEntry = pinnedEntryId ? entries.find((e) => e.id === pinnedEntryId) : undefined;
  const pinnedProfile = pinnedEntry ? getTeamProfile(pinnedEntry, matches, disciplines) : undefined;
  const matchdayDates = React.useMemo(() => getMatchdayDates(matches), [matches]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches
      .filter((m) => {
        if (selectedDisciplineId !== "all" && m.disciplineId !== selectedDisciplineId) {
          return false;
        }
        const isBye = m.status === "locked";
        const exec = getMatchExecution(m.id);
        const isFinished = !isBye && exec.state === "FINISHED";
        const isTbd = isBye || isPlaceholderTeamName(m.home) || isPlaceholderTeamName(m.away);

        if (statusFilter === "finished" && !isFinished) return false;
        if (statusFilter === "upcoming" && (isFinished || isTbd)) return false;
        if (statusFilter === "tbd" && !isTbd) return false;

        if (dateFilter !== "all" && m.date !== dateFilter) return false;
        if (venueFilter !== "all" && m.venue !== venueFilter) return false;

        if (onlyPinned && pinnedEntry) {
          if (
            m.disciplineId !== pinnedEntry.disciplineId ||
            (m.home !== pinnedEntry.shortName && m.away !== pinnedEntry.shortName)
          ) {
            return false;
          }
        }

        if (q) {
          const disc = disciplines.find((d) => d.id === m.disciplineId);
          const hay = `${m.home} ${m.away} ${m.stage} ${m.round} ${m.group ?? ""} ${
            disc?.name ?? ""
          } 场${m.code}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort(
        (a, b) =>
          (a.date ?? "99-99").localeCompare(b.date ?? "99-99") ||
          (a.time ?? "99:99").localeCompare(b.time ?? "99:99") ||
          Number(a.code) - Number(b.code)
      );
  }, [
    dateFilter,
    disciplines,
    matches,
    onlyPinned,
    pinnedEntry,
    query,
    selectedDisciplineId,
    statusFilter,
    venueFilter,
  ]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, typeof filtered>();
    filtered.forEach((m) => {
      const key = m.date ?? "未排期 / 待定";
      const arr = map.get(key) ?? [];
      arr.push(m);
      map.set(key, arr);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const venues = Array.from(
    new Set(matches.map((m) => m.venue).filter((v): v is string => Boolean(v)))
  );

  return (
    <div className="space-y-5">
      {/* 轻量级家长「关注班级」快筛条 */}
      <section className="bp-card border-[#CDE8D8] bg-[#F8FCFA] p-3.5 sm:px-4">
        {pinnedEntry && pinnedProfile ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <TeamCrest
                shortName={pinnedEntry.shortName}
                grade={pinnedEntry.grade}
                seed={pinnedEntry.seed}
                size="sm"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-extrabold text-[#0F172A]">
                    {pinnedEntry.className}
                  </span>
                  <span className="bp-tag bp-tag-live">
                    {pinnedProfile.win}胜 {pinnedProfile.draw}平 {pinnedProfile.loss}负
                  </span>
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#64748B]">
                  {pinnedProfile.upcomingMatches[0]
                    ? `下场预告：vs ${
                        pinnedProfile.upcomingMatches[0].home === pinnedEntry.shortName
                          ? pinnedProfile.upcomingMatches[0].away
                          : pinnedProfile.upcomingMatches[0].home
                      }（${pinnedProfile.upcomingMatches[0].date ?? "待排期"} ${
                        pinnedProfile.upcomingMatches[0].time ?? ""
                      }）`
                    : "当前暂无待开赛场次"}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyPinned((v) => !v)}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11.5px] font-bold transition-colors",
                  onlyPinned
                    ? "border-[#009944] bg-[#009944] text-white"
                    : "border-[var(--bp-line-strong)] bg-[#ffffff] text-[#334155]"
                )}
              >
                <Star className={cn("h-3 w-3", onlyPinned && "fill-white")} />
                {onlyPinned ? "正在只看本班" : "只看本班赛程"}
              </button>
              <button
                type="button"
                onClick={() => navigate(`/football/portal/teams/${pinnedEntry.id}`)}
                className="bp-btn-outline h-8 px-2.5 text-[11.5px]"
              >
                班级主页 <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlyPinned(false);
                  setPinnedEntryId(null);
                }}
                title="取消关注"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--bp-line-strong)] bg-[#ffffff] text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#334155]">
              <Star className="h-4 w-4 shrink-0 text-[#F59E0B]" />
              <span>关注孩子所在班级，快速筛选本班赛程与战报</span>
            </div>
            <div className="w-full sm:w-[230px]">
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) setPinnedEntryId(e.target.value);
                }}
                className="bp-select h-8 text-[12px]"
                aria-label="选择要关注的班级"
              >
                <option value="">选择班级快速关注...</option>
                {entries.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.className}（{e.shortName}）
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </section>

      {/* 极简筛选栏：比赛日 + 状态/场地 + 搜索 */}
      <div className="bp-card space-y-3 p-3.5 sm:p-4">
        <div className="bp-no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[var(--bp-line)] pb-2.5">
          <button
            type="button"
            data-active={dateFilter === "all"}
            onClick={() => setDateFilter("all")}
            className="bp-pill"
          >
            全部比赛日
          </button>
          {matchdayDates.map((d) => (
            <button
              key={d}
              type="button"
              data-active={dateFilter === d}
              onClick={() => setDateFilter(d)}
              className="bp-pill font-mono"
            >
              {formatMatchDateShort(d)}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="bp-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { key: "all", label: "全部" },
                { key: "finished", label: "已完赛" },
                { key: "upcoming", label: "未开赛" },
                { key: "tbd", label: "待定 / 轮空" },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={cn(
                  "shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition-colors",
                  statusFilter === item.key
                    ? "bg-[#009944] text-white"
                    : "bg-[#F2F8F4] text-[#334155] hover:text-[#047857]"
                )}
              >
                {item.label}
              </button>
            ))}

            <span className="mx-1 h-4 w-px bg-[var(--bp-line-strong)]" />

            <button
              type="button"
              onClick={() => setVenueFilter("all")}
              className={cn(
                "shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition-colors",
                venueFilter === "all"
                  ? "bg-[#ECFDF5] text-[#047857]"
                  : "text-[#64748B] hover:bg-[#F2F8F4]"
              )}
            >
              全部场地
            </button>
            {venues.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVenueFilter(v)}
                className={cn(
                  "shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition-colors",
                  venueFilter === v
                    ? "bg-[#ECFDF5] text-[#047857]"
                    : "text-[#64748B] hover:bg-[#F2F8F4]"
                )}
              >
                {v}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-[230px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜班级或轮次（如 三1 / 决赛）"
              className="bp-input pl-8"
            />
          </div>
        </div>
      </div>

      {/* 按比赛日分组渲染（清爽白昼标题栏） */}
      {grouped.length > 0 ? (
        <div className="space-y-6">
          {grouped.map(([dateKey, dayMatches]) => (
            <section key={dateKey} className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--bp-line)] pb-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-[#009944]" />
                  <h2 className="text-[15px] font-extrabold text-[#0F172A]">
                    {dateKey === "未排期 / 待定" ? dateKey : formatMatchDateLabel(dateKey)}
                  </h2>
                </div>
                <span className="bp-tag bp-tag-muted">{dayMatches.length} 场</span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {dayMatches.map((m) => (
                  <PortalMatchCard
                    key={m.id}
                    match={m}
                    discipline={disciplines.find((d) => d.id === m.disciplineId)}
                    entries={entries}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="bp-card py-14 text-center text-[13px] text-[#64748B]">
          暂无符合筛选条件的比赛场次
        </div>
      )}
    </div>
  );
}
