export type DisciplineStatus = "draft" | "registering" | "reviewing" | "ready";

export interface Discipline {
  id: string;
  name: string;
  grades: string[];
  gender: "男子" | "女子" | "混合";
  format: string;
  teams: number;
  seeds: string[];
  stages: string;
  status: DisciplineStatus;
  lockedTeams: number;
  matches: number;
}

export interface Entry {
  id: string;
  disciplineId: string;
  className: string;
  shortName: string;
  grade: string;
  teamNo: number;
  leader: string;
  coach: string;
  rosterCount: number;
  rosterStatus: "locked" | "reviewing" | "pending";
  seed?: number;
}

export interface Student {
  id: string;
  name: string;
  studentNo: string;
  number: number;
  position: "门将" | "后卫" | "中场" | "前锋";
  captain?: boolean;
  status: "已通过" | "待审核" | "已驳回";
  source: "家长报名" | "教师代报" | "Excel 导入";
  insured: boolean;
  /** 保险单号（按学生×学期跨设项复用） */
  policyNo?: string;
  /** 保单到期日 YYYY-MM-DD，需 >= 设项结束日 2026-12-04 才算有效 */
  policyValidTo?: string;
}

export interface MatchItem {
  id: string;
  disciplineId: string;
  stageId: string;
  stage: string;
  round: string;
  group?: string;
  code: string;
  home: string;
  away: string;
  date?: string;
  time?: string;
  venue?: string;
  status: "scheduled" | "placeholder" | "locked";
}

export type StageFormat = "淘汰赛" | "循环赛" | "分组循环";

export interface StageItem {
  id: string;
  disciplineId: string;
  seq: number;
  name: string;
  format: StageFormat;
  scope: string;
  config: string;
  /** 阶段内轮次构成，不单独建阶段 */
  rounds: string;
  teams: number;
  /** 晋级去向；末阶段没有此项，直接产生奖项 */
  advance?: string;
  /** 晋级队数，供下一阶段推算参赛范围 */
  advanceTeams?: number;
  /** 抽签方式与落位说明；循环赛无此项 */
  draw?: string;
  matches: number;
  status: "已生成" | "待生成" | "待抽签" | "草稿";
  isLast: boolean;
}

export const season = {
  name: "第四届校长杯联赛",
  term: "2026-2027 学年第一学期",
  start: "2026-09-01",
  end: "2027-01-20",
  school: "济南市汉峪小学",
  weekdays: "周一至周五",
};

export const venues = [
  { id: "east", name: "东场地", type: "五人制", note: "午间与放学后可用", status: "可用" },
  { id: "west", name: "西场地", type: "五人制", note: "仅放学后可用", status: "可用" },
];

export const timeSlots = [
  { id: "noon", name: "午间时段", time: "11:20–11:45", note: "单场 25 分钟" },
  { id: "evening", name: "放学后时段", time: "16:50–17:15", note: "单场 25 分钟" },
];

export const blackouts = [
  { id: "b1", range: "2026-11-28 至 2026-11-29", reason: "周末，不安排比赛" },
  { id: "b2", range: "2026-12-05", reason: "校级教研活动" },
];

export const competition = {
  id: "c1",
  name: "第四届校长杯联赛",
  scope: "三至六年级",
  host: "济南市汉峪小学",
  period: "2026-11-24 至 2026-12-04",
  status: "报名中",
  disciplines: 4,
  teams: 30,
  matches: 30,
};

const gradeConfig = [
  { grade: "三年级", prefix: "三", teams: 8, seeds: ["三1", "三5"], status: "ready" as DisciplineStatus, locked: 8, matches: 16 },
  { grade: "四年级", prefix: "四", teams: 9, seeds: ["四9", "四4", "四1"], status: "reviewing" as DisciplineStatus, locked: 5, matches: 9 },
  { grade: "五年级", prefix: "五", teams: 7, seeds: ["五7", "五1", "五5"], status: "registering" as DisciplineStatus, locked: 3, matches: 7 },
  { grade: "六年级", prefix: "六", teams: 6, seeds: ["六6", "六3", "六5"], status: "registering" as DisciplineStatus, locked: 0, matches: 6 },
];

const stageSummary: Record<string, string> = {
  三年级: "小组赛（2 组 8 队）→ 淘汰赛（4 强交叉）",
  四年级: "资格赛 → 淘汰赛（8 队 · 含季军赛）",
  五年级: "淘汰赛（7 队 · 含季军赛）",
  六年级: "淘汰赛 → 循环赛",
};

export const disciplines: Discipline[] = gradeConfig.map((g, i) => ({
  id: `d${i + 1}`,
  name: `${g.grade}混合五人制`,
  grades: [g.grade],
  gender: "混合",
  format: "五人制",
  teams: g.teams,
  seeds: g.seeds,
  stages: stageSummary[g.grade],
  status: g.status,
  lockedTeams: g.locked,
  matches: g.matches,
}));

const leaderNames = ["王敏", "李强", "张丽", "陈晨", "刘洋", "赵磊", "孙婷", "周明", "吴倩", "郑伟"];
const coachNames = ["李教练", "张教练", "赵教练", "陈教练"];

export const entries: Entry[] = gradeConfig.flatMap((g, gi) =>
  Array.from({ length: g.teams }, (_, i) => {
    const shortName = `${g.prefix}${i + 1}`;
    const seedIndex = g.seeds.indexOf(shortName);
    const lockedCount = Math.min(g.teams, g.locked);
    return {
      id: `e${gi + 1}-${i + 1}`,
      disciplineId: `d${gi + 1}`,
      className: `${g.grade.replace("年级", "")}（${i + 1}）班`,
      shortName,
      grade: g.grade,
      teamNo: 1,
      leader: leaderNames[(gi * 3 + i) % leaderNames.length],
      coach: coachNames[(gi + i) % coachNames.length],
      rosterCount: 8 + (i % 3),
      rosterStatus: i < lockedCount ? "locked" : "reviewing",
      seed: seedIndex >= 0 ? seedIndex + 1 : undefined,
    } as Entry;
  })
);

const surnames = ["李", "王", "张", "刘", "陈", "杨", "赵", "黄", "周", "吴", "徐", "孙"];
const givenNames = ["明轩", "浩宇", "思远", "子涵", "一诺", "梓豪", "雨泽", "嘉懿", "俊杰", "天佑", "宇航", "博文"];
const positions: Student["position"][] = ["门将", "后卫", "中场", "前锋"];

export function rosterOf(entry: Entry): Student[] {
  const count = entry.rosterCount;
  return Array.from({ length: count }, (_, i) => {
    const expired = i % 5 === 4;
    const missing = i % 4 === 1;
    const insured = !missing && !expired;
    return {
      id: `${entry.id}-s${i + 1}`,
      name: surnames[(i * 3) % surnames.length] + givenNames[(i * 5 + entry.teamNo) % givenNames.length],
      studentNo: `2022${String(entry.grade.length)}${String(i + 1).padStart(3, "0")}`,
      number: i + 1,
      position: positions[i % 4],
      captain: i === 0,
      status: i < count - 1 ? "已通过" : entry.rosterStatus === "locked" ? "已通过" : "待审核",
      source: i % 3 === 0 ? "Excel 导入" : i % 3 === 1 ? "家长报名" : "教师代报",
      insured,
      policyNo: missing ? "" : `PA2026${String(entry.teamNo)}${String(i + 101)}`,
      policyValidTo: missing ? "" : expired ? "2026-11-30" : "2027-01-31",
    };
  });
}

export const stages: StageItem[] = [
  {
    id: "s1",
    disciplineId: "d2",
    seq: 1,
    name: "资格赛",
    format: "淘汰赛",
    scope: "本设项全部 9 队",
    config: "单败淘汰 · 留 8 队",
    rounds: "第 1 轮 1 场（7 队轮空）",
    teams: 9,
    advance: "淘汰赛 · 8 队",
    advanceTeams: 8,
    draw: "抽签确定对阵 · 7 队轮空直接进入 8 强",
    matches: 1,
    status: "已生成",
    isLast: false,
  },
  {
    id: "s6",
    disciplineId: "d2",
    seq: 2,
    name: "淘汰赛",
    format: "淘汰赛",
    scope: "上一阶段晋级 8 队",
    config: "单败淘汰 · 设季军赛 · 种子 四9、四4、四1",
    draw: "自动抽签 · 3 支种子锁定签位，其余 5 队随机落位",
    rounds: "1/4决赛 4 场 → 半决赛 2 场 → 决赛 / 季军赛 2 场",
    teams: 8,
    matches: 8,
    status: "已生成",
    isLast: true,
  },
  {
    id: "s2",
    disciplineId: "d1",
    seq: 1,
    name: "小组赛",
    format: "分组循环",
    scope: "本设项全部 8 队",
    config: "分 2 组 · 每组出线 2 队 · 交叉对阵",
    draw: "自动抽签 · 种子 三1、三5 分入不同小组，其余 6 队随机落位",
    rounds: "A / B 组单循环 · 第 1 轮 → 第 2 轮 → 第 3 轮（共 12 场）",
    teams: 8,
    advance: "淘汰赛 · 4 队",
    advanceTeams: 4,
    matches: 12,
    status: "已生成",
    isLast: false,
  },
  {
    id: "s7",
    disciplineId: "d1",
    seq: 2,
    name: "淘汰赛",
    format: "淘汰赛",
    scope: "上一阶段晋级 4 队",
    config: "单败淘汰 · 交叉对阵 · 设季军赛",
    draw: "按上游规则自动映射（A组第1 vs B组第2、B组第1 vs A组第2）",
    rounds: "半决赛 2 场 → 决赛 / 季军赛 2 场",
    teams: 4,
    matches: 4,
    status: "待生成",
    isLast: true,
  },
  {
    id: "s3",
    disciplineId: "d3",
    seq: 1,
    name: "淘汰赛",
    format: "淘汰赛",
    scope: "本设项全部 7 队",
    config: "单败淘汰 · 设季军赛 · 种子 五7、五1、五5",
    draw: "自动抽签 · 3 支种子锁定签位，其余 4 队随机落位",
    rounds: "1/4决赛 4 场（含 1 场轮空） → 半决赛 2 场 → 决赛 / 季军赛 2 场",
    teams: 7,
    matches: 8,
    status: "已生成",
    isLast: true,
  },
  {
    id: "s4",
    disciplineId: "d4",
    seq: 1,
    name: "淘汰赛",
    format: "淘汰赛",
    scope: "本设项全部 6 队",
    config: "单败淘汰 · 3 名胜者晋级",
    draw: "自动抽签 · 3 支种子分别落入 3 场对阵，其余 3 队随机落位",
    rounds: "第 1 轮 3 场（胜者晋级循环赛）",
    teams: 6,
    advance: "循环赛 · 3 队",
    advanceTeams: 3,
    matches: 3,
    status: "待抽签",
    isLast: false,
  },
  {
    id: "s5",
    disciplineId: "d4",
    seq: 2,
    name: "循环赛",
    format: "循环赛",
    scope: "上一阶段晋级 3 队",
    config: "单循环 · 3 轮 3 场 · 积分排名",
    rounds: "第 1 轮 → 第 2 轮 → 第 3 轮",
    teams: 3,
    matches: 3,
    status: "待生成",
    isLast: true,
  },
];

export const matches: MatchItem[] = [
  { id: "m1", disciplineId: "d2", stageId: "s1", stage: "资格赛", round: "第 1 轮", code: "1", home: "四7", away: "四8", date: "11-24", time: "11:20", venue: "东场地", status: "scheduled" },
  { id: "m2", disciplineId: "d4", stageId: "s4", stage: "淘汰赛", round: "第 1 轮", code: "1", home: "签位 1", away: "签位 2", date: "11-24", time: "11:20", venue: "西场地", status: "scheduled" },
  { id: "m3", disciplineId: "d4", stageId: "s4", stage: "淘汰赛", round: "第 1 轮", code: "2", home: "签位 3", away: "签位 4", date: "11-24", time: "16:50", venue: "东场地", status: "scheduled" },
  { id: "m4", disciplineId: "d4", stageId: "s4", stage: "淘汰赛", round: "第 1 轮", code: "3", home: "签位 5", away: "签位 6", date: "11-24", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m5", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "1/4决赛", code: "2", home: "四9", away: "四5", date: "11-25", time: "11:20", venue: "东场地", status: "scheduled" },
  { id: "m6", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "1/4决赛", code: "3", home: "场1胜者", away: "四6", date: "11-25", time: "11:20", venue: "西场地", status: "placeholder" },
  { id: "m7", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "1/4决赛", code: "4", home: "四4", away: "四3", date: "11-25", time: "16:50", venue: "东场地", status: "scheduled" },
  { id: "m8", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "1/4决赛", code: "5", home: "四1", away: "四2", date: "11-25", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m9", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "1/4决赛", code: "1", home: "五7", away: "五6", date: "11-26", time: "11:20", venue: "东场地", status: "scheduled" },
  { id: "m10", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "1/4决赛", code: "2", home: "五3", away: "轮空", status: "locked" },
  { id: "m11", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "1/4决赛", code: "3", home: "五1", away: "五2", date: "11-26", time: "16:50", venue: "东场地", status: "scheduled" },
  { id: "m12", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "1/4决赛", code: "4", home: "五5", away: "五4", date: "11-26", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m13", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "A 组", round: "第 1 轮", code: "1", home: "三1", away: "三2", date: "11-27", time: "11:20", venue: "东场地", status: "scheduled" },
  { id: "m14", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "A 组", round: "第 1 轮", code: "2", home: "三3", away: "三4", date: "11-27", time: "11:20", venue: "西场地", status: "scheduled" },
  { id: "m15", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "A 组", round: "第 2 轮", code: "3", home: "三1", away: "三3", date: "11-27", time: "16:50", venue: "东场地", status: "scheduled" },
  { id: "m16", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "A 组", round: "第 2 轮", code: "4", home: "三2", away: "三4", date: "11-27", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m32", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "A 组", round: "第 3 轮", code: "5", home: "三1", away: "三4", date: "11-30", time: "16:50", venue: "东场地", status: "scheduled" },
  { id: "m33", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "A 组", round: "第 3 轮", code: "6", home: "三2", away: "三3", date: "11-30", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m34", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "B 组", round: "第 1 轮", code: "7", home: "三5", away: "三6", date: "12-01", time: "11:20", venue: "东场地", status: "scheduled" },
  { id: "m35", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "B 组", round: "第 1 轮", code: "8", home: "三7", away: "三8", date: "12-01", time: "11:20", venue: "西场地", status: "scheduled" },
  { id: "m36", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "B 组", round: "第 2 轮", code: "9", home: "三5", away: "三7", date: "12-01", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m37", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "B 组", round: "第 2 轮", code: "10", home: "三6", away: "三8", date: "12-02", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m38", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "B 组", round: "第 3 轮", code: "11", home: "三5", away: "三8", date: "12-03", time: "16:50", venue: "西场地", status: "scheduled" },
  { id: "m39", disciplineId: "d1", stageId: "s2", stage: "小组赛", group: "B 组", round: "第 3 轮", code: "12", home: "三6", away: "三7", date: "12-04", time: "11:20", venue: "西场地", status: "scheduled" },
  { id: "m17", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "半决赛", code: "6", home: "场2胜者", away: "场3胜者", date: "11-30", time: "11:20", venue: "东场地", status: "placeholder" },
  { id: "m18", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "半决赛", code: "7", home: "场4胜者", away: "场5胜者", date: "11-30", time: "11:20", venue: "西场地", status: "placeholder" },
  { id: "m19", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "半决赛", code: "5", home: "场1胜者", away: "五3", status: "placeholder" },
  { id: "m20", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "半决赛", code: "6", home: "场3胜者", away: "场4胜者", status: "placeholder" },
  { id: "m21", disciplineId: "d4", stageId: "s5", stage: "循环赛", round: "第 1 轮", code: "4", home: "场1胜者", away: "场2胜者", date: "12-01", time: "16:50", venue: "东场地", status: "placeholder" },
  { id: "m22", disciplineId: "d4", stageId: "s5", stage: "循环赛", round: "第 2 轮", code: "5", home: "场2胜者", away: "场3胜者", date: "12-02", time: "16:50", venue: "东场地", status: "placeholder" },
  { id: "m23", disciplineId: "d4", stageId: "s5", stage: "循环赛", round: "第 3 轮", code: "6", home: "场3胜者", away: "场1胜者", date: "12-03", time: "16:50", venue: "东场地", status: "placeholder" },
  { id: "m24", disciplineId: "d1", stageId: "s7", stage: "淘汰赛", round: "半决赛", code: "13", home: "A组第1", away: "B组第2", date: "12-07", time: "11:20", venue: "东场地", status: "placeholder" },
  { id: "m25", disciplineId: "d1", stageId: "s7", stage: "淘汰赛", round: "半决赛", code: "14", home: "B组第1", away: "A组第2", date: "12-07", time: "11:20", venue: "西场地", status: "placeholder" },
  { id: "m26", disciplineId: "d1", stageId: "s7", stage: "淘汰赛", round: "决赛", code: "15", home: "场13胜者", away: "场14胜者", date: "12-08", time: "11:20", venue: "东场地", status: "placeholder" },
  { id: "m27", disciplineId: "d1", stageId: "s7", stage: "淘汰赛", round: "季军赛", code: "16", home: "场13负者", away: "场14负者", date: "12-08", time: "11:20", venue: "西场地", status: "placeholder" },
  { id: "m28", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "决赛", code: "8", home: "场6胜者", away: "场7胜者", date: "12-04", time: "11:20", venue: "东场地", status: "placeholder" },
  { id: "m29", disciplineId: "d2", stageId: "s6", stage: "淘汰赛", round: "季军赛", code: "9", home: "场6负者", away: "场7负者", date: "12-04", time: "11:20", venue: "西场地", status: "placeholder" },
  { id: "m30", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "决赛", code: "7", home: "场5胜者", away: "场6胜者", date: "12-04", time: "16:50", venue: "东场地", status: "placeholder" },
  { id: "m31", disciplineId: "d3", stageId: "s3", stage: "淘汰赛", round: "季军赛", code: "8", home: "场5负者", away: "场6负者", date: "12-04", time: "16:50", venue: "西场地", status: "placeholder" },
];

export const todos = [
  { id: "t1", type: "报名管理", text: "四年级 4 个班提交了名单，待审核锁定", page: "registration?entry=e2-6", urgent: true },
  { id: "t2", type: "赛程排期", text: "五年级半决赛 2 场尚未安排时间", page: "schedule?view=unscheduled", urgent: true },
  { id: "t3", type: "阶段编排", text: "六年级淘汰赛待抽签落位、循环赛待确认对阵", page: "stages/d4", urgent: false },
  { id: "t4", type: "报名催报", text: "五、六年级仍有未提交班级待提醒领队", page: "registration?tab=distribute&discipline=d4", urgent: false },
  { id: "t5", type: "赛前产物", text: "四年级名单锁定后可生成正式版秩序册", page: "handbook?discipline=d2", urgent: false },
];

export const handbookVersions = [
  { version: "v1.2", type: "草稿版", time: "11-20 09:12", scope: "设项：四年级", watermark: true, note: "名单未锁定" },
  { version: "v1.1", type: "正式版", time: "11-18 16:40", scope: "赛季：全部设项", watermark: false, note: "含 4 个设项" },
  { version: "v1.0", type: "草稿版", time: "11-15 10:05", scope: "设项：三年级", watermark: true, note: "对阵未生成" },
];

export const publishStats = {
  total: 30,
  submitted: 21,
  reviewing: 6,
  none: 3,
  byGrade: [
    { grade: "三年级", total: 8, submitted: 8, locked: 8 },
    { grade: "四年级", total: 9, submitted: 7, locked: 5 },
    { grade: "五年级", total: 7, submitted: 4, locked: 3 },
    { grade: "六年级", total: 6, submitted: 2, locked: 0 },
  ],
};
