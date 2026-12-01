import * as React from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Copy,
  Eye,
  Layers,
  Link2,
  Moon,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PhoneMiniCard,
  PhoneViewport,
  PlatformChromePreviewModal,
} from "@/mobile-showcase/PhoneChrome";
import { SpecPanel } from "@/mobile-showcase/SpecPanel";
import {
  findFlowByScreenId,
  findScreenById,
  mobileFlows,
} from "@/mobile-showcase/flows";
import {
  PLATFORM_META,
  type MobileScreenContext,
  type PhoneThemePreference,
  type PlatformType,
  type ResolvedPhoneTheme,
  type TransitionType,
} from "@/mobile-showcase/types";

interface TransitionSnapshot {
  screenId: string;
  direction: TransitionType;
  stateId: string;
  resetSeed: number;
}

/** 实时监听顶部全局 ThemeToggle 对 html.dark 类的切换 */
function useGlobalDarkMode(): boolean {
  const [isDark, setIsDark] = React.useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  React.useEffect(() => {
    const el = document.documentElement;
    const sync = () => setIsDark(el.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

export function MobileFlowPage() {
  usePrototypeState();
  const [searchParams, setSearchParams] = useSearchParams();
  const [platformFilter, setPlatformFilter] = React.useState<"all" | PlatformType>("all");
  const [showChromeModal, setShowChromeModal] = React.useState(false);

  // 手机主题（默认跟随顶部全局开关）
  const globalDark = useGlobalDarkMode();
  const [phoneThemePref, setPhoneThemePref] = React.useState<PhoneThemePreference>("auto");
  const resolvedPhoneTheme: ResolvedPhoneTheme =
    phoneThemePref === "auto" ? (globalDark ? "dark" : "light") : phoneThemePref;

  // 聚焦态控制
  const focusedScreenId = searchParams.get("screen");
  const focusedScreen = focusedScreenId ? findScreenById(focusedScreenId) : undefined;
  const focusedFlow = focusedScreenId ? findFlowByScreenId(focusedScreenId) : undefined;

  // 状态、热区高亮、重置种子与导航历史栈
  const [stateMap, setStateMap] = React.useState<Record<string, string>>({});
  const [showHotspots, setShowHotspots] = React.useState(false);
  const [resetSeed, setResetSeed] = React.useState(0);
  const [historyStack, setHistoryStack] = React.useState<string[]>([]);

  // 转场动画管理
  const [incomingTransition, setIncomingTransition] = React.useState<TransitionType | null>(null);
  const [outgoing, setOutgoing] = React.useState<TransitionSnapshot | null>(null);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const getActiveState = React.useCallback(
    (screenId: string) => {
      if (stateMap[screenId]) return stateMap[screenId];
      const def = findScreenById(screenId);
      return def?.defaultState ?? def?.states?.[0]?.id ?? "default";
    },
    [stateMap]
  );

  const setActiveStateFor = React.useCallback((screenId: string, stateId: string) => {
    setStateMap((prev) => ({ ...prev, [screenId]: stateId }));
  }, []);

  const openScreenFromOverview = (screenId: string) => {
    const flow = findFlowByScreenId(screenId);
    setOutgoing(null);
    setIncomingTransition(null);
    setHistoryStack([screenId]);
    setSearchParams({
      flow: flow?.id ?? "",
      screen: screenId,
    });
  };

  const exitToOverview = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setOutgoing(null);
    setIncomingTransition(null);
    setHistoryStack([]);
    setSearchParams({});
  };

  const navigateWithTransition = React.useCallback(
    (targetScreenId: string, transition: TransitionType = "push") => {
      const targetScreen = findScreenById(targetScreenId);
      const targetFlow = findFlowByScreenId(targetScreenId);
      if (!targetScreen || !targetFlow) {
        toast.info("该界面尚未配置，敬请期待");
        return;
      }

      if (focusedScreenId === targetScreenId) return;

      if (focusedScreenId && transition !== "modal") {
        if (timerRef.current) window.clearTimeout(timerRef.current);
        setOutgoing({
          screenId: focusedScreenId,
          direction: transition,
          stateId: getActiveState(focusedScreenId),
          resetSeed,
        });
        setIncomingTransition(transition);
        timerRef.current = window.setTimeout(() => {
          setOutgoing(null);
          setIncomingTransition(null);
        }, 310);
      }

      setHistoryStack((prev) => {
        if (transition === "pop") {
          const idx = prev.lastIndexOf(targetScreenId);
          return idx >= 0 ? prev.slice(0, idx + 1) : [targetScreenId];
        }
        if (transition === "tab") {
          return [targetScreenId];
        }
        return [...prev, targetScreenId];
      });

      setSearchParams({
        flow: targetFlow.id,
        screen: targetScreenId,
      });
    },
    [focusedScreenId, getActiveState, resetSeed, setSearchParams]
  );

  const goBackWithTransition = React.useCallback(
    (fallbackScreenId?: string) => {
      if (historyStack.length >= 2) {
        const prevId = historyStack[historyStack.length - 2];
        navigateWithTransition(prevId, "pop");
        return;
      }
      if (fallbackScreenId) {
        navigateWithTransition(fallbackScreenId, "pop");
        return;
      }
      if (focusedFlow && focusedScreen) {
        const idx = focusedFlow.screens.findIndex((s) => s.id === focusedScreen.id);
        if (idx > 0) {
          navigateWithTransition(focusedFlow.screens[idx - 1].id, "pop");
          return;
        }
      }
      exitToOverview();
    },
    [focusedFlow, focusedScreen, historyStack, navigateWithTransition]
  );

  const renderThemeControls = (compact = false) => (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
        <Link2 className="h-3 w-3" />
        <span>与 PC 端共享实时数据</span>
      </div>

      <div className="flex items-center gap-1 rounded-xl border bg-muted/40 p-1 text-[11.5px]">
        <span className="px-2 text-[11px] font-medium text-muted-foreground">
          {compact ? "主题:" : "手机主题:"}
        </span>
        {(
          [
            { id: "auto" as const, label: "跟随全局" },
            { id: "light" as const, label: "浅色", icon: Sun },
            { id: "dark" as const, label: "深色", icon: Moon },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setPhoneThemePref(opt.id)}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors",
              phoneThemePref === opt.id
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {"icon" in opt && <opt.icon className="h-3 w-3" />}
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  // ======================== 聚焦放大视图（左机右文） ========================
  if (focusedScreen && focusedFlow) {
    const flowScreens = focusedFlow.screens;
    const currentIndex = flowScreens.findIndex((s) => s.id === focusedScreen.id);
    const prevFlowScreen = currentIndex > 0 ? flowScreens[currentIndex - 1] : undefined;
    const nextFlowScreen =
      currentIndex >= 0 && currentIndex < flowScreens.length - 1
        ? flowScreens[currentIndex + 1]
        : undefined;

    const currentCtx: MobileScreenContext = {
      activeState: getActiveState(focusedScreen.id),
      setActiveState: (st) => setActiveStateFor(focusedScreen.id, st),
      phoneTheme: resolvedPhoneTheme,
      navigate: navigateWithTransition,
      goBack: goBackWithTransition,
      interactive: true,
    };

    const outgoingDef = outgoing ? findScreenById(outgoing.screenId) : undefined;
    const outgoingCtx: MobileScreenContext | null = outgoing
      ? {
          activeState: outgoing.stateId,
          setActiveState: () => {},
          phoneTheme: resolvedPhoneTheme,
          navigate: () => {},
          goBack: () => {},
          interactive: false,
        }
      : null;

    const platformMeta = PLATFORM_META[focusedScreen.platform];

    const enterClass =
      incomingTransition === "push"
        ? "mobile-enter-push z-20"
        : incomingTransition === "pop"
        ? "mobile-enter-pop z-10"
        : incomingTransition === "tab"
        ? "mobile-enter-tab z-20"
        : "";

    const exitClass =
      outgoing?.direction === "push"
        ? "mobile-exit-push z-10"
        : outgoing?.direction === "pop"
        ? "mobile-exit-pop z-20"
        : "z-10 opacity-0";

    const copyDeepLink = async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast.success(`已复制 ${focusedScreen.code} 定位链接`);
      } catch {
        toast.info(`当前页面地址参数：?flow=${focusedFlow.id}&screen=${focusedScreen.id}`);
      }
    };

    return (
      <div className="min-h-[calc(100vh-44px)] bg-background">
        {/* 顶部控制条 */}
        <div className="sticky top-11 z-20 border-b bg-card/95 px-5 py-2.5 backdrop-blur">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5"
                onClick={exitToOverview}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                返回总览
              </Button>

              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  platformMeta.badgeClass
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", platformMeta.dotClass)} />
                {platformMeta.label}
              </span>

              {/* 泳道内面包屑快速跳屏 */}
              <div className="hidden items-center gap-1 overflow-x-auto xl:flex">
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                {flowScreens.map((sc, i) => {
                  const active = sc.id === focusedScreen.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        if (active) return;
                        navigateWithTransition(sc.id, i > currentIndex ? "push" : "pop");
                      }}
                      className={cn(
                        "rounded-md px-2 py-1 text-[11.5px] transition-colors",
                        active
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {sc.code} {sc.title.split("（")[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {renderThemeControls(true)}
              <Button
                size="sm"
                variant={showHotspots ? "default" : "outline"}
                className="h-8 gap-1.5 text-[12px]"
                onClick={() => setShowHotspots((v) => !v)}
              >
                <Eye className="h-3.5 w-3.5" />
                {showHotspots ? "热区高亮中" : "高亮可点热区"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-[12px]"
                onClick={() => {
                  setResetSeed((v) => v + 1);
                  toast.info(`已重置 ${focusedScreen.code} 本页视图`);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-[12px]"
                onClick={copyDeepLink}
              >
                <Copy className="h-3.5 w-3.5" />
                复制链接
              </Button>
            </div>
          </div>
        </div>

        {/* 左机右文主体区（左侧吸顶固定，右侧自然平铺不内部滚动） */}
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start gap-6 px-6 py-5 lg:grid-cols-[424px_1fr]">
          <div className="flex flex-col items-center overflow-hidden rounded-2xl border bg-muted/25 px-4 py-4 lg:sticky lg:top-[104px]">
            <div className="mb-2 flex min-h-[24px] w-full flex-wrap items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="rounded bg-card px-2 py-0.5 font-medium text-foreground shadow-sm">
                PC / 移动实时联动
              </span>
              <span>·</span>
              <span>
                {resolvedPhoneTheme === "dark" ? "深色模式预览" : "浅色模式预览"}
              </span>
            </div>

            <div className="phone-shell shrink-0">
              <div className="phone-notch" />
              <div
                data-phone-theme={resolvedPhoneTheme}
                className={cn("phone-screen", showHotspots && "hotspot-active")}
              >
                <div className="relative h-full w-full overflow-hidden">
                  {outgoing && outgoingDef && outgoingCtx && (
                    <div
                      key={`out-${outgoing.screenId}-${outgoing.resetSeed}`}
                      className={cn("pointer-events-none absolute inset-0", exitClass)}
                    >
                      {outgoingDef.render(outgoingCtx)}
                    </div>
                  )}
                  <div
                    key={`in-${focusedScreen.id}-${resetSeed}`}
                    className={cn("absolute inset-0", enterClass)}
                  >
                    {focusedScreen.render(currentCtx)}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3 flex w-full max-w-[376px] items-center justify-between gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1 text-[12px]"
                disabled={!prevFlowScreen}
                onClick={() =>
                  prevFlowScreen && navigateWithTransition(prevFlowScreen.id, "pop")
                }
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {prevFlowScreen ? `上一屏 ${prevFlowScreen.code}` : "本段首页"}
              </Button>
              <span className="text-[11.5px] font-medium text-muted-foreground">
                {currentIndex + 1} / {flowScreens.length}
              </span>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1 text-[12px]"
                disabled={!nextFlowScreen}
                onClick={() =>
                  nextFlowScreen && navigateWithTransition(nextFlowScreen.id, "push")
                }
              >
                {nextFlowScreen ? `下一屏 ${nextFlowScreen.code}` : "本段末页"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="min-w-0">
            <SpecPanel
              flow={focusedFlow}
              screen={focusedScreen}
              activeState={currentCtx.activeState}
              onChangeState={currentCtx.setActiveState}
              onDemoNavigate={navigateWithTransition}
            />
          </div>
        </div>
      </div>
    );
  }

  // ======================== 总览视图（泳道故事板） ========================
  const visibleFlows =
    platformFilter === "all"
      ? mobileFlows
      : mobileFlows.filter((f) => f.platform === platformFilter);

  const totalScreens = mobileFlows.reduce((acc, f) => acc + f.screens.length, 0);

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6">
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <Smartphone className="h-3.5 w-3.5" />
                移动端原型展示台
              </span>
              <Badge variant="outline" className="text-[11px]">
                {mobileFlows.length} 条泳道 · {totalScreens} 屏可交互
              </Badge>
              <Badge variant="secondary" className="text-[11px]">
                与 PC 端共用同一份实时数据 · 排期与录分互通
              </Badge>
            </div>
            <h1 className="mt-2 text-[20px] font-semibold tracking-tight text-foreground">
              APP 端流程总览（横排泳道故事板）
            </h1>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
              移动端已直连 PC 端实时数据源：在任意端完成排期、调场、重新排期或录分后，另一端实时同步。点击任意手机缩略图即可放大到左侧真实操作，并在右侧查看开发规格。
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="h-9 shrink-0 gap-1.5 self-start"
            onClick={() => setShowChromeModal(true)}
          >
            <Layers className="h-3.5 w-3.5" />
            三端壳子规范对比
          </Button>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t pt-4 xl:flex-row xl:items-center">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border bg-muted/40 p-1 text-[12px]">
            {(
              [
                { id: "all" as const, label: `全部 (${totalScreens})` },
                { id: "app" as const, label: `APP 端 (${totalScreens})` },
                { id: "miniprogram" as const, label: "微信小程序 (0)" },
                { id: "h5" as const, label: "微信 H5 (0)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlatformFilter(tab.id)}
                className={cn(
                  "rounded-lg px-3 py-1 font-medium transition-colors",
                  platformFilter === tab.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {renderThemeControls(false)}
        </div>
      </div>

      {visibleFlows.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-primary">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-[16px] font-semibold text-foreground">
            {PLATFORM_META[platformFilter as PlatformType].label} 流程页面待设计
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
            展示框架已预置该端的真实手机壳样式（{PLATFORM_META[platformFilter as PlatformType].chromeSummary}），并同步支持浅/深色模式。确定该端业务后再逐屏接入即可。
          </p>
          <div className="mx-auto mt-6 max-w-[320px] overflow-hidden rounded-2xl border shadow-sm">
            <div
              data-phone-theme={resolvedPhoneTheme}
              className="phone-screen !h-[220px] !rounded-none"
            >
              <PhoneViewport
                platform={platformFilter as PlatformType}
                title={
                  platformFilter === "miniprogram"
                    ? "校园足球档案"
                    : "汉峪小学赛程展示站"
                }
                canBack={platformFilter === "miniprogram"}
              >
                <div className="p-4 text-left text-[11.5px] text-[var(--m-fg-muted)]">
                  <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                    <div className="font-semibold text-[var(--m-fg)]">
                      {PLATFORM_META[platformFilter as PlatformType].tagline}
                    </div>
                    <div className="mt-1 text-[10.5px] text-[var(--m-fg-muted)]">
                      此处为 {PLATFORM_META[platformFilter as PlatformType].label} 专属壳子预览。
                    </div>
                  </div>
                </div>
              </PhoneViewport>
            </div>
          </div>
          <div className="mt-5">
            <Button variant="outline" onClick={() => setPlatformFilter("all")}>
              返回查看 APP 端（{totalScreens} 屏）
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {visibleFlows.map((flow) => {
            const pMeta = PLATFORM_META[flow.platform];
            return (
              <section
                key={flow.id}
                id={flow.id}
                className="rounded-2xl border bg-card p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-2 border-b pb-4 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          pMeta.badgeClass
                        )}
                      >
                        <span className={cn("h-1.5 w-1.5 rounded-full", pMeta.dotClass)} />
                        {pMeta.label}
                      </span>
                      <h2 className="text-[16px] font-semibold text-foreground">
                        {flow.title}
                      </h2>
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {flow.screens.length} 屏
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] text-muted-foreground">{flow.subtitle}</p>
                  </div>
                  <div className="text-[11.5px] text-muted-foreground">
                    对应 PC：<span className="font-medium text-foreground">{flow.pcScope}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-start gap-3 overflow-x-auto pb-3">
                  {flow.screens.map((sc, idx) => {
                    const previewCtx: MobileScreenContext = {
                      activeState: sc.defaultState ?? sc.states?.[0]?.id ?? "default",
                      setActiveState: () => {},
                      phoneTheme: resolvedPhoneTheme,
                      navigate: () => {},
                      goBack: () => {},
                      interactive: false,
                    };
                    return (
                      <React.Fragment key={sc.id}>
                        <PhoneMiniCard
                          platform={sc.platform}
                          code={sc.code}
                          title={sc.title}
                          shortDesc={sc.shortDesc}
                          phoneTheme={resolvedPhoneTheme}
                          onClick={() => openScreenFromOverview(sc.id)}
                        >
                          {sc.render(previewCtx)}
                        </PhoneMiniCard>

                        {idx < flow.screens.length - 1 && (
                          <div className="mt-[220px] flex shrink-0 flex-col items-center gap-1 text-muted-foreground/60">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full border bg-muted/40">
                              <ArrowRight className="h-3.5 w-3.5" />
                            </div>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <PlatformChromePreviewModal
        open={showChromeModal}
        onOpenChange={setShowChromeModal}
        phoneTheme={resolvedPhoneTheme}
      />
    </div>
  );
}
