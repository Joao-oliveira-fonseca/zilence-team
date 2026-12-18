import { describe, expect, it } from "vitest";
import { inviteRedirect } from "@/lib/invite-redirect";

describe("Invitation destinations", () => {
  it("sends VALORANT invitations to Vercel regardless of the sending host", () => {
    for (const origin of ["https://zilence-team.lovable.app", "http://localhost:8080", "https://other.example"]) {
      expect(inviteRedirect("valorant", `${origin}/reset-password`)).toBe(
        "https://zilence-team-psi.vercel.app/reset-password",
      );
    }
  });

  it("preserves the existing LoL invitation destination", () => {
    const redirect = "https://zilence-team.lovable.app/reset-password";
    expect(inviteRedirect("lol", redirect)).toBe(redirect);
  });
});