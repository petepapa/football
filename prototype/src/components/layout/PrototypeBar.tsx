import { useLocation, useNavigate } from "react-router-dom";
import { FileText, Monitor, Smartphone } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/utils";

const tabs = [
  {
    label: "PC 端",
    path: "/dashboard",
    icon: Monitor,
    match: (p: string) => !p.startsWith("/docs") && !p.startsWith("/mobile"),
  },
  {
    label: "移动端（原型）",
    path: "/mobile",
    icon: Smartphone,
    match: (p: string) => p.startsWith("/mobile"),
  },
  { label: "开发文档", path: "/docs", icon: FileText, match: (p: string) => p.startsWith("/docs") },
];

export function PrototypeBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <div className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1F19] text-white">
      <div className="flex h-11 items-center gap-4 px-6">
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[12.5px] font-semibold">校园足球赛事平台</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/70">全周期原型 v0.2</span>
        </div>

        <div className="h-5 w-px bg-white/15" />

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
                  "flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11.5px] transition-colors",
                  active ? "bg-white/15 font-medium text-white" : "text-white/60 hover:bg-white/10 hover:text-white"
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
    </div>
  );
}
