import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { inviteRedirect } from "@/lib/invite-redirect";

const inviteSchema = z.object({
  game: z.enum(["lol", "valorant"]).default("lol"),
  playerId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email().max(255),
  redirectTo: z.string().url().max(500),
});

/** Coach-only: email an invite to a player and link the new account to the player record. */
export const invitePlayer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inviteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isCoach, error: roleError } = await context.supabase.rpc("is_coach", {
      _user_id: context.userId,
    });
    if (roleError || !isCoach) throw new Error("forbidden");

    const table = data.game === "valorant" ? "valorant_players" : "players";

    // Reads through the coach's own session, so RLS confirms access to this player.
    const { data: player, error: playerError } = await context.supabase
      .from(table)
      .select("id, nickname, user_id")
      .eq("id", data.playerId)
      .maybeSingle();
    if (playerError || !player) throw new Error("player_not_found");
    if (player.user_id) throw new Error("already_linked");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let userId: string | null = null;
    let existing = false;
    const { data: invited, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: inviteRedirect(data.game, data.redirectTo),
      data: { display_name: player.nickname },
    });

    if (invited?.user) {
      userId = invited.user.id;
    } else {
      // The address may already have an account (e.g. signed in with Google before).
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .ilike("email", data.email)
        .maybeSingle();
      if (!profile) {
        console.error("Invite failed", inviteError?.status, inviteError?.message);
        throw new Error(inviteError?.message ?? "invite_failed");
      }
      userId = profile.id;
      existing = true;
    }

    const { data: coachRole, error: coachError } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "coach")
      .maybeSingle();
    if (coachError) throw new Error("membership_read_failed");
    if (coachRole) throw new Error("account_is_coach");

    const { data: otherLink, error: otherError } = await supabaseAdmin
      .from(table)
      .select("id")
      .eq("user_id", userId)
      .neq("id", player.id)
      .maybeSingle();
    if (otherError) throw new Error("membership_read_failed");
    if (otherLink) throw new Error("account_already_linked");

    const { error: linkError } = await supabaseAdmin.from(table).update({ user_id: userId }).eq("id", player.id).is("user_id", null).select("id").single();
    if (linkError) throw new Error(linkError.message);
    const { error: roleInsertError } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: userId, role: "player" }, { onConflict: "user_id,role", ignoreDuplicates: true });
    if (roleInsertError) throw new Error(roleInsertError.message);

    return { existing };
  });

/** Coach-only: reject a pending account without touching approved team members. */
export const rejectPendingAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isCoach, error: roleError } = await context.supabase.rpc("is_coach", {
      _user_id: context.userId,
    });
    if (roleError || !isCoach || data.userId === context.userId) throw new Error("forbidden");

    const { data: pending, error: pendingError } = await context.supabase.rpc("pending_accounts");
    if (pendingError) throw new Error("pending_read_failed");
    const account = pending?.find((item) => item.id === data.userId);
    if (!account) throw new Error("account_not_pending");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Recheck current membership before the destructive operation, not just UI state.
    const [roles, players, valorantPlayers] = await Promise.all([
      supabaseAdmin.from("user_roles").select("id").eq("user_id", data.userId).limit(1),
      supabaseAdmin.from("players").select("id").eq("user_id", data.userId).limit(1),
      supabaseAdmin.from("valorant_players").select("id").eq("user_id", data.userId).limit(1),
    ]);
    if (roles.error || players.error || valorantPlayers.error) throw new Error("membership_read_failed");
    if (roles.data.length || players.data.length || valorantPlayers.data.length) throw new Error("account_not_pending");

    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error("account_delete_failed");

    const { data: actor } = await context.supabase.from("profiles")
      .select("display_name, email").eq("id", context.userId).maybeSingle();
    const { error: auditError } = await context.supabase.from("audit_log").insert({
      actor_id: context.userId,
      actor_name: actor?.display_name ?? actor?.email ?? "—",
      action: "account.rejected",
      entity_type: "user",
      entity_id: account.id,
      entity_label: account.display_name ?? account.email,
      details: { account: account.email ?? "—" },
    });
    if (auditError) console.warn("audit_log insert failed:", auditError.message);
    return { deleted: true };
  });
