import { PageHeader } from "@/components/common/Page";
import { useI18n } from "@/i18n";
import { AgentScreens } from "./AgentScreens";
import { EvaluationScreen, OverviewScreen, PlayersScreen } from "./PlayerScreens";
import { OperationsScreens } from "./OperationsScreens";
import { NotesScreen, TeamScreen, TeamSettings, VisibilityScreen } from "./TeamScreens";
import { Compositions } from "@/components/tactics/Compositions";
import { TacticalBoard } from "@/components/tactics/TacticalBoard";
import { Subviews, type ValorantSection } from "./shared";

export function ValorantWorkspace({ section, onSectionChange }: { section: ValorantSection; onSectionChange: (section: ValorantSection) => void }) {
  const { t } = useI18n();
  return <div className="min-w-0">
    <PageHeader title="ZILENCE — VALORANT" subtitle={t(`nav.${section}`)} />
    {section === "overview" && <OverviewScreen onPlayers={() => onSectionChange("players")} />}
    {section === "players" && <PlayersScreen />}
    {section === "operations" && <OperationsScreens />}
    {section === "analysis" && <Subviews items={[
      { id: "evaluations", label: "val.evaluations", content: <EvaluationScreen /> },
      { id: "agents", label: "val.agents", content: <AgentScreens /> },
      { id: "notes", label: "val.notes", content: <NotesScreen /> },
      { id: "comps", label: "comp.title", content: <Compositions game="valorant" /> },
      { id: "board", label: "board.title", content: <TacticalBoard game="valorant" /> },
    ]} />}
    {section === "visibility" && <VisibilityScreen />}
    {section === "team" && <TeamScreen />}
    {section === "settings" && <TeamSettings />}
  </div>;
}