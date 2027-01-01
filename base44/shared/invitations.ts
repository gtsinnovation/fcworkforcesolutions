export const INVITE_TOKEN_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

// Invitation metadata only. Account creation, verification and sessions remain
// entirely with Base44 authentication.
export function createRegistrationInvitation(email) {
  const inviteToken = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const url = new URL("/register", "https://familycareworkforce.com");
  url.searchParams.set("invite_token", inviteToken);
  url.searchParams.set("email", email);
  return { inviteToken, expiresAt, registerUrl: url.href };
}

export function invitationError(invite, token) {
  if (invite.inviteToken && invite.inviteToken !== token) {
    return "Open the complete link in your latest invitation email to activate your access.";
  }
  if (invite.expiresAt && (!Number.isFinite(Date.parse(invite.expiresAt)) || Date.parse(invite.expiresAt) <= Date.now())) {
    return "This invitation has expired. Please request a new invitation.";
  }
  return null;
}