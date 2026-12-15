/**
 * 全国健康活力大赛 · 校园足球比赛现场记录单（A4 正反双页 V1.4.5 定稿优化版）HTML & PDF 生成脚本
 *
 * 使用方式：
 *   1. 确保同目录下存在 `健康活力大赛logo.svg`
 *   2. 运行 `node 比赛记录单PDF生成脚本.mjs`
 *      - 临时 HTML 写于 `/tmp/match-record-sheet-v145.html`
 *      - 自动调用本机 headless Chrome 打印输出 `比赛现场记录单-A4双页模版预览_V1.4.5.pdf`
 *
 * V1.4.5 记录单与 OCR 关键优化：
 *   - 球队列改为 `□主 / □客` 独立勾选 + 独立白底 `球衣号` 格（留空即合法球队事件，红/黄牌仍须填号）
 *   - 场节列改为「左侧纯空白手写区（可填数字或上/下）+ 右侧勾选 `加时`」，通用适配 1/2/3/4 节及 1~2 节加时
 *   - 角球从流水表剥离至正面底部「角球数（选填）主队 : 客队」汇总区，释放 22 行事件流水空间
 *   - 文案与系统全端对齐：阶段示例「淘汰赛 · 1/4决赛」、射门列「进球 / 射偏（射偏/被扑）」
 *
 * OCR/OMR 关键物理尺寸（固定毫米坐标，便于模板配准）：
 *   - 纸张：A4 竖版 210mm × 297mm，页边距 7mm，有效框体 196mm × 282mm
 *   - 四角定位锚点：3.4mm × 3.4mm 实心黑块，距框体四角内缩 0.6mm
 *   - OMR 勾选方块：表内与底部统一 3.4mm × 3.4mm（花名册 2.9mm × 2.9mm），线宽 0.85pt
 *   - 手写区：场节左侧纯空白手写区 ~11mm 宽；球衣号/换上各 13.5mm 宽白底格；底部全套统一 `.num-box` 12.5mm × 7.4mm
 *   - 事件流水：正面 01–05 行、背面续页 06–22 行（共 22 行，行高 ~11.6–12mm）
 *   - 二维码内容：`campus-fc://match/{matchId}?p=1`（正面）/ `?p=2`（背面）
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOME_SAMPLE_NAMES = [
  "王梓豪", "马雨泽", "林俊杰", "胡宇航", "吴晨曦", "赵奕辰", "刘欣怡", "李家栋",
  "郭可馨", "高浩宇", "孙子涵", "周梓豪", "杨嘉懿", "张天佑", "罗宇航", "何晨曦",
  "朱奕辰", "徐欣怡", "黄家栋", "陈明轩", "王思远", "马子涵", "林梓豪", "胡嘉懿",
  "吴天佑", "赵博文", "刘泽洋", "李沐阳", "郭欣怡", "高家栋", "孙明轩", "周思远",
];

const AWAY_SAMPLE_NAMES = [
  "张宇航", "罗博文", "何泽洋", "朱沐阳", "徐诗涵", "黄可馨", "陈浩宇", "王子涵",
  "马一诺", "林雨泽", "胡俊杰", "吴宇航", "赵晨曦", "刘奕辰", "李欣怡", "郭诗涵",
  "高可馨", "孙浩宇", "周子涵", "杨梓豪", "张嘉懿", "罗俊杰", "何宇航", "朱晨曦",
  "徐奕辰", "黄欣怡", "陈家栋", "王明轩", "马浩宇", "林子涵", "胡梓豪", "吴嘉懿",
];

function makeRoster(names) {
  return names.map((name, i) => ({
    number: i + 1,
    name,
    captain: i === 0,
  }));
}

/** 占位二维码 SVG（生产环境请替换为真实 QRCode 编码库） */
function qrSvg(value, size) {
  const cells = 25;
  const hash = (x, y) => {
    let h = 2166136261;
    const str = `${value}:${x}:${y}`;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 2 === 0;
  };
  const isFinder = (r, c) => {
    const inBox = (br, bc) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
    if (inBox(0, 0) || inBox(0, cells - 7) || inBox(cells - 7, 0)) {
      const lr = r < 7 ? r : r - (cells - 7);
      const lc = c < 7 ? c : c - (cells - 7);
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return "black";
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return "black";
      return "white";
    }
    return null;
  };
  let rects = "";
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      const finder = isFinder(r, c);
      if (finder ? finder === "black" : hash(c, r)) {
        rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#111827"/>`;
      }
    }
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${cells} ${cells}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="${cells}" height="${cells}" fill="#fff"/>${rects}</svg>`;
}

function renderRoster(sideLabel, colorHex, titleLabel, teamName, jerseyLabel, roster) {
  const cells = roster
    .map(
      (p) =>
        `<div class="p-cell"><span class="chk chk-sm"></span><span class="p-no">${p.number}</span><span class="p-name">${p.name}${p.captain ? "(队)" : ""}</span></div>`
    )
    .join("");
  return `
    <div class="roster-card">
      <div class="roster-hd">
        <div class="roster-title">
          <span class="side-dot" style="background:${colorHex};">${sideLabel}</span>
          <strong>${titleLabel}　${teamName}</strong>
          <span class="muted">（${jerseyLabel} · ${roster.length} 人）</span>
        </div>
        <span class="muted">首发打 ✓</span>
      </div>
      <div class="roster-grid">${cells}</div>
    </div>
  `;
}

function stackCheck(label) {
  return `<span class="stk"><span class="chk"></span><span class="stk-lbl">${label}</span></span>`;
}

function renderRows(start, count) {
  return Array.from({ length: count }, (_, i) => {
    const seq = String(start + i).padStart(2, "0");
    return `
      <tr>
        <td class="seq">${seq}</td>
        <td><div class="stk-row">${stackCheck("主")}${stackCheck("客")}</div></td>
        <td class="write-cell"></td>
        <td>
          <div class="period-wrap">
            <span class="period-blank"></span>
            ${stackCheck("加时")}
          </div>
        </td>
        <td class="time-cell">:</td>
        <td><div class="stk-row">${stackCheck("进球")}${stackCheck("射偏")}</div></td>
        <td><div class="stk-row">${stackCheck("点进")}${stackCheck("点失")}</div></td>
        <td><div class="stk-row">${stackCheck("任进")}${stackCheck("乌龙")}</div></td>
        <td><div class="stk-row">${stackCheck("犯规")}${stackCheck("黄牌")}${stackCheck("红牌")}</div></td>
        <td class="write-cell"></td>
      </tr>
    `;
  }).join("");
}

function renderTable(start, count, variantClass) {
  return `
    <table class="log-table ${variantClass}">
      <thead>
        <tr>
          <th style="width:6.5mm;">序</th>
          <th style="width:16mm;">球队</th>
          <th style="width:13.5mm;">球衣号</th>
          <th style="width:19.5mm;">场节</th>
          <th style="width:25mm;">分 : 秒</th>
          <th style="width:20.5mm;">射门</th>
          <th style="width:20.5mm;">点球</th>
          <th style="width:21mm;">定位球 / 乌龙</th>
          <th style="width:31mm;">纪律</th>
          <th style="width:13.5mm;">换上</th>
        </tr>
      </thead>
      <tbody>${renderRows(start, count)}</tbody>
    </table>
  `;
}

export function buildMatchRecordSheetHtml(options = {}) {
  const {
    matchId = "F30001",
    matchCode = "2",
    schoolName = "济南市汉峪小学",
    competitionName = "第四届校长杯校园足球联赛",
    disciplineName = "四年级混合五人制",
    stageRound = "淘汰赛 · 1/4决赛",
    matchTime = "2026-11-25 11:20",
    venue = "东场地",
    formatText = "五人制 · 2×15′",
    homeTeam = "四年九班",
    awayTeam = "四年五班",
    homeJerseyLabel = "红色",
    awayJerseyLabel = "蓝色",
    homeJerseyHex = "#DC2626",
    awayJerseyHex = "#2563EB",
    homeRoster = makeRoster(HOME_SAMPLE_NAMES),
    awayRoster = makeRoster(AWAY_SAMPLE_NAMES),
    logoPath = path.resolve(__dirname, "健康活力大赛logo.svg"),
  } = options;

  const logoSvgRaw = fs.readFileSync(logoPath, "utf8");
  const logoDataUri = `data:image/svg+xml;base64,${Buffer.from(logoSvgRaw, "utf8").toString("base64")}`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<title>校园足球比赛现场记录单（A4正反双页模版 V1.4.5）</title>
<style>
  @page { size: A4 portrait; margin: 7mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, sans-serif;
    color: #111827;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    width: 196mm;
    height: 282mm;
    padding: 4.5mm 4.5mm 3.5mm;
    position: relative;
    display: flex;
    flex-direction: column;
    page-break-after: always;
    overflow: hidden;
  }
  .page:last-child { page-break-after: auto; }
  .fid { position: absolute; width: 3.4mm; height: 3.4mm; background: #111827; }
  .fid-tl { top: 0.6mm; left: 0.6mm; }
  .fid-tr { top: 0.6mm; right: 0.6mm; }
  .fid-bl { bottom: 0.6mm; left: 0.6mm; }
  .fid-br { bottom: 0.6mm; right: 0.6mm; }

  .p1-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 3mm;
    border-bottom: 1.2pt solid #111827;
    padding-bottom: 2.2mm;
  }
  .p1-top-l { flex: 1; min-width: 0; padding-left: 1.5mm; }
  .brand-row { display: flex; align-items: center; gap: 2mm; margin-bottom: 1.6mm; }
  .brand-logo { width: 7.4mm; height: 7.4mm; display: block; flex-shrink: 0; }
  .brand-title { font-size: 13pt; font-weight: 800; color: #030712; letter-spacing: 0.02em; }
  .brand-sub { font-size: 9pt; font-weight: 500; color: #374151; }
  .brand-doc-pill {
    background: #111827;
    color: #fff;
    font-size: 7.8pt;
    font-weight: 700;
    padding: 0.6mm 2.2mm;
    border-radius: 1mm;
  }
  .title-row { display: flex; align-items: baseline; gap: 2.4mm; flex-wrap: wrap; }
  .comp-name { font-size: 12pt; font-weight: 700; color: #030712; }
  .disc-name { font-size: 10.5pt; font-weight: 700; color: #111827; }
  .match-tag {
    background: #111827;
    color: #fff;
    font-size: 8.2pt;
    font-weight: 700;
    padding: 0.45mm 1.9mm;
    border-radius: 0.9mm;
  }
  .meta-line {
    margin-top: 1.5mm;
    font-size: 8.6pt;
    color: #1f2937;
    display: flex;
    gap: 3.6mm;
    flex-wrap: wrap;
    line-height: 1.35;
  }

  .qr-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.9mm;
    flex-shrink: 0;
    padding-right: 1mm;
  }
  .qr-cap { font-size: 7pt; color: #4b5563; text-align: center; white-space: nowrap; }

  .roster-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4mm; margin-top: 2.2mm; }
  .roster-card { border: 0.8pt solid #374151; border-radius: 1mm; padding: 1.6mm 2mm; }
  .roster-hd {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 0.7pt solid #d1d5db;
    padding-bottom: 1.1mm;
    margin-bottom: 1.4mm;
    font-size: 8.8pt;
  }
  .roster-title { display: flex; align-items: center; gap: 1.3mm; }
  .side-dot {
    display: inline-flex;
    width: 4.2mm;
    height: 4.2mm;
    border-radius: 50%;
    color: #fff;
    font-size: 7.2pt;
    font-weight: 700;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .muted { color: #6b7280; font-weight: 400; font-size: 7.5pt; }
  .roster-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.6mm 1.1mm; }
  .p-cell { display: flex; align-items: center; gap: 0.9mm; font-size: 8.1pt; line-height: 1.32; overflow: hidden; white-space: nowrap; }
  .p-no { font-family: monospace; font-weight: 700; color: #111827; min-width: 3.8mm; text-align: right; flex-shrink: 0; }
  .p-name { overflow: hidden; text-overflow: ellipsis; }

  .sec-block { margin: 2.2mm 0 1.4mm; }
  .sec-title { font-size: 9pt; font-weight: 700; color: #111827; }
  .sec-hint { margin-top: 0.6mm; font-size: 6.75pt; line-height: 1.38; color: #4b5563; }

  .log-table { width: 100%; border-collapse: collapse; table-layout: fixed; border: 1.1pt solid #111827; }
  .log-table th, .log-table td {
    border: 0.65pt solid #4b5563;
    text-align: center;
    padding: 0;
    vertical-align: middle;
    white-space: nowrap;
  }
  .log-table th {
    background: #f3f4f6;
    font-size: 8.1pt;
    font-weight: 700;
    height: 6.8mm;
    color: #111827;
  }
  .log-table-p1 tbody tr { height: 12.2mm; }
  .log-table-p2 tbody tr { height: 12.8mm; }

  .seq { font-family: monospace; font-size: 8.4pt; font-weight: 700; color: #374151; }
  .chk {
    display: inline-block;
    width: 3.4mm;
    height: 3.4mm;
    border: 0.85pt solid #111827;
    background: #fff;
    vertical-align: middle;
  }
  .chk-sm { width: 2.9mm; height: 2.9mm; border-width: 0.8pt; }
  .stk-row { display: flex; align-items: flex-end; justify-content: center; gap: 1.9mm; }
  .period-wrap { display: flex; align-items: center; justify-content: flex-end; height: 100%; padding: 0 2mm 0 1mm; gap: 1.5mm; }
  .period-blank { flex: 1; height: 100%; }
  .stk { display: inline-flex; flex-direction: column; align-items: center; gap: 0.7mm; }
  .stk-lbl { font-size: 7.1pt; line-height: 1; color: #1f2937; }
  .time-cell { font-family: monospace; font-size: 10pt; font-weight: 700; color: #374151; }
  .write-cell { background: #fff; }

  .summary-box {
    margin-top: 2.2mm;
    border: 0.9pt solid #111827;
    border-radius: 1mm;
    padding: 2.2mm 3mm;
    display: flex;
    flex-direction: column;
    gap: 1.9mm;
    font-size: 8.5pt;
  }
  .sum-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2mm; }
  .sum-group { display: flex; align-items: center; gap: 1.5mm; }
  .sum-group b { color: #111827; }
  .sum-sub { color: #4b5563; font-size: 7.6pt; }
  .num-box {
    display: inline-block;
    width: 12.5mm;
    height: 7.4mm;
    border: 0.9pt solid #111827;
    border-radius: 0.4mm;
    background: #fff;
    vertical-align: middle;
  }
  .chk-inline { display: inline-flex; align-items: center; gap: 1mm; margin-right: 2.2mm; font-size: 8.2pt; }
  .sum-divider { border-top: 0.6pt solid #e5e7eb; padding-top: 1.7mm; }

  .sign-row {
    margin-top: 2.6mm;
    padding-top: 1.2mm;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4mm;
    font-size: 8.5pt;
    color: #1f2937;
  }
  .sign-space { height: 7.5mm; }

  .p2-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 3mm;
    margin-bottom: 2.2mm;
  }
  .p2-top-l { flex: 1; min-width: 0; padding-left: 1.5mm; }
  .p2-pill-row { display: flex; align-items: center; gap: 2mm; margin-bottom: 1.4mm; }
  .p2-title { font-size: 10.5pt; font-weight: 800; color: #030712; }
  .p2-comp { font-size: 11pt; font-weight: 700; color: #030712; }
  .p2-meta { margin-top: 1.2mm; font-size: 8.5pt; color: #374151; }
  .p2-sub { margin-top: 1.4mm; font-size: 9pt; font-weight: 700; color: #111827; }

  .foot {
    margin-top: auto;
    border-top: 0.75pt solid #9ca3af;
    padding-top: 1.5mm;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.4pt;
    color: #374151;
  }
</style>
</head>
<body>
  <!-- 第 1 页（正面） -->
  <div class="page">
    <span class="fid fid-tl"></span><span class="fid fid-tr"></span><span class="fid fid-bl"></span><span class="fid fid-br"></span>

    <div class="p1-top">
      <div class="p1-top-l">
        <div class="brand-row">
          <img class="brand-logo" src="${logoDataUri}" alt="全国健康活力大赛" />
          <span class="brand-title">全国健康活力大赛</span>
          <span class="brand-sub">校园足球班级联赛</span>
          <span class="brand-doc-pill">比赛记录单</span>
        </div>
        <div class="title-row">
          <span class="comp-name">${competitionName}</span>
          <span class="disc-name">${disciplineName}</span>
          <span class="match-tag">场${matchCode}</span>
        </div>
        <div class="meta-line">
          <span>阶段：${stageRound}</span>
          <span>时间：${matchTime}</span>
          <span>场地：${venue}</span>
          <span>赛制：${formatText}</span>
        </div>
        <div class="meta-line">
          <span>承办校：${schoolName}</span>
          <span>主队：${homeTeam}</span>
          <span>客队：${awayTeam}</span>
        </div>
      </div>

      <div class="qr-col">
        ${qrSvg(`campus-fc://match/${matchId}?p=1`, 90)}
        <div class="qr-cap">场次 ${matchId} · 第 1 页</div>
      </div>
    </div>

    <div class="roster-wrap">
      ${renderRoster("主", homeJerseyHex, "主队名单", homeTeam, homeJerseyLabel, homeRoster)}
      ${renderRoster("客", awayJerseyHex, "客队名单", awayTeam, awayJerseyLabel, awayRoster)}
    </div>

    <div class="sec-block">
      <div class="sec-title">比赛事件流水（第 01–05 行，写满后翻到背面）</div>
      <div class="sec-hint">
        一行记一件事：先勾「球队（主/客）」，写球衣号、场节（填数字 1/2/3… 或 上/下；加时再勾加时）、分:秒并勾事件。球队事件（如未看清号）球衣号可留空；红/黄牌须填号。换人下场写「球衣号」、上场写「换上」，不勾事件。射偏＝射偏/被扑，任进＝任意球直接破门；写错划掉另起一行。
      </div>
    </div>

    ${renderTable(1, 5, "log-table-p1")}

    <div class="summary-box">
      <div class="sum-row">
        <div class="sum-group">
          <b>终场比分</b>
          <span>主队</span><span class="num-box"></span><span>:</span><span class="num-box"></span><span>客队</span>
        </div>
        <div class="sum-group">
          <b>点球比分</b><span class="sum-sub">（平局时填）</span>
          <span>主队</span><span class="num-box"></span><span>:</span><span class="num-box"></span><span>客队</span>
        </div>
      </div>

      <div class="sum-row sum-divider">
        <div class="sum-group">
          <b>角球数</b><span class="sum-sub">（选填，记入球队统计）</span>
          <span>主队</span><span class="num-box"></span><span>:</span><span class="num-box"></span><span>客队</span>
        </div>
        <div class="sum-group">
          <b>全场最佳</b>
          <span class="chk-inline"><span class="chk"></span>主队</span>
          <span class="chk-inline"><span class="chk"></span>客队</span>
          <span>球衣号</span><span class="num-box"></span>
        </div>
      </div>

      <div class="sum-row sum-divider">
        <div class="sum-group">
          <b>赛果</b>
          <span class="chk-inline"><span class="chk"></span>正常完赛</span>
          <span class="chk-inline"><span class="chk"></span>主队弃权</span>
          <span class="chk-inline"><span class="chk"></span>客队弃权</span>
        </div>
        <span class="muted">终场比分将与流水进球自动交叉核验</span>
      </div>
    </div>

    <div class="sign-row">
      <div><div>主裁判签字</div><div class="sign-space"></div></div>
      <div><div>记录员签字</div><div class="sign-space"></div></div>
      <div><div>主队领队签字</div><div class="sign-space"></div></div>
      <div><div>客队领队签字</div><div class="sign-space"></div></div>
    </div>

    <div class="foot">
      <span>拍照提示：纸面放平，光线均匀，四角黑块和右上角二维码完整入镜。</span>
      <strong>第 1 页 / 共 2 页（正面）</strong>
    </div>
  </div>

  <!-- 第 2 页（背面 · 续表 06–22 行） -->
  <div class="page">
    <span class="fid fid-tl"></span><span class="fid fid-tr"></span><span class="fid fid-bl"></span><span class="fid fid-br"></span>

    <div class="p2-top">
      <div class="p2-top-l">
        <div class="p2-pill-row">
          <span class="p2-title">比赛记录单 · 背面</span>
          <span class="match-tag">场${matchCode}</span>
        </div>
        <div><span class="p2-comp">${competitionName}</span>　<span class="disc-name">${disciplineName}</span></div>
        <div class="p2-meta">主队：${homeTeam}　　客队：${awayTeam}　　时间：${matchTime}</div>
        <div class="p2-sub">比赛事件流水（续，第 06–22 行）</div>
      </div>

      <div class="qr-col">
        ${qrSvg(`campus-fc://match/${matchId}?p=2`, 90)}
        <div class="qr-cap">场次 ${matchId} · 第 2 页</div>
      </div>
    </div>

    ${renderTable(6, 17, "log-table-p2")}

    <div class="foot">
      <span>拍照提示：纸面放平，光线均匀，四角黑块和右上角二维码完整入镜。正面和背面各拍一张。</span>
      <strong>第 2 页 / 共 2 页（背面）</strong>
    </div>
  </div>
</body>
</html>`;
}

// CLI 直接运行入口
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const htmlOut = "/tmp/match-record-sheet-v145.html";
  const pdfOut = path.resolve(__dirname, "比赛现场记录单-A4双页模版预览_V1.4.5.pdf");

  const html = buildMatchRecordSheetHtml();
  fs.writeFileSync(htmlOut, html, "utf8");
  console.log(`临时 HTML 已生成：${htmlOut}`);

  const chromeCandidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "google-chrome",
    "chromium",
  ];
  const chromeBin = chromeCandidates.find((p) => (p.startsWith("/") ? fs.existsSync(p) : false));
  if (chromeBin) {
    execFileSync(chromeBin, [
      "--headless=new",
      "--disable-gpu",
      "--no-pdf-header-footer",
      `--print-to-pdf=${pdfOut}`,
      `file://${htmlOut}`,
    ]);
    console.log(`PDF 已生成：${pdfOut}`);
  } else {
    console.log("未在默认路径找到 Chrome，请用浏览器打开生成的 HTML 并打印导出 A4 PDF。");
  }
}
