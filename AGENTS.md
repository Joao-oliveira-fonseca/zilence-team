<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (ZILENCE)

- Google OAuth calls `supabase.auth.signInWithOAuth` directly in `src/lib/google-auth.ts` (no Lovable broker), redirecting to `${origin}/auth`; the /auth listener picks up the session. Why: the broker rejected the Vercel redirect_uri; each host must be in Auth Redirect URLs.

- Roles live in `public.user_roles` (`coach` | `player`); RLS uses `is_coach()` / `my_player_id()` security-definer helpers. Why: UI hiding is not security; every table must enforce role and visibility in RLS.
- The first account becomes coach via the `handle_new_user` trigger; players join through `invitePlayer` (server fn, service role used only after the caller's coach check). Why: no self-promotion path exists from the browser.
- Pending-account rejection uses an authenticated server function in the invitation module; authorize the coach and recheck roles and player links before Auth deletion. Why: approved team members must never be deleted through pending-account controls.
- Shared content carries a `visibility_level` (`private` default, `player`, `team`); coach notes never get one. Why: sharing is managed centrally in Visibility Control.
- All UI text goes through `src/i18n` (`pt` is the source dictionary, `es` must mirror every key; a test enforces it). Why: per-user language saved on `profiles.language`.
- Few main areas: coach routes under `src/routes/_authenticated/_coach/`, player routes under `_player/`, each gated by a role check in its pathless layout. Sub-features go in tabs, dialogs and sheets, not new routes. Why: the spec forbids one page per feature.
- VALORANT data lives in Lovable Cloud in separate `valorant_*` tables (players, evaluations, agent pool, events, coach notes), never in LoL tables; coach writes, players read own/shared rows via `my_valorant_player_id()`. Why: one official database shared by Preview and Vercel, with LoL kept intact.
- VALORANT agent metadata is a bundled public catalog with real icons in public/assets/valorant; do not use internal asset pointers for these images. Why: the same static images must work on independent Vercel deployments.

- VALORANT screens load typed RLS-protected queries through the coach route loader and refresh the `valorant` query namespace after mutations; sharing changes stay in Visibility Control and notes remain coach-only. Why: saved data must read back consistently without touching LoL queries or privileged credentials.
- Tactical board map images (LoL Data Dragon, VALORANT minimaps) are static files in public/assets/maps. Why: same reason as agent icons — must work on Vercel deployments.
- Team compositions for both games live in one coach-only `team_compositions` table keyed by `game`; picks are a jsonb list of {slot,id,name}. Why: same shape for LoL and VALORANT, strategy stays private to coaches.
- VALORANT tactical boards are coach-only rows in `valorant_tactical_boards` (document jsonb validated by `board-model.ts`); VALORANT identity is the single-row `valorant_team_settings`. Why: strategies stay private and LoL identity stays untouched.
- `invitePlayer` takes a `game` field and links the account to `players` or `valorant_players`; VALORANT players use `/valorant-player` with the same 4 player sections. Why: one invitation flow for both games, separate player areas.

- `api/` is a standalone Node/Express service for Render; never import it into the frontend or replace existing Auth/Cloud access with it. Why: MongoDB connectivity is additive and independently deployed.
