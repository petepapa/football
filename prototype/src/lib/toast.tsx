import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "info" | "warning" | "error";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

let seq = 0;
let items: ToastItem[] = [];
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function push(message: string, variant: ToastVariant) {
  const id = ++seq;
  items = [...items.slice(-3), { id, message, variant }];
  notify();
  window.setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    notify();
  }, 3000);
}

export const toast = {
  success: (message: string) => push(message, "success"),
  info: (message: string) => push(message, "info"),
  warning: (message: string) => push(message, "warning"),
  error: (message: string) => push(message, "error"),
};

const iconMap: Record<ToastVariant, React.ElementType> = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: XCircle,
};

const styleMap: Record<ToastVariant, string> = {
  success: "border-emerald-200 bg-card text-foreground [&_.toast-icon]:text-emerald-600 dark:border-emerald-800/60",
  info: "border-border bg-card text-foreground [&_.toast-icon]:text-primary",
  warning: "border-amber-200 bg-card text-foreground [&_.toast-icon]:text-amber-600 dark:border-amber-800/60",
  error: "border-destructive/30 bg-card text-foreground [&_.toast-icon]:text-destructive",
};

export function Toaster() {
  const [, force] = React.useState(0);

  React.useEffect(() => {
    const fn = () => force((v) => v + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-[360px] flex-col gap-2"
    >
      {items.map((t) => {
        const Icon = iconMap[t.variant];
        return (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[12.5px] shadow-lg",
              styleMap[t.variant]
            )}
          >
            <Icon className="toast-icon mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              aria-label="关闭提示"
              onClick={() => {
                items = items.filter((x) => x.id !== t.id);
                notify();
              }}
              className="mt-0.5 text-muted-foreground/60 transition-colors hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
