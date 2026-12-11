import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { valorantQueryOptions } from "@/components/valorant/data";
import { tacticalBoardsQueryOptions, valorantSettingsQueryOptions } from "@/components/valorant/strategy-data";
import { memberQueryOptions } from "@/lib/member";
import { compositionsQueryOptions } from "@/lib/compositions";
import { auditLogQueryOptions, pendingAccountsQueryOptions, playersQueryOptions, profilesQueryOptions, userRolesQueryOptions } from "@/lib/queries";
import { ValorantWorkspace } from "@/components/valorant/ValorantWorkspace";
import { sections, type ValorantSection } from "@/components/valorant/shared";

export const Route = createFileRoute("/_authenticated/_coach/valorant")({
  validateSearch: (search: Record<string, unknown>): { section: ValorantSection } => {
    const section = search["section"];
    return { section: sections.find((value) => value === section) ?? "overview" };
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(tacticalBoardsQueryOptions),
      context.queryClient.ensureQueryData(valorantSettingsQueryOptions),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_players")),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_evaluations")),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_agent_pool")),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_events")),
      context.queryClient.ensureQueryData(valorantQueryOptions("valorant_coach_notes")),
      context.queryClient.ensureQueryData(memberQueryOptions),
      context.queryClient.ensureQueryData(compositionsQueryOptions("valorant")),
      context.queryClient.ensureQueryData(auditLogQueryOptions),
      context.queryClient.ensureQueryData(pendingAccountsQueryOptions),
      context.queryClient.ensureQueryData(playersQueryOptions),
      context.queryClient.ensureQueryData(profilesQueryOptions),
      context.queryClient.ensureQueryData(userRolesQueryOptions),
    ]);
  },
  errorComponent: ValorantError,
  notFoundComponent: ValorantNotFound,
  head: () => ({ meta: [
    { title: "VALORANT — ZILENCE" },
    { name: "description", content: "Gestão de VALORANT da ZILENCE: elenco, agentes, avaliações e calendário competitivo." },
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
function ValorantError({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const queryError = useQueryErrorResetBoundary();
  return <div role="alert" className="space-y-4"><p>{t("common.error")}</p><Button onClick={() => { queryError.reset(); void router.invalidate().then(reset); }}>{t("val.retry")}</Button></div>;
}
function ValorantNotFound() {
  const { t } = useI18n();
  return <p>{t("val.noRecords")}</p>;
}
