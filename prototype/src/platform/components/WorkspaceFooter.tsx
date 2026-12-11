import { Link, useLocation } from "react-router-dom";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FooterGuideInfo {
  title: string;
  steps: string[];
  notes?: string[];
}

export interface FooterNavItem {
  group: string;
  path: string;
  label: string;
}

export interface WorkspaceFooterProps {
  guide: FooterGuideInfo;
  navItems: FooterNavItem[];
  dataHint: string;
  versionText: string;
  fullWidth?: boolean;
  extraSlot?: React.ReactNode;
}

export function WorkspaceFooter({
  guide,
  navItems,
  dataHint,
  versionText,
  fullWidth = false,
  extraSlot,
}: WorkspaceFooterProps) {
  const { pathname } = useLocation();

  return (
    <footer className={cn("mt-4 border-t border-border/70 bg-card/40", !fullWidth && "pl-[232px]")}>
      <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-8 py-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
            <Info className="h-3.5 w-3.5 text-primary" />
            本页说明 · {guide.title}
          </div>
          <ol className="mt-3 grid gap-1.5">
            {guide.steps.map((s, i) => (
              <li
                key={i}
                className="flex gap-2 text-[12px] leading-relaxed text-muted-foreground"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9.5px] font-semibold tabular-nums text-primary ring-1 ring-primary/15">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          {guide.notes && guide.notes.length > 0 && (
            <ul className="mt-2.5 grid gap-1">
              {guide.notes.map((n, i) => (
                <li
                  key={i}
                  className="text-[11px] leading-relaxed text-muted-foreground/80"
                >
                  · {n}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid content-start gap-3">
          <div className="text-[12px] font-semibold">页面清单（点击直达）</div>
          <div className="-mx-1.5 flex flex-wrap gap-x-1 gap-y-1">
            {navItems.map((item) => {
              const active =
                pathname === item.path || pathname.startsWith(`${item.path}/`);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[11px] transition-colors hover:bg-foreground/[0.04] hover:text-primary",
                    active ? "bg-primary/[0.08] font-medium text-primary" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                  <span className="ml-1 font-mono text-[10px] opacity-60">
                    {item.path}
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground/70">
            {dataHint}
          </div>
        </div>
      </div>

      {extraSlot}

      <div className="border-t">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-8 py-4 text-[10.5px] text-muted-foreground/70">
          <span>{versionText}</span>
          <span>React + TypeScript + Tailwind CSS + shadcn/ui</span>
        </div>
      </div>
    </footer>
  );
}
