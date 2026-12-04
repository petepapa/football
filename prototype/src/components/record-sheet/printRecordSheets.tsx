import { renderToStaticMarkup } from "react-dom/server";
import { RECORD_SHEET_CSS, RecordSheetDocument } from "./RecordSheetPages";
import type { RecordSheetData } from "./recordSheetModel";
import { computeRecordSheetLayout } from "./recordSheetModel";

/**
 * 打开独立打印窗口输出 A4 记录单（浏览器「另存为 PDF」即得 PDF 文件）。
 * 多场比赛合并为一个文档，每场固定偶数页，双面打印不会错位。
 */
export function printRecordSheets(sheets: RecordSheetData[], title: string): boolean {
  if (sheets.length === 0) return false;
  const win = window.open("", "_blank", "width=900,height=1180");
  if (!win) return false;
  const body = renderToStaticMarkup(<RecordSheetDocument sheets={sheets} />);
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  html, body { margin: 0; padding: 0; background: #e5e5e5; }
  @media screen { .rs-doc { padding: 8mm 0; } .rs-page { margin: 0 auto 6mm; box-shadow: 0 2px 12px rgba(0,0,0,.18); } }
${RECORD_SHEET_CSS}
</style>
</head>
<body>${body}</body>
</html>`;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  window.setTimeout(() => win.print(), 300);
  return true;
}

export function totalPagesOf(sheets: RecordSheetData[]): number {
  return sheets.reduce((sum, s) => sum + computeRecordSheetLayout(s).totalPages, 0);
}
