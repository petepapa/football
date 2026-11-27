import * as React from "react";
import { Check, ChevronLeft, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const steps = ["选孩子", "确认信息", "知情与保险", "提交"];

export function RegistrationScreen({
  initialStep = 0,
  interactive = true,
}: {
  initialStep?: number;
  interactive?: boolean;
}) {
  const [step, setStep] = React.useState(initialStep);
  React.useEffect(() => setStep(initialStep), [initialStep]);
  const [child, setChild] = React.useState("李明轩");
  const [agree, setAgree] = React.useState(true);
  const [insurance, setInsurance] = React.useState("existing");

  return (
    <div className="flex h-full flex-col bg-[#F6F8F7]">
      <div className="bg-gradient-to-br from-[#0F4F3C] to-[#1B7F62] px-5 pb-4 pt-9 text-white">
        <div className="text-[10.5px] opacity-75">汉峪小学 · 第四届校长杯</div>
        <div className="mt-0.5 text-[15px] font-semibold">四年级混合五人制 · 报名</div>
        <div className="mt-3 flex gap-1.5">
          {steps.map((s, i) => (
            <div
              key={s}
              className={cn("h-1 flex-1 rounded-full transition-colors", i <= step ? "bg-white" : "bg-white/25")}
            />
          ))}
        </div>
        <div className="mt-1.5 text-[10.5px] opacity-80">
          第 {step + 1} 步 / 共 4 步 · {steps[step]}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {step === 0 && (
          <div className="grid gap-2.5">
            <div className="text-[11px] text-muted-foreground">已定位到四（3）班，请选择您的孩子</div>
            {[
              { name: "李明轩", note: "上次已报名 · 点击直接确认" },
              { name: "李一诺", note: "同班 · 可一并报名" },
            ].map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setChild(c.name)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border bg-white px-3 py-2.5 text-left",
                  child === c.name && "border-[#12664F] ring-1 ring-[#12664F]"
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DCEFE6] text-[12px] font-semibold text-[#0F4F3C]">
                  {c.name.slice(0, 1)}
                </div>
                <div className="flex-1">
                  <div className="text-[13px] font-medium">{c.name}</div>
                  <div className="text-[10.5px] text-muted-foreground">{c.note}</div>
                </div>
                {child === c.name && <Check className="h-4 w-4 text-[#12664F]" />}
              </button>
            ))}
            <div className="rounded-lg bg-white px-3 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
              支持一次为多个孩子报名；提交后仍可在 11-22 前修改。
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-3">
            <div className="text-[11px] text-muted-foreground">已从档案带入，仅需确认</div>
            <div className="grid gap-2 rounded-xl border bg-white p-3 text-[12px]">
              {[
                ["学生", child],
                ["班级", "四（3）班"],
                ["监护人手机", "138****6721"],
                ["期望号码", "9"],
                ["期望位置", "前锋"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </div>
            <div className="rounded-lg bg-white px-3 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
              号码与位置可留空，由教练统一分配。
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-2.5">
            <div className="rounded-xl border bg-white p-3">
              <div className="mb-1.5 text-[11.5px] font-medium">① 参赛知情同意书</div>
              <div className="rounded-md bg-muted/60 px-2.5 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
                本人已了解本次赛事的时间安排、比赛规则与风险提示，确认孩子身体状况适合参加足球比赛……
              </div>
              <button
                type="button"
                onClick={() => setAgree((v) => !v)}
                className="mt-2 flex items-start gap-2 text-[11.5px]"
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 items-center justify-center rounded border",
                    agree ? "border-[#12664F] bg-[#12664F] text-white" : "border-border"
                  )}
                >
                  {agree && <Check className="h-3 w-3" />}
                </span>
                我已阅读并知晓知情同意书内容
              </button>
            </div>

            <div className="rounded-xl border bg-white p-3">
              <div className="mb-2 text-[11.5px] font-medium">② 保险</div>
              <div className="grid gap-1.5">
                <button
                  type="button"
                  onClick={() => setInsurance("existing")}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left",
                    insurance === "existing" && "border-[#12664F] bg-[#F1F8F4]"
                  )}
                >
                  <ShieldCheck className="h-4 w-4 text-[#12664F]" />
                  <span className="flex-1">
                    <span className="block text-[11.5px] font-medium">已投保（本学期）</span>
                    <span className="block text-[10px] text-muted-foreground">保单 P2026001 · 有效期至 2027-06-30</span>
                  </span>
                  {insurance === "existing" && <Check className="h-3.5 w-3.5 text-[#12664F]" />}
                </button>
                <button
                  type="button"
                  onClick={() => setInsurance("new")}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left",
                    insurance === "new" && "border-[#12664F] bg-[#F1F8F4]"
                  )}
                >
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  <span className="flex-1">
                    <span className="block text-[11.5px] font-medium">为本学期投保</span>
                    <span className="block text-[10px] text-muted-foreground">跳转保险公司页面购买</span>
                  </span>
                </button>
              </div>
              <div className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                保单到期日需覆盖赛事结束日（11-24 至 12-04）。
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border bg-white px-3 py-2.5 text-[11px]">
              <span className="mt-0.5 flex h-4 w-4 items-center justify-center rounded border border-[#12664F] bg-[#12664F] text-white">
                <Check className="h-3 w-3" />
              </span>
              <span className="leading-relaxed">
                我已阅读并同意《免责条款》，并知晓展示页将对学生姓名做脱敏处理
              </span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-3 pt-6">
            <div className="grid place-items-center gap-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F1F8F4] text-[#12664F]">
                <Check className="h-7 w-7" />
              </div>
              <div className="text-[15px] font-semibold">报名已提交</div>
              <div className="text-[11px] text-muted-foreground">等待赛事管理员审核，预计 1 个工作日内完成</div>
            </div>
            <div className="rounded-xl bg-white px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
              {child} · 四（3）班 · 四年级混合五人制
              <br />
              11-22 前可修改报名信息；审核通过后可在展示站查看名单。
            </div>
            <div className="grid gap-2">
              <Button variant="outline" size="sm">
                为另一位孩子报名
              </Button>
              <Button variant="outline" size="sm">
                转发给同班家长
              </Button>
            </div>
          </div>
        )}
      </div>

      {step < 3 && (
        <div className="border-t bg-white px-4 py-3">
          <div className="flex gap-2">
            {step > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                disabled={!interactive}
                onClick={() => setStep((s) => s - 1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                上一步
              </Button>
            )}
            <Button
              size="sm"
              className="flex-[2] bg-[#12664F] hover:bg-[#0F4F3C]"
              disabled={!interactive}
              onClick={() => setStep((s) => Math.min(3, s + 1))}
            >
              {step === 2 ? "提交报名" : "下一步"}
            </Button>
          </div>
          <div className="mt-1.5 text-center text-[10px] text-muted-foreground">全程约 1 分钟，无需注册</div>
        </div>
      )}
    </div>
  );
}
