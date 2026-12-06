import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Search, Star } from "lucide-react";
import { usePrototypeState } from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { TeamCrest, getGradeAccentHex } from "../components/TeamCrest";
import { getTeamProfile, usePortalContext, usePortalMatches } from "../portalUtils";

export function PortalTeamsPage() {
  const navigate = useNavigate();
  const { disciplines, entries } = usePrototypeState();
  const matches = usePortalMatches();
  const { selectedDisciplineId, pinnedEntryId, setPinnedEntryId } = usePortalContext();
  const [query, setQuery] = React.useState("");

  const filteredEntries = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (selectedDisciplineId !== "all" && e.disciplineId !== selectedDisciplineId) {
        return false;
      }
      if (!q) return true;
      return `${e.className} ${e.shortName} ${e.grade} ${e.leader}`.toLowerCase().includes(q);
    });
  }, [entries, query, selectedDisciplineId]);

  return (
    <div className="space-y-5">
      <div className="bp-section-head flex-wrap">
        <div className="bp-section-title">
          <span className="bp-section-dot" />
          参赛班级球队（{filteredEntries.length} 支）
        </div>

        <div className="relative w-full sm:w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索班级、简称或领队"
            className="bp-input pl-8"
          />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredEntries.map((entry) => {
          const profile = getTeamProfile(entry, matches, disciplines);
          const isPinned = pinnedEntryId === entry.id;
          const accent = getGradeAccentHex(entry.grade, entry.shortName);
          return (
            <div
              key={entry.id}
              className={cn(
                "bp-card bp-card-interactive overflow-hidden",
                isPinned && "border-[#009944] ring-2 ring-[#009944]/20"
              )}
            >
              {/* 顶部细色条 */}
              <div className="h-1 w-full" style={{ backgroundColor: accent }} />

              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/football/portal/teams/${entry.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <TeamCrest
                      shortName={entry.shortName}
                      grade={entry.grade}
                      seed={entry.seed}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[15.5px] font-extrabold text-[#0F172A]">
                          {entry.className}
                        </span>
                        {entry.seed && <span className="bp-tag bp-tag-gold">{entry.seed}号种子</span>}
                      </div>
                      <div className="mt-0.5 truncate text-[12px] text-[#64748B]">
                        {profile.discipline?.name} · 领队 {entry.leader}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPinnedEntryId(isPinned ? null : entry.id)}
                    title={isPinned ? "取消关注" : "关注此班级"}
                    className={cn(
                      "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      isPinned
                        ? "border-[#F59E0B] bg-[#FEF3C7] text-[#D97706]"
                        : "border-[var(--bp-line-strong)] bg-[#ffffff] text-[#94A3B8] hover:text-[#F59E0B]"
                    )}
                  >
                    <Star className={cn("h-4 w-4", isPinned && "fill-[#F59E0B]")} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/football/portal/teams/${entry.id}`)}
                  className="mt-3.5 flex w-full items-center justify-between border-t border-[var(--bp-line)] pt-2.5 text-[12px]"
                >
                  <div className="flex items-center gap-3 font-mono font-semibold text-[#475569]">
                    <span>{profile.played}赛</span>
                    <span>
                      {profile.win}胜{profile.draw}平{profile.loss}负
                    </span>
                    <span>{profile.rosterStats.length}人名单</span>
                  </div>
                  <span
                    className="inline-flex items-center gap-0.5 font-extrabold"
                    style={{ color: accent }}
                  >
                    主页
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
