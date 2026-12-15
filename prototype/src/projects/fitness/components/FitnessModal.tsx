import * as React from "react";

interface FitnessModalProps {
  open: boolean;
  onClose: () => void;
  maxWidthClass?: string;
  /** 嵌套子弹窗时可设 higher zIndex，且只有最顶层弹窗响应 Escape */
  zIndexClass?: string;
  disableEscape?: boolean;
  children: React.ReactNode;
}

/**
 * 统一弹窗容器：支持点击空白遮罩关闭 + 按 ESC 关闭
 */
export function FitnessModal({
  open,
  onClose,
  maxWidthClass = "max-w-[640px]",
  zIndexClass = "z-50",
  disableEscape = false,
  children,
}: FitnessModalProps) {
  React.useEffect(() => {
    if (!open || disableEscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, disableEscape, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`mp-card flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden`}
        style={{ boxShadow: "var(--mp-shadow-md)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
