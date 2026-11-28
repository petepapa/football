import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Check, Save } from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { publishStats } from "@/lib/data";
import { updateDiscipline, usePrototypeState } from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";

const allGrades = ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级"];

const statusLabel: Record<string, { label: string; variant: "success" | "warning" | "info" | "muted" }> = {
  ready: { label: "可生成秩序册", variant: "success" },
  reviewing: { label: "名单审核中", variant: "warning" },
  registering: { label: "报名进行中", variant: "info" },
  draft: { label: "草稿", variant: "muted" },
};

const minPlayersByFormat: Record<string, string> = {
  五人制: "五人制 3 人",
  七人制: "七人制 5 人",
  八人制: "八人制 5 人",
  十一人制: "十一人制 7 人",
};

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
  const [penalty, setPenalty] = React.useState(true);
  const [name, setName] = React.useState(current.name);
  const [seedsText, setSeedsText] = React.useState(current.seeds.join("、"));
  const [duration, setDuration] = React.useState("2 × 12 分钟");
  const [minTeams, setMinTeams] = React.useState(String(current.minTeams ?? 4));
  const [maxTeams, setMaxTeams] = React.useState(String(current.maxTeams ?? 12));

  React.useEffect(() => {
    setGrades(current.grades);
    setGender(current.gender);
    setFormat(current.format);
    setAllowMulti(Boolean(current.allowMulti));
    setName(current.name);
    setSeedsText(current.seeds.join("、"));
    setMinTeams(String(current.minTeams ?? 4));
    setMaxTeams(String(current.maxTeams ?? 12));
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
  };

  const saveConfig = (nextPath?: string) => {
    if (grades.length === 0) {
      toast.warning("请至少选择一个适用年级");
      return;
    }
    const parsedSeeds = seedsText
      .split(/[、,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    updateDiscipline(current.id, {
      name: name.trim() || current.name,
      grades,
      gender,
      format,
      allowMulti,
      seeds: parsedSeeds,
      minTeams: minTeams.trim() ? Number(minTeams) : undefined,
      maxTeams: maxTeams.trim() ? Number(maxTeams) : undefined,
    });
    toast.success(`已保存「${name.trim() || current.name}」配置`);
    if (nextPath) navigate(nextPath);
  };

  const st = statusLabel[current.status] ?? statusLabel.draft;

  return (
    <div className="grid gap-5">
      <DisciplineSwitcher
        value={current.id}
        onChange={(id) => navigate(`/discipline/${id}`)}
        hint="每个设项独立配置年级、人制与竞赛规则，请逐个确认"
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

              <div className="grid grid-cols-3 gap-3">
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
                <div className="grid gap-1.5">
                  <Label>单场时长</Label>
                  <Input value={duration} onChange={(e) => setDuration(e.target.value)} />
                </div>
              </div>

              <div className="grid gap-1.5">
                <Label>设项名称</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
                <p className="text-[11px] text-muted-foreground">由年级、性别、人制自动生成，可手动修改。</p>
              </div>
            </CardContent>
          </Card>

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
                  <Input defaultValue="6" />
                </div>
                <div className="grid gap-1.5">
                  <Label>单队人数上限</Label>
                  <Input defaultValue="12" />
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
                    开启后在「参赛单位」页可为同一班级添加 B 队 / C 队，队标自动递增。默认关闭。
                  </div>
                </div>
                <Switch
                  checked={allowMulti}
                  onCheckedChange={(checked) => {
                    setAllowMulti(checked);
                    updateDiscipline(current.id, { allowMulti: checked });
                    toast.info(checked ? "已开启一班多队，可在参赛单位页为班级加队" : "已关闭一班多队");
                  }}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle>竞赛规则</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>积分规则</Label>
                  <Input defaultValue="胜 3 · 平 1 · 负 0" />
                </div>
                <div className="grid gap-1.5">
                  <Label>同分排序</Label>
                  <Input defaultValue="相互战绩 → 净胜球 → 进球 → 红黄牌 → 抽签" />
                </div>
                <div className="grid gap-1.5">
                  <Label>种子队</Label>
                  <Input
                    value={seedsText}
                    onChange={(e) => setSeedsText(e.target.value)}
                    placeholder="无种子队（多个用顿号分隔）"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>弃权判罚比分</Label>
                  <Input defaultValue="0 : 3（实际更大以实际为准）" />
                </div>
                <div className="grid gap-1.5">
                  <Label>停赛规则</Label>
                  <Input defaultValue="3 黄停 1 场 · 红牌停 1 场 · 不跨阶段" />
                </div>
                <div className="grid gap-1.5">
                  <Label>最低开赛人数</Label>
                  <Input value={minPlayersByFormat[format] ?? "五人制 3 人"} readOnly className="bg-muted/40" />
                </div>
              </div>

              <div className="flex items-start justify-between rounded-lg border px-3.5 py-3">
                <div>
                  <div className="text-[12.5px] font-medium">平局后点球决胜</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    仅对淘汰赛阶段生效；开启后记录单会出现点球大战区块。
                  </div>
                </div>
                <Switch checked={penalty} onCheckedChange={setPenalty} />
              </div>
            </CardContent>
          </Card>
        </div>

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
                  <div className="mt-0.5">{format}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">参赛队</div>
                  <div className="mt-0.5">{dEntries.length} 支（已登记）</div>
                </div>
              </div>
              <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                当前阶段配置：{current.stages}。一个阶段一次性生成该赛制下的全部轮次，规则修改会影响后续生成的比赛，
                已开赛的阶段不受影响。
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
