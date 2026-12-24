// Runs only for /api/*. Every other address is a file in dist/, with headers from dist/_headers.
import { join, leave } from "./wishlist.mjs";

const ROUTES = { "/api/wishlist": join, "/api/leave": leave };

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url), route = Object.hasOwn(ROUTES, pathname) ? ROUTES[pathname] : null;
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!route) return Response.json({ ok: false, error: "missing" }, { status: 404, headers: { "Cache-Control": "no-store" } });
    return route(request, env);
  },
};
