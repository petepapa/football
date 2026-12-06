import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarRange, Star, Users } from "lucide-react";
import { type Student } from "@/lib/data";
import { usePrototypeState } from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";
import { PortalMatchCard } from "../components/PortalMatchCard";
import { TeamCrest, getGradeGradientStyle } from "../components/TeamCrest";
import {
  getTeamProfile,
  maskPlayerName,
  usePortalContext,
  usePortalMatches,
} from "../portalUtils";

const POSITION_GROUPS: Student["position"][] = ["门将", "后卫", "中场", "前锋"];

export function PortalTeamDetailPage() {
  const navigate = useNavigate();
  const { entryId = "" } = useParams();
  const { disciplines, entries } = usePrototypeState();
  const matches = usePortalMatches();
  const { sportConfig, pinnedEntryId, setPinnedEntryId } = usePortalContext();

  const entry = entries.find((e) => e.id === entryId);
  if (!entry) {
    return (
      <div className="bp-card p-10 text-center">
        <div className="text-[16px] font-bold">未找到该班级球队</div>
        <button
          type="button"
          onClick={() => navigate("/football/portal/teams")}
          className="bp-btn-primary mt-4"
        >
          <ArrowLeft className="h-4 w-4" />
          返回球队名录
        </button>
      </div>
    );
  }

  const profile = getTeamProfile(entry, matches, disciplines);
  const isPinned = pinnedEntryId === entry.id;

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate("/football/portal/teams")}
          className="bp-btn-outline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          全部参赛球队
        </button>
      </div>

      {/* 明快日光年级色横幅 */}
      <section
        className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_14px_34px_-16px_rgba(15,23,42,0.3)] sm:p-7"
        style={{ background: getGradeGradientStyle(entry.grade, entry.shortName) }}
      >
        <img
          src={sportConfig.coverImage}
          alt="班级球队背景"
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-overlay"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <TeamCrest
              shortName={entry.shortName}
              grade={entry.grade}
              seed={entry.seed}
              size="xl"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-sm">
                  {profile.discipline?.name}
                </span>
                {entry.seed && (
                  <span className="rounded-full bg-[#FDE047] px-2.5 py-0.5 text-[11px] font-black text-[#0F172A]">
                    ★ {entry.seed}号种子队
                  </span>
                )}
              </div>
              <h1 className="mt-2 text-[25px] font-black tracking-tight sm:text-[32px]">
                {entry.className}
              </h1>
              <div className="mt-1 text-[13px] font-medium text-white/90">
                简称 {entry.shortName} · 领队 {entry.leader}
                {entry.coach ? ` · 指导教练 ${entry.coach}` : ""} · 注册名单 {profile.rosterStats.length} 人
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPinnedEntryId(isPinned ? null : entry.id)}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-4 text-[13px] font-extrabold transition-colors",
              isPinned
                ? "border-[#FDE047] bg-[#FDE047] text-[#0F172A]"
                : "border-white/35 bg-white/15 text-white hover:bg-white/25"
            )}
          >
            <Star className={cn("h-4 w-4", isPinned && "fill-[#0F172A]")} />
            {isPinned ? "已关注本班" : "关注此班级"}
          </button>
        </div>

        <div className="relative mt-6 grid grid-cols-5 gap-2 text-center">
          {[
            { label: "已赛", value: `${profile.played}` },
            { label: "胜/平/负", value: `${profile.win}/${profile.draw}/${profile.loss}` },
            { label: "进/失球", value: `${profile.gf}/${profile.ga}` },
            { label: "净胜球", value: profile.gd > 0 ? `+${profile.gd}` : `${profile.gd}` },
            { label: "黄/红牌", value: `${profile.yellow}/${profile.red}` },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl bg-white/15 py-2.5 backdrop-blur-sm"
            >
              <div className="font-mono text-[16px] font-black tabular-nums sm:text-[20px]">
                {s.value}
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold text-white/85">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="space-y-3.5">
          <div className="flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-[#009944]" />
            <h2 className="text-[16px] font-extrabold text-[#0F172A]">
              本班赛程与战报（{profile.teamMatches.length} 场）
            </h2>
          </div>

          {profile.teamMatches.length > 0 ? (
            <div className="space-y-3">
              {profile.teamMatches.map((m) => (
                <PortalMatchCard
                  key={m.id}
                  match={m}
                  discipline={profile.discipline}
                  entries={entries}
                  compact
                />
              ))}
            </div>
          ) : (
            <div className="bp-card py-10 text-center text-[13px] text-[#64748B]">
              暂无已关联的赛程场次
            </div>
          )}
        </section>

        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0284C7]" />
              <h2 className="text-[16px] font-extrabold text-[#0F172A]">参赛大名单</h2>
            </div>
            <span className="text-[11.5px] font-semibold text-[#64748B]">
              共 {profile.rosterStats.length} 名队员
            </span>
          </div>

          <div className="bp-card overflow-hidden">
            <div className="divide-y divide-[var(--bp-line)]">
              {POSITION_GROUPS.map((pos) => {
                const players = profile.rosterStats.filter((p) => p.student.position === pos);
                if (players.length === 0) return null;
                return (
                  <div key={pos} className="p-4">
                    <div className="mb-2.5 text-[11.5px] font-extrabold text-[#64748B]">{pos}</div>
                    <div className="grid gap-2">
                      {players.map((p) => (
                        <div
                          key={p.student.id}
                          className="flex items-center justify-between rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] px-3.5 py-2.5 text-[13px]"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ECFDF5] font-mono text-[12px] font-black text-[#047857]">
                              {p.student.number}
                            </span>
                            <span className="font-extrabold text-[#0F172A]">
                              {maskPlayerName(p.student.name)}
                            </span>
                            {p.student.captain && <span className="bp-tag bp-tag-gold">队长</span>}
                          </div>
                          <div className="flex items-center gap-1.5 font-mono text-[11.5px]">
                            {p.goals > 0 && <span className="bp-tag bp-tag-live">⚽ {p.goals}</span>}
                            {p.mvpCount > 0 && (
                              <span className="bp-tag bp-tag-gold">MVP {p.mvpCount}</span>
                            )}
                            {p.yellow > 0 && <span className="bp-tag bp-tag-gold">黄 {p.yellow}</span>}
                            {p.red > 0 && <span className="bp-tag bp-tag-danger">红 {p.red}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
