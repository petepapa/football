import { BookOpen, CalendarDays, HeartHandshake, MapPin, ShieldCheck } from "lucide-react";
import huoliLogo from "@/assets/huoli-logo.svg";
import { competition, season } from "@/lib/data";
import {
  formatBlackoutRange,
  usePrototypeState,
  type TieBreakerKey,
} from "@/lib/prototypeStore";
import { usePortalContext } from "../portalUtils";

const TIE_LABELS: Record<TieBreakerKey, string> = {
  head_to_head: "相互战绩",
  goal_diff: "净胜球",
  goals_for: "总进球",
  fair_play: "红黄牌积分",
  draw: "抽签",
};

export function PortalRulesPage() {
  const { sportConfig } = usePortalContext();
  const { disciplines, venues, timeSlots, regularWeekdays, blackouts } = usePrototypeState();
  const sampleRules = disciplines[0]?.rules;

  return (
    <div className="space-y-6">
      {/* 官方总纲卡 */}
      <div className="bp-card overflow-hidden">
        <div className="flex items-center gap-3.5 border-b border-[var(--bp-line)] bg-[#F8FCFA] px-5 py-4">
          <img
            src={huoliLogo}
            alt="全国健康活力大赛"
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div>
            <h1 className="text-[16px] font-extrabold text-[#0F172A]">
              {season.school} · {season.name}竞赛规程
            </h1>
            <div className="mt-0.5 text-[12px] font-medium text-[#64748B]">
              全国健康活力大赛 · {sportConfig.projectName} · {season.term}（{season.start} 至 {season.end}）
            </div>
          </div>
        </div>

        {sampleRules && (
          <div className="grid gap-3.5 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                k: "单场竞赛时长",
                v: `${sampleRules.matchDuration.periods} 节 × ${sampleRules.matchDuration.periodMinutes} 分钟`,
                sub: `中场休息 ${sampleRules.matchDuration.breakMinutes} 分钟 · 最少 ${sampleRules.minStartPlayers} 人开赛`,
              },
              {
                k: "循环赛积分制",
                v: `胜 ${sampleRules.pointsRule.win} · 平 ${sampleRules.pointsRule.draw} · 负 ${sampleRules.pointsRule.loss}`,
                sub: "弃权判负比分 3:0",
              },
              {
                k: "淘汰赛平局决胜",
                v: `直接点球 ${sampleRules.knockoutTieRule.penaltyRounds} 轮`,
                sub: "若仍平局进入一球制胜突然死亡",
              },
              {
                k: "红黄牌停赛制度",
                v: `累计 ${sampleRules.suspensionRule.yellowCardThreshold} 黄停 ${sampleRules.suspensionRule.yellowBanMatches} 场`,
                sub: `直红停 ${sampleRules.suspensionRule.redBanMatches} 场 · ${sampleRules.suspensionRule.resetYellowAcrossStage ? "跨阶段黄牌清零" : "跨阶段累计"}`,
              },
            ].map((item) => (
              <div
                key={item.k}
                className="rounded-2xl border border-[var(--bp-line)] bg-[#F8FCFA] p-4"
              >
                <div className="text-[11px] font-bold text-[#047857]">{item.k}</div>
                <div className="mt-1 text-[16px] font-black text-[#0F172A]">{item.v}</div>
                <div className="mt-1 text-[11.5px] text-[#64748B]">{item.sub}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 各组别竞赛参数表 */}
      <div className="bp-table-wrap">
        <div className="flex items-center gap-2 border-b border-[var(--bp-line)] px-5 py-4">
          <BookOpen className="h-4 w-4 text-[#009944]" />
          <h2 className="text-[15.5px] font-extrabold text-[#0F172A]">各组别竞赛规则参数</h2>
        </div>
        <table className="bp-table">
          <thead>
            <tr>
              <th>组别名称</th>
              <th>赛制串联</th>
              <th>比赛时长</th>
              <th>开赛人数</th>
              <th>积分与破平</th>
              <th>停赛规则</th>
            </tr>
          </thead>
          <tbody>
            {disciplines.map((d) => {
              const r = d.rules;
              return (
                <tr key={d.id}>
                  <td className="font-extrabold text-[#0F172A]">{d.name}</td>
                  <td className="text-[12.5px] text-[#475569]">{d.stages}</td>
                  <td className="text-[12.5px]">
                    <span className="font-bold">
                      {r.matchDuration.periods} 节 × {r.matchDuration.periodMinutes} 分钟
                    </span>
                    <div className="text-[11px] text-[#64748B]">
                      休 {r.matchDuration.breakMinutes} 分钟
                    </div>
                  </td>
                  <td className="text-[12.5px] font-semibold">不少于 {r.minStartPlayers} 人</td>
                  <td className="text-[12px]">
                    <div className="font-bold">
                      胜 {r.pointsRule.win} / 平 {r.pointsRule.draw} / 负 {r.pointsRule.loss}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#64748B]">
                      淘汰打平：点球 {r.knockoutTieRule.penaltyRounds} 轮
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-[#64748B]">
                      同分：{r.tieBreakers.map((k) => TIE_LABELS[k]).join(" › ")}
                    </div>
                  </td>
                  <td className="text-[12px]">
                    <span className="font-semibold">
                      {r.suspensionRule.yellowCardThreshold} 黄停{" "}
                      {r.suspensionRule.yellowBanMatches} 场 · 红牌停{" "}
                      {r.suspensionRule.redBanMatches} 场
                    </span>
                    <div className="text-[11px] text-[#64748B]">
                      {r.suspensionRule.resetYellowAcrossStage ? "跨阶段黄牌清零" : "黄牌跨阶段累计"}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 场地时段 + 家长观赛指南 */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="bp-card space-y-4 p-5">
          <div className="flex items-center gap-2 border-b border-[var(--bp-line)] pb-3">
            <MapPin className="h-4 w-4 text-[#0284C7]" />
            <h3 className="text-[15.5px] font-extrabold text-[#0F172A]">比赛场地与开球时段</h3>
          </div>

          <div className="space-y-2">
            <div className="text-[12px] font-bold text-[#64748B]">
              校园比赛场地（{competition.period}）
            </div>
            {venues.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] px-3.5 py-2.5 text-[13px]"
              >
                <div>
                  <span className="font-extrabold text-[#0F172A]">{v.name}</span>
                  {v.note && <span className="ml-2 text-[11.5px] text-[#64748B]">{v.note}</span>}
                </div>
                <span className="bp-tag bp-tag-live">{v.supportedFormats.join(" / ")}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="text-[12px] font-bold text-[#64748B]">
              常规比赛日：{regularWeekdays.join("、")}
            </div>
            {timeSlots.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] px-3.5 py-2.5 text-[13px]"
              >
                <span className="font-bold text-[#0F172A]">{slot.name}</span>
                <span className="font-mono text-[13px] font-black text-[#047857]">
                  {slot.startTime} – {slot.endTime}
                </span>
              </div>
            ))}
          </div>

          {blackouts.length > 0 && (
            <div className="border-t border-[var(--bp-line)] pt-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold text-[#64748B]">
                <CalendarDays className="h-3.5 w-3.5" />
                特殊停赛日提示
              </div>
              {blackouts.map((b) => (
                <div key={b.id} className="text-[12.5px] text-[#475569]">
                  • {formatBlackoutRange(b)}：{b.reason}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bp-card space-y-3.5 p-5">
          <div className="flex items-center gap-2 border-b border-[var(--bp-line)] pb-3">
            <HeartHandshake className="h-4 w-4 text-[#009944]" />
            <h3 className="text-[15.5px] font-extrabold text-[#0F172A]">家长观赛与安全文明公约</h3>
          </div>

          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5">
            <div className="text-[13px] font-extrabold text-[#047857]">
              1. 赛前 10 分钟检录与护具要求
            </div>
            <div className="mt-1 text-[12px] leading-relaxed text-[#334155]">
              请提醒参赛学生穿合脚碎钉或平底运动鞋、佩戴护腿板并自备饮用水，提前 10 分钟至对应场地领队处检录。
            </div>
          </div>

          <div className="rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] p-3.5">
            <div className="text-[13px] font-extrabold text-[#0F172A]">
              2. 文明观赛，尊重裁判与对手
            </div>
            <div className="mt-1 text-[12px] leading-relaxed text-[#475569]">
              请在警戒线外文明助威，不向场地内抛掷杂物或干扰执裁，用积极正面的方式陪伴孩子感受校园足球魅力。
            </div>
          </div>

          <div className="rounded-xl border border-[var(--bp-line)] bg-[#F8FCFA] p-3.5">
            <div className="text-[13px] font-extrabold text-[#0F172A]">
              3. 雨雪天气顺延通知
            </div>
            <div className="mt-1 text-[12px] leading-relaxed text-[#475569]">
              如遇大雨、大风等恶劣天气，学校将按比赛日顺延赛程，并同步更新本专题页「赛程赛果」与家长群通知。
            </div>
          </div>

          <div className="flex items-start gap-2 pt-1 text-[11.5px] text-[#64748B]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#009944]" />
            <span>
              隐私保护：本专题页自动对学生姓名做脱敏处理，不展示学号、家庭联系方式与保险单号。
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
