import * as React from "react";
import { Moon, Sun } from "lucide-react";

/** 独立的暗黑模式切换按钮，兼容测试系统风格顶栏（同步读写 html.dark 与 localStorage.theme） */
export function MasterThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = React.useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  React.useEffect(() => {
    const sync = () => {
      setDark(document.documentElement.classList.contains("dark"));
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* 忽略隐私模式写入限制 */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "切换到浅色模式" : "切换到暗黑模式"}
      title={dark ? "切换到浅色模式" : "切换到暗黑模式"}
      className={`mp-header-btn inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium ${className}`}
    >
      {dark ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5" />}
      <span>{dark ? "浅色模式" : "暗黑模式"}</span>
    </button>
  );
}
