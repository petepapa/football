import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ACTIVE_PROJECTS, type ProjectId } from "@/platform/registry";

function FootballCoverIllustration() {
  return (
    <svg
      viewBox="0 0 400 250"
      className="h-full w-full object-cover"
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
      className="h-full w-full object-cover"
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

export function PlatformHomePage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[calc(100vh-44px)] items-center justify-center bg-background px-6 py-12">
      <div className="grid w-full max-w-[820px] gap-6 sm:grid-cols-2">
        {ACTIVE_PROJECTS.map((proj) => (
          <button
            key={proj.id}
            type="button"
            onClick={() => navigate(proj.pcEntry)}
            className="group overflow-hidden rounded-2xl border bg-card text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
              <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]">
                {COVER_MAP[proj.id]}
              </div>
            </div>
            <div className="px-5 py-4">
              <div className="text-[16px] font-semibold tracking-tight text-foreground">
                {proj.shortName}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
