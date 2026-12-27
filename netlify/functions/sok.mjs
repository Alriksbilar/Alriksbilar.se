// /api/sok – alla kanalens filmer (titel, datum, långfilm/short) till sökrutan (js/sok.js).
// Läser samma sparade filmlista som topplistorna (netlify/lib/kanal.mjs), så inga extra anrop till YouTube.
import { data } from "../lib/kanal.mjs";

const svar = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, max-age=0, must-revalidate",
    "netlify-cdn-cache-control": status === 200 ? "public, durable, s-maxage=3600, stale-while-revalidate=86400" : "no-store"
  }
});

export default async () => {
  try {
    const d = await data();
    const filmer = d.filmer.map(f => ({ id: f.id, titel: f.titel, datum: f.datum, ...(f.shorts ? { s: 1 } : {}) }))
      .sort((a, b) => (b.datum || "").localeCompare(a.datum || ""));
    return svar({ filmer });
  } catch (e) {
    console.error(e);
    return svar({ filmer: [] }, 503);
  }
};

export const config = { path: "/api/sok" };
