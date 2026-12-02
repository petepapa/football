import { usePrototypeState } from "@/lib/prototypeStore";
import { mobileFlows } from "@/mobile-showcase/flows";
import { MobileShowcaseShell } from "@/platform/components/MobileShowcaseShell";

export function MobileFlowPage() {
  usePrototypeState();

  return (
    <MobileShowcaseShell
      flows={mobileFlows}
      headerBadge="足球赛事 · 移动端原型展示台"
      title="APP 端流程总览（横排泳道故事板）"
      subtitle="移动端已直连 PC 端实时数据源：在任意端完成排期、调场、重新排期或录分后，另一端实时同步。点击任意手机缩略图即可放大到左侧真实操作，并在右侧查看开发规格。"
      syncBadgeText="与 PC 端共用同一份实时数据 · 排期与录分互通"
      miniprogramTitle="校园足球档案"
      h5Title="汉峪小学赛程展示站"
    />
  );
}
