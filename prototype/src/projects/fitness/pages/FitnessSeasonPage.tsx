import { CheckCircle2, Clock, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/lib/toast";
import {
  toggleDeliverableDone,
  toggleSeasonLevel,
  toggleSeasonMergeSportsMeet,
  useFitnessState,
} from "../store";

export function FitnessSeasonPage() {
  const { season } = useFitnessState();
  const doneHours = season.serviceDeliverables
    .filter((d) => d.done)
    .reduce((acc, d) => acc + d.hours, 0);
  const doneCount = season.serviceDeliverables.filter((d) => d.done).length;

  const levels: {
    key: keyof typeof season.enabledLevels;
    levelLabel: string;
    name: string;
    required: boolean;
    scope: string;
    purpose: string;
  }[] = [
    {
      key: "pre",
      levelLabel: "第一级",
      name: "预选赛（初赛）",
      required: true,
      scope: "全体学生（免测/缓测除外）",
      purpose: "完成《国标》全项基础数据采集 + 生成年级内班级基准排名",
    },
    {
      key: "challenge",
      levelLabel: "第二级",
      name: "班级挑战赛",
      required: false,
      scope: "自愿（年级 / 班级 / 薄弱项可选）",
      purpose: "间隔期训练后班级对班级挑战刷新成绩，产生进步榜与更优上报数据",
    },
    {
      key: "knockout",
      levelLabel: "第三级",
      name: "分层抽样淘汰赛",
      required: false,
      scope: "每班随机分层抽选 10 主力 + 6 替补",
      purpose: "每轮重新抽人换人，强化集体荣誉与竞技展示（不进入国标上报）",
    },
    {
      key: "districtAudit",
      levelLabel: "第四级",
      name: "区域质量抽测比对",
      required: false,
      scope: "教育局抽测校内样本",
      purpose: "只校验学校上报数据真实性与偏差率，不做校际竞赛排名",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="surface">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[15px]">学年赛季与校运会合并模式</CardTitle>
              <Badge variant="outline">{season.schoolStage}口径</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-[12.5px]">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground">主窗口（对齐国家体测上报）</div>
                <div className="mt-1 font-semibold">
                  {season.mainWindowStart} ~ {season.mainWindowEnd}
                </div>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground">延展期（薄弱项补强展示）</div>
                <div className="mt-1 font-semibold">
                  {season.extendWindowStart} ~ {season.extendWindowEnd}
                </div>
              </div>
            </div>

            <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/25 bg-primary/5 p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <Sparkles className="h-4 w-4 text-primary" />
                  与秋季校运会合并举办（开设「体测专区」）
                </div>
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  秋季体测与校运会、班级联赛叠加，开启后将抽样淘汰赛及部分集中测试并入校运会「体测专区」，减少教师重复劳动并降低专员工时 30%+（须分区管理、分批进场）。
                </p>
              </div>
              <Switch
                checked={season.mergeWithSportsMeet}
                onCheckedChange={(v) => {
                  toggleSeasonMergeSportsMeet(v);
                  toast.success(v ? "已开启校运会体测专区合并模式" : "已切换为独立集中测试模式");
                }}
              />
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="font-semibold">四级赛制开关配置</div>
              {levels.map((lv) => {
                const checked = season.enabledLevels[lv.key];
                return (
                  <div
                    key={lv.key}
                    className="flex items-start justify-between gap-3 rounded-xl border p-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge variant={lv.required ? "default" : "secondary"}>
                          {lv.levelLabel}
                        </Badge>
                        <span className="font-semibold">{lv.name}</span>
                        {lv.required && (
                          <span className="text-[10.5px] font-medium text-primary">全员必做</span>
                        )}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground">
                        参与面：{lv.scope} · {lv.purpose}
                      </div>
                    </div>
                    <Switch
                      checked={checked}
                      disabled={lv.required}
                      onCheckedChange={() => toggleSeasonLevel(lv.key)}
                    />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 赛事专员 27h 学期服务包 */}
        <Card className="surface">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[15px]">赛事专员学期服务包（约 27h/校）</CardTitle>
              <Badge variant="secondary">
                {doneCount} / {season.serviceDeliverables.length} 项
              </Badge>
            </div>
            <p className="text-[11.5px] text-muted-foreground">
              定位：替学校把体测联赛办起来，而非仅培训老师。负责人：{season.commissionerName}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5 rounded-xl border bg-muted/30 p-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  已投入工时进度
                </span>
                <span className="font-semibold text-primary">
                  {doneHours} / {season.totalHoursBudget} 小时
                </span>
              </div>
              <Progress value={(doneHours / season.totalHoursBudget) * 100} className="h-2" />
            </div>

            <div className="space-y-2">
              {season.serviceDeliverables.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/40"
                >
                  <Checkbox
                    checked={item.done}
                    onCheckedChange={() => toggleDeliverableDone(item.id)}
                    className="mt-0.5"
                  />
                  <div className="flex-1 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className={item.done ? "font-medium" : "text-muted-foreground"}>
                        {item.title}
                      </span>
                      {item.done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">{item.timing}</div>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-emerald-50/70 p-3 text-[11px] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                分工边界：专员主责方案定制、系统配置、名单核对、首场支持、榜单与报告；学校主责组织测试、每班引导教师及最终成绩签字确认。
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
