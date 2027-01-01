import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { serverError } from "../../shared/errors.ts";

// Ceilings the caller cannot influence: one visitor address cannot write more
// than IP_WINDOW_LIMIT views per window, and the whole site cannot write more
// than GLOBAL_WINDOW_LIMIT per window, whatever sessionId is sent.
const IP_WINDOW_LIMIT = 40;
const IP_WINDOW_MS = 10 * 60 * 1000;
const GLOBAL_WINDOW_LIMIT = 1000;
const GLOBAL_WINDOW_MS = 10 * 60 * 1000;

const hitsByIp = new Map<string, number[]>();

function clientIp(req) {
  const header = (name: string) => (req.headers?.get?.(name) || "").trim();
  const forwarded = header("x-forwarded-for").split(",")[0].trim();
  return header("cf-connecting-ip") || forwarded || header("x-real-ip") || "";
}

// Returns true when this address is over its limit.
function overIpLimit(ip: string) {
  if (!ip) return false;
  const now = Date.now();
  for (const [key, times] of hitsByIp) {
    const kept = times.filter((t) => now - t < IP_WINDOW_MS);
    if (kept.length) hitsByIp.set(key, kept);
    else hitsByIp.delete(key);
  }
  const recent = hitsByIp.get(ip) || [];
  if (recent.length >= IP_WINDOW_LIMIT) return true;
  recent.push(now);
  hitsByIp.set(ip, recent);
  return false;
}

export default async function(req) {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }
    const body = await req.json().catch(() => ({}));
    const base44 = createClientFromRequest(req);

    // In-app traffic is not audience traffic: signed-in staff, caregivers,
    // families and the editor preview are ignored.
    try {
      const viewer = await base44.auth.me();
      if (viewer?.id) return Response.json({ status: "skipped", reason: "in_app" });
    } catch {
      // no session — an outside visitor
    }

    const path = String(body.path || "/").slice(0, 200);
    const page = String(body.page || "Page").slice(0, 100);
    const referrer = String(body.referrer || "").slice(0, 500);
    const userAgent = String(body.userAgent || "").slice(0, 500);
    const sessionId = String(body.sessionId || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
    const locale = String(body.locale || "").slice(0, 20);
    // Which app or browser the visitor used (Facebook, Instagram, Chrome, …)
    const originApp = String(body.originApp || "").replace(/[^A-Za-z0-9 .&+-]/g, "").trim().slice(0, 40);

    // Country / region / city of origin from the platform's edge geolocation headers
    const header = (name: string) => (req.headers?.get?.(name) || "").trim();
    const pick = (...names: string[]) => {
      for (const name of names) {
        const value = header(name);
        if (value) return value.slice(0, 80);
      }
      return "";
    };

    let country = pick("cf-ipcountry", "x-vercel-ip-country", "x-country-code", "x-geo-country", "x-appengine-country");
    const region = pick("cf-region", "x-vercel-ip-country-region", "x-geo-region");
    const city = pick("cf-ipcity", "x-vercel-ip-city", "x-geo-city");

    // "XX" / "T1" are Cloudflare's unknown and Tor markers
    if (country === "XX" || country === "T1") country = "";

    // Fall back to the browser locale region (e.g. "en-US" -> "US")
    if (!country && locale.includes("-")) {
      const regionCode = locale.split("-")[1] || "";
      if (/^[A-Za-z]{2}$/.test(regionCode)) country = regionCode.toUpperCase();
    }

    // Throttle by requestor address first: rotating sessionId cannot escape it.
    if (overIpLimit(clientIp(req))) {
      return Response.json({ error: "Too many requests" }, { status: 429 });
    }

    // Site-wide write ceiling, counted from stored rows rather than from
    // anything the caller sends.
    try {
      const windowStart = new Date(Date.now() - GLOBAL_WINDOW_MS).toISOString();
      const recentWrites = await base44.asServiceRole.entities.Visit.count({ created_date: { $gt: windowStart } });
      if (recentWrites >= GLOBAL_WINDOW_LIMIT) {
        return Response.json({ error: "Too many requests" }, { status: 429 });
      }
    } catch {
      // A failed count must never block a real visit.
    }

    // Throttle: ignore a repeat view of the same page from the same session
    // within 5 minutes, so refreshes and bots cannot flood the table.
    if (sessionId) {
      try {
        const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();
        const recent = await base44.asServiceRole.entities.Visit.filter({
          sessionId,
          path,
          created_date: { $gt: since }
        });
        const matches = Array.isArray(recent) ? recent : recent?.items || [];
        if (matches.length > 0) {
          return Response.json({ status: "skipped" });
        }
      } catch {
        // A failed lookup must never block a real visit.
      }
    }

    await base44.asServiceRole.entities.Visit.create({
      path,
      page,
      referrer,
      userAgent,
      originApp,
      sessionId,
      locale,
      country,
      region,
      city
    });

    return Response.json({ status: "ok" });
  } catch (error) {
    return serverError(error);
  }
}