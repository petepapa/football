import * as React from "react";
import { Filter, Layers } from "lucide-react";
import { usePrototypeState } from "@/lib/prototypeStore";
import { cn } from "@/lib/utils";

export interface DisciplineBadgeInfo {
  text: string;
  tone: "success" | "warning" | "muted";
}

interface DisciplineSwitcherProps {
  value: string;
  onChange: (disciplineId: string) => void;
  /** 可选：在左侧展示「全部设项」切换项（适用于跨设项视图） */
  showAllOption?: { label?: string; badge?: DisciplineBadgeInfo };
  /** 可选：为每个设项显示右侧状态微标（如 8/8、待抽签） */
  badgeFor?: (disciplineId: string) => DisciplineBadgeInfo | undefined;
  /** 右侧附加操作区 */
  rightExtra?: React.ReactNode;
  /** 提示文案，默认引导用户逐个设项切换管理 */
  hint?: string;
}

const dotColor = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  muted: "bg-muted-foreground/40",
};

export function DisciplineSwitcher({
  value,
  onChange,
  showAllOption,
  badgeFor,
  rightExtra,
  hint = "本赛事包含多个设项，请逐个切换管理",
}: DisciplineSwitcherProps) {
  const { disciplines, entries } = usePrototypeState();

  const defaultBadge = (disciplineId: string): DisciplineBadgeInfo => {
    const list = entries.filter((e) => e.disciplineId === disciplineId);
    const locked = list.filter((e) => e.rosterStatus === "locked").length;
    if (list.length === 0) return { text: "0 队", tone: "muted" };
    if (locked === list.length) return { text: `${locked}/${list.length} 已锁`, tone: "success" };
    return { text: `${locked}/${list.length} 已锁`, tone: "warning" };
  };

  return (
    <div className="surface rounded-xl border bg-card px-4 py-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11.5px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            {showAllOption ? (
              <>
                <Filter className="h-3.5 w-3.5 text-primary" />
                按设项筛选（共 {disciplines.length} 项）
              </>
            ) : (
              <>
                <Layers className="h-3.5 w-3.5 text-primary" />
                切换设项（共 {disciplines.length} 项）
              </>
            )}
          </span>
          <span className="text-muted-foreground">· {hint}</span>
        </div>
        {rightExtra && <div className="flex items-center gap-2">{rightExtra}</div>}
      </div>

      <div className="flex flex-wrap gap-2">
        {showAllOption && (
          <button
            type="button"
            onClick={() => onChange("all")}
            className={cn(
              "group flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[12px] transition-all",
              value === "all"
                ? "border-primary bg-primary/10 font-medium text-primary shadow-sm ring-1 ring-primary/20"
                : "border-border bg-background/60 text-foreground/80 hover:border-primary/40 hover:bg-muted/60"
            )}
          >
            <Filter className={cn("h-3 w-3 shrink-0", value === "all" ? "text-primary" : "text-muted-foreground")} />
            <span className="whitespace-nowrap">{showAllOption.label ?? "全部设项"}</span>
            {showAllOption.badge && (
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] leading-none",
                  value === "all"
                    ? "bg-primary/15 text-primary"
                    : showAllOption.badge.tone === "success"
                      ? "bg-emerald-50 text-emerald-700"
                      : showAllOption.badge.tone === "warning"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-muted text-muted-foreground"
                )}
              >
                {showAllOption.badge.text}
              </span>
            )}
          </button>
        )}
        {disciplines.map((d) => {
          const active = d.id === value;
          const badge = badgeFor ? badgeFor(d.id) : defaultBadge(d.id);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onChange(d.id)}
              className={cn(
                "group flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[12px] transition-all",
                active
                  ? "border-primary bg-primary/10 font-medium text-primary shadow-sm ring-1 ring-primary/20"
                  : "border-border bg-background/60 text-foreground/80 hover:border-primary/40 hover:bg-muted/60"
              )}
            >
              {badge && <span className={cn("h-2 w-2 shrink-0 rounded-full", dotColor[badge.tone])} />}
              <span className="whitespace-nowrap">{d.name}</span>
              {badge && (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[10px] leading-none",
                    active
                      ? "bg-primary/15 text-primary"
                      : badge.tone === "success"
                        ? "bg-emerald-50 text-emerald-700"
                        : badge.tone === "warning"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-muted text-muted-foreground"
                  )}
                >
                  {badge.text}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
