import * as React from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CircleHelp,
  Copy,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FOOTBALL_QA_ITEMS,
  getQaForPcRoute,
  PC_ROUTE_LABELS,
  QA_CATEGORIES,
  QA_STATUS_META,
  searchQaItems,
  type QaItem,
} from "@/lib/footballQaData";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export function resolveClickablePcPath(route: string): string {
  return route === "/football/matches/:matchId" ? "/football/matches/m1" : route;
}

export async function copyQaLink(item: QaItem) {
  const url = `${window.location.origin}/football/qa?id=${encodeURIComponent(item.id)}`;
  try {
    await navigator.clipboard.writeText(url);
    toast.success(`已复制 ${item.code} 直达链接，可直接发群回复`);
  } catch {
    toast.info(`直达链接：${url}`);
  }
}

export function QaItemBody({
  item,
  compact = false,
  onNavigate,
}: {
  item: QaItem;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const catMeta = QA_CATEGORIES.find((c) => c.id === item.category);
  const statusMeta = QA_STATUS_META[item.status];

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
            {item.code}
          </span>
          {catMeta && (
            <Badge variant="outline" className="text-[11px] font-normal">
              {catMeta.label}
            </Badge>
          )}
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-medium",
              statusMeta.badgeClass
            )}
          >
            {statusMeta.label}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1 px-2.5 text-[11px]"
          onClick={() => void copyQaLink(item)}
        >
          <Copy className="h-3 w-3" />
          复制直达链接
        </Button>
      </div>

      {/* 最终定论 */}
      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          最终定论（照此开发）
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-950/95 dark:text-emerald-100/95">
          {item.verdict}
        </p>
      </div>

      {/* 详细规则 */}
      {item.details.length > 0 && (
        <ul className="grid gap-1.5 text-[12px] leading-relaxed text-muted-foreground">
          {item.details.map((d, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
              <span>{d}</span>
            </li>
          ))}
        </ul>
      )}

      {/* 参数对照表 */}
      {item.table && (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                {item.table.headers.map((h, i) => (
                  <TableHead key={i} className="h-8 whitespace-nowrap px-3 text-[11px] font-semibold">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {item.table.rows.map((row, rIdx) => (
                <TableRow key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <TableCell
                      key={cIdx}
                      className={cn(
                        "px-3 py-1.5 align-top text-[11.5px] leading-relaxed",
                        cIdx === 0 ? "whitespace-nowrap font-medium text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {cell}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* 旧口径纠偏 / 避坑 */}
      {item.pitfall && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-800/60 dark:bg-amber-950/30">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            旧口径纠偏 / 避坑提醒
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-amber-950/90 dark:text-amber-100/90">
            {item.pitfall}
          </p>
        </div>
      )}

      {/* 来源与关联入口 */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground",
          compact && "pt-2"
        )}
      >
        <div>
          <span className="font-medium text-foreground/80">依据：</span>
          {item.source}
          <span className="mx-1.5 text-muted-foreground/40">·</span>
          <span>更新 {item.updatedAt}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {item.pcRoutes.map((route) => (
            <Link
              key={route}
              to={resolveClickablePcPath(route)}
              onClick={onNavigate}
              className="inline-flex items-center gap-0.5 rounded-md border border-border/80 bg-muted/40 px-2 py-0.5 text-[11px] text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
            >
              PC·{PC_ROUTE_LABELS[route] ?? route}
              <ArrowUpRight className="h-2.5 w-2.5 opacity-60" />
            </Link>
          ))}
          {item.mobileScreens?.map((sc) => (
            <Link
              key={sc}
              to={`/football/mobile?screen=${encodeURIComponent(sc)}`}
              onClick={onNavigate}
              className="inline-flex items-center gap-0.5 rounded-md border border-emerald-200/80 bg-emerald-50/60 px-2 py-0.5 font-mono text-[10.5px] text-emerald-700 transition-colors hover:bg-emerald-100/80 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              APP·{sc}
              <ArrowUpRight className="h-2.5 w-2.5 opacity-60" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * 嵌入足球 PC 底部说明栏的「本页关联研发 Q&A」速查条 + 弹窗查询器
 */
export function PageQaTriggerBar({ pathname }: { pathname: string }) {
  const pageItems = React.useMemo(() => getQaForPcRoute(pathname), [pathname]);
  const [open, setOpen] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [dialogQuery, setDialogQuery] = React.useState("");

  const dialogResults = React.useMemo(() => {
    if (dialogQuery.trim()) {
      return searchQaItems(dialogQuery, "all", "all");
    }
    if (selectedId) {
      const hit = FOOTBALL_QA_ITEMS.find((i) => i.id === selectedId);
      return hit ? [hit] : pageItems;
    }
    return pageItems.length > 0 ? pageItems : FOOTBALL_QA_ITEMS.slice(0, 5);
  }, [dialogQuery, selectedId, pageItems]);

  const openForItem = (id: string | null) => {
    setSelectedId(id);
    setDialogQuery("");
    setOpen(true);
  };

  return (
    <div className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-3 px-8 py-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
            <CircleHelp className="h-3.5 w-3.5 text-primary" />
            本页研发规则 Q&A
            <span className="rounded-full bg-primary/10 px-1.5 py-px font-mono text-[10.5px] text-primary">
              {pageItems.length} 条
            </span>
          </span>

          {pageItems.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {pageItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openForItem(item.id)}
                  className="inline-flex max-w-[300px] items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-1 text-left text-[11px] text-foreground/85 transition-colors hover:border-primary/40 hover:bg-primary/[0.04] hover:text-primary"
                  title={item.question}
                >
                  <span className="shrink-0 font-mono text-[10px] font-semibold text-primary">
                    {item.code}
                  </span>
                  <span className="truncate">{item.question}</span>
                </button>
              ))}
            </div>
          ) : (
            <span className="text-[11.5px] text-muted-foreground">
              当前页暂无专属疑难，可直接检索全部 {FOOTBALL_QA_ITEMS.length} 条已拍板研发口径
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 text-[11.5px]"
            onClick={() => openForItem(null)}
          >
            <Search className="h-3 w-3" />
            弹窗速查全库
          </Button>
          <Link
            to="/football/qa"
            className="inline-flex h-7 items-center gap-1 rounded-md bg-primary/10 px-2.5 text-[11.5px] font-medium text-primary transition-colors hover:bg-primary/15"
          >
            全部规则速查中心
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[16px]">
              <CircleHelp className="h-4 w-4 text-primary" />
              足球研发规则速查 · 已拍板口径
            </DialogTitle>
            <DialogDescription>
              支持直接搜关键词（如「本节时间」「弃权」「轮空」「0:0」「OCR」），或一键复制直达链接发群回复。
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={dialogQuery}
              onChange={(e) => setDialogQuery(e.target.value)}
              placeholder={`搜索全部 ${FOOTBALL_QA_ITEMS.length} 条研发规则与群内定论…`}
              className="h-9 pl-9 pr-8 text-[12.5px]"
            />
            {dialogQuery && (
              <button
                type="button"
                onClick={() => setDialogQuery("")}
                className="absolute right-2.5 top-2.5 rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="清空搜索"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {!dialogQuery.trim() && selectedId && pageItems.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
              >
                查看本页全部 {pageItems.length} 条
              </button>
            </div>
          )}

          <div className="grid gap-4">
            {dialogResults.length === 0 ? (
              <div className="rounded-xl border border-dashed py-8 text-center text-[12.5px] text-muted-foreground">
                未找到匹配的规则条目，请尝试缩短关键词或前往「规则速查中心」查看全库。
              </div>
            ) : (
              dialogResults.map((item) => (
                <div key={item.id} className="rounded-xl border bg-background/60 p-4">
                  <h3 className="mb-3 text-[14px] font-semibold leading-snug text-foreground">
                    {item.question}
                  </h3>
                  <QaItemBody item={item} compact onNavigate={() => setOpen(false)} />
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
