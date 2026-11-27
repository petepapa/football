import { MobileFrame } from "@/components/layout/MobileFrame";
import { LeaderScreen } from "@/mobile/LeaderScreen";
import { RefereeScreen } from "@/mobile/RefereeScreen";
import { RegistrationScreen } from "@/mobile/RegistrationScreen";

const registrationSteps = ["选孩子", "确认信息", "知情与保险", "提交完成"];

export function MobileFlowPage() {
  return (
    <div className="grid min-w-0 gap-9">
      <section className="min-w-0">
        <div className="mb-3 flex items-baseline gap-2.5">
          <h2 className="text-[15px] font-semibold">家长报名</h2>
          <span className="text-[11.5px] text-muted-foreground">微信群打开链接 · 无需登录 · 四步完成</span>
        </div>
        <div className="flex w-full min-w-0 gap-4 overflow-x-auto pb-2">
          {registrationSteps.map((step, i) => (
            <div key={step} className="shrink-0">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[9.5px] font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                {step}
              </div>
              <MobileFrame size="sm">
                <RegistrationScreen initialStep={i} interactive={false} />
              </MobileFrame>
            </div>
          ))}
        </div>
      </section>

      <section className="min-w-0">
        <div className="mb-3 flex items-baseline gap-2.5">
          <h2 className="text-[15px] font-semibold">领队与裁判</h2>
          <span className="text-[11.5px] text-muted-foreground">报名进度与赛前检录</span>
        </div>
        <div className="flex w-full min-w-0 gap-4 overflow-x-auto pb-2">
          <div className="shrink-0">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[9.5px] font-semibold">
                领
              </span>
              领队工作台
            </div>
            <MobileFrame size="sm">
              <LeaderScreen />
            </MobileFrame>
          </div>
          <div className="shrink-0">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[9.5px] font-semibold">
                裁
              </span>
              裁判检录
            </div>
            <MobileFrame size="sm">
              <RefereeScreen />
            </MobileFrame>
          </div>
        </div>
      </section>
    </div>
  );
}
