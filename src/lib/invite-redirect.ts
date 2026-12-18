/** Public access links use the team's confirmed production host. */
export const accessOrigin = "https://zilence-team-psi.vercel.app";

export function accessUrl(path: "/auth" | "/reset-password"): string {
  return `${accessOrigin}${path}`;
}

export function inviteRedirect(_game: "lol" | "valorant", _requestedRedirect: string): string {
  return accessUrl("/reset-password");
}

/** Begin OAuth on its destination host so PKCE state stays on the same origin. */
export function googleStartDestination(currentOrigin: string): string | null {
  return currentOrigin === accessOrigin ? null : accessUrl("/auth");
}