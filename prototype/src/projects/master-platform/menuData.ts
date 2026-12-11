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

export type ChangeTag =
  | "名称纠偏"
  | "层级归并"
  | "排序前置"
  | "沉底归库"
  | "保持原位";

export interface MenuGroupDefinition {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  layoutRationale: string;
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
  title: string;
  originalGroup: string;
  originalTitle: string;
  originalRoute: string;
  changeTags: ChangeTag[];
  summary: string;
  optimizationReason: string;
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

export function getRoleById(roleId: RoleId): RoleDefinition {
  return ROLES.find((r) => r.id === roleId) ?? ROLES[0];
}

export function getMenuItemById(pageId: string): MenuItemDefinition | undefined {
  return MENU_ITEMS.find((item) => item.id === pageId);
}

export function getVisibleItemsForRole(roleId: RoleId): MenuItemDefinition[] {
  return MENU_ITEMS.filter((item) => item.roleAccess[roleId].visible);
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
