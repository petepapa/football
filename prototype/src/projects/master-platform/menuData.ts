export type RoleId =
  | "national_admin"
  | "provincial_manager"
  | "district_admin"
  | "city_staff"
  | "school_teacher";

export interface RoleDefinition {
  id: RoleId;
  levelBadge: string;
  name: string;
  shortTitle: string;
  accountExample: string;
  dataScope: string;
  description: string;
  consistencyNote: string;
}

export type ArchitectureMode = "longterm" | "shortterm";

export type WorkspaceId = "event-center" | "academic-fitness" | "foundation";

export type ChangeTag =
  | "名称纠偏"
  | "层级归并"
  | "排序前置"
  | "沉底归库"
  | "冗余合并"
  | "能力补齐"
  | "保持原位";

export interface WorkspaceDefinition {
  id: WorkspaceId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  targetUsers: string;
}

export interface InnerTabPreview {
  label: string;
  desc: string;
  sourceHint: string;
}

export interface MenuGroupDefinition {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  layoutRationale: string;
  workspaceId?: WorkspaceId;
}

export interface RoleAccessDetail {
  visible: boolean;
  scope: string;
  operations: string;
}

export interface MenuItemDefinition {
  id: string;
  order: number;
  groupId: string;
  workspaceId?: WorkspaceId;
  title: string;
  originalGroup: string;
  originalTitle: string;
  originalRoute: string;
  changeTags: ChangeTag[];
  summary: string;
  optimizationReason: string;
  innerTabs?: InnerTabPreview[];
  roleAccess: Record<RoleId, RoleAccessDetail>;
}

export const ROLES: RoleDefinition[] = [
  {
    id: "national_admin",
    levelBadge: "L1 · 最高权限",
    name: "全国总控管理员",
    shortTitle: "全国总控（最高权限）",
    accountExample: "平台超级管理员视角",
    dataScope: "全国全量活动 / 赛事 / 学校 / 用户与标准库",
    description:
      "拥有全部 9 大分组共 31 项菜单的完整查看与管理权限，用于校准全平台菜单拓扑与标准层级。",
    consistencyNote:
      "以最高权限下的「9 组 · 31 项」作为全站菜单骨架基准；其余低层级角色严格复用同一套分组名、叶子名与前后排序，仅按职责做只读/隐藏裁剪。",
  },
  {
    id: "provincial_manager",
    levelBadge: "L2 · 省级权限",
    name: "省级赛事负责人",
    shortTitle: "省级赛事负责人",
    accountExample: "省级体卫艺 / 大赛负责人",
    dataScope: "本省辖区内活动、赛事、参赛数据与人员配置",
    description:
      "负责统筹全省范围的赛事活动规划、下属地市/区县赛事监管、公告审核及专员团队管理。",
    consistencyNote:
      "隐藏与省级业务无关的教务体测、题库与全局系统用户配置，但保留的赛事主干菜单顺序与最高权限完全一致（先总控 → 再报名参保 → 编排 → 赛果）。",
  },
  {
    id: "district_admin",
    levelBadge: "L3 · 区县编排",
    name: "区县赛事管理员",
    shortTitle: "区县赛事管理员",
    accountExample: "对应测试账号 A（18700000009）",
    dataScope: "本区县主办的活动、下属赛事、场地排期与学校组织",
    description:
      "承担全区县校园赛事的建项、阶段编排、场地时段规划及赛事过程督导，是实际办赛的核心组织方。",
    consistencyNote:
      "修正原系统账号 A 缺少活动类型查询权限且菜单顺序倒置的问题：保留完整的「赛事总控 → 报名与参保 → 赛程编排 → 比赛与成绩」顺序链路。",
  },
  {
    id: "city_staff",
    levelBadge: "L4 · 市级专员",
    name: "市级赛事专员",
    shortTitle: "市级赛事专员",
    accountExample: "对应测试账号 B（18100009992）",
    dataScope: "授权辖区学校（如镜湖区小学、蚌埠市小学）的报名与赛果执行",
    description:
      "驻校/驻区赛事服务专员，核心负责核对学校班级学生底座、代建参赛队伍、录入队员名单及现场赛果录分。",
    consistencyNote:
      "修正原系统向专员误暴露「活动类型配置」「空活动管理」的权限倒挂问题：专员视角仅聚焦参赛组织、编排查看与赛果录入，菜单位置与上级管理员保持一致。",
  },
  {
    id: "school_teacher",
    levelBadge: "L5 · 学校教师",
    name: "学校体育教师 / 领队",
    shortTitle: "学校教师",
    accountExample: "校内联赛 / 运动会教师账号",
    dataScope: "仅限本校本班学生、本校代表队与本校相关比赛场次",
    description:
      "以学校和班级为边界开展校内联赛、校运会或代表校外参赛：查看赛程安排、确认代表队与名单、维护本校学生与体测数据、核对本校赛果。",
    consistencyNote:
      "大幅裁剪平台运营与跨校治理菜单（保留 14 项高频功能），但一级菜单结构与名称与总平台完全对齐，避免教师在多个赛事角色文档间切换时迷失路径。",
  },
];

export const MENU_GROUPS: MenuGroupDefinition[] = [
  {
    id: "tournament-hub",
    order: 1,
    title: "赛事总控",
    subtitle: "活动 → 赛事 → 学期计划",
    layoutRationale:
      "确立「活动包含赛事」的顶层起点，将原藏在「比赛设置」下的活动/比赛移至第一位，并将「比赛管理」正名为「赛事管理」，消除与单场对阵重名。",
  },
  {
    id: "registration-insurance",
    order: 2,
    title: "报名与参保",
    subtitle: "建队 → 报名 → 名单 → 保险",
    layoutRationale:
      "将原本分散在「比赛设置」与「保险管理」下的 5 个参赛相关页面合并归组，并把「参赛队伍 → 队伍报名管理」前置在成绩模块之前（“队伍”同时兼容各类体育代表队/团队）。",
  },
  {
    id: "arrangement",
    order: 3,
    title: "赛程编排",
    subtitle: "场地时段 → 阶段编排 → 对阵图 → 排期",
    layoutRationale:
      "将「赛程编排」整体前置到「比赛与成绩」之前；组内把「场地与时段」资源池调整至第 1 位，符合“先定场地时段，再建阶段落位与排期”的真实动线。",
  },
  {
    id: "execution-score",
    order: 4,
    title: "比赛与成绩",
    subtitle: "比赛赛果录入 + 综合成绩管理",
    layoutRationale:
      "承接编排之后的具体比赛执行：把原「比赛执行/赛果录入」与「比赛设置/成绩管理」归拢，通过命名清晰区分“对抗类单场赛果录入”与“计量计数/达标类综合成绩”。",
  },
  {
    id: "academic-fitness",
    order: 5,
    title: "教务与体测",
    subtitle: "校历 → 课程 → 体测方案 → 体测记录",
    layoutRationale:
      "维持校内日常教务与体质健康测试的独立闭环，组内按「校历学期基础 → 课程安排 → 体测方案 → 体测记录」自然顺序排列。",
  },
  {
    id: "notice-resource",
    order: 6,
    title: "公告与资源",
    subtitle: "公告发布审核 + 视频 + 题库",
    layoutRationale:
      "将原本各自占一个一级菜单的「公告管理」「资源库」「题库管理」三个低频内容服务菜单合并，大幅减少侧边栏一级菜单碎片化。",
  },
  {
    id: "standards-library",
    order: 7,
    title: "赛事标准库",
    subtitle: "活动类型配置 + 设项模板库",
    layoutRationale:
      "将原置顶第 1 位的「设项管理」与原「比赛设置/活动类型」沉底收敛为标准字典库，避免运营一进系统误以为要先从底层模板开始建项。",
  },
  {
    id: "organization",
    order: 8,
    title: "组织架构",
    subtitle: "学校 → 年级 → 班级 → 学生",
    layoutRationale:
      "保留学校/年级/班级/学生四级基础底座顺序不变，明确其作为全平台共用基础档案的定位，下沉至业务主线之后。",
  },
  {
    id: "personnel-auth",
    order: 9,
    title: "人员与权限",
    subtitle: "赛事负责人 → 赛事专员 → 系统用户",
    layoutRationale:
      "保留人员管理范围，将与赛事业务强相关的「赛事负责人」「赛事专员」前置，底层「系统用户管理」置末。",
  },
];

function access(
  visible: boolean,
  scope: string,
  operations: string
): RoleAccessDetail {
  return { visible, scope, operations };
}

export const MENU_ITEMS: MenuItemDefinition[] = [
  // 1. 赛事总控 (3)
  {
    id: "activity",
    order: 1,
    groupId: "tournament-hub",
    title: "活动管理",
    originalGroup: "比赛设置",
    originalTitle: "活动管理",
    originalRoute: "/event/activity",
    changeTags: ["层级归并", "排序前置"],
    summary: "创建与维护顶层大型赛事活动（定义活动周期、主办方、赛段框架及活动包含的设项范围）。",
    optimizationReason:
      "原系统将最高层级的「活动管理」藏在「比赛设置」二级下且排在「设项管理」之后；现升格至「赛事总控」第 1 位，确立「活动 → 赛事 → 设项 → 比赛」的入口顺序。",
    roleAccess: {
      national_admin: access(true, "全国全部活动", "新建、复制、查看详情、下钻创建下属赛事"),
      provincial_manager: access(true, "本省辖区活动", "新建、复制、查看本省活动与下属赛事进度"),
      district_admin: access(true, "本区县创建/托管活动", "新建、复制、维护活动赛段与设项范围"),
      city_staff: access(false, "无独立活动管理权", "仅在报名/赛果页面下拉选择已发布活动，避免空列表误导"),
      school_teacher: access(false, "不展示", "校级教师聚焦参赛与录分，不直接维护顶层活动容器"),
    },
  },
  {
    id: "tournament",
    order: 2,
    groupId: "tournament-hub",
    title: "赛事管理",
    originalGroup: "比赛设置",
    originalTitle: "比赛管理",
    originalRoute: "/event/match",
    changeTags: ["名称纠偏", "层级归并", "排序前置"],
    summary: "在指定活动与赛段下新建具体赛事，关联活动设项并配置竞赛规则、报名时间、裁判与发布状态。",
    optimizationReason:
      "原名「比赛管理」与编排/录分中的单场「比赛」严重重名；现统一正名为「赛事管理」，并紧随「活动管理」之后体现包含关系。",
    roleAccess: {
      national_admin: access(true, "全国全部赛事", "新建、编辑、发布、复制、查看名单、跳转编排"),
      provincial_manager: access(true, "本省辖区赛事", "新建、编辑、发布、督导本省各区县赛事"),
      district_admin: access(true, "本区县赛事", "新建、编辑、发布校内/区级赛事并配置专项竞赛规则"),
      city_staff: access(true, "辖区学校可见赛事", "只读查看赛事规程、报名时间与设项规则（隐藏新建按钮）"),
      school_teacher: access(true, "本校受邀/校内赛事", "查看赛事详情与竞赛规则，发起校内赛或进入报名"),
    },
  },
  {
    id: "scheduling-plan",
    order: 3,
    groupId: "tournament-hub",
    title: "学期赛事计划",
    originalGroup: "赛事计划（独立一级）",
    originalTitle: "赛事计划",
    originalRoute: "/event/scheduling",
    changeTags: ["名称纠偏", "层级归并"],
    summary: "按学校与学年学期维护学期级赛事统筹计划，关联活动、赛段并跟踪整体编排方案状态。",
    optimizationReason:
      "原系统作为孤立一级菜单散落在「人员管理」与「比赛执行」之间；现归入「赛事总控」并命名为「学期赛事计划」，与「场地与时段开放方案」明确区分。",
    roleAccess: {
      national_admin: access(true, "全国全部计划", "查看、新建、编辑各校学期赛事计划"),
      provincial_manager: access(true, "本省学校计划", "查看与统筹本省学校学期赛事计划"),
      district_admin: access(true, "本区县学校计划", "新建、编辑本区县各学校学期赛事计划"),
      city_staff: access(true, "授权学校计划", "查看与协助维护授权学校的学期比赛计划"),
      school_teacher: access(true, "本校学期计划", "查看并执行本校学期赛事计划"),
    },
  },

  // 2. 报名与参保 (5)
  {
    id: "teams",
    order: 4,
    groupId: "registration-insurance",
    title: "参赛队伍",
    originalGroup: "比赛设置",
    originalTitle: "参赛队伍",
    originalRoute: "/competition/teams",
    changeTags: ["层级归并", "排序前置"],
    summary: "按活动 → 赛事 → 设项组织学校/班级/团体生成参赛队伍（兼容球队、运动会代表队等），维护简称、领队、教练、队色与种子标记。",
    optimizationReason:
      "总平台覆盖多体育项目，保留通用命名「参赛队伍」（不具象为“球队”），从「比赛设置」归入「报名与参保」第 1 位，先建队伍再录成员名单。",
    roleAccess: {
      national_admin: access(true, "全量参赛队伍", "查看、添加、编辑、设置种子队、跳转报名名单"),
      provincial_manager: access(true, "本省参赛队伍", "查看、审核、协助维护本省代表队与种子队"),
      district_admin: access(true, "本区县赛事队伍", "添加、编辑、设置种子队、审核参赛资格"),
      city_staff: access(true, "授权学校队伍", "按班级/学校生成代表队、维护领队教练及队色"),
      school_teacher: access(true, "本校代表队", "为本校/本班生成参赛队伍、维护简称与标识颜色"),
    },
  },
  {
    id: "registration-manage",
    order: 5,
    groupId: "registration-insurance",
    title: "队伍报名管理",
    originalGroup: "比赛设置",
    originalTitle: "报名管理",
    originalRoute: "/competition/registration-manage",
    changeTags: ["名称纠偏", "层级归并", "排序前置"],
    summary: "面向各类团体/代表队设项录入或 Excel 导入队员名单，配置参赛号码/角色、队长标记并核验人数上下限。",
    optimizationReason:
      "原系统把「报名管理」排在「成绩管理」之后，动线倒置；现紧随「参赛队伍」之后并采用跨项目通用名称「队伍报名管理」，与全量个人名单明确区分。",
    roleAccess: {
      national_admin: access(true, "全量报名记录", "新增报名、Excel 导入、查看/编辑成员、审核"),
      provincial_manager: access(true, "本省报名记录", "查看、导入、审核本省各代表队报名名单"),
      district_admin: access(true, "本区县赛事报名", "查看、审核、补充或调整区域赛事成员名单"),
      city_staff: access(true, "授权学校报名", "新增报名、批量导入名单、修改号码与队长"),
      school_teacher: access(true, "本校队伍报名", "为本校已建队伍填报学生名单、号码与领队/队长"),
    },
  },
  {
    id: "registration-list",
    order: 6,
    groupId: "registration-insurance",
    title: "全量参赛名单",
    originalGroup: "比赛设置",
    originalTitle: "参赛名单",
    originalRoute: "/event-record/registration",
    changeTags: ["名称纠偏", "层级归并"],
    summary: "跨项目汇总查询、导出与打印已报名运动员明细台账（兼容个人/计量等全类型赛事报名查询）。",
    optimizationReason:
      "原「参赛名单」「参赛队伍」「报名管理」三者名称相近极易点错；更名为「全量参赛名单」并置后，定位为全平台汇总查询与打印出口。",
    roleAccess: {
      national_admin: access(true, "全量参赛人员", "多维检索、导出名单、打印名单"),
      provincial_manager: access(true, "本省参赛人员", "按活动/赛段/比赛筛选并导出打印名单"),
      district_admin: access(true, "本区县参赛人员", "查询、导出、打印区县赛事参赛名单"),
      city_staff: access(true, "授权学校名单", "查询、核对、导出与打印授权学校参赛名单"),
      school_teacher: access(true, "本校参赛名单", "查看与打印本校所有参赛学生名单"),
    },
  },
  {
    id: "insurance-progress",
    order: 7,
    groupId: "registration-insurance",
    title: "保单提交进度",
    originalGroup: "保险管理",
    originalTitle: "保单提交进度",
    originalRoute: "/event-record/insurance/progress",
    changeTags: ["层级归并"],
    summary: "跟踪参赛学校或队伍在赛前提交体育意外保险证明的完成进度与未覆盖预警。",
    optimizationReason:
      "原「保险管理」独立为一级菜单，与报名资格核验脱节；归并到「报名与参保」末尾，体现“报名同步核保”的关联关系。",
    roleAccess: {
      national_admin: access(true, "全国参保进度", "全局监控各活动/学校保单提交完成率"),
      provincial_manager: access(true, "本省参保进度", "查看本省各校保单提交进度"),
      district_admin: access(true, "本区县参保进度", "督促未交保单学校完成赛前投保核验"),
      city_staff: access(true, "授权学校进度", "跟踪所负责学校保单提交情况"),
      school_teacher: access(true, "本校提交进度", "查看本校队伍投保进度并补齐缺漏"),
    },
  },
  {
    id: "insurance-record",
    order: 8,
    groupId: "registration-insurance",
    title: "参保记录",
    originalGroup: "保险管理",
    originalTitle: "参保记录",
    originalRoute: "/event-record/insurance/record",
    changeTags: ["层级归并"],
    summary: "查询与核验学生个体保单号、生效截止期及跨设项复用记录。",
    optimizationReason: "与「保单提交进度」同属报名参保闭环，合并归入「报名与参保」组内。",
    roleAccess: {
      national_admin: access(true, "全国参保记录", "查询、核验、导出全量参保记录"),
      provincial_manager: access(true, "本省参保记录", "查询与核验本省参保记录"),
      district_admin: access(true, "本区县参保记录", "核验区域赛事参赛学生保单有效期"),
      city_staff: access(true, "授权学校记录", "录入与核对授权学校学生保单记录"),
      school_teacher: access(true, "本校学生保单", "上传或查看本校参赛学生保单信息"),
    },
  },

  // 3. 赛程编排 (4)
  {
    id: "resources",
    order: 9,
    groupId: "arrangement",
    title: "场地与时段",
    originalGroup: "赛程编排",
    originalTitle: "场地与时段",
    originalRoute: "/competition/arrangement/resources",
    changeTags: ["排序前置"],
    summary: "按学校/校区与开放方案配置可用场地（兼容人制）、开放时段、每周常规比赛日及特殊禁赛日。",
    optimizationReason:
      "「赛程编排」整体前置到「比赛与成绩」之前；组内将「场地与时段」从第 3 位提至第 1 位，先配资源池再做阶段编排与排期。",
    roleAccess: {
      national_admin: access(true, "全国学校校区资源", "新增校区、方案、场地、开放时段与禁赛日"),
      provincial_manager: access(true, "本省校区资源", "查看与统筹省级赛事承办校场地资源"),
      district_admin: access(true, "本区县校区资源", "新增并维护区县赛事承办场地、时段与禁赛日"),
      city_staff: access(true, "授权学校场地", "维护所负责学校的场地兼容人制与开放时段"),
      school_teacher: access(true, "本校场地时段", "维护本校可用比赛场地、开放时段与校内禁赛日"),
    },
  },
  {
    id: "stages",
    order: 10,
    groupId: "arrangement",
    title: "阶段与编排",
    originalGroup: "赛程编排",
    originalTitle: "阶段与编排",
    originalRoute: "/competition/arrangement/stages",
    changeTags: ["保持原位"],
    summary: "按设项创建单阶段或多阶段串联（循环赛/淘汰赛/分组循环），生成比赛占位骨架并完成抽签落位与编排确认。",
    optimizationReason:
      "保留「阶段与编排」标准名称，放在「场地与时段」之后、「对阵图」之前，确保“建阶段 → 抽签落位 → 看图”的连续逻辑。",
    roleAccess: {
      national_admin: access(true, "全量阶段编排", "新建阶段、抽签落位、调整晋级来源、确认编排"),
      provincial_manager: access(true, "本省赛事阶段", "审核、查看或协助调整省级赛事阶段编排"),
      district_admin: access(true, "本区县赛事阶段", "新建阶段、生成占位、抽签落位与确认编排"),
      city_staff: access(true, "授权赛事阶段", "只读查看阶段结构与签位落位结果"),
      school_teacher: access(false, "不展示", "校内赛由区/校管理员编排，普通教师直接看对阵与赛程"),
    },
  },
  {
    id: "bracket",
    order: 11,
    groupId: "arrangement",
    title: "对阵图",
    originalGroup: "赛程编排",
    originalTitle: "对阵图",
    originalRoute: "/competition/arrangement/bracket",
    changeTags: ["保持原位"],
    summary: "以轮次对阵、淘汰赛晋级树、交叉对阵表视图展示各阶段签位、晋级路径及循环赛积分榜。",
    optimizationReason: "作为「阶段与编排」的可视化承接页面，紧接在其后保持不变。",
    roleAccess: {
      national_admin: access(true, "全量对阵图", "查看对阵图、图上换签、调整晋级来源与积分榜"),
      provincial_manager: access(true, "本省对阵图", "查看省级/地市赛事晋级图与积分榜"),
      district_admin: access(true, "本区县对阵图", "查看、换签、核对晋级关系与积分榜"),
      city_staff: access(true, "授权赛事对阵图", "只读查看各设项对阵图与实时积分榜"),
      school_teacher: access(true, "本校参与赛事对阵", "只读查看本校所属设项对阵图与小组积分"),
    },
  },
  {
    id: "schedule",
    order: 12,
    groupId: "arrangement",
    title: "赛程排期",
    originalGroup: "赛程编排",
    originalTitle: "赛程排期",
    originalRoute: "/competition/arrangement/schedule",
    changeTags: ["保持原位"],
    summary: "消费场地与时段开放方案，执行一键自动排期、单场调场冲突校验、按日批量顺延及赛程导出。",
    optimizationReason: "处于「赛程编排」最后一步，排期完成即向下流转至「比赛与成绩」。",
    roleAccess: {
      national_admin: access(true, "全量赛程排期", "自动排期、单场调场、批量顺延、导出赛程"),
      provincial_manager: access(true, "本省赛程排期", "查看、导出与统筹省级赛程排期"),
      district_admin: access(true, "本区县赛程排期", "执行自动排期、调场、批量顺延与导出"),
      city_staff: access(true, "授权学校赛程", "查看已排赛程、协助导出与校内临时调场"),
      school_teacher: access(true, "本校相关赛程", "查看与导出本校参赛场次时间与场地"),
    },
  },

  // 4. 比赛与成绩 (2)
  {
    id: "execution-matches",
    order: 13,
    groupId: "execution-score",
    title: "比赛赛果录入",
    originalGroup: "比赛执行",
    originalTitle: "赛果录入",
    originalRoute: "/competition/execution/matches",
    changeTags: ["名称纠偏", "排序前置"],
    summary: "按比赛日与状态查看具体比赛场次，打印记录单，录入比分、赛中关键事件（如得分/犯规/局分等）、处理弃权、确认完赛及事后更正。",
    optimizationReason:
      "原「比赛执行 > 赛果录入」排在「赛程编排」之前，业务顺序颠倒；现置于「赛程编排」之后并更名为「比赛赛果录入」，对应四层体系最末层的单场「比赛」。",
    roleAccess: {
      national_admin: access(true, "全量比赛场次", "打印记录单、录分、确认完赛、事后更正留痕"),
      provincial_manager: access(true, "本省比赛场次", "监督赛果录入进度、复核异常或更正成绩"),
      district_admin: access(true, "本区县比赛场次", "录分、确认完赛、事后更正成绩与弃权处理"),
      city_staff: access(true, "授权学校场次", "打印记录单、录分、录入事件、提交确认与更正"),
      school_teacher: access(true, "本校主客场次", "查看本队场次记录、配合裁判录分或查看战报"),
    },
  },
  {
    id: "legacy-score",
    order: 14,
    groupId: "execution-score",
    title: "综合成绩管理",
    originalGroup: "比赛设置",
    originalTitle: "成绩管理",
    originalRoute: "/event-record/score",
    changeTags: ["名称纠偏", "层级归并"],
    summary: "用于非对抗类对阵型的计量、计数与达标类比赛（如田径计时/远度、跳绳计数等）批量上传成绩表与查看成绩状态。",
    optimizationReason:
      "原入口混在「比赛设置」且只叫「成绩管理」，极易与对抗类「赛果录入」混淆；移至「比赛与成绩」组内并明确命名为「综合成绩管理」以作区分。",
    roleAccess: {
      national_admin: access(true, "全量综合成绩", "查看、上传与核验计量计数类比赛成绩"),
      provincial_manager: access(true, "本省综合成绩", "查看与汇总本省计数类项目成绩"),
      district_admin: access(true, "本区县综合成绩", "上传与管理区域计数类项目成绩"),
      city_staff: access(true, "授权学校成绩", "上传与查看授权学校计数类项目成绩"),
      school_teacher: access(true, "本校项目成绩", "上传或查看本校学生计数类项目成绩"),
    },
  },

  // 5. 教务与体测 (4)
  {
    id: "edu-calendar",
    order: 15,
    groupId: "academic-fitness",
    title: "校历管理",
    originalGroup: "教务管理",
    originalTitle: "校历管理",
    originalRoute: "教务管理 > 校历管理（专员端可见）",
    changeTags: ["排序前置"],
    summary: "维护学校学年学期起止时间、教学周与校内重要节假日安排。",
    optimizationReason: "原组内排在「课程管理」之后；调整为先定校历、再排课程与体测。",
    roleAccess: {
      national_admin: access(true, "全量学校校历", "统一配置与查看学年校历基准"),
      provincial_manager: access(false, "不展示", "省级赛事负责人不直接维护校级教务校历"),
      district_admin: access(false, "不展示", "区县编排端聚焦赛事，默认隐藏校内教务模块"),
      city_staff: access(true, "授权学校校历", "维护与核对服务学校的学年校历"),
      school_teacher: access(true, "本校校历", "查看与维护本校学年校历"),
    },
  },
  {
    id: "edu-course",
    order: 16,
    groupId: "academic-fitness",
    title: "课程管理",
    originalGroup: "教务管理",
    originalTitle: "课程管理",
    originalRoute: "教务管理 > 课程管理（专员端可见）",
    changeTags: ["保持原位"],
    summary: "管理学校体育课程排课、年级班级授课计划及随堂体育活动关联。",
    optimizationReason: "保持原教务管理能力不变，置于「校历管理」之后衔接体育课堂与体测。",
    roleAccess: {
      national_admin: access(true, "全量课程数据", "查看与配置课程模板"),
      provincial_manager: access(false, "不展示", "不涉及具体学校课堂排课"),
      district_admin: access(false, "不展示", "区县编排端默认隐藏校内课程模块"),
      city_staff: access(true, "授权学校课程", "协助服务学校维护体育课程数据"),
      school_teacher: access(true, "本校体育课程", "管理本人/本校体育课程计划"),
    },
  },
  {
    id: "fitness-plan",
    order: 17,
    groupId: "academic-fitness",
    title: "体测方案",
    originalGroup: "教务管理",
    originalTitle: "体测方案",
    originalRoute: "/fitness/plan",
    changeTags: ["保持原位"],
    summary: "配置国家学生体质健康标准测试方案、适用年级项目组合与测试安排。",
    optimizationReason: "归入「教务与体测」第 3 位，紧接校历课程之后、体测记录之前。",
    roleAccess: {
      national_admin: access(true, "全量体测方案", "创建、维护与查看体测方案"),
      provincial_manager: access(false, "不展示", "聚焦大赛统筹，暂不混入校内体测方案"),
      district_admin: access(true, "本区县体测方案", "统筹区县体测抽测或统测方案"),
      city_staff: access(true, "授权学校方案", "协助学校建立与维护体测方案"),
      school_teacher: access(true, "本校体测方案", "创建并执行本校体测方案"),
    },
  },
  {
    id: "fitness-record",
    order: 18,
    groupId: "academic-fitness",
    title: "体测记录",
    originalGroup: "教务管理",
    originalTitle: "体测记录",
    originalRoute: "/fitness/record",
    changeTags: ["保持原位"],
    summary: "采集、查询与统计学生各项目体质测试原始数据及评分等级。",
    optimizationReason: "置于「体测方案」之后，保持教务与体测闭环完整。",
    roleAccess: {
      national_admin: access(true, "全量体测记录", "查询、统计与导出学生体测记录"),
      provincial_manager: access(false, "不展示", "聚焦大赛管理"),
      district_admin: access(true, "本区县体测记录", "查看区县学校体测完成情况"),
      city_staff: access(true, "授权学校记录", "查看与协助导入体测成绩记录"),
      school_teacher: access(true, "本校学生记录", "录入、修改与导出本校学生体测记录"),
    },
  },

  // 6. 公告与资源 (4)
  {
    id: "notice-list",
    order: 19,
    groupId: "notice-resource",
    title: "公告列表",
    originalGroup: "公告管理",
    originalTitle: "公告列表",
    originalRoute: "/message/notice",
    changeTags: ["层级归并"],
    summary: "起草、发布并管理面向学校、教师或家长展示的赛事通知与规程公告。",
    optimizationReason: "将原本独立占据一级菜单的「公告」「资源库」「题库」合并为「公告与资源」，压缩主菜单长度。",
    roleAccess: {
      national_admin: access(true, "全国公告", "新增、编辑、下线与查看全部公告"),
      provincial_manager: access(true, "本省公告", "发布与管理本省范围赛事通知公告"),
      district_admin: access(true, "本区县公告", "起草、提交并管理本区县赛事公告"),
      city_staff: access(false, "不展示", "专员端不负责公告运营发布"),
      school_teacher: access(false, "不展示", "校级教师从工作台接收公告即可"),
    },
  },
  {
    id: "notice-approval",
    order: 20,
    groupId: "notice-resource",
    title: "公告审核",
    originalGroup: "公告管理",
    originalTitle: "公告审核",
    originalRoute: "/message/notice/approval",
    changeTags: ["层级归并"],
    summary: "对待发布的赛事公告内容进行合规复核与审批通过。",
    optimizationReason: "紧随「公告列表」置于「公告与资源」组内，保持公告采编审流程完整。",
    roleAccess: {
      national_admin: access(true, "全量待审公告", "审核通过或驳回各级提交的公告"),
      provincial_manager: access(true, "本省待审公告", "审核本省及下级提报的赛事公告"),
      district_admin: access(true, "本区县待审公告", "审核区县内校级公告发布申请"),
      city_staff: access(false, "不展示", "无公告审批权"),
      school_teacher: access(false, "不展示", "无公告审批权"),
    },
  },
  {
    id: "event-video",
    order: 21,
    groupId: "notice-resource",
    title: "大赛视频",
    originalGroup: "资源库",
    originalTitle: "大赛视频",
    originalRoute: "/resource/event-video",
    changeTags: ["层级归并"],
    summary: "管理与维护大赛宣传片、项目规则示范视频及比赛风采影像资料。",
    optimizationReason: "原「资源库」仅此 1 个子页面，合并进「公告与资源」避免单页占一级菜单。",
    roleAccess: {
      national_admin: access(true, "全量大赛视频", "上传、分类、发布与管理大赛视频"),
      provincial_manager: access(true, "本省风采视频", "上传与审核本省大赛风采视频"),
      district_admin: access(true, "本区县视频", "上传与维护区县赛事视频素材"),
      city_staff: access(false, "不展示", "专员聚焦业务操作，不管理媒体资源库"),
      school_teacher: access(false, "不展示", "避免干扰教师核心报名参赛操作"),
    },
  },
  {
    id: "question-bank",
    order: 22,
    groupId: "notice-resource",
    title: "题库列表",
    originalGroup: "题库管理",
    originalTitle: "题目列表",
    originalRoute: "/question-bank/question",
    changeTags: ["名称纠偏", "层级归并"],
    summary: "维护体育知识竞赛或裁判理论测试相关的试题库内容。",
    optimizationReason: "原「题库管理」仅此 1 个子页面，合并至「公告与资源」并规范命名为「题库列表」。",
    roleAccess: {
      national_admin: access(true, "全量题库", "新增、导入、编辑与停用试题"),
      provincial_manager: access(false, "不展示", "省级负责人聚焦办赛统筹"),
      district_admin: access(true, "区县题库", "查看与维护本区县竞赛题库"),
      city_staff: access(false, "不展示", "不涉及题库内容维护"),
      school_teacher: access(false, "不展示", "不涉及后台题库维护"),
    },
  },

  // 7. 赛事标准库 (2)
  {
    id: "event-classify",
    order: 23,
    groupId: "standards-library",
    title: "活动类型配置",
    originalGroup: "比赛设置",
    originalTitle: "活动类型",
    originalRoute: "/event/classify",
    changeTags: ["名称纠偏", "沉底归库"],
    summary: "维护「校内班班赛」「区县海选赛」等活动赛段分类树字典，供新建活动第 2 步关联选择。",
    optimizationReason:
      "原系统将其放在「比赛设置」且账号 A 反而无权限、账号 B 却可见；现归入「赛事标准库」作为底层字典，并仅向具备标准配置权的高级管理员开放。",
    roleAccess: {
      national_admin: access(true, "全平台分类字典", "新增、编辑、停用活动与比赛分类树"),
      provincial_manager: access(true, "只读/省内扩展", "查看标准分类字典供省级建活动使用"),
      district_admin: access(false, "不展示菜单（接口开放只读）", "建活动时可直接读取分类字典，无需维护字典本身"),
      city_staff: access(false, "不展示", "修复原账号 B 权限倒挂，专员不配置平台级分类"),
      school_teacher: access(false, "不展示", "直接使用既有分类"),
    },
  },
  {
    id: "event-item",
    order: 24,
    groupId: "standards-library",
    title: "设项模板库",
    originalGroup: "设项管理（置顶一级）",
    originalTitle: "设项管理",
    originalRoute: "/event/item",
    changeTags: ["名称纠偏", "沉底归库"],
    summary: "维护通用体育项目与设项标准模板（关联体育项目、比赛形式、成绩类型、学段性别要求与适用区域）。",
    optimizationReason:
      "原「设项管理」高居侧边栏第 1 位，极易误导新手认为办赛必须先新建设项；实际上绝大多数设项来自标准库复用，故沉底归入「赛事标准库」并更名。",
    roleAccess: {
      national_admin: access(true, "全国标准设项库", "新增、编辑、复制、停用与删除设项模板"),
      provincial_manager: access(true, "省级及标准模板", "查看全国标准库并新建本省特色设项模板"),
      district_admin: access(true, "本区县设项模板", "查看标准模板、按需新增或复制区域自定义设项"),
      city_staff: access(true, "适用区域设项", "仅只读查看设项条件与人数说明，不可修改模板"),
      school_teacher: access(false, "不展示", "校级直接选用赛事已关联设项即可，无需维护全局模板库"),
    },
  },

  // 8. 组织架构 (4)
  {
    id: "edu-school",
    order: 25,
    groupId: "organization",
    title: "学校管理",
    originalGroup: "组织管理",
    originalTitle: "学校管理",
    originalRoute: "/edu/school",
    changeTags: ["层级归并"],
    summary: "维护接入平台的学校基本信息、所属行政区划与校区归属。",
    optimizationReason: "由「组织管理」规范更名为「组织架构」并下沉至业务主线之后，保持四级顺序不变。",
    roleAccess: {
      national_admin: access(true, "全国接入学校", "新增、编辑与停用学校档案"),
      provincial_manager: access(true, "本省学校", "查看与管理本省接入学校清单"),
      district_admin: access(true, "本区县学校", "查看与维护本区县参赛学校信息"),
      city_staff: access(true, "授权学校", "查看所服务学校基础信息"),
      school_teacher: access(false, "不展示", "学校教师仅在当前本校内操作，无需切校列表"),
    },
  },
  {
    id: "edu-grade",
    order: 26,
    groupId: "organization",
    title: "年级管理",
    originalGroup: "组织管理",
    originalTitle: "年级管理",
    originalRoute: "/edu/grade",
    changeTags: ["保持原位"],
    summary: "维护学校内各学段对应的年级序列（如小学一年级至六年级、初一至初三）。",
    optimizationReason: "保持「学校 → 年级 → 班级 → 学生」树状基础数据顺序。",
    roleAccess: {
      national_admin: access(true, "全量年级配置", "配置标准学段年级体系"),
      provincial_manager: access(false, "不展示", "省级不直接操作校内年级明细"),
      district_admin: access(true, "本区县学校年级", "查看与核对区县学校年级设置"),
      city_staff: access(true, "授权学校年级", "维护所服务学校年级信息"),
      school_teacher: access(true, "本校年级", "查看本校开设年级"),
    },
  },
  {
    id: "edu-class",
    order: 27,
    groupId: "organization",
    title: "班级管理",
    originalGroup: "组织管理",
    originalTitle: "班级管理",
    originalRoute: "/edu/class",
    changeTags: ["保持原位"],
    summary: "维护各学校与年级下的行政班级单位，作为各体育专项「参赛队伍 / 代表队」生成的基础底座。",
    optimizationReason: "保持原位，明确支撑前端按班级一键生成参赛队的能力。",
    roleAccess: {
      national_admin: access(true, "全量班级", "查询、新增与维护各校班级"),
      provincial_manager: access(false, "不展示", "不直接操作校内班级明细"),
      district_admin: access(true, "本区县班级", "查看或协助补齐学校班级数据"),
      city_staff: access(true, "授权学校班级", "新增、编辑所服务学校班级（如补齐五年级班级）"),
      school_teacher: access(true, "本校班级", "维护本校各年级行政班级"),
    },
  },
  {
    id: "edu-student",
    order: 28,
    groupId: "organization",
    title: "学生管理",
    originalGroup: "组织管理",
    originalTitle: "学生管理",
    originalRoute: "/edu/student",
    changeTags: ["保持原位"],
    summary: "维护学生学籍/教育 ID、性别、班级归属与运动豁免状态，沉淀跨设项、跨届参赛档案。",
    optimizationReason: "处于「组织架构」第 4 级，承接报名选人、保险核验与体测记录。",
    roleAccess: {
      national_admin: access(true, "全量学生档案", "新增、批量导入、编辑与检索学生"),
      provincial_manager: access(false, "不展示", "省级通过汇总榜单查看，不直接管理学生个体名册"),
      district_admin: access(true, "本区县学生", "查询与核对本区县参赛学生学籍底座"),
      city_staff: access(true, "授权学校学生", "新增、批量导入、编辑授权学校学生"),
      school_teacher: access(true, "本校/本班学生", "维护本校学生名册与运动豁免信息"),
    },
  },

  // 9. 人员与权限 (3)
  {
    id: "event-manager",
    order: 29,
    groupId: "personnel-auth",
    title: "赛事负责人管理",
    originalGroup: "人员管理",
    originalTitle: "赛事负责人管理",
    originalRoute: "/system/user/event-personnel/manager",
    changeTags: ["排序前置"],
    summary: "维护省级/市级/区县级赛事负责人账号及其负责区域授权。",
    optimizationReason:
      "原「人员管理」把底层「用户管理」放在第一位；优化后将业务角色「赛事负责人管理」提至组内第 1 位。",
    roleAccess: {
      national_admin: access(true, "全国负责人", "新增、编辑与分配负责人管辖区域"),
      provincial_manager: access(true, "本省下级负责人", "管理省内各地市/区县赛事负责人"),
      district_admin: access(false, "不展示", "区县管理员不可平级管理上级负责人"),
      city_staff: access(false, "不展示", "专员无负责人配置权"),
      school_teacher: access(false, "不展示", "校级教师不涉及平台级人员授权"),
    },
  },
  {
    id: "event-staff",
    order: 30,
    groupId: "personnel-auth",
    title: "赛事专员管理",
    originalGroup: "人员管理",
    originalTitle: "赛事专员管理",
    originalRoute: "/system/user/event-personnel/staff",
    changeTags: ["排序前置"],
    summary: "配置驻校/市级赛事专员类型、直属上级及授权负责的学校范围。",
    optimizationReason: "紧随「赛事负责人管理」之后，体现平台组织与授权层级。",
    roleAccess: {
      national_admin: access(true, "全国专员", "新增、编辑赛事专员与绑定负责学校"),
      provincial_manager: access(true, "本省专员", "管理与调配本省范围内赛事专员"),
      district_admin: access(true, "本区县专员", "添加与绑定本区县驻校赛事专员"),
      city_staff: access(false, "不展示", "专员本人不可配置其他专员"),
      school_teacher: access(false, "不展示", "不涉及专员体系管理"),
    },
  },
  {
    id: "sys-user",
    order: 31,
    groupId: "personnel-auth",
    title: "系统用户管理",
    originalGroup: "人员管理",
    originalTitle: "用户管理",
    originalRoute: "/system/user",
    changeTags: ["名称纠偏"],
    summary: "管理平台登录账号、密码重置、角色绑定与账号启用/停用状态。",
    optimizationReason: "更名为「系统用户管理」并沉至组末，明确其系统底层账号运维属性。",
    roleAccess: {
      national_admin: access(true, "全量系统账号", "开户、赋权、重置密码、停用"),
      provincial_manager: access(false, "不展示", "底层系统账号由平台总控统一管控"),
      district_admin: access(false, "不展示", "区县通过「赛事专员管理」即可完成业务授权"),
      city_staff: access(false, "不展示", "专员不开放系统用户运维"),
      school_teacher: access(false, "不展示", "校级教师无权查看用户列表"),
    },
  },
];

export const LONGTERM_WORKSPACES: WorkspaceDefinition[] = [
  {
    id: "event-center",
    order: 1,
    title: "赛事中心",
    shortTitle: "赛事中心",
    subtitle: "活动立项 → 报名准入 → 赛程编排 → 执裁榜单",
    description:
      "面向办赛全生命周期的独立工作台，左侧仅保留赛事相关的 4 大高频环节，彻底隔离校历课表、题库和用户运维干扰。",
    targetUsers: "省市区赛事负责人、专员、校内办赛教师",
  },
  {
    id: "academic-fitness",
    order: 2,
    title: "教务体测",
    shortTitle: "教务体测",
    subtitle: "校历排课 + 体质健康测试（与赛事解耦）",
    description:
      "承载日常体育教学与体质健康监测业务，与办赛工作台彻底解耦；省级等纯粹赛事统筹角色可自动隐藏本工作台。",
    targetUsers: "学校体育教师、区县体测专员、教务管理员",
  },
  {
    id: "foundation",
    order: 3,
    title: "基础管理",
    shortTitle: "基础管理",
    subtitle: "组织架构 + 人员权限 + 赛事标准库 + 运营内容",
    description:
      "沉淀全平台共用的学校班级学生主数据、专员与账号权限、设项/活动分类字典以及公告视频题库，按权限精准裁剪。",
    targetUsers: "平台总控、各级管理员与学校学籍维护人员",
  },
];

export const LONGTERM_GROUPS: MenuGroupDefinition[] = [
  // 工作台 1：赛事中心 (4 组)
  {
    id: "lt-event-hub",
    workspaceId: "event-center",
    order: 1,
    title: "赛事总控",
    subtitle: "活动立项 → 赛事创建 → 学期计划",
    layoutRationale:
      "在「赛事中心」顶部确立活动与赛事的包含起点，把原位于侧边栏第 10 位的「比赛管理」正名为「赛事管理」并前置。",
  },
  {
    id: "lt-registration",
    workspaceId: "event-center",
    order: 2,
    title: "报名与准入",
    subtitle: "代表队 → 报名与名单 → 保单参保",
    layoutRationale:
      "将线上分散且重名严重的「报名管理 + 参赛名单」与「保单进度 + 参保记录」各合并为单页多 Tab 视图，消除双轨割裂。",
  },
  {
    id: "lt-arrangement",
    workspaceId: "event-center",
    order: 3,
    title: "赛程编排",
    subtitle: "场地时段 → 阶段落位 → 排期 → 对阵总览",
    layoutRationale:
      "按真实办赛动线排序：先建场地与时段资源池 → 再配置阶段与抽签 → 再自动排期 → 最后在「对阵与赛程表」总览。",
  },
  {
    id: "lt-execution",
    workspaceId: "event-center",
    order: 4,
    title: "执裁与榜单",
    subtitle: "赛果录入 → 成绩与数据榜单",
    layoutRationale:
      "打通对抗类「赛果录入」与「成绩与榜单」，补齐线上 PC 端缺失的积分榜、射手榜/个人榜与领奖台展示能力。",
  },

  // 工作台 2：教务体测 (2 组)
  {
    id: "lt-academics",
    workspaceId: "academic-fitness",
    order: 5,
    title: "教务排课",
    subtitle: "校历基线 → 体育课程排课",
    layoutRationale:
      "从赛事主流程中解耦到「教务体测」独立工作台，日常教学与体育排课不再干扰办赛操作。",
  },
  {
    id: "lt-fitness",
    workspaceId: "academic-fitness",
    order: 6,
    title: "体质健康",
    subtitle: "体测方案配置 → 体测成绩记录",
    layoutRationale:
      "与教务校历课程紧密相邻，形成校内体育课堂与体质测试闭环。",
  },

  // 工作台 3：基础管理 (4 组)
  {
    id: "lt-org",
    workspaceId: "foundation",
    order: 7,
    title: "组织架构",
    subtitle: "学校 → 年级 → 班级 → 学生",
    layoutRationale:
      "全平台共用的四级组织与学籍底座，为所有工作台提供标准单位与学生候选人数据。",
  },
  {
    id: "lt-personnel",
    workspaceId: "foundation",
    order: 8,
    title: "人员与权限",
    subtitle: "赛事负责人 → 赛事专员 → 系统用户",
    layoutRationale:
      "把业务人员授权前置、系统运维账号置末，彻底消灭线上「人员管理」单子项折叠菜单。",
  },
  {
    id: "lt-standards",
    workspaceId: "foundation",
    order: 9,
    title: "赛事标准库",
    subtitle: "设项模板库 + 活动类型配置",
    layoutRationale:
      "将标准字典沉底至「基础管理」，日常办赛教师无需面对全局只读/空置模板入口。",
  },
  {
    id: "lt-ops",
    workspaceId: "foundation",
    order: 10,
    title: "运营与内容",
    subtitle: "公告与审核 + 大赛视频 + 题库",
    layoutRationale:
      "将原本孤立占位的「公告管理」「资源库」「题库管理」统一归并，公告列表与审核整合为页内双 Tab。",
  },
];

export const LONGTERM_ITEMS: MenuItemDefinition[] = [
  // ========== 工作台 1：赛事中心 (12 项) ==========
  {
    id: "lt-activity",
    order: 1,
    workspaceId: "event-center",
    groupId: "lt-event-hub",
    title: "活动管理",
    originalGroup: "比赛设置",
    originalTitle: "活动管理",
    originalRoute: "/event/activity",
    changeTags: ["层级归并", "排序前置"],
    summary: "创建与维护顶层大型赛事活动（定义活动周期、主办方、赛段框架及活动关联设项）。",
    optimizationReason:
      "进入「赛事中心」后首位呈现，明确“活动 > 赛事 > 设项 > 比赛”的顶层包含起点。",
    roleAccess: {
      national_admin: access(true, "全国全部活动", "新建、复制、维护赛段及下钻创建赛事"),
      provincial_manager: access(true, "本省辖区活动", "新建、复制、查看本省活动与赛段进度"),
      district_admin: access(true, "本区县活动", "新建、复制、维护区域活动与设项范围"),
      city_staff: access(false, "无独立活动管理权", "自动隐藏空列表入口，仅在赛事/报名筛选中选用已发布活动"),
      school_teacher: access(false, "不展示", "校级教师直接从「赛事管理」查看受邀或校内赛事"),
    },
  },
  {
    id: "lt-tournament",
    order: 2,
    workspaceId: "event-center",
    groupId: "lt-event-hub",
    title: "赛事管理",
    originalGroup: "比赛设置",
    originalTitle: "比赛管理",
    originalRoute: "/event/match",
    changeTags: ["名称纠偏", "层级归并", "排序前置"],
    summary: "在活动与赛段下创建赛事，关联并配置多个设项规则、报名时间、裁判设置及发布状态。",
    optimizationReason:
      "将线上「比赛管理」正名为「赛事管理」，消除与单场「比赛」重名，并紧随「活动管理」之后。",
    roleAccess: {
      national_admin: access(true, "全国全部赛事", "新建、编辑、发布、复制、查看详情与直达编排"),
      provincial_manager: access(true, "本省辖区赛事", "新建、发布与督导本省各区县赛事"),
      district_admin: access(true, "本区县赛事", "新建、配置设项、发布区级及校内赛事"),
      city_staff: access(true, "辖区可见赛事", "只读查看赛事规程、设项配置与直达报名（隐藏新建）"),
      school_teacher: access(true, "本校受邀/校内赛事", "查看赛事规程、报名进度与发起校内赛"),
    },
  },
  {
    id: "lt-plan",
    order: 3,
    workspaceId: "event-center",
    groupId: "lt-event-hub",
    title: "学期赛事计划",
    originalGroup: "赛事计划（独立一级）",
    originalTitle: "赛事计划",
    originalRoute: "/event/scheduling",
    changeTags: ["名称纠偏", "层级归并"],
    summary: "按学校与学年学期统筹维护校内赛事计划清单与整体编排推进状态。",
    optimizationReason:
      "吸收线上独立一级菜单「赛事计划」，归入「赛事总控」并规范命名为「学期赛事计划」。",
    roleAccess: {
      national_admin: access(true, "全国学期计划", "查看、新建与维护各校学期赛事计划"),
      provincial_manager: access(true, "本省学校计划", "查看与统筹本省学校学期赛事计划"),
      district_admin: access(true, "本区县学校计划", "新建与维护区域内学校学期赛事计划"),
      city_staff: access(true, "授权学校计划", "查看与协助维护授权学校学期赛事计划"),
      school_teacher: access(true, "本校学期计划", "维护并执行本校学期赛事计划"),
    },
  },
  {
    id: "lt-teams",
    order: 4,
    workspaceId: "event-center",
    groupId: "lt-registration",
    title: "参赛队伍",
    originalGroup: "参赛队伍（独立一级）",
    originalTitle: "参赛队伍",
    originalRoute: "/competition/teams",
    changeTags: ["层级归并", "排序前置"],
    summary: "按活动 → 赛事 → 设项建立班级/校级参赛代表队（兼容球类球队与运动会代表队），维护简称、队色与种子标识。",
    optimizationReason:
      "从散落一级菜单收口至「报名与准入」第 1 位，先建队伍、再录名单、再核保。",
    roleAccess: {
      national_admin: access(true, "全量参赛队伍", "添加球队/代表队、设种子、查看有效报名人数"),
      provincial_manager: access(true, "本省参赛队伍", "查看、审核本省各校代表队与种子设置"),
      district_admin: access(true, "本区县参赛队伍", "建队、设种子与审核参赛资格"),
      city_staff: access(true, "授权学校队伍", "按班级建队、设种子与维护领队教练"),
      school_teacher: access(true, "本校参赛队伍", "为本校班级生成参赛队并维护简称/队色"),
    },
  },
  {
    id: "lt-registration-unified",
    order: 5,
    workspaceId: "event-center",
    groupId: "lt-registration",
    title: "报名与名单",
    originalGroup: "报名管理（一级） + 比赛设置/参赛名单",
    originalTitle: "报名管理 + 参赛名单",
    originalRoute: "/competition/registration-manage & /event-record/registration",
    changeTags: ["冗余合并", "层级归并", "排序前置"],
    summary: "把按队伍批量选人与全量人员明细台账整合在同一页面内切换，消除线上两个报名入口各自为政的困惑。",
    optimizationReason:
      "线上「报名管理」与「比赛设置 > 参赛名单」本质是同一批报名数据的两个视角，中长期合并为单页多 Tab，统一报名、导入、导出与打印入口。",
    innerTabs: [
      {
        label: "按队伍报名视图",
        desc: "按活动 / 赛事 / 设项列出参赛队伍，支持从同班级勾选队员、配置球衣号、场上位置与队长标记，实时核验人数上下限。",
        sourceHint: "承接原「报名管理」(/competition/registration-manage)",
      },
      {
        label: "全量人员名单视图",
        desc: "跨队伍检索已报名学生明细（参赛编号、班级、性别、报名方式、成绩状态），支持单人取消报名或调整。",
        sourceHint: "承接原「比赛设置 > 参赛名单」(/event-record/registration)",
      },
      {
        label: "批量导入与打印",
        desc: "提供单队模板导入、全量名单 Excel 导出与赛事秩序册名单一键打印。",
        sourceHint: "统一两端导入/导出/打印操作入口",
      },
    ],
    roleAccess: {
      national_admin: access(true, "全量报名与名单", "队伍报名、全量检索、导入、导出与打印"),
      provincial_manager: access(true, "本省报名与名单", "查看与审核本省队伍报名、导出汇总名单"),
      district_admin: access(true, "本区县报名与名单", "审核区县报名、导出与打印赛事名单"),
      city_staff: access(true, "授权学校报名", "新增队员、球衣队长设置、单队导入与打印名单"),
      school_teacher: access(true, "本校报名与名单", "为本校队伍选人报名、查看与打印本校参赛名单"),
    },
  },
  {
    id: "lt-insurance-unified",
    order: 6,
    workspaceId: "event-center",
    groupId: "lt-registration",
    title: "保单与参保",
    originalGroup: "保险管理",
    originalTitle: "保单提交进度 + 参保记录",
    originalRoute: "/event-record/insurance/progress & /record",
    changeTags: ["冗余合并", "层级归并"],
    summary: "将保单提交统计看板、个人参保明细与知情同意/肖像授权状态整合为报名准入核验中心。",
    optimizationReason:
      "保险核验是报名的伴生校验，合并原「保险管理」下的两个页面并归入「报名与准入」，避免老师办完报名再去菜单底部另找保险模块。",
    innerTabs: [
      {
        label: "提交进度监控",
        desc: "按活动与学校/班级统计应提交、已提交、未提交人数与完成率预警。",
        sourceHint: "承接原「保险管理 > 保单提交进度」(/event-record/insurance/progress)",
      },
      {
        label: "学生参保明细",
        desc: "按学生姓名或证件号查询具体保单方式、生效状态及保险截止日期。",
        sourceHint: "承接原「保险管理 > 参保记录」(/event-record/insurance/record)",
      },
      {
        label: "知情与肖像授权",
        desc: "集中查看参赛知情同意书与肖像授权电子签署状态，支持一键催交未完成名单。",
        sourceHint: "聚合两页共有的知情同意 / 肖像授权字段",
      },
    ],
    roleAccess: {
      national_admin: access(true, "全国参保与授权", "监控进度、核验保单明细与汇总统计"),
      provincial_manager: access(true, "本省参保与授权", "查看本省各校保单与授权提交进度"),
      district_admin: access(true, "本区县参保核验", "督促区县未交保单学校补齐准入材料"),
      city_staff: access(true, "授权学校核验", "跟踪所负责学校保单进度与核对参保记录"),
      school_teacher: access(true, "本校参保情况", "查看本校缺漏学生并协助提交保单/授权"),
    },
  },
  {
    id: "lt-resources",
    order: 7,
    workspaceId: "event-center",
    groupId: "lt-arrangement",
    title: "场地与时段",
    originalGroup: "赛程编排",
    originalTitle: "场地与时段",
    originalRoute: "/competition/arrangement/resources",
    changeTags: ["排序前置"],
    summary: "维护学校/校区的开放方案、可用场地（兼容人制）、开放时段及常规比赛日，提供排期资源池。",
    optimizationReason:
      "组内从第 3 位提至第 1 位，体现“先定场地与开放时段，再建阶段与排期”的实操顺序。",
    roleAccess: {
      national_admin: access(true, "全国场地时段", "新增校区、方案、场地、开放时段与绑定"),
      provincial_manager: access(true, "本省场地资源", "查看与统筹省级赛事承办场地"),
      district_admin: access(true, "本区县场地时段", "新增与维护区县比赛场地、开放时段"),
      city_staff: access(true, "授权学校场地", "新增场地与维护学校上午/下午开放时段"),
      school_teacher: access(true, "本校场地时段", "维护本校可用场地与校内比赛开放时段"),
    },
  },
  {
    id: "lt-stages",
    order: 8,
    workspaceId: "event-center",
    groupId: "lt-arrangement",
    title: "阶段与编排",
    originalGroup: "赛程编排",
    originalTitle: "阶段与编排",
    originalRoute: "/competition/arrangement/stages",
    changeTags: ["保持原位"],
    summary: "按设项创建单阶段或多阶段串联（淘汰赛含季军赛 / 循环赛 / 分组），完成种子自动抽签或线下手工落位并确认编排。",
    optimizationReason:
      "紧随「场地与时段」之后，承接已确认报名的参赛队伍生成完整赛程骨架。",
    roleAccess: {
      national_admin: access(true, "全量阶段编排", "新建阶段、抽签/手工落位、确认编排、发布小组名次"),
      provincial_manager: access(true, "本省阶段编排", "查看、审核或调整省级赛事阶段编排"),
      district_admin: access(true, "本区县阶段编排", "新建阶段、抽签落位与确认编排"),
      city_staff: access(true, "授权赛事编排", "查看阶段结构、执行/核对抽签落位与确认编排"),
      school_teacher: access(false, "不展示", "校级教师直接看「赛程排期」与「对阵与赛程表」即可"),
    },
  },
  {
    id: "lt-schedule",
    order: 9,
    workspaceId: "event-center",
    groupId: "lt-arrangement",
    title: "赛程排期",
    originalGroup: "赛程编排",
    originalTitle: "赛程排期",
    originalRoute: "/competition/arrangement/schedule",
    changeTags: ["排序前置"],
    summary: "消费场地与时段资源池，执行一键自动排期（仅排待排/重排未开赛、跨赛事避让）及单场调场冲突校验。",
    optimizationReason:
      "在「阶段与编排」确认后紧接着完成时间与场地排期，再流转到总览图与赛果执行。",
    roleAccess: {
      national_admin: access(true, "全量赛程排期", "自动排期、单场调场冲突校验与导出"),
      provincial_manager: access(true, "本省赛程排期", "统筹与导出本省赛事排期表"),
      district_admin: access(true, "本区县赛程排期", "执行自动排期、调场与导出赛程"),
      city_staff: access(true, "授权学校排期", "执行校内/区级自动排期与调场冲突校验"),
      school_teacher: access(true, "本校相关排期", "查看与导出本校各队比赛时间及场地"),
    },
  },
  {
    id: "lt-bracket",
    order: 10,
    workspaceId: "event-center",
    groupId: "lt-arrangement",
    title: "对阵与赛程表",
    originalGroup: "赛程编排",
    originalTitle: "对阵图",
    originalRoute: "/competition/arrangement/bracket",
    changeTags: ["名称纠偏"],
    summary: "以淘汰赛晋级树、轮次对阵、交叉对阵表与小组实时积分视图展示完整对阵及时间场地状态。",
    optimizationReason:
      "更名为「对阵与赛程表」并置于「赛程排期」之后，进入即可看到同时带时间、场地和比分的完整对阵总览。",
    roleAccess: {
      national_admin: access(true, "全量对阵总览", "查看对阵树/交叉表、调整对阵与晋级关系"),
      provincial_manager: access(true, "本省对阵总览", "查看本省各级赛事对阵与晋级关系"),
      district_admin: access(true, "本区县对阵总览", "查看、微调对阵与核对阶段晋级路径"),
      city_staff: access(true, "授权赛事对阵", "查看对阵图、轮次表、时间场地与比分进度"),
      school_teacher: access(true, "本校参与对阵", "查看本校对阵路线、对手与比赛时间场地"),
    },
  },
  {
    id: "lt-match-results",
    order: 11,
    workspaceId: "event-center",
    groupId: "lt-execution",
    title: "赛果录入",
    originalGroup: "比赛执行",
    originalTitle: "赛果录入",
    originalRoute: "/competition/execution/matches",
    changeTags: ["层级归并"],
    summary: "按日及状态管理待录入/录入中/已完赛场次，打印记录单、录入进球/红黄牌/换人/点球比分、确认完赛及更正留痕。",
    optimizationReason:
      "消灭原仅 1 个子菜单的「比赛执行」折叠组，归入「执裁与榜单」第 1 位，紧接编排排期之后。",
    roleAccess: {
      national_admin: access(true, "全量场次执裁", "打印记录单、录分/事件/点球、确认完赛与更正"),
      provincial_manager: access(true, "本省场次督导", "查看赛果进度、复核异常场次与成绩更正"),
      district_admin: access(true, "本区县场次录分", "录分、确认完赛、弃权判定与赛果更正"),
      city_staff: access(true, "授权学校场次", "现场打印记录单、录入事件/点球与确认完赛"),
      school_teacher: access(true, "本校主客场次", "查看本校比赛记录与最终比分（可按授权协助录分）"),
    },
  },
  {
    id: "lt-score-stats",
    order: 12,
    workspaceId: "event-center",
    groupId: "lt-execution",
    title: "成绩与榜单",
    originalGroup: "比赛设置/成绩管理（+ PC 榜单补齐）",
    originalTitle: "成绩管理",
    originalRoute: "/event-record/score",
    changeTags: ["冗余合并", "能力补齐", "名称纠偏"],
    summary: "打通「赛果录入」自动聚合与「手工成绩上传」，在 PC 端统一呈现团队积分领奖台、个人射手/单项榜与达标成绩表。",
    optimizationReason:
      "解决目前线上痛点：对抗类在赛果录入后缺乏 PC 端名次领奖台与射手榜/红黄牌榜，且「成绩管理」与赛果数据完全割裂。",
    innerTabs: [
      {
        label: "积分与名次领奖台",
        desc: "按设项自动汇总淘汰赛冠亚季殿军（含三四名决赛）与循环赛完整积分榜（含净胜球/胜负关系列），支持一键发布最终名次。",
        sourceHint: "能力补齐：打通赛果录入 → 淘汰赛/循环赛终榜输出",
      },
      {
        label: "个人数据榜（射手 / 纪律）",
        desc: "自动统计进球射手榜（跨阶段累计进球）、红黄牌纪律停赛记录与最佳球员/团队数据。",
        sourceHint: "能力补齐：聚合比赛事件中的个人数据到 PC 管理端",
      },
      {
        label: "计量达标成绩上传",
        desc: "用于田径计时/远度、跳绳计数等非对阵类项目批量上传团队与个人成绩表并发布成绩状态。",
        sourceHint: "承接原「比赛设置 > 成绩管理」(/event-record/score)",
      },
    ],
    roleAccess: {
      national_admin: access(true, "全量成绩与榜单", "查看终榜、射手榜、发布名次与上传计量成绩"),
      provincial_manager: access(true, "本省成绩与榜单", "查看并发布省级赛事最终名次与个人榜"),
      district_admin: access(true, "本区县成绩与榜单", "发布区级赛事最终排名、导出获奖成绩单"),
      city_staff: access(true, "授权学校榜单", "查看实时积分/射手榜、上传学校计量项目成绩"),
      school_teacher: access(true, "本校成绩与榜单", "查看赛事终榜与本校学生个人进球/获奖统计"),
    },
  },

  // ========== 工作台 2：教务体测 (4 项) ==========
  {
    id: "lt-calendar",
    order: 13,
    workspaceId: "academic-fitness",
    groupId: "lt-academics",
    title: "校历管理",
    originalGroup: "教务管理",
    originalTitle: "校历管理",
    originalRoute: "/timetabling/calendar",
    changeTags: ["保持原位"],
    summary: "按行政区域配置学年学期起止日期、教学周次与校历安排。",
    optimizationReason: "归入「教务体测」独立工作台，日常校历配置与办赛界面互不打扰。",
    roleAccess: {
      national_admin: access(true, "全量校历", "配置、新增与导入各地区学年学期校历"),
      provincial_manager: access(false, "不展示", "省级赛事负责人专注赛事，不显示校内教务工作台"),
      district_admin: access(false, "不展示", "区县办赛默认隐藏校历与课程模块"),
      city_staff: access(true, "辖区校历", "配置与导入负责区域学校校历"),
      school_teacher: access(true, "本校校历", "查看与维护本校学年学期校历"),
    },
  },
  {
    id: "lt-course",
    order: 14,
    workspaceId: "academic-fitness",
    groupId: "lt-academics",
    title: "课程管理",
    originalGroup: "教务管理",
    originalTitle: "课程管理",
    originalRoute: "/timetabling/mgmt",
    changeTags: ["保持原位"],
    summary: "管理学校体育课程排课、课表视图、上课场地与器材状态统计。",
    optimizationReason: "紧随「校历管理」置于「教务体测 > 教务排课」组内。",
    roleAccess: {
      national_admin: access(true, "全量课程", "查看课表视图、创建与导入体育课程"),
      provincial_manager: access(false, "不展示", "不涉及具体学校课堂排课"),
      district_admin: access(false, "不展示", "区县赛事端聚焦体测抽测与赛事"),
      city_staff: access(true, "授权学校课程", "创建、导入与查看授权学校体育课表"),
      school_teacher: access(true, "本校体育课程", "维护本人/本校体育课表与场地器材"),
    },
  },
  {
    id: "lt-fitness-plan",
    order: 15,
    workspaceId: "academic-fitness",
    groupId: "lt-fitness",
    title: "体测方案",
    originalGroup: "教务管理",
    originalTitle: "体测方案",
    originalRoute: "/fitness/plan",
    changeTags: ["保持原位"],
    summary: "配置国家学生体质健康测试方案、适用年级与评分项目标准。",
    optimizationReason: "归入「教务体测 > 体质健康」，为未来体测联赛或校内体测模块预留清晰边界。",
    roleAccess: {
      national_admin: access(true, "全量体测方案", "新增、编辑、复制与停用体测方案"),
      provincial_manager: access(false, "不展示", "省级大赛负责人隐藏日常体测模块"),
      district_admin: access(true, "本区县体测方案", "统筹区县统测/抽测体测方案"),
      city_staff: access(true, "授权学校方案", "协助配置与复制学校体测方案"),
      school_teacher: access(true, "本校体测方案", "创建并启用本校年度体测方案"),
    },
  },
  {
    id: "lt-fitness-record",
    order: 16,
    workspaceId: "academic-fitness",
    groupId: "lt-fitness",
    title: "体测记录",
    originalGroup: "教务管理",
    originalTitle: "体测记录",
    originalRoute: "/fitness/record",
    changeTags: ["保持原位"],
    summary: "录入、批量导入与查询学生体测成绩记录及 BMI 评估状态。",
    optimizationReason: "紧随「体测方案」，形成完整的「方案配置 → 成绩采集」体测闭环。",
    roleAccess: {
      national_admin: access(true, "全量体测记录", "新增记录、批量录入与批量导入"),
      provincial_manager: access(false, "不展示", "聚焦大赛业务"),
      district_admin: access(true, "本区县体测记录", "查看与导出辖区学校体测记录"),
      city_staff: access(true, "授权学校记录", "批量录入/导入与核对学生体测数据"),
      school_teacher: access(true, "本校学生记录", "录入、导入与管理本校学生体测记录"),
    },
  },

  // ========== 工作台 3：基础管理 (12 项) ==========
  {
    id: "lt-school",
    order: 17,
    workspaceId: "foundation",
    groupId: "lt-org",
    title: "学校管理",
    originalGroup: "组织管理",
    originalTitle: "学校管理",
    originalRoute: "/edu/school",
    changeTags: ["层级归并"],
    summary: "维护接入平台的学校基础档案、学校类型、行政区划与校区信息。",
    optimizationReason: "与年级/班级/学生统一归入「基础管理 > 组织架构」，作为多工作台公共数据底座。",
    roleAccess: {
      national_admin: access(true, "全国学校档案", "新增、编辑、查看学校详情"),
      provincial_manager: access(true, "本省学校档案", "查看与管理本省接入学校清单"),
      district_admin: access(true, "本区县学校档案", "维护本区县参赛学校信息"),
      city_staff: access(true, "授权学校档案", "查看所负责学校的详情信息"),
      school_teacher: access(false, "不展示", "学校教师聚焦本校年级班级学生，无需切校列表"),
    },
  },
  {
    id: "lt-grade",
    order: 18,
    workspaceId: "foundation",
    groupId: "lt-org",
    title: "年级管理",
    originalGroup: "组织管理",
    originalTitle: "年级管理",
    originalRoute: "/edu/grade",
    changeTags: ["保持原位"],
    summary: "维护学校各学段年级序列与入学年份，统计各年级班级及学生规模。",
    optimizationReason: "保持「学校 → 年级 → 班级 → 学生」清晰四级主数据顺序。",
    roleAccess: {
      national_admin: access(true, "全量年级", "添加、修改与导出年级配置"),
      provincial_manager: access(false, "不展示", "省级不直接操作校内年级"),
      district_admin: access(true, "本区县年级", "查看与核对区县学校年级设置"),
      city_staff: access(true, "授权学校年级", "添加、修改与导出所负责学校年级"),
      school_teacher: access(true, "本校年级", "查看与维护本校开设年级"),
    },
  },
  {
    id: "lt-class",
    order: 19,
    workspaceId: "foundation",
    groupId: "lt-org",
    title: "班级管理",
    originalGroup: "组织管理",
    originalTitle: "班级管理",
    originalRoute: "/edu/class",
    changeTags: ["保持原位"],
    summary: "维护各年级下行政班级，支持弹窗连续新增班级并直接支撑班级赛一键建队。",
    optimizationReason: "承接年级管理、衔接学生建档与参赛队伍生成。",
    roleAccess: {
      national_admin: access(true, "全量班级", "批量添加与导出各校行政班级"),
      provincial_manager: access(false, "不展示", "不直接维护校内班级"),
      district_admin: access(true, "本区县班级", "查看或补齐区域学校班级"),
      city_staff: access(true, "授权学校班级", "添加与导出授权学校各年级班级"),
      school_teacher: access(true, "本校班级", "维护本校各年级行政班级"),
    },
  },
  {
    id: "lt-student",
    order: 20,
    workspaceId: "foundation",
    groupId: "lt-org",
    title: "学生管理",
    originalGroup: "组织管理",
    originalTitle: "学生管理",
    originalRoute: "/edu/student",
    changeTags: ["保持原位"],
    summary: "维护学生学号、教育 ID、身份证号、性别、民族与运动豁免状态，支持按班下载 `学生.xlsx` 模板批量导入。",
    optimizationReason: "作为参赛报名与体测采集的共同学生源头，保留在「组织架构」末尾。",
    roleAccess: {
      national_admin: access(true, "全量学生档案", "新增、批量导入、编辑与导出学生档案"),
      provincial_manager: access(false, "不展示", "省级通过汇总报表查看，不直管学生个档"),
      district_admin: access(true, "本区县学生", "查询与核对区县参赛学生底座"),
      city_staff: access(true, "授权学校学生", "单条添加、按班 Excel 批量导入与编辑学生"),
      school_teacher: access(true, "本校学生档案", "导入、维护本校学生档案与运动豁免状态"),
    },
  },
  {
    id: "lt-event-manager",
    order: 21,
    workspaceId: "foundation",
    groupId: "lt-personnel",
    title: "赛事负责人管理",
    originalGroup: "人员管理",
    originalTitle: "赛事负责人管理",
    originalRoute: "/system/user/event-personnel/manager",
    changeTags: ["排序前置"],
    summary: "配置省、市、区县级赛事负责人账号及其管辖行政区域授权。",
    optimizationReason: "在「人员与权限」组内把业务授权放在底层系统账号之前。",
    roleAccess: {
      national_admin: access(true, "全国负责人", "新增、编辑赛事负责人并分配管辖区域"),
      provincial_manager: access(true, "本省负责人", "管理省内各地市/区县赛事负责人"),
      district_admin: access(false, "不展示", "区县不可管理上级或平级负责人"),
      city_staff: access(false, "不展示", "专员无负责人管理权"),
      school_teacher: access(false, "不展示", "校级教师不涉及区域人员授权"),
    },
  },
  {
    id: "lt-event-staff",
    order: 22,
    workspaceId: "foundation",
    groupId: "lt-personnel",
    title: "赛事专员管理",
    originalGroup: "人员管理",
    originalTitle: "赛事专员管理",
    originalRoute: "/system/user/event-personnel/staff",
    changeTags: ["排序前置"],
    summary: "配置市级/驻校赛事专员类型（普通型等）、直属上级与授权负责学校范围。",
    optimizationReason: "紧随「赛事负责人管理」，体现分级办赛的授权链条。",
    roleAccess: {
      national_admin: access(true, "全国专员", "新增、编辑专员并绑定负责学校"),
      provincial_manager: access(true, "本省专员", "统筹调配本省范围内赛事专员"),
      district_admin: access(true, "本区县专员", "添加与绑定本区县驻校赛事专员"),
      city_staff: access(false, "不展示", "专员本人不可配置其他专员"),
      school_teacher: access(false, "不展示", "校级教师不涉及专员管理"),
    },
  },
  {
    id: "lt-sys-user",
    order: 23,
    workspaceId: "foundation",
    groupId: "lt-personnel",
    title: "系统用户管理",
    originalGroup: "人员管理",
    originalTitle: "用户管理",
    originalRoute: "/system/user",
    changeTags: ["名称纠偏"],
    summary: "管理登录账号、实名信息、手机号、家长/教师角色绑定与账号启用状态。",
    optimizationReason: "正名为「系统用户管理」并沉于权限组末位，区分系统账号运维与业务授权。",
    roleAccess: {
      national_admin: access(true, "全量系统账号", "添加用户、修改权限、重置密码与停用"),
      provincial_manager: access(false, "不展示", "底层系统账号由平台总控管理"),
      district_admin: access(false, "不展示", "区县仅通过「赛事专员管理」完成业务授权"),
      city_staff: access(false, "不展示", "专员端隐藏系统账号列表，降噪聚焦"),
      school_teacher: access(false, "不展示", "校级无权查看系统用户列表"),
    },
  },
  {
    id: "lt-item-lib",
    order: 24,
    workspaceId: "foundation",
    groupId: "lt-standards",
    title: "设项模板库",
    originalGroup: "设项管理（独立一级）",
    originalTitle: "设项管理",
    originalRoute: "/event/item",
    changeTags: ["名称纠偏", "沉底归库"],
    summary: "查看或维护全平台体育设项标准库（人制、成绩类型、计分规则、年龄学段与人数限制）。",
    optimizationReason:
      "下沉至「基础管理 > 赛事标准库」并正名为模板库，避免在主工作台误导普通老师先从设项建起。",
    roleAccess: {
      national_admin: access(true, "全国标准设项库", "新增、编辑、复制与停用设项模板"),
      provincial_manager: access(true, "省级标准模板", "查看全国标准库并维护本省特色设项"),
      district_admin: access(true, "本区县设项模板", "查看或扩展区域自定义设项模板"),
      city_staff: access(true, "适用设项查看", "只读查看平台预置设项模板规则"),
      school_teacher: access(false, "不展示", "教师在新建赛事时直接勾选已有设项即可，隐藏只读模板库"),
    },
  },
  {
    id: "lt-classify",
    order: 25,
    workspaceId: "foundation",
    groupId: "lt-standards",
    title: "活动类型配置",
    originalGroup: "比赛设置",
    originalTitle: "活动类型",
    originalRoute: "/event/classify",
    changeTags: ["名称纠偏", "沉底归库"],
    summary: "树形维护活动分级与赛段分类体系（如校园海选赛 → 校内班班赛、省级挑战赛、全国总决赛）。",
    optimizationReason:
      "从「比赛设置」下沉至「基础管理 > 赛事标准库」，对无配置权的专员/教师彻底隐藏只读字典。",
    roleAccess: {
      national_admin: access(true, "全平台分类树", "新增、编辑、启停用活动分级与赛段类型"),
      provincial_manager: access(true, "省内分类扩展", "查看标准树字典供省级活动关联"),
      district_admin: access(false, "不展示菜单", "区县建活动时下拉读取分类即可，无需维护字典"),
      city_staff: access(false, "不展示", "解决线上向专员暴露只读「活动类型」的问题"),
      school_teacher: access(false, "不展示", "直接复用既定赛事类型"),
    },
  },
  {
    id: "lt-notice-unified",
    order: 26,
    workspaceId: "foundation",
    groupId: "lt-ops",
    title: "公告与审核",
    originalGroup: "公告管理",
    originalTitle: "公告列表 + 公告审核",
    originalRoute: "/message/notice & /approval",
    changeTags: ["冗余合并", "层级归并"],
    summary: "将公告采编列表与合规审批队列整合为单页双 Tab，归入「基础管理 > 运营与内容」。",
    optimizationReason:
      "消灭单列表型/孤立一级菜单「公告管理」，把发布与审核收敛为同一运营工作页面。",
    innerTabs: [
      {
        label: "公告发布列表",
        desc: "新建、检索与管理关联具体活动/赛事的通知公告，支持按发送方式、发布方式与接收范围筛选。",
        sourceHint: "承接原「公告管理 > 公告列表」(/message/notice)",
      },
      {
        label: "合规审批队列",
        desc: "集中审核待发布的通知公告与竞赛规程内容，支持通过或驳回。",
        sourceHint: "承接原「公告管理 > 公告审核」(/message/notice/approval)",
      },
    ],
    roleAccess: {
      national_admin: access(true, "全国公告与审核", "新建、编辑、审核与上下线全部公告"),
      provincial_manager: access(true, "本省公告与审核", "发布本省赛事公告并审核地市提报"),
      district_admin: access(true, "本区县公告与审核", "起草区县赛事公告及审核校级申请"),
      city_staff: access(false, "不展示", "专员聚焦赛事组织执行，隐藏内容运营后台"),
      school_teacher: access(false, "不展示", "教师在首页接收通知即可，不进入公告运维"),
    },
  },
  {
    id: "lt-video",
    order: 27,
    workspaceId: "foundation",
    groupId: "lt-ops",
    title: "大赛视频",
    originalGroup: "资源库",
    originalTitle: "大赛视频",
    originalRoute: "/resource/event-video",
    changeTags: ["层级归并"],
    summary: "管理大赛宣传片、规则讲解视频与赛事风采影像资料。",
    optimizationReason: "消除单页占一级菜单的「资源库」，统一归口到「运营与内容」。",
    roleAccess: {
      national_admin: access(true, "全量大赛视频", "上传、分类、发布与下线视频"),
      provincial_manager: access(true, "本省视频", "上传与审核本省风采视频"),
      district_admin: access(true, "本区县视频", "上传与维护区县赛事视频"),
      city_staff: access(false, "不展示", "专员不参与媒体资源库运维"),
      school_teacher: access(false, "不展示", "避免干扰教师常规赛事操作"),
    },
  },
  {
    id: "lt-question-bank",
    order: 28,
    workspaceId: "foundation",
    groupId: "lt-ops",
    title: "安全与竞赛题库",
    originalGroup: "题库管理",
    originalTitle: "题目列表",
    originalRoute: "/question-bank/question",
    changeTags: ["名称纠偏", "层级归并"],
    summary: "维护学生端安全确认问卷题目及体育知识竞赛试题库（支持新建题目与批量导入）。",
    optimizationReason:
      "线上实测该页主用于学生端「安全确认」与知识题库，消除单子项「题库管理」折叠组并精准命名。",
    roleAccess: {
      national_admin: access(true, "全量题库", "新建题目、导入题库与配置学生端展示"),
      provincial_manager: access(false, "不展示", "省级负责人聚焦赛事统筹"),
      district_admin: access(true, "区县题库", "查看与维护区县安全确认/竞赛题目"),
      city_staff: access(false, "不展示", "专员不维护题库内容"),
      school_teacher: access(false, "不展示", "不涉及后台题库配置"),
    },
  },
];

export function getRoleById(roleId: RoleId): RoleDefinition {
  return ROLES.find((r) => r.id === roleId) ?? ROLES[0];
}

export function getWorkspaceById(workspaceId: WorkspaceId): WorkspaceDefinition {
  return (
    LONGTERM_WORKSPACES.find((w) => w.id === workspaceId) ??
    LONGTERM_WORKSPACES[0]
  );
}

export function getGroupsForMode(mode: ArchitectureMode): MenuGroupDefinition[] {
  return mode === "longterm" ? LONGTERM_GROUPS : MENU_GROUPS;
}

export function getItemsForMode(mode: ArchitectureMode): MenuItemDefinition[] {
  return mode === "longterm" ? LONGTERM_ITEMS : MENU_ITEMS;
}

export function getMenuItemById(pageId: string): MenuItemDefinition | undefined {
  return (
    LONGTERM_ITEMS.find((item) => item.id === pageId) ??
    MENU_ITEMS.find((item) => item.id === pageId)
  );
}

export function getMenuItemByModeAndId(
  mode: ArchitectureMode,
  pageId: string
): MenuItemDefinition | undefined {
  return getItemsForMode(mode).find((item) => item.id === pageId);
}

export function getVisibleItemsForRole(roleId: RoleId): MenuItemDefinition[] {
  return MENU_ITEMS.filter((item) => item.roleAccess[roleId].visible);
}

export function getVisibleItemsForModeAndRole(
  mode: ArchitectureMode,
  roleId: RoleId,
  workspaceId?: WorkspaceId
): MenuItemDefinition[] {
  return getItemsForMode(mode).filter(
    (item) =>
      item.roleAccess[roleId].visible &&
      (!workspaceId || item.workspaceId === workspaceId)
  );
}

export function getVisibleGroupsForRole(roleId: RoleId): Array<{
  group: MenuGroupDefinition;
  items: MenuItemDefinition[];
}> {
  return MENU_GROUPS.slice()
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      group,
      items: MENU_ITEMS.filter(
        (item) => item.groupId === group.id && item.roleAccess[roleId].visible
      ).sort((a, b) => a.order - b.order),
    }))
    .filter((entry) => entry.items.length > 0);
}

export function getVisibleGroupsForModeAndRole(
  mode: ArchitectureMode,
  roleId: RoleId,
  workspaceId?: WorkspaceId
): Array<{
  group: MenuGroupDefinition;
  items: MenuItemDefinition[];
}> {
  const groups = getGroupsForMode(mode);
  const items = getItemsForMode(mode);
  return groups
    .filter((group) => !workspaceId || group.workspaceId === workspaceId)
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      group,
      items: items
        .filter(
          (item) => item.groupId === group.id && item.roleAccess[roleId].visible
        )
        .sort((a, b) => a.order - b.order),
    }))
    .filter((entry) => entry.items.length > 0);
}

export function getVisibleWorkspacesForRole(roleId: RoleId): Array<{
  workspace: WorkspaceDefinition;
  itemCount: number;
  groupCount: number;
}> {
  return LONGTERM_WORKSPACES.slice()
    .sort((a, b) => a.order - b.order)
    .map((workspace) => {
      const visibleGroups = getVisibleGroupsForModeAndRole(
        "longterm",
        roleId,
        workspace.id
      );
      const itemCount = visibleGroups.reduce(
        (sum, g) => sum + g.items.length,
        0
      );
      return {
        workspace,
        itemCount,
        groupCount: visibleGroups.length,
      };
    })
    .filter((entry) => entry.itemCount > 0);
}
