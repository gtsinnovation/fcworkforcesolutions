// Shared throttling helpers for the app's public endpoints.
//
// Both the contact form and the job-application form are open to anonymous
// visitors and cost the owner real resources, so they count requests the same
// way: a sliding window keyed on something the caller cannot choose freely.

// The visitor's address, from the platform's edge headers.
export function clientIp(req) {
  const header = (name: string) => (req.headers?.get?.(name) || "").trim();
  const forwarded = header("x-forwarded-for").split(",")[0].trim();
  return header("cf-connecting-ip") || forwarded || header("x-real-ip") || "";
}

// Sliding-window counter: returns false when this key is over its limit.
export function takeWindow(
  store: Map<string, number[]>,
  key: string,
  limit: number,
  windowMs: number
) {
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