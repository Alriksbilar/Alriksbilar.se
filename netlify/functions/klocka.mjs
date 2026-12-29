// /api/klocka – när klockan för tidsstyrda artiklar senast gick och vad den gjorde. Visar aldrig build hookens adress.
import { getStore } from "@netlify/blobs";
export default async () => new Response(JSON.stringify({
  hookFinns: /^https:\/\/api\.netlify\.com\/build_hooks\/\w+$/.test((process.env.NETLIFY_BUILD_HOOK || "").trim()),
  senast: await getStore({ name: "klocka", consistency: "strong" }).get("lage", { type: "json" }),
}), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const config = { path: "/api/klocka" };
