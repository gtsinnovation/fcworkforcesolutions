import { base44 } from "@/api/base44Client";

// Never confuse an invitation reference with the platform's access_token.
// Keep it in the registration URL, including OAuth and login return URLs, so
// it survives verification and refreshes without storing credentials.
export function captureRegistrationInvite() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("invite_token") || params.get("invitation_token") || params.get("inviteToken");
  return token ? { token, email: (params.get("email") || "").trim().toLowerCase() } : null;
}

export function registrationResumePath(invitation, returnTo) {
  const params = new URLSearchParams({ complete_registration: "1" });
  if (invitation) {
    params.set("invite_token", invitation.token);
    if (invitation.email) params.set("email", invitation.email);
  }
  if (returnTo !== "/") params.set("returnTo", returnTo);
  return `/register?${params.toString()}`;
}

export async function completeRegistration(invitation, returnTo) {
  const { data } = await base44.functions.invoke("assignInvitedRole", { inviteToken: invitation?.token || "" });
  if (data?.error) throw new Error(data.error);
  if (data?.status === "invite_token_required") {
    throw new Error("Open the complete link in your latest invitation email to activate your access.");
  }
  if (!["upgraded", "already_assigned", "no_pending_invite"].includes(data?.status)) {
    throw new Error("Your access could not be activated. Please try again.");
  }
  const home = { admin: "/admin", org_manager: "/admin", staff: "/admin", caregiver: "/caregiver", onboarding: "/caregiver", client: "/portal" };
  // New caregivers answer the assessment before their dashboard opens.
  if (["user", "caregiver", "onboarding"].includes(data.role)) return "/onboarding-assessment";
  return returnTo !== "/" ? returnTo : home[data.role] || "/";
}