import { apiFetch } from "@/lib/api";

// The browser's way to the Rust API: same origin, so no CORS, and any token
// stays on the server. Reads only, and only the paths the pages use.
const ALLOWED = new Set(["screen", "stocks", "metrics", "presets", "market", "indices"]);

export async function GET(request: Request, ctx: RouteContext<"/api/vr/[...path]">) {
  const { path } = await ctx.params;
  if (!ALLOWED.has(path[0])) return Response.json({ error: { message: "not found" } }, { status: 404 });

  const params = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const res = await apiFetch("/" + path.map(encodeURIComponent).join("/"), params);
    return new Response(res.body, {
      status: res.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, max-age=30" },
    });
  } catch {
    return Response.json({ error: { message: "The research server is offline." } }, { status: 503 });
  }
}
