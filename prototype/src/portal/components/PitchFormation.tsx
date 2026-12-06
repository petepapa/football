import { type Student } from "@/lib/data";
import { getJerseyColor, type MatchExecutionRecord } from "@/lib/prototypeStore";
import { maskPlayerName } from "../portalUtils";

interface PitchNode {
  label: string;
  number: string;
  surname: string;
  x: number;
  y: number;
  captain?: boolean;
  goals: number;
  yellow: number;
  red: number;
}

function buildSideNodes(
  starters: string[],
  roster: Student[],
  exec: MatchExecutionRecord,
  side: "home" | "away"
): PitchNode[] {
  const isHome = side === "home";
  const coords = isHome
    ? [
        { x: 58, y: 170 },
        { x: 138, y: 98 },
        { x: 138, y: 242 },
        { x: 215, y: 170 },
        { x: 274, y: 170 },
      ]
    : [
        { x: 582, y: 170 },
        { x: 502, y: 98 },
        { x: 502, y: 242 },
        { x: 425, y: 170 },
        { x: 366, y: 170 },
      ];

  return starters.slice(0, 5).map((label, idx) => {
    const matched = /^(\d+)号\s*(.+)$/.exec(label);
    const num = matched ? matched[1] : String(idx + 1);
    const rawName = matched ? matched[2] : label;
    const stu = roster.find((s) => `${s.number}号 ${s.name}` === label || s.name === rawName);
    const evs = exec.events.filter((ev) => ev.team === side && ev.player === label);
    const goals = evs.filter(
      (ev) => ev.type === "goal" || ev.type === "free_kick_goal" || ev.type === "penalty_goal"
    ).length;
    const yellow = evs.filter((ev) => ev.type === "yellow").length;
    const red = evs.filter((ev) => ev.type === "red").length;
    const pos = coords[idx] ?? coords[coords.length - 1];

    return {
      label,
      number: num,
      surname: rawName,
      x: pos.x,
      y: pos.y,
      captain: stu?.captain,
      goals,
      yellow,
      red,
    };
  });
}

export function PitchFormation({
  homeName,
  awayName,
  homeStarters,
  awayStarters,
  homeRoster,
  awayRoster,
  exec,
}: {
  homeName: string;
  awayName: string;
  homeStarters: string[];
  awayStarters: string[];
  homeRoster: Student[];
  awayRoster: Student[];
  exec: MatchExecutionRecord;
}) {
  const homeJersey = getJerseyColor(exec.homeJersey, "red");
  const awayJersey = getJerseyColor(exec.awayJersey, "blue");

  const homeNodes = buildSideNodes(homeStarters, homeRoster, exec, "home");
  const awayNodes = buildSideNodes(awayStarters, awayRoster, exec, "away");

  const renderNodes = (nodes: PitchNode[], jersey: ReturnType<typeof getJerseyColor>) =>
    nodes.map((n) => {
      const display = maskPlayerName(n.surname);
      return (
        <g key={`${n.label}-${n.x}-${n.y}`} transform={`translate(${n.x}, ${n.y})`}>
          <circle
            r="17"
            fill={jersey.hex}
            stroke={n.captain ? "#FBBF24" : "#ffffff"}
            strokeWidth={n.captain ? "3" : "2"}
          />
          <text
            y="4.5"
            textAnchor="middle"
            fill={jersey.textHex}
            fontSize="12"
            fontWeight="800"
            fontFamily="ui-monospace, monospace"
          >
            {n.number}
          </text>
          {n.captain && (
            <g transform="translate(13, -13)">
              <circle r="6.5" fill="#FBBF24" stroke="#0F172A" strokeWidth="1" />
              <text y="3" textAnchor="middle" fill="#0F172A" fontSize="8" fontWeight="900">
                C
              </text>
            </g>
          )}
          {n.goals > 0 && (
            <g transform="translate(-14, -13)">
              <circle r="7" fill="#009944" stroke="#ffffff" strokeWidth="1.2" />
              <text y="3" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="800">
                {n.goals}
              </text>
            </g>
          )}
          {(n.yellow > 0 || n.red > 0) && (
            <rect
              x="10"
              y="7"
              width="7"
              height="10"
              rx="1.5"
              fill={n.red > 0 ? "#DC2626" : "#FBBF24"}
              stroke="#0F172A"
              strokeWidth="0.8"
            />
          )}
          <rect
            x="-27"
            y="21"
            width="54"
            height="16"
            rx="8"
            fill="rgba(15, 23, 42, 0.72)"
          />
          <text y="32" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="700">
            {display}
          </text>
        </g>
      );
    });

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D1E7DA] bg-[#ffffff] shadow-[0_6px_20px_-10px_rgba(4,120,87,0.16)]">
      <div className="flex items-center justify-between border-b border-[#D1E7DA] bg-[#ECFDF5] px-4 py-2.5 text-[12px] font-bold text-[#047857]">
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-3 w-3 rounded-full border border-black/15"
            style={{ backgroundColor: homeJersey.hex }}
          />
          {homeName}（主）
        </span>
        <span className="text-[11px] font-extrabold">五人制首发阵型</span>
        <span className="flex items-center gap-2">
          {awayName}（客）
          <span
            className="inline-block h-3 w-3 rounded-full border border-black/15"
            style={{ backgroundColor: awayJersey.hex }}
          />
        </span>
      </div>

      <svg viewBox="0 0 640 340" className="block w-full">
        <defs>
          <linearGradient id="sunny-turf" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
        </defs>
        <rect width="640" height="340" fill="url(#sunny-turf)" />
        {[0, 2, 4, 6].map((i) => (
          <rect key={i} x={i * 80} y="0" width="80" height="340" fill="#ffffff" fillOpacity="0.06" />
        ))}
        <g stroke="#ffffff" strokeOpacity="0.58" strokeWidth="2" fill="none">
          <rect x="20" y="18" width="600" height="304" rx="4" />
          <line x1="320" y1="18" x2="320" y2="322" />
          <circle cx="320" cy="170" r="46" />
          <circle cx="320" cy="170" r="3" fill="#ffffff" fillOpacity="0.7" />
          <rect x="20" y="88" width="72" height="164" />
          <rect x="548" y="88" width="72" height="164" />
          <path d="M 92 132 A 38 38 0 0 1 92 208" />
          <path d="M 548 132 A 38 38 0 0 0 548 208" />
        </g>

        {renderNodes(homeNodes, homeJersey)}
        {renderNodes(awayNodes, awayJersey)}
      </svg>
    </div>
  );
}
