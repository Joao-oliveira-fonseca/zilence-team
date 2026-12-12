import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { valorantQueryOptions } from "@/components/valorant/data";
import { memberQueryOptions } from "@/lib/member";
import { ValorantPlayerWorkspace } from "@/components/valorant/PlayerWorkspace";
import { playerSections, type ValPlayerSection } from "@/components/valorant/shared";
import { valorantSettingsQueryOptions } from "@/components/valorant/strategy-data";

export const Route = createFileRoute("/_authenticated/_player/valorant-player")({
  validateSearch: (search: Record<string, unknown>): { section?: ValPlayerSection } => {
    const section = playerSections.find((s) => s === search["section"]);
    return section ? { section } : {};
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(memberQueryOptions),
      context.queryClient.ensureQueryData(valorantSettingsQueryOptions),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_players")),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_evaluations")),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_agent_pool")),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_events")),
    ]);
  },
  errorComponent: PlayerValorantError,
  notFoundComponent: PlayerValorantNotFound,
  head: () => ({ meta: [
    { title: "Player VALORANT — ZILENCE" },
    { name: "description", content: "Área do jogador VALORANT: desempenho, Agent Pool e agenda autorizados pelo coach." },
    { property: "og:title", content: "Player VALORANT — ZILENCE" },
    { property: "og:description", content: "Área privada do jogador VALORANT da ZILENCE." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: PlayerValorantPage,
});
function PlayerValorantPage() {
  const { section = "dashboard" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <ValorantPlayerWorkspace section={section} onSectionChange={(next) => { void navigate({ search: { section: next } }); }} />;
}
function PlayerValorantError({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const queryError = useQueryErrorResetBoundary();
  return <div role="alert" className="space-y-4"><p>{t("common.error")}</p><Button onClick={() => { queryError.reset(); void router.invalidate().then(reset); }}>{t("val.retry")}</Button></div>;
}
function PlayerValorantNotFound() { const { t } = useI18n(); return <p>{t("val.noRecords")}</p>; }
