import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Crosshair, Users, CalendarRange } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/common/Logo";
import { LanguageSwitch } from "@/components/common/LanguageSwitch";
import { useI18n, type TranslationKey } from "@/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ZILENCE — Built to Compete" },
      { name: "description", content: "Plataforma interna da ZILENCE para gerenciar jogadores, avaliações, scrims e calendário competitivo de League of Legends e VALORANT." },
      { property: "og:title", content: "ZILENCE — Built to Compete" },
      { property: "og:description", content: "Gerenciamento competitivo da equipe ZILENCE de League of Legends e VALORANT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useI18n();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  return (
    <main className="auth-backdrop relative flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-5 md:px-10">
        <span className="font-display text-sm font-semibold tracking-[0.3em] text-muted-foreground">ZILENCE · LoL / VALORANT</span>
        <LanguageSwitch />
      </header>
      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-14 text-center">
        <LogoMark className="fade-up size-24 rounded-xl ring-1 ring-border md:size-28" />
        <h1 className="fade-up mt-7 font-display text-6xl font-bold tracking-[0.2em] md:text-8xl">ZILENCE</h1>
        <p className="fade-up mt-3 font-display text-lg font-semibold tracking-[0.4em] text-primary">BUILT TO COMPETE.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2"><span className="rounded border border-border bg-surface px-3 py-1.5 text-xs font-medium">League of Legends</span><span className="rounded border border-border bg-surface px-3 py-1.5 text-xs font-medium">VALORANT</span></div>
        <p className="fade-up mt-5 max-w-lg leading-relaxed text-muted-foreground">{t("experience.subtitle")}</p>
        <Button asChild variant="hero" size="lg" className="fade-up mt-10">
          <Link to={signedIn ? "/home" : "/auth"}>
            {signedIn ? t("landing.open") : t("landing.enter")}
            <ArrowRight />
          </Link>
        </Button>
        <div className="mt-14 grid w-full gap-4 text-left md:grid-cols-3">
          {[{ icon: Users, title: "experience.players", hint: "experience.playersHint" }, { icon: Crosshair, title: "experience.strategy", hint: "experience.strategyHint" }, { icon: CalendarRange, title: "experience.team", hint: "experience.teamHint" }].map((item, index) => <div key={item.title} className="panel competitive-frame p-6"><div className="mb-5 flex items-center justify-between"><item.icon className="size-5 text-primary" /><span aria-hidden="true" className="font-mono text-xs text-muted-foreground">0{index + 1}</span></div><h2 className="font-display text-xl font-semibold uppercase">{t(item.title as TranslationKey)}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(item.hint as TranslationKey)}</p></div>)}
        </div>
      </section>
      <footer className="border-t border-border px-6 py-4 text-center text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{t("experience.footer")}</footer>
    </main>
  );
}
