import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  Lock,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { DisciplineSwitcher } from "@/components/layout/DisciplineSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { stages, type MatchItem } from "@/lib/data";
import {
  computeDisciplineMvps,
  computeDisciplineScorers,
  getDisciplineAwardPlan,
  getMatchExecution,
  getMatchWinnerLoser,
  getMergedMatches,
  getRosterForEntry,
  isPlaceholderTeamName,
  saveDisciplineAwardPlan,
  simulateDisciplineFinish,
  usePrototypeState,
  type AwardRecipient,
  type AwardRecipientKind,
  type CustomAwardItem,
  type DataAwardItem,
  type DisciplineAwardPlan,
  type TeamRankAwardItem,
} from "@/lib/prototypeStore";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface RoundRobinStandingRow {
  rank: number;
  team: string;
  played: number;
  win: number;
  draw: number;
  loss: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  tied?: boolean;
}

interface RankSlot {
  rank: number;
  defaultTitle: string;
  teams: string[];
  settled: boolean;
  tied?: boolean;
  detailText: string;
}

interface DataCandidate {
  id: string;
  label: string;
  subLabel: string;
  metric: string;
  primaryScore: number;
  secondaryNote: string;
}

const CUSTOM_PRESETS: { title: string; kind: AwardRecipientKind }[] = [
  { title: "体育道德风尚奖", kind: "team" },
  { title: "最佳组织奖", kind: "team" },
  { title: "精神文明奖", kind: "team" },
  { title: "最佳啦啦队", kind: "team" },
  { title: "优秀运动员", kind: "player" },
  { title: "拼搏之星", kind: "player" },
  { title: "进步之星", kind: "player" },
  { title: "优秀指导老师", kind: "staff" },
  { title: "优秀领队", kind: "staff" },
  { title: "优秀裁判员", kind: "staff" },
];

const KIND_META: Record<AwardRecipientKind, { label: string; badgeVariant: "info" | "success" | "warning" }> = {
  team: { label: "团队奖", badgeVariant: "info" },
  player: { label: "学生个人", badgeVariant: "success" },
  staff: { label: "教职 / 裁判", badgeVariant: "warning" },
};

function computeRoundRobinStandings(
  teams: string[],
  matches: MatchItem[],
  pointsRule: { win: number; draw: number; loss: number }
): RoundRobinStandingRow[] {
  const map = new Map<string, Omit<RoundRobinStandingRow, "rank">>();
  teams.forEach((t) => {
    map.set(t, { team: t, played: 0, win: 0, draw: 0, loss: 0, gf: 0, ga: 0, gd: 0, pts: 0 });
  });
  matches.forEach((m) => {
    const rec = getMatchExecution(m.id);
    if (rec.state !== "FINISHED") return;
    const hs = rec.homeScore ?? 0;
    const as = rec.awayScore ?? 0;
    const h = map.get(m.home);
    const a = map.get(m.away);
    if (!h || !a) return;
    h.played += 1;
    a.played += 1;
    h.gf += hs;
    h.ga += as;
    a.gf += as;
    a.ga += hs;
    h.gd = h.gf - h.ga;
    a.gd = a.gf - a.ga;
    if (hs > as) {
      h.win += 1;
      h.pts += pointsRule.win;
      a.loss += 1;
      a.pts += pointsRule.loss;
    } else if (hs < as) {
      a.win += 1;
      a.pts += pointsRule.win;
      h.loss += 1;
      h.pts += pointsRule.loss;
    } else {
      h.draw += 1;
      a.draw += 1;
      h.pts += pointsRule.draw;
      a.pts += pointsRule.draw;
    }
  });
  const sorted = Array.from(map.values()).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
  return sorted.map((row, idx, arr) => {
    const prev = arr[idx - 1];
    const next = arr[idx + 1];
    const samePrev = prev && prev.pts === row.pts && prev.gd === row.gd && prev.gf === row.gf;
    const sameNext = next && next.pts === row.pts && next.gd === row.gd && next.gf === row.gf;
    return {
      ...row,
      rank: idx + 1,
      tied: Boolean(samePrev || sameNext),
    };
  });
}

function buildDefaultTeamAwards(isRoundRobin: boolean, rankCount: number, hasThirdPlace: boolean): TeamRankAwardItem[] {
  if (!isRoundRobin) {
    const list: TeamRankAwardItem[] = [
      { id: "ta-1", title: "冠军", ranks: [1], enabled: true },
      { id: "ta-2", title: "亚军", ranks: [2], enabled: true },
      { id: "ta-3", title: hasThirdPlace ? "季军" : "季军（并列）", ranks: [3], enabled: true },
    ];
    if (hasThirdPlace) {
      list.push({ id: "ta-4", title: "殿军", ranks: [4], enabled: true });
    }
    return list;
  }
  const initialCount = Math.min(4, Math.max(3, rankCount));
  return Array.from({ length: initialCount }, (_, i) => ({
    id: `ta-${i + 1}`,
    title: i === 0 ? "冠军（第 1 名）" : i === 1 ? "亚军（第 2 名）" : i === 2 ? "季军（第 3 名）" : `第 ${i + 1} 名`,
    ranks: [i + 1],
    enabled: true,
  }));
}

function buildInitialPlan(params: {
  disciplineId: string;
  isRoundRobin: boolean;
  rankCount: number;
  hasThirdPlace: boolean;
  goalTop?: DataCandidate;
  mvpTop?: DataCandidate;
  gkTop?: DataCandidate;
}): DisciplineAwardPlan {
  const toRec = (c?: DataCandidate): AwardRecipient[] =>
    c ? [{ id: c.id, label: c.label, subLabel: c.subLabel, metric: c.metric }] : [];

  return {
    disciplineId: params.disciplineId,
    status: "draft",
    version: 0,
    teamAwards: buildDefaultTeamAwards(params.isRoundRobin, params.rankCount, params.hasThirdPlace),
    dataAwards: [
      {
        id: "da-goals",
        metricKey: "goals",
        title: "金靴奖（最佳射手）",
        enabled: true,
        recipients: toRec(params.goalTop),
        isManualOverride: false,
      },
      {
        id: "da-mvp",
        metricKey: "mvp",
        title: "金球奖（最佳球员 / MVP）",
        enabled: true,
        recipients: toRec(params.mvpTop),
        isManualOverride: false,
      },
      {
        id: "da-gk",
        metricKey: "goalkeeper",
        title: "金手套奖（最佳守门员）",
        enabled: true,
        recipients: toRec(params.gkTop),
        isManualOverride: false,
      },
    ],
    customAwards: [
      { id: "ca-fairplay", title: "体育道德风尚奖", kind: "team", recipients: [] },
      { id: "ca-outstanding", title: "优秀运动员", kind: "player", recipients: [] },
    ],
    logs: [],
  };
}

export function AwardsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { disciplines, entries, closedDisciplineIds, matchRecords, awardPlans } = usePrototypeState();

  const initialId = searchParams.get("discipline") || disciplines[0]?.id || "d1";
  const [disciplineId, setDisciplineId] = React.useState(initialId);

  React.useEffect(() => {
    const param = searchParams.get("discipline");
    if (param && disciplines.some((d) => d.id === param)) {
      setDisciplineId(param);
    }
  }, [disciplines, searchParams]);

  const currentDiscipline = disciplines.find((d) => d.id === disciplineId) ?? disciplines[0];
  const dEntries = React.useMemo(
    () => entries.filter((e) => e.disciplineId === currentDiscipline.id),
    [entries, currentDiscipline.id]
  );
  const dStages = React.useMemo(
    () => stages.filter((s) => s.disciplineId === currentDiscipline.id).sort((a, b) => a.seq - b.seq),
    [currentDiscipline.id]
  );
  const lastStage = dStages[dStages.length - 1];
  const isRoundRobinFinal = lastStage?.format === "循环赛";

  const mergedMatches = getMergedMatches();
  const allMatches = React.useMemo(
    () => mergedMatches.filter((m) => m.disciplineId === currentDiscipline.id && m.status !== "locked"),
    [mergedMatches, currentDiscipline.id]
  );
  const finishedMatches = React.useMemo(
    () => allMatches.filter((m) => getMatchExecution(m.id).state === "FINISHED"),
    [allMatches, matchRecords]
  );
  const unfinishedCount = allMatches.length - finishedMatches.length;

  // 计算团队名次（淘汰赛 4 名次 / 循环赛全排名）
  const teamRankModel = React.useMemo(() => {
    if (isRoundRobinFinal && lastStage) {
      const sMatches = allMatches.filter((m) => m.stageId === lastStage.id);
      const rawTeams = Array.from(new Set(sMatches.flatMap((m) => [m.home, m.away])));
      const teams = rawTeams.length > 0 ? rawTeams : dEntries.map((e) => e.shortName);
      const stageFinished = sMatches.length > 0 && sMatches.every((m) => getMatchExecution(m.id).state === "FINISHED");
      const standings = computeRoundRobinStandings(teams, sMatches, currentDiscipline.rules.pointsRule);
      const rankSlots: RankSlot[] = standings.map((row) => {
        const isPlaceholder = isPlaceholderTeamName(row.team);
        return {
          rank: row.rank,
          defaultTitle: row.rank === 1 ? "冠军" : row.rank === 2 ? "亚军" : row.rank === 3 ? "季军" : `第 ${row.rank} 名`,
          teams: isPlaceholder ? [] : [row.team],
          settled: stageFinished && !isPlaceholder,
          tied: row.tied,
          detailText: isPlaceholder
            ? `上游占位（${row.team}）`
            : stageFinished
            ? `${row.pts} 分 · 净胜 ${row.gd >= 0 ? `+${row.gd}` : row.gd}`
            : `暂列 ${row.pts} 分（尚有未完赛场次）`,
        };
      });
      return {
        isRoundRobin: true,
        hasThirdPlaceMatch: false,
        standings,
        rankSlots,
        otherTeams: [] as string[],
      };
    }

    const finalMatch =
      allMatches.find((m) => m.stageId === lastStage?.id && m.round === "决赛") ??
      allMatches.find((m) => m.round === "决赛");
    const thirdMatch =
      allMatches.find((m) => m.stageId === lastStage?.id && m.round === "季军赛") ??
      allMatches.find((m) => m.round === "季军赛");
    const semiMatches = allMatches.filter(
      (m) => (lastStage ? m.stageId === lastStage.id : true) && m.round === "半决赛"
    );

    const finalRec = finalMatch ? getMatchExecution(finalMatch.id) : undefined;
    const finalRes = finalMatch && finalRec ? getMatchWinnerLoser(finalMatch, finalRec) : {};
    const finalDone = Boolean(finalRec?.state === "FINISHED" && finalRes.winner && finalRes.loser);

    const thirdRec = thirdMatch ? getMatchExecution(thirdMatch.id) : undefined;
    const thirdRes = thirdMatch && thirdRec ? getMatchWinnerLoser(thirdMatch, thirdRec) : {};
    const thirdDone = Boolean(thirdRec?.state === "FINISHED" && thirdRes.winner && thirdRes.loser);

    const hasThirdPlaceMatch = Boolean(thirdMatch);
    const rankSlots: RankSlot[] = [
      {
        rank: 1,
        defaultTitle: "冠军",
        teams: finalDone && finalRes.winner ? [finalRes.winner] : [],
        settled: finalDone,
        detailText: finalDone ? "决赛胜者" : finalMatch ? `待 场${finalMatch.code}（决赛）决出` : "待决赛决出",
      },
      {
        rank: 2,
        defaultTitle: "亚军",
        teams: finalDone && finalRes.loser ? [finalRes.loser] : [],
        settled: finalDone,
        detailText: finalDone ? "决赛负者" : finalMatch ? `待 场${finalMatch.code}（决赛）决出` : "待决赛决出",
      },
    ];

    if (hasThirdPlaceMatch) {
      rankSlots.push(
        {
          rank: 3,
          defaultTitle: "季军",
          teams: thirdDone && thirdRes.winner ? [thirdRes.winner] : [],
          settled: thirdDone,
          detailText: thirdDone ? "季军赛胜者" : thirdMatch ? `待 场${thirdMatch.code}（季军赛）决出` : "待季军赛决出",
        },
        {
          rank: 4,
          defaultTitle: "殿军",
          teams: thirdDone && thirdRes.loser ? [thirdRes.loser] : [],
          settled: thirdDone,
          detailText: thirdDone ? "季军赛负者" : thirdMatch ? `待 场${thirdMatch.code}（季军赛）决出` : "待季军赛决出",
        }
      );
    } else {
      const semiLosers = semiMatches
        .map((sm) => getMatchWinnerLoser(sm, getMatchExecution(sm.id)).loser)
        .filter((x): x is string => Boolean(x));
      const semisDone = semiMatches.length > 0 && semiLosers.length === semiMatches.length;
      rankSlots.push({
        rank: 3,
        defaultTitle: "季军（并列）",
        teams: semiLosers,
        settled: semisDone,
        tied: true,
        detailText: semisDone ? "半决赛负者并列第 3 名" : "不设季军赛 · 待半决赛决出",
      });
    }

    const podiumSet = new Set(rankSlots.flatMap((s) => s.teams));
    const otherTeams = dEntries.map((e) => e.shortName).filter((t) => !podiumSet.has(t));

    return {
      isRoundRobin: false,
      hasThirdPlaceMatch,
      standings: [] as RoundRobinStandingRow[],
      rankSlots,
      otherTeams,
    };
  }, [isRoundRobinFinal, lastStage, allMatches, dEntries, currentDiscipline.rules.pointsRule, matchRecords]);

  // 计算个人三大数据参考榜 Top 5（复用共享口径，金球奖补充出场/进球/球队名次作为依据）
  const dataLeaderboards = React.useMemo(() => {
    const teamRankLabelMap = new Map<string, string>();
    if (teamRankModel.isRoundRobin) {
      teamRankModel.standings.forEach((row) => {
        const label =
          row.rank === 1
            ? "冠军"
            : row.rank === 2
              ? "亚军"
              : row.rank === 3
                ? "季军"
                : `第 ${row.rank} 名`;
        teamRankLabelMap.set(row.team, label);
      });
    } else {
      teamRankModel.rankSlots.forEach((slot) => {
        if (!slot.settled) return;
        slot.teams.forEach((t) => teamRankLabelMap.set(t, slot.defaultTitle));
      });
    }

    const concededMap = new Map<string, { goalsAgainst: number; played: number }>();
    finishedMatches.forEach((m) => {
      const rec = getMatchExecution(m.id);
      const hs = rec.homeScore ?? 0;
      const as = rec.awayScore ?? 0;
      if (!isPlaceholderTeamName(m.home)) {
        const hStat = concededMap.get(m.home) ?? { goalsAgainst: 0, played: 0 };
        hStat.goalsAgainst += as;
        hStat.played += 1;
        concededMap.set(m.home, hStat);
      }
      if (!isPlaceholderTeamName(m.away)) {
        const aStat = concededMap.get(m.away) ?? { goalsAgainst: 0, played: 0 };
        aStat.goalsAgainst += hs;
        aStat.played += 1;
        concededMap.set(m.away, aStat);
      }
    });

    const rankedScorers = computeDisciplineScorers(currentDiscipline.id, allMatches);
    const topScorers = rankedScorers.slice(0, 5);
    const goalList: DataCandidate[] = topScorers.map((x) => {
      const notes: string[] = [];
      if (x.penaltyGoals > 0) notes.push(`含 ${x.penaltyGoals} 点球`);
      if (x.freeKickGoals > 0) notes.push(`含 ${x.freeKickGoals} 任意球`);
      notes.push(`出场 ${x.matchesPlayed} 场`);
      return {
        id: `goal:${x.team}|${x.player}`,
        label: x.player,
        subLabel: x.team,
        metric: `${x.goals} 球`,
        primaryScore: x.goals,
        secondaryNote: notes.join(" · "),
      };
    });
    const tiedGoalTop = rankedScorers
      .filter((x) => x.rank === 1)
      .slice(0, 5)
      .map((x) => goalList.find((g) => g.id === `goal:${x.team}|${x.player}`)!)
      .filter(Boolean);

    const rankedMvps = computeDisciplineMvps(currentDiscipline.id, allMatches);
    const topMvps = rankedMvps.slice(0, 5);
    const mvpList: DataCandidate[] = topMvps.map((x) => {
      const notes = [`出场 ${x.matchesPlayed} 场`];
      if (x.goals > 0) notes.push(`进 ${x.goals} 球`);
      const teamRank = x.team ? teamRankLabelMap.get(x.team) : undefined;
      if (teamRank) notes.push(`${teamRank}队`);
      return {
        id: `mvp:${x.team ?? ""}|${x.player}`,
        label: x.player,
        subLabel: x.team || currentDiscipline.name,
        metric: `MVP ${x.count} 次`,
        primaryScore: x.count,
        secondaryNote: notes.join(" · "),
      };
    });
    const tiedMvpTop = rankedMvps
      .filter((x) => x.rank === 1)
      .slice(0, 5)
      .map((x) => mvpList.find((c) => c.id === `mvp:${x.team ?? ""}|${x.player}`)!)
      .filter(Boolean);

    const gkCandidates: DataCandidate[] = [];
    dEntries.forEach((entry) => {
      const stat = concededMap.get(entry.shortName);
      if (!stat || stat.played === 0) return;
      const roster = getRosterForEntry(entry).filter((s) => s.status !== "已驳回");
      const keepers = roster.filter((s) => s.position === "门将");
      if (keepers.length > 0) {
        keepers.forEach((gk) => {
          gkCandidates.push({
            id: `gk:${entry.shortName}|${gk.id}`,
            label: `${gk.number}号 ${gk.name}`,
            subLabel: entry.shortName,
            metric: `失 ${stat.goalsAgainst} 球`,
            primaryScore: stat.goalsAgainst,
            secondaryNote: `${entry.shortName} 出赛 ${stat.played} 场 · 场均失 ${(stat.goalsAgainst / stat.played).toFixed(1)} 球`,
          });
        });
      } else {
        gkCandidates.push({
          id: `gk-team:${entry.shortName}`,
          label: `${entry.shortName} 主力门将`,
          subLabel: entry.shortName,
          metric: `球队失 ${stat.goalsAgainst} 球`,
          primaryScore: stat.goalsAgainst,
          secondaryNote: `花名册暂未标门将 · 建议从 ${entry.shortName} 改选确认`,
        });
      }
    });

    const gkList = gkCandidates
      .sort((a, b) => a.primaryScore - b.primaryScore)
      .slice(0, 5);

    const gkTopScore = gkList[0]?.primaryScore;
    const tiedGkTop = gkTopScore !== undefined ? gkList.filter((c) => c.primaryScore === gkTopScore) : [];

    return {
      goals: { list: goalList, tiedTop: tiedGoalTop },
      mvp: { list: mvpList, tiedTop: tiedMvpTop },
      goalkeeper: { list: gkList, tiedTop: tiedGkTop },
    };
  }, [currentDiscipline.id, currentDiscipline.name, allMatches, finishedMatches, dEntries, teamRankModel]);

  // 本地正在编辑的方案状态（按设项同步 store 或默认生成）
  const storedPlan = awardPlans[currentDiscipline.id] ?? getDisciplineAwardPlan(currentDiscipline.id);
  const [draftPlan, setDraftPlan] = React.useState<DisciplineAwardPlan>(() =>
    storedPlan ??
    buildInitialPlan({
      disciplineId: currentDiscipline.id,
      isRoundRobin: teamRankModel.isRoundRobin,
      rankCount: teamRankModel.rankSlots.length,
      hasThirdPlace: teamRankModel.hasThirdPlaceMatch,
      goalTop: dataLeaderboards.goals.list[0],
      mvpTop: dataLeaderboards.mvp.list[0],
      gkTop: dataLeaderboards.goalkeeper.list[0],
    })
  );
  const [isEditingPublished, setIsEditingPublished] = React.useState(false);
  const [expandedDataIds, setExpandedDataIds] = React.useState<Record<string, boolean>>({
    "da-goals": true,
    "da-mvp": true,
    "da-gk": false,
  });
  const [showOtherTeams, setShowOtherTeams] = React.useState(false);

  // 当切换设项或底层赛果变化时同步刷新草稿
  React.useEffect(() => {
    const existing = awardPlans[currentDiscipline.id];
    if (existing) {
      setDraftPlan(existing);
    } else {
      setDraftPlan(
        buildInitialPlan({
          disciplineId: currentDiscipline.id,
          isRoundRobin: teamRankModel.isRoundRobin,
          rankCount: teamRankModel.rankSlots.length,
          hasThirdPlace: teamRankModel.hasThirdPlaceMatch,
          goalTop: dataLeaderboards.goals.list[0],
          mvpTop: dataLeaderboards.mvp.list[0],
          gkTop: dataLeaderboards.goalkeeper.list[0],
        })
      );
    }
    setIsEditingPublished(false);
  }, [currentDiscipline.id, storedPlan]);

  // 如果未发布且用户刚模拟完赛，自动为尚未手动调整的空数据奖项填入榜首
  React.useEffect(() => {
    setDraftPlan((prev) => {
      if (prev.disciplineId !== currentDiscipline.id || prev.status === "published") return prev;
      let changed = false;
      const nextData = prev.dataAwards.map((da) => {
        if (da.isManualOverride || da.recipients.length > 0) return da;
        const top = dataLeaderboards[da.metricKey].list[0];
        if (!top) return da;
        changed = true;
        return {
          ...da,
          recipients: [{ id: top.id, label: top.label, subLabel: top.subLabel, metric: top.metric }],
        };
      });
      return changed ? { ...prev, dataAwards: nextData } : prev;
    });
  }, [currentDiscipline.id, dataLeaderboards]);

  const isPublished = draftPlan.status === "published" || closedDisciplineIds.includes(currentDiscipline.id);
  const isReadOnly = isPublished && !isEditingPublished;

  // 自定义新建奖项栏状态
  const [newCustomTitle, setNewCustomTitle] = React.useState("");
  const [newCustomKind, setNewCustomKind] = React.useState<AwardRecipientKind>("player");
  const [showNewCustomBox, setShowNewCustomBox] = React.useState(false);

  // 统一获奖者选择弹窗状态（支持自定义奖项 & 数据奖项灵活从花名册改选）
  const [pickerTarget, setPickerTarget] = React.useState<
    | { source: "custom"; awardId: string }
    | { source: "data"; awardId: string }
    | null
  >(null);
  const [pickerTeamTab, setPickerTeamTab] = React.useState<string>("all");
  const [pickerSearch, setPickerSearch] = React.useState("");
  const [manualStaffName, setManualStaffName] = React.useState("");
  const [manualStaffRole, setManualStaffRole] = React.useState("特邀指导老师");

  // 公示与奖状预览弹窗 + 导出排序
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [certSortBy, setCertSortBy] = React.useState<"award" | "class">("award");

  // 汇总每个球队已经从「板块1」获得的奖项，供团队勾选时防遗漏参考
  const teamRankAwardLookup = React.useMemo(() => {
    const map = new Map<string, string[]>();
    draftPlan.teamAwards
      .filter((a) => a.enabled)
      .forEach((a) => {
        a.ranks.forEach((r) => {
          const slot = teamRankModel.rankSlots.find((s) => s.rank === r);
          slot?.teams.forEach((team) => {
            const arr = map.get(team) ?? [];
            arr.push(a.title);
            map.set(team, arr);
          });
        });
      });
    return map;
  }, [draftPlan.teamAwards, teamRankModel.rankSlots]);

  // 汇总每个学生已获得的「板块2 数据奖」
  const playerDataAwardLookup = React.useMemo(() => {
    const map = new Map<string, string[]>();
    draftPlan.dataAwards
      .filter((d) => d.enabled)
      .forEach((d) => {
        d.recipients.forEach((r) => {
          const key = `${r.subLabel ?? ""}|${r.label}`;
          const arr = map.get(key) ?? [];
          arr.push(d.title);
          map.set(key, arr);
        });
      });
    return map;
  }, [draftPlan.dataAwards]);

  // 汇总教职/裁判候选人
  const staffPool = React.useMemo(() => {
    const list: { id: string; label: string; group: "领队" | "教练" | "裁判"; subLabel: string }[] = [];
    const seen = new Set<string>();
    dEntries.forEach((e) => {
      if (e.leader && !seen.has(`leader:${e.leader}`)) {
        seen.add(`leader:${e.leader}`);
        list.push({ id: `staff:leader:${e.id}`, label: e.leader, group: "领队", subLabel: `${e.shortName} 领队` });
      }
      if (e.coach && !seen.has(`coach:${e.coach}`)) {
        seen.add(`coach:${e.coach}`);
        list.push({ id: `staff:coach:${e.id}`, label: e.coach, group: "教练", subLabel: `${e.shortName} 教练` });
      }
    });
    const refNames = new Set<string>(["张裁判", "李裁判", "王裁判", "赵裁判"]);
    finishedMatches.forEach((m) => {
      const sub = getMatchExecution(m.id).submittedBy;
      if (sub && sub.includes("裁判")) refNames.add(sub);
    });
    Array.from(refNames).forEach((name, idx) => {
      list.push({ id: `staff:ref:${idx}:${name}`, label: name, group: "裁判", subLabel: "赛事裁判池" });
    });
    return list;
  }, [dEntries, finishedMatches]);

  // 预设工具函数：板块 1 快捷切换
  const applyTeamPreset = (preset: "top3" | "top4" | "all" | "tiers" | "abc") => {
    if (isReadOnly) return;
    const total = teamRankModel.rankSlots.length;
    let next: TeamRankAwardItem[] = [];
    if (preset === "top3") {
      next = [
        { id: "ta-1", title: "冠军", ranks: [1], enabled: true },
        { id: "ta-2", title: "亚军", ranks: [2], enabled: true },
        { id: "ta-3", title: teamRankModel.hasThirdPlaceMatch || teamRankModel.isRoundRobin ? "季军" : "季军（并列）", ranks: [3], enabled: true },
      ];
    } else if (preset === "top4") {
      next = buildDefaultTeamAwards(teamRankModel.isRoundRobin, Math.max(4, total), true);
    } else if (preset === "all") {
      next = teamRankModel.rankSlots.map((slot) => ({
        id: `ta-${slot.rank}`,
        title: slot.defaultTitle,
        ranks: [slot.rank],
        enabled: true,
      }));
    } else if (preset === "abc") {
      next = [
        { id: "ta-1", title: "一等奖", ranks: [1], enabled: true },
        { id: "ta-2", title: "二等奖", ranks: [2], enabled: true },
        { id: "ta-3", title: "三等奖", ranks: [3], enabled: true },
      ];
    } else if (preset === "tiers") {
      const r2 = total >= 3 ? [2, 3] : total >= 2 ? [2] : [];
      const r3 = total >= 6 ? [4, 5, 6] : total >= 4 ? Array.from({ length: total - 3 }, (_, i) => i + 4) : [];
      next = [
        { id: "ta-1", title: "一等奖", ranks: [1], enabled: true },
        ...(r2.length > 0 ? [{ id: "ta-2", title: "二等奖", ranks: r2, enabled: true }] : []),
        ...(r3.length > 0 ? [{ id: "ta-3", title: "三等奖", ranks: r3, enabled: true }] : []),
      ];
    }
    setDraftPlan((prev) => ({ ...prev, teamAwards: next }));
    toast.success("已切换球队名次表彰方案");
  };

  const toggleTeamAwardRank = (awardId: string, rank: number) => {
    if (isReadOnly) return;
    setDraftPlan((prev) => ({
      ...prev,
      teamAwards: prev.teamAwards.map((ta) => {
        if (ta.id !== awardId) return ta;
        const exists = ta.ranks.includes(rank);
        const nextRanks = exists ? ta.ranks.filter((r) => r !== rank) : [...ta.ranks, rank].sort((a, b) => a - b);
        return { ...ta, ranks: nextRanks };
      }),
    }));
  };

  const toggleDataCandidate = (awardId: string, cand: DataCandidate, topList: DataCandidate[]) => {
    if (isReadOnly) return;
    setDraftPlan((prev) => ({
      ...prev,
      dataAwards: prev.dataAwards.map((da) => {
        if (da.id !== awardId) return da;
        const exists = da.recipients.some((r) => r.id === cand.id);
        const nextRecs: AwardRecipient[] = exists
          ? da.recipients.filter((r) => r.id !== cand.id)
          : [
              ...da.recipients,
              { id: cand.id, label: cand.label, subLabel: cand.subLabel, metric: cand.metric },
            ];
        const topPrimary = topList[0]?.primaryScore;
        const isAllFromTop =
          nextRecs.length > 0 &&
          topPrimary !== undefined &&
          nextRecs.every((r) => {
            const matched = topList.find((t) => t.id === r.id);
            return matched ? matched.primaryScore === topPrimary : false;
          });
        return {
          ...da,
          recipients: nextRecs,
          isManualOverride: nextRecs.length > 0 ? !isAllFromTop : false,
        };
      }),
    }));
  };

  const applyTiedTopForDataAward = (awardId: string, tiedList: DataCandidate[], onlyFirst: boolean) => {
    if (isReadOnly) return;
    const chosen = onlyFirst ? tiedList.slice(0, 1) : tiedList;
    setDraftPlan((prev) => ({
      ...prev,
      dataAwards: prev.dataAwards.map((da) =>
        da.id === awardId
          ? {
              ...da,
              recipients: chosen.map((c) => ({
                id: c.id,
                label: c.label,
                subLabel: c.subLabel,
                metric: c.metric,
              })),
              isManualOverride: false,
            }
          : da
      ),
    }));
    toast.success(onlyFirst ? "已按规则采纳榜首第 1 名" : `已采纳 ${chosen.length} 人并列获奖`);
  };

  const openPickerForCustom = (award: CustomAwardItem) => {
    setPickerTarget({ source: "custom", awardId: award.id });
    setPickerTeamTab("all");
    setPickerSearch("");
    setManualStaffName("");
  };

  const openPickerForData = (award: DataAwardItem) => {
    setPickerTarget({ source: "data", awardId: award.id });
    setPickerTeamTab("all");
    setPickerSearch("");
  };

  const addCustomPreset = (preset: { title: string; kind: AwardRecipientKind }) => {
    if (isReadOnly) return;
    if (draftPlan.customAwards.some((c) => c.title === preset.title)) {
      toast.info(`「${preset.title}」已在下方列表中，可直接点击选择获奖者`);
      return;
    }
    const created: CustomAwardItem = {
      id: `ca-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: preset.title,
      kind: preset.kind,
      recipients: [],
    };
    setDraftPlan((prev) => ({ ...prev, customAwards: [...prev.customAwards, created] }));
    toast.success(`已添加「${preset.title}」`);
  };

  const handleCreateCustomAward = () => {
    if (isReadOnly) return;
    const title = newCustomTitle.trim();
    if (!title) {
      toast.warning("请先填写奖项名称");
      return;
    }
    const created: CustomAwardItem = {
      id: `ca-${Date.now()}`,
      title,
      kind: newCustomKind,
      recipients: [],
    };
    setDraftPlan((prev) => ({ ...prev, customAwards: [...prev.customAwards, created] }));
    setNewCustomTitle("");
    setShowNewCustomBox(false);
    toast.success(`已创建自定义奖项「${title}」，请点选获奖名单`);
  };

  // 计算总账与空项自检
  const ledger = React.useMemo(() => {
    const enabledTeam = draftPlan.teamAwards.filter((t) => t.enabled);
    const enabledData = draftPlan.dataAwards.filter((d) => d.enabled);
    const customList = draftPlan.customAwards;

    let certCount = 0;
    const emptyAwards: string[] = [];

    enabledTeam.forEach((ta) => {
      const resolvedTeams = ta.ranks.flatMap((r) => teamRankModel.rankSlots.find((s) => s.rank === r)?.teams ?? []);
      if (resolvedTeams.length === 0) emptyAwards.push(ta.title || "未命名团队奖");
      certCount += resolvedTeams.length;
    });

    enabledData.forEach((da) => {
      if (da.recipients.length === 0) emptyAwards.push(da.title);
      certCount += da.recipients.length;
    });

    customList.forEach((ca) => {
      if (ca.recipients.length === 0) emptyAwards.push(ca.title);
      certCount += ca.recipients.length;
    });

    return {
      teamAwardCount: enabledTeam.length,
      personalAndCustomCount: enabledData.length + customList.length,
      certCount,
      emptyAwards,
    };
  }, [draftPlan, teamRankModel.rankSlots]);

  // 组装全部奖状预览项
  const certificateItems = React.useMemo(() => {
    const items: { awardTitle: string; recipientName: string; groupName: string; badge: string }[] = [];
    draftPlan.teamAwards
      .filter((t) => t.enabled)
      .forEach((ta) => {
        ta.ranks.forEach((r) => {
          const slot = teamRankModel.rankSlots.find((s) => s.rank === r);
          slot?.teams.forEach((team) => {
            items.push({
              awardTitle: ta.title,
              recipientName: team,
              groupName: team,
              badge: `团队名次 · 第 ${r} 名`,
            });
          });
        });
      });

    draftPlan.dataAwards
      .filter((d) => d.enabled)
      .forEach((da) => {
        da.recipients.forEach((r) => {
          items.push({
            awardTitle: da.title,
            recipientName: r.subLabel ? `${r.subLabel} · ${r.label}` : r.label,
            groupName: r.subLabel || "个人",
            badge: da.recipients.length > 1 ? `并列获奖${r.metric ? ` · ${r.metric}` : ""}` : r.metric || "数据评选",
          });
        });
      });

    draftPlan.customAwards.forEach((ca) => {
      ca.recipients.forEach((r) => {
        items.push({
          awardTitle: ca.title,
          recipientName: r.subLabel ? `${r.subLabel} · ${r.label}` : r.label,
          groupName: r.subLabel || KIND_META[ca.kind].label,
          badge: KIND_META[ca.kind].label,
        });
      });
    });

    if (certSortBy === "class") {
      return [...items].sort((a, b) => a.groupName.localeCompare(b.groupName, "zh-CN"));
    }
    return items;
  }, [draftPlan, teamRankModel.rankSlots, certSortBy]);

  // 操作按钮回调
  const handleSaveDraft = () => {
    const res = saveDisciplineAwardPlan(currentDiscipline.id, draftPlan, "draft");
    if (res.plan) setDraftPlan(res.plan);
    toast.success(`${currentDiscipline.name} 表彰草稿已保存`);
  };

  const handlePublishOrRevise = () => {
    if (isPublished && isEditingPublished) {
      const res = saveDisciplineAwardPlan(currentDiscipline.id, draftPlan, "revise");
      if (res.plan) setDraftPlan(res.plan);
      setIsEditingPublished(false);
      toast.success(`已保存修订（生成 v${res.plan?.version}）并同步更新展示站`);
      return;
    }
    const res = saveDisciplineAwardPlan(currentDiscipline.id, draftPlan, "publish");
    if (!res.ok) {
      toast.warning(`${currentDiscipline.name} 尚有 ${res.unfinishedCount} 场比赛未完赛，已阻断正式发布`);
      return;
    }
    if (res.plan) setDraftPlan(res.plan);
    setIsEditingPublished(false);
    toast.success(`${currentDiscipline.name} 已正式发布表彰并同步展示站`);
  };

  const handleSimulateFinish = () => {
    const { finishedAdded } = simulateDisciplineFinish(currentDiscipline.id);
    if (finishedAdded > 0) {
      toast.success(`已模拟完成 ${currentDiscipline.name} 剩余 ${finishedAdded} 场比赛，名次与数据榜已即时结算`);
    } else {
      toast.info(`${currentDiscipline.name} 已是全部完赛状态`);
    }
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // 当前弹窗正在操作的奖项对象与名单读写助手
  const activeCustomAward =
    pickerTarget?.source === "custom"
      ? draftPlan.customAwards.find((c) => c.id === pickerTarget.awardId)
      : undefined;
  const activeDataAward =
    pickerTarget?.source === "data"
      ? draftPlan.dataAwards.find((d) => d.id === pickerTarget.awardId)
      : undefined;
  const pickerKind: AwardRecipientKind = activeCustomAward ? activeCustomAward.kind : "player";
  const pickerRecipients: AwardRecipient[] = activeCustomAward?.recipients ?? activeDataAward?.recipients ?? [];

  const togglePickerRecipient = (rec: AwardRecipient) => {
    if (isReadOnly || !pickerTarget) return;
    if (pickerTarget.source === "custom") {
      setDraftPlan((prev) => ({
        ...prev,
        customAwards: prev.customAwards.map((ca) => {
          if (ca.id !== pickerTarget.awardId) return ca;
          const exists = ca.recipients.some((r) => r.id === rec.id);
          return {
            ...ca,
            recipients: exists ? ca.recipients.filter((r) => r.id !== rec.id) : [...ca.recipients, rec],
          };
        }),
      }));
      return;
    }
    setDraftPlan((prev) => ({
      ...prev,
      dataAwards: prev.dataAwards.map((da) => {
        if (da.id !== pickerTarget.awardId) return da;
        const exists = da.recipients.some((r) => r.id === rec.id);
        const nextRecs = exists ? da.recipients.filter((r) => r.id !== rec.id) : [...da.recipients, rec];
        return {
          ...da,
          recipients: nextRecs,
          isManualOverride: nextRecs.length > 0,
        };
      }),
    }));
  };

  const handleAddManualStaff = () => {
    const name = manualStaffName.trim();
    if (!name) {
      toast.warning("请输入姓名");
      return;
    }
    const rec: AwardRecipient = {
      id: `staff:manual:${Date.now()}`,
      label: name,
      subLabel: manualStaffRole.trim() || "教职 / 特邀",
    };
    togglePickerRecipient(rec);
    setManualStaffName("");
    toast.success(`已添加「${name}」`);
  };

  return (
    <div className="grid gap-5">
      <DisciplineSwitcher
        value={currentDiscipline.id}
        onChange={(id) => {
          setDisciplineId(id);
          setSearchParams({ discipline: id });
        }}
        hint="先按赛果名次与数据榜单自动生成推荐，再灵活调整并列、补齐道德风尚与个人/教职表彰，最后预览并一键发证。"
        badgeFor={(id) => {
          const dm = mergedMatches.filter((m) => m.disciplineId === id && m.status !== "locked");
          const df = dm.filter((m) => getMatchExecution(m.id).state === "FINISHED").length;
          const plan = awardPlans[id];
          if (plan?.status === "published" || closedDisciplineIds.includes(id)) {
            return { text: `已发布 v${Math.max(1, plan?.version ?? 1)}`, tone: "success" };
          }
          if (dm.length > 0 && df === dm.length) return { text: "可发布表彰", tone: "success" };
          return { text: `${df}/${dm.length} 完赛`, tone: df > 0 ? "warning" : "muted" };
        }}
        rightExtra={
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => navigate(`/football/stats?discipline=${currentDiscipline.id}`)}
          >
            <BarChart3 className="h-3.5 w-3.5 text-primary" />
            查看数据统计
          </Button>
        }
      />

      {/* 顶部完赛前置校验与锚点导航栏 */}
      <div className="grid gap-3">
        {isPublished ? (
          <div
            className={cn(
              "rounded-xl border p-4 text-[12.5px]",
              isEditingPublished
                ? "border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-200"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid gap-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  {isEditingPublished ? <Edit3 className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  {isEditingPublished
                    ? `正在修订已发布的表彰方案（保存后将生成 v${Math.max(1, draftPlan.version) + 1} 并留痕）`
                    : `${currentDiscipline.name} 表彰已正式发布（v${Math.max(1, draftPlan.version)} · ${draftPlan.publishedAt ?? "刚刚"}）`}
                </div>
                <p className="text-[12px]">
                  {isEditingPublished
                    ? "调整名单后点击右侧「保存修订」，展示站表彰区与可导出奖状将自动同步最新版本。"
                    : "展示站表彰区已同步上线；当前处于只读保护态，如需勘误或补发请点击右侧「进入修改模式」。"}
                </p>
              </div>
              {isEditingPublished ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (storedPlan) setDraftPlan(storedPlan);
                    setIsEditingPublished(false);
                  }}
                >
                  取消修订
                </Button>
              ) : (
                <Button size="sm" variant="outline" className="gap-1.5 bg-card" onClick={() => setIsEditingPublished(true)}>
                  <Edit3 className="h-3.5 w-3.5" />
                  进入修改模式
                </Button>
              )}
            </div>
          </div>
        ) : unfinishedCount > 0 ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-[12.5px] text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid gap-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  草稿预拟中：尚有 {unfinishedCount} 场比赛未完赛（全部完赛后解锁正式发布）
                </div>
                <p className="text-[12px] leading-relaxed">
                  {currentDiscipline.name} 共有 {allMatches.length} 场比赛，目前已完赛 {finishedMatches.length} 场。
                  <strong>现在即可预先配置奖项名称、评选道德风尚奖和各班优秀运动员并保存草稿</strong>；待最后一场结束，名次与射手/MVP 榜会自动填入。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 border-amber-300 bg-card text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-card dark:text-amber-200 dark:hover:bg-amber-500/20"
                  onClick={handleSimulateFinish}
                >
                  <Zap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  一键模拟本设项完赛（演示）
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-card"
                  onClick={() => navigate(`/football/matches?tab=pending&discipline=${currentDiscipline.id}`)}
                >
                  前往补录赛果 →
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[12.5px] text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="grid gap-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  完赛前置校验已通过（{finishedMatches.length}/{allMatches.length} 场全部已完赛）
                </div>
                <p className="text-[12px]">
                  系统已自动结算团队名次与个人数据榜，下方核对并列与人工奖项后即可点击右侧「发布表彰并结束本设项」。
                </p>
              </div>
              <Badge variant="success">
                末阶段：{lastStage?.format ?? "淘汰赛"}（{teamRankModel.isRoundRobin ? `全部 ${teamRankModel.rankSlots.length} 名` : teamRankModel.hasThirdPlaceMatch ? "4 个明确名次" : "冠亚 + 并列季军"}）
              </Badge>
            </div>
          </div>
        )}

        {/* 三板块快捷定位锚点 */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3.5 py-2.5 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-muted-foreground">同页工作台：</span>
            <Button size="sm" variant="ghost" className="h-7 gap-1 px-2.5 text-[12px]" onClick={() => scrollToSection("award-sec-team")}>
              <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
              ① 球队名次表彰
            </Button>
            <Button size="sm" variant="ghost" className="h-7 gap-1 px-2.5 text-[12px]" onClick={() => scrollToSection("award-sec-data")}>
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              ② 个人数据表彰
            </Button>
            <Button size="sm" variant="ghost" className="h-7 gap-1 px-2.5 text-[12px]" onClick={() => scrollToSection("award-sec-custom")}>
              <Award className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ③ 其他自定义表彰
            </Button>
          </div>
          <span className="text-[11px] text-muted-foreground">
            上下同屏对照，防止漏班或重复扎堆颁奖
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
        {/* 左主区：三大表彰板块 */}
        <div className="grid gap-5">
          {/* 板块 1：球队名次表彰 */}
          <Card id="award-sec-team" className="surface scroll-mt-24">
            <CardHeader className="border-b pb-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-[15px]">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  板块 1 · 球队名次表彰
                  <Badge variant="muted">
                    {teamRankModel.isRoundRobin
                      ? `循环赛 · 全部 ${teamRankModel.rankSlots.length} 名`
                      : teamRankModel.hasThirdPlaceMatch
                      ? "淘汰赛 · 4 个名次（含季军赛）"
                      : "淘汰赛 · 冠亚 + 并列季军"}
                  </Badge>
                </CardTitle>
                <span className="text-[11.5px] text-muted-foreground">系统结算名次，老师自由命名与合并分级</span>
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 pt-4">
              {/* 1A: 系统结算名次参考区 */}
              {teamRankModel.isRoundRobin ? (
                <div className="rounded-lg border bg-muted/15 p-3">
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="font-medium text-foreground">循环赛最终排名参考（共 {teamRankModel.rankSlots.length} 队）</span>
                    <span className="text-[11px] text-muted-foreground">按 积分 → 净胜球 → 进球 排序</span>
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="text-[11px]">
                          <TableHead className="h-8 w-14">名次</TableHead>
                          <TableHead className="h-8">球队</TableHead>
                          <TableHead className="h-8 text-center">赛</TableHead>
                          <TableHead className="h-8 text-center">胜/平/负</TableHead>
                          <TableHead className="h-8 text-center">净胜</TableHead>
                          <TableHead className="h-8 text-right">积分</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {teamRankModel.standings.map((row) => (
                          <TableRow key={row.team} className="text-[12px]">
                            <TableCell className="py-1.5 font-semibold">
                              第 {row.rank} 名
                              {row.tied && (
                                <Badge variant="warning" className="ml-1 px-1 py-0 text-[10px]">
                                  同分
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="py-1.5 font-medium">
                              {isPlaceholderTeamName(row.team) ? (
                                <span className="text-muted-foreground">{row.team}（待晋级）</span>
                              ) : (
                                row.team
                              )}
                            </TableCell>
                            <TableCell className="py-1.5 text-center">{row.played}</TableCell>
                            <TableCell className="py-1.5 text-center">
                              {row.win}/{row.draw}/{row.loss}
                            </TableCell>
                            <TableCell className="py-1.5 text-center">
                              {row.gd >= 0 ? `+${row.gd}` : row.gd}
                            </TableCell>
                            <TableCell className="py-1.5 text-right font-semibold">{row.pts}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              ) : (
                <div className="grid gap-2">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {teamRankModel.rankSlots.map((slot) => (
                      <div
                        key={slot.rank}
                        className={cn(
                          "rounded-lg border p-3 text-[12px]",
                          slot.settled
                            ? "border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                            : "border-dashed bg-muted/15"
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-foreground">{slot.defaultTitle}</span>
                          <Badge variant={slot.settled ? "success" : "muted"} className="text-[10px]">
                            第 {slot.rank} 名
                          </Badge>
                        </div>
                        <div className="mt-1.5 min-h-[22px] font-semibold text-foreground">
                          {slot.teams.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {slot.teams.map((t) => (
                                <span key={t} className="rounded bg-card px-1.5 py-0.5 text-[12px] shadow-sm ring-1 ring-border">
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11.5px] font-normal text-muted-foreground">待决出</span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">{slot.detailText}</p>
                      </div>
                    ))}
                  </div>
                  {teamRankModel.otherTeams.length > 0 && (
                    <div>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground"
                        onClick={() => setShowOtherTeams((v) => !v)}
                      >
                        {showOtherTeams ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        其余 {teamRankModel.otherTeams.length} 支未进四强参赛队（供板块 3 评道德风尚参考）
                      </button>
                      {showOtherTeams && (
                        <div className="mt-2 flex flex-wrap gap-1.5 rounded-lg border bg-muted/10 p-2.5">
                          {teamRankModel.otherTeams.map((t) => (
                            <Badge key={t} variant="muted">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 1B: 快捷方案切换与奖项映射列表 */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11.5px] text-muted-foreground">快捷设定：</span>
                  <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11.5px]" disabled={isReadOnly} onClick={() => applyTeamPreset("top3")}>
                    冠亚季军（前 3）
                  </Button>
                  {(teamRankModel.isRoundRobin || teamRankModel.hasThirdPlaceMatch) && (
                    <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11.5px]" disabled={isReadOnly} onClick={() => applyTeamPreset("top4")}>
                      前 4 名（含殿军）
                    </Button>
                  )}
                  {teamRankModel.isRoundRobin && (
                    <>
                      <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11.5px]" disabled={isReadOnly} onClick={() => applyTeamPreset("all")}>
                        全部 {teamRankModel.rankSlots.length} 名
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11.5px]" disabled={isReadOnly} onClick={() => applyTeamPreset("tiers")}>
                        分级一二三等奖
                      </Button>
                    </>
                  )}
                  {!teamRankModel.isRoundRobin && (
                    <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11.5px]" disabled={isReadOnly} onClick={() => applyTeamPreset("abc")}>
                      改称一二三等奖
                    </Button>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 px-2 text-[11.5px] text-primary"
                  disabled={isReadOnly}
                  onClick={() =>
                    setDraftPlan((prev) => ({
                      ...prev,
                      teamAwards: [
                        ...prev.teamAwards,
                        { id: `ta-${Date.now()}`, title: "优胜奖", ranks: [], enabled: true },
                      ],
                    }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  新增名次奖项
                </Button>
              </div>

              <div className="grid gap-2.5">
                {draftPlan.teamAwards.map((ta) => {
                  const resolvedTeams = ta.ranks.flatMap(
                    (r) => teamRankModel.rankSlots.find((s) => s.rank === r)?.teams ?? []
                  );
                  return (
                    <div
                      key={ta.id}
                      className={cn(
                        "grid gap-2.5 rounded-lg border p-3 transition",
                        ta.enabled ? "bg-card" : "bg-muted/20 opacity-65"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-1 items-center gap-2.5">
                          <Switch
                            checked={ta.enabled}
                            disabled={isReadOnly}
                            onCheckedChange={(checked) =>
                              setDraftPlan((prev) => ({
                                ...prev,
                                teamAwards: prev.teamAwards.map((x) =>
                                  x.id === ta.id ? { ...x, enabled: checked } : x
                                ),
                              }))
                            }
                          />
                          <Input
                            value={ta.title}
                            disabled={isReadOnly || !ta.enabled}
                            onChange={(e) =>
                              setDraftPlan((prev) => ({
                                ...prev,
                                teamAwards: prev.teamAwards.map((x) =>
                                  x.id === ta.id ? { ...x, title: e.target.value } : x
                                ),
                              }))
                            }
                            className="h-8 max-w-[200px] text-[13px] font-medium"
                            placeholder="奖项名称，如：冠军 / 一等奖"
                          />
                          <span className="text-[11px] text-muted-foreground">关联名次：</span>
                          <div className="flex flex-wrap items-center gap-1">
                            {teamRankModel.rankSlots.map((slot) => {
                              const active = ta.ranks.includes(slot.rank);
                              return (
                                <button
                                  key={slot.rank}
                                  type="button"
                                  disabled={isReadOnly || !ta.enabled}
                                  onClick={() => toggleTeamAwardRank(ta.id, slot.rank)}
                                  className={cn(
                                    "rounded-md border px-2 py-0.5 text-[11px] font-medium transition",
                                    active
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "bg-muted/30 text-muted-foreground hover:bg-muted"
                                  )}
                                >
                                  第{slot.rank}名
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {resolvedTeams.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {resolvedTeams.map((t) => (
                                <Badge key={t} variant="success">
                                  {t}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="rounded border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground">
                              {ta.ranks.length === 0 ? "未选名次" : "待完赛决出"}
                            </span>
                          )}
                          {draftPlan.teamAwards.length > 1 && !isReadOnly && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                setDraftPlan((prev) => ({
                                  ...prev,
                                  teamAwards: prev.teamAwards.filter((x) => x.id !== ta.id),
                                }))
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 板块 2：个人数据表彰 */}
          <Card id="award-sec-data" className="surface scroll-mt-24">
            <CardHeader className="border-b pb-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-[15px]">
                  <Sparkles className="h-4 w-4 text-primary" />
                  板块 2 · 个人数据表彰
                  <Badge variant="info">榜单参谋 · 支持并列 · 允许人工灵活改选</Badge>
                </CardTitle>
                <span className="text-[11.5px] text-muted-foreground">可采纳榜首、勾选多人并列或按花名册改选</span>
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 pt-4">
              {draftPlan.dataAwards.map((da) => {
                const lb = dataLeaderboards[da.metricKey];
                const isExpanded = expandedDataIds[da.id] ?? true;
                const tiedCount = lb.tiedTop.length;
                const isTiedActive =
                  tiedCount > 1 &&
                  da.recipients.length === tiedCount &&
                  lb.tiedTop.every((t) => da.recipients.some((r) => r.id === t.id));

                return (
                  <div
                    key={da.id}
                    className={cn(
                      "grid gap-3 rounded-xl border p-3.5 transition",
                      da.enabled ? "bg-card" : "bg-muted/20 opacity-65"
                    )}
                  >
                    {/* 卡片标题栏 */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Switch
                          checked={da.enabled}
                          disabled={isReadOnly}
                          onCheckedChange={(checked) =>
                            setDraftPlan((prev) => ({
                              ...prev,
                              dataAwards: prev.dataAwards.map((x) =>
                                x.id === da.id ? { ...x, enabled: checked } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          value={da.title}
                          disabled={isReadOnly || !da.enabled}
                          onChange={(e) =>
                            setDraftPlan((prev) => ({
                              ...prev,
                              dataAwards: prev.dataAwards.map((x) =>
                                x.id === da.id ? { ...x, title: e.target.value } : x
                              ),
                            }))
                          }
                          className="h-8 w-[220px] text-[13px] font-semibold"
                        />
                        {da.recipients.length > 1 && (
                          <Badge variant="info">并列 ×{da.recipients.length}</Badge>
                        )}
                        {da.isManualOverride && (
                          <Badge variant="warning" className="gap-1">
                            人工调整
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {da.isManualOverride && lb.list[0] && !isReadOnly && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1 px-2 text-[11.5px] text-muted-foreground"
                            onClick={() => applyTiedTopForDataAward(da.id, [lb.list[0]], true)}
                          >
                            <RotateCcw className="h-3 w-3" />
                            恢复榜首推荐
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 gap-1 px-2 text-[11.5px]"
                          onClick={() =>
                            setExpandedDataIds((prev) => ({ ...prev, [da.id]: !isExpanded }))
                          }
                        >
                          {isExpanded ? (
                            <>
                              收起 Top 5 参谋 <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              展开 Top 5 参谋 ({lb.list.length}) <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* 已选获奖者区 */}
                    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/20 px-3 py-2.5">
                      <span className="text-[11.5px] text-muted-foreground">当前获奖者：</span>
                      {da.recipients.length > 0 ? (
                        da.recipients.map((r) => (
                          <span
                            key={r.id}
                            className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-[12px] font-medium shadow-sm"
                          >
                            {r.subLabel && <span className="text-muted-foreground">{r.subLabel}</span>}
                            <span>{r.label}</span>
                            {r.metric && (
                              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10.5px] text-primary">
                                {r.metric}
                              </span>
                            )}
                            {!isReadOnly && (
                              <button
                                type="button"
                                className="ml-0.5 text-muted-foreground hover:text-destructive"
                                onClick={() =>
                                  setDraftPlan((prev) => ({
                                    ...prev,
                                    dataAwards: prev.dataAwards.map((x) =>
                                      x.id === da.id
                                        ? {
                                            ...x,
                                            recipients: x.recipients.filter((rec) => rec.id !== r.id),
                                          }
                                        : x
                                    ),
                                  }))
                                }
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))
                      ) : (
                        <span className="text-[12px] text-muted-foreground">
                          {lb.list.length > 0 ? "暂未选定（可从下方 Top 5 点选或从花名册指定）" : "待比赛产生数据，也可点右侧从花名册指定"}
                        </span>
                      )}

                      {!isReadOnly && da.enabled && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="ml-auto h-7 gap-1 bg-card px-2.5 text-[11.5px]"
                          onClick={() => openPickerForData(da)}
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          从全部花名册改选…
                        </Button>
                      )}
                    </div>

                    {/* 并列榜首智能提示条 */}
                    {da.enabled && tiedCount > 1 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[12px] text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-200">
                        <span>
                          检测到 <strong>{tiedCount} 人并列榜首</strong>（同为 {lb.tiedTop[0].metric}）：
                          {lb.tiedTop.map((t) => `${t.subLabel} ${t.label}`).join("、")}
                        </span>
                        {!isReadOnly && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant={isTiedActive ? "default" : "outline"}
                              className="h-7 px-2.5 text-[11.5px]"
                              onClick={() => applyTiedTopForDataAward(da.id, lb.tiedTop, false)}
                            >
                              {isTiedActive ? "✓ 已全部并列采纳" : "全部并列采纳"}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-[11.5px]"
                              onClick={() => applyTiedTopForDataAward(da.id, lb.tiedTop, true)}
                            >
                              仅取第 1 名
                            </Button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Top 5 数据参谋列表 */}
                    {isExpanded && da.enabled && (
                      <div className="overflow-hidden rounded-lg border">
                        {lb.list.length === 0 ? (
                          <div className="p-3 text-center text-[12px] text-muted-foreground">
                            当前暂无已完赛统计数据；待录完赛果自动出榜，或点击上方「从全部花名册改选」直接人工指定。
                          </div>
                        ) : (
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-muted/30 text-[11px]">
                                <TableHead className="h-8 w-12">名次</TableHead>
                                <TableHead className="h-8">候选人</TableHead>
                                <TableHead className="h-8">关键数据</TableHead>
                                <TableHead className="h-8 hidden sm:table-cell">参考明细</TableHead>
                                <TableHead className="h-8 w-24 text-right">采纳（可多选）</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {lb.list.map((cand, idx) => {
                                const selected = da.recipients.some((r) => r.id === cand.id);
                                return (
                                  <TableRow key={cand.id} className={cn("text-[12px]", selected && "bg-primary/5")}>
                                    <TableCell className="py-2 font-semibold">#{idx + 1}</TableCell>
                                    <TableCell className="py-2">
                                      <span className="font-medium">{cand.label}</span>
                                      <span className="ml-1.5 text-[11px] text-muted-foreground">{cand.subLabel}</span>
                                    </TableCell>
                                    <TableCell className="py-2 font-semibold text-primary">{cand.metric}</TableCell>
                                    <TableCell className="hidden py-2 text-[11px] text-muted-foreground sm:table-cell">
                                      {cand.secondaryNote}
                                    </TableCell>
                                    <TableCell className="py-2 text-right">
                                      <Button
                                        size="sm"
                                        variant={selected ? "default" : "outline"}
                                        disabled={isReadOnly}
                                        className="h-6 px-2.5 text-[11px]"
                                        onClick={() => toggleDataCandidate(da.id, cand, lb.list)}
                                      >
                                        {selected ? "已选" : "选入"}
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* 板块 3：其他自定义表彰 */}
          <Card id="award-sec-custom" className="surface scroll-mt-24">
            <CardHeader className="border-b pb-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-[15px]">
                  <Award className="h-4 w-4 text-emerald-600" />
                  板块 3 · 其他自定义表彰
                  <Badge variant="success">支持团队 / 学生（按班选） / 教职与裁判</Badge>
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1 px-2.5 text-[12px]"
                  disabled={isReadOnly}
                  onClick={() => setShowNewCustomBox((v) => !v)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  新建自定义奖项
                </Button>
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 pt-4">
              {/* 校园高频预设一键添加栏 */}
              <div className="rounded-lg border bg-muted/15 p-3">
                <div className="mb-2 text-[11.5px] font-medium text-muted-foreground">
                  校园高频预设（点击一键添加，不用手打名称）：
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CUSTOM_PRESETS.map((preset) => {
                    const added = draftPlan.customAwards.some((c) => c.title === preset.title);
                    return (
                      <button
                        key={preset.title}
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => addCustomPreset(preset)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] transition",
                          added
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-card text-foreground hover:border-primary hover:text-primary"
                        )}
                      >
                        {added ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                        {preset.title}
                        <span className="text-[10px] opacity-65">· {KIND_META[preset.kind].label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 新建自定义奖项输入条 */}
              {showNewCustomBox && !isReadOnly && (
                <div className="flex flex-wrap items-end gap-2.5 rounded-lg border border-primary/30 bg-primary/5 p-3">
                  <div className="grid flex-1 gap-1 min-w-[180px]">
                    <Label className="text-[11.5px]">奖项名称</Label>
                    <Input
                      value={newCustomTitle}
                      onChange={(e) => setNewCustomTitle(e.target.value)}
                      placeholder="如：最佳新人奖 / 优秀后勤老师"
                      className="h-8 bg-card text-[12.5px]"
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-[11.5px]">表彰对象类型</Label>
                    <div className="flex gap-1">
                      {(["team", "player", "staff"] as AwardRecipientKind[]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setNewCustomKind(k)}
                          className={cn(
                            "h-8 rounded-md border px-2.5 text-[11.5px] font-medium transition",
                            newCustomKind === k
                              ? "border-primary bg-primary text-primary-foreground"
                              : "bg-card text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {KIND_META[k].label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" className="h-8" onClick={handleCreateCustomAward}>
                      确认添加
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8" onClick={() => setShowNewCustomBox(false)}>
                      取消
                    </Button>
                  </div>
                </div>
              )}

              {/* 自定义奖项卡片列表 */}
              {draftPlan.customAwards.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-[12.5px] text-muted-foreground">
                  暂无自定义奖项，可从上方高频预设一键添加或新建。
                </div>
              ) : (
                <div className="grid gap-3">
                  {draftPlan.customAwards.map((ca) => (
                    <div key={ca.id} className="grid gap-2.5 rounded-xl border bg-card p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={KIND_META[ca.kind].badgeVariant}>{KIND_META[ca.kind].label}</Badge>
                          <Input
                            value={ca.title}
                            disabled={isReadOnly}
                            onChange={(e) =>
                              setDraftPlan((prev) => ({
                                ...prev,
                                customAwards: prev.customAwards.map((x) =>
                                  x.id === ca.id ? { ...x, title: e.target.value } : x
                                ),
                              }))
                            }
                            className="h-8 w-[200px] text-[13px] font-semibold"
                          />
                          <span className="text-[11.5px] text-muted-foreground">
                            已选 {ca.recipients.length} {ca.kind === "team" ? "队" : "人"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isReadOnly}
                            className="h-7 gap-1 px-2.5 text-[12px]"
                            onClick={() => openPickerForCustom(ca)}
                          >
                            <Users className="h-3.5 w-3.5 text-primary" />
                            {ca.recipients.length > 0 ? "调整名单" : "选择获奖者"}
                          </Button>
                          {!isReadOnly && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                setDraftPlan((prev) => ({
                                  ...prev,
                                  customAwards: prev.customAwards.filter((x) => x.id !== ca.id),
                                }))
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 rounded-lg bg-muted/15 p-2.5">
                        {ca.recipients.length > 0 ? (
                          ca.recipients.map((r) => (
                            <span
                              key={r.id}
                              className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5 text-[12px] shadow-sm"
                            >
                              {r.subLabel && <span className="text-[11px] text-muted-foreground">{r.subLabel}</span>}
                              <span className="font-medium">{r.label}</span>
                              {!isReadOnly && (
                                <button
                                  type="button"
                                  className="text-muted-foreground hover:text-destructive"
                                  onClick={() =>
                                    setDraftPlan((prev) => ({
                                      ...prev,
                                      customAwards: prev.customAwards.map((x) =>
                                        x.id === ca.id
                                          ? { ...x, recipients: x.recipients.filter((rec) => rec.id !== r.id) }
                                          : x
                                      ),
                                    }))
                                  }
                                >
                                  ×
                                </button>
                              )}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11.5px] text-muted-foreground">
                            尚未勾选获奖{ca.kind === "team" ? "球队" : "人员"}（点击右侧「选择获奖者」直接从花名册勾选，零错别字）
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 右吸顶区：总账、公示预览、发布与导出 */}
        <div className="grid content-start gap-4 xl:sticky xl:top-[112px] xl:self-start">
          <Card className="surface">
            <CardHeader className="border-b pb-3.5">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-[14.5px]">颁奖总账与发布</CardTitle>
                <Badge variant={isPublished ? "success" : unfinishedCount === 0 ? "info" : "warning"}>
                  {isPublished
                    ? `已发布 v${Math.max(1, draftPlan.version)}`
                    : unfinishedCount === 0
                    ? "可正式发布"
                    : "草稿拟定中"}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="grid gap-3.5 pt-4">
              {/* 3 格总账 */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border bg-muted/20 px-2 py-2.5">
                  <div className="text-[18px] font-bold text-foreground">{ledger.teamAwardCount}</div>
                  <div className="text-[11px] text-muted-foreground">团队名次奖</div>
                </div>
                <div className="rounded-lg border bg-muted/20 px-2 py-2.5">
                  <div className="text-[18px] font-bold text-foreground">{ledger.personalAndCustomCount}</div>
                  <div className="text-[11px] text-muted-foreground">数据/自定义</div>
                </div>
                <div className="rounded-lg border bg-primary/5 px-2 py-2.5">
                  <div className="text-[18px] font-bold text-primary">{ledger.certCount}</div>
                  <div className="text-[11px] text-muted-foreground">预计出奖状</div>
                </div>
              </div>

              {/* 发布前自检 */}
              <div className="grid gap-1.5 rounded-lg border bg-muted/15 p-3 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">1. 完赛前置校验</span>
                  {unfinishedCount === 0 ? (
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">✓ 全部完赛</span>
                  ) : (
                    <span className="font-medium text-amber-700 dark:text-amber-400">剩 {unfinishedCount} 场未赛</span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">2. 空奖项检查</span>
                  {ledger.emptyAwards.length === 0 ? (
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">✓ 均已落位</span>
                  ) : (
                    <span className="font-medium text-amber-700 dark:text-amber-400">{ledger.emptyAwards.length} 项待选人</span>
                  )}
                </div>
                {ledger.emptyAwards.length > 0 && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    待选人奖项：{ledger.emptyAwards.slice(0, 3).join("、")}
                    {ledger.emptyAwards.length > 3 ? ` 等 ${ledger.emptyAwards.length} 项` : ""}（不想发可关闭或删除）
                  </p>
                )}
              </div>

              {/* 预览 + 草稿 + 发布 */}
              <div className="grid gap-2">
                <Button variant="outline" className="w-full gap-1.5" onClick={() => setPreviewOpen(true)}>
                  <Eye className="h-4 w-4 text-primary" />
                  预览获奖公示单 & 奖状样式
                </Button>

                {!isPublished && (
                  <Button variant="outline" className="w-full gap-1.5" onClick={handleSaveDraft}>
                    <Save className="h-4 w-4" />
                    保存表彰草稿
                  </Button>
                )}

                {isReadOnly ? (
                  <Button variant="outline" className="w-full gap-1.5" onClick={() => setIsEditingPublished(true)}>
                    <Edit3 className="h-4 w-4 text-primary" />
                    修改已发布表彰
                  </Button>
                ) : (
                  <Button
                    className="w-full gap-1.5"
                    disabled={!isPublished && unfinishedCount > 0}
                    onClick={handlePublishOrRevise}
                  >
                    <Lock className="h-4 w-4" />
                    {isPublished
                      ? `保存修订（生成 v${Math.max(1, draftPlan.version) + 1}）`
                      : "发布表彰并结束本设项"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="border-b pb-3.5">
              <CardTitle className="text-[14px]">赛后产物导出</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 pt-4">
              <div className="flex items-center justify-between rounded-lg bg-muted/25 px-2.5 py-1.5 text-[11.5px]">
                <span className="text-muted-foreground">奖状分页排序：</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setCertSortBy("award")}
                    className={cn(
                      "rounded px-2 py-0.5 font-medium transition",
                      certSortBy === "award" ? "bg-card text-primary shadow-sm" : "text-muted-foreground"
                    )}
                  >
                    按奖项
                  </button>
                  <button
                    type="button"
                    onClick={() => setCertSortBy("class")}
                    className={cn(
                      "rounded px-2 py-0.5 font-medium transition",
                      certSortBy === "class" ? "bg-card text-primary shadow-sm" : "text-muted-foreground"
                    )}
                  >
                    按班级
                  </button>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() =>
                  toast.success(
                    `已按「${certSortBy === "award" ? "奖项" : "班级"}」生成《${currentDiscipline.name}奖状.zip》（共 ${ledger.certCount} 张 PDF，含展示站二维码）`
                  )
                }
              >
                <Download className="h-4 w-4 text-primary" />
                批量导出奖状 PDF（共 {ledger.certCount} 张）
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() =>
                  toast.success(
                    `已导出《${currentDiscipline.name}赛事总结报告》（${isPublished ? "正式归档版" : "草稿版"} · Word + PDF）`
                  )
                }
              >
                <FileText className="h-4 w-4 text-primary" />
                导出设项总结报告（Word / PDF）
              </Button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                并列获奖按实际人数各自出证；按班级排序适合闭幕式按班级队列集中发放。
              </p>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="border-b pb-3">
              <CardTitle className="flex items-center gap-1.5 text-[13.5px]">
                <History className="h-4 w-4 text-muted-foreground" />
                表彰操作留痕
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              {draftPlan.logs.length === 0 ? (
                <p className="text-[11.5px] text-muted-foreground">暂无保存或发布记录，操作后自动在此留痕。</p>
              ) : (
                <div className="grid gap-2 text-[11.5px]">
                  {draftPlan.logs.slice(0, 4).map((log, idx) => (
                    <div key={idx} className="rounded-md bg-muted/25 px-2.5 py-1.5">
                      <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                        <span>{log.who}</span>
                        <span>{log.time}</span>
                      </div>
                      <div className="mt-0.5 text-foreground">{log.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 弹窗 1：三合一获奖者选择弹窗（团队 / 按班学生 / 教职裁判+手添） */}
      <Dialog open={Boolean(pickerTarget)} onOpenChange={(open) => !open && setPickerTarget(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {activeCustomAward?.title ?? activeDataAward?.title ?? "选择获奖者"}
              <Badge variant={KIND_META[pickerKind].badgeVariant}>{KIND_META[pickerKind].label}</Badge>
            </DialogTitle>
            <DialogDescription>
              {pickerKind === "team" && "直接勾选本设项参赛班级；已标注各队是否已在板块 1 获得名次奖。"}
              {pickerKind === "player" &&
                "按参赛班级分组直选学生花名册，实时显示每班已选人数，避免漏班与手打错别字。"}
              {pickerKind === "staff" && "可从本设项领队、教练与裁判池勾选，也可在底部手动补充外聘/志愿老师。"}
            </DialogDescription>
          </DialogHeader>

          {pickerKind === "team" && (
            <div className="grid max-h-[380px] gap-2 overflow-y-auto pr-1">
              {dEntries.map((entry) => {
                const id = `team:${entry.id}`;
                const checked = pickerRecipients.some((r) => r.id === id);
                const rankTitles = teamRankAwardLookup.get(entry.shortName) ?? [];
                return (
                  <label
                    key={entry.id}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-[13px] transition",
                      checked ? "border-primary bg-primary/5" : "hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() =>
                          togglePickerRecipient({
                            id,
                            label: entry.shortName,
                            subLabel: `${entry.className} · 领队 ${entry.leader}`,
                          })
                        }
                      />
                      <div>
                        <div className="font-semibold">{entry.shortName}</div>
                        <div className="text-[11.5px] text-muted-foreground">
                          {entry.className} · 领队：{entry.leader}
                        </div>
                      </div>
                    </div>
                    {rankTitles.length > 0 ? (
                      <Badge variant="muted">已获 {rankTitles.join("、")}</Badge>
                    ) : (
                      <Badge variant="info">暂未获名次奖</Badge>
                    )}
                  </label>
                );
              })}
            </div>
          )}

          {pickerKind === "player" && (
            <div className="grid gap-3">
              {/* 班级 Tab + 搜索 */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPickerTeamTab("all")}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition",
                    pickerTeamTab === "all" ? "border-primary bg-primary text-primary-foreground" : "bg-muted/20 hover:bg-muted"
                  )}
                >
                  全部班级 ({pickerRecipients.length})
                </button>
                {dEntries.map((entry) => {
                  const selectedInClass = pickerRecipients.filter((r) => r.subLabel === entry.shortName).length;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setPickerTeamTab(entry.shortName)}
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition",
                        pickerTeamTab === entry.shortName
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-muted/20 hover:bg-muted"
                      )}
                    >
                      {entry.shortName}
                      {selectedInClass > 0 && (
                        <span className="ml-1 rounded bg-primary-foreground/15 px-1 text-[10px] font-semibold">
                          {selectedInClass}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="搜索学生姓名或球衣号码..."
                  className="h-8 pl-8 text-[12.5px]"
                />
              </div>

              <div className="grid max-h-[320px] gap-2 overflow-y-auto pr-1">
                {dEntries
                  .filter((e) => pickerTeamTab === "all" || e.shortName === pickerTeamTab)
                  .map((entry) => {
                    const roster = getRosterForEntry(entry)
                      .filter((s) => s.status !== "已驳回")
                      .filter((s) => {
                        const kw = pickerSearch.trim();
                        if (!kw) return true;
                        return s.name.includes(kw) || String(s.number).includes(kw) || entry.shortName.includes(kw);
                      });
                    if (roster.length === 0) return null;
                    return (
                      <div key={entry.id} className="grid gap-1.5">
                        <div className="sticky top-0 z-10 bg-card/95 py-1 text-[11.5px] font-semibold text-muted-foreground">
                          {entry.shortName}（{entry.className} · 可选 {roster.length} 人）
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          {roster.map((student) => {
                            const label = `${student.number}号 ${student.name}`;
                            const recId = `player:${entry.shortName}:${student.id}`;
                            const checked = pickerRecipients.some(
                              (r) =>
                                r.id === recId ||
                                (r.subLabel === entry.shortName && r.label === label)
                            );
                            const wonDataAwards =
                              playerDataAwardLookup.get(`${entry.shortName}|${label}`) ?? [];
                            return (
                              <label
                                key={student.id}
                                className={cn(
                                  "flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-[12px] transition",
                                  checked ? "border-primary bg-primary/5" : "hover:bg-muted/30"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={() =>
                                      togglePickerRecipient({
                                        id: recId,
                                        label,
                                        subLabel: entry.shortName,
                                      })
                                    }
                                  />
                                  <div>
                                    <span className="font-medium">{label}</span>
                                    <span className="ml-1.5 text-[11px] text-muted-foreground">{student.position}</span>
                                  </div>
                                </div>
                                {wonDataAwards.length > 0 && (
                                  <Badge variant="info" className="text-[10px]">
                                    已获 {wonDataAwards[0].slice(0, 3)}
                                  </Badge>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {pickerKind === "staff" && (
            <div className="grid gap-3">
              <div className="grid max-h-[280px] gap-3 overflow-y-auto pr-1">
                {(["领队", "教练", "裁判"] as const).map((grp) => {
                  const items = staffPool.filter((s) => s.group === grp);
                  if (items.length === 0) return null;
                  return (
                    <div key={grp} className="grid gap-1.5">
                      <div className="text-[11.5px] font-semibold text-muted-foreground">{grp}名单</div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {items.map((item) => {
                          const checked = pickerRecipients.some((r) => r.id === item.id);
                          return (
                            <label
                              key={item.id}
                              className={cn(
                                "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] transition",
                                checked ? "border-primary bg-primary/5" : "hover:bg-muted/30"
                              )}
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() =>
                                  togglePickerRecipient({
                                    id: item.id,
                                    label: item.label,
                                    subLabel: item.subLabel,
                                  })
                                }
                              />
                              <div>
                                <div className="font-medium">{item.label}</div>
                                <div className="text-[11px] text-muted-foreground">{item.subLabel}</div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-2 rounded-lg border bg-muted/20 p-3">
                <Label className="text-[11.5px]">手动补充教职 / 外聘裁判（若不在上述名单中）</Label>
                <div className="flex flex-wrap gap-2">
                  <Input
                    value={manualStaffName}
                    onChange={(e) => setManualStaffName(e.target.value)}
                    placeholder="输入老师或裁判姓名"
                    className="h-8 flex-1 bg-card text-[12.5px]"
                  />
                  <Input
                    value={manualStaffRole}
                    onChange={(e) => setManualStaffRole(e.target.value)}
                    placeholder="身份备注（如：特邀裁判）"
                    className="h-8 w-[160px] bg-card text-[12.5px]"
                  />
                  <Button size="sm" className="h-8" onClick={handleAddManualStaff}>
                    添加并入选
                  </Button>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="items-center justify-between sm:justify-between">
            <span className="text-[12px] text-muted-foreground">已选 {pickerRecipients.length} 项</span>
            <Button onClick={() => setPickerTarget(null)}>完成选择</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 弹窗 2：公示榜单与奖状排版预览 */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{currentDiscipline.name} · 表彰公示与奖状预览</DialogTitle>
            <DialogDescription>
              发布前核对展示站公开名单及批量打印奖状样式，预计共生成 {ledger.certCount} 张奖状。
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="board" className="grid gap-3">
            <TabsList className="w-fit">
              <TabsTrigger value="board">展示站公示单效果</TabsTrigger>
              <TabsTrigger value="cert">奖状 PDF 排版样本（{certificateItems.length} 张）</TabsTrigger>
            </TabsList>

            <TabsContent value="board" className="max-h-[420px] space-y-4 overflow-y-auto pr-1">
              <div className="rounded-xl border bg-gradient-to-br from-emerald-50 to-card p-4 dark:from-emerald-950/40 dark:to-card">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <div className="text-[14px] font-bold text-foreground">第四届校长杯联赛 · {currentDiscipline.name}荣誉榜</div>
                    <div className="text-[11.5px] text-muted-foreground">济南市汉峪小学 · {isPublished ? `正式发布 v${Math.max(1, draftPlan.version)}` : "预览草稿"}</div>
                  </div>
                  <Trophy className="h-6 w-6 text-amber-500 dark:text-amber-400" />
                </div>

                <div className="grid gap-3">
                  <div>
                    <div className="mb-1.5 text-[12px] font-semibold text-muted-foreground">球队名次荣誉</div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {draftPlan.teamAwards
                        .filter((t) => t.enabled)
                        .map((ta) => {
                          const teams = ta.ranks.flatMap(
                            (r) => teamRankModel.rankSlots.find((s) => s.rank === r)?.teams ?? []
                          );
                          return (
                            <div key={ta.id} className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-[12.5px]">
                              <span className="font-medium text-muted-foreground">{ta.title}</span>
                              <span className="font-semibold">{teams.length > 0 ? teams.join("、") : "待完赛决出"}</span>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[12px] font-semibold text-muted-foreground">个人数据奖项</div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {draftPlan.dataAwards
                        .filter((d) => d.enabled)
                        .map((da) => (
                          <div key={da.id} className="rounded-lg border bg-card p-2.5 text-[12px]">
                            <div className="font-medium text-muted-foreground">{da.title}</div>
                            <div className="mt-1 font-semibold">
                              {da.recipients.length > 0
                                ? da.recipients.map((r) => `${r.subLabel ? `${r.subLabel} ` : ""}${r.label}`).join("、")
                                : "暂未选定"}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  {draftPlan.customAwards.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-[12px] font-semibold text-muted-foreground">专项与风尚表彰</div>
                      <div className="grid gap-2">
                        {draftPlan.customAwards.map((ca) => (
                          <div key={ca.id} className="rounded-lg border bg-card p-2.5 text-[12px]">
                            <div className="font-semibold">{ca.title}</div>
                            <div className="mt-1 text-muted-foreground">
                              {ca.recipients.length > 0
                                ? ca.recipients.map((r) => `${r.subLabel ? `${r.subLabel} ` : ""}${r.label}`).join("、")
                                : "暂未选定"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="cert" className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {certificateItems.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-[13px] text-muted-foreground">
                  暂无可预览奖状，请先确认名次或选定获奖名单。
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {certificateItems.slice(0, 6).map((cert, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-xl border-2 border-amber-300 bg-gradient-to-b from-amber-50/70 via-card to-amber-50/30 p-4 text-center shadow-sm dark:border-amber-500/40 dark:from-amber-950/35 dark:via-card dark:to-amber-950/15"
                    >
                      <div className="text-[10.5px] tracking-widest text-amber-700 dark:text-amber-300">校园足球赛事荣誉证书</div>
                      <div className="mt-1 text-[14px] font-bold text-foreground">{cert.awardTitle}</div>
                      <div className="my-2.5 text-[16px] font-extrabold text-primary">{cert.recipientName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        在「第四届校长杯联赛 · {currentDiscipline.name}」中表现优异，特发此状，以资鼓励。
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-amber-200/70 pt-2 text-[10px] text-muted-foreground dark:border-amber-500/25">
                        <span>济南市汉峪小学</span>
                        <span className="inline-flex items-center gap-1">
                          <QrCode className="h-3 w-3" />
                          展示站核验码
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {certificateItems.length > 6 && (
                <p className="text-center text-[11.5px] text-muted-foreground">
                  样本展示前 6 张，导出 ZIP 将自动包含全部 {certificateItems.length} 张高清 PDF 奖状。
                </p>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              返回修改
            </Button>
            {!isPublished && (
              <Button
                disabled={unfinishedCount > 0}
                onClick={() => {
                  handlePublishOrRevise();
                  setPreviewOpen(false);
                }}
              >
                确认无误并正式发布
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
