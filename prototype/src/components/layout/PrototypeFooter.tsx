import { Link, useLocation } from "react-router-dom";
import { Info } from "lucide-react";
import { guideFor, prototypeNav } from "@/lib/guides";
import { cn } from "@/lib/utils";

export function PrototypeFooter() {
  const { pathname } = useLocation();
  const guide = guideFor(pathname);
  const fullWidth = pathname.startsWith("/mobile") || pathname.startsWith("/docs");

  return (
    <footer className={cn("mt-8 border-t bg-muted/30", !fullWidth && "pl-[228px]")}>
      <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-8 py-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
            <Info className="h-3.5 w-3.5 text-primary" />
            本页说明 · {guide.title}
          </div>
          <ol className="mt-3 grid gap-1.5">
            {guide.steps.map((s, i) => (
              <li key={i} className="flex gap-2 text-[12px] leading-relaxed text-muted-foreground">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9.5px] font-semibold text-primary">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          {guide.notes && guide.notes.length > 0 && (
            <ul className="mt-2.5 grid gap-1">
              {guide.notes.map((n, i) => (
                <li key={i} className="text-[11px] leading-relaxed text-muted-foreground/80">
                  · {n}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid content-start gap-3">
          <div className="text-[12px] font-semibold">页面清单（点击直达）</div>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5">
            {prototypeNav.map((item) => {
              const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "text-[11px] transition-colors hover:text-primary",
                    active ? "font-medium text-primary" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                  <span className="ml-1 font-mono text-[10px] opacity-60">{item.path}</span>
                </Link>
              );
            })}
          </div>
          <div className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground/70">
            数据为汉峪小学第四届「校长杯」模拟数据，支持内存态交互演示，刷新后重置。
          </div>
        </div>
      </div>

      <div className="border-t">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-8 py-4 text-[10.5px] text-muted-foreground/70">
          <span>校园足球赛事平台 · 赛前流程原型 v0.1</span>
          <span>React + TypeScript + Tailwind CSS + shadcn/ui</span>
        </div>
      </div>
    </footer>
  );
}
