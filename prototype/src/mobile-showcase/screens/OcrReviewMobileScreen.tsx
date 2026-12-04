import * as React from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  FileImage,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { TeamSideBadge } from "@/components/TeamSideBadge";
import {
  getExpectedStartersCount,
  getMatchExecution,
  getMergedMatches,
  isMatchExecutable,
  usePrototypeState,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { MobileBottomSheet, PhoneViewport } from "../PhoneChrome";
import {
  setMobileOcrImportPayload,
  setSelectedMobileMatchEntryMode,
  useSelectedMobileMatchId,
  type MobileOcrSkippedNotice,
} from "../mobileSelection";
import type { MobileScreenContext } from "../types";

type DemoScenario = "partial" | "blurry" | "clean";

export function OcrReviewMobileScreen({ ctx }: { ctx: MobileScreenContext }) {
  const { disciplines } = usePrototypeState();
  const selectedId = useSelectedMobileMatchId();

  const allMatches = getMergedMatches().filter((m) => m.status !== "locked");
  const match =
    allMatches.find((m) => m.id === selectedId) ??
    allMatches.find((m) => isMatchExecutable(m) && getMatchExecution(m.id).state !== "FINISHED") ??
    allMatches[0];
  const discipline = disciplines.find((d) => d.id === match?.disciplineId);
  const expectedStarters = getExpectedStartersCount(discipline?.format);

  const [scenario, setScenario] = React.useState<DemoScenario>("partial");
  const [photoSheetOpen, setPhotoSheetOpen] = React.useState(false);

  const partialNotices: MobileOcrSkippedNotice[] = React.useMemo(
    () => [
      {
        id: "n-starter",
        scope: "starter",
        title: `主队多勾了 1 名首发（共勾 ${expectedStarters + 1} 人）`,
        reason: `已先填入最清晰的 ${expectedStarters} 人，12 号暂放替补，进入后请核对。`,
      },
      {
        id: "n-row4",
        scope: "event",
        rowSeq: 4,
        title: "第 04 行未导入",
        reason: "同时写了主 8 号和客 6 号，分不清算哪一队，请手动补录。",
      },
      {
        id: "n-row7",
        scope: "event",
        rowSeq: 7,
        title: "第 07 行未导入",
        reason: "勾了换人但没写上场号码，请手动补录。",
      },
      {
        id: "n-score",
        scope: "score",
        title: "比分与进球数对不上",
        reason: "记录单写着 2 : 1，但识别出的进球只有 1 : 1，请检查漏记的进球。",
      },
    ],
    [expectedStarters]
  );

  const blurryNotices: MobileOcrSkippedNotice[] = React.useMemo(
    () => [
      ...partialNotices,
      {
        id: "n-row2",
        scope: "event",
        rowSeq: 2,
        title: "第 02 行未导入",
        reason: "球衣号码拍糊了看不清，建议重拍或手动补录。",
      },
      {
        id: "n-row5",
        scope: "event",
        rowSeq: 5,
        title: "第 05 行未导入",
        reason: "这一行同时勾了「进球」和「未进」，请核对后补录。",
      },
    ],
    [partialNotices]
  );

  const activeNotices =
    scenario === "clean" ? [] : scenario === "blurry" ? blurryNotices : partialNotices;
  const isBlurry = scenario === "blurry";

  const handleImportCleanData = (cleanFastPass = false) => {
    if (!match) return;
    setSelectedMobileMatchEntryMode("ocr");
    setMobileOcrImportPayload({
      matchId: match.id,
      summaryText: cleanFastPass
        ? `已导入双方 ${expectedStarters} 名首发和 4 条记录，核对无误后点「完赛」`
        : `已导入双方首发和 4 条记录，另有 ${activeNotices.length} 处需手动核对`,
      skippedNotices: cleanFastPass ? [] : activeNotices,
      paperHomeScore: 2,
      paperAwayScore: 1,
      nonce: Date.now(),
    });
    ctx.navigate("F-05", "push");
  };

  const handleRetake = () => {
    toast.info("已返回重拍，当前未导入任何数据");
    ctx.goBack("F-05A");
  };

  return (
    <PhoneViewport
      platform="app"
      title="拍照识别核对"
      canBack
      onBack={() => ctx.goBack("F-05A")}
      rightAction={
        <button
          type="button"
          onClick={() => setPhotoSheetOpen(true)}
          className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-2.5 text-[11px] font-medium text-[var(--m-brand-text)]"
        >
          <Eye className="h-3 w-3" />
          查看原图
        </button>
      }
      footer={
        scenario === "clean" ? (
          <button
            type="button"
            data-hotspot="true"
            onClick={() => handleImportCleanData(true)}
            className="w-full rounded-xl bg-[var(--m-brand)] py-2.5 text-[13px] font-semibold text-[var(--m-brand-fg)]"
          >
            体验 0 异常直通现场记录页
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-hotspot="true"
              onClick={handleRetake}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-semibold ${
                isBlurry
                  ? "bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
                  : "border border-[var(--m-border)] bg-[var(--m-subtle)] text-[var(--m-fg)]"
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重新拍照
            </button>
            <button
              type="button"
              data-hotspot="true"
              onClick={() => handleImportCleanData(false)}
              className={`rounded-xl py-2.5 text-[12.5px] font-semibold ${
                isBlurry
                  ? "border border-[var(--m-border)] bg-[var(--m-subtle)] text-[var(--m-fg)]"
                  : "bg-[var(--m-brand)] text-[var(--m-brand-fg)]"
              }`}
            >
              {isBlurry ? "先导入已识别的" : "导入并去补录"}
            </button>
          </div>
        )
      }
    >
      {match && (
        <div className="space-y-3 p-3.5">
          {/* 原型演示态切换条（方便评审体验三种 OCR 识别分支） */}
          <div className="rounded-xl border border-dashed border-[var(--m-border)] bg-[var(--m-subtle)]/70 p-2">
            <div className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-[var(--m-fg-muted)]">
              <Sparkles className="h-3 w-3 text-[var(--m-brand-text)]" />
              <span>原型分支切换（演示不同识图结果）</span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10.5px]">
              {(
                [
                  { id: "partial", label: "有 4 处异常" },
                  { id: "blurry", label: "疑似糊片(6处)" },
                  { id: "clean", label: "0 异常直通" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScenario(item.id)}
                  className={`rounded-lg py-1 font-medium transition-colors ${
                    scenario === item.id
                      ? "bg-[var(--m-surface)] text-[var(--m-fg)] shadow-xs"
                      : "text-[var(--m-fg-muted)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. 本场识别结果摘要卡片（无大缩略图，首屏空间留给摘要与清单） */}
          <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
            <div className="flex items-center justify-between text-[10.5px] text-[var(--m-fg-muted)]">
              <span className="truncate font-semibold text-[var(--m-brand-text)]">
                {discipline?.name} · 场{match.code}
              </span>
              <span>纸面识别已完成</span>
            </div>

            <div className="mt-2 flex items-center justify-center gap-2 text-[14.5px] font-bold text-[var(--m-fg)]">
              <span className="truncate">{match.home}</span>
              <TeamSideBadge side="home" matchId={match.id} size="sm" />
              <span className="font-mono text-[13px] text-[var(--m-brand-text)]">vs</span>
              <TeamSideBadge side="away" matchId={match.id} size="sm" />
              <span className="truncate">{match.away}</span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg bg-[var(--m-canvas)] p-2 text-center">
              <div>
                <div className="font-mono text-[14px] font-bold text-[var(--m-brand-text)]">
                  {expectedStarters}/{expectedStarters}
                </div>
                <div className="text-[10px] text-[var(--m-fg-muted)]">双方首发</div>
              </div>
              <div>
                <div className="font-mono text-[14px] font-bold text-[var(--m-fg)]">
                  {isBlurry ? "2 条" : "4 条"}
                </div>
                <div className="text-[10px] text-[var(--m-fg-muted)]">已识别记录</div>
              </div>
              <div>
                <div
                  className={`font-mono text-[14px] font-bold ${
                    activeNotices.length > 0
                      ? "text-[var(--m-amber-text)]"
                      : "text-[var(--m-brand-text)]"
                  }`}
                >
                  {activeNotices.length} 处
                </div>
                <div className="text-[10px] text-[var(--m-fg-muted)]">需手动核对</div>
              </div>
            </div>
          </div>

          {/* 2. 分支内容：0 异常说明 / 疑似糊片警告 / 异常清单 */}
          {scenario === "clean" ? (
            <div className="space-y-2 rounded-xl border border-[var(--m-brand-border)] bg-[var(--m-brand-soft)] p-3.5 text-[11.5px]">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--m-brand-text)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>全部识别准确（实际使用将直接跳过本页）</span>
              </div>
              <p className="leading-relaxed text-[var(--m-fg-muted)]">
                当记录单全部清晰、没有问题项时，拍完照会自动跳过本页，直接把数据填进比赛记录页，顶部弹出绿色提示后自动淡出。
              </p>
            </div>
          ) : (
            <>
              {isBlurry && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-400/50 bg-rose-500/10 p-3 text-[11.5px] leading-relaxed text-rose-600 dark:text-rose-300">
                  <Camera className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-semibold">这张照片有点模糊或反光（{activeNotices.length} 处看不清）</div>
                    <div className="mt-0.5 opacity-90">
                      建议把记录单铺平、避开反光后点「重新拍照」，比手动补录更省事。
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--m-fg)]">
                    <AlertTriangle className="h-3.5 w-3.5 text-[var(--m-amber-text)]" />
                    <span>以下内容未自动导入，请核对</span>
                  </div>
                  <span className="text-[10px] text-[var(--m-fg-muted)]">
                    共 {activeNotices.length} 处
                  </span>
                </div>

                <div className="space-y-2">
                  {activeNotices.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[var(--m-amber-border)] bg-[var(--m-amber-soft)]/70 px-2.5 py-2 text-[11px]"
                    >
                      <div className="font-semibold text-[var(--m-amber-text)]">{item.title}</div>
                      <div className="mt-0.5 leading-relaxed text-[var(--m-fg-muted)]">
                        {item.reason}
                      </div>
                    </div>
                  ))}
                </div>

                <p className="pt-1 text-[10.5px] leading-relaxed text-[var(--m-fg-muted)]">
                  以上内容未自动填入，点击「导入并去补录」后，直接像平时一样补录即可。
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* 轻量「查看原图」底部全览抽屉 */}
      <MobileBottomSheet
        open={photoSheetOpen}
        onClose={() => setPhotoSheetOpen(false)}
        title={`场${match?.code ?? ""} 纸质记录单原图`}
      >
        <div className="space-y-3 text-[11.5px]">
          <div className="rounded-xl border border-[var(--m-border)] bg-white p-3 text-neutral-900">
            <div className="flex items-center justify-between border-b border-neutral-300 pb-1.5 text-[10.5px]">
              <span className="font-bold">全国健康活力大赛 · 比赛记录单</span>
              <span className="font-mono text-neutral-500">场{match?.code} · P1</span>
            </div>
            <div className="mt-2 flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 py-8 text-center text-neutral-500">
              <FileImage className="h-8 w-8 text-neutral-400" />
              <div className="mt-1.5 font-medium text-neutral-700">
                已拍摄纸质记录单原图（支持双指缩放对照）
              </div>
              <div className="mt-0.5 text-[10px]">
                主队 {match?.home} vs 客队 {match?.away} · 含四角定位锚点与二维码
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPhotoSheetOpen(false)}
            className="w-full rounded-xl bg-[var(--m-brand)] py-2 text-[12px] font-semibold text-[var(--m-brand-fg)]"
          >
            关闭原图预览
          </button>
        </div>
      </MobileBottomSheet>
    </PhoneViewport>
  );
}
