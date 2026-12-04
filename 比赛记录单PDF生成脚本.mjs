/**
 * 全国健康活力大赛 · 校园足球比赛现场记录单（A4 正反双页）HTML & PDF 生成脚本
 *
 * 使用方式：
 *   1. 确保同目录下存在 `健康活力大赛logo.svg`
 *   2. 运行 `node 比赛记录单PDF生成脚本.mjs`
 *      - 输出同目录 `比赛现场记录单-A4双页模版预览.html`
 *      - 若本机已安装 Chrome/Chromium，自动调用 headless 打印输出 `比赛现场记录单-A4双页模版预览.pdf`
 *
 * OCR/OMR 关键物理尺寸（固定毫米坐标，便于模板配准）：
 *   - 纸张：A4 竖版 210mm × 297mm，页边距 7mm，有效框体 196mm × 282mm
 *   - 四角定位锚点：3mm × 3mm 实心黑块，距框体四角内缩 1.2mm
 *   - OMR 勾选方块：2.6mm × 2.6mm，线宽 0.85pt
 *   - 手写数字框：背号 8.2mm × 5.2mm；分/秒 6.6mm × 5.2mm；换上背号 7.2mm × 5.2mm；终场比分 9mm × 6.5mm
 *   - 事件流水行高：8.1mm（表头 5.8mm），正面 01–12 行，背面续页 13–41 行
 *   - 二维码内容：`campus-fc://match/{matchId}?p=1`（正面）/ `?p=2`（背面）
 *   - 注：脚本内 qrSvg() 为原型占位图，生产环境请替换为标准 QRCode 库（如 qrcode / qrcode-generator）
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SURNAMES = ["李", "王", "张", "刘", "陈", "杨", "赵", "黄", "周", "吴", "徐", "孙", "胡", "朱", "高", "林"];
const GIVENS = ["明轩", "浩宇", "思远", "子涵", "一诺", "梓豪", "雨泽", "嘉懿", "俊杰", "天佑", "宇航", "博文", "晨曦", "泽洋", "奕辰", "沐阳"];

function makeRoster(count, seed) {
  return Array.from({ length: count }, (_, i) => ({
    number: i + 1,
    name: SURNAMES[(i * 3 + seed) % SURNAMES.length] + GIVENS[(i * 5 + seed) % GIVENS.length],
    captain: i === 0,
    banned: i === 6 && seed === 2,
  }));
}

/** 占位二维码 SVG（生产环境请替换为真实 QRCode 编码库） */
function qrSvg(value, size) {
  const cells = 21;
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

function renderRoster(sideLabel, colorHex, teamName, jerseyLabel, roster) {
  const cells = [...roster, null, null]
    .map((p) => {
      if (!p) {
        return `<div class="p-cell"><span class="chk"></span><span class="p-spare">[ &nbsp; ] _____</span></div>`;
      }
      return `<div class="p-cell ${p.banned ? "p-banned" : ""}"><span class="chk"></span><span class="p-no">${String(p.number).padStart(2, "0")}</span><span class="p-name">${p.name}${p.captain ? "(队)" : ""}${p.banned ? "[停]" : ""}</span></div>`;
    })
    .join("");
  return `
    <div class="roster-card">
      <div class="roster-hd">
        <div class="roster-title">
          <span class="side-dot" style="background:${colorHex};">${sideLabel}</span>
          <strong>${teamName}</strong>
          <span class="muted">（${jerseyLabel} · ${roster.length}人）</span>
        </div>
        <span class="muted">勾 □ = 首发</span>
      </div>
      <div class="roster-grid">${cells}</div>
    </div>
  `;
}

function renderRows(start, count) {
  return Array.from({ length: count }, (_, i) => {
    const seq = String(start + i).padStart(2, "0");
    return `
      <tr>
        <td class="seq">${seq}</td>
        <td><span class="nbox nbox-no"></span></td>
        <td><span class="nbox nbox-no"></span></td>
        <td><span class="chk-i"><span class="chk"></span>上</span><span class="chk-i"><span class="chk"></span>下</span><span class="chk-i"><span class="chk"></span>加</span></td>
        <td><span class="nbox nbox-tm"></span><span class="colon">:</span><span class="nbox nbox-tm"></span></td>
        <td><span class="chk-i"><span class="chk"></span>进</span><span class="chk-i"><span class="chk"></span>未</span></td>
        <td><span class="chk-i"><span class="chk"></span>进</span><span class="chk-i"><span class="chk"></span>未</span></td>
        <td><span class="chk-i"><span class="chk"></span>任进</span><span class="chk-i"><span class="chk"></span>角</span><span class="chk-i"><span class="chk"></span>乌</span></td>
        <td><span class="chk-i"><span class="chk"></span>犯</span><span class="chk-i"><span class="chk"></span>黄</span><span class="chk-i"><span class="chk"></span>红</span></td>
        <td><span class="chk-i"><span class="chk"></span>换</span><span class="sub-in">上<span class="nbox nbox-sub"></span></span></td>
      </tr>
    `;
  }).join("");
}

function renderTable(start, count) {
  return `
    <table class="log-table">
      <thead>
        <tr>
          <th style="width:6mm;">序</th>
          <th style="width:11mm;">主号</th>
          <th style="width:11mm;">客号</th>
          <th style="width:24mm;">场节</th>
          <th style="width:19.5mm;">分 : 秒</th>
          <th style="width:18mm;">射门</th>
          <th style="width:18mm;">点球</th>
          <th style="width:28mm;">定位球 / 乌龙</th>
          <th style="width:24.5mm;">纪律</th>
          <th>换人（左填下场）</th>
        </tr>
      </thead>
      <tbody>${renderRows(start, count)}</tbody>
    </table>
  `;
}

export function buildMatchRecordSheetHtml(options = {}) {
  const {
    matchId = "m5",
    matchCode = "2",
    schoolName = "济南市汉峪小学",
    competitionName = "第四届校长杯校园足球联赛",
    disciplineName = "四年级混合五人制",
    stageRound = "淘汰赛 · 8 进 4",
    matchTime = "2026-11-25 11:20",
    venue = "东场地",
    formatText = "五人制 · 2×15′",
    homeTeam = "四9",
    awayTeam = "四5",
    homeJerseyLabel = "红色",
    awayJerseyLabel = "蓝色",
    homeJerseyHex = "#DC2626",
    awayJerseyHex = "#2563EB",
    homeRoster = makeRoster(32, 1),
    awayRoster = makeRoster(32, 2),
    logoPath = path.resolve(__dirname, "健康活力大赛logo.svg"),
  } = options;

  const logoSvgRaw = fs.readFileSync(logoPath, "utf8");
  const logoDataUri = `data:image/svg+xml;base64,${Buffer.from(logoSvgRaw, "utf8").toString("base64")}`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<title>校园足球比赛现场记录单（A4正反双页模版）</title>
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
    border: 1.4pt solid #111827;
    padding: 5.5mm 5.5mm 4.5mm;
    position: relative;
    display: flex;
    flex-direction: column;
    page-break-after: always;
    overflow: hidden;
  }
  .page:last-child { page-break-after: auto; }
  .fid { position: absolute; width: 3mm; height: 3mm; background: #111827; }
  .fid-tl { top: 1.2mm; left: 1.2mm; }
  .fid-tr { top: 1.2mm; right: 1.2mm; }
  .fid-bl { bottom: 1.2mm; left: 1.2mm; }
  .fid-br { bottom: 1.2mm; right: 1.2mm; }

  .brand-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 3mm;
    border-bottom: 0.75pt solid #d1d5db;
    padding-bottom: 1.8mm;
    margin-bottom: 1.8mm;
  }
  .brand-left { display: flex; align-items: center; gap: 2mm; }
  .brand-logo { width: 8.5mm; height: 8.5mm; display: block; flex-shrink: 0; }
  .brand-title { font-size: 11pt; font-weight: 700; letter-spacing: 0.04em; color: #030712; }
  .brand-sep { width: 0.8pt; height: 3.8mm; background: #d1d5db; display: inline-block; }
  .brand-sub { font-size: 8.5pt; font-weight: 500; color: #374151; }
  .brand-doc-pill { background: #111827; color: #fff; font-size: 7.5pt; font-weight: 600; padding: 0.5mm 1.8mm; border-radius: 0.8mm; }
  .brand-school { font-size: 8pt; color: #4b5563; flex-shrink: 0; }

  .top-hd {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 3mm;
    border-bottom: 1.1pt solid #111827;
    padding-bottom: 1.8mm;
  }
  .top-l { flex: 1; min-width: 0; }
  .title-row { display: flex; align-items: baseline; gap: 2.5mm; flex-wrap: wrap; }
  .comp-name { font-size: 11.5pt; font-weight: 700; color: #030712; }
  .disc-name { font-size: 9.5pt; font-weight: 600; color: #1f2937; }
  .match-tag { background: #111827; color: #fff; font-size: 8.5pt; font-weight: 700; padding: 0.5mm 2mm; border-radius: 1mm; font-family: monospace; }
  .meta-row { margin-top: 1.2mm; font-size: 8.5pt; color: #374151; display: flex; gap: 3.5mm; flex-wrap: wrap; }
  .qr-box { display: flex; align-items: center; gap: 1.8mm; border: 0.7pt solid #9ca3af; border-radius: 1.2mm; padding: 1mm 1.5mm; flex-shrink: 0; }
  .qr-txt { font-size: 7pt; line-height: 1.25; color: #374151; }
  .qr-txt b { color: #111827; font-size: 7.5pt; }

  .roster-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5mm; margin-top: 2.2mm; }
  .roster-card { border: 0.75pt solid #6b7280; border-radius: 1mm; padding: 1.5mm 2mm; }
  .roster-hd { display: flex; justify-content: space-between; align-items: center; border-bottom: 0.6pt solid #d1d5db; padding-bottom: 1mm; margin-bottom: 1mm; font-size: 8pt; }
  .roster-title { display: flex; align-items: center; gap: 1.2mm; }
  .side-dot { display: inline-flex; width: 3.8mm; height: 3.8mm; border-radius: 50%; color: #fff; font-size: 7pt; font-weight: 700; align-items: center; justify-content: center; }
  .muted { color: #6b7280; font-weight: 400; font-size: 7.2pt; }
  .roster-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.6mm 1.2mm; }
  .p-cell { display: flex; align-items: center; gap: 0.9mm; font-size: 7.4pt; line-height: 1.3; overflow: hidden; white-space: nowrap; }
  .p-banned { color: #9ca3af; text-decoration: line-through; }
  .p-no { font-family: monospace; font-weight: 700; width: 3.8mm; flex-shrink: 0; }
  .p-name { overflow: hidden; text-overflow: ellipsis; }
  .p-spare { color: #9ca3af; font-size: 6.8pt; }

  .sec-bar { display: flex; justify-content: space-between; align-items: baseline; margin: 2.2mm 0 1mm; font-size: 7.5pt; color: #4b5563; }
  .sec-bar b { color: #111827; font-size: 8pt; }

  .log-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  .log-table th, .log-table td { border: 0.65pt solid #6b7280; text-align: center; padding: 0; vertical-align: middle; white-space: nowrap; }
  .log-table th { background: #f3f4f6; font-size: 7.5pt; font-weight: 700; height: 5.8mm; }
  .log-table tbody tr { height: 8.1mm; }
  .seq { font-family: monospace; font-size: 7.5pt; color: #6b7280; }
  .chk { display: inline-block; width: 2.6mm; height: 2.6mm; border: 0.85pt solid #111827; background: #fff; vertical-align: middle; margin-right: 0.5mm; }
  .chk-i { display: inline-flex; align-items: center; font-size: 7.2pt; margin: 0 0.6mm; white-space: nowrap; }
  .nbox { display: inline-block; border: 0.85pt solid #374151; border-radius: 0.6mm; background: #fff; vertical-align: middle; }
  .nbox-no { width: 8.2mm; height: 5.2mm; }
  .nbox-tm { width: 6.6mm; height: 5.2mm; }
  .nbox-sub { width: 7.2mm; height: 5.2mm; margin-left: 0.6mm; }
  .colon { font-family: monospace; font-weight: 700; margin: 0 0.5mm; font-size: 8.5pt; }
  .sub-in { display: inline-flex; align-items: center; font-size: 7.4pt; margin-left: 0.8mm; }

  .p2-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 0.9pt solid #6b7280;
    padding-bottom: 1.5mm;
    margin-bottom: 2mm;
    font-size: 8.5pt;
  }
  .p2-left { display: flex; align-items: center; gap: 2mm; }
  .p2-tag { background: #e5e7eb; padding: 0.5mm 1.8mm; border-radius: 0.8mm; font-family: monospace; font-weight: 700; font-size: 7.8pt; }
  .p2-qr { display: flex; align-items: center; gap: 1.5mm; font-family: monospace; font-size: 7pt; color: #6b7280; }

  .summary-box {
    margin-top: 2.5mm;
    border: 0.9pt solid #374151;
    border-radius: 1.2mm;
    background: #f9fafb;
    padding: 2.2mm 3mm;
    display: flex;
    flex-direction: column;
    gap: 2mm;
    font-size: 8.5pt;
  }
  .sum-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2mm; }
  .sum-group { display: flex; align-items: center; gap: 1.5mm; font-weight: 700; }
  .score-box { display: inline-block; width: 9mm; height: 6.5mm; border: 1.1pt solid #111827; border-radius: 0.8mm; background: #fff; vertical-align: middle; }
  .pen-box { display: inline-block; width: 7mm; height: 5.5mm; border: 0.9pt solid #374151; border-radius: 0.6mm; background: #fff; vertical-align: middle; }
  .sum-divider { border-top: 0.6pt solid #d1d5db; padding-top: 1.8mm; }

  .sign-row {
    margin-top: 2.8mm;
    border-top: 0.8pt solid #9ca3af;
    padding-top: 2.5mm;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 3mm;
    font-size: 8.5pt;
  }
  .sign-line { border-bottom: 0.7pt solid #374151; height: 5.5mm; margin-top: 1mm; }

  .foot {
    margin-top: auto;
    padding-top: 1.5mm;
    display: flex;
    justify-content: space-between;
    font-size: 7pt;
    color: #6b7280;
  }
  .foot strong { color: #111827; }
</style>
</head>
<body>
  <!-- 第 1 页（正面） -->
  <div class="page">
    <span class="fid fid-tl"></span><span class="fid fid-tr"></span><span class="fid fid-bl"></span><span class="fid fid-br"></span>

    <div class="brand-bar">
      <div class="brand-left">
        <img class="brand-logo" src="${logoDataUri}" alt="全国健康活力大赛" />
        <span class="brand-title">全国健康活力大赛</span>
        <span class="brand-sep"></span>
        <span class="brand-sub">校园足球班级联赛</span>
        <span class="brand-doc-pill">比赛记录单</span>
      </div>
      <span class="brand-school">承办校：${schoolName}</span>
    </div>

    <div class="top-hd">
      <div class="top-l">
        <div class="title-row">
          <span class="comp-name">${competitionName}</span>
          <span class="disc-name">${disciplineName}</span>
          <span class="match-tag">场${matchCode}</span>
        </div>
        <div class="meta-row">
          <span><b>阶段轮次：</b>${stageRound}</span>
          <span><b>时间：</b>${matchTime}</span>
          <span><b>场地：</b>${venue}</span>
          <span><b>赛制：</b>${formatText}</span>
        </div>
      </div>
      <div class="qr-box">
        ${qrSvg(`campus-fc://match/${matchId}?p=1`, 42)}
        <div class="qr-txt">
          <b>APP 扫码</b><br/>直达本场<br/>P1 · ${matchId}
        </div>
      </div>
    </div>

    <div class="roster-wrap">
      ${renderRoster("主", homeJerseyHex, homeTeam, homeJerseyLabel, homeRoster)}
      ${renderRoster("客", awayJerseyHex, awayTeam, awayJerseyLabel, awayRoster)}
    </div>

    <div class="sec-bar">
      <b>比赛事件流水记录（01–12）</b>
      <span>填法：每行填「主号」或「客号」其一 → 勾事件方块；换人左填下场号、右填上场号；任进=任意球直接破门；乌=乌龙球</span>
    </div>
    ${renderTable(1, 12)}

    <div class="summary-box">
      <div class="sum-row">
        <div class="sum-group">
          <span>终场比分：主 ${homeTeam}</span>
          <span class="score-box"></span>
          <span>:</span>
          <span class="score-box"></span>
          <span>${awayTeam} 客</span>
        </div>
        <div style="display:flex;align-items:center;gap:1.2mm;font-size:8pt;">
          <span style="color:#4b5563;">点球比分（淘汰赛平局填）：</span>
          <span class="pen-box"></span><span>:</span><span class="pen-box"></span>
        </div>
        <div style="display:flex;align-items:center;gap:2.2mm;font-size:8pt;">
          <span class="chk-i"><span class="chk"></span>正常</span>
          <span class="chk-i"><span class="chk"></span>主弃</span>
          <span class="chk-i"><span class="chk"></span>客弃</span>
        </div>
      </div>

      <div class="sum-row sum-divider">
        <div class="sum-group">
          <span>全场最佳（MVP）：</span>
          <span class="chk-i"><span class="chk"></span>主队（${homeTeam}）</span>
          <span class="chk-i"><span class="chk"></span>客队（${awayTeam}）</span>
          <span style="margin-left:1.5mm;">球衣号 <span class="pen-box" style="width:8.5mm;"></span></span>
        </div>
        <span class="muted">终场比分将与流水进球数自动交叉核验</span>
      </div>
    </div>

    <div class="sign-row">
      <div>主裁判签字<div class="sign-line"></div></div>
      <div>记录员签字<div class="sign-line"></div></div>
      <div>主队领队签字<div class="sign-line"></div></div>
      <div>客队领队签字<div class="sign-line"></div></div>
    </div>

    <div class="foot">
      <span>拍单提示：保持纸面平整、四角黑块完整入镜；常规场次仅拍本页即可完成识别</span>
      <strong>第 1 页 / 共 2 页（正面 · 超过 12 条请翻至背面续写）</strong>
    </div>
  </div>

  <!-- 第 2 页（背面 · 纯续页流水，无冗余大表头，支持正反打印） -->
  <div class="page">
    <span class="fid fid-tl"></span><span class="fid fid-tr"></span><span class="fid fid-bl"></span><span class="fid fid-br"></span>

    <div class="p2-strip">
      <div class="p2-left">
        <span class="p2-tag">场${matchCode} · 续页（背面）</span>
        <strong>${homeTeam}（主） vs ${awayTeam}（客）</strong>
        <span class="muted">事件流水续表（13–41）</span>
      </div>
      <div class="p2-qr">
        <span>P2 · ${matchId}</span>
        ${qrSvg(`campus-fc://match/${matchId}?p=2`, 26)}
      </div>
    </div>

    ${renderTable(13, 29)}

    <div class="foot">
      <span>仅当正面 12 行写满时翻至本页续写，拍单时连同正面一并扫描自动合并</span>
      <strong>第 2 页 / 共 2 页（背面 · 正反面打印）</strong>
    </div>
  </div>
</body>
</html>`;
}

// CLI 直接运行入口
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const htmlOut = path.resolve(__dirname, "比赛现场记录单-A4双页模版预览.html");
  const pdfOut = path.resolve(__dirname, "比赛现场记录单-A4双页模版预览.pdf");

  const html = buildMatchRecordSheetHtml();
  fs.writeFileSync(htmlOut, html, "utf8");
  console.log(`HTML 已生成：${htmlOut}`);

  const chromeCandidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "google-chrome",
    "chromium",
  ];
  const chromeBin = chromeCandidates.find((p) => p.startsWith("/") ? fs.existsSync(p) : false);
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
