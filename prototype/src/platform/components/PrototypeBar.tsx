import { useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, CircleHelp, FileText, Globe, Monitor, Smartphone } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/utils";
import { getProjectByPathname } from "@/platform/registry";

/** 平台标识：抽象奖杯 / 赛道字形 */
export function PlatformMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[7px] bg-gradient-to-br from-emerald-400 via-emerald-500 to-sky-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_8px_-2px_rgba(16,185,129,0.5)]",
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
        <path d="M5 16.5c2.5-5.5 11.5-5.5 14 0" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="12" cy="8" r="2.6" fill="white" />
      </svg>
    </span>
  );
}

const barShell =
  "sticky top-0 z-40 border-b border-white/[0.07] bg-[#0c0d10] text-white";

const themeSlot =
  "shrink-0 [&>button]:h-7 [&>button]:rounded-md [&>button]:border-white/10 [&>button]:bg-white/[0.06] [&>button]:text-white/80 [&>button]:shadow-none hover:[&>button]:bg-white/[0.12] hover:[&>button]:text-white";

export function PrototypeBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const currentProject = getProjectByPathname(pathname);

  if (pathname === "/" || pathname.startsWith("/master-platform")) {
    return null;
  }

  if (currentProject?.portalEntry && pathname.startsWith(currentProject.portalEntry)) {
    return null;
  }

  if (!currentProject) {
    return (
      <header className={barShell}>
        <div className="mx-auto flex h-11 max-w-[1200px] items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <PlatformMark />
            <span className="text-[13px] font-semibold tracking-tight">健康活力大赛</span>
            <span className="text-[12px] text-white/40">/</span>
            <span className="text-[12.5px] text-white/60">原型中心</span>
          </div>
          <div className={themeSlot}>
            <ThemeToggle />
          </div>
        </div>
      </header>
    );
  }

  const tabs: {
    label: string;
    path: string;
    icon: typeof Monitor;
    external?: boolean;
    match: (p: string) => boolean;
  }[] = [
    {
      label: "PC 端",
      path: currentProject.pcEntry,
      icon: Monitor,
      match: (p: string) =>
        p.startsWith(currentProject.basePath) &&
        !p.startsWith(currentProject.docsEntry) &&
        !(currentProject.qaEntry && p.startsWith(currentProject.qaEntry)) &&
        !p.startsWith(currentProject.mobileEntry) &&
        !(currentProject.portalEntry && p.startsWith(currentProject.portalEntry)),
    },
    {
      label: "移动端（原型）",
      path: currentProject.mobileEntry,
      icon: Smartphone,
      match: (p: string) => p.startsWith(currentProject.mobileEntry),
    },
    ...(currentProject.portalEntry
      ? [
          {
            label: "赛事专题页",
            path: currentProject.portalEntry,
            icon: Globe,
            external: true,
            match: (p: string) => p.startsWith(currentProject.portalEntry!),
          },
        ]
      : []),
    {
      label: "开发文档",
      path: currentProject.docsEntry,
      icon: FileText,
      match: (p: string) => p.startsWith(currentProject.docsEntry),
    },
    ...(currentProject.qaEntry
      ? [
          {
            label: "规则速查",
            path: currentProject.qaEntry,
            icon: CircleHelp,
            match: (p: string) => p.startsWith(currentProject.qaEntry!),
          },
        ]
      : []),
  ];

  return (
    <header className={barShell}>
      <div className="flex h-11 items-center gap-3 px-4">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="group inline-flex shrink-0 items-center gap-2 rounded-md py-1 pl-1 pr-2 text-[12px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white"
          title="返回原型中心"
        >
          <ChevronLeft className="h-3.5 w-3.5 text-white/40 transition-transform group-hover:-translate-x-0.5 group-hover:text-white/80" />
          <PlatformMark className="h-[22px] w-[22px] rounded-[6px]" />
          <span className="hidden sm:inline">原型中心</span>
        </button>

        <span className="text-[13px] text-white/20">/</span>

        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[12.5px] font-semibold tracking-tight">{currentProject.shortName}</span>
          <span className="rounded-full border border-white/10 bg-white/[0.06] px-1.5 py-px font-mono text-[9.5px] text-white/60">
            {currentProject.version}
          </span>
        </div>

        <nav className="ml-3 flex min-w-0 flex-1 items-center">
          <div className="flex items-center gap-0.5 rounded-lg border border-white/[0.07] bg-white/[0.035] p-[3px]">
            {tabs.map((tab) => {
              const active = tab.match(pathname);
              const Icon = tab.icon;
              const cls = cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-[11.5px] transition-all",
                active
                  ? "bg-white/[0.12] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  : "text-white/55 hover:text-white/90"
              );
              if (tab.external) {
                return (
                  <a
                    key={tab.path}
                    href={tab.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cls}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                    <ArrowUpRight className="h-3 w-3 opacity-60" />
                  </a>
                );
              }
              return (
                <button
                  key={tab.path}
                  type="button"
                  onClick={() => navigate(tab.path)}
                  className={cls}
                >
                  <Icon className={cn("h-3.5 w-3.5", active ? "text-emerald-300" : "")} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className={themeSlot}>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
