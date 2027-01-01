import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { serverError } from "../../shared/errors.ts";
import { INVITE_TOKEN_PATTERN, invitationError } from "../../shared/invitations.ts";

export default async function (req) {
  try {
    if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => e.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const token = typeof body.inviteToken === "string" ? body.inviteToken.trim() : "";
    if ((body.inviteToken !== undefined && typeof body.inviteToken !== "string") || (token && !INVITE_TOKEN_PATTERN.test(token))) {
      return Response.json({ error: "Invalid invitation link. Please open your latest invitation email." }, { status: 400 });
    }
    const email = String(user.email || "").trim().toLowerCase();
    if (!email) return Response.json({ error: "No email on user" }, { status: 400 });
    if (!token && user.role && user.role !== "user") {
      return Response.json({ status: "already_assigned", role: user.role });
    }

    // Only the authenticated, verified email can redeem this reference. Neither
    // the URL's email nor a caller-supplied role is trusted for access grants.
    const query = token ? { email, inviteToken: token } : { email };
    const { items } = await base44.asServiceRole.entities.PendingInvite.filter(query, { sort: "-created_date", limit: 1 });
    const invite = items[0];
    if (!invite) {
      if (token) return Response.json({ error: "This invitation is invalid, has already been used, or belongs to a different email. Sign in with the invited email or request a new invitation." }, { status: 400 });
      return Response.json({ status: "no_pending_invite", role: user.role || "user" });
    }
    // Keep earlier email-only invitations working, but never allow an email-only
    // lookup to bypass the token on newly issued invitations.
    if (invite.inviteToken && !token) {
      return Response.json({ status: "invite_token_required", role: user.role || "user" });
    }
    const problem = invitationError(invite, token);
    if (problem) return Response.json({ error: problem }, { status: 400 });

    const allowed = ["admin", "org_manager", "staff", "caregiver", "onboarding", "client", "user"];
    if (!allowed.includes(invite.intendedRole)) return Response.json({ error: "Invalid invited role" }, { status: 400 });
    const alreadyAssigned = Boolean(user.role && user.role !== "user");
    const role = alreadyAssigned ? user.role : invite.intendedRole;
    if (!alreadyAssigned) await base44.asServiceRole.entities.User.update(user.id, { role });
    await base44.asServiceRole.entities.PendingInvite.delete(invite.id).catch((e) => e.status === 404 ? null : Promise.reject(e));
    return Response.json({ status: alreadyAssigned ? "already_assigned" : "upgraded", role });
  } catch (error) {
    return serverError(error);
  }
}