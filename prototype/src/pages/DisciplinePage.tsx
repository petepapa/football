import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowUp, Check, Save } from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { publishStats } from "@/lib/data";
import {
  defaultMinPlayersForFormat,
  updateDiscipline,
  usePrototypeState,
  type DisciplineRules,
  type TieBreakerKey,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";

const allGrades = ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级"];

const statusLabel: Record<string, { label: string; variant: "success" | "warning" | "info" | "muted" }> = {
  ready: { label: "可生成秩序册", variant: "success" },
  reviewing: { label: "名单审核中", variant: "warning" },
  registering: { label: "报名进行中", variant: "info" },
  draft: { label: "草稿", variant: "muted" },
};

const tieBreakerLabels: Record<TieBreakerKey, string> = {
  head_to_head: "相互战绩",
  goal_diff: "净胜球",
  goals_for: "总进球",
  fair_play: "红黄牌",
  draw: "抽签",
};

function parsePositiveInt(val: string, fallback: number, min = 0) {
  const n = Number(val);
  if (val.trim() === "" || Number.isNaN(n)) return fallback;
  return Math.max(min, Math.floor(n));
}

export function DisciplinePage() {
  const navigate = useNavigate();
  const { disciplineId = "d2" } = useParams();
  const { disciplines, entries } = usePrototypeState();

  const current = disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];
  const currentIndex = Math.max(0, disciplines.findIndex((d) => d.id === current.id));
  const dEntries = entries.filter((e) => e.disciplineId === current.id);
  const dLocked = dEntries.filter((e) => e.rosterStatus === "locked").length;
  const gradeStat = publishStats.byGrade[currentIndex];
  const submitted = gradeStat
    ? Math.max(gradeStat.submitted, dLocked)
    : dEntries.filter((e) => e.rosterStatus !== "pending").length;

  const [grades, setGrades] = React.useState<string[]>(current.grades);
  const [gender, setGender] = React.useState<"男子" | "女子" | "混合">(current.gender);
  const [format, setFormat] = React.useState(current.format);
  const [allowMulti, setAllowMulti] = React.useState(Boolean(current.allowMulti));
  const [name, setName] = React.useState(current.name);
  const [minTeams, setMinTeams] = React.useState(String(current.minTeams ?? 4));
  const [maxTeams, setMaxTeams] = React.useState(String(current.maxTeams ?? 12));
  const [rules, setRules] = React.useState<DisciplineRules>(current.rules);

  React.useEffect(() => {
    setGrades(current.grades);
    setGender(current.gender);
    setFormat(current.format);
    setAllowMulti(Boolean(current.allowMulti));
    setName(current.name);
    setMinTeams(String(current.minTeams ?? 4));
    setMaxTeams(String(current.maxTeams ?? 12));
    setRules(current.rules);
  }, [current.id]);

  const toggleGrade = (g: string) => {
    setGrades((prev) => {
      const next = prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g];
      const ordered = allGrades.filter((x) => next.includes(x));
      const gradeText = ordered.length ? `${ordered.map((x) => x.replace("年级", "")).join("、")}年级` : "未选年级";
      setName(`${gradeText}${gender}${format}`);
      return ordered;
    });
  };

  const handleGenderChange = (next: "男子" | "女子" | "混合") => {
    setGender(next);
    const gradeText = grades.length ? `${grades.map((x) => x.replace("年级", "")).join("、")}年级` : "未选年级";
    setName(`${gradeText}${next}${format}`);
  };

  const handleFormatChange = (next: string) => {
    setFormat(next);
    const gradeText = grades.length ? `${grades.map((x) => x.replace("年级", "")).join("、")}年级` : "未选年级";
    setName(`${gradeText}${gender}${next}`);
    setRules((prev) => ({
      ...prev,
      minStartPlayers: defaultMinPlayersForFormat(next),
      knockoutTieRule: {
        ...prev.knockoutTieRule,
        penaltyRounds: next === "五人制" ? 3 : 5,
      },
    }));
  };

  const moveTieBreaker = (index: number, dir: -1 | 1) => {
    setRules((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.tieBreakers.length) return prev;
      const next = [...prev.tieBreakers];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, tieBreakers: next };
    });
  };

  const saveConfig = (nextPath?: string) => {
    if (grades.length === 0) {
      toast.warning("请至少选择一个适用年级");
      return;
    }
    updateDiscipline(current.id, {
      name: name.trim() || current.name,
      grades,
      gender,
      format,
      allowMulti,
      minTeams: minTeams.trim() ? Number(minTeams) : undefined,
      maxTeams: maxTeams.trim() ? Number(maxTeams) : undefined,
      rules,
    });
    toast.success(`已保存「${name.trim() || current.name}」参数化配置`);
    if (nextPath) navigate(nextPath);
  };

  const st = statusLabel[current.status] ?? statusLabel.draft;
  const totalMatchMinutes =
    rules.matchDuration.periods * rules.matchDuration.periodMinutes +
    Math.max(0, rules.matchDuration.periods - 1) * rules.matchDuration.breakMinutes;

  return (
    <div className="grid gap-5">
      <DisciplineSwitcher
        value={current.id}
        onChange={(id) => navigate(`/discipline/${id}`)}
        hint="每个设项独立配置年级、人制与结构化竞赛规则，供编排、排期与执裁直接调用"
        badgeFor={(id) => {
          const d = disciplines.find((x) => x.id === id);
          if (!d) return undefined;
          const cnt = entries.filter((e) => e.disciplineId === id).length;
          return {
            text: `${cnt} 队`,
            tone: d.status === "ready" ? "success" : cnt > 0 ? "warning" : "muted",
          };
        }}
        rightExtra={
          <>
            <Button size="sm" variant="outline" onClick={() => navigate("/competitions")}>
              返回设项列表
            </Button>
            <Button size="sm" onClick={() => saveConfig()}>
              <Save className="h-3.5 w-3.5" />
              保存配置
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-5">
          {/* 1. 基本信息 */}
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle>基本信息</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-1.5">
                <Label>适用年级（可多选）</Label>
                <div className="flex flex-wrap gap-1.5">
                  {allGrades.map((g) => {
                    const active = grades.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGrade(g)}
                        className={cn(
                          "flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[12px] transition-colors",
                          active
                            ? "border-primary bg-primary/10 font-medium text-primary"
                            : "hover:border-primary/50 hover:bg-muted"
                        )}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {g}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  勾选多个年级即为跨年级设项，参赛队可从这些年级的班级中登记。
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>性别</Label>
                  <Select
                    value={gender}
                    onChange={(e) => handleGenderChange(e.target.value as "男子" | "女子" | "混合")}
                  >
                    <option value="男子">男子</option>
                    <option value="女子">女子</option>
                    <option value="混合">混合</option>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>比赛形式</Label>
                  <Select value={format} onChange={(e) => handleFormatChange(e.target.value)}>
                    <option>五人制</option>
                    <option>七人制</option>
                    <option>八人制</option>
                    <option>十一人制</option>
                  </Select>
                </div>
              </div>

              <div className="grid gap-1.5">
                <Label>设项名称</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
                <p className="text-[11px] text-muted-foreground">由年级、性别、人制自动生成，可手动修改。</p>
              </div>
            </CardContent>
          </Card>

          {/* 2. 报名与参赛 */}
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle>报名与参赛</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>报名开始</Label>
                  <Input defaultValue="2026-11-16 08:00" />
                </div>
                <div className="grid gap-1.5">
                  <Label>报名截止</Label>
                  <Input defaultValue="2026-11-22 20:00" />
                </div>
                <div className="grid gap-1.5">
                  <Label>单队人数下限</Label>
                  <Input inputMode="numeric" defaultValue="6" />
                </div>
                <div className="grid gap-1.5">
                  <Label>单队人数上限</Label>
                  <Input inputMode="numeric" defaultValue="12" />
                </div>
                <div className="grid gap-1.5">
                  <Label>参赛队数下限（选填）</Label>
                  <Input
                    inputMode="numeric"
                    value={minTeams}
                    onChange={(e) => setMinTeams(e.target.value.replace(/[^\d]/g, ""))}
                    placeholder="如：4"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>参赛队数上限（选填）</Label>
                  <Input
                    inputMode="numeric"
                    value={maxTeams}
                    onChange={(e) => setMaxTeams(e.target.value.replace(/[^\d]/g, ""))}
                    placeholder="如：12"
                  />
                </div>
              </div>

              <div className="flex items-start justify-between rounded-lg border px-3.5 py-3">
                <div>
                  <div className="text-[12.5px] font-medium">允许多队</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    开启后在「参赛球队」页可为同一班级添加 B 队 / C 队，队标自动递增。默认关闭。
                  </div>
                </div>
                <Switch
                  checked={allowMulti}
                  onCheckedChange={(checked) => {
                    setAllowMulti(checked);
                    updateDiscipline(current.id, { allowMulti: checked });
                    toast.info(checked ? "已开启一班多队，可在参赛球队页为班级加队" : "已关闭一班多队");
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* 3. 竞赛规则（按赛制分三区 + 全参数化） */}
          <Card className="surface">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>竞赛规则</CardTitle>
                <span className="text-[11px] text-muted-foreground">
                  按赛制分区配置，各阶段自动按自身赛制取用对应参数
                </span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-6">
              {/* 3.1 通用规则 */}
              <div className="grid gap-4 rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold">通用规则</span>
                  <Badge variant="muted">所有赛制生效</Badge>
                </div>

                <div className="grid gap-2">
                  <Label>单场时长</Label>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        min={1}
                        max={4}
                        value={rules.matchDuration.periods}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            matchDuration: {
                              ...prev.matchDuration,
                              periods: parsePositiveInt(e.target.value, prev.matchDuration.periods, 1),
                            },
                          }))
                        }
                      />
                      <span className="shrink-0 text-[12px] text-muted-foreground">节</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        min={5}
                        max={60}
                        value={rules.matchDuration.periodMinutes}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            matchDuration: {
                              ...prev.matchDuration,
                              periodMinutes: parsePositiveInt(e.target.value, prev.matchDuration.periodMinutes, 1),
                            },
                          }))
                        }
                      />
                      <span className="shrink-0 text-[12px] text-muted-foreground">分钟/节</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={30}
                        value={rules.matchDuration.breakMinutes}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            matchDuration: {
                              ...prev.matchDuration,
                              breakMinutes: parsePositiveInt(e.target.value, prev.matchDuration.breakMinutes, 0),
                            },
                          }))
                        }
                      />
                      <span className="shrink-0 text-[12px] text-muted-foreground">分钟休息</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    预计单场总耗时 {totalMatchMinutes} 分钟，自动排期将据此校验开放时段是否容纳。
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1.5">
                    <Label>最低开赛人数</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={1}
                        max={11}
                        value={rules.minStartPlayers}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            minStartPlayers: parsePositiveInt(e.target.value, prev.minStartPlayers, 1),
                          }))
                        }
                      />
                      <span className="shrink-0 text-[12px] text-muted-foreground">人</span>
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">
                      随人制自动带默认值（当前 {format} 默认 {defaultMinPlayersForFormat(format)} 人），可微调。
                    </p>
                  </div>

                  <div className="grid gap-1.5">
                    <Label>弃权判罚比分（负方 : 胜方）</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        value={rules.forfeitRule.loserScore}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            forfeitRule: {
                              ...prev.forfeitRule,
                              loserScore: parsePositiveInt(e.target.value, prev.forfeitRule.loserScore, 0),
                            },
                          }))
                        }
                        className="text-center"
                      />
                      <span className="text-[12px] font-medium text-muted-foreground">:</span>
                      <Input
                        type="number"
                        min={1}
                        value={rules.forfeitRule.winnerScore}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            forfeitRule: {
                              ...prev.forfeitRule,
                              winnerScore: parsePositiveInt(e.target.value, prev.forfeitRule.winnerScore, 1),
                            },
                          }))
                        }
                        className="text-center"
                      />
                    </div>
                    <label className="mt-0.5 flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-primary"
                        checked={rules.forfeitRule.keepLargerActual}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            forfeitRule: { ...prev.forfeitRule, keepLargerActual: e.target.checked },
                          }))
                        }
                      />
                      实际分差更大时以实际比分为准
                    </label>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label>停赛规则</Label>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 text-[11.5px] text-muted-foreground">累计</span>
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        value={rules.suspensionRule.yellowCardThreshold}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            suspensionRule: {
                              ...prev.suspensionRule,
                              yellowCardThreshold: parsePositiveInt(
                                e.target.value,
                                prev.suspensionRule.yellowCardThreshold,
                                1
                              ),
                            },
                          }))
                        }
                        className="text-center"
                      />
                      <span className="shrink-0 text-[11.5px] text-muted-foreground">黄</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 text-[11.5px] text-muted-foreground">停</span>
                      <Input
                        type="number"
                        min={0}
                        max={5}
                        value={rules.suspensionRule.yellowBanMatches}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            suspensionRule: {
                              ...prev.suspensionRule,
                              yellowBanMatches: parsePositiveInt(
                                e.target.value,
                                prev.suspensionRule.yellowBanMatches,
                                0
                              ),
                            },
                          }))
                        }
                        className="text-center"
                      />
                      <span className="shrink-0 text-[11.5px] text-muted-foreground">场</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 text-[11.5px] text-muted-foreground">红牌停</span>
                      <Input
                        type="number"
                        min={1}
                        max={5}
                        value={rules.suspensionRule.redBanMatches}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            suspensionRule: {
                              ...prev.suspensionRule,
                              redBanMatches: parsePositiveInt(
                                e.target.value,
                                prev.suspensionRule.redBanMatches,
                                1
                              ),
                            },
                          }))
                        }
                        className="text-center"
                      />
                      <span className="shrink-0 text-[11.5px] text-muted-foreground">场</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                    <div>
                      <div className="text-[12px] font-medium">跨阶段清零累计黄牌</div>
                      <div className="text-[10.5px] text-muted-foreground">
                        开启后进入下一阶段（如小组赛进淘汰赛）时清零未达停赛阈值的黄牌计数。
                      </div>
                    </div>
                    <Switch
                      checked={rules.suspensionRule.resetYellowAcrossStage}
                      onCheckedChange={(checked) =>
                        setRules((prev) => ({
                          ...prev,
                          suspensionRule: { ...prev.suspensionRule, resetYellowAcrossStage: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* 3.2 循环与小组循环规则 */}
              <div className="grid gap-4 rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold">循环与小组循环规则</span>
                  <Badge variant="info">循环赛 · 分组循环生效</Badge>
                </div>

                <div className="grid gap-1.5">
                  <Label>积分规则</Label>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 text-[12px] text-muted-foreground">胜</span>
                      <Input
                        type="number"
                        min={0}
                        value={rules.pointsRule.win}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            pointsRule: {
                              ...prev.pointsRule,
                              win: parsePositiveInt(e.target.value, prev.pointsRule.win, 0),
                            },
                          }))
                        }
                        className="text-center"
                      />
                      <span className="shrink-0 text-[12px] text-muted-foreground">分</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 text-[12px] text-muted-foreground">平</span>
                      <Input
                        type="number"
                        min={0}
                        value={rules.pointsRule.draw}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            pointsRule: {
                              ...prev.pointsRule,
                              draw: parsePositiveInt(e.target.value, prev.pointsRule.draw, 0),
                            },
                          }))
                        }
                        className="text-center"
                      />
                      <span className="shrink-0 text-[12px] text-muted-foreground">分</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 text-[12px] text-muted-foreground">负</span>
                      <Input
                        type="number"
                        min={0}
                        value={rules.pointsRule.loss}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            pointsRule: {
                              ...prev.pointsRule,
                              loss: parsePositiveInt(e.target.value, prev.pointsRule.loss, 0),
                            },
                          }))
                        }
                        className="text-center"
                      />
                      <span className="shrink-0 text-[12px] text-muted-foreground">分</span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label>同分排序优先级</Label>
                    <span className="text-[10.5px] text-muted-foreground">
                      按序号从上到下依次比较，可微调顺序
                    </span>
                  </div>
                  <div className="divide-y rounded-lg border">
                    {rules.tieBreakers.map((key, idx) => (
                      <div key={key} className="flex items-center justify-between px-3 py-1.5 text-[12px]">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10.5px] font-medium text-muted-foreground">
                            {idx + 1}
                          </span>
                          <span className="font-medium">{tieBreakerLabels[key]}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-1.5"
                            disabled={idx === 0}
                            onClick={() => moveTieBreaker(idx, -1)}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-1.5"
                            disabled={idx === rules.tieBreakers.length - 1}
                            onClick={() => moveTieBreaker(idx, 1)}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                    组内积分榜按此优先级排序；分组循环赛进行跨组同名次比较（如最佳小组第二/第三）时自动跳过「相互战绩」。
                  </p>
                </div>
              </div>

              {/* 3.3 淘汰赛规则 */}
              <div className="grid gap-4 rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold">淘汰赛规则</span>
                  <Badge variant="warning">淘汰赛生效</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1.5">
                    <Label>常规时间平局决胜</Label>
                    <Select
                      value={rules.knockoutTieRule.mode}
                      onChange={(e) =>
                        setRules((prev) => ({
                          ...prev,
                          knockoutTieRule: {
                            ...prev.knockoutTieRule,
                            mode: e.target.value as "penalties" | "extra_time_then_penalties",
                          },
                        }))
                      }
                    >
                      <option value="penalties">直接点球决胜</option>
                      <option value="extra_time_then_penalties">加时赛 + 点球决胜</option>
                    </Select>
                  </div>

                  <div className="grid gap-1.5">
                    <Label>点球大战轮数</Label>
                    <Select
                      value={String(rules.knockoutTieRule.penaltyRounds)}
                      onChange={(e) =>
                        setRules((prev) => ({
                          ...prev,
                          knockoutTieRule: {
                            ...prev.knockoutTieRule,
                            penaltyRounds: Number(e.target.value) || 5,
                          },
                        }))
                      }
                    >
                      <option value="3">3 罚（五人制/小场常用）</option>
                      <option value="5">5 罚（标准）</option>
                    </Select>
                  </div>
                </div>

                {rules.knockoutTieRule.mode === "extra_time_then_penalties" && (
                  <div className="grid gap-1.5">
                    <Label>加时赛时长</Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          min={1}
                          max={2}
                          value={rules.knockoutTieRule.extraPeriods}
                          onChange={(e) =>
                            setRules((prev) => ({
                              ...prev,
                              knockoutTieRule: {
                                ...prev.knockoutTieRule,
                                extraPeriods: parsePositiveInt(
                                  e.target.value,
                                  prev.knockoutTieRule.extraPeriods,
                                  1
                                ),
                              },
                            }))
                          }
                        />
                        <span className="shrink-0 text-[12px] text-muted-foreground">节（上下半场）</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          min={3}
                          max={15}
                          value={rules.knockoutTieRule.extraPeriodMinutes}
                          onChange={(e) =>
                            setRules((prev) => ({
                              ...prev,
                              knockoutTieRule: {
                                ...prev.knockoutTieRule,
                                extraPeriodMinutes: parsePositiveInt(
                                  e.target.value,
                                  prev.knockoutTieRule.extraPeriodMinutes,
                                  1
                                ),
                              },
                            }))
                          }
                        />
                        <span className="shrink-0 text-[12px] text-muted-foreground">分钟/节</span>
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                  开启后淘汰赛裁判记录单与比分录入页将按此处配置自动展示加时区及 {rules.knockoutTieRule.penaltyRounds} 轮点球大战区（平局继续突然死亡）。
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 右侧设项摘要 */}
        <div className="grid content-start gap-4 xl:sticky xl:top-[120px] xl:self-start">
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle>设项摘要</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div>
                <div className="text-[11px] text-muted-foreground">设项名称</div>
                <div className="text-[13.5px] font-semibold">{name || "未命名设项"}</div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-[12px]">
                <div>
                  <div className="text-[11px] text-muted-foreground">年级</div>
                  <div className="mt-0.5">{grades.length ? grades.join("、") : "未选择"}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">性别</div>
                  <div className="mt-0.5">{gender}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">人制</div>
                  <div className="mt-0.5">{format}（最低 {rules.minStartPlayers} 人开赛）</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">单场时长</div>
                  <div className="mt-0.5">
                    {rules.matchDuration.periods}×{rules.matchDuration.periodMinutes}′（休 {rules.matchDuration.breakMinutes}′）
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">循环积分</div>
                  <div className="mt-0.5">
                    胜 {rules.pointsRule.win} · 平 {rules.pointsRule.draw} · 负 {rules.pointsRule.loss}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">淘汰决胜</div>
                  <div className="mt-0.5">
                    {rules.knockoutTieRule.mode === "penalties"
                      ? `直接 ${rules.knockoutTieRule.penaltyRounds} 罚点球`
                      : `加时 ${rules.knockoutTieRule.extraPeriods}×${rules.knockoutTieRule.extraPeriodMinutes}′ + ${rules.knockoutTieRule.penaltyRounds} 罚`}
                  </div>
                </div>
              </div>
              <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                当前阶段配置：{current.stages}。参数化规则将按阶段赛制自动生效，已开赛阶段不受修改影响。
              </div>
              <Button className="w-full" onClick={() => saveConfig(`/entries/${current.id}`)}>
                保存并去确认参赛球队
              </Button>
              <Button variant="outline" className="w-full" onClick={() => saveConfig(`/stages/${current.id}`)}>
                保存并前往阶段与编排
              </Button>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardContent className="grid gap-2 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-muted-foreground">状态</span>
                <Badge variant={st.variant}>{st.label}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-muted-foreground">报名进度</span>
                <span className="text-[12px]">
                  {submitted} / {dEntries.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-muted-foreground">名单锁定</span>
                <span className="text-[12px]">
                  {dLocked} / {dEntries.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-muted-foreground">一班多队</span>
                <Badge variant={allowMulti ? "info" : "muted"}>{allowMulti ? "已开启" : "已关闭"}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
