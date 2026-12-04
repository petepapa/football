import * as React from "react";
import {
  CORNER_BOXES,
  FOUL_BOXES,
  MISSED_SHOT_BOXES,
  SUDDEN_DEATH_ROUNDS,
  computeRecordSheetLayout,
  qrPayloadFor,
  shortCodeFor,
  type RecordSheetData,
  type RecordSheetLeaf,
  type RecordSheetPlayer,
  type RecordSheetTeam,
} from "./recordSheetModel";

/**
 * 记录单打印样式：全部采用毫米单位，保证打印出的方格为精确物理尺寸。
 * 预览与打印窗口共用同一份样式字符串。
 */
export const RECORD_SHEET_CSS = `
.rs-doc { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif; color: #000; }
.rs-doc * { box-sizing: border-box; }
.rs-page { position: relative; width: 210mm; height: 297mm; padding: 9mm 9mm 8mm; background: #fff; overflow: hidden; display: flex; flex-direction: column; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.rs-fid { position: absolute; width: 6mm; height: 6mm; background: #000; }
.rs-fid.tl { top: 3mm; left: 3mm; } .rs-fid.tr { top: 3mm; right: 3mm; }
.rs-fid.bl { bottom: 3mm; left: 3mm; } .rs-fid.br { bottom: 3mm; right: 3mm; }
.rs-mono { font-family: "SF Mono", Menlo, Consolas, "Roboto Mono", monospace; }
.rs-muted { color: #555; }

/* 表头 */
.rs-head { display: flex; justify-content: space-between; gap: 4mm; padding-bottom: 2.2mm; border-bottom: 0.5mm solid #000; }
.rs-head-main { min-width: 0; flex: 1; }
.rs-eyebrow { font-size: 2.6mm; color: #444; letter-spacing: 0.1mm; display: flex; gap: 2mm; align-items: center; }
.rs-side-tag { display: inline-block; border: 0.3mm solid #000; padding: 0.2mm 1.4mm; font-weight: 700; color: #000; font-size: 2.5mm; }
.rs-title { font-size: 5.2mm; font-weight: 800; line-height: 1.2; margin-top: 0.8mm; }
.rs-meta { font-size: 2.85mm; line-height: 1.55; margin-top: 0.6mm; }
.rs-meta b { font-weight: 700; }
.rs-vs { display: flex; align-items: center; gap: 2.4mm; margin-top: 1.2mm; font-size: 3.4mm; font-weight: 700; }
.rs-vs .rs-vs-x { font-size: 2.8mm; font-weight: 500; color: #555; }
.rs-swatch { display: inline-block; width: 3mm; height: 3mm; border: 0.25mm solid #000; vertical-align: -0.4mm; margin-right: 0.8mm; }
.rs-jersey { font-size: 2.6mm; font-weight: 500; color: #333; }
.rs-qr { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; flex-shrink: 0; text-align: center; }
.rs-qr-code { font-size: 2.3mm; font-weight: 700; margin-top: 0.6mm; white-space: nowrap; }
.rs-qr-page { font-size: 2.3mm; color: #333; white-space: nowrap; }

.rs-head-slim { align-items: center; }
.rs-head-slim .rs-title { font-size: 3.8mm; margin-top: 0.4mm; }

/* 通用格子 */
.rs-chk { display: inline-block; width: 3.6mm; height: 3.6mm; border: 0.3mm solid #222; background: #fff; vertical-align: middle; }
.rs-digit { display: inline-flex; }
.rs-digit i { display: inline-block; width: 5mm; height: 6mm; border: 0.3mm solid #222; background: #fff; }
.rs-digit i + i { border-left-width: 0.15mm; border-left-color: #888; }
.rs-digit.lg i { width: 7mm; height: 8.5mm; border-width: 0.4mm; }
.rs-digit.lg i + i { border-left-width: 0.15mm; }
.rs-opt { display: inline-flex; align-items: center; gap: 0.8mm; white-space: nowrap; }

/* 比分条 */
.rs-score { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2mm 3mm; margin-top: 2.4mm; padding: 2mm 3mm; border: 0.3mm solid #000; }
.rs-score-group { display: flex; align-items: center; gap: 1.4mm; font-size: 2.9mm; }
.rs-score-group .rs-label { font-weight: 700; margin-right: 0.6mm; white-space: nowrap; }
.rs-score-colon { font-size: 4mm; font-weight: 700; padding: 0 0.4mm; }
.rs-score-sub { font-size: 2.3mm; color: #555; display: block; text-align: center; }
.rs-result { display: flex; gap: 2.2mm; font-size: 2.8mm; }
.rs-score.compact .rs-result { flex-direction: column; gap: 0.8mm; }
.rs-cont-banner { margin-top: 2.4mm; padding: 1.6mm 3mm; border: 0.3mm dashed #000; font-size: 3mm; font-weight: 700; }

/* 阵容 */
.rs-rosters { display: grid; grid-template-columns: 1fr 1fr; gap: 3.5mm; margin-top: 2.6mm; align-items: start; }
.rs-scratch { flex: 1; min-height: 0; margin-top: 2.6mm; border: 0.3mm dashed #777; padding: 1.4mm 2mm; font-size: 2.5mm; color: #555; }
.rs-fill { flex: 1; }
.rs-team { display: flex; flex-direction: column; min-width: 0; }
.rs-team-head { display: flex; align-items: center; justify-content: space-between; height: 7mm; padding: 0 2mm; background: #000; color: #fff; }
.rs-team-head .rs-team-name { font-size: 3.3mm; font-weight: 800; }
.rs-team-head .rs-team-side { font-size: 2.5mm; font-weight: 700; border: 0.25mm solid #fff; padding: 0 1.2mm; margin-right: 1.6mm; }
.rs-team-head .rs-team-meta { font-size: 2.5mm; }
.rs-team-head .rs-swatch { border-color: #fff; }
.rs-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.rs-table th { font-size: 2.4mm; font-weight: 700; border: 0.25mm solid #000; padding: 0.6mm 0.4mm; background: #e9e9e9; line-height: 1.15; }
.rs-table td { border: 0.2mm solid #555; padding: 0 0.6mm; font-size: 2.9mm; text-align: center; vertical-align: middle; }
.rs-table td.rs-left { text-align: left; }
.rs-num { font-weight: 800; font-size: 3.6mm; }
.rs-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rs-cap { display: inline-block; margin-left: 0.8mm; font-size: 2.2mm; font-weight: 800; border: 0.25mm solid #000; border-radius: 50%; width: 3.2mm; height: 3.2mm; line-height: 2.8mm; text-align: center; }
.rs-ticks { display: flex; justify-content: center; gap: 0.7mm; }
.rs-ticks .rs-chk { width: 3.3mm; height: 3.3mm; border-width: 0.25mm; }
.rs-suspended td { color: #666; background: repeating-linear-gradient(135deg, #fff 0 1.2mm, #eee 1.2mm 2.4mm); }
.rs-suspended .rs-name { text-decoration: line-through; }
.rs-suspended-tag { font-size: 2.3mm; font-weight: 700; border: 0.25mm solid #666; padding: 0 0.8mm; }
.rs-corner { display: flex; align-items: center; justify-content: space-between; margin-top: 1.6mm; padding: 1.4mm 2mm; border: 0.3mm solid #000; font-size: 2.8mm; font-weight: 700; }
.rs-corner .rs-ticks { gap: 0.9mm; }

/* 页脚 */
.rs-foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 3mm; margin-top: 2mm; padding-top: 1.4mm; border-top: 0.25mm solid #000; font-size: 2.35mm; line-height: 1.45; color: #222; }
.rs-foot b { color: #000; }
.rs-foot-right { text-align: right; white-space: nowrap; color: #444; }

/* 反面事件表 */
.rs-section-title { display: flex; align-items: baseline; justify-content: space-between; margin-top: 2.4mm; margin-bottom: 1.2mm; }
.rs-section-title h3 { margin: 0; font-size: 3.5mm; font-weight: 800; }
.rs-section-title span { font-size: 2.4mm; color: #333; }
.rs-events th { font-size: 2.3mm; padding: 0.5mm 0.2mm; }
.rs-events th.rs-group { background: #000; color: #fff; border-color: #000; }
.rs-events td { padding: 0 0.3mm; height: 7.6mm; }
.rs-events td.rs-seq { font-size: 2.6mm; font-weight: 700; color: #333; }
.rs-events tr.rs-example td { height: 7mm; color: #8a8a8a; background: #f6f6f6; }
.rs-events tr.rs-example .rs-chk, .rs-events tr.rs-example .rs-digit i { border-color: #b5b5b5; background: transparent; }
.rs-events tr.rs-example .rs-chk.on { background: #b5b5b5; }
.rs-hand { display: inline-flex; }
.rs-hand i { display: inline-flex; align-items: center; justify-content: center; width: 5mm; height: 6mm; border: 0.3mm solid #b5b5b5; font-style: normal; font-size: 3.6mm; font-weight: 600; color: #8a8a8a; font-family: "Bradley Hand", "Segoe Print", "Kaiti SC", cursive; }
.rs-hand i + i { border-left-width: 0.15mm; }
.rs-period { display: flex; justify-content: center; gap: 1mm; }
.rs-period .rs-opt { font-size: 2.4mm; flex-direction: column; gap: 0.2mm; }

/* 点球大战 */
.rs-shootout { margin-top: 2.4mm; border: 0.3mm solid #000; }
.rs-shootout-head { display: flex; justify-content: space-between; align-items: center; padding: 1mm 2mm; background: #000; color: #fff; font-size: 2.8mm; font-weight: 700; }
.rs-shootout-head span { font-weight: 500; font-size: 2.4mm; }
.rs-shootout-grid { display: grid; grid-template-columns: 1fr 1fr; }
.rs-shootout-grid .rs-table td { height: 7.4mm; }
.rs-shootout-grid > div + div { border-left: 0.3mm solid #000; }

/* 全场最佳 + 签字 */
.rs-mvp { display: flex; align-items: center; gap: 3mm; margin-top: 2.4mm; padding: 1.8mm 3mm; border: 0.3mm solid #000; font-size: 2.9mm; }
.rs-mvp .rs-label { font-weight: 800; font-size: 3.2mm; }
.rs-sign { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 2.4mm; border: 0.3mm solid #000; }
.rs-sign > div { height: 15mm; padding: 1.2mm 2mm; display: flex; flex-direction: column; justify-content: space-between; font-size: 2.7mm; font-weight: 700; }
.rs-sign > div + div { border-left: 0.25mm solid #000; }
.rs-sign small { font-size: 2.2mm; font-weight: 400; color: #555; }
.rs-notes { margin-top: 2.4mm; border: 0.3mm solid #000; padding: 1.2mm 2mm; height: 12mm; font-size: 2.5mm; color: #333; }
.rs-spacer { flex: 1; }

@media screen {
  .rs-preview .rs-page { box-shadow: 0 1px 2px rgba(0,0,0,0.06), 0 12px 32px -12px rgba(0,0,0,0.28); margin: 0 auto 8mm; }
}
@media print {
  @page { size: A4 portrait; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .rs-page { page-break-after: always; break-after: page; }
  .rs-page:last-child { page-break-after: auto; break-after: auto; }
}
`;

/* ───────────────────────── 基础元素 ───────────────────────── */

/** 根据载荷生成确定性二维码 SVG（原型示意，含三大定位角；正式版替换为标准 QR 编码） */
export function SheetQr({ value, sizeMm = 18 }: { value: string; sizeMm?: number }) {
  const cells = 25;
  const hash = (x: number, y: number) => {
    let h = 2166136261;
    const str = `${value}:${x}:${y}`;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 2 === 0;
  };
  const finder = (r: number, c: number): boolean | null => {
    const boxes: [number, number][] = [
      [0, 0],
      [0, cells - 7],
      [cells - 7, 0],
    ];
    for (const [br, bc] of boxes) {
      if (r >= br - 1 && r <= br + 7 && c >= bc - 1 && c <= bc + 7) {
        if (r < br || r > br + 6 || c < bc || c > bc + 6) return false;
        const lr = r - br;
        const lc = c - bc;
        if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
        return lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
      }
    }
    return null;
  };
  const rects: React.ReactNode[] = [];
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      const f = finder(r, c);
      if (f === null ? hash(c, r) : f) {
        rects.push(<rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#000" />);
      }
    }
  }
  return (
    <svg
      width={`${sizeMm}mm`}
      height={`${sizeMm}mm`}
      viewBox={`0 0 ${cells + 2} ${cells + 2}`}
      shapeRendering="crispEdges"
      aria-label={`记录单二维码 ${value}`}
    >
      <rect width={cells + 2} height={cells + 2} fill="#fff" />
      {rects}
    </svg>
  );
}

const Chk = ({ on }: { on?: boolean }) => <span className={on ? "rs-chk on" : "rs-chk"} />;

const Digits = ({ n = 2, lg }: { n?: number; lg?: boolean }) => (
  <span className={lg ? "rs-digit lg" : "rs-digit"}>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} />
    ))}
  </span>
);

/** 示例行中的"手写"数字 */
const Hand = ({ text }: { text: string }) => (
  <span className="rs-hand">
    {text.split("").map((ch, i) => (
      <i key={i}>{ch.trim()}</i>
    ))}
  </span>
);

const Fiducials = () => (
  <>
    <span className="rs-fid tl" />
    <span className="rs-fid tr" />
    <span className="rs-fid bl" />
    <span className="rs-fid br" />
  </>
);

/* ───────────────────────── 正面 ───────────────────────── */

function FrontHeader({
  data,
  page,
  total,
  isFirst,
}: {
  data: RecordSheetData;
  page: number;
  total: number;
  isFirst: boolean;
}) {
  return (
    <header className="rs-head">
      <div className="rs-head-main">
        <div className="rs-eyebrow">
          <span className="rs-side-tag">正面 · 阵容与计数{isFirst ? "" : "（名单续页）"}</span>
          <span>{data.host} · 比赛记录单</span>
        </div>
        <div className="rs-title">{data.competitionName}</div>
        <div className="rs-meta">
          <b>{data.disciplineName}</b>（{data.formatLabel}）· {data.stageLabel} · <b>场{data.matchCode}</b>
          <br />
          <b>
            {data.dateLabel} {data.timeLabel}
          </b>{" "}
          · {data.venueLabel} · {data.durationLabel}
        </div>
        <div className="rs-vs">
          <span>
            <span className="rs-side-tag">主</span> {data.home.name}
            <span className="rs-jersey">
              {" "}
              <span className="rs-swatch" style={{ background: data.home.jersey.hex }} />
              {data.home.jersey.label}
            </span>
          </span>
          <span className="rs-vs-x">VS</span>
          <span>
            <span className="rs-side-tag">客</span> {data.away.name}
            <span className="rs-jersey">
              {" "}
              <span className="rs-swatch" style={{ background: data.away.jersey.hex }} />
              {data.away.jersey.label}
            </span>
          </span>
        </div>
      </div>
      <div className="rs-qr">
        <SheetQr value={qrPayloadFor(data.matchId, page, total)} sizeMm={19} />
        <div className="rs-qr-code rs-mono">{shortCodeFor(data.matchId, data.matchCode)}</div>
        <div className="rs-qr-page">
          第 {page} / {total} 页 · 正面
        </div>
      </div>
    </header>
  );
}

function ScoreStrip({ data }: { data: RecordSheetData }) {
  const pair = (label: string, sub?: string) => (
    <div className="rs-score-group">
      <span className="rs-label">{label}</span>
      <span>
        <Digits lg />
        <span className="rs-score-sub">主</span>
      </span>
      <span className="rs-score-colon">:</span>
      <span>
        <Digits lg />
        <span className="rs-score-sub">客</span>
      </span>
      {sub && <span className="rs-muted" style={{ fontSize: "2.3mm" }}>{sub}</span>}
    </div>
  );
  return (
    <div className={data.isKnockout ? "rs-score compact" : "rs-score"}>
      {pair("半场")}
      {pair("全场", data.hasExtraTime ? "含加时" : undefined)}
      {data.isKnockout && pair("点球大战")}
      <div className="rs-result">
        <span className="rs-opt">
          <Chk /> 正常完赛
        </span>
        <span className="rs-opt">
          <Chk /> 主队弃权
        </span>
        <span className="rs-opt">
          <Chk /> 客队弃权
        </span>
      </div>
    </div>
  );
}

function RosterTable({
  team,
  players,
  rowHeightMm,
  showCorner,
  totalPlayers,
}: {
  team: RecordSheetTeam;
  players: RecordSheetPlayer[];
  rowHeightMm: number;
  showCorner: boolean;
  totalPlayers: number;
}) {
  return (
    <div className="rs-team">
      <div className="rs-team-head">
        <span style={{ display: "flex", alignItems: "center", minWidth: 0 }}>
          <span className="rs-team-side">{team.side === "home" ? "主队" : "客队"}</span>
          <span className="rs-team-name">{team.name}</span>
        </span>
        <span className="rs-team-meta">
          <span className="rs-swatch" style={{ background: team.jersey.hex }} />
          {team.jersey.label} · 共 {totalPlayers} 人
        </span>
      </div>
      <table className="rs-table">
        <colgroup>
          <col style={{ width: "7.5mm" }} />
          <col style={{ width: "9mm" }} />
          <col />
          <col style={{ width: `${MISSED_SHOT_BOXES * 4 + 1.6}mm` }} />
          <col style={{ width: `${FOUL_BOXES * 4 + 1.6}mm` }} />
        </colgroup>
        <thead>
          <tr>
            <th>首发</th>
            <th>号码</th>
            <th>姓名</th>
            <th>射门未进</th>
            <th>犯规</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) =>
            p.suspended ? (
              <tr key={p.id} className="rs-suspended" style={{ height: `${rowHeightMm}mm` }}>
                <td>—</td>
                <td className="rs-num rs-mono">{String(p.number).padStart(2, "0")}</td>
                <td className="rs-left rs-name">{p.name}</td>
                <td colSpan={2}>
                  <span className="rs-suspended-tag">停赛 · 不得上场</span>
                </td>
              </tr>
            ) : (
              <tr key={p.id} style={{ height: `${rowHeightMm}mm` }}>
                <td>
                  <Chk />
                </td>
                <td className="rs-num rs-mono">{String(p.number).padStart(2, "0")}</td>
                <td className="rs-left">
                  <span className="rs-name">{p.name}</span>
                  {p.captain && <span className="rs-cap">C</span>}
                </td>
                <td>
                  <span className="rs-ticks">
                    {Array.from({ length: MISSED_SHOT_BOXES }, (_, i) => (
                      <Chk key={i} />
                    ))}
                  </span>
                </td>
                <td>
                  <span className="rs-ticks">
                    {Array.from({ length: FOUL_BOXES }, (_, i) => (
                      <Chk key={i} />
                    ))}
                  </span>
                </td>
              </tr>
            )
          )}
          {players.length === 0 && (
            <tr style={{ height: `${rowHeightMm}mm` }}>
              <td colSpan={5} className="rs-muted">
                本页无续名单
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {showCorner && (
        <div className="rs-corner">
          <span>{team.side === "home" ? "主队" : "客队"}角球</span>
          <span className="rs-ticks">
            {Array.from({ length: CORNER_BOXES }, (_, i) => (
              <Chk key={i} />
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

function FrontPage({
  data,
  leaf,
  total,
}: {
  data: RecordSheetData;
  leaf: RecordSheetLeaf;
  total: number;
}) {
  const page = leaf.leafIndex * 2 - 1;
  const rows = Math.max(leaf.homePlayers.length, leaf.awayPlayers.length, 1);
  // 可用高度约 196mm（首张），行高在 5.4mm–7.6mm 之间自适应
  const avail = leaf.isFirst ? 194 : 222;
  const rowHeightMm = Math.min(7.6, Math.max(5.4, avail / Math.max(rows, 14)));
  return (
    <section className="rs-page">
      <Fiducials />
      <FrontHeader data={data} page={page} total={total} isFirst={leaf.isFirst} />
      {leaf.isFirst ? (
        <ScoreStrip data={data} />
      ) : (
        <div className="rs-cont-banner">
          名单续页 · 第 {leaf.leafIndex} 张：续接上一张未列完的球员（比分与签字仍以第 1 张 / 最后一张为准）
        </div>
      )}
      <div className="rs-rosters">
        <RosterTable
          team={data.home}
          players={leaf.homePlayers}
          rowHeightMm={rowHeightMm}
          showCorner={leaf.isFirst}
          totalPlayers={data.home.players.length}
        />
        <RosterTable
          team={data.away}
          players={leaf.awayPlayers}
          rowHeightMm={rowHeightMm}
          showCorner={leaf.isFirst}
          totalPlayers={data.away.players.length}
        />
      </div>
      {rows <= 24 ? (
        <div className="rs-scratch">
          现场速记区（不参与识别）：比赛中可先在此草记，赛后再誊写到反面关键事件表。
        </div>
      ) : (
        <div className="rs-fill" />
      )}
      <footer className="rs-foot">
        <div>
          <b>计数规则：</b>首发打✓；射门未进、犯规、角球每发生一次勾 1 格，从左往右勾，格子用完在行尾写「+数字」。
          <br />
          <b>进球、点球、任意球、乌龙、红黄牌、换人</b>请记在<b>反面</b>关键事件表，正面不重复计数。
        </div>
        <div className="rs-foot-right">
          请双面打印 · 沿长边翻页
          <br />
          模板 RS-2 · 场{data.matchCode}
        </div>
      </footer>
    </section>
  );
}

/* ───────────────────────── 反面 ───────────────────────── */

function BackHeader({ data, page, total }: { data: RecordSheetData; page: number; total: number }) {
  return (
    <header className="rs-head rs-head-slim">
      <div className="rs-head-main">
        <div className="rs-eyebrow">
          <span className="rs-side-tag">反面 · 关键事件与签字</span>
          <span>
            {data.competitionName} · {data.disciplineName}
          </span>
        </div>
        <div className="rs-title">
          场{data.matchCode} · 主 {data.home.name} vs 客 {data.away.name}
          <span className="rs-muted" style={{ fontSize: "2.8mm", fontWeight: 500, marginLeft: "2mm" }}>
            {data.dateLabel} {data.timeLabel} · {data.venueLabel}
          </span>
        </div>
      </div>
      <div className="rs-qr" style={{ flexDirection: "row", gap: "2mm", alignItems: "center" }}>
        <div style={{ textAlign: "right" }}>
          <div className="rs-qr-code rs-mono">{shortCodeFor(data.matchId, data.matchCode)}</div>
          <div className="rs-qr-page">
            第 {page} / {total} 页 · 反面
          </div>
        </div>
        <SheetQr value={qrPayloadFor(data.matchId, page, total)} sizeMm={14} />
      </div>
    </header>
  );
}

function EventTable({
  data,
  startNo,
  rows,
  showExample,
}: {
  data: RecordSheetData;
  startNo: number;
  rows: number;
  showExample: boolean;
}) {
  const periodCount = data.periodTokens.length;
  const periodWidth = Math.max(10, periodCount * 4.6 + 1.5);
  const PeriodCells = ({ on }: { on?: number }) => (
    <span className="rs-period">
      {data.periodTokens.map((t, i) => (
        <span key={t} className="rs-opt">
          <Chk on={on === i} />
          {t}
        </span>
      ))}
    </span>
  );

  return (
    <table className="rs-table rs-events">
      <colgroup>
        <col style={{ width: "6mm" }} />
        <col style={{ width: "12mm" }} />
        <col style={{ width: "12mm" }} />
        <col style={{ width: `${periodWidth}mm` }} />
        <col style={{ width: "12mm" }} />
        <col style={{ width: "12mm" }} />
        <col />
        <col />
        <col />
        <col />
        <col />
        <col />
        <col />
        <col style={{ width: "13mm" }} />
        <col style={{ width: "8mm" }} />
      </colgroup>
      <thead>
        <tr>
          <th rowSpan={2}>序</th>
          <th rowSpan={2}>
            主队
            <br />
            号码
          </th>
          <th rowSpan={2}>
            客队
            <br />
            号码
          </th>
          <th rowSpan={2}>场节</th>
          <th colSpan={2}>本节计时</th>
          <th colSpan={5} className="rs-group">
            射门得分（只勾一项）
          </th>
          <th colSpan={2} className="rs-group">
            纪律
          </th>
          <th rowSpan={2}>
            换人
            <br />
            换上号码
          </th>
          <th rowSpan={2}>作废</th>
        </tr>
        <tr>
          <th>分</th>
          <th>秒</th>
          <th>进球</th>
          <th>点球进</th>
          <th>点球未进</th>
          <th>
            任意球
            <br />
            直接破门
          </th>
          <th>乌龙</th>
          <th>黄牌</th>
          <th>红牌</th>
        </tr>
      </thead>
      <tbody>
        {showExample && (
          <>
            <tr className="rs-example">
              <td className="rs-seq">例</td>
              <td>
                <Hand text="07" />
              </td>
              <td>
                <Digits />
              </td>
              <td>
                <PeriodCells on={0} />
              </td>
              <td>
                <Hand text="12" />
              </td>
              <td>
                <Hand text="30" />
              </td>
              <td>
                <Chk on />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Digits />
              </td>
              <td>
                <Chk />
              </td>
            </tr>
            <tr className="rs-example">
              <td className="rs-seq">例</td>
              <td>
                <Digits />
              </td>
              <td>
                <Hand text="15" />
              </td>
              <td>
                <PeriodCells on={1} />
              </td>
              <td>
                <Hand text="05" />
              </td>
              <td>
                <Digits />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Chk />
              </td>
              <td>
                <Hand text="23" />
              </td>
              <td>
                <Chk />
              </td>
            </tr>
          </>
        )}
        {Array.from({ length: rows }, (_, i) => (
          <tr key={i}>
            <td className="rs-seq">{startNo + i}</td>
            <td>
              <Digits />
            </td>
            <td>
              <Digits />
            </td>
            <td>
              <PeriodCells />
            </td>
            <td>
              <Digits />
            </td>
            <td>
              <Digits />
            </td>
            <td>
              <Chk />
            </td>
            <td>
              <Chk />
            </td>
            <td>
              <Chk />
            </td>
            <td>
              <Chk />
            </td>
            <td>
              <Chk />
            </td>
            <td>
              <Chk />
            </td>
            <td>
              <Chk />
            </td>
            <td>
              <Digits />
            </td>
            <td>
              <Chk />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ShootoutBlock({ data }: { data: RecordSheetData }) {
  const total = data.penaltyRounds + SUDDEN_DEATH_ROUNDS;
  const half = Math.ceil(total / 2);
  const col = (from: number, to: number) => (
    <div>
      <table className="rs-table">
        <colgroup>
          <col style={{ width: "11mm" }} />
          <col />
          <col />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th>轮次</th>
            <th>主队号码</th>
            <th>进 / 失</th>
            <th>客队号码</th>
            <th>进 / 失</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: to - from }, (_, i) => {
            const r = from + i + 1;
            const sudden = r > data.penaltyRounds;
            return (
              <tr key={r}>
                <td style={{ fontSize: "2.5mm", fontWeight: 700 }}>{sudden ? `加${r - data.penaltyRounds}` : r}</td>
                <td>
                  <Digits />
                </td>
                <td>
                  <span className="rs-opt" style={{ gap: "1.4mm" }}>
                    <Chk />进 <Chk />失
                  </span>
                </td>
                <td>
                  <Digits />
                </td>
                <td>
                  <span className="rs-opt" style={{ gap: "1.4mm" }}>
                    <Chk />进 <Chk />失
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  return (
    <div className="rs-shootout">
      <div className="rs-shootout-head">
        点球大战（仅常规时间{data.hasExtraTime ? "及加时" : ""}战平时填写）
        <span>
          前 {data.penaltyRounds} 轮按顺序主罚；仍平进入突然死亡（加1–加{SUDDEN_DEATH_ROUNDS}）· 点球大战进球不计入射手榜
        </span>
      </div>
      <div className="rs-shootout-grid">
        {col(0, half)}
        {col(half, total)}
      </div>
    </div>
  );
}

function BackPage({
  data,
  leaf,
  total,
}: {
  data: RecordSheetData;
  leaf: RecordSheetLeaf;
  total: number;
}) {
  const page = leaf.leafIndex * 2;
  return (
    <section className="rs-page">
      <Fiducials />
      <BackHeader data={data} page={page} total={total} />
      <div className="rs-section-title">
        <h3>关键事件记录{leaf.isFirst ? "" : "（续）"}</h3>
        <span>
          一行只记一件事 · 号码只填所属队一侧 · 乌龙填犯错球员本队号码 · 换人行：号码格写<b>换下</b>、右侧写<b>换上</b>，不勾事件
        </span>
      </div>
      <EventTable data={data} startNo={leaf.eventStartNo} rows={leaf.eventRows} showExample={leaf.isFirst} />

      {leaf.isLast && data.isKnockout && <ShootoutBlock data={data} />}

      {leaf.isLast ? (
        <>
          <div className="rs-mvp">
            <span className="rs-label">全场最佳</span>
            <span className="rs-opt">
              主队号码 <Digits />
            </span>
            <span className="rs-muted">或</span>
            <span className="rs-opt">
              客队号码 <Digits />
            </span>
            <span className="rs-muted" style={{ fontSize: "2.4mm" }}>
              （只填一侧 · 须为本场上场球员）
            </span>
          </div>
          <div className="rs-sign">
            {["主裁判", "记录员", "主队领队", "客队领队"].map((r) => (
              <div key={r}>
                <span>{r}签字</span>
                <small>签字时间 ____ : ____</small>
              </div>
            ))}
          </div>
          <div className="rs-notes">备注 / 异常说明（伤病、申诉、名单外球员等，仅随原图存档，不参与识别）：</div>
        </>
      ) : (
        <div className="rs-spacer" />
      )}

      <footer className="rs-foot" style={{ marginTop: leaf.isLast ? "auto" : "2mm" }}>
        <div>
          <b>填写说明：</b>使用黑色签字笔；数字一格写一个（个位数前补 0，如 07）；勾选打 ✓ 或涂满方格；
          写错请勾该行「作废」并另起一行，<b>不要涂改</b>。计时记本节秒表时间，系统自动换算全场累计时间。
        </div>
        <div className="rs-foot-right">
          模板 RS-2
          <br />
          场{data.matchCode} · 第 {page}/{total} 页
        </div>
      </footer>
    </section>
  );
}

/* ───────────────────────── 文档 ───────────────────────── */

/** 渲染一场比赛的全部页（固定偶数页：每张纸 = 正面 + 反面） */
export function RecordSheetPages({ data }: { data: RecordSheetData }) {
  const layout = computeRecordSheetLayout(data);
  return (
    <>
      {layout.leaves.map((leaf) => (
        <React.Fragment key={leaf.leafIndex}>
          <FrontPage data={data} leaf={leaf} total={layout.totalPages} />
          <BackPage data={data} leaf={leaf} total={layout.totalPages} />
        </React.Fragment>
      ))}
    </>
  );
}

/** 批量文档：多场比赛顺序拼接，每场均为偶数页，双面打印不会错位 */
export function RecordSheetDocument({ sheets }: { sheets: RecordSheetData[] }) {
  return (
    <div className="rs-doc">
      {sheets.map((s) => (
        <RecordSheetPages key={s.matchId} data={s} />
      ))}
    </div>
  );
}
