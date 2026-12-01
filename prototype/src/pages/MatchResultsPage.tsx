import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CalendarClock,
  CalendarDays,
  ClipboardEdit,
  Eye,
  Filter,
  Lock,
  MapPin,
  Network,
  Printer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type MatchItem } from "@/lib/data";
import {
  getMatchExecution,
  getMergedMatches,
  isMatchExecutable,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { getWeekdayLabel } from "@/lib/scheduleEngine";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type StatusTab = "byDay" | "pending" | "finished";

function normalizeTab(raw: string | null): StatusTab {
  if (raw === "pending" || raw === "finished") return raw;
  return "byDay";
}

export function MatchResultsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { disciplines } = usePrototypeState();

  const initialDiscipline = searchParams.get("discipline") || "all";

  const [tab, setTab] = React.useState<StatusTab>(() => normalizeTab(searchParams.get("tab")));
  const [disciplineFilter, setDisciplineFilter] = React.useState<string>(initialDiscipline);
  const [dayFilter, setDayFilter] = React.useState<string>("all");
  const [hidePlaceholder, setHidePlaceholder] = React.useState<boolean>(false);
  const [onlyForfeit, setOnlyForfeit] = React.useState<boolean>(false);

  React.useEffect(() => {
    const t = searchParams.get("tab");
    if (t) {
      setTab(normalizeTab(t));
    }
    const d = searchParams.get("discipline");
    if (d) setDisciplineFilter(d);
  }, [searchParams]);

  const allRealMatches = getMergedMatches().filter((m) => m.status !== "locked");
  const scopedMatches =
    disciplineFilter === "all"
      ? allRealMatches
      : allRealMatches.filter((m) => m.disciplineId === disciplineFilter);

  // 严格 2 态统计（按日场次全部 = 待录入 + 已完赛；弃权归入已完赛；未落位占位归入待录入）
  const pendingMatches = scopedMatches.filter((m) => getMatchExecution(m.id).state !== "FINISHED");
  const finishedMatches = scopedMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED");

  const baseMatches =
    tab === "byDay" ? scopedMatches : tab === "pending" ? pendingMatches : finishedMatches;

  const dateOptions = React.useMemo(() => {
    const dates = new Set(scopedMatches.map((m) => m.date).filter(Boolean) as string[]);
    return Array.from(dates).sort();
  }, [scopedMatches]);

  const filteredMatches = React.useMemo(() => {
    return baseMatches.filter((m) => {
      if (tab === "byDay" && dayFilter !== "all" && m.date !== dayFilter) return false;
      if (tab === "finished" && onlyForfeit) {
        const rec = getMatchExecution(m.id);
        if (rec.resultType !== "forfeit") return false;
      }
      if (tab !== "finished" && hidePlaceholder && !isMatchExecutable(m)) return false;
      return true;
    });
  }, [baseMatches, dayFilter, tab, onlyForfeit, hidePlaceholder]);

  // 自动分层：可操作（双方真实球队已落位）置上并按时间升序排列，待定对阵沉底置下
  const executableList = React.useMemo(() => {
    const list = filteredMatches.filter(isMatchExecutable);
    return [...list].sort((a, b) => {
      if (Boolean(a.date) !== Boolean(b.date)) return a.date ? -1 : 1;
      if (a.date !== b.date) return (a.date ?? "").localeCompare(b.date ?? "");
      if (a.time !== b.time) return (a.time ?? "").localeCompare(b.time ?? "");
      return Number(a.code) - Number(b.code) || a.code.localeCompare(b.code);
    });
  }, [filteredMatches]);
  const placeholderList = filteredMatches.filter((m) => !isMatchExecutable(m));

  const handleTabChange = (nextTab: string) => {
    const casted = nextTab as StatusTab;
    setTab(casted);
    setDayFilter("all");
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", casted);
      return next;
    });
  };

  const disciplineShortOf = (id: string) =>
    disciplines.find((d) => d.id === id)?.name.replace("混合五人制", "") ?? id;

  const totalFinishedAll = allRealMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
  const forfeitCountInFinished = finishedMatches.filter(
    (m) => getMatchExecution(m.id).resultType === "forfeit"
  ).length;
  const placeholderCountInTab = baseMatches.filter((m) => !isMatchExecutable(m)).length;

  const renderExecutableRow = (m: MatchItem) => {
    const rec = getMatchExecution(m.id);
    const finished = rec.state === "FINISHED";
    return (
      <TableRow
        key={m.id}
        className="cursor-pointer hover:bg-muted/40"
        onClick={() => navigate(`/matches/${m.id}`)}
      >
        <TableCell className="w-[78px]">
          <Badge variant="outline" className="min-w-[46px] justify-center font-mono text-[10.5px]">
            场{m.code}
          </Badge>
        </TableCell>
        <TableCell className="w-[88px] whitespace-nowrap text-[12.5px] font-medium">
          {disciplineShortOf(m.disciplineId)}
        </TableCell>
        <TableCell className="w-[165px] text-[12px] text-muted-foreground">
          {[m.stage, m.group, m.round && m.round !== m.stage ? m.round : null].filter(Boolean).join(" · ")}
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-2 text-[13px]">
            <span className="font-semibold">{m.home}</span>
            <span className="text-[11px] text-muted-foreground">vs</span>
            <span className="font-semibold">{m.away}</span>
          </div>
        </TableCell>
        <TableCell className="w-[185px] text-[11.5px] text-muted-foreground">
          <div className="inline-flex items-center gap-1 tabular-nums">
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            {m.date ? `${m.date} ${m.time}` : "未排期"}
          </div>
          {m.venue && (
            <div className="mt-0.5 inline-flex items-center gap-1 pl-3">
              <MapPin className="h-3 w-3 shrink-0" />
              {m.venue}
            </div>
          )}
        </TableCell>
        <TableCell className="w-[78px]">
          {rec.checkedIn ? (
            <Badge variant="info" className="text-[10.5px]">
              已检录
            </Badge>
          ) : (
            <span className="text-[11.5px] text-muted-foreground">未检录</span>
          )}
        </TableCell>
        <TableCell className="w-[116px]">
          <div className="flex flex-wrap items-center gap-1">
            {finished ? (
              <Badge variant="success" className="text-[10.5px]">
                已完赛
              </Badge>
            ) : (
              <Badge variant="muted" className="text-[10.5px]">
                未开始
              </Badge>
            )}
            {finished && rec.resultType === "forfeit" && (
              <Badge variant="warning" className="text-[10px]">
                弃权
              </Badge>
            )}
          </div>
        </TableCell>
        <TableCell className="w-[88px] font-mono text-[13px] font-semibold">
          {finished ? (
            <div>
              <span>
                {rec.homeScore ?? 0} : {rec.awayScore ?? 0}
              </span>
              {rec.penaltyHome !== undefined && (
                <span className="block text-[10px] font-normal text-muted-foreground">
                  点 {rec.penaltyHome}:{rec.penaltyAway}
                </span>
              )}
            </div>
          ) : (
            <span className="font-normal text-muted-foreground">—</span>
          )}
        </TableCell>
        <TableCell className="w-[136px] text-right" onClick={(e) => e.stopPropagation()}>
          <div className="inline-flex items-center justify-end gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-8 px-2 text-muted-foreground"
              title="打印本场记录单"
              onClick={() => toast.info(`已生成 场${m.code}《比赛记录单》PDF`)}
            >
              <Printer className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant={finished ? "outline" : "default"}
              className="h-8 gap-1 px-2.5 text-[11.5px]"
              onClick={() => navigate(`/matches/${m.id}`)}
            >
              {finished ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  查看/更正
                </>
              ) : (
                <>
                  <ClipboardEdit className="h-3.5 w-3.5" />
                  录成绩
                </>
              )}
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="grid gap-5">
      {/* 1. 单行清爽顶部操作栏（与赛程排期一致）：设项下拉筛选 + 2态分栏 + 快捷按钮 */}
      <Card className="surface">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/40 px-2.5 py-1">
              <Filter className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="text-[11.5px] font-medium text-muted-foreground">筛选</span>
              <Select
                value={disciplineFilter}
                onChange={(e) => {
                  const id = e.target.value;
                  setDisciplineFilter(id);
                  setDayFilter("all");
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.set("discipline", id);
                    return next;
                  });
                }}
                className="h-7 w-[190px] border-0 bg-transparent px-1 text-[12px] font-medium shadow-none focus-visible:ring-0"
              >
                <option value="all">
                  全部设项（{totalFinishedAll}/{allRealMatches.length} 完赛）
                </option>
                {disciplines.map((d) => {
                  const dm = allRealMatches.filter((m) => m.disciplineId === d.id);
                  const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
                  return (
                    <option key={d.id} value={d.id}>
                      {d.name}（{df}/{dm.length} 完赛）
                    </option>
                  );
                })}
              </Select>
            </div>

            <Tabs value={tab} onValueChange={handleTabChange}>
              <TabsList>
                <TabsTrigger value="byDay">按日场次 ({scopedMatches.length})</TabsTrigger>
                <TabsTrigger value="pending">待录入 ({pendingMatches.length})</TabsTrigger>
                <TabsTrigger value="finished">已完赛 ({finishedMatches.length})</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => toast.success("已按比赛日批量生成带二维码《比赛记录单》PDF（可直接打印手记）")}
            >
              <Printer className="h-3.5 w-3.5" />
              批量打印记录单
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => navigate("/schedule")}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              赛程排期
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. 主列表卡：仅按日场次显示日期胶囊，待录入/已完赛显示状态摘要 */}
      <Card className="surface overflow-hidden">
        <CardHeader className="border-b py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {tab === "byDay" ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] text-muted-foreground">比赛日：</span>
                <button
                  type="button"
                  onClick={() => setDayFilter("all")}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-[11px] transition-colors",
                    dayFilter === "all"
                      ? "border-primary bg-primary/10 font-medium text-primary"
                      : "hover:bg-muted"
                  )}
                >
                  全部（{scopedMatches.length} 场）
                </button>
                {dateOptions.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDayFilter(d)}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-[11px] tabular-nums transition-colors",
                      dayFilter === d
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "hover:bg-muted"
                    )}
                  >
                    {getWeekdayLabel(d)} {d}
                  </button>
                ))}
              </div>
            ) : tab === "pending" ? (
              <div className="text-[12px] text-muted-foreground">
                共 <strong className="text-foreground">{pendingMatches.length}</strong> 场待录入（可立即录分{" "}
                <strong className="text-foreground">{pendingMatches.filter(isMatchExecutable).length}</strong> 场 · 待上游落位{" "}
                <strong className="text-foreground">{placeholderCountInTab}</strong> 场）
              </div>
            ) : (
              <div className="text-[12px] text-muted-foreground">
                共 <strong className="text-foreground">{finishedMatches.length}</strong> 场已完赛（含弃权判负{" "}
                <strong className="text-foreground">{forfeitCountInFinished}</strong> 场）
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-[12px]">
              {tab !== "finished" && placeholderCountInTab > 0 && (
                <label className="flex cursor-pointer items-center gap-1.5 text-muted-foreground hover:text-foreground">
                  <input
                    type="checkbox"
                    checked={hidePlaceholder}
                    onChange={(e) => setHidePlaceholder(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#12664F]"
                  />
                  <span>隐藏未落位场次（{placeholderCountInTab}）</span>
                </label>
              )}
              {tab === "finished" && (
                <label className="flex cursor-pointer items-center gap-1.5 text-muted-foreground hover:text-foreground">
                  <input
                    type="checkbox"
                    checked={onlyForfeit}
                    onChange={(e) => setOnlyForfeit(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#12664F]"
                  />
                  <span>仅看弃权判负（{forfeitCountInFinished}）</span>
                </label>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {executableList.length === 0 && placeholderList.length === 0 ? (
            <div className="px-6 py-14 text-center text-[12.5px] text-muted-foreground">
              当前筛选下暂无比赛场次
            </div>
          ) : (
            <div className="grid gap-0">
              {/* 上半区：已落位可操作场次（单一扁平全宽表格，按时间升序） */}
              {executableList.length > 0 && (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="w-[78px]">场次</TableHead>
                        <TableHead className="w-[88px]">设项</TableHead>
                        <TableHead className="w-[165px]">阶段 / 轮次</TableHead>
                        <TableHead>对阵双方</TableHead>
                        <TableHead className="w-[185px]">时间与场地</TableHead>
                        <TableHead className="w-[78px]">检录</TableHead>
                        <TableHead className="w-[116px]">状态</TableHead>
                        <TableHead className="w-[88px]">比分</TableHead>
                        <TableHead className="w-[136px] text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>{executableList.map(renderExecutableRow)}</TableBody>
                  </Table>
                </div>
              )}

              {/* 下半区：尚未落位占位场次（保持账目完整，统一沉底并置灰禁用） */}
              {placeholderList.length > 0 && (
                <div className="border-t bg-muted/20">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2 text-[11.5px]">
                    <div className="flex items-center gap-2">
                      <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-semibold text-muted-foreground">
                        待上游晋级落位（{placeholderList.length} 场 · 对阵确定后自动开放录分）
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-[11px] text-primary"
                      onClick={() =>
                        navigate(`/bracket/${disciplineFilter === "all" ? "d1" : disciplineFilter}`)
                      }
                    >
                      <Network className="h-3 w-3" />
                      查看对阵图
                    </Button>
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableBody>
                        {placeholderList.map((m) => (
                          <TableRow key={m.id} className="opacity-70 hover:bg-transparent">
                            <TableCell className="w-[78px]">
                              <Badge variant="outline" className="min-w-[46px] justify-center font-mono text-[10.5px]">
                                场{m.code}
                              </Badge>
                            </TableCell>
                            <TableCell className="w-[88px] whitespace-nowrap text-[12.5px] font-medium text-muted-foreground">
                              {disciplineShortOf(m.disciplineId)}
                            </TableCell>
                            <TableCell className="w-[165px] text-[12px] text-muted-foreground">
                              {[m.stage, m.group, m.round && m.round !== m.stage ? m.round : null]
                                .filter(Boolean)
                                .join(" · ")}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                                <span>{m.home}</span>
                                <span className="text-[11px]">vs</span>
                                <span>{m.away}</span>
                              </div>
                            </TableCell>
                            <TableCell className="w-[185px] text-[11.5px] text-muted-foreground">
                              {m.date ? `${m.date} ${m.time}${m.venue ? ` · ${m.venue}` : ""}` : "未排期"}
                            </TableCell>
                            <TableCell className="w-[78px] text-[11px] text-muted-foreground">—</TableCell>
                            <TableCell className="w-[116px]">
                              <div className="flex items-center gap-1">
                                <Badge variant="muted" className="text-[10.5px]">
                                  未开始
                                </Badge>
                                <Badge variant="warning" className="text-[10px]">
                                  待定对阵
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="w-[88px] font-mono text-muted-foreground">—</TableCell>
                            <TableCell className="w-[136px] text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled
                                title="上游比赛完赛或完成抽签落位后自动开放录分"
                                className="h-8 text-[11.5px]"
                              >
                                待落位
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
