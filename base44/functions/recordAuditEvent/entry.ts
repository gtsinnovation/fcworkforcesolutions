import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { recordAudit } from "../../shared/audit.ts";
import { serverError } from "../../shared/errors.ts";

// Records a staff action taken from the dashboard (role changes, hiring
// decisions and the like) so the Audit Log shows who did what.
// Leadership may record any action. Staff may only record the few caregiver
// actions they actually perform, and the wording is composed here from fixed
// parts so a staff account cannot write invented narratives into the trail.
const LEADERSHIP_ROLES = ["admin", "org_manager"];

const STAFF_ACTIONS = {
  "caregiver.status_changed": "Caregiver status changed",
};

const HIRING_STATUSES = {
  pending: "Pending",
  screening: "Screening",
  approved: "Approved",
  rejected: "Rejected",
};

// Names are free text, so keep them plain and short.
function plainText(value) {
  return String(value || "")
    .replace(/[^\p{L}\p{N} .'()\-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export default async function (req) {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isLeadership = LEADERSHIP_ROLES.includes(user.role);
    const isStaff = user.role === "staff";
    if (!isLeadership && !isStaff) {
      return Response.json({ error: "You do not have permission to record activity." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "").trim().slice(0, 60);
    if (!action) {
      return Response.json({ error: "An action is required." }, { status: 400 });
    }

    let description;
    if (isLeadership) {
      description = String(body.description || "").trim().slice(0, 500);
      if (!description) {
        return Response.json({ error: "An action and description are required." }, { status: 400 });
      }
    } else {
      // Staff: only a known caregiver action, with the text built from a fixed
      // label plus a sanitized name and status.
      if (!STAFF_ACTIONS[action]) {
        return Response.json({ error: "You do not have permission to record that activity." }, { status: 403 });
      }
      const status = HIRING_STATUSES[String(body.status || "").trim()];
      if (!status) {
        return Response.json({ error: "A valid status is required." }, { status: 400 });
      }
      const subject = plainText(body.subject) || "Caregiver";
      description = `${subject} set to ${status}${body.active === true ? " (active)" : ""}`;
    }

    const stored = await recordAudit(base44, user, { action, description });
    return Response.json({ status: stored ? "ok" : "not_recorded" });
  } catch (error) {
    return serverError(error);
  }
}