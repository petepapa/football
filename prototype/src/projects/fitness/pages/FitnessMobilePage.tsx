import { Smartphone } from "lucide-react";
import "@/projects/master-platform/masterPlatform.css";

export function FitnessMobilePage() {
  return (
    <div className="mp-root min-h-[calc(100vh-44px)] px-6 py-8">
      <div className="mx-auto max-w-[1160px]">
        <div className="mp-card flex min-h-[420px] flex-col items-center justify-center border-dashed p-8 text-center">
          <div
            className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--mp-primary-soft)",
              color: "var(--mp-primary)",
            }}
          >
            <Smartphone className="h-5 w-5" />
          </div>
          <h1 className="text-[18px] font-semibold tracking-tight">体测联赛 · 移动端原型</h1>
          <p className="mt-1.5 text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
            内容待设计，等待后续补充移动端流程与页面
          </p>
        </div>
      </div>
    </div>
  );
}
