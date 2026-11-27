import * as React from "react";
import { cn } from "@/lib/utils";

export function MobileFrame({
  children,
  className,
  size = "md",
}: {
  children: React.ReactNode;
  className?: string;
  size?: "md" | "sm";
}) {
  return (
    <div
      className={cn("phone-shell", size === "sm" && "phone-shell-sm", className)}
    >
      <div className="phone-notch" />
      <div className="phone-screen">{children}</div>
    </div>
  );
}
