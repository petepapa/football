import * as React from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DateTimePickerProps {
  value: string; // YYYY-MM-DD HH:mm 或空串
  onChange: (next: string) => void;
  placeholder?: string;
  defaultTime?: string; // 默认 HH:mm，如 "00:00" 或 "23:59"
  ariaLabel?: string;
  className?: string;
}

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseDateTime(
  val: string,
  fallbackTime: string
): { year: number; month: number; day: number; hour: number; minute: number; hasValue: boolean } {
  const m = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?/);
  if (m) {
    const [fh, fm] = fallbackTime.split(":").map(Number);
    return {
      year: Number(m[1]),
      month: Number(m[2]),
      day: Number(m[3]),
      hour: m[4] !== undefined ? Number(m[4]) : fh || 0,
      minute: m[5] !== undefined ? Number(m[5]) : fm || 0,
      hasValue: true,
    };
  }
  const now = new Date();
  const [fh, fm] = fallbackTime.split(":").map(Number);
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: fh || 0,
    minute: fm || 0,
    hasValue: false,
  };
}

function formatDateTime(y: number, m: number, d: number, hh: number, mm: number): string {
  return `${y}-${pad2(m)}-${pad2(d)} ${pad2(hh)}:${pad2(mm)}`;
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "选择日期与时间",
  defaultTime = "00:00",
  ariaLabel,
  className,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const parsed = React.useMemo(() => parseDateTime(value, defaultTime), [value, defaultTime]);
  const [viewYear, setViewYear] = React.useState(parsed.year);
  const [viewMonth, setViewMonth] = React.useState(parsed.month);
  const [selDate, setSelDate] = React.useState<{ y: number; m: number; d: number }>(() => ({
    y: parsed.year,
    m: parsed.month,
    d: parsed.day,
  }));
  const [selHour, setSelHour] = React.useState(parsed.hour);
  const [selMinute, setSelMinute] = React.useState(parsed.minute);

  // 打开弹窗时同步外部值
  React.useEffect(() => {
    if (!open) return;
    const p = parseDateTime(value, defaultTime);
    setViewYear(p.year);
    setViewMonth(p.month);
    setSelDate({ y: p.year, m: p.month, d: p.day });
    setSelHour(p.hour);
    setSelMinute(p.minute);
  }, [open, value, defaultTime]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const calendarCells = React.useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth - 1, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // 周一为第0列
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth - 1, 0).getDate();

    const cells: { y: number; m: number; d: number; inMonth: boolean }[] = [];

    for (let i = startOffset - 1; i >= 0; i -= 1) {
      const m = viewMonth === 1 ? 12 : viewMonth - 1;
      const y = viewMonth === 1 ? viewYear - 1 : viewYear;
      cells.push({ y, m, d: prevMonthDays - i, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ y: viewYear, m: viewMonth, d, inMonth: true });
    }
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d += 1) {
      const m = viewMonth === 12 ? 1 : viewMonth + 1;
      const y = viewMonth === 12 ? viewYear + 1 : viewYear;
      cells.push({ y, m, d, inMonth: false });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const stepMonth = (delta: number) => {
    let nm = viewMonth + delta;
    let ny = viewYear;
    if (nm < 1) {
      nm = 12;
      ny -= 1;
    } else if (nm > 12) {
      nm = 1;
      ny += 1;
    }
    setViewYear(ny);
    setViewMonth(nm);
  };

  const commit = (y: number, m: number, d: number, hh: number, mm: number, closeAfter = true) => {
    onChange(formatDateTime(y, m, d, hh, mm));
    if (closeAfter) setOpen(false);
  };

  const applyToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const hh = now.getHours();
    const mm = now.getMinutes();
    setViewYear(y);
    setViewMonth(m);
    setSelDate({ y, m, d });
    setSelHour(hh);
    setSelMinute(mm);
    commit(y, m, d, hh, mm, true);
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <div
        onClick={() => setOpen((v) => !v)}
        role="button"
        tabIndex={0}
        aria-label={ariaLabel || placeholder}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((v) => !v);
          }
        }}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-[13px] transition-colors"
        style={{
          backgroundColor: "var(--mp-card-bg)",
          borderColor: open ? "var(--mp-primary)" : "var(--mp-border-strong)",
          color: value ? "var(--mp-text)" : "var(--mp-text-muted)",
        }}
      >
        <span className="inline-flex min-w-0 items-center gap-2 truncate font-mono text-[12.5px]">
          <Calendar className="h-3.5 w-3.5 shrink-0 opacity-70" />
          <span className="truncate">{value || placeholder}</span>
        </span>
        {value && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            className="rounded p-0.5 opacity-55 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
            aria-label="清空时间"
            title="清空时间"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div
          className="mp-card absolute left-0 top-[calc(100%+6px)] z-50 w-[308px] p-3"
          style={{
            backgroundColor: "var(--mp-card-bg)",
            boxShadow: "var(--mp-shadow-md)",
          }}
        >
          {/* 年月导航 */}
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewYear((y) => y - 1)}
                className="rounded px-1.5 py-1 text-[11px] hover:bg-black/5 dark:hover:bg-white/10"
                title="上一年"
              >
                «
              </button>
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"
                title="上一月"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>

            <span className="text-[13px] font-semibold">
              {viewYear} 年 {viewMonth} 月
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepMonth(1)}
                className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"
                title="下一月"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                className="rounded px-1.5 py-1 text-[11px] hover:bg-black/5 dark:hover:bg-white/10"
                title="下一年"
              >
                »
              </button>
            </div>
          </div>

          {/* 星期头 */}
          <div
            className="grid grid-cols-7 text-center text-[11px]"
            style={{ color: "var(--mp-text-muted)" }}
          >
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          {/* 日期网格 */}
          <div className="grid grid-cols-7 gap-0.5 text-center text-[12px]">
            {calendarCells.map((cell, idx) => {
              const isSelected =
                cell.y === selDate.y && cell.m === selDate.m && cell.d === selDate.d;
              return (
                <button
                  key={`${cell.y}-${cell.m}-${cell.d}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelDate({ y: cell.y, m: cell.m, d: cell.d });
                    setViewYear(cell.y);
                    setViewMonth(cell.m);
                  }}
                  className={cn(
                    "h-8 rounded-md font-mono text-[12px] transition-colors",
                    isSelected
                      ? "bg-[var(--mp-primary)] font-semibold text-white dark:text-slate-950"
                      : "hover:bg-black/5 dark:hover:bg-white/10"
                  )}
                  style={
                    isSelected
                      ? undefined
                      : {
                          color: cell.inMonth ? "var(--mp-text)" : "var(--mp-text-muted)",
                          opacity: cell.inMonth ? 1 : 0.45,
                        }
                  }
                >
                  {cell.d}
                </button>
              );
            })}
          </div>

          {/* 时分选择 & 快捷时段 */}
          <div
            className="mt-2.5 space-y-2 border-t pt-2.5"
            style={{ borderColor: "var(--mp-border)" }}
          >
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span
                className="inline-flex items-center gap-1"
                style={{ color: "var(--mp-text-secondary)" }}
              >
                <Clock className="h-3.5 w-3.5" />
                时间
              </span>
              <div className="flex items-center gap-1">
                <select
                  value={selHour}
                  onChange={(e) => setSelHour(Number(e.target.value))}
                  className="rounded border px-1.5 py-1 font-mono text-[12px]"
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderColor: "var(--mp-border-strong)",
                    color: "var(--mp-text)",
                  }}
                  aria-label="选择小时"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {pad2(h)} 时
                    </option>
                  ))}
                </select>
                <span>:</span>
                <select
                  value={selMinute}
                  onChange={(e) => setSelMinute(Number(e.target.value))}
                  className="rounded border px-1.5 py-1 font-mono text-[12px]"
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderColor: "var(--mp-border-strong)",
                    color: "var(--mp-text)",
                  }}
                  aria-label="选择分钟"
                >
                  {Array.from({ length: 60 }, (_, m) => (
                    <option key={m} value={m}>
                      {pad2(m)} 分
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1 text-[11px]">
              <div className="flex items-center gap-1">
                {[
                  { label: "00:00", h: 0, m: 0 },
                  { label: "08:00", h: 8, m: 0 },
                  { label: "23:59", h: 23, m: 59 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSelHour(preset.h);
                      setSelMinute(preset.m);
                    }}
                    className="rounded border px-1.5 py-0.5 font-mono"
                    style={{
                      backgroundColor: "var(--mp-card-subtle)",
                      borderColor: "var(--mp-border)",
                      color: "var(--mp-text-secondary)",
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={applyToday}
                className="font-medium hover:underline"
                style={{ color: "var(--mp-primary)" }}
              >
                此刻
              </button>
            </div>
          </div>

          {/* 底部确认 */}
          <div
            className="mt-2.5 flex items-center justify-between border-t pt-2.5"
            style={{ borderColor: "var(--mp-border)" }}
          >
            <span className="font-mono text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
              {formatDateTime(selDate.y, selDate.m, selDate.d, selHour, selMinute)}
            </span>
            <button
              type="button"
              onClick={() => commit(selDate.y, selDate.m, selDate.d, selHour, selMinute, true)}
              className="mp-btn-primary px-3 py-1 text-[12px] font-medium"
            >
              确定
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
