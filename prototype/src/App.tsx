import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppShell";
import { PrototypeBar } from "@/components/layout/PrototypeBar";
import { PrototypeFooter } from "@/components/layout/PrototypeFooter";
import { Toaster } from "@/lib/toast";
import { AwardsPage } from "@/pages/AwardsPage";
import { BracketPage } from "@/pages/BracketPage";
import { CompetitionsPage } from "@/pages/CompetitionsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DisciplinePage } from "@/pages/DisciplinePage";
import { DocsPage } from "@/pages/DocsPage";
import { EntriesPage } from "@/pages/EntriesPage";
import { HandbookPage } from "@/pages/HandbookPage";
import { MatchDetailPage } from "@/pages/MatchDetailPage";
import { MatchResultsPage } from "@/pages/MatchResultsPage";
import { MobileFlowPage } from "@/pages/MobileFlowPage";
import { RegistrationPage } from "@/pages/RegistrationPage";
import { ResourcesPage } from "@/pages/ResourcesPage";
import { SchedulePage } from "@/pages/SchedulePage";
import { SeasonPage } from "@/pages/SeasonPage";
import { StagesPage } from "@/pages/StagesPage";
import { StatsAwardsPage } from "@/pages/StatsAwardsPage";

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-background">
        <PrototypeBar />
        <div className="flex-1">
          <Routes>
            <Route path="/docs" element={<DocsPage />} />
            <Route path="/mobile" element={<MobileFlowPage />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/season" element={<SeasonPage />} />
              <Route path="/competitions" element={<CompetitionsPage />} />
              <Route path="/discipline/:disciplineId?" element={<DisciplinePage />} />
              <Route path="/entries/:disciplineId?" element={<EntriesPage />} />
              <Route path="/stages/:disciplineId?" element={<StagesPage />} />
              <Route path="/bracket/:disciplineId?" element={<BracketPage />} />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/matches" element={<MatchResultsPage />} />
              <Route path="/matches/:matchId" element={<MatchDetailPage />} />
              <Route path="/registration" element={<RegistrationPage />} />
              <Route path="/stats" element={<StatsAwardsPage />} />
              <Route path="/awards" element={<AwardsPage />} />
              <Route path="/roster/:entryId?" element={<Navigate to="/registration" replace />} />
              <Route path="/publish" element={<Navigate to="/registration?tab=distribute" replace />} />
              <Route path="/handbook" element={<HandbookPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
        </div>
        <PrototypeFooter />
        <Toaster />
      </div>
    </BrowserRouter>
  );
}
