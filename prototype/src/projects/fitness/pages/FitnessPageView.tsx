import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  DEFAULT_FITNESS_PAGE_ID,
  getFitnessMenuGroupById,
  getFitnessMenuItemById,
} from "../menuData";
import { FitnessActivityPage } from "./FitnessActivityPage";
import { FitnessAwardsPage } from "./FitnessAwardsPage";
import { FitnessGroupSettingsPage } from "./FitnessGroupSettingsPage";
import { FitnessRegistrationPage } from "./FitnessRegistrationPage";
import { FitnessSchedulePage } from "./FitnessSchedulePage";
import { FitnessScoreEntryPage } from "./FitnessScoreEntryPage";
import { FitnessSportLibraryPage } from "./FitnessSportLibraryPage";
import { FitnessStagesPage } from "./FitnessStagesPage";
import { FitnessStandingsPage } from "./FitnessStandingsPage";
import { FitnessTournamentPage } from "./FitnessTournamentPage";

export function FitnessPageView() {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();

  if (pageId === "tournament") return <FitnessTournamentPage />;
  if (pageId === "activity") return <FitnessActivityPage />;
  if (pageId === "group-settings") return <FitnessGroupSettingsPage />;
  if (pageId === "registration") return <FitnessRegistrationPage />;
  if (pageId === "stages") return <FitnessStagesPage />;
  if (pageId === "schedule") return <FitnessSchedulePage />;
  if (pageId === "score-entry") return <FitnessScoreEntryPage />;
  if (pageId === "standings") return <FitnessStandingsPage />;
  if (pageId === "awards") return <FitnessAwardsPage />;
  if (pageId === "sport-library") return <FitnessSportLibraryPage />;

  const item = pageId ? getFitnessMenuItemById(pageId) : undefined;
  if (!item) {
    return (
      <div className="mp-card p-8 text-center">
        <h1 className="text-[17px] font-semibold">未找到对应菜单页面</h1>
        <button
          type="button"
          onClick={() => navigate(`/fitness/page/${DEFAULT_FITNESS_PAGE_ID}`)}
          className="mp-btn-primary mt-4 px-4 py-2 text-[12.5px] font-medium"
        >
          回到赛事管理
        </button>
      </div>
    );
  }

  const group = getFitnessMenuGroupById(item.groupId);

  return (
    <div className="space-y-4">
      <section className="mp-card p-5">
        <div className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
          {group?.title}
        </div>
        <h1 className="mt-1 text-[19px] font-semibold tracking-tight">{item.title}</h1>
      </section>

      <section className="mp-card flex min-h-[320px] flex-col items-center justify-center border-dashed p-8 text-center">
        <div className="text-[14.5px] font-medium" style={{ color: "var(--mp-text-secondary)" }}>
          {item.title}
        </div>
        <div className="mt-1.5 max-w-md text-[12.5px]" style={{ color: "var(--mp-text-muted)" }}>
          {pageId === "fitness-plan"
            ? "在此对接「体育项目库」中的体测项目，挂接国标分年级/性别评分标准表与免测审批流程。"
            : "支持按班级查看体测采集记录、国标得分折算与学体网上报导出。"}
        </div>
      </section>
    </div>
  );
}
