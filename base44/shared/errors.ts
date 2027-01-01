// One place that turns a thrown error into a caller-safe response.
//
// Callers are often anonymous visitors, so they only ever get a fixed, generic
// message: no exception text, no SDK response payload, no internal identifiers.
// The real error is written to the function log so operators can still diagnose it.
const GENERIC_MESSAGE = "Something went wrong, please try again.";

export function serverError(error, message = GENERIC_MESSAGE) {
  console.error("[backend error]", error?.stack || error?.message || String(error));

  // A rate limit is the caller's cue to retry, so it keeps its own status.
  if (error?.status === 429) {
    const { headers } = error.originalError?.response ?? error.response ?? error;
    return Response.json(
      { error: "Too many requests, please try again shortly." },
      { status: 429, headers: { "Retry-After": headers?.get?.("retry-after") ?? "60" } }
    );
  }

  return Response.json({ error: message }, { status: 500 });
}