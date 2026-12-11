import * as React from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock,
  Copy,
  Database,
  Layers,
  MousePointerClick,
  Repeat,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getQaForMobileScreen,
  QA_STATUS_META,
} from "@/lib/footballQaData";
import { copyQaLink } from "@/components/football/PageQaDrawer";
import {
  PLATFORM_META,
  type MobileFlowDef,
  type MobileScreenDef,
  type TransitionType,
} from "./types";

const TRANSITION_BADGE: Record<
  TransitionType,
  { label: string; icon: React.ElementType; className: string }
> = {
  push: {
    label: "左滑进入",
    icon: ArrowLeft,
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  pop: {
    label: "右滑返回",
    icon: ArrowRight,
    className:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  },
  modal: {
    label: "底部抽屉",
    icon: ArrowUp,
    className:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
  },
  tab: {
    label: "Tab 切换",
    icon: Repeat,
    className:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  },
};

export function SpecPanel({
  flow,
  screen,
  activeState,
  onChangeState,
  onDemoNavigate,
}: {
  flow: MobileFlowDef;
  screen: MobileScreenDef;
  activeState: string;
  onChangeState: (stateId: string) => void;
  onDemoNavigate: (targetScreenId: string, transition: TransitionType) => void;
}) {
  const platformMeta = PLATFORM_META[screen.platform];
  const { spec } = screen;
  const activeStateObj = screen.states?.find((s) => s.id === activeState);
  const screenQaItems = React.useMemo(() => getQaForMobileScreen(screen.code), [screen.code]);
  const [expandedQaId, setExpandedQaId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setExpandedQaId(null);
  }, [screen.code]);

  return (
    <div className="flex flex-col gap-3.5">
      {/* 1. 头部定位 */}
      <div className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-[12px] font-semibold text-primary">
            {screen.code}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
              platformMeta.badgeClass
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", platformMeta.dotClass)} />
            {platformMeta.label}
          </span>
          <Badge variant="outline" className="text-[11px] font-normal">
            {flow.title}
          </Badge>
          {spec.pcCounterpart && (
            <span className="text-[11px] text-muted-foreground">
              对应 PC：{spec.pcCounterpart}
            </span>
          )}
        </div>

        <h2 className="mt-2.5 text-[20px] font-semibold tracking-tight text-foreground">
          {screen.title}
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          {spec.goal}
        </p>

        {/* 移动端体验优化说明 */}
        <div className="mt-4 rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3.5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-emerald-800 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            框架定位与体验思考
          </div>
          <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-emerald-950/90 dark:text-emerald-100/90">
            {spec.mobileOptimization.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 2. 业务规则与场景表现 */}
      <div className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
          <Clock className="h-4 w-4 text-primary" />
          业务场景与规则说明
        </div>
        <ul className="mt-2.5 grid gap-1.5 text-[12px] leading-relaxed text-muted-foreground">
          {spec.phaseEvolution.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 3. 交互与页面流转 */}
      <div className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
            <MousePointerClick className="h-4 w-4 text-primary" />
            交互操作与页面流转
          </div>
          <span className="text-[11px] text-muted-foreground">
            可在左侧手机直接操作，或点右侧「演示」触发
          </span>
        </div>

        <div className="mt-2.5 grid gap-2">
          {spec.interactions.map((inter, idx) => {
            const badge = TRANSITION_BADGE[inter.transition];
            const BadgeIcon = badge.icon;
            return (
              <div
                key={idx}
                className="flex flex-col justify-between gap-2 rounded-lg border bg-muted/20 p-2.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] font-semibold text-foreground">
                      {inter.trigger}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium",
                        badge.className
                      )}
                    >
                      <BadgeIcon className="h-3 w-3" />
                      {badge.label}
                    </span>
                    <span className="text-[11.5px] font-medium text-primary">
                      → {inter.targetLabel}
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                    {inter.action}
                  </div>
                </div>
                {inter.targetScreenId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 text-[11.5px]"
                    onClick={() => onDemoNavigate(inter.targetScreenId!, inter.transition)}
                  >
                    演示跳转
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. 入口权限、数据规则与边界态紧凑三栏 */}
      <div className="grid gap-3.5 xl:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" />
            入口与载体权限
          </div>
          <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-muted-foreground">
            {spec.entryAndCarrier.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <Database className="h-4 w-4 text-primary" />
            数据字段与业务规则
          </div>
          <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-muted-foreground">
            {spec.dataRules.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <Layers className="h-4 w-4 text-primary" />
            页面状态与边界兜底
          </div>
          {screen.states && screen.states.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {screen.states.map((st) => {
                const isActive = st.id === activeState;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onChangeState(st.id)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted/40 text-foreground hover:bg-muted"
                    )}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          )}
          {activeStateObj && (
            <div className="mt-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-[11.5px] text-muted-foreground">
              {activeStateObj.description}
            </div>
          )}
          {spec.edgeCases.length > 0 && (
            <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-muted-foreground">
              {spec.edgeCases.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 5. 本屏关联研发 Q&A（仅足球移动端匹配时展示） */}
      {screenQaItems.length > 0 && (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
              <CircleHelp className="h-4 w-4 text-primary" />
              本屏关联研发 Q&amp;A（{screenQaItems.length} 条）
            </div>
            <Link
              to="/football/qa"
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
            >
              全部规则速查
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-3 grid gap-2">
            {screenQaItems.map((qa) => {
              const expanded = expandedQaId === qa.id;
              const statusMeta = QA_STATUS_META[qa.status];
              return (
                <div key={qa.id} className="rounded-lg border bg-muted/20">
                  <button
                    type="button"
                    onClick={() => setExpandedQaId(expanded ? null : qa.id)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-primary">
                        {qa.code}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-1.5 py-px text-[10px] font-medium",
                          statusMeta.badgeClass
                        )}
                      >
                        {statusMeta.label}
                      </span>
                      <span className="truncate text-[12.5px] font-medium text-foreground">
                        {qa.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                        expanded && "rotate-180"
                      )}
                    />
                  </button>

                  {expanded && (
                    <div className="grid gap-2 border-t border-border/60 px-3 py-2.5 text-[12px]">
                      <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-emerald-950/90 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-100/90">
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          最终定论：
                        </span>
                        {qa.verdict}
                      </div>
                      {qa.pitfall && (
                        <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-amber-950/90 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-100/90">
                          <span className="font-semibold text-amber-800 dark:text-amber-300">
                            避坑纠偏：
                          </span>
                          {qa.pitfall}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                        <span>依据：{qa.source}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void copyQaLink(qa)}
                            className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:border-primary/40 hover:text-primary"
                          >
                            <Copy className="h-3 w-3" />
                            复制直达链接
                          </button>
                          <Link
                            to={`/football/qa?id=${encodeURIComponent(qa.id)}`}
                            className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                          >
                            查看完整参数表
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
