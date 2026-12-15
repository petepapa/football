export type QaCategoryId =
  | "setup"
  | "registration"
  | "arrangement"
  | "schedule"
  | "execution"
  | "forfeit"
  | "ocr"
  | "stats";

export type QaStatus = "final" | "v1-simplified" | "next-version";

export interface QaTable {
  headers: string[];
  rows: string[][];
}

export interface QaItem {
  id: string;
  code: string;
  category: QaCategoryId;
  status: QaStatus;
  question: string;
  aliases: string[];
  verdict: string;
  details: string[];
  table?: QaTable;
  pitfall?: string;
  source: string;
  updatedAt: string;
  pcRoutes: string[];
  mobileScreens?: string[];
}

export interface QaCategoryMeta {
  id: QaCategoryId;
  label: string;
  description: string;
}

export const QA_CATEGORIES: QaCategoryMeta[] = [
  { id: "setup", label: "建项与设项规则", description: "学段年级联动、人制预设、裁判池、开关与参赛队" },
  { id: "registration", label: "报名与名单", description: "足球必填字段、空队可见性、人数上下限与表格防遮挡" },
  { id: "arrangement", label: "编排抽签与对阵图", description: "2^k 种子与首轮轮空、单循环抽签、409 冲突与名次列" },
  { id: "schedule", label: "场地与赛程排期", description: "跳过锁定规则、场次命名编号、开放时段与开球解耦" },
  { id: "execution", label: "录分计时与阵容", description: "本节时间、三态两结算、0:0/点球、首发与红牌补录" },
  { id: "forfeit", label: "弃权与清空重录", description: "保留真实个人事件、官方比分兜底重算与提示文案" },
  { id: "ocr", label: "记录单与 OCR", description: "直通 F-05 清洗规则、场节加时通用格、换人填法与 VI" },
  { id: "stats", label: "统计榜单与范围", description: "停赛核销、两黄变一红、排序与绿条、12.11 版本边界" },
];

export const QA_HOT_KEYWORDS: string[] = [
  "本节时间",
  "弃权",
  "两黄变一红",
  "轮空",
  "OCR",
  "0:0",
  "点球大战",
  "晋级冲突",
  "左侧绿条",
  "轮次筛选",
  "12.11 范围",
];

export const FOOTBALL_QA_ITEMS: QaItem[] = [
  // ==================== 1. setup ====================
  {
    id: "qa-discipline-vs-stage-format",
    code: "QA-01",
    category: "setup",
    status: "final",
    question: "赛制（淘汰 / 循环 / 分组循环）配在设项里还是阶段里？数据页按哪个匹配？",
    aliases: ["赛制", "设项", "阶段", "数据统计Tab", "赛况", "分组循环", "淘汰赛"],
    verdict:
      "设项可配置「支持的赛制集合」，实际执行赛制在「阶段」中选定；数据统计页「赛况」必须严格按当前阶段实际赛制渲染（淘汰赛展对阵图、循环/分组展积分榜），禁止按设项支持列表匹配。",
    details: [
      "设项层配置的赛制（如同时勾选淘汰赛与小组赛）仅表示该设项允许使用的赛制范围；每个阶段的真实赛制以阶段配置为准。",
      "PC 端「数据统计」与移动端「数据（F-03）→ 赛况」切换阶段时，必须读取该阶段的真实赛制来决定展示积分榜还是对阵图，不得因设项勾选过多种赛制而误展示成积分榜。",
    ],
    pitfall:
      "避免开发按设项配置里的赛制字段去判断数据统计页 Tab，否则会出现「阶段明明是淘汰赛，数据页却显示积分榜」的错位（2026-12-09 群内已明确纠偏）。",
    source: "飞书《赛事沟通群》2026-12-09 宋力 / 何密秘 / 李鹏确认",
    updatedAt: "2026-12-09",
    pcRoutes: ["/football/discipline", "/football/stages", "/football/stats"],
    mobileScreens: ["F-03"],
  },
  {
    id: "qa-format-duration-presets",
    code: "QA-02",
    category: "setup",
    status: "final",
    question: "5 / 7 / 8 / 11 人制的默认时长、中场休息、最低开赛人数、点球轮数、加时时长各是多少？",
    aliases: ["五人制", "七人制", "八人制", "十一人制", "单场时长", "加时赛", "点球轮数", "最低开赛人数", "extraPeriods", "FIX-06"],
    verdict:
      "选定人制后系统自动带入唯一确定默认值（零可选区间）；排期单场预计总耗时 = periods × periodMinutes + max(0, periods - 1) × breakMinutes。淘汰赛默认「直接点球决胜」，切到「加时赛 + 点球决胜」时必须展开加时节数与每节分钟数。",
    details: [
      "淘汰赛默认采用「直接点球决胜」，减少校园赛事拖堂与学生过度疲劳；若在规则中切为「加时赛 + 点球决胜」，必须同步渲染加时节数（1 或 2 节）与每节时长输入框。",
      "加时上下半场之间休息时长固定为 0 分钟（仅交换场地）；常规结束到加时前休息 3 分钟（5/7 人制）或 5 分钟（8/11 人制）。",
      "事件弹窗的阶段用时上限严禁写死 25:00 或 20:00，必须动态读取当前设项的常规单节时长与加时时长。",
    ],
    table: {
      headers: ["人制", "常规节数×时长", "中场休息", "排期预计总耗时", "最低开赛人数", "点球基础轮数", "加时默认节数×时长"],
      rows: [
        ["五人制 (5v5)", "2 节 × 15 分钟", "5 分钟", "35 分钟", "3 人", "3 轮", "2 节 × 5 分钟"],
        ["七人制 (7v7)", "2 节 × 20 分钟", "5 分钟", "45 分钟", "5 人", "5 轮", "2 节 × 5 分钟"],
        ["八人制 (8v8)", "2 节 × 25 分钟", "10 分钟", "60 分钟", "5 人", "5 轮", "2 节 × 5 分钟"],
        ["十一人制 (11v11)", "2 节 × 40 分钟", "10 分钟", "90 分钟", "7 人", "5 轮", "2 节 × 10 分钟"],
      ],
    },
    pitfall: "注意 FIX-06：曾出现设项配了 15 分钟但事件弹窗仍写死「最多 25:00」、以及加时赛缺失节数/时长配置的问题，需读取设项配置动态生成。",
    source: "《校园足球赛制时长与命名预设规范.md》· 飞书 2026-12-08 · FIX-06",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/discipline", "/football/matches/:matchId"],
    mobileScreens: ["F-05"],
  },
  {
    id: "qa-period-naming",
    code: "QA-03",
    category: "setup",
    status: "final",
    question: "自定义节数（1 节 / 2 节 / 3~4 节 / 5 节、加时 1~2 节）如何命名？切节会影响比分吗？",
    aliases: ["场节", "切节", "上半场", "下半场", "全场", "第1节", "加时上半场", "5节", "periodOptions"],
    verdict:
      "1 节固定为「全场（R1）」，2 节为「上半场 / 下半场（R1 / R2）」，3 节及以上统一为「第1节 / 第2节 / 第3节…（R1..Rn）」；加时 1 节为「加时赛（E1）」，2 节为「加时上半场 / 加时下半场（E1 / E2）」。点击切节只切换当前场节标签并从 00:00 计时，与比分无关。",
    details: [
      "PC 端、移动端、对外专题页、纸质《比赛记录单》与 OCR 解析必须共用同一套节次映射逻辑，禁止各端自定义文案。",
      "若老师在常规阶段配置超过 2 节（如 3 节、4 节或 5 节），绝不能再展示「上半场 / 下半场」，统一按「第1节…第N节」命名。",
      "切换场节时，本节计时归零从 00:00 开始走表，已记录的比分完全不变；随后录入的事件自动绑定当前计时器所在的场节标签。",
    ],
    table: {
      headers: ["类型 / 节数", "底层编码", "界面 / 战报全称", "记录单简写", "休息阶段名称"],
      rows: [
        ["常规 1 节", "R1", "全场", "全", "无（0 分钟）"],
        ["常规 2 节（默认）", "R1 / R2", "上半场 / 下半场", "上 / 下", "中场休息"],
        ["常规 3 节及以上", "R1..Rn", "第1节 / 第2节 / …", "1 / 2 / …", "节间休息"],
        ["加时 1 节", "E1", "加时赛", "加", "加时前休息（3或5分钟）"],
        ["加时 2 节（默认）", "E1 / E2", "加时上半场 / 加时下半场", "加1 / 加2", "加时两半场间：交换场地（0分钟）"],
      ],
    },
    source: "飞书《赛事沟通群》2026-12-08 孙美玲 / 李鹏 · 《校园足球赛制时长与命名预设规范.md》",
    updatedAt: "2026-12-08",
    pcRoutes: ["/football/discipline", "/football/matches/:matchId"],
    mobileScreens: ["F-05"],
  },
  {
    id: "qa-grade-linkage",
    code: "QA-04",
    category: "setup",
    status: "final",
    question: "设项配置中的「学段」与「适用年级」怎么联动？",
    aliases: ["学段", "适用年级", "年级联动", "小学", "初中", "高中"],
    verdict:
      "学段未填写时禁止设置适用年级；适用年级下拉选项必须严格随所选学段动态过滤；删除已选学段时，其下已选适用年级须同步删除清空。",
    details: [
      "设项支持跨年级组合（如五、六年级混合组），但所选年级必须在当前已选学段范围内。",
      "当管理员变更或删除学段勾选时，前端需实时剔除不属于剩余学段的年级，避免提交脏组合。",
    ],
    source: "飞书《12.10测试》Wiki 第 2 项（已解决定稿）",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/discipline", "/football/competitions"],
  },
  {
    id: "qa-parent-score-visibility",
    code: "QA-05",
    category: "setup",
    status: "final",
    question: "部分学校要求不向家长端展示横向比赛排名成绩，怎么处理？",
    aliases: ["家长端", "横向排名", "成绩表呈现开关", "汉峪小学", "隐私", "只看自己"],
    verdict:
      "创建 / 发布赛事时提供「成绩表呈现开关」配置项；关闭状态下，家长端仅展示当前登录账号下学生本人的参赛成绩，不向家长端展示横向体育排名或整场排名榜。",
    details: [
      "源起汉峪小学校长明确要求不向家长端展示横向体育成绩（含单场横向排名）；为兼容不同学校诉求，通过赛事级开关控制。",
      "该开关只限制家长端横向榜单露出，不影响校内教师端 / 管理员端正常的积分榜与统计查看。",
    ],
    source: "飞书《赛事沟通群》2026-12-02 戴莹 / 程辉 / 王溪雯确认",
    updatedAt: "2026-12-03",
    pcRoutes: ["/football/competitions", "/football/dashboard"],
  },
  {
    id: "qa-referee-pool-decouple",
    code: "QA-06",
    category: "setup",
    status: "final",
    question: "报名后或开赛后还能增删 / 更换裁判吗？单场裁判权限怎么继承？",
    aliases: ["裁判", "裁判池", "主裁", "录分权限", "开赛后换裁判"],
    verdict:
      "「裁判管理」与「赛事规则 / 报名配置」完全解耦：报名开始后与开赛后均允许随时增删赛事裁判；编排生成的各阶段比赛默认继承赛事级「裁判池」的录分与检录权限；单场主裁支持赛前/赛中随时改派，留空不阻塞录分。",
    details: [
      "校园赛裁判常临时调班或顶班，不能沿用老系统“开赛/有人报名即锁定不可编辑”的逻辑把裁判列表锁死。",
      "从裁判池移除某裁判仅撤销其后续未完成场次的操作权限，不影响历史已提交场次的提交人留痕。",
    ],
    source: "飞书《赛事沟通群》2026-12-03 何密秘 / 李鹏 / 张国华确认 · V1 规范 3.7.6",
    updatedAt: "2026-12-03",
    pcRoutes: ["/football/competitions", "/football/matches"],
  },
  {
    id: "qa-entry-seed-delete",
    code: "QA-07",
    category: "setup",
    status: "final",
    question: "需要单独建球队库吗？同班防重、删队、设种子有什么要求？",
    aliases: ["参赛球队", "Entry", "设种子", "取消种子", "一班多队", "删除球队", "FIX-03", "FIX-04"],
    verdict:
      "底层不建独立球队库，由「设项 + 班级」派生参赛条目 Entry；不允许一班多队时，已建队班级下拉置灰禁用并标「（已建队）」；未进入编排 / 未开赛前允许删除误建球队（二次确认）；「设种子」必须调接口持久化并供抽签接口读取同一 seed 字段。",
    details: [
      "UI 面向老师称「参赛球队」，领队默认带出班主任，教练为选填项。",
      "排查 FIX-04 曾发现「设种子」仅前端变了按钮文案未发请求，刷新即丢失——必须保证列表设种子、刷新页面与阶段抽签弹窗读取的是同一持久化的 seed 字段。",
    ],
    source: "《校园足球赛事平台-V1短期开发版本.md》· FIX-03 / FIX-04",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/entries"],
  },

  // ==================== 2. registration ====================
  {
    id: "qa-football-reg-fields",
    code: "QA-08",
    category: "registration",
    status: "final",
    question: "足球报名新增的 3 个字段（球衣号、场上位置、是否队长）哪些必填？影响其他项目吗？",
    aliases: ["球衣号", "场上位置", "是否队长", "报名字段", "必填", "取消报名"],
    verdict:
      "这 3 个字段仅适用于足球设项，其他项目模板不更换；「球衣号」（支持按顺序自动填充并可修改）、「场上位置」和「队长」（每队须指定 1 名且表单标必填 *）均为必填；报名开启/关闭及取消报名时间限制沿用平台已有逻辑。",
    details: [
      "老系统「参赛名单」入口不包含上述 3 个足球专属字段，足球赛事必须统一走新版「报名管理」录入名单。",
      "若队长为必填校验项，界面必须明确显示必填 `*` 标识，防止老师漏选后点提交才报错。",
    ],
    source: "飞书《赛事沟通群》2026-12-03 何密秘 / 李鹏 / 王溪雯 · 《12.10测试》第 3/4 项",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/registration"],
  },
  {
    id: "qa-reg-min-players-and-empty-team",
    code: "QA-09",
    category: "registration",
    status: "v1-simplified",
    question: "报名人数不足设项下限（甚至 0 人未报名）能否编排和录分？为什么刚建的空队看不见？",
    aliases: ["空队", "人数下限", "5-12人", "默认筛选", "未报名录分", "编排解耦", "FIX-03"],
    verdict:
      "编排与名单完全解耦：0 人空队可正常建阶段与排期；「报名管理」顶部状态筛选默认必须是「全部」（且允许清空），严禁写死「报名成功」隐藏 0 人空队；新增报名按设项 minPlayers~maxPlayers 提示和校验；未报名/人数不足理论上不允许录分，但 12.11 版本仅做提示、暂不强制阻断录分。",
    details: [
      "实测曾出现设项配了单队 5~12 人，但新增报名弹窗仍写死「至少 1 人」的缺陷（FIX-03），必须读取当前设项的 minPlayers / maxPlayers。",
      "在参赛球队或报名列表中对人数不足下限的队伍给出资格提示即可，不影响老师先建队、先排赛程、后补齐名单的校园常见流程。",
    ],
    pitfall: "不要把 0 人空队在「报名管理」默认隐藏，否则老师在「参赛球队」建完班级队伍后跳过来会找不到队伍。",
    source: "飞书 2026-12-04 何密秘/李鹏 · 12-07 冯佳悦/李鹏 · FIX-03",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/registration", "/football/entries", "/football/matches"],
  },
  {
    id: "qa-reg-table-fixed-col",
    code: "QA-10",
    category: "registration",
    status: "final",
    question: "「新增报名」成员表右侧固定列遮挡「是否队长」开关导致误删队员怎么办？",
    aliases: ["新增报名", "成员列表", "是否队长", "移除", "遮挡", "fixed=right", "FIX-02"],
    verdict:
      "合并或精简非核心列，把「球衣号 / 场上位置 / 是否队长」紧挨姓名放在前排，并去掉右侧「移除」列的 fixed=\"right\" 固定定位（或加宽弹窗容器），确保不横向滚动即可直接点击队长开关且不会误删队员。",
    details: [
      "将学校 / 年级 / 班级合并展示或精简班内序号等低频列，释放横向空间。",
      "严禁使用固定列热区覆盖相邻输入控件。",
    ],
    source: "《12月11日上线问题优化清单_20261210.md》FIX-02",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/registration"],
  },

  // ==================== 3. arrangement ====================
  {
    id: "qa-knockout-seed-bye",
    code: "QA-11",
    category: "arrangement",
    status: "final",
    question: "淘汰赛种子队和轮空位怎么排？5 支队、6 支队怎么轮空？",
    aliases: ["轮空", "种子队", "镜像签位", "5支队", "6支队", "第二轮轮空", "2^k"],
    verdict:
      "国际体育竞赛编排第二轮绝不轮空！统一采用标准镜像 2^k 签位序（1, 8, 5, 4…）放置种子队，把轮空位优先配给高顺位种子的首轮对手位（2, 7, 6…）。因此 5 支队补齐至 8 签位时，第一轮直接轮空 3 个队（首轮只踢 1 场），其余 3 队首轮轮空直进 4 强；6 支队第一轮轮空 2 个队（首轮踢 2 场）。",
    details: [
      "该镜像签位 + 对手位轮空算法可一次性同时满足 4 个条件：① 1/2 号种子决赛才碰；② 3/4 号种子半决赛才碰；③ 种子队优先轮空；④ 无种子时轮空在上下半区均衡分布。",
      "绝对不允许第一轮轮空 1 队、第二轮再让种子轮空的错误排法。",
    ],
    source: "飞书《赛事沟通群》2026-12-02 宋力 / 李鹏 · 2026-12-08 冯佳悦 / 李鹏确认",
    updatedAt: "2026-12-08",
    pcRoutes: ["/football/stages", "/football/bracket"],
    mobileScreens: ["F-02D", "F-03"],
  },
  {
    id: "qa-stage-template-v1",
    code: "QA-12",
    category: "arrangement",
    status: "v1-simplified",
    question: "原型中的「保存为阶段模板」V1 需要实现吗？",
    aliases: ["阶段模板", "保存为阶段模板", "模板"],
    verdict: "V1 短期版本暂不实现「保存为阶段模板」，开发可直接跳过该入口。",
    details: [
      "阶段配置直接按当前设项的实际参赛队数与赛制现场创建即可，不需额外建阶段模板库。",
    ],
    source: "飞书《赛事沟通群》2026-12-02 宋力 / 李鹏确认",
    updatedAt: "2026-12-02",
    pcRoutes: ["/football/stages"],
  },
  {
    id: "qa-stage-draw-regenerate-409",
    code: "QA-13",
    category: "arrangement",
    status: "final",
    question: "单循环自动抽签、删除/重生成阶段、保存晋级来源后立刻确认报 409 怎么处理？",
    aliases: ["单循环抽签", "一键随机抽签", "重新生成比赛", "删除阶段", "409", "阶段已变化", "第二阶段解锁", "FIX-05"],
    verdict:
      "单循环与淘汰赛抽签弹窗均需提供「一键随机抽签」（优先避开/保护种子，抽完可微调）；阶段内所有场次未开赛且未录分前允许「重新生成比赛」与「删除阶段」；保存「调整晋级来源」后必须 await 元数据刷新完毕再释放「确认编排」防 409 撞锁；第一阶段完赛后第二阶段须实时刷新解锁确认编排。",
    details: [
      "建阶段保存后即自动生成占位骨架（如签位 1 vs 签位 2、场1胜者），支持未抽签前先去排期，之后再抽签落位或确认对阵。",
      "从阶段卡片跳入对阵图时须拉取最新状态，避免旧缓存导致仍显示「待确认对阵」或瞬时 500 提示。",
    ],
    source: "《12月11日上线问题优化清单》FIX-05 · 飞书《12.10测试》第 6 项",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/stages", "/football/bracket"],
  },
  {
    id: "qa-bracket-final-rank",
    code: "QA-14",
    category: "arrangement",
    status: "final",
    question: "淘汰赛对阵图最右侧「最终名次」结果列怎么展示？未决出卡片怎么显示？",
    aliases: ["对阵图", "最终名次", "并列季军", "季军赛", "待决出", "轮次胶囊", "已决出"],
    verdict:
      "PC 端与移动端淘汰赛树图最右侧统一新增「最终名次」列及 SVG 胜/负连线：有季军赛时展示冠军/亚军/季军/殿军，无季军赛时展示冠军/亚军/季军（并列）。卡片右上角去掉冗余的「待决出」字样（用虚线浅底与实线高亮区分），未决出仅保留来源占位（如「场15 胜者」「半决赛负者并列」）；淘汰赛阶段标题统一简化为「{阶段名}赛况」，视图切换统一为「对阵图/树图 | 轮次」（移除树图画布上方冗余轮次胶囊）。",
    details: [
      "PC 端「对阵图」与「数据统计 · 赛况」中的淘汰赛视图保持同一套树图结构与名次列规则。",
      "移动端与 PC「轮次」视图顶部同步提供最终名次落位卡，并在卡片右上角按实时结果动态展示「已决出 X/Y」或「已全部决出」（不再写死「待决赛/季军赛决出」）。",
    ],
    source: "《开发周报_2026-12-05.md》第 9 项 · 12-11 赛况视图优化",
    updatedAt: "2026-12-11",
    pcRoutes: ["/football/bracket", "/football/stats"],
    mobileScreens: ["F-02D", "F-03"],
  },

  // ==================== 4. schedule ====================
  {
    id: "qa-schedule-slot-decouple",
    code: "QA-15",
    category: "schedule",
    status: "next-version",
    question: "开放时段（如 07:00–17:00）里能手动改具体开球时间、或一个大时段连排多场吗？",
    aliases: ["开放时段", "开球时间", "解耦", "调场", "连排多场", "120分钟排1场"],
    verdict:
      "12.11 短期版本先保持现行「按开放时段排期」，暂不强改；下一版本解耦「开放时段（资源边界）」与「具体开球时间」，调场弹窗增加开球时间控件并升级为时间区间防重叠校验，自动排期按「单场预计时长 + 场间缓冲」在大时段内循环切分连排多场。",
    details: [
      "下一版本调场字段顺序为：比赛日 → 开放时段 → 开球时间（默认取该时段最早空闲点，旁注预计结束时间）→ 比赛场地。",
      "排期看板无需重做甘特图，复用现有「场地 × 开放时段」网格竖向堆叠多张带具体 HH:MM–HH:MM 的比赛卡片。",
    ],
    source: "飞书《赛事沟通群》2026-12-08 冯佳悦 / 李鹏 · 《开发周报_2026-12-05.md》第 14 项",
    updatedAt: "2026-12-08",
    pcRoutes: ["/football/resources", "/football/schedule"],
    mobileScreens: ["F-02A", "F-02B", "F-02C"],
  },
  {
    id: "qa-schedule-skip-rules",
    code: "QA-16",
    category: "schedule",
    status: "final",
    question: "批量自动排期 / 重排时，哪些场次必须强制跳过？哪些可选跳过？",
    aliases: ["自动排期", "批量排期", "重排", "跳过", "录入中锁定", "手工调场"],
    verdict:
      "「已检录」「录入中」「已完赛」三类场次强制锁定跳过，禁止重排洗掉已录内容；「已过比赛日但未录成绩」场次默认跳过、支持勾选纳入重排；「已手工调场」场次支持勾选保护跳过。",
    details: [
      "默认「一键自动排期」仅排待排期场次，不覆盖手工已排场次；重排弹窗须清晰摘要已自动跳过的已检录/录入中/已完赛场次数。",
      "修改场地停用状态或新增特殊禁赛日不会自动删除已排比赛，而是在赛程页高亮冲突提示供老师人工调场。",
    ],
    source: "《开发周报_2026-12-05.md》1.3 & 第 12 项 · ISSUE-25",
    updatedAt: "2026-12-09",
    pcRoutes: ["/football/schedule", "/football/resources"],
    mobileScreens: ["F-02C", "F-02D"],
  },
  {
    id: "qa-match-naming-numbering",
    code: "QA-17",
    category: "schedule",
    status: "final",
    question: "比赛列表的比赛名称与场次编号规范是什么？为什么按设项递增？",
    aliases: ["比赛名称", "场次编号", "场1", "录入比赛", "编辑比赛", "查看对阵"],
    verdict:
      "PC 与移动端全链路统一比赛名称格式为「设项名 · 阶段名 · [小组] · 轮次 · 场N」（相邻重复段自动去重）；场次编号保持「设项内递增（场1、场2…）」。PC「赛果录入」表格操作按钮统一 4 字对齐：「录入比赛 / 编辑比赛 / 查看对阵」。",
    details: [
      "设项内独立递增编号可确保增删或重生成某个设项阶段时，不会连带打乱其他设项的编号与已打印的纸质《比赛记录单》。",
      "移动端 F-02 / F-03 / F-02A 卡片右侧动作标签精简对齐：待录入「录入」、待排期「排期」、待完赛「待完赛」、已完赛「查看」、未落位占位「赛况」。",
    ],
    source: "飞书 2026-12-04 孙美玲 · 《开发周报_2026-12-05.md》第 7 项 · 12-11 待完赛优化",
    updatedAt: "2026-12-11",
    pcRoutes: ["/football/matches", "/football/schedule"],
    mobileScreens: ["F-02", "F-02A", "F-03"],
  },

  // ==================== 5. execution ====================
  {
    id: "qa-time-mode-unified",
    code: "QA-18",
    category: "execution",
    status: "final",
    question: "事件录入与 OCR 的分:秒，到底是「全场累计时间」还是「当前节（本节）时间」？",
    aliases: ["本节时间", "全场累计时间", "累计计时", "秒表", "OCR时间", "伤停补时", "0-150", "分:秒"],
    verdict:
      "全端一律统一采用「场节 + 本节时间」！PC 录入与展示、APP 计时器/事件弹窗/换人抽屉/战报、纸质记录单 OCR 全部一致：每节从 00:00 开始计时（例如「下半场 04:23」就是下半场的第 4 分 23 秒），不累计前序节次总时长；系统仅在后台算出场时长时内部按前节时长累加。",
    details: [
      "时间完全选填，秒框可编辑且默认 00（只填分钟自动记为 MM:00，全留空不记时间）；极简防手抖校验：分 0–150、秒 00–59。",
      "伤停补时不单设场节，在当前节内延续本节走表（如 15 分钟半场制的下半场补时 1 分 20 秒记为「下半场 16:20」），不锁死计时器也不卡补时录入。",
    ],
    pitfall:
      "【重要旧口径纠偏】12 月 3 日早期文档曾写“采用国际惯例全场累计时间（下半场叠加在上半场之后）”，已于 2026-12-09 在飞书群正式统一废止，请全部按「场节 + 本节时间」实现！",
    source: "飞书《赛事沟通群》2026-12-09 冯佳悦 / 李鹏确认 · 《开发周报_2026-12-05.md》第 11 项",
    updatedAt: "2026-12-09",
    pcRoutes: ["/football/matches", "/football/matches/:matchId"],
    mobileScreens: ["F-05", "F-05A"],
  },
  {
    id: "qa-match-status-3-display-2-settle",
    code: "QA-19",
    category: "execution",
    status: "final",
    question: "比赛状态有几种？实时保存与完赛生效、事后更正的提交边界是什么？",
    aliases: ["三态", "两态", "录入中", "实时保存", "确认完赛", "保存更正", "对外门户"],
    verdict:
      "严格执行「三态展示、两态结算」（未开始 → 录入中 → 已完赛）：① 未完赛态每次增删事件/改分/调阵容通过单条事件增量接口实时保存并转为「录入中」（防断网丢数据、防双端全量互相覆盖）；② 仅点击「确认完赛」并校验通过后转为「已完赛」，此时才计入积分榜/射手榜/停赛并触发下游晋级；③ 已完赛「更正」必须本地改完后点「保存更正」一次性原子提交。",
    details: [
      "PC「赛果录入」与移动端 F-02 列表均拆分出独立的「待完赛（录入中草稿）」分栏（按日 | 待录入 | 待完赛 | 已完赛），方便老师快速找回中途暂存或切后台未提交完赛的场次；「录入中」自动排期强制跳过。",
      "移动端计时器未开赛右侧启动按钮显式标为「开赛」（中场为「开球」）；若首节/上半场执行「本节归零」，自动恢复为等待开赛状态（可继续编辑首发）。",
      "对外展示门户绝不把「录入中」草稿比分当正式赛果露出，统一按「进行中 / 待公布」承接。",
      "PC 端在详情页点完「确认赛果」完赛后，当页必须立即刷新为已完赛态并展示「更正成绩」按钮（FIX-09），无需退回列表重进。",
    ],
    source: "《开发周报_2026-12-05.md》第 12 项 · FIX-09 · 12-11 执裁优化",
    updatedAt: "2026-12-11",
    pcRoutes: ["/football/matches", "/football/matches/:matchId"],
    mobileScreens: ["F-02", "F-05"],
  },
  {
    id: "qa-zero-zero-and-knockout-tie",
    code: "QA-20",
    category: "execution",
    status: "final",
    question: "空白 0:0 直接点完赛怎么防误触？淘汰赛平局与点球大战怎么校验？",
    aliases: ["0:0", "空白完赛", "点球大战", "淘汰赛平局", "只填总比分", "突然死亡", "FIX-07"],
    verdict:
      "① 数据层未填用 null、真实 0:0 用数字 0：纯空值硬拦截；只要启动过计时或录过任意事件/MVP/人工主动填过 0:0，直接放行；纯白板默认 0:0（0 事件且未计时/未改动）弹二次确认弹窗。② 淘汰赛禁止平局完赛，须由常规/加时/点球大战/弃权分胜负；点球大战仅填最终总比分，唯一硬拦截是不可平局（penaltyHome !== penaltyAway），不按基础轮数卡死比分，且点球大战进球不计入射手榜与常规净胜球。",
    details: [
      "点球大战不限制必须凑满 3 轮或 5 轮：提前分胜负的 3:0/4:1、突然死亡的 8:7、校园赛全员踢满的 5:0 一律允许直接提交。",
      "淘汰赛平局且分出点球胜负后，提交按钮动态高亮提示「确认完赛 · {胜方队名} 晋级」，防主客队填反。",
    ],
    source: "《开发周报_2026-12-05.md》第 3 项 · 预设规范 · FIX-07",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/matches", "/football/matches/:matchId"],
    mobileScreens: ["F-05"],
  },
  {
    id: "qa-starters-subs-redcard",
    code: "QA-21",
    category: "execution",
    status: "final",
    question: "首发最少几人？未开赛能换人吗？红牌已罚下球员怎么补录？更正时能改首发吗？",
    aliases: ["首发人数", "最少1人", "换人", "仅换下", "已罚下", "红牌补录", "赛果更正改首发"],
    verdict:
      "① 首发严卡人制上限（如 5 人制≤5人），允许少打一人，但 APP 场上最少必须保留 1 人；② 赛果更正时允许修改首发阵容；③ 未开赛隐藏行内「⇄」换人按钮，换人统一走带「场节 + 本节时间」的换人抽屉（未开赛留空不写死 00:00）；④ 红牌罚下后停止出场时长累计并移入「已罚下」分区，若红牌有准确时间，仅允许在罚下时间之前补录除红黄牌外的事件（罚下时间后禁录），若红牌未标时间则全场均可补录除红黄牌外的事件。",
    details: [
      "2026-12-10/11 修复同步：APP 端限制首发不能全员换下（场上至少保留 1 人），编辑完成按钮使用绿色「完成」；花名册隐藏冗余的「场上(N)」分隔条，仅保留「替补 (N)」与「已罚下 (N)」分区。",
      "未开赛状态需要补录换人时，在换人抽屉顶部提供「赛前调首发？去改首发」分流入口，不与赛前调阵混淆。",
    ],
    source: "飞书《赛事沟通群》2026-12-08 / 12-10 孙美玲 / 何密秘 / 任强 / 李鹏 · 开发周报 #11",
    updatedAt: "2026-12-11",
    pcRoutes: ["/football/matches/:matchId"],
    mobileScreens: ["F-05"],
  },
  {
    id: "qa-event-types-freekick",
    code: "QA-22",
    category: "execution",
    status: "final",
    question: "事件按钮如何命名排布？需要「任意球未进」吗？球队事件（角球/未关联球员）从哪里录？",
    aliases: ["任意球未进", "任意球破门", "任意球直接破门", "射偏/被扑", "球队事件", "角球", "球衣颜色", "事件类型"],
    verdict:
      "不需要「任意球未进」！任意球只统计直接破门（PC 标为「任意球直接破门」、移动端抽屉标为「任意球破门」）；普通未进统一更名为「射偏/被扑」兼容未来射门统计；移动端提供「队伍外侧圆形 + 号（及无花名册 + 记球队事件）」、PC 花名册下方提供「记球队事件（角球 / 未关联球员）」，开赛前后均可补录角球或分不清球衣号的事件（角球仅作球队统计）。",
    details: [
      "移动端事件抽屉 3 行防误触位置记忆布局：第 1 行 44px 高频大按钮「进球 | 射偏/被扑」；第 2 行「点球进 | 点球未进 | 任意球破门」（点球进/未进紧邻成对）；第 3 行球员模式「犯规 | 黄牌 | 红牌 | 乌龙球」，球队模式同位保留「犯规 / 加宽角球 / 乌龙球」。",
      "射门口径统一为：射门 = 己方主动进球 + 射偏/被扑 + 点球未进（不含乌龙球）；比赛列表、对阵图与录分头部同步展示可现场切换的主客队球衣颜色圆标。",
    ],
    source: "飞书《赛事沟通群》2026-12-04 宋力 / 李鹏 · 12-09/12-11 事件与球队统计优化",
    updatedAt: "2026-12-11",
    pcRoutes: ["/football/matches/:matchId"],
    mobileScreens: ["F-05"],
  },
  {
    id: "qa-correction-downstream-conflict",
    code: "QA-23",
    category: "execution",
    status: "v1-simplified",
    question: "已完赛更正成绩时，下游淘汰赛 / 多阶段晋级冲突怎么拦截？",
    aliases: ["晋级冲突", "成绩更正", "下一轮已落位", "下一阶段", "L1/L2/L3", "Dry-run"],
    verdict:
      "【12.11 短期简化口径】只要下一轮次（单阶段淘汰赛）或下一阶段（多阶段）球队已落位，先统一不允许保存更正并提示冲突；【远期精细规则】按改后试算 Diff 是否变化与下游是否开赛分 L1（无影响直接改）/ L2（下游均未开赛强提示覆盖签位并保留排期）/ L3（下游已开赛硬阻断，需倒序重置下游后修改）。",
    details: [
      "2026-12-09 群内确认：由于分组循环改排名即使晋级名单不变也会改变交叉对阵，先按“下一轮/下一阶段已落位即禁止更正”简化落地保证一致性，后续再升级 L1/L2/L3 试算 Diff。",
    ],
    source: "飞书《赛事沟通群》2026-12-03 李鹏 · 12-09 何密秘 / 李鹏确认",
    updatedAt: "2026-12-09",
    pcRoutes: ["/football/matches/:matchId", "/football/stages"],
    mobileScreens: ["F-05"],
  },

  // ==================== 6. forfeit ====================
  {
    id: "qa-forfeit-rules-final",
    code: "QA-24",
    category: "forfeit",
    status: "final",
    question: "弃权判负时，已录个人进球/红黄牌怎么处理？更大实际分差与补录事件怎么算？",
    aliases: ["弃权", "弃权判负", "0:3", "0:4", "清空重录", "个人进球保留", "自动兜底重算", "FIX-08"],
    verdict:
      "① 个人数据全保留：所有已录或弃权后补录的真实个人进球、红黄牌、换人、MVP 一律保留并计入个人榜单，绝不在标弃权时清空事件，系统判罚的 0:3 也不生成假个人进球；② 弃权后不锁定花名册，每次增删进球必须自动重算一次官方裁定比分兜底；③ 积分榜与净胜球只按官方裁定比分算（开启保留大比分且胜方净胜 > 3 球如 0:4 保留实际比分，其余情况含 1:0 后主队弃权一律兜底 0:3 / 3:0）。",
    details: [
      "APP F-05「••• 更多操作」抽屉仅保留 3 个单选（{主队} 弃权 / {客队} 弃权 / 清空重录）+ 底部「确定」，无额外预览卡片。",
      "确认弃权后回到与正常完全一致的录入界面：主客队外侧对称挂 `[弃权]` 标签，计时条位替换为静态提示条；再次点 `•••` 取消选中弃权队即可无损恢复按事件计分。",
      "选择「清空重录」后「确定」变红色危险态，点击弹出二次确认「所有录入数据将会全部清空」。",
    ],
    table: {
      headers: ["位置 / 场景", "最终标准文案 / 处理动作"],
      rows: [
        ["录入态·已标弃权提示条", "已有球队弃权，比赛结束 · 请点击右上角「完赛」"],
        ["更正态·有改动提示条", "记录已修改，请点击右上角「保存」生效"],
        ["PC 记录单·顶部黄条", "{弃权队}已弃权，比赛结束 · 仍可继续补录红黄牌或进球（比分按弃权规则自动兜底，再点「已弃权」可取消）"],
        ["只读战报·Meta 下方", "{弃权队}已弃权，本场按弃权规则判负"],
        ["清空重录·二次弹窗", "所有录入数据将会全部清空（取消 / 确认）"],
      ],
    },
    pitfall:
      "【旧口径纠偏】12 月 7 日群聊曾短暂讨论过“判 0:3 时个人进球不计入射手榜”，之后已正式定稿为《弃权判负提示文案与逻辑规范（终稿）》与 FIX-08：**所有真实个人进球与红黄牌全部保留计入个人榜单**，团队积分榜则按官方裁定比分结算。",
    source: "《弃权判负提示文案与逻辑规范.md》· FIX-08 · 开发周报 #13",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/matches/:matchId", "/football/discipline", "/football/stats"],
    mobileScreens: ["F-05"],
  },

  // ==================== 7. ocr ====================
  {
    id: "qa-ocr-rules-all",
    code: "QA-25",
    category: "ocr",
    status: "final",
    question: "「录入中」支持拍照 OCR 吗？OCR 清洗导入流程、场节/加时、换人如何对应？",
    aliases: ["OCR", "拍照识别", "记录单", "录入中OCR", "场节", "加时勾选", "换人下场上场", "二维码"],
    verdict:
      "①「录入中」状态不提供 OCR 入口（仅待录入态支持；重扫须先清空恢复待录入）；② 当前原型已精简为「服务端清洗分离出 100% 合法的 validData 后直通导入 F-05 现场录入页 + 顶部提示条核对」，原图随赛果永久归档；③ 记录单场节区统一为「节次手写单格 + 加时勾选框」全赛制通用；④ 换人行左侧主/客号填下场球员、最右侧「上[ ]」填上场球员，静态印刷区严禁 OCR 读汉字（全部由二维码 matchId 查库）。",
    details: [
      "二维码格式 `campus-fc://match/{matchId}?p={1|2}`：同时扫正反两页时校验 matchId 必须一致，把 P2 第 13–41 行拼接到 P1 第 1–12 行后。",
      "场节映射：未勾加时 → REGULAR（上/1→R1、下/2→R2、数字 n→Rn；2 节制写「上」与写「1」等价）；已勾加时 → EXTRA（留空/1/上→E1、2/下→E2、n→En）。",
      "四个角定位锚点（3×3mm 实心黑块）或二维码识别失败时可直接返回重拍提示。",
    ],
    table: {
      headers: ["OCR 异常场景", "服务端清洗策略", "是否导入 validData"],
      rows: [
        ["首发勾选超赛制人数", "按勾选置信度降序、同置信度按背号升序截取前 N 人，其余放回替补", "是（仅前 N 人）"],
        ["首发勾选少于赛制人数", "原样保留，允许校园赛少打一人", "是"],
        ["漏填分:秒", "正常导入（系统原生支持无时间事件）", "是"],
        ["手写终场比分 ≠ 流水进球", "保留已识别合法事件（记分牌按事件算），顶部提醒核对漏记", "是（附提醒）"],
        ["同行填两队号 / 查无此背号 / 同行多事件 / 换人缺号 / 秒>59", "跳过该行不导入（零污染保护），写入 skippedNotices 供核对", "否（跳过）"],
      ],
    },
    pitfall:
      "早期《OCR 识别参数逻辑与对接说明》曾设计独立中间页 F-05B，当前原型（12-08 定版）已简化为清洗后直通 F-05 现场录分页 + 顶部提示核对，开发请以当前原型流程为准。",
    source: "飞书 2026-12-04/12-08/12-09 李鹏 · 《比赛记录单-OCR识别参数逻辑与对接说明.md》· 开发周报 #6",
    updatedAt: "2026-12-09",
    pcRoutes: ["/football/matches", "/football/matches/:matchId", "/football/handbook"],
    mobileScreens: ["F-05A", "F-05"],
  },

  // ==================== 8. stats ====================
  {
    id: "qa-stats-tabs-suspension-ranking",
    code: "QA-26",
    category: "stats",
    status: "final",
    question: "数据统计分栏归属、三大榜单排序规则与左侧绿条动态判定怎么算？",
    aliases: ["射手榜", "MVP榜", "球队榜", "左侧绿条", "场均", "零牌文明队", "赛况", "球员榜", "FIX-09"],
    verdict:
      "① 顶部固定 3 栏「赛况 | 球员榜 | 统计」：「赛况」按阶段切换且严格匹配阶段真实赛制，「球员榜」与「统计」按全设项汇总并隐藏阶段条；② 射手榜与 MVP 榜严禁按场均倒挂，分别按总进球与累计当选次数降序（并列保留）；③ 球队防守/纪律榜设最低场次门槛按场均升序；④ 左侧绿条严禁写死 index === 0（积分榜按 rank <= advanceCount，射手/MVP 按 rank === 1 并列全亮）。",
    details: [
      "射手榜口径：总进球 = 运动战进球 + 任意球进 + 常规/加时点球进（不含乌龙与点球大战）；2×2 副标仅在非零时展示「点球 X · 任意球 Y」。",
      "MVP 榜与金球奖候选：严格按累计当选次数降序且保留并列（严禁按场均，防止 1 场 1 次反超冠军队 4 场 2 次）；同时附真实出场场次与总进球供评奖参考。",
      "PC 后台必须在「比赛执行」下挂载独立「数据统计」页（FIX-09），不能只把积分榜藏在对阵图最底部。",
      "红黄牌与停赛的双路线计算口径详见 QA-27；「赛况」积分榜/轮次切换与自适应筛选阈值详见 QA-29。",
    ],
    pitfall:
      "带有左侧 3px 指示竖条的榜单列表：① 积分榜仅对晋级名额展示绿色竖条（未出线留白不加红条，避免全组亮条弱化「前N出线」焦点）；② 禁止用 `border-l-[3px]` 与外层 `divide-[...]` 或行 `border-b` 混用（否则会出现第 2 行起被灰色覆盖或交界处灰色斜角缺口）；正确做法是行容器设 `relative` 并渲染独立绝对定位的全高竖条（`absolute inset-y-0 left-0 w-[3px]`）。",
    table: {
      headers: ["榜单", "排序优先级", "门槛 / 特殊规则", "左侧绿条判定"],
      rows: [
        ["循环积分榜", "设项积分规则（默认胜3平1负0）→ 同分排序优先级", "跨组比较自动跳过相互战绩", "rank <= 阶段晋级数 advanceCount"],
        ["射手榜", "总进球 DESC → 点球数 ASC → 出场场次 ASC", "同条件并列；零值标签隐藏", "rank === 1（所有并列第一全亮）"],
        ["MVP 榜", "累计当选次数 DESC（严格并列）", "附出场 X 场 · 进 Y 球，绝不用场均", "rank === 1（所有并列第一全亮）"],
        ["球队榜（攻/防/纪）", "进攻：总进球 DESC；防/纪：场均失球/牌数 ASC", "防/纪须满足：已赛 ≥ 最高场次一半且 ≥ 2 场；零牌标「零牌文明队」", "按名次高亮"],
      ],
    },
    source: "飞书 2026-12-09 孙美玲 / 何密秘 / 李鹏 · 开发周报 #1/#2/#5/#8/#10 · FIX-09",
    updatedAt: "2026-12-15",
    pcRoutes: ["/football/stats", "/football/awards"],
    mobileScreens: ["F-03"],
  },
  {
    id: "qa-cards-suspension-dual-track",
    code: "QA-27",
    category: "stats",
    status: "final",
    question: "红黄牌统计与停赛提示怎么算？为什么必须拆成「历史数据榜」和「停赛资格」两套独立路线？",
    aliases: [
      "红黄牌",
      "两套路线",
      "停赛名单",
      "停赛提示",
      "停赛核销",
      "跨阶段清零",
      "两黄变一红",
      "一黄一红",
      "差1黄停赛",
      "停赛出场",
      "effectiveYellows",
      "pendingBanMatches",
    ],
    verdict:
      "必须严格拆分为两套独立逻辑：①「历史展示数据榜」（yellow / red）统计全设项所有已完赛累计牌数、永不清零；②「停赛资格状态机」（effectiveYellows / pendingBanMatches）按球队已完赛时间顺序逐场推演，默认累计 2 黄停 1 场 / 1 红停 1 场，跨阶段仅清零黄牌不清红牌停赛，下场完赛无论是否出场均自动核销 1 场。单场折算共用规则（两黄变一红去 2 黄只计 1 红，一黄一直红则黄红均计），并彻底移除「差 1 黄停赛」标签。",
    details: [
      "页面结构统一改名为「停赛名单与红黄牌」，分上下两区：上区置顶当前待停赛名单（pendingBanMatches > 0），下区客观展示全部历史红黄牌记录。",
      "非强制停赛与放行留痕：停赛提醒不强锁禁上；下场完赛后无论该球员未出场还是被老师放行上场，pendingBanMatches 均减 1 自动核销（若实际出场则累加 bypassedCount：PC 可附标「停赛出场 X 次」，APP 仅客观展示 X红/Y黄 不暴露放行次数）。",
      "单场红黄牌折算与时间顺序推演可参考原型 computeDisciplineCardStats 与 summarizeMatchPlayerCards。",
    ],
    table: {
      headers: ["对比维度", "路线 1：历史展示数据榜（客观记录）", "路线 2：停赛资格与提醒（动态状态机）"],
      rows: [
        ["展示位置", "下区「红黄牌记录」、球队纪律榜、学生档案", "上区置顶「当前停赛名单」（pendingBanMatches > 0；已移除「差1黄停赛」）"],
        ["核心字段", "yellow、red（累计总数）", "effectiveYellows、pendingBanMatches、banReason、bypassedCount"],
        ["统计范围", "全设项所有已完赛场次累计，永不清零历史事实", "按球队已完赛场次时间顺序逐场推演"],
        ["跨阶段清零规则", "不清零（保留历史吃牌记录）", "仅清零 effectiveYellows；红牌遗留停赛不清零，顺延至下阶段"],
        ["达阈值 / 核销机制", "只增不减，客观展示 X红 / Y黄", "满阈值或红牌 → pendingBanMatches +1；下场完赛无论是否放行均自动 -1 核销"],
        ["单场折算（共用）", "两黄变一红去除 2 黄只计 1 红；一黄 + 直接红牌则黄红均计", "同左（避免单场两黄变一红被双重处罚）"],
      ],
    },
    pitfall:
      "严禁拿历史总黄牌直接算停赛，否则跨阶段清零或停赛核销后会出现「左侧显示 2 黄、右侧还标差 1 黄停赛或一直挂停赛」的错乱；也不要把停赛名单里移除的「差 1 黄停赛」标签加回来。",
    source: "《开发周报_2026-12-05.md》第 4 项 · 飞书 2026-12-10 任强 · 原型 computeDisciplineCardStats",
    updatedAt: "2026-12-10",
    pcRoutes: ["/football/stats", "/football/discipline", "/football/matches/:matchId"],
    mobileScreens: ["F-03", "F-05"],
  },
  {
    id: "qa-v1-scope-boundary",
    code: "QA-28",
    category: "stats",
    status: "v1-simplified",
    question: "12 月 11 日短期版本哪些功能明确暂不做？（研发防超范围开发清单）",
    aliases: ["12.11 范围", "暂不做", "不开发", "领队报名", "手机端排期", "表彰", "秩序册", "分组循环", "双循环"],
    verdict:
      "12 月 11 日版本只保「汉峪小学足球从建赛事到录成绩走通 + APP 基本数据展示」。明确暂不做：① 领队/家长外部 H5 报名链路；② 分组循环与双循环生成；③ 手机端重新排期（F-02A~D）；④ 移动端首页「参赛球队」和「表彰」卡片跳转入口；⑤ 表彰发布/列表与秩序册/成绩册导出；⑥ 保存阶段模板、开放时段与开球时间解耦、活动层权限/全站菜单大改。",
    details: [
      "移动端首页（F-01）本版本只要保证统计卡片数字准确即可，参赛球队与表彰两个卡片入口暂不做。",
      "活动层新建 403、老菜单排序调整及术语全局重命名等非阻断项不纳入 12.11 紧急清单，避免分散研发精力。",
    ],
    source: "《开发周报_2026-12-05.md》第三章 · 飞书 12-07/12-09 李鹏 · 《12月11日上线问题优化清单》",
    updatedAt: "2026-12-10",
    pcRoutes: [
      "/football/dashboard",
      "/football/registration",
      "/football/stages",
      "/football/schedule",
      "/football/awards",
      "/football/handbook",
    ],
    mobileScreens: ["F-01", "F-02A", "F-02B", "F-02C", "F-04"],
  },
  {
    id: "qa-stage-rounds-filter-thresholds",
    code: "QA-29",
    category: "stats",
    status: "final",
    question: "「赛况」的积分榜/对阵图与「轮次」视图怎么切换？组别与轮次筛选什么时候显示、阈值是多少？",
    aliases: ["轮次筛选", "全部组", "看赛程", "赛况视图", "阈值", "16强", "8强", "进行中圆点", "阶段赛况"],
    verdict:
      "① 各阶段「赛况」主标题统一简化为「{阶段名}赛况」，底部仅保留赛制与规则摘要；② 分组循环与单循环支持「积分榜 | 轮次」切换（点分组积分榜右上角「赛程 › / 看赛程 →」直达该组轮次），淘汰赛统一为「对阵图/树图 | 轮次」；③ 轮次筛选条按赛制采用分级阈值，低于阈值时隐藏筛选胶囊、仅保留轮次小标题分段防头部臃肿。",
    details: [
      "筛选交互形态：移动端采用单行「[ 全部组 ▾ ] + 横滑轮次胶囊」（永远只占 1 行高度），PC 端采用「左侧组别胶囊 + 右侧轮次胶囊」；首个仍有未完赛场次的当前进行轮右上角带绿色圆点提示。",
      "分组循环的轮次胶囊显示条件按「阶段总场次 ≥ 8（且 ≥ 3 轮）」而非单组剩余场次判断，防止从「全部组」切进单个小组时右侧轮次条突然消失造成布局跳动。",
      "淘汰赛 4 强 / 8 强仅 4~8 场且已有树图和名次落位卡，收起筛选胶囊直接按轮次标题分段展示；16 强及以上（≥ 4 轮且 ≥ 12 场）再自动展开轮次筛选。",
    ],
    table: {
      headers: ["阶段赛制", "组别筛选显隐", "轮次胶囊显示阈值（须同时满足）", "默认交互"],
      rows: [
        ["分组循环", "小组数 ≥ 2 必显", "轮次 ≥ 3 且 阶段总场次 ≥ 8", "支持积分榜「赛程 ›」一键跳入对应组"],
        ["单循环赛", "无分组", "轮次 ≥ 4 且 场次 ≥ 8（5 队单循环起）", "3~4 队仅按轮次小标题分段"],
        ["淘汰赛", "无分组", "轮次 ≥ 4 且 场次 ≥ 12（16 强起）", "4/8 强不显胶囊；含树图与轮次落位进展示"],
      ],
    },
    source: "2026-12-11 数据统计赛况与轮次筛选交互优化（DataMobileScreen / StatsAwardsPage）",
    updatedAt: "2026-12-11",
    pcRoutes: ["/football/stats"],
    mobileScreens: ["F-03", "F-02D"],
  },
];

/** 将任意足球 PC 路径归一化为 guides / Q&A 使用的路由模式 */
export function normalizeFootballRoute(pathname: string): string {
  const clean = pathname.split("?")[0].split("#")[0];
  if (/^\/football\/matches\/[^/]+$/.test(clean)) {
    return "/football/matches/:matchId";
  }
  const known = [
    "/football/dashboard",
    "/football/competitions",
    "/football/discipline",
    "/football/entries",
    "/football/stages",
    "/football/bracket",
    "/football/resources",
    "/football/schedule",
    "/football/matches",
    "/football/registration",
    "/football/stats",
    "/football/awards",
    "/football/handbook",
    "/football/docs",
  ];
  const matched = known.find((r) => clean === r || clean.startsWith(`${r}/`));
  return matched ?? clean;
}

export function getQaForPcRoute(pathname: string): QaItem[] {
  const route = normalizeFootballRoute(pathname);
  return FOOTBALL_QA_ITEMS.filter((item) => item.pcRoutes.includes(route));
}

export function getQaForMobileScreen(screenCode: string): QaItem[] {
  return FOOTBALL_QA_ITEMS.filter((item) => item.mobileScreens?.includes(screenCode));
}

export function searchQaItems(
  query: string,
  category: QaCategoryId | "all",
  status: QaStatus | "all"
): QaItem[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return FOOTBALL_QA_ITEMS.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (status !== "all" && item.status !== status) return false;
    if (tokens.length === 0) return true;

    const haystack = [
      item.code,
      item.question,
      item.verdict,
      item.pitfall ?? "",
      item.source,
      ...item.aliases,
      ...item.details,
      ...(item.table?.headers ?? []),
      ...(item.table?.rows.flat() ?? []),
    ]
      .join(" ")
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });
}

export const QA_STATUS_META: Record<QaStatus, { label: string; badgeClass: string }> = {
  final: {
    label: "已定稿",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  "v1-simplified": {
    label: "12.11 简化口径",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  "next-version": {
    label: "下版本规划",
    badgeClass:
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
  },
};

export const PC_ROUTE_LABELS: Record<string, string> = {
  "/football/dashboard": "赛事概览",
  "/football/competitions": "比赛设项",
  "/football/discipline": "设项配置",
  "/football/entries": "参赛球队",
  "/football/stages": "阶段与编排",
  "/football/bracket": "对阵图",
  "/football/resources": "场地与时段",
  "/football/schedule": "赛程排期",
  "/football/matches": "赛果录入",
  "/football/matches/:matchId": "单场记录单",
  "/football/registration": "报名管理",
  "/football/stats": "数据统计",
  "/football/awards": "表彰发布",
  "/football/handbook": "秩序册",
};
