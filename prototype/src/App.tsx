import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppShell";
import { PrototypeBar } from "@/components/layout/PrototypeBar";
import { PrototypeFooter } from "@/components/layout/PrototypeFooter";
import { BracketPage } from "@/pages/BracketPage";
import { CompetitionsPage } from "@/pages/CompetitionsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DisciplinePage } from "@/pages/DisciplinePage";
import { DocsPage } from "@/pages/DocsPage";
import { EntriesPage } from "@/pages/EntriesPage";
import { HandbookPage } from "@/pages/HandbookPage";
import { PublishPage } from "@/pages/PublishPage";
import { RosterPage } from "@/pages/RosterPage";
import { SchedulePage } from "@/pages/SchedulePage";
import { SeasonPage } from "@/pages/SeasonPage";
import { StagesPage } from "@/pages/StagesPage";

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-background">
        <PrototypeBar />
        <div className="flex-1">
          <Routes>
            <Route path="/docs" element={<DocsPage />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/season" element={<SeasonPage />} />
              <Route path="/competitions" element={<CompetitionsPage />} />
              <Route path="/discipline/:disciplineId?" element={<DisciplinePage />} />
              <Route path="/entries/:disciplineId?" element={<EntriesPage />} />
              <Route path="/roster/:entryId?" element={<RosterPage />} />
              <Route path="/stages/:disciplineId?" element={<StagesPage />} />
              <Route path="/bracket/:disciplineId?" element={<BracketPage />} />
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/handbook" element={<HandbookPage />} />
              <Route path="/publish" element={<PublishPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
        </div>
        <PrototypeFooter />
      </div>
    </BrowserRouter>
  );
}
