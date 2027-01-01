import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const URL = Deno.env.get("SUPABASE_URL")!;
function keyFromEnv(name: string, fallbackName: string) {
  const raw = Deno.env.get(name);
  if (raw) { try { const parsed = JSON.parse(raw); if (parsed.default) return parsed.default as string; } catch { return raw; } }
  return Deno.env.get(fallbackName) ?? "";
}
const SERVICE = keyFromEnv("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const PUBLISHABLE = keyFromEnv("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
const PASSPHRASE = Deno.env.get("ZEROANGLER_ADMIN_PASSPHRASE") ?? "";
const ORIGINS = new Set(["https://jcsorillo.github.io"]);
const enc = new TextEncoder();
const SESSION_MS = 8 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const RETENTION_MS = 24 * 60 * 60 * 1000;

async function boundedFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  const upstream = init.signal;
  const abort = () => controller.abort();
  if (upstream?.aborted) controller.abort();
  else upstream?.addEventListener("abort", abort, { once: true });
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    upstream?.removeEventListener("abort", abort);
  }
}
const db = createClient(URL, SERVICE, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: boundedFetch },
});

function json(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, private",
    "Pragma": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "apikey, content-type, x-admin-session",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  }});
}
function hex(bytes: Uint8Array) { return [...bytes].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function sha(value: string) { return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(value)))); }
function equal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function clientIp(req: Request) {
  return (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim().slice(0, 100);
}
async function login(passphrase: string, req: Request, origin: string) {
  if (enc.encode(PASSPHRASE).length < 20) {
    console.error("zeroangler_admin configuration_error: passphrase_missing_or_too_short");
    return json({ error: "Admin passphrase is not configured. Add the private project secret first." }, 503, origin);
  }
  if (!passphrase || passphrase.length > 256) return json({ error: "Enter your admin passphrase." }, 400, origin);
  const fingerprint = await sha("zeroangler-admin:" + clientIp(req));
  const now = new Date();
  const cutoff = new Date(now.getTime() - WINDOW_MS).toISOString();
  const retentionCutoff = new Date(now.getTime() - RETENTION_MS).toISOString();

  // Prune stale security records on each login attempt so failed attempts do not grow forever.
  const { error: attemptsCleanupError } = await db.from("za_admin_login_attempts").delete().lt("attempted_at", retentionCutoff);
  const { error: sessionsCleanupError } = await db.from("za_admin_sessions").delete().lt("expires_at", now.toISOString());
  if (attemptsCleanupError || sessionsCleanupError) {
    console.error("zeroangler_admin cleanup_error");
    return json({ error: "Authentication service is temporarily unavailable." }, 503, origin);
  }

  const { count, error: countError } = await db.from("za_admin_login_attempts")
    .select("id", { count: "exact", head: true })
    .eq("client_hash", fingerprint).gte("attempted_at", cutoff);
  if (countError) {
    console.error("zeroangler_admin rate_limit_read_error");
    return json({ error: "Authentication service is temporarily unavailable." }, 503, origin);
  }
  if ((count ?? 0) >= MAX_ATTEMPTS) {
    console.warn("zeroangler_admin login_rate_limited");
    return json({ error: "Too many attempts. Wait 15 minutes before trying again." }, 429, origin);
  }
  const { error: attemptError } = await db.from("za_admin_login_attempts").insert({ client_hash: fingerprint });
  if (attemptError) {
    console.error("zeroangler_admin attempt_write_error");
    return json({ error: "Authentication service is temporarily unavailable." }, 503, origin);
  }
  if (!equal(passphrase, PASSPHRASE)) {
    console.warn("zeroangler_admin login_rejected");
    return json({ error: "Incorrect passphrase." }, 401, origin);
  }

  const { error: clearError } = await db.from("za_admin_login_attempts").delete().eq("client_hash", fingerprint);
  if (clearError) {
    console.error("zeroangler_admin attempt_cleanup_error");
    return json({ error: "Authentication service is temporarily unavailable." }, 503, origin);
  }
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha(token);
  const expires = new Date(Date.now() + SESSION_MS).toISOString();
  const { error } = await db.from("za_admin_sessions").insert({ token_hash: tokenHash, expires_at: expires });
  if (error) {
    console.error("zeroangler_admin session_create_error");
    return json({ error: "Could not create a secure admin session." }, 503, origin);
  }
  console.info("zeroangler_admin login_success");
  return json({ ok: true, token, expires_at: expires }, 200, origin);
}
async function verify(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  const tokenHash = await sha(token);
  const now = new Date().toISOString();
  const { data, error } = await db.from("za_admin_sessions")
    .select("token_hash").eq("token_hash", tokenHash).gt("expires_at", now).maybeSingle();
  if (error || !data) return false;
  const { error: updateError } = await db.from("za_admin_sessions").update({ last_used_at: now }).eq("token_hash", tokenHash);
  if (updateError) return false;
  return true;
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (!ORIGINS.has(origin)) return new Response(null, { status: 403 });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "apikey, content-type, x-admin-session",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  }});
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (!SERVICE || !PUBLISHABLE || req.headers.get("apikey") !== PUBLISHABLE) return json({ error: "Unauthorized." }, 401, origin);
  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > 4096) return json({ error: "Request too large." }, 413, origin);
  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (enc.encode(raw).byteLength > 4096) return json({ error: "Request too large." }, 413, origin);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("bad");
    body = parsed;
  } catch {
    return json({ error: "Invalid request." }, 400, origin);
  }
  if (body.action === "login") return await login(typeof body.passphrase === "string" ? body.passphrase : "", req, origin);
  const token = req.headers.get("x-admin-session") ?? "";
  if (body.action === "verify") return await verify(token)
    ? json({ ok: true }, 200, origin)
    : json({ error: "Admin session expired. Enter your passphrase again." }, 401, origin);
  if (body.action === "logout") {
    if (/^[a-f0-9]{64}$/.test(token)) {
      const { error } = await db.from("za_admin_sessions").delete().eq("token_hash", await sha(token));
      if (error) return json({ error: "Could not close the admin session. Try again." }, 503, origin);
    }
    return json({ ok: true }, 200, origin);
  }
  return json({ error: "Unknown action." }, 400, origin);
});
