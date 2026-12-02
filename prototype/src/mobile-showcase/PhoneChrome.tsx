import * as React from "react";
import {
  BarChart3,
  BatteryFull,
  CalendarDays,
  ChevronLeft,
  Home,
  MoreHorizontal,
  Radio,
  SlidersHorizontal,
  Wifi,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PLATFORM_META,
  type AppTabKey,
  type PlatformType,
  type ResolvedPhoneTheme,
  type TransitionType,
} from "./types";

interface PhoneViewportProps {
  platform: PlatformType;
  title: string;
  domainHint?: string;
  canBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  activeTab?: AppTabKey;
  tabs?: { key: string; label: string; icon: React.ElementType; screenId: string }[];
  onNavigate?: (targetScreenId: string, transition: TransitionType) => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

const DEFAULT_APP_TABS: { key: string; label: string; icon: React.ElementType; screenId: string }[] = [
  { key: "home", label: "首页", icon: Home, screenId: "F-01" },
  { key: "matches", label: "比赛", icon: CalendarDays, screenId: "F-02" },
  { key: "data", label: "数据", icon: BarChart3, screenId: "F-03" },
  { key: "manage", label: "管理", icon: SlidersHorizontal, screenId: "F-04" },
];

export function PhoneViewport({
  platform,
  title,
  domainHint = "campus-fc.edu.cn",
  canBack,
  onBack,
  rightAction,
  activeTab,
  tabs = DEFAULT_APP_TABS,
  onNavigate,
  children,
  footer,
  className,
  bodyClassName,
}: PhoneViewportProps) {
  const showBack = Boolean(canBack || (!activeTab && onBack));
  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden bg-[var(--m-canvas)] text-[var(--m-fg)] select-none",
        className
      )}
    >
      {/* 顶部系统状态栏 + 宿主顶栏 */}
      <div className="shrink-0 border-b border-[var(--m-border)] bg-[var(--m-elevated)]">
        <div className="flex items-center justify-between px-4 pb-1 pt-2.5 text-[10px] font-semibold text-[var(--m-fg)]">
          <span>9:41</span>
          <div className="flex items-center gap-1.5 text-[var(--m-fg-muted)]">
            <Radio className="h-2.5 w-2.5" />
            <Wifi className="h-3 w-3" />
            <BatteryFull className="h-3.5 w-3.5" />
          </div>
        </div>

        {platform === "app" && (
          <div className="flex h-10 items-center justify-between px-3">
            <div className="flex min-w-[44px] items-center">
              {showBack && (
                <button
                  type="button"
                  data-hotspot="true"
                  aria-label="返回"
                  onClick={onBack}
                  className="-ml-1.5 flex h-8 w-8 items-center justify-center rounded-full text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
            </div>
            <div className="min-w-0 flex-1 text-center">
              <div className="truncate text-[14px] font-semibold text-[var(--m-fg)]">
                {title}
              </div>
            </div>
            <div className="flex min-w-[44px] items-center justify-end">{rightAction}</div>
          </div>
        )}

        {platform === "miniprogram" && (
          <div className="flex h-10 items-center justify-between px-3">
            <div className="flex min-w-[78px] items-center gap-1">
              {canBack && (
                <button
                  type="button"
                  data-hotspot="true"
                  onClick={onBack}
                  className="-ml-1 flex items-center rounded-md p-1 text-[var(--m-fg)] active:bg-[var(--m-subtle)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              <span className="truncate text-[13px] font-semibold text-[var(--m-fg)]">
                {title}
              </span>
            </div>
            <div className="flex h-7 items-center rounded-full border border-[var(--m-border)] bg-[var(--m-subtle)] px-2.5 text-[var(--m-fg)]">
              <MoreHorizontal className="h-3.5 w-3.5" />
              <span className="mx-2 h-3.5 w-px bg-[var(--m-border)]" />
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border-[1.5px] border-[var(--m-fg)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--m-fg)]" />
              </span>
            </div>
          </div>
        )}

        {platform === "h5" && (
          <div className="flex h-10 items-center justify-between px-3">
            <div className="flex min-w-[44px] items-center gap-1.5">
              <button
                type="button"
                data-hotspot="true"
                onClick={onBack}
                className="-ml-1 rounded p-1 text-[var(--m-fg-muted)] active:bg-[var(--m-subtle)]"
                title={canBack ? "返回上一页" : "关闭网页"}
              >
                {canBack ? <ChevronLeft className="h-4 w-4" /> : <X className="h-4 w-4" />}
              </button>
            </div>
            <div className="min-w-0 flex-1 text-center">
              <div className="truncate text-[13px] font-semibold text-[var(--m-fg)]">
                {title}
              </div>
              <div className="truncate text-[9px] text-[var(--m-fg-faint)]">
                {domainHint}
              </div>
            </div>
            <div className="flex min-w-[44px] items-center justify-end">
              <span className="rounded p-1 text-[var(--m-fg-muted)]">
                <MoreHorizontal className="h-4 w-4" />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 主体独立滚动区域 */}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain",
          bodyClassName
        )}
      >
        {children}
      </div>

      {/* 可选底部吸底操作栏 */}
      {footer && (
        <div className="shrink-0 border-t border-[var(--m-border)] bg-[var(--m-elevated)] px-3.5 py-2.5">
          {footer}
        </div>
      )}

      {/* 稳态 APP 底部 4 Tab */}
      {platform === "app" && activeTab && (
        <div className="grid shrink-0 grid-cols-4 border-t border-[var(--m-border)] bg-[var(--m-elevated)] pb-2.5 pt-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                data-hotspot="true"
                onClick={() => {
                  if (!isActive && onNavigate) {
                    onNavigate(tab.screenId, "tab");
                  }
                }}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-0.5 text-[10px] transition-colors",
                  isActive
                    ? "font-semibold text-[var(--m-brand-text)]"
                    : "text-[var(--m-fg-muted)] hover:text-[var(--m-fg)]"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive && "stroke-[2.3]")} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 无 TabBar 时补足底部 Home Indicator */}
      {!(platform === "app" && activeTab) && (
        <div className="flex shrink-0 justify-center bg-[var(--m-elevated)] pb-1.5 pt-1">
          <div className="h-1 w-24 rounded-full bg-[var(--m-border)]" />
        </div>
      )}
    </div>
  );
}

/** 手机内部半屏底部抽屉，严格定位在手机视口内并支持深色模式 */
export function MobileBottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="mobile-sheet-up relative z-10 max-h-[82%] overflow-hidden rounded-t-2xl border-t border-[var(--m-border)] bg-[var(--m-elevated)] text-[var(--m-fg)] shadow-2xl">
        <div className="flex justify-center pt-2">
          <div className="h-1 w-9 rounded-full bg-[var(--m-border)]" />
        </div>
        <div className="flex items-center justify-between border-b border-[var(--m-border-subtle)] px-4 pb-2.5 pt-2">
          <div className="text-[13.5px] font-semibold text-[var(--m-fg)]">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[var(--m-subtle)] p-1 text-[var(--m-fg-muted)] hover:text-[var(--m-fg)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="max-h-[480px] overflow-y-auto px-4 py-3">{children}</div>
      </div>
    </div>
  );
}

/** 总览态固定缩略手机框（支持跟随/切换明暗主题） */
export function PhoneMiniCard({
  platform,
  code,
  title,
  shortDesc,
  phoneTheme,
  onClick,
  children,
}: {
  platform: PlatformType;
  code: string;
  title: string;
  shortDesc: string;
  phoneTheme: ResolvedPhoneTheme;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const meta = PLATFORM_META[platform];
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-[224px] shrink-0 flex-col items-start text-left transition-transform duration-150 hover:-translate-y-1 focus:outline-none"
    >
      {/* 卡片顶部标签 */}
      <div className="mb-2 flex w-full items-center justify-between gap-1.5 px-0.5">
        <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-foreground">
          {code}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
            meta.badgeClass
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
          {meta.shortLabel}
        </span>
      </div>

      {/* 手机外壳缩略图 */}
      <div className="rounded-[26px] bg-[#0d1a16] p-[6px] shadow-[0_14px_28px_-16px_rgba(10,40,32,0.5)] ring-1 ring-black/10 transition-shadow group-hover:shadow-[0_20px_38px_-14px_rgba(16,185,129,0.45)] group-hover:ring-2 group-hover:ring-emerald-500/70 dark:bg-gradient-to-br dark:from-[#d8e2dd] dark:via-[#aebdb6] dark:to-[#cbd7d1] dark:ring-white/40">
        <div
          data-phone-theme={phoneTheme}
          className="phone-screen relative !h-[426px] !w-[210px] !rounded-[21px]"
        >
          <div className="pointer-events-none absolute left-1/2 top-1.5 z-30 h-3 w-12 -translate-x-1/2 rounded-full bg-[#0d1a16] dark:bg-[#23302b]" />
          <div
            className="pointer-events-none select-none"
            style={{
              width: 375,
              height: 760,
              transform: "scale(0.56)",
              transformOrigin: "top left",
            }}
          >
            {children}
          </div>
          {/* 悬浮点击提示遮罩 */}
          <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100">
            <span className="mb-3 rounded-full bg-emerald-600 px-3 py-1 text-[10.5px] font-medium text-white shadow">
              点击放大并查看交互
            </span>
          </div>
        </div>
      </div>

      {/* 界面名称与简短描述 */}
      <div className="mt-2.5 w-full px-0.5">
        <div className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary">
          {title}
        </div>
        <div className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
          {shortDesc}
        </div>
      </div>
    </button>
  );
}

/** 三端手机壳差异对比预览弹层 */
export function PlatformChromePreviewModal({
  open,
  onOpenChange,
  phoneTheme,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  phoneTheme: ResolvedPhoneTheme;
}) {
  const platforms: PlatformType[] = ["app", "miniprogram", "h5"];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>三端形态与壳子规范（APP 端 / 微信小程序 / 微信 H5）</DialogTitle>
        </DialogHeader>
        <p className="text-[12.5px] text-muted-foreground">
          展示框架已内置三端视觉区分及原生浅/深色双主题适配。目前先收口打磨「APP 端」稳态 4 Tab 基础骨架，小程序与 H5 确定归属后可按同样机制快速接入。
        </p>
        <div className="mt-2 grid gap-4 md:grid-cols-3">
          {platforms.map((p) => {
            const meta = PLATFORM_META[p];
            return (
              <div key={p} className="flex flex-col rounded-xl border bg-muted/30 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      meta.badgeClass
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
                    {meta.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {p === "app" ? "骨架已上线" : "架构已预留"}
                  </span>
                </div>
                <div className="overflow-hidden rounded-xl border border-border shadow-sm">
                  <div
                    data-phone-theme={phoneTheme}
                    className="phone-screen !h-[210px] !rounded-none"
                  >
                    <PhoneViewport
                      platform={p}
                      title={
                        p === "app"
                          ? "第四届「校长杯」"
                          : p === "miniprogram"
                          ? "校园足球档案"
                          : "校长杯赛程榜"
                      }
                      canBack={p !== "h5"}
                      activeTab={p === "app" ? "home" : undefined}
                    >
                      <div className="p-3 text-[11px] text-[var(--m-fg-muted)]">
                        <div className="rounded-lg border border-dashed border-[var(--m-border)] bg-[var(--m-surface)] p-2.5">
                          <div className="font-semibold text-[var(--m-fg)]">
                            {meta.tagline}
                          </div>
                          <div className="mt-1 text-[10px] leading-relaxed text-[var(--m-fg-muted)]">
                            {meta.chromeSummary}
                          </div>
                        </div>
                      </div>
                    </PhoneViewport>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
