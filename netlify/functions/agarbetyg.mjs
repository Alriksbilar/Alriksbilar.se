// /api/agarbetyg – Ägarbetyget. GET: bilar, frågor och statistik. POST: spara eller uppdatera ett svar. DELETE: ta bort sitt eget svar.
// Id:t är slumpat, sparas i läsarens webbläsare och fungerar som nyckel till det egna svaret.
import { createHash, randomUUID } from "node:crypto";
import { BILAR, OMRADEN, FEL, ANVANDNING, VARFOR, DRIVMEDEL, MIN_SNITT, MIN_PROCENT, ANKA_MINST } from "../lib/bilar.mjs";
import { granska, statistik, arAnka } from "../lib/agarbetyg.mjs";
import { lager, allaSvar } from "../lib/agarlager.mjs";

const PER_DYGN = 5; // nya svar per dygn från samma uppkoppling och webbläsare
const json = (d, status = 200, cache) => new Response(JSON.stringify(d), { status, headers: {
  "content-type": "application/json; charset=utf-8", "cache-control": cache ? "public, max-age=0, must-revalidate" : "no-store",
  ...(cache ? { "netlify-cdn-cache-control": "public, durable, s-maxage=600, stale-while-revalidate=3600" } : {}) } });
const okId = id => typeof id === "string" && /^[0-9a-f-]{36}$/.test(id);
const okModell = m => m === "annan" || BILAR.some(b => b.id === m);

// Ip-adressen sparas aldrig. Den kodas ihop med ett slumptal som byts varje dygn och sedan raderas (agarbetyg-dagligen).
async function forManga(l, req, context) {
  const dag = new Date().toISOString().slice(0, 10), nyckel = `salt/${dag}`;
  let salt = await l.get(nyckel);
  if (!salt) { salt = randomUUID(); await l.set(nyckel, salt); }
  const kod = createHash("sha256").update([salt, context.ip, req.headers.get("user-agent")].join("|")).digest("hex").slice(0, 24);
  const { blobs } = await l.list({ prefix: `skydd/${dag}/${kod}/` });
  if (blobs.length >= PER_DYGN) return true;
  await l.set(`skydd/${dag}/${kod}/${randomUUID()}`, "1");
  return false;
}

export default async (req, context) => {
  const l = lager();
  try {
    if (req.method === "GET") return json({
      bilar: BILAR.map(({ alias, ...b }) => b), omraden: OMRADEN, fel: FEL, anvandning: ANVANDNING, varfor: VARFOR, drivmedel: DRIVMEDEL,
      granser: { snitt: MIN_SNITT, procent: MIN_PROCENT, anka: ANKA_MINST }, statistik: statistik(await allaSvar(l)) }, 200, true);

    const ra = await req.text();
    if (ra.length > 8000) return json({ fel: "för mycket data" }, 413);
    let b; try { b = JSON.parse(ra); } catch { return json({ fel: "ogiltig data" }, 400); }

    if (req.method === "DELETE") {
      if (!okId(b?.id) || !okModell(b?.modell)) return json({ fel: "ogiltigt id" }, 400);
      await l.delete(`svar/${b.modell}/${b.id}`);
      return json({ borttaget: true });
    }
    if (req.method !== "POST") return json({ fel: "metod stöds inte" }, 405);
    if (b?.webbplats) return json({ id: randomUUID() }); // osynligt fält som bara robotar fyller i

    const { svar, fel } = granska(b);
    if (fel) return json({ fel }, 400);
    const gammal = okId(b.id) ? await l.get(`svar/${svar.modell}/${b.id}`, { type: "json" }) : null;
    if (arAnka(svar.omr)) { // Kalle Anka-betyg: sparas inte, och det som redan fanns tas bort
      if (gammal) await l.delete(`svar/${svar.modell}/${b.id}`);
      return json({ anka: true });
    }
    if (!gammal && await forManga(l, req, context)) return json({ fel: "Det har kommit många betyg från din uppkoppling i dag. Försök igen i morgon." }, 429);
    const id = gammal ? b.id : randomUUID(), nu = new Date().toISOString().slice(0, 10);
    // Första steget (kort) på ett svar som redan finns: behåll det som fyllts i tidigare.
    const helt = b.kort && gammal ? { ...gammal, gen: svar.gen, batteri: svar.batteri, nojd: svar.nojd, igen: svar.igen } : svar;
    await l.setJSON(`svar/${svar.modell}/${id}`, { ...helt, id, skapad: gammal?.skapad || nu, andrad: nu });
    return json({ id });
  } catch (e) {
    console.error(e);
    return json({ fel: "Något gick fel hos oss. Försök igen om en stund." }, 500);
  }
};
export const config = { path: "/api/agarbetyg" };
