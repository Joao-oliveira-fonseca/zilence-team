import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import {
  CalendarRange,
  ChevronDown,
  Eye,
  LayoutDashboard,
  LogOut,
  Microscope,
  Settings,
  Shield,
  TrendingUp,
  User,
  Users,
  UsersRound,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { memberQueryOptions, type AppRole } from "@/lib/member";
import { teamSettingsQueryOptions } from "@/lib/queries";
import { isLanguage, useI18n, LANGUAGES, type TranslationKey } from "@/i18n";
import { useChangeLanguage } from "@/components/common/LanguageSwitch";
import { LogoLockup, LogoMark } from "@/components/common/Logo";
import { cn } from "@/lib/utils";
import { sections, playerSections } from "@/components/valorant/shared";
import { valorantSettingsQueryOptions } from "@/components/valorant/strategy-data";

type NavItem = { to: string; label: TranslationKey; icon: typeof LayoutDashboard };

const coachNav: NavItem[] = [
  { to: "/overview", label: "nav.overview", icon: LayoutDashboard },
  { to: "/players", label: "nav.players", icon: Users },
  { to: "/operations", label: "nav.operations", icon: CalendarRange },
  { to: "/analysis", label: "nav.analysis", icon: Microscope },
  { to: "/visibility", label: "nav.visibility", icon: Eye },
  { to: "/team", label: "nav.team", icon: Shield },
  { to: "/settings", label: "nav.settings", icon: Settings },
];

const playerNav: NavItem[] = [
  { to: "/dashboard", label: "nav.myDashboard", icon: LayoutDashboard },
  { to: "/performance", label: "nav.myPerformance", icon: TrendingUp },
  { to: "/hub", label: "nav.teamHub", icon: UsersRound },
  { to: "/profile", label: "nav.myProfile", icon: User },
];

function navFor(role: AppRole | null) {
  if (role === "coach") return coachNav;
  if (role === "player") return playerNav;
  return [];
}

function AppSidebar({ role }: { role: AppRole | null }) {
  const { t } = useI18n();
  const { state, setOpenMobile, isMobile } = useSidebar();
  const collapsed = !isMobile && state === "collapsed";
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const isValorantPlayer = pathname === "/valorant-player";
  const isValorant = pathname === "/valorant" || isValorantPlayer;
  const currentSection = new URLSearchParams(searchStr).get("section") ?? (isValorantPlayer ? "dashboard" : "overview");
  const items = navFor(role);
  const { data: savedTeam } = useQuery({ ...teamSettingsQueryOptions, enabled: role !== null && !isValorant });
  const { data: valTeam } = useQuery({ ...valorantSettingsQueryOptions, enabled: role !== null && isValorant });
  const team = isValorant ? valTeam : savedTeam;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className={cn("border-b border-sidebar-border px-3 py-5", isMobile && "pr-14")}>
        {collapsed ? <LogoMark className="mx-auto size-8" src={team?.logo_url ?? null} alt={team?.name ?? "ZILENCE"} /> : <LogoLockup name={team?.name ?? "ZILENCE"} slogan={team?.slogan ?? "BUILT TO COMPETE."} logoUrl={team?.logo_url ?? null} />}
      </SidebarHeader>
      <SidebarContent className="pt-3">
        {items.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="eyebrow">
              {role === "coach" ? t("nav.coachArea") : t("nav.playerArea")}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((item) => {
                  const section = isValorantPlayer ? (playerSections.find((section) => `/${section}` === item.to) ?? "dashboard") : (sections.find((section) => `/${section}` === item.to) ?? "overview");
                  const active = isValorant ? currentSection === section : pathname === item.to || pathname.startsWith(item.to + "/");
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={active} tooltip={t(item.label)}>
                        <Link
                          to={isValorantPlayer ? "/valorant-player" : isValorant ? "/valorant" : item.to}
                          search={isValorant ? { section } : {}}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpenMobile(false)}
                          className={cn(
                            "relative min-h-10 font-medium transition-colors",
                            active && "text-primary before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-0.5 before:rounded-full before:bg-primary",
                          )}
                        >
                          <item.icon />
                          <span>{t(item.label)}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="px-3 pb-4">
        {!collapsed && (
          <div className="rounded-lg border border-sidebar-border bg-sidebar-accent p-3">
            <div className="mb-2 flex items-center gap-2"><Shield className="size-3.5 text-primary" /><span className="font-display text-xs font-semibold tracking-wider">{t(isValorant ? "game.valorant" : "game.lol")}</span></div>
            <p className="font-display text-[10px] font-semibold tracking-[0.2em] text-muted-foreground">{team?.slogan ?? "BUILT TO COMPETE."}</p>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}

function initials(name: string | null | undefined) {
  return (name ?? "?").slice(0, 2).toUpperCase();
}

export function AppShell() {
  const { data: member } = useSuspenseQuery(memberQueryOptions);
  const { t, lang, setLang } = useI18n();
  const changeLanguage = useChangeLanguage(member?.userId);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const synced = useRef(false);
  const isValorant = useRouterState({ select: (s) => s.location.pathname === "/valorant" || s.location.pathname === "/valorant-player" });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const isValorantPlayer = pathname === "/valorant-player";
  const section = new URLSearchParams(searchStr).get("section") ?? (isValorantPlayer ? "dashboard" : "overview");
  const currentItem = navFor(member?.role ?? null).find((item) => isValorant ? item.to === `/${section}` : pathname === item.to || pathname.startsWith(item.to + "/"));

  // Apply the language saved on the account once per session.
  useEffect(() => {
    const saved = member?.profile?.language;
    if (!synced.current && isLanguage(saved)) {
      synced.current = true;
      if (saved !== lang) setLang(saved);
    }
  }, [member?.profile?.language, lang, setLang]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const name = (isValorant ? member?.valorantPlayer?.nickname : member?.player?.nickname) ?? member?.profile?.display_name ?? member?.email ?? "";
  const avatar = (isValorant ? member?.valorantPlayer?.avatar_url : member?.player?.avatar_url) ?? member?.profile?.avatar_url ?? undefined;

  return (
    <SidebarProvider>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-primary focus:bg-background focus:px-4 focus:py-3 focus:text-sm focus:text-primary">{t("nav.skipContent")}</a>
      <div className="flex min-h-screen w-full">
        <AppSidebar role={member?.role ?? null} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-background/95 px-3 backdrop-blur md:gap-4 md:px-6">
            <SidebarTrigger />
            {(member?.role === "coach" || member?.role === "player") && <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="min-w-0 border-border bg-surface" aria-label={t("game.choose")}><Shield className="size-3.5 shrink-0 text-primary" /><span className="truncate">{t(isValorant ? "game.valorant" : "game.lol")}</span><ChevronDown className="size-4 shrink-0 text-muted-foreground" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start"><DropdownMenuLabel>{t("game.choose")}</DropdownMenuLabel>
                {member.role === "coach" ? <>
                  <DropdownMenuItem asChild><Link to="/overview">{t("game.lol")}</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/valorant" search={{ section: "overview" }}>{t("game.valorant")}</Link></DropdownMenuItem>
                </> : <>
                  <DropdownMenuItem asChild><Link to="/dashboard">{t("game.lol")}</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/valorant-player">{t("game.valorant")}</Link></DropdownMenuItem>
                </>}
              </DropdownMenuContent>
            </DropdownMenu>}
            {currentItem && <div className="hidden min-w-0 items-center gap-3 border-l border-border pl-4 md:flex"><span className="text-xs text-muted-foreground">{t(member?.role === "coach" ? "nav.coachArea" : "nav.playerArea")}</span><span aria-hidden="true" className="text-muted-foreground">/</span><span className="truncate text-xs font-medium">{t(currentItem.label)}</span></div>}
            <div className="flex-1" />
            {!isValorant && <NotificationCenter />}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button aria-label={t("nav.account", { name })} className="flex min-h-10 shrink-0 items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="size-8 ring-1 ring-border">
                    {avatar && <AvatarImage src={avatar} alt={name} />}
                    <AvatarFallback className="bg-surface font-display text-xs">{initials(name)}</AvatarFallback>
                  </Avatar>
                  <div className="hidden text-left leading-tight sm:block">
                    <div className="max-w-40 truncate text-sm font-medium">{name}</div>
                    {member?.role && <div className="eyebrow text-[10px] text-primary">{t(`role.${member.role}`)}</div>}
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{member?.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="eyebrow">{t("common.language")}</DropdownMenuLabel>
                {LANGUAGES.map((code) => (
                  <DropdownMenuItem key={code} onClick={() => changeLanguage(code)} className={cn(lang === code && "text-primary")}>
                    {t(`lang.${code}`)}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut}>
                  <LogOut />
                  {t("common.signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:px-8 md:py-8">
            <div className="mx-auto w-full max-w-[1600px]"><Outlet /></div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
