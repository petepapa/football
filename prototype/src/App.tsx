import * as React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { getProjectByPathname } from "@/platform/registry";
import { AppLayout } from "@/components/layout/AppShell";
import { Toaster } from "@/lib/toast";
import { PrototypeBar } from "@/platform/components/PrototypeBar";
import { PlatformHomePage } from "@/pages/PlatformHomePage";
import { AwardsPage } from "@/pages/AwardsPage";
import { BracketPage } from "@/pages/BracketPage";
import { CompetitionsPage } from "@/pages/CompetitionsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DisciplinePage } from "@/pages/DisciplinePage";
import { DocsPage } from "@/pages/DocsPage";
import { EntriesPage } from "@/pages/EntriesPage";
import { FootballQaPage } from "@/pages/FootballQaPage";
import { HandbookPage } from "@/pages/HandbookPage";
import { MatchDetailPage } from "@/pages/MatchDetailPage";
import { MatchResultsPage } from "@/pages/MatchResultsPage";
import { MobileFlowPage } from "@/pages/MobileFlowPage";
import { RegistrationPage } from "@/pages/RegistrationPage";
import { ResourcesPage } from "@/pages/ResourcesPage";
import { SchedulePage } from "@/pages/SchedulePage";
import { StagesPage } from "@/pages/StagesPage";
import { StatsAwardsPage } from "@/pages/StatsAwardsPage";
import { MasterPlatformLayout } from "@/projects/master-platform/MasterPlatformLayout";
import {
  MasterOverviewPage,
  MasterPageView,
} from "@/projects/master-platform/MasterPageView";
import { FitnessLayout } from "@/projects/fitness/FitnessLayout";
import { FitnessChallengePage } from "@/projects/fitness/pages/FitnessChallengePage";
import { FitnessDashboardPage } from "@/projects/fitness/pages/FitnessDashboardPage";
import { FitnessDocsPage } from "@/projects/fitness/pages/FitnessDocsPage";
import { FitnessEventsPage } from "@/projects/fitness/pages/FitnessEventsPage";
import { FitnessKnockoutPage } from "@/projects/fitness/pages/FitnessKnockoutPage";
import { FitnessMobilePage } from "@/projects/fitness/pages/FitnessMobilePage";
import { FitnessRankingsPage } from "@/projects/fitness/pages/FitnessRankingsPage";
import { FitnessReportPage } from "@/projects/fitness/pages/FitnessReportPage";
import { FitnessRosterPage } from "@/projects/fitness/pages/FitnessRosterPage";
import { FitnessSchedulePage } from "@/projects/fitness/pages/FitnessSchedulePage";
import { FitnessScoringPage } from "@/projects/fitness/pages/FitnessScoringPage";
import { FitnessSeasonPage } from "@/projects/fitness/pages/FitnessSeasonPage";
import { FootballPortalLayout } from "@/portal/FootballPortalLayout";
import { PortalMatchesPage } from "@/portal/pages/PortalMatchesPage";
import { PortalMatchDetailPage } from "@/portal/pages/PortalMatchDetailPage";
import { PortalBracketPage } from "@/portal/pages/PortalBracketPage";
import { PortalStatsPage } from "@/portal/pages/PortalStatsPage";
import { PortalTeamsPage } from "@/portal/pages/PortalTeamsPage";
import { PortalTeamDetailPage } from "@/portal/pages/PortalTeamDetailPage";
import { PortalRulesPage } from "@/portal/pages/PortalRulesPage";

/** 根据当前子项目在 <html> 上挂载 data-project，用于切换品牌主色 */
function ProjectThemeScope() {
  const { pathname } = useLocation();
  const projectId = getProjectByPathname(pathname)?.id;
  React.useEffect(() => {
    const el = document.documentElement;
    if (projectId) el.dataset.project = projectId;
    else delete el.dataset.project;
  }, [projectId]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ProjectThemeScope />
      <div className="flex min-h-screen flex-col bg-background">
        <PrototypeBar />
        <div className="flex-1">
          <Routes>
            {/* 平台首页 */}
            <Route path="/" element={<PlatformHomePage />} />

            {/* 赛事总平台原型设计（独立样式与菜单架构原型） */}
            <Route path="/master-platform" element={<MasterPlatformLayout />}>
              <Route index element={<Navigate to="/master-platform/overview" replace />} />
              <Route path="overview" element={<MasterOverviewPage />} />
              <Route path="page/:pageId" element={<MasterPageView />} />
              <Route path="*" element={<Navigate to="/master-platform/overview" replace />} />
            </Route>

            {/* 足球赛事独立子项目 */}
            <Route path="/football/docs" element={<DocsPage />} />
            <Route path="/football/qa" element={<FootballQaPage />} />
            <Route path="/football/mobile" element={<MobileFlowPage />} />
            <Route path="/football/portal" element={<FootballPortalLayout />}>
              <Route index element={<PortalMatchesPage />} />
              <Route path="matches" element={<Navigate to="/football/portal" replace />} />
              <Route path="matches/:matchId" element={<PortalMatchDetailPage />} />
              <Route path="bracket" element={<PortalBracketPage />} />
              <Route path="stats" element={<PortalStatsPage />} />
              <Route path="teams" element={<PortalTeamsPage />} />
              <Route path="teams/:entryId" element={<PortalTeamDetailPage />} />
              <Route path="rules" element={<PortalRulesPage />} />
              <Route path="*" element={<Navigate to="/football/portal" replace />} />
            </Route>
            <Route path="/portal" element={<Navigate to="/football/portal" replace />} />
            <Route path="/football" element={<AppLayout />}>
              <Route index element={<Navigate to="/football/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="season" element={<Navigate to="/football/dashboard" replace />} />
              <Route path="competitions" element={<CompetitionsPage />} />
              <Route path="discipline/:disciplineId?" element={<DisciplinePage />} />
              <Route path="entries/:disciplineId?" element={<EntriesPage />} />
              <Route path="stages/:disciplineId?" element={<StagesPage />} />
              <Route path="bracket/:disciplineId?" element={<BracketPage />} />
              <Route path="resources" element={<ResourcesPage />} />
              <Route path="schedule" element={<SchedulePage />} />
              <Route path="matches" element={<MatchResultsPage />} />
              <Route path="matches/:matchId" element={<MatchDetailPage />} />
              <Route path="registration" element={<RegistrationPage />} />
              <Route path="stats" element={<StatsAwardsPage />} />
              <Route path="awards" element={<AwardsPage />} />
              <Route path="handbook" element={<HandbookPage />} />
              <Route path="roster/:entryId?" element={<Navigate to="/football/registration" replace />} />
              <Route path="publish" element={<Navigate to="/football/registration?tab=distribute" replace />} />
              <Route path="*" element={<Navigate to="/football/dashboard" replace />} />
            </Route>

            {/* 体测联赛独立子项目 */}
            <Route path="/fitness/docs" element={<FitnessDocsPage />} />
            <Route path="/fitness/mobile" element={<FitnessMobilePage />} />
            <Route path="/fitness" element={<FitnessLayout />}>
              <Route index element={<Navigate to="/fitness/dashboard" replace />} />
              <Route path="dashboard" element={<FitnessDashboardPage />} />
              <Route path="season" element={<FitnessSeasonPage />} />
              <Route path="events" element={<FitnessEventsPage />} />
              <Route path="roster" element={<FitnessRosterPage />} />
              <Route path="schedule" element={<FitnessSchedulePage />} />
              <Route path="scoring" element={<FitnessScoringPage />} />
              <Route path="challenge" element={<FitnessChallengePage />} />
              <Route path="knockout" element={<FitnessKnockoutPage />} />
              <Route path="rankings" element={<FitnessRankingsPage />} />
              <Route path="report" element={<FitnessReportPage />} />
              <Route path="*" element={<Navigate to="/fitness/dashboard" replace />} />
            </Route>

            {/* 兼容原足球独立链接的重定向 */}
            <Route path="/docs" element={<Navigate to="/football/docs" replace />} />
            <Route path="/qa" element={<Navigate to="/football/qa" replace />} />
            <Route path="/mobile" element={<Navigate to="/football/mobile" replace />} />
            <Route path="/dashboard" element={<Navigate to="/football/dashboard" replace />} />
            <Route path="/season" element={<Navigate to="/football/dashboard" replace />} />
            <Route path="/competitions" element={<Navigate to="/football/competitions" replace />} />
            <Route path="/discipline/*" element={<Navigate to="/football/discipline" replace />} />
            <Route path="/entries/*" element={<Navigate to="/football/entries" replace />} />
            <Route path="/stages/*" element={<Navigate to="/football/stages" replace />} />
            <Route path="/bracket/*" element={<Navigate to="/football/bracket" replace />} />
            <Route path="/resources" element={<Navigate to="/football/resources" replace />} />
            <Route path="/schedule" element={<Navigate to="/football/schedule" replace />} />
            <Route path="/matches/*" element={<Navigate to="/football/matches" replace />} />
            <Route path="/registration" element={<Navigate to="/football/registration" replace />} />
            <Route path="/stats" element={<Navigate to="/football/stats" replace />} />
            <Route path="/awards" element={<Navigate to="/football/awards" replace />} />
            <Route path="/handbook" element={<Navigate to="/football/handbook" replace />} />
            <Route path="/roster/*" element={<Navigate to="/football/registration" replace />} />
            <Route path="/publish" element={<Navigate to="/football/registration?tab=distribute" replace />} />

            {/* 兜底回首页 */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <Toaster />
      </div>
    </BrowserRouter>
  );
}
