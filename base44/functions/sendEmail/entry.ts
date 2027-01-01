import { sendOrgNotification, emailShell } from "../../shared/resend.ts";
import { serverError } from "../../shared/errors.ts";

// Every contact message costs a real paid email, and this endpoint is open to
// anonymous visitors, so it is rate limited before anything is sent: at most one
// contact email every few minutes site-wide, one message per address per 5
// minutes, and per-address and site-wide hourly ceilings. The caller cannot
// influence any of these limits.
const GLOBAL_COOLDOWN_MS = 3 * 60 * 1000; // one contact email every 3 minutes, site-wide
const SAME_EMAIL_COOLDOWN_MS = 5 * 60 * 1000; // one message per address per 5 min
const IP_WINDOW_LIMIT = 5;
const IP_WINDOW_MS = 60 * 60 * 1000; // 5 messages per address per hour
const GLOBAL_WINDOW_LIMIT = 60;
const GLOBAL_WINDOW_MS = 60 * 60 * 1000; // 60 messages site-wide per hour

const hitsByIp = new Map<string, number[]>();
const hitsByEmail = new Map<string, number[]>();
let globalHits: number[] = [];
let lastGlobalSendAt = 0;

function secondsUntilGlobalSend() {
  const waitMs = lastGlobalSendAt + GLOBAL_COOLDOWN_MS - Date.now();
  return Math.max(0, Math.ceil(waitMs / 1000));
}

function clientIp(req) {
  const header = (name: string) => (req.headers?.get?.(name) || "").trim();
  const forwarded = header("x-forwarded-for").split(",")[0].trim();
  return header("cf-connecting-ip") || forwarded || header("x-real-ip") || "";
}

// Sliding-window counter: returns false when this key is over its limit.
function take(store: Map<string, number[]>, key: string, limit: number, windowMs: number) {
  const now = Date.now();
  for (const [entryKey, times] of store) {
    const kept = times.filter((t) => now - t < windowMs);
    if (kept.length) store.set(entryKey, kept);
    else store.delete(entryKey);
  }
  const recent = store.get(key) || [];
  if (recent.length >= limit) return false;
  recent.push(now);
  store.set(key, recent);
  return true;
}

function takeGlobal(limit: number, windowMs: number) {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < windowMs);
  if (globalHits.length >= limit) return false;
  globalHits.push(now);
  return true;
}

// Public contact-form endpoint.
//
// SECURITY: this function never accepts a recipient, subject or raw HTML from the
// caller. It only forwards a validated contact message to the office inbox, so it
// cannot be used as an open mail relay, and every visitor-supplied value is
// HTML-escaped in the shared shell.
export default async function (req) {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));

    if (body.type !== "contact") {
      return Response.json({ error: "Unsupported request type." }, { status: 400 });
    }

    const name = String(body.name || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
    const message = String(body.message || "").trim().slice(0, 4000);

    if (!name || !message) {
      return Response.json({ error: "Please include your name and a message." }, { status: 400 });
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    // Throttle before any billable send happens.
    const globalWait = secondsUntilGlobalSend();
    if (globalWait > 0) {
      return Response.json(
        {
          error: "A message was just sent. Please wait a few minutes before sending another.",
          retryAfterSeconds: globalWait,
        },
        { status: 429 }
      );
    }
    if (!take(hitsByEmail, email, 1, SAME_EMAIL_COOLDOWN_MS)) {
      return Response.json(
        { error: "We just received a message from this email address. Please wait a few minutes before sending another." },
        { status: 429 }
      );
    }
    const ip = clientIp(req);
    if (ip && !take(hitsByIp, ip, IP_WINDOW_LIMIT, IP_WINDOW_MS)) {
      return Response.json(
        { error: "Too many messages sent from this connection. Please try again later." },
        { status: 429 }
      );
    }
    if (!takeGlobal(GLOBAL_WINDOW_LIMIT, GLOBAL_WINDOW_MS)) {
      return Response.json(
        { error: "Our contact form is busy right now. Please try again in a little while or call us directly." },
        { status: 429 }
      );
    }

    lastGlobalSendAt = Date.now();

    await sendOrgNotification({
      subject: `New contact message — ${name}`,
      replyTo: email,
      html: emailShell("New Contact Form Message", [["Name", name], ["Email", email]], message),
      text: `New contact message\n\nName: ${name}\nEmail: ${email}\n\n${message}`,
    });

    return Response.json({ success: true });
  } catch (error) {
    return serverError(error, "We couldn't send your message. Please try again.");
  }
}