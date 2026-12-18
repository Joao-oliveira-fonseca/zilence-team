import { describe, expect, it } from "vitest";
import { accessUrl, googleStartDestination, inviteRedirect } from "@/lib/invite-redirect";

describe("Invitation destinations", () => {
  it("sends VALORANT invitations to Vercel regardless of the sending host", () => {
    for (const origin of ["https://zilence-team.lovable.app", "http://localhost:8080", "https://other.example"]) {
      expect(inviteRedirect("valorant", `${origin}/reset-password`)).toBe(
        "https://zilence-team-psi.vercel.app/reset-password",
      );
    }
  });

  it("also sends LoL invitations to Vercel", () => {
    const redirect = "https://zilence-team.lovable.app/reset-password";
    expect(inviteRedirect("lol", redirect)).toBe("https://zilence-team-psi.vercel.app/reset-password");
  });

  it("sends password recovery and confirmation links to public Vercel pages", () => {
    expect(accessUrl("/reset-password")).toBe("https://zilence-team-psi.vercel.app/reset-password");
    expect(accessUrl("/auth")).toBe("https://zilence-team-psi.vercel.app/auth");
  });

  it("opens Vercel before starting Google OAuth from another host", () => {
    expect(googleStartDestination("https://zilence-team.lovable.app")).toBe("https://zilence-team-psi.vercel.app/auth");
    expect(googleStartDestination("https://zilence-team-psi.vercel.app")).toBeNull();
  });
});