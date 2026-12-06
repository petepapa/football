import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, FileText, Globe, Layers, Monitor, Smartphone, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ACTIVE_PROJECTS,
  PROJECTS,
  type ProjectDefinition,
  type ProjectId,
} from "@/platform/registry";

function FootballCoverIllustration() {
  return (
    <svg
      viewBox="0 0 400 250"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#064e3b" />
          <stop offset="55%" stopColor="#047857" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <rect width="400" height="250" fill="url(#fb-bg)" />
      {/* 草坪条纹 */}
      <g opacity="0.1">
        <rect x="0" y="0" width="50" height="250" fill="#ffffff" />
        <rect x="100" y="0" width="50" height="250" fill="#ffffff" />
        <rect x="200" y="0" width="50" height="250" fill="#ffffff" />
        <rect x="300" y="0" width="50" height="250" fill="#ffffff" />
      </g>
      {/* 球场标线 */}
      <g stroke="#ffffff" strokeOpacity="0.32" strokeWidth="2.5" fill="none">
        <rect x="24" y="20" width="352" height="210" rx="8" />
        <line x1="200" y1="20" x2="200" y2="230" />
        <circle cx="200" cy="125" r="40" />
        <circle cx="200" cy="125" r="3.5" fill="#ffffff" fillOpacity="0.45" />
        <rect x="24" y="72" width="46" height="106" />
        <rect x="330" y="72" width="46" height="106" />
      </g>
      {/* 中心足球 */}
      <g transform="translate(200 125)">
        <circle r="34" fill="#ffffff" fillOpacity="0.96" />
        <polygon
          points="0,-13 12,-4 8,11 -8,11 -12,-4"
          fill="#064e3b"
        />
        <g stroke="#064e3b" strokeWidth="2" opacity="0.7">
          <line x1="0" y1="-13" x2="0" y2="-28" />
          <line x1="12" y1="-4" x2="27" y2="-9" />
          <line x1="8" y1="11" x2="18" y2="25" />
          <line x1="-8" y1="11" x2="-18" y2="25" />
          <line x1="-12" y1="-4" x2="-27" y2="-9" />
        </g>
      </g>
    </svg>
  );
}

function FitnessCoverIllustration() {
  return (
    <svg
      viewBox="0 0 400 250"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fit-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0c4a6e" />
          <stop offset="55%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="400" height="250" fill="url(#fit-bg)" />
      {/* 跑道弧线 */}
      <g stroke="#ffffff" strokeOpacity="0.22" strokeWidth="2.5" fill="none">
        <rect x="32" y="34" width="336" height="182" rx="91" />
        <rect x="52" y="54" width="296" height="142" rx="71" />
        <rect x="72" y="74" width="256" height="102" rx="51" />
      </g>
      {/* 活力心率与柱状成绩图形 */}
      <g transform="translate(200 125)">
        <circle r="44" fill="#ffffff" fillOpacity="0.16" />
        <rect x="-26" y="4" width="10" height="20" rx="3" fill="#ffffff" fillOpacity="0.88" />
        <rect x="-10" y="-10" width="10" height="34" rx="3" fill="#ffffff" fillOpacity="0.94" />
        <rect x="6" y="-22" width="10" height="46" rx="3" fill="#ffffff" />
        <rect x="22" y="-4" width="10" height="28" rx="3" fill="#ffffff" fillOpacity="0.88" />
        <path
          d="M -36 -18 L -18 -18 L -11 -30 L -3 -6 L 4 -24 L 12 -18 L 36 -18"
          fill="none"
          stroke="#fde047"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

const COVER_MAP: Partial<Record<ProjectId, React.ReactNode>> = {
  football: <FootballCoverIllustration />,
  fitness: <FitnessCoverIllustration />,
};

const PLANNED_DOT: Record<string, string> = {
  amber: "bg-amber-500",
  violet: "bg-violet-500",
  rose: "bg-rose-500",
  sky: "bg-sky-500",
  emerald: "bg-emerald-500",
};

const ACCENT_GLOW: Record<string, string> = {
  emerald: "hover:shadow-[0_30px_60px_-30px_rgba(16,185,129,0.45)]",
  sky: "hover:shadow-[0_30px_60px_-30px_rgba(14,165,233,0.45)]",
};

function ProjectCard({ proj }: { proj: ProjectDefinition }) {
  const navigate = useNavigate();
  const entries: { label: string; path: string; icon: typeof Monitor; external?: boolean }[] = [
    { label: "PC 管理端", path: proj.pcEntry, icon: Monitor },
    { label: "移动端", path: proj.mobileEntry, icon: Smartphone },
    ...(proj.portalEntry
      ? [{ label: "赛事专题页", path: proj.portalEntry, icon: Globe, external: true }]
      : []),
    { label: "开发文档", path: proj.docsEntry, icon: FileText },
  ];

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[var(--surface-highlight),var(--elev-2)] transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15",
        ACCENT_GLOW[proj.accentColor]
      )}
    >
      <button
        type="button"
        onClick={() => navigate(proj.pcEntry)}
        className="relative block aspect-[16/9] w-full overflow-hidden bg-muted text-left focus-visible:outline-none"
        aria-label={`进入${proj.shortName} PC 端`}
      >
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]">
          {COVER_MAP[proj.id]}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0" />
        <div className="absolute left-4 top-4 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/25 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
            </span>
            可交互演示
          </span>
        </div>
        <span className="absolute right-4 top-4 rounded-full border border-white/20 bg-black/25 px-2 py-0.5 font-mono text-[10.5px] text-white/90 backdrop-blur-md">
          {proj.version}
        </span>
        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
          <div>
            <div className="text-[22px] font-semibold tracking-tight text-white drop-shadow-sm">
              {proj.shortName}
            </div>
            <div className="mt-0.5 text-[12px] text-white/75">{proj.schoolDemo}</div>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 opacity-0 shadow-lg transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 sm:-translate-x-2">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </button>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <p className="line-clamp-2 min-h-[42px] text-[13px] leading-relaxed text-muted-foreground">
          {proj.tagline}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {proj.uniqueModules.map((m) => (
            <span
              key={m}
              className="rounded-md border border-border/80 bg-muted/50 px-2 py-0.5 text-[11px] text-foreground/70"
            >
              {m}
            </span>
          ))}
        </div>

        <div
          className={cn(
            "mt-5 grid gap-2 border-t border-border/70 pt-4",
            entries.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"
          )}
        >
          {entries.map((e, i) => {
            const Icon = e.icon;
            const btnCls = cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium transition-all",
              i === 0
                ? "bg-foreground text-background shadow-elev-1 hover:bg-foreground/85"
                : "border border-border bg-card text-foreground/80 hover:border-foreground/20 hover:bg-muted/60 hover:text-foreground"
            );
            if (e.external) {
              return (
                <a
                  key={e.path}
                  href={e.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={btnCls}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {e.label}
                </a>
              );
            }
            return (
              <button
                key={e.path}
                type="button"
                onClick={() => navigate(e.path)}
                className={btnCls}
              >
                <Icon className="h-3.5 w-3.5" />
                {e.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PlatformHomePage() {
  const planned = PROJECTS.filter((p) => p.status === "planned");
  const sharedModules = Array.from(new Set(ACTIVE_PROJECTS.flatMap((p) => p.sharedModules)));

  return (
    <div className="bg-atmosphere relative min-h-[calc(100vh-44px)] overflow-hidden">
      <div className="bg-grid-faint pointer-events-none absolute inset-x-0 top-0 h-[520px]" />

      <div className="relative mx-auto w-full max-w-[1120px] px-6 pb-20 pt-16 sm:pt-20">
        {/* Hero */}
        <div className="mx-auto max-w-[720px] text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/70 px-3 py-1 text-[11.5px] font-medium text-muted-foreground shadow-elev-1 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            健康活力大赛 · 校园赛事产品原型中心
          </span>
          <h1 className="mt-5 text-[38px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[44px]">
            一套赛事底座，
            <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-500 bg-clip-text text-transparent dark:from-emerald-400 dark:via-teal-300 dark:to-sky-400">
              承载多项校园赛事
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-[560px] text-[14.5px] leading-relaxed text-muted-foreground">
            每个赛事子项目均包含 PC 管理端、移动端交互原型与开发规格文档，数据在内存中实时联动，可直接用于评审与交接。
          </p>

          <div className="mx-auto mt-8 grid max-w-[520px] grid-cols-3 divide-x divide-border/80 rounded-2xl border border-border/80 bg-card/70 py-3.5 shadow-elev-1 backdrop-blur">
            {[
              { k: `${ACTIVE_PROJECTS.length}`, v: "已上线原型" },
              { k: `${planned.length}`, v: "规划中赛事" },
              { k: `${sharedModules.length}`, v: "平台共享模块" },
            ].map((s) => (
              <div key={s.v} className="px-3">
                <div className="text-[22px] font-semibold tabular-nums tracking-tight">{s.k}</div>
                <div className="mt-0.5 text-[11.5px] text-muted-foreground">{s.v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 已上线项目 */}
        <div className="mt-16">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="text-[17px] font-semibold tracking-tight">已上线原型</h2>
              <p className="mt-1 text-[12.5px] text-muted-foreground">点击封面进入 PC 管理端，或从下方直达移动端与文档</p>
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {ACTIVE_PROJECTS.map((proj) => (
              <ProjectCard key={proj.id} proj={proj} />
            ))}
          </div>
        </div>

        {/* 规划中 */}
        {planned.length > 0 && (
          <div className="mt-14">
            <div className="mb-4 flex items-center gap-3">
              <h2 className="text-[15px] font-semibold tracking-tight">规划中</h2>
              <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {planned.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-dashed border-border bg-card/50 px-4 py-3.5 backdrop-blur"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn("h-1.5 w-1.5 rounded-full", PLANNED_DOT[p.accentColor] ?? "bg-muted-foreground")} />
                    <span className="text-[13px] font-medium">{p.shortName}</span>
                    <span className="ml-auto text-[10.5px] text-muted-foreground">即将接入</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">
                    {p.tagline}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-16 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground/70">
          <Layers className="h-3.5 w-3.5" />
          <span>共享底座：</span>
          {sharedModules.map((m, i) => (
            <span key={m}>
              {m}
              {i < sharedModules.length - 1 && <span className="mx-1.5 opacity-50">·</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
