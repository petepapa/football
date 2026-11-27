import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const [dark, setDark] = React.useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* 忽略隐私模式下的写入失败 */
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={toggle}
      aria-label={dark ? "切换到浅色模式" : "切换到暗黑模式"}
      title={dark ? "切换到浅色模式" : "切换到暗黑模式"}
    >
      {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      <span className="hidden md:inline">{dark ? "浅色" : "深色"}</span>
    </Button>
  );
}
