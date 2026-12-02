import { useLocation, useNavigate } from "react-router-dom";
import { FileText, Home, Monitor, Smartphone } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/utils";
import { getProjectByPathname } from "@/platform/registry";

export function PrototypeBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const currentProject = getProjectByPathname(pathname);

  if (!currentProject) {
    return (
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1F19] text-white">
        <div className="mx-auto flex h-11 max-w-[1280px] items-center justify-between px-6">
          <span className="text-[13px] font-semibold tracking-tight">
            健康活力大赛 · 原型中心
          </span>
          <div className="shrink-0 [&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-white hover:[&>button]:bg-white/20">
            <ThemeToggle />
          </div>
        </div>
      </header>
    );
  }

  const tabs = [
    {
      label: "PC 端",
      path: currentProject.pcEntry,
      icon: Monitor,
      match: (p: string) =>
        p.startsWith(currentProject.basePath) &&
        !p.startsWith(currentProject.docsEntry) &&
        !p.startsWith(currentProject.mobileEntry),
    },
    {
      label: "移动端（原型）",
      path: currentProject.mobileEntry,
      icon: Smartphone,
      match: (p: string) => p.startsWith(currentProject.mobileEntry),
    },
    {
      label: "开发文档",
      path: currentProject.docsEntry,
      icon: FileText,
      match: (p: string) => p.startsWith(currentProject.docsEntry),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1F19] text-white">
      <div className="flex h-11 items-center gap-3 px-6">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11.5px] font-medium text-white/85 transition-colors hover:bg-white/15 hover:text-white"
        >
          <Home className="h-3.5 w-3.5" />
          <span>首页</span>
        </button>

        <div className="h-5 w-px shrink-0 bg-white/15" />

        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[12.5px] font-semibold">{currentProject.shortName}</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75">
            {currentProject.version}
          </span>
        </div>

        <div className="h-5 w-px shrink-0 bg-white/15" />

        <nav className="flex min-w-0 flex-1 items-center gap-1">
          {tabs.map((tab) => {
            const active = tab.match(pathname);
            const Icon = tab.icon;
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => navigate(tab.path)}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1.5 text-[11.5px] transition-colors",
                  active
                    ? "bg-white/15 font-medium text-white"
                    : "text-white/65 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 [&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-white hover:[&>button]:bg-white/20">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
