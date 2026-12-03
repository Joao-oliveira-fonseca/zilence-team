import { createFileRoute } from "@tanstack/react-router";
import { ValorantWorkspace } from "@/components/valorant/ValorantWorkspace";
import { sections, type ValorantSection } from "@/components/valorant/shared";

// Screen preparation only: no competitive queries or mutations until the
// external database and modality-specific authorization have been audited.
export const Route = createFileRoute("/_authenticated/_coach/valorant")({
  validateSearch: (search: Record<string, unknown>): { section: ValorantSection } => {
    const section = search["section"];
    return { section: sections.find((value) => value === section) ?? "overview" };
  },
  head: () => ({ meta: [
    { title: "VALORANT — ZILENCE" },
    { name: "description", content: "Preparação do ambiente VALORANT da ZILENCE: elenco, agentes, avaliações e calendário competitivo." },
    { property: "og:title", content: "VALORANT — ZILENCE" },
    { property: "og:description", content: "Ambiente competitivo VALORANT da ZILENCE, separado de League of Legends." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ValorantRoute,
});

function ValorantRoute() {
  const { section } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <ValorantWorkspace section={section} onSectionChange={(next) => { void navigate({ search: { section: next } }); }} />;
}