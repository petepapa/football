import type { MobileFlowDef } from "@/mobile-showcase/types";
import {
  FitnessHomeMobileScreen,
  FitnessManageMobileScreen,
  FitnessRankMobileScreen,
  FitnessTestMobileScreen,
} from "./FoundationScreens";

export const fitnessMobileFlows: MobileFlowDef[] = [
  {
    id: "fitness-primary-tabs",
    platform: "app",
    title: "体测联赛 APP 端 · 稳态 4 Tab 一级页面框架",
    subtitle:
      "聚焦教师/专员操场移动场景：工作台概览、手工/离线现场测试采集、年级内榜单公示与专员上报管理（与 PC 端共用同一份实时状态）",
    pcScope: "工作台 / 成绩采集 / 榜单公示 / 数据上报",
    screens: [
      {
        id: "T-01",
        code: "T-01",
        flowId: "fitness-primary-tabs",
        platform: "app",
        title: "工作台（体测总览）",
        shortDesc: "实测覆盖率、异常待核与离线补传入口",
        render: FitnessHomeMobileScreen,
        spec: {
          goal: "让引导教师与专员在操场打开 APP 即看到测试覆盖率、异常项与待同步离线批次。",
          pcCounterpart: "/fitness/dashboard",
          mobileOptimization: [
            "顶部直接聚合实测/应测、异常数与离线暂存三项核心数字",
            "固定底部两条铁律提醒，防止误把打卡数据当上报数据",
          ],
          phaseEvolution: ["当前一期已完成一级工作台框架", "二期可扩展二级异常明细抽屉"],
          entryAndCarrier: ["APP 底部 Tab 1「工作台」"],
          interactions: [
            {
              trigger: "点击「去采集」",
              action: "切换至现场测试 Tab",
              transition: "tab",
              targetScreenId: "T-02",
              targetLabel: "T-02 现场测试",
            },
            {
              trigger: "点击「看榜单」",
              action: "切换至年级榜单 Tab",
              transition: "tab",
              targetScreenId: "T-03",
              targetLabel: "T-03 年级榜单",
            },
          ],
          dataRules: ["只统计正式测试（pre + challenge），不计入课外打卡与淘汰赛"],
          edgeCases: ["全校应测人数自动扣减免测/缓测学生"],
        },
      },
      {
        id: "T-02",
        code: "T-02",
        flowId: "fitness-primary-tabs",
        platform: "app",
        title: "现场测试采集（含离线补传）",
        shortDesc: "手工录分一等公民 · 实时同步 PC 端成绩",
        render: FitnessTestMobileScreen,
        spec: {
          goal: "适配信号不佳的操场环境，支持手工录入与离线暂存一键补传。",
          pcCounterpart: "/fitness/scoring",
          mobileOptimization: [
            "顶部显式离线补传胶囊按钮，点击立即与 PC 端同步清零",
            "学生卡片展示最新正式测试最优成绩与国标等级",
          ],
          phaseEvolution: ["当前为一级框架展示", "后续补充单人快速录分键盘与扫码识表"],
          entryAndCarrier: ["APP 底部 Tab 2「现场测试」"],
          interactions: [
            {
              trigger: "点击「补传 N 批」",
              action: "将操场离线记录同步至 Store，PC 端工作台同步清零",
              transition: "modal",
              targetLabel: "触发 Store 离线同步",
            },
          ],
          dataRules: ["手工录入优先于设备接入；正式轮次独立存储不覆盖"],
          edgeCases: ["免测学生不出现在测试采集中"],
        },
      },
      {
        id: "T-03",
        code: "T-03",
        flowId: "fitness-primary-tabs",
        platform: "app",
        title: "年级榜单公示",
        shortDesc: "班级全能榜与特色项目独立榜（无健康指标与校际排名）",
        render: FitnessRankMobileScreen,
        spec: {
          goal: "随测随查年级内班级全能榜，支持老师现场激发班级荣誉感。",
          pcCounterpart: "/fitness/rankings",
          mobileOptimization: [
            "精简展示班级全能榜与特色项目独立提示",
            "数据直连 PC 端成绩修正结果",
          ],
          phaseEvolution: ["一期一级页面", "二期补充分项榜与进步榜筛选器"],
          entryAndCarrier: ["APP 底部 Tab 3「榜单」"],
          interactions: [],
          dataRules: ["严禁身高/体重/BMI/肺活量排名；严禁校际排名"],
          edgeCases: ["缺测学生不拉低实测均分计算分母，但参与率榜会体现"],
        },
      },
      {
        id: "T-04",
        code: "T-04",
        flowId: "fitness-primary-tabs",
        platform: "app",
        title: "方案与上报管理",
        shortDesc: "查看校运会体测专区配置与学校签字状态",
        render: FitnessManageMobileScreen,
        spec: {
          goal: "方便专员与校领导移动端确认学期服务包、校运会合并模式与上报签字状态。",
          pcCounterpart: "/fitness/season & /fitness/report",
          mobileOptimization: ["关键状态清单化呈现"],
          phaseEvolution: ["一期一级框架"],
          entryAndCarrier: ["APP 底部 Tab 4「管理」"],
          interactions: [],
          dataRules: ["上报签字责任主体为学校，专员协助核对与导出"],
          edgeCases: ["未签字前仅可预览校验，不可正式上报"],
        },
      },
    ],
  },
];
