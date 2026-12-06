import * as React from "react";
import { cn } from "@/lib/utils";

type CrestSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<CrestSize, { box: string; text: string; star: string }> = {
  xs: { box: "h-6 w-6", text: "text-[9px]", star: "h-2.5 w-2.5 -top-0.5 -right-0.5" },
  sm: { box: "h-8 w-8", text: "text-[11px]", star: "h-3 w-3 -top-0.5 -right-0.5" },
  md: { box: "h-10 w-10", text: "text-[13px]", star: "h-3.5 w-3.5 -top-1 -right-1" },
  lg: { box: "h-14 w-14", text: "text-[17px]", star: "h-4 w-4 -top-1 -right-1" },
  xl: { box: "h-20 w-20", text: "text-[24px]", star: "h-5 w-5 -top-1 -right-1" },
};

interface GradePalette {
  primary: string;
  secondary: string;
  rim: string;
}

function getGradePalette(shortName: string, grade?: string): GradePalette {
  const g = grade ?? shortName;
  if (g.includes("三")) {
    return { primary: "#047857", secondary: "#10B981", rim: "#A7F3D0" };
  }
  if (g.includes("四")) {
    return { primary: "#0369A1", secondary: "#0EA5E9", rim: "#BAE6FD" };
  }
  if (g.includes("五")) {
    return { primary: "#C2410C", secondary: "#F97316", rim: "#FED7AA" };
  }
  return { primary: "#4338CA", secondary: "#6366F1", rim: "#C7D2FE" };
}

function hashNumber(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) % 97;
  }
  return h;
}

export function getGradeGradientStyle(grade?: string, shortName?: string): string {
  const g = grade ?? shortName ?? "";
  if (g.includes("三")) return "linear-gradient(135deg, #047857 0%, #059669 55%, #10B981 100%)";
  if (g.includes("四")) return "linear-gradient(135deg, #0369A1 0%, #0284C7 55%, #0EA5E9 100%)";
  if (g.includes("五")) return "linear-gradient(135deg, #C2410C 0%, #EA580C 55%, #F97316 100%)";
  return "linear-gradient(135deg, #4338CA 0%, #4F46E5 55%, #6366F1 100%)";
}

export function getGradeAccentHex(grade?: string, shortName?: string): string {
  const g = grade ?? shortName ?? "";
  if (g.includes("三")) return "#059669";
  if (g.includes("四")) return "#0284C7";
  if (g.includes("五")) return "#EA580C";
  return "#4F46E5";
}

export function TeamCrest({
  shortName,
  grade,
  seed,
  size = "md",
  className,
}: {
  shortName: string;
  grade?: string;
  seed?: number;
  size?: CrestSize;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");
  const palette = getGradePalette(shortName, grade);
  const pattern = hashNumber(shortName) % 3;
  const sz = SIZE_MAP[size];

  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center select-none", sz.box, className)}
      title={shortName}
    >
      <svg viewBox="0 0 64 72" className="h-full w-full drop-shadow-[0_3px_8px_rgba(15,23,42,0.14)]" aria-hidden="true">
        <defs>
          <linearGradient id={`cg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.primary} />
            <stop offset="100%" stopColor={palette.secondary} />
          </linearGradient>
          <clipPath id={`cc-${uid}`}>
            <path d="M8 6 H56 V36 C56 52 32 66 32 66 C32 66 8 52 8 36 Z" />
          </clipPath>
        </defs>

        <path
          d="M6 4 H58 V36 C58 54 32 69 32 69 C32 69 6 54 6 36 Z"
          fill="#ffffff"
        />
        <g clipPath={`url(#cc-${uid})`}>
          <rect x="6" y="4" width="52" height="65" fill={`url(#cg-${uid})`} />
          {pattern === 0 && (
            <>
              <rect x="17" y="4" width="9" height="66" fill="#ffffff" fillOpacity="0.16" />
              <rect x="38" y="4" width="9" height="66" fill="#ffffff" fillOpacity="0.16" />
            </>
          )}
          {pattern === 1 && (
            <polygon points="4,52 54,4 62,14 12,62" fill="#ffffff" fillOpacity="0.18" />
          )}
          {pattern === 2 && (
            <polygon points="8,16 32,36 56,16 56,25 32,45 8,25" fill="#ffffff" fillOpacity="0.2" />
          )}
          <path d="M8 6 H56 V22 Q32 28 8 22 Z" fill="#ffffff" fillOpacity="0.15" />
        </g>

        <path
          d="M8 6 H56 V36 C56 52 32 66 32 66 C32 66 8 52 8 36 Z"
          fill="none"
          stroke={palette.rim}
          strokeWidth="2.4"
        />
      </svg>

      <span
        className={cn(
          "pointer-events-none absolute inset-0 flex items-center justify-center pb-0.5 font-black tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]",
          sz.text
        )}
      >
        {shortName.slice(0, 3)}
      </span>

      {seed !== undefined && seed > 0 && (
        <span
          title={`${seed}号种子队`}
          className={cn(
            "absolute flex items-center justify-center rounded-full bg-[#F59E0B] text-[8px] font-black text-white shadow ring-2 ring-[#FFFFFF]",
            sz.star
          )}
        >
          ★
        </span>
      )}
    </span>
  );
}

export function PlaceholderCrest({
  label,
  size = "md",
  className,
}: {
  label: string;
  size?: CrestSize;
  className?: string;
}) {
  const sz = SIZE_MAP[size];
  const isBye = label === "轮空";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] font-bold text-[#64748B] select-none",
        sz.box,
        size === "xs" ? "text-[9px]" : size === "sm" ? "text-[10px]" : "text-[11px]",
        className
      )}
    >
      {isBye ? "空" : "TBD"}
    </span>
  );
}
