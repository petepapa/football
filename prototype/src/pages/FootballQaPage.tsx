import * as React from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CircleHelp,
  Flame,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { QaItemBody } from "@/components/football/PageQaDrawer";
import {
  FOOTBALL_QA_ITEMS,
  QA_CATEGORIES,
  QA_HOT_KEYWORDS,
  QA_STATUS_META,
  searchQaItems,
  type QaCategoryId,
  type QaStatus,
} from "@/lib/footballQaData";
import { cn } from "@/lib/utils";

export function FootballQaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const targetId = searchParams.get("id") ?? "";

  const [query, setQuery] = React.useState(() => searchParams.get("q") ?? "");
  const [category, setCategory] = React.useState<QaCategoryId | "all">(() => {
    const cat = searchParams.get("cat");
    return QA_CATEGORIES.some((c) => c.id === cat) ? (cat as QaCategoryId) : "all";
  });
  const [status, setStatus] = React.useState<QaStatus | "all">("all");

  // 当通过深链 ?id=... 访问时，清空筛选以确保该卡片可见并滚动聚焦
  React.useEffect(() => {
    if (!targetId) return;
    setQuery("");
    setCategory("all");
    setStatus("all");
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`qa-${targetId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [targetId]);

  const filteredItems = React.useMemo(
    () => searchQaItems(query, category, status),
    [query, category, status]
  );

  const categoryCounts = React.useMemo(() => {
    const base = searchQaItems(query, "all", status);
    const map: Record<string, number> = { all: base.length };
    QA_CATEGORIES.forEach((c) => {
      map[c.id] = base.filter((i) => i.category === c.id).length;
    });
    return map;
  }, [query, status]);

  const pitfallCount = React.useMemo(
    () => FOOTBALL_QA_ITEMS.filter((i) => Boolean(i.pitfall)).length,
    []
  );

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setStatus("all");
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[1280px] gap-5 px-6 py-8">
      {/* 顶部概览卡 */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border bg-card p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary/10 text-primary hover:bg-primary/15">
              足球赛事 · 研发速查中心
            </Badge>
            <span className="text-[12px] text-muted-foreground">
              收录飞书《赛事沟通群》（至 2026-12-10）+《12.10测试》+ 仓库专题规范
            </span>
          </div>
          <h1 className="mt-2 flex items-center gap-2 text-[21px] font-semibold tracking-tight">
            <CircleHelp className="h-5 w-5 text-primary" />
            开发高频问题与最终定论速查（Q&A）
          </h1>
          <p className="mt-1 max-w-[840px] text-[12.5px] leading-relaxed text-muted-foreground">
            把长文档、群聊拍板和线上优化清单沉淀为「一问一答一表」，写代码前 10 秒检索确认口径；每条均支持复制直达链接发群对齐，不再反复翻文档或口头重讲。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          <div className="rounded-xl border bg-muted/40 px-3.5 py-2 text-center">
            <div className="font-mono text-[18px] font-bold leading-none text-foreground">
              {FOOTBALL_QA_ITEMS.length}
            </div>
            <div className="mt-1 text-[10.5px] text-muted-foreground">已收口口径</div>
          </div>
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-center dark:border-amber-800/60 dark:bg-amber-950/30">
            <div className="font-mono text-[18px] font-bold leading-none text-amber-700 dark:text-amber-300">
              {pitfallCount}
            </div>
            <div className="mt-1 text-[10.5px] text-amber-800/80 dark:text-amber-200/80">
              旧口径纠偏
            </div>
          </div>
        </div>
      </div>

      {/* 搜索与筛选区 */}
      <Card className="surface">
        <CardContent className="grid gap-4 p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="输入关键词、编号或字段搜索，例如：本节时间、弃权、两黄变一红、轮空、OCR、0:0、FIX-08…"
                className="h-10 pl-9 pr-9 text-[13px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-3 rounded p-0.5 text-muted-foreground hover:text-foreground"
                  aria-label="清空关键词"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "final", "v1-simplified", "next-version"] as const).map((st) => {
                const active = status === st;
                const label = st === "all" ? "全部状态" : QA_STATUS_META[st].label;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {label}
                  </button>
                );
              })}

              {(query || category !== "all" || status !== "all" || targetId) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 px-2.5 text-[11.5px]"
                  onClick={resetFilters}
                >
                  <RotateCcw className="h-3 w-3" />
                  重置
                </Button>
              )}
            </div>
          </div>

          {/* 高频热搜词 */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              高频搜索：
            </span>
            {QA_HOT_KEYWORDS.map((kw) => {
              const active = query.trim() === kw;
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setQuery(active ? "" : kw)}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 transition-colors",
                    active
                      ? "border-primary bg-primary/10 font-medium text-primary"
                      : "border-border/80 bg-muted/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  {kw}
                </button>
              );
            })}
          </div>

          {/* 8 大模块分类筛选 */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] transition-colors",
                category === "all"
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              全部模块
              <span className="font-mono text-[10.5px] opacity-75">{categoryCounts.all}</span>
            </button>
            {QA_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(active ? "all" : cat.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] transition-colors",
                    active
                      ? "border-primary bg-primary/10 font-semibold text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                  title={cat.description}
                >
                  {cat.label}
                  <span className="font-mono text-[10.5px] opacity-75">
                    {categoryCounts[cat.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 结果统计提示 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-muted-foreground">
        <div>
          当前匹配 <span className="font-mono font-semibold text-foreground">{filteredItems.length}</span>{" "}
          条规则口径
          {targetId && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
              已高亮定位：{targetId}
            </span>
          )}
        </div>
        <div className="inline-flex items-center gap-1 text-[11.5px]">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          遇到开发复问已有口径时，直接点卡片右上角「复制直达链接」发群即可
        </div>
      </div>

      {/* Q&A 列表 */}
      {filteredItems.length === 0 ? (
        <Card className="surface">
          <CardContent className="grid place-items-center gap-2 py-12 text-center">
            <div className="text-[14px] font-medium text-foreground">
              没有找到匹配的规则条目
            </div>
            <p className="text-[12px] text-muted-foreground">
              可以尝试减少关键词（支持空格分词）、切换「全部模块」或重置筛选条件。
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-2" onClick={resetFilters}>
              查看全部 {FOOTBALL_QA_ITEMS.length} 条规则
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredItems.map((item) => {
            const isHighlighted = targetId === item.id;
            return (
              <Card
                key={item.id}
                id={`qa-${item.id}`}
                className={cn(
                  "surface scroll-mt-20 transition-all",
                  isHighlighted && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                )}
              >
                <CardHeader className="pb-3">
                  <CardTitle className="text-[15.5px] font-semibold leading-snug text-foreground">
                    {item.question}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <QaItemBody item={item} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
