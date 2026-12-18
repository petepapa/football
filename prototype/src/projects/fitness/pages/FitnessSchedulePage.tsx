import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarClock, MapPin, Plus, Wand2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { TournamentContextBar } from "../components/TournamentContextBar";
import { GENDER_LABEL, getSportLibraryItemById } from "../sportLibraryStore";
import {
  getFitnessTournamentById,
  useActiveTournamentId,
  useFitnessTournaments,
} from "../tournamentStore";
import {
  addTimeSlot,
  addVenue,
  autoScheduleUnassignedMatches,
  updateMatchSchedule,
  useWorkflowData,
} from "../workflowStore";

export function FitnessSchedulePage() {
  const navigate = useNavigate();
  const tournaments = useFitnessTournaments();
  const activeId = useActiveTournamentId();
  const workflow = useWorkflowData();

  const tournament = getFitnessTournamentById(activeId) ?? tournaments[0];
  const [selectedUnitId, setSelectedUnitId] = React.useState("");
  const [tab, setTab] = React.useState<"schedule" | "venues">("schedule");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "unscheduled" | "scheduled" | "finished">("all");

  // 新增场地与时段表单
  const [venueName, setVenueName] = React.useState("");
  const [venueArea, setVenueArea] = React.useState("");
  const [slotLabel, setSlotLabel] = React.useState("");
  const [slotDate, setSlotDate] = React.useState("2026-03-18");
  const [slotStart, setSlotStart] = React.useState("09:40");
  const [slotEnd, setSlotEnd] = React.useState("10:15");

  React.useEffect(() => {
    if (!tournament || tournament.competitionUnits.length === 0) {
      setSelectedUnitId("");
      return;
    }
    if (!tournament.competitionUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(tournament.competitionUnits[0].id);
    }
  }, [tournament, selectedUnitId]);

  if (!tournament) {
    return <TournamentContextBar currentStep="schedule" />;
  }

  const teamMap = new Map(workflow.teams.map((t) => [t.id, t]));
  const unitMatches = workflow.matches.filter((m) => m.unitId === selectedUnitId);
  const filteredMatches = unitMatches.filter((m) =>
    statusFilter === "all" ? true : m.status === statusFilter
  );
  const unscheduledCount = unitMatches.filter((m) => !m.venueId || !m.slotId).length;

  return (
    <div className="space-y-4">
      <TournamentContextBar currentStep="schedule" />

      <section className="mp-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-lg border p-0.5" style={{ borderColor: "var(--mp-border)" }}>
              <button
                type="button"
                onClick={() => setTab("schedule")}
                className="rounded-md px-3 py-1 text-[12.5px] font-medium"
                style={
                  tab === "schedule"
                    ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                    : { color: "var(--mp-text-secondary)" }
                }
              >
                赛程排期表
              </button>
              <button
                type="button"
                onClick={() => setTab("venues")}
                className="rounded-md px-3 py-1 text-[12.5px] font-medium"
                style={
                  tab === "venues"
                    ? { backgroundColor: "var(--mp-primary)", color: "#ffffff" }
                    : { color: "var(--mp-text-secondary)" }
                }
              >
                场地与时段设置
              </button>
            </div>

            {tab === "schedule" && (
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="rounded-lg border px-3 py-1.5 text-[13px] font-medium"
                style={{
                  backgroundColor: "var(--mp-card-bg)",
                  borderColor: "var(--mp-border-strong)",
                  color: "var(--mp-text)",
                }}
              >
                {tournament.competitionUnits.map((u) => {
                  const lib = getSportLibraryItemById(u.sportItemId);
                  return (
                    <option key={u.id} value={u.id}>
                      {u.gradeLabel} · {GENDER_LABEL[u.gender]} — {lib?.name ?? u.sportItemId}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {tab === "schedule" && (
            <button
              type="button"
              onClick={() => {
                const count = autoScheduleUnassignedMatches(selectedUnitId);
                if (count > 0) {
                  toast.success(`已为 ${count} 场未排期比赛自动分配场地与时段`);
                } else {
                  toast.info("当前没有待排期场次，或场地时段已全部占用");
                }
              }}
              className="mp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px]"
            >
              <Wand2 className="h-4 w-4" />
              <span>一键自动排期（待排 {unscheduledCount} 场）</span>
            </button>
          )}
        </div>

        {tab === "schedule" ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `全部 (${unitMatches.length})` },
                  { id: "unscheduled", label: `未排期 (${unscheduledCount})` },
                  {
                    id: "scheduled",
                    label: `已排期待赛 (${unitMatches.filter((m) => m.status === "scheduled").length})`,
                  },
                  {
                    id: "finished",
                    label: `已完赛 (${unitMatches.filter((m) => m.status === "finished").length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className="rounded-lg border px-2.5 py-1 text-[12px]"
                  style={
                    statusFilter === f.id
                      ? {
                          backgroundColor: "var(--mp-primary-soft)",
                          borderColor: "var(--mp-primary)",
                          color: "var(--mp-primary)",
                          fontWeight: 600,
                        }
                      : {
                          backgroundColor: "var(--mp-card-subtle)",
                          borderColor: "var(--mp-border)",
                        }
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--mp-border)" }}>
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderBottom: "1px solid var(--mp-border)",
                      color: "var(--mp-text-muted)",
                    }}
                  >
                    <th className="px-3 py-2.5 font-medium">场序</th>
                    <th className="px-3 py-2.5 font-medium">阶段与轮次</th>
                    <th className="px-3 py-2.5 font-medium">测试班级 / 对阵双方</th>
                    <th className="px-3 py-2.5 font-medium">比赛场地</th>
                    <th className="px-3 py-2.5 font-medium">比赛时段</th>
                    <th className="px-3 py-2.5 font-medium">状态 / 操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMatches.map((m) => {
                    const isRanking = m.matchKind === "RANKING_TEST";
                    const homeName = m.homeTeamId
                      ? teamMap.get(m.homeTeamId)?.name ?? m.homeTeamId
                      : m.homePlaceholder ?? "待定";
                    const awayName = m.awayTeamId
                      ? teamMap.get(m.awayTeamId)?.name ?? m.awayTeamId
                      : m.awayPlaceholder ?? "待定";

                    return (
                      <tr
                        key={m.id}
                        className="border-b last:border-b-0"
                        style={{ borderColor: "var(--mp-border)" }}
                      >
                        <td className="px-3 py-2.5 font-mono text-[11.5px]">#{m.matchNo}</td>
                        <td className="px-3 py-2.5">{m.roundLabel}</td>
                        <td className="px-3 py-2.5 font-semibold">
                          {isRanking ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                                style={{
                                  backgroundColor: "var(--mp-warning-soft)",
                                  color: "var(--mp-warning)",
                                }}
                              >
                                全员普测
                              </span>
                              <span>{homeName}</span>
                              <span
                                className="text-[11.5px] font-normal"
                                style={{ color: "var(--mp-text-muted)" }}
                              >
                                （全员 {m.homeScores.length} 人 · 非对阵）
                              </span>
                            </div>
                          ) : (
                            <span>
                              {homeName}{" "}
                              <span className="mx-1 font-normal opacity-60">vs</span>{" "}
                              {awayName}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={m.venueId ?? ""}
                            onChange={(e) =>
                              updateMatchSchedule(m.id, e.target.value || undefined, m.slotId)
                            }
                            className="rounded border px-2 py-1 text-[12px]"
                            style={{
                              backgroundColor: "var(--mp-card-bg)",
                              borderColor: "var(--mp-border)",
                              color: "var(--mp-text)",
                            }}
                          >
                            <option value="">待分配场地</option>
                            {workflow.venues.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={m.slotId ?? ""}
                            onChange={(e) =>
                              updateMatchSchedule(m.id, m.venueId, e.target.value || undefined)
                            }
                            className="rounded border px-2 py-1 text-[12px]"
                            style={{
                              backgroundColor: "var(--mp-card-bg)",
                              borderColor: "var(--mp-border)",
                              color: "var(--mp-text)",
                            }}
                          >
                            <option value="">待分配时段</option>
                            {workflow.slots.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label} ({s.startTime}-{s.endTime})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          {m.status === "finished" ? (
                            <span
                              className="rounded px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--mp-success-soft)",
                                color: "var(--mp-success)",
                              }}
                            >
                              {isRanking
                                ? `已完赛 (均分 ${m.homeFinalScore})`
                                : `已完赛 (${m.homeFinalScore} : ${m.awayFinalScore})`}
                            </span>
                          ) : (isRanking && Boolean(m.homeTeamId)) ||
                            (m.homeTeamId && m.awayTeamId) ? (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/fitness/page/score-entry?tournamentId=${encodeURIComponent(
                                    tournament.id
                                  )}&matchId=${encodeURIComponent(m.id)}`
                                )
                              }
                              className="mp-btn-secondary px-2.5 py-1 text-[11.5px]"
                            >
                              去录分 →
                            </button>
                          ) : (
                            <span style={{ color: "var(--mp-text-muted)" }}>待前序落位</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          /* 场地与时段内置设置 */
          <div className="grid gap-4 md:grid-cols-2">
            <div className="mp-subtle-panel space-y-3 p-4">
              <div className="flex items-center gap-2 text-[14px] font-semibold">
                <MapPin className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
                <span>校园场地列表（{workflow.venues.length}）</span>
              </div>
              <div className="space-y-2">
                {workflow.venues.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-lg border p-2.5 text-[12.5px]"
                    style={{
                      backgroundColor: "var(--mp-card-bg)",
                      borderColor: "var(--mp-border)",
                    }}
                  >
                    <div className="font-semibold">{v.name}</div>
                    <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
                      {v.area} · {v.capacityLabel}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="新场地名，如 东操场 3 号区"
                  className="flex-1 rounded-lg border px-2.5 py-1.5 text-[12.5px]"
                  style={{ borderColor: "var(--mp-border)" }}
                />
                <input
                  type="text"
                  value={venueArea}
                  onChange={(e) => setVenueArea(e.target.value)}
                  placeholder="位置说明"
                  className="w-28 rounded-lg border px-2.5 py-1.5 text-[12.5px]"
                  style={{ borderColor: "var(--mp-border)" }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!venueName.trim()) return;
                    addVenue(venueName, venueArea, "1 块标准对阵区");
                    setVenueName("");
                    setVenueArea("");
                    toast.success("已添加场地");
                  }}
                  className="mp-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[12px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加
                </button>
              </div>
            </div>

            <div className="mp-subtle-panel space-y-3 p-4">
              <div className="flex items-center gap-2 text-[14px] font-semibold">
                <CalendarClock className="h-4 w-4" style={{ color: "var(--mp-primary)" }} />
                <span>可用比赛时段（{workflow.slots.length}）</span>
              </div>
              <div className="space-y-2">
                {workflow.slots.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border p-2.5 text-[12.5px]"
                    style={{
                      backgroundColor: "var(--mp-card-bg)",
                      borderColor: "var(--mp-border)",
                    }}
                  >
                    <span className="font-semibold">{s.label}</span>
                    <span style={{ color: "var(--mp-text-muted)" }}>
                      {s.date} {s.startTime}-{s.endTime}
                    </span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <input
                  type="text"
                  value={slotLabel}
                  onChange={(e) => setSlotLabel(e.target.value)}
                  placeholder="时段名称，如 第3日大课间"
                  className="col-span-2 rounded-lg border px-2.5 py-1.5 text-[12.5px]"
                  style={{ borderColor: "var(--mp-border)" }}
                />
                <input
                  type="date"
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="rounded-lg border px-2.5 py-1.5 text-[12px]"
                  style={{ borderColor: "var(--mp-border)" }}
                />
                <div className="flex items-center gap-1">
                  <input
                    type="time"
                    value={slotStart}
                    onChange={(e) => setSlotStart(e.target.value)}
                    className="w-full rounded-lg border px-1.5 py-1.5 text-[12px]"
                    style={{ borderColor: "var(--mp-border)" }}
                  />
                  <input
                    type="time"
                    value={slotEnd}
                    onChange={(e) => setSlotEnd(e.target.value)}
                    className="w-full rounded-lg border px-1.5 py-1.5 text-[12px]"
                    style={{ borderColor: "var(--mp-border)" }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!slotLabel.trim()) return;
                    addTimeSlot(slotLabel, slotDate, slotStart, slotEnd);
                    setSlotLabel("");
                    toast.success("已添加比赛时段");
                  }}
                  className="mp-btn-primary col-span-2 py-1.5 text-[12.5px]"
                >
                  + 添加时段
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end border-t pt-4" style={{ borderColor: "var(--mp-border)" }}>
          <button
            type="button"
            onClick={() =>
              navigate(`/fitness/page/score-entry?tournamentId=${encodeURIComponent(tournament.id)}`)
            }
            className="mp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium"
          >
            <span>下一步：赛果录入</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
