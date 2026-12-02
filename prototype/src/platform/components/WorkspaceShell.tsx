import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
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

  const meta = pageMeta[active ?? defaultPageId] ?? Object.values(pageMeta)[0];
  const hidePageHeader = hideHeaderMatch ? hideHeaderMatch(pathname) : false;

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed bottom-0 left-0 top-11 z-20 w-[228px] border-r bg-card">
        <div className="flex h-16 items-center border-b px-5">
          <div className="leading-tight">
            <div className="text-[13px] font-semibold">{brandTitle}</div>
            <div className="text-[10.5px] tracking-wide text-muted-foreground">
              {brandSubtitle}
            </div>
          </div>
        </div>

        <nav className="no-scrollbar h-[calc(100vh-11rem)] min-w-0 overflow-y-auto px-3 pb-6 pt-3">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-5">
              <div className="px-2 pb-2 text-[10.5px] font-semibold tracking-wider text-muted-foreground/70">
                {group.label}
              </div>
              <div className="grid gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = active === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.path)}
                      className={cn(
                        "flex h-9 items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] transition-colors",
                        isActive
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-foreground/70 hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t bg-card px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[11px] font-medium">
              {operator.avatar}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[11.5px] font-medium">{operator.name}</div>
              <div className="truncate text-[10px] text-muted-foreground">{operator.role}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="ml-[228px] min-w-0 flex-1">
        <header className="sticky top-11 z-10 flex h-16 items-center justify-between gap-4 border-b bg-card/90 px-8 backdrop-blur">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={cn(
                  "relative h-8 w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-border",
                  headerCard.gradientClass
                )}
              >
                <span className="absolute bottom-0.5 left-1 text-[7.5px] font-medium leading-none text-white/90">
                  {headerCard.badge}
                </span>
              </div>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[13px] font-semibold">{headerCard.title}</div>
                <div className="truncate text-[10.5px] text-muted-foreground">
                  {headerCard.subtitle}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" aria-label="通知">
              <Bell className="h-4 w-4 text-muted-foreground" />
            </Button>
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
              {operator.avatar}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1280px] overflow-x-hidden px-8 py-7">
          {!hidePageHeader && meta && (
            <div className="mb-5">
              <h1 className="text-[18px] font-semibold leading-tight tracking-tight">
                {meta.title}
              </h1>
              <p className="mt-1 text-[12px] text-muted-foreground">{meta.subtitle}</p>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
