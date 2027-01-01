import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGINS = new Set(["https://jcsorillo.github.io"]);
function reply(origin: string, status: number, message: string) {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Vary": "Origin",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-zeroangler-consent",
      "Access-Control-Allow-Methods": "POST, OPTIONS"
    }
  });
}
Deno.serve((req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (!ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-zeroangler-consent",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  }});
  return reply(origin, 410, "AI fish scanning has been disabled in the free-only ZeroAngler release. Enter the species manually or save it as Unknown.");
});
