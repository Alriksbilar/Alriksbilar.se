// /api/klick?till=<id> – räknar klick på sponsorlänkar i Plånboken och skickar besökaren vidare.
// Bara sponsorer som finns i planboken.json går att länka till (ingen öppen vidarebefordran).
// Klicken sparas per sponsor och månad i Netlify Blobs (butiken "klick").
// Statistik: /api/klick?visa=1&nyckel=<KLICK_NYCKEL> (miljövariabel i Netlify). Utan nyckel visas ingen statistik.
import { getStore } from "@netlify/blobs";

const RAW = "https://raw.githubusercontent.com/Alriksbilar/alriksbilar.se/main/planboken.json";

async function sponsorer(req) {
  let data;
  try {
    const r = await fetch(RAW, { headers: { "cache-control": "no-cache" } });
    if (!r.ok) throw new Error();
    data = await r.json();
  } catch {
    data = await (await fetch(new URL("/planboken.json", req.url))).json();
  }
  return [data.huvudsponsor, ...(data.amnesrutor || [])].filter(s => s && s.id && /^https:\/\//.test(s.url || ""));
}

export default async (req) => {
  const u = new URL(req.url);
  const butik = getStore({ name: "klick", consistency: "strong" });

  if (u.searchParams.get("visa")) {
    const nyckel = process.env.KLICK_NYCKEL;
    if (!nyckel || u.searchParams.get("nyckel") !== nyckel) return new Response("ingen åtkomst", { status: 403 });
    const { blobs } = await butik.list();
    const ut = {};
    for (const b of blobs) ut[b.key] = Number(await butik.get(b.key)) || 0;
    return Response.json(ut, { headers: { "cache-control": "no-store" } });
  }

  const id = u.searchParams.get("till") || "";
  const s = (await sponsorer(req)).find(x => x.id === id);
  if (!s) return Response.redirect(new URL("/planboken/", req.url), 302);
  const manad = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }).slice(0, 7);
  const nyckel = `${s.id}/${manad}`;
  try { await butik.set(nyckel, String((Number(await butik.get(nyckel)) || 0) + 1)); } catch {}
  return new Response(null, { status: 302, headers: { location: s.url, "cache-control": "no-store" } });
};

export const config = { path: "/api/klick" };
