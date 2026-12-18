/** VALORANT invitations always return to the team's confirmed production host. */
export function inviteRedirect(game: "lol" | "valorant", requestedRedirect: string): string {
  return game === "valorant"
    ? "https://zilence-team-psi.vercel.app/reset-password"
    : requestedRedirect;
}