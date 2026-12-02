import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronsUpDown, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface NavGroupItem {
  id: string;
  label: string;
  path: string;
  icon: React.ElementType;
}

export interface NavGroupDef {
  label: string;
  items: NavGroupItem[];
}

export interface PageMetaItem {
  title: string;
  subtitle: string;
  path: string;
}

export interface WorkspaceShellProps {
  brandTitle: string;
  brandSubtitle: string;
  /** 侧栏品牌徽标单字，如「足」「体」 */
  brandMark?: string;
  navGroups: NavGroupDef[];
  pageMeta: Record<string, PageMetaItem>;
  defaultPageId: string;
  headerCard: {
    badge: string;
    gradientClass: string;
    title: string;
    subtitle: string;
  };
  operator: {
    avatar: string;
    name: string;
    role: string;
  };
  hideHeaderMatch?: (pathname: string) => boolean;
  children: React.ReactNode;
}

export function WorkspaceShell({
  brandTitle,
  brandSubtitle,
  brandMark,
  navGroups,
  pageMeta,
  defaultPageId,
  headerCard,
  operator,
  hideHeaderMatch,
  children,
}: WorkspaceShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const allItems = React.useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);

  const active = allItems
    .filter((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.id;

  const activeGroup = navGroups.find((g) => g.items.some((i) => i.id === active));
  const meta = pageMeta[active ?? defaultPageId] ?? Object.values(pageMeta)[0];
  const hidePageHeader = hideHeaderMatch ? hideHeaderMatch(pathname) : false;

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed bottom-0 left-0 top-11 z-20 flex w-[232px] flex-col border-r border-border/80 bg-card/60 backdrop-blur-xl dark:bg-card/40">
        {/* 品牌区 */}
        <div className="flex h-16 shrink-0 items-center gap-3 px-4">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_12px_-4px_rgba(0,0,0,0.35)]",
              headerCard.gradientClass
            )}
          >
            {brandMark ?? brandTitle.slice(0, 1)}
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13.5px] font-semibold tracking-tight">{brandTitle}</div>
            <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{brandSubtitle}</div>
          </div>
        </div>

        <div className="mx-4 h-px shrink-0 bg-border/70" />

        <nav className="no-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto px-3 pb-6 pt-4">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <div className="px-2.5 pb-1.5 text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground/60">
                {group.label}
              </div>
              <div className="grid gap-px">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = active === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.path)}
                      className={cn(
                        "group relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-all duration-150",
                        isActive
                          ? "bg-primary/[0.08] font-medium text-foreground shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.12)] dark:bg-primary/[0.1]"
                          : "text-foreground/65 hover:bg-foreground/[0.04] hover:text-foreground"
                      )}
                    >
                      {isActive && (
                        <span className="absolute -left-3 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />
                      )}
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isActive
                            ? "text-primary"
                            : "text-muted-foreground/80 group-hover:text-foreground/80"
                        )}
                        strokeWidth={isActive ? 2.1 : 1.8}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* 当前操作人 */}
        <div className="shrink-0 border-t border-border/70 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-foreground/[0.04]">
            <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-muted to-secondary text-[12px] font-semibold text-foreground/80 ring-1 ring-border">
              {operator.avatar}
              <span className="absolute -bottom-px -right-px h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[12.5px] font-medium">{operator.name}</div>
              <div className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{operator.role}</div>
            </div>
            <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />
          </div>
        </div>
      </aside>

      <div className="ml-[232px] min-w-0 flex-1">
        <header className="sticky top-11 z-10 flex h-14 items-center justify-between gap-4 border-b border-border/70 bg-background/80 px-8 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-black/5 dark:ring-white/10",
                headerCard.gradientClass
              )}
            >
              <Trophy className="h-3.5 w-3.5" strokeWidth={2.2} />
            </div>
            <div className="flex min-w-0 items-baseline gap-2.5">
              <div className="truncate text-[13.5px] font-semibold tracking-tight">{headerCard.title}</div>
              <span className="hidden shrink-0 rounded-full border border-border bg-card px-2 py-px text-[10.5px] font-medium text-muted-foreground lg:inline">
                {headerCard.badge}
              </span>
              <div className="hidden truncate text-[11.5px] text-muted-foreground xl:block">
                {headerCard.subtitle}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button size="icon" variant="ghost" aria-label="通知" className="relative h-8 w-8">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-background" />
            </Button>
            <div className="mx-1 h-5 w-px bg-border" />
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary ring-1 ring-primary/15">
                {operator.avatar}
              </div>
              <span className="hidden text-[12px] font-medium text-foreground/80 lg:inline">
                {operator.name}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1280px] overflow-x-hidden px-8 pb-10 pt-7">
          {!hidePageHeader && meta && (
            <div className="mb-6">
              {activeGroup && (
                <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                  <span>{brandTitle}</span>
                  <span className="text-muted-foreground/40">/</span>
                  <span className="text-primary">{activeGroup.label}</span>
                </div>
              )}
              <h1 className="text-[22px] font-semibold leading-tight tracking-tight">{meta.title}</h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{meta.subtitle}</p>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
