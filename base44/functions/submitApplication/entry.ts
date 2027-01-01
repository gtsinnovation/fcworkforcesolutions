import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { serverError } from "../../shared/errors.ts";
import { clientIp, takeWindow } from "../../shared/rateLimit.ts";

// Public job-application endpoint.
//
// The application form used to write the JobApplication record straight from the
// browser, which let an anonymous caller choose its own status ("hired"), point
// applicantUserId at another account, and insert unlimited rows. Creation now
// happens here: the status, the applicant link and the reference code are set by
// the server, and the write itself is throttled.
const IP_WINDOW_LIMIT = 5;
const IP_WINDOW_MS = 60 * 60 * 1000; // 5 applications per address per hour
const SAME_EMAIL_COOLDOWN_MS = 10 * 60 * 1000; // one application per email per 10 min

const hitsByIp = new Map<string, number[]>();
const hitsByEmail = new Map<string, number[]>();

function newLookupCode() {
  return crypto.randomUUID().replace(/-/g, "").toUpperCase().slice(0, 16);
}

export default async function (req) {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));

    const fullName = String(body.fullName || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
    const phone = String(body.phone || "").trim().slice(0, 40);
    const city = String(body.city || "").trim().slice(0, 80);
    const position = String(body.position || "").trim().slice(0, 120);
    const experience = String(body.experience || "").trim().slice(0, 4000);
    const yearsExperience = Number(body.yearsExperience);

    if (!fullName || !phone || !city || !position || !experience) {
      return Response.json({ error: "Please complete all required fields." }, { status: 400 });
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!Number.isFinite(yearsExperience) || yearsExperience < 0 || yearsExperience > 70) {
      return Response.json({ error: "Please enter your years of caregiving experience." }, { status: 400 });
    }

    if (!takeWindow(hitsByEmail, email, 1, SAME_EMAIL_COOLDOWN_MS)) {
      return Response.json(
        { error: "We already received an application for this email address. Please wait a few minutes." },
        { status: 429 }
      );
    }
    const ip = clientIp(req);
    if (ip && !takeWindow(hitsByIp, ip, IP_WINDOW_LIMIT, IP_WINDOW_MS)) {
      return Response.json(
        { error: "Too many applications sent from this connection. Please try again later." },
        { status: 429 }
      );
    }

    const base44 = createClientFromRequest(req);
    // Optional: a signed-in applicant is linked to their account so the
    // application also shows on their status page.
    const user = await base44.auth.me().catch(() => null);

    const lookupCode = newLookupCode();

    const application = await base44.asServiceRole.entities.JobApplication.create({
      fullName,
      email,
      phone,
      city,
      position,
      yearsExperience,
      experience,
      lookupCode,
      applicantUserId: user?.id || "",
      status: "submitted",
    });

    return Response.json({ status: "ok", id: application.id, lookupCode });
  } catch (error) {
    return serverError(error, "We couldn't submit your application. Please try again.");
  }
}