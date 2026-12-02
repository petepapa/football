import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Home,
  SlidersHorizontal,
  WifiOff,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { PhoneViewport } from "@/mobile-showcase/PhoneChrome";
import type { MobileScreenContext } from "@/mobile-showcase/types";
import { getStudentBestOfficialSummary, syncOfflineRecords, useFitnessState } from "../store";

const FITNESS_MOBILE_TABS = [
  { key: "home", label: "工作台", icon: Home, screenId: "T-01" },
  { key: "test", label: "现场测试", icon: ClipboardCheck, screenId: "T-02" },
  { key: "rank", label: "榜单", icon: BarChart3, screenId: "T-03" },
  { key: "manage", label: "管理", icon: SlidersHorizontal, screenId: "T-04" },
];

export function FitnessHomeMobileScreen(ctx: MobileScreenContext) {
  const state = useFitnessState();
  const normal = state.students.filter((s) => s.exemption === "normal");
  const tested = normal.filter((s) =>
    state.roundRecords.some((r) => r.studentId === s.id && r.source !== "self_checkin")
  );
  const anomalies = state.roundRecords.filter((r) => r.anomalyFlags.length > 0).length;

  return (
    <PhoneViewport
      platform="app"
      title="体测联赛工作台"
      activeTab="home"
      tabs={FITNESS_MOBILE_TABS}
      onNavigate={ctx.navigate}
      bodyClassName="p-3.5 space-y-3"
    >
      <div className="rounded-2xl bg-[var(--m-brand)] p-3.5 text-[var(--m-brand-fg)]">
        <div className="text-[10.5px] opacity-80">北京市第十五中学（高中部）</div>
        <div className="mt-0.5 text-[14px] font-semibold">2026-2027 学年体测联赛</div>
        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-white/10 py-1.5">
            <div className="text-[14px] font-bold">{tested.length}/{normal.length}</div>
            <div className="text-[9.5px] opacity-80">正式实测</div>
          </div>
          <div className="rounded-lg bg-white/10 py-1.5">
            <div className="text-[14px] font-bold">{anomalies}</div>
            <div className="text-[9.5px] opacity-80">异常待核</div>
          </div>
          <div className="rounded-lg bg-white/10 py-1.5">
            <div className="text-[14px] font-bold">{state.offlinePendingCount}</div>
            <div className="text-[9.5px] opacity-80">离线暂存</div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
        <div className="text-[12px] font-semibold text-[var(--m-fg)]">专员与引导教师待办</div>
        <div className="mt-2 space-y-2 text-[11px]">
          <button
            type="button"
            data-hotspot="true"
            onClick={() => ctx.navigate("T-02", "tab")}
            className="flex w-full items-center justify-between rounded-lg bg-[var(--m-subtle)] px-2.5 py-2 text-left"
          >
            <span>进入操场手工录分 / 离线暂存</span>
            <span className="font-semibold text-[var(--m-brand-text)]">去采集 →</span>
          </button>
          <button
            type="button"
            data-hotspot="true"
            onClick={() => ctx.navigate("T-03", "tab")}
            className="flex w-full items-center justify-between rounded-lg bg-[var(--m-subtle)] px-2.5 py-2 text-left"
          >
            <span>查看年级内五大榜单与进步榜</span>
            <span className="font-semibold text-[var(--m-brand-text)]">看榜单 →</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)] p-3 text-[10.5px] text-[var(--m-amber-text)]">
        铁律：一次测试同时用于上报与联赛 · 健康指标与校际不参与排名。
      </div>
    </PhoneViewport>
  );
}

export function FitnessTestMobileScreen(ctx: MobileScreenContext) {
  const state = useFitnessState();
  const sampleStudents = state.students.filter((s) => s.classId === "c10-3").slice(0, 5);

  return (
    <PhoneViewport
      platform="app"
      title="现场测试采集"
      activeTab="test"
      tabs={FITNESS_MOBILE_TABS}
      onNavigate={ctx.navigate}
      bodyClassName="p-3.5 space-y-3"
    >
      <div className="flex items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5 text-[11px]">
        <span className="font-medium text-[var(--m-fg)]">操场离线模式兼容</span>
        {state.offlinePendingCount > 0 ? (
          <button
            type="button"
            data-hotspot="true"
            onClick={() => {
              syncOfflineRecords();
              toast.success("已从移动端同步离线成绩");
            }}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--m-amber-soft)] px-2 py-1 font-semibold text-[var(--m-amber-text)]"
          >
            <WifiOff className="h-3 w-3" />
            补传 {state.offlinePendingCount} 批
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[var(--m-brand-text)]">
            <CheckCircle2 className="h-3 w-3" />
            已同步
          </span>
        )}
      </div>

      <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold">高一(3)班 · 50米跑采集</span>
          <span className="text-[10px] text-[var(--m-fg-muted)]">手工录入优先</span>
        </div>
        <div className="mt-2.5 space-y-2">
          {sampleStudents.map((st) => {
            const best = getStudentBestOfficialSummary(st.id);
            return (
              <div
                key={st.id}
                className="flex items-center justify-between rounded-lg border border-[var(--m-border-subtle)] px-2.5 py-2 text-[11px]"
              >
                <div>
                  <div className="font-medium text-[var(--m-fg)]">{st.name}</div>
                  <div className="text-[10px] text-[var(--m-fg-muted)]">
                    50米：{best?.bestMetrics.sprint50m ?? "-"}s · 全能 {best?.totalScore ?? "-"}分
                  </div>
                </div>
                <span className="rounded bg-[var(--m-brand-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--m-brand-text)]">
                  {best?.gradeLevel ?? "待测"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </PhoneViewport>
  );
}

export function FitnessRankMobileScreen(ctx: MobileScreenContext) {
  const state = useFitnessState();
  const g10Classes = state.classes.filter((c) => c.gradeId === "g10");

  const board = g10Classes
    .map((cls) => {
      const list = state.students
        .filter((s) => s.classId === cls.id && s.exemption === "normal")
        .map((s) => getStudentBestOfficialSummary(s.id))
        .filter(Boolean);
      const avg = list.length
        ? Number((list.reduce((a, b) => a + (b?.totalScore ?? 0), 0) / list.length).toFixed(1))
        : 0;
      return { name: cls.name, avg };
    })
    .sort((a, b) => b.avg - a.avg);

  return (
    <PhoneViewport
      platform="app"
      title="年级榜单公示"
      activeTab="rank"
      tabs={FITNESS_MOBILE_TABS}
      onNavigate={ctx.navigate}
      bodyClassName="p-3.5 space-y-3"
    >
      <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold">高一年级班级全能榜</span>
          <span className="text-[10px] text-[var(--m-fg-muted)]">仅限校内年级排名</span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          {board.map((row, idx) => (
            <div
              key={row.name}
              className="flex items-center justify-between rounded-lg bg-[var(--m-subtle)] px-2.5 py-2 text-[11.5px]"
            >
              <div className="flex items-center gap-2">
                <span className="w-5 font-bold text-[var(--m-brand-text)]">#{idx + 1}</span>
                <span className="font-medium">{row.name}</span>
              </div>
              <span className="font-mono font-bold text-[var(--m-fg)]">{row.avg} 分</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3 text-[11px] text-[var(--m-fg-muted)]">
        <div className="font-semibold text-[var(--m-fg)]">特色项目独立榜</div>
        <div className="mt-1">双摇跳绳挑战、平板支撑耐力赛已按个人成绩累计班级均分独立公示（不进国标上报）。</div>
      </div>
    </PhoneViewport>
  );
}

export function FitnessManageMobileScreen(ctx: MobileScreenContext) {
  const state = useFitnessState();
  return (
    <PhoneViewport
      platform="app"
      title="方案与上报管理"
      activeTab="manage"
      tabs={FITNESS_MOBILE_TABS}
      onNavigate={ctx.navigate}
      bodyClassName="p-3.5 space-y-3"
    >
      <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3 space-y-2 text-[11.5px]">
        <div className="flex items-center gap-1.5 font-semibold text-[var(--m-fg)]">
          <Activity className="h-3.5 w-3.5 text-[var(--m-brand-text)]" />
          校情与专员服务包状态
        </div>
        <div className="flex justify-between text-[11px]">
          <span className="text-[var(--m-fg-muted)]">校运会体测专区合并</span>
          <span className="font-medium">
            {state.season.mergeWithSportsMeet ? "已启用（降本30%+）" : "未启用"}
          </span>
        </div>
        <div className="flex justify-between text-[11px]">
          <span className="text-[var(--m-fg-muted)]">学校上报签字确认</span>
          <span className="font-medium">
            {state.schoolSignedBy ? `已签(${state.schoolSignedBy})` : "待签字"}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3 text-[11px] text-[var(--m-fg-muted)]">
        <div className="font-semibold text-[var(--m-fg)]">一级页面框架说明</div>
        <div className="mt-1">
          当前已跑通 APP 端 4 Tab 一级工作流（工作台 / 现场测试 / 榜单 / 管理），与 PC 端实时共享状态。
        </div>
      </div>
    </PhoneViewport>
  );
}
