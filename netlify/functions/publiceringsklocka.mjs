// Klockan för tidsstyrda artiklar. Var tionde minut: har en artikel i artiklar.json passerat sin "publiceras"-tid
// men inte finns på sajten, startas en ny publicering via Netlifys build hook. Annars händer ingenting, så att det inte kostar krediter.
// Kräver miljövariabeln NETLIFY_BUILD_HOOK. Senaste läget visas på /api/klocka.
import { getStore } from "@netlify/blobs";
import { svenskTid } from "../lib/tid.mjs";

const RAW = "https://raw.githubusercontent.com/Alriksbilar/alriksbilar.se/main/artiklar.json";
const SAJT = "https://alriksbilar.se/artiklar.json";
const VANTA = 20 * 60e3, FORSOK = 3;
const las = async url => { const r = await fetch(`${url}?t=${Date.now()}`, { headers: { "cache-control": "no-cache" } }); if (!r.ok) throw new Error(`${url} svarade ${r.status}`); return (await r.json()).artiklar || []; };

export async function kolla(nu, lager, hook) {
  const lage = { tid: new Date(nu).toISOString(), hook: /^https:\/\/api\.netlify\.com\/build_hooks\/\w+$/.test(hook) };
  try {
    const [alla, ute] = await Promise.all([las(RAW), las(SAJT)]), finns = new Set(ute.map(a => a.slug));
    const saknas = alla.filter(a => a.publiceras && svenskTid(a.publiceras) <= nu && !finns.has(a.slug)).map(a => a.slug).sort();
    lage.saknas = saknas; lage.besked = "Inget nytt att publicera.";
    if (saknas.length) {
      const nyckel = saknas.join(","), forra = await lager.get("start", { type: "json" }), samma = forra?.nyckel === nyckel ? forra : { antal: 0, tid: 0 };
      if (!lage.hook) lage.besked = "NETLIFY_BUILD_HOOK saknas eller är fel.";
      else if (samma.antal >= FORSOK) lage.besked = `Startad ${FORSOK} gånger utan att artikeln kom ut. Kolla publiceringen i Netlify.`;
      else if (nu - samma.tid < VANTA) lage.besked = "Publicering är startad, väntar på att den blir klar.";
      else {
        await lager.setJSON("start", { nyckel, antal: samma.antal + 1, tid: nu });
        const r = await fetch(`${hook}?trigger_title=${encodeURIComponent("Klockan: " + saknas.join(", "))}`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
        lage.besked = r.ok ? "Startade en publicering." : `Netlify svarade ${r.status}.`;
      }
    }
  } catch (e) { lage.besked = "Kunde inte kolla: " + e.message; }
  await lager.setJSON("lage", lage);
  console.log(JSON.stringify(lage));
  return lage;
}
export default async () => { await kolla(Date.now(), getStore({ name: "klocka", consistency: "strong" }), (process.env.NETLIFY_BUILD_HOOK || "").trim()); };
export const config = { schedule: "2,12,22,32,42,52 * * * *" };
