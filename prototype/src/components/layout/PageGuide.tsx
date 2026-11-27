import * as React from "react";
import { ChevronDown, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GuideProps {
  title: string;
  steps: string[];
  notes?: string[];
  className?: string;
}

export function PageGuide({ title, steps, notes, className }: GuideProps) {
  const [open, setOpen] = React.useState(true);

  return (
    <div className={cn("guide-card px-4 py-3", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex items-center gap-2 text-[13px] font-semibold text-primary">
          <Lightbulb className="h-4 w-4" />
          {title}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          {open ? "收起" : "展开操作说明"}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        </span>
      </button>
      {open && (
        <div className="mt-2.5 grid gap-2">
          <ol className="grid gap-1.5">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-2 text-[12.5px] leading-relaxed text-foreground/80">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          {notes && notes.length > 0 && (
            <ul className="mt-1 grid gap-1 border-t border-primary/10 pt-2">
              {notes.map((n, i) => (
                <li key={i} className="text-[11.5px] leading-relaxed text-muted-foreground">
                  · {n}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
