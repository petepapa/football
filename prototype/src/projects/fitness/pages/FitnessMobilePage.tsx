import { MobileShowcaseShell } from "@/platform/components/MobileShowcaseShell";
import { fitnessMobileFlows } from "../mobile/flows";
import { useFitnessState } from "../store";

export function FitnessMobilePage() {
  useFitnessState();

  return (
    <MobileShowcaseShell
      flows={fitnessMobileFlows}
      headerBadge="体测联赛 · 移动端一级页面框架"
      title="APP 端一级框架总览（工作台 / 现场测试 / 榜单 / 管理）"
      subtitle="当前优先落地 PC 端全业务闭环，移动端已完成 APP 稳态 4 Tab 一级页面框架并与 PC 端共享实时数据源（例如在移动端点击「离线补传」，PC 端待办实时清零）。"
      syncBadgeText="与 PC 端共用同一份体测实时数据"
      miniprogramTitle="十五中体测成长档案"
      h5Title="体测联赛宣传栏线上榜"
    />
  );
}
