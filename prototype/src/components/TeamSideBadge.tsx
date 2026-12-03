import * as React from "react";
import { getJerseyColor, getMatchExecution } from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";

interface TeamSideBadgeProps {
  side: "home" | "away";
  matchId?: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const SIZE_CLS = {
  xs: "h-3.5 w-3.5 text-[8.5px]",
  sm: "h-4 w-4 text-[9.5px]",
  md: "h-5 w-5 text-[10.5px]",
} as const;

/** 统一主客场圆标（默认红主 / 蓝客；若本场修改过球衣配色则自动同步） */
export function TeamSideBadge({
  side,
  matchId,
  size = "sm",
  className,
}: TeamSideBadgeProps) {
  const exec = matchId ? getMatchExecution(matchId) : undefined;
  const colorKey = side === "home" ? exec?.homeJersey : exec?.awayJersey;
  const jersey = getJerseyColor(colorKey, side === "home" ? "red" : "blue");

  return (
    <span
      title={side === "home" ? `主队（${jersey.label}）` : `客队（${jersey.label}）`}
      aria-label={side === "home" ? "主队" : "客队"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold leading-none select-none",
        SIZE_CLS[size],
        className
      )}
      style={{
        backgroundColor: jersey.hex,
        color: jersey.textHex,
        border: `1px solid ${jersey.borderHex}`,
      }}
    >
      {side === "home" ? "主" : "客"}
    </span>
  );
}
