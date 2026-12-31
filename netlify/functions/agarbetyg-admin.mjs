// /api/agarbetyg-admin – alla svar, för Alrik (sidan /agarbetyg/admin/). Kräver miljövariabeln AGARBETYG_NYCKEL i Netlify (minst 12 tecken).
import { createHash, timingSafeEqual } from "node:crypto";
import { lager, allaSvar } from "../lib/agarlager.mjs";
import { hemma, lopande, placera, vardetapp } from "../lib/agarbetyg.mjs";
import { BILAR, OMRADEN } from "../lib/bilar.mjs";

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hash = s => createHash("sha256").update(String(s)).digest();

export default async (req) => {
  const ratt = process.env.AGARBETYG_NYCKEL || "";
  if (!ratt) return json({ fel: "Sajten hittar inget lösenord. Kontrollera i Netlify att variabeln heter exakt AGARBETYG_NYCKEL och att den gäller Functions och Production." }, 503);
  if (ratt.length < 12) return json({ fel: "Lösenordet i Netlify är kortare än 12 tecken. Byt till ett längre." }, 503);
  if (!timingSafeEqual(hash(req.headers.get("x-nyckel") || ""), hash(ratt))) return json({ fel: "Fel nyckel." }, 401);
  const l = lager();
  if (req.method === "GET") return json({ omraden: Object.fromEntries(OMRADEN.map(o => [o.id, o.namn])), svar: (await allaSvar(l)).map(s => {
    const h = hemma(s), b = BILAR.find(x => x.id === h);
    return { ...s, lopande: lopande(s), vardetapp: vardetapp(s), hemma: h, marke: b?.marke || s.annan?.marke, bil: b?.namn || `${s.annan?.marke} ${s.annan?.modell}`, generation: b?.gen.find(g => g.id === placera(s, b))?.namn || null };
  }) });
  if (req.method === "DELETE" || req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    if (!/^[a-z0-9-]{1,60}$/.test(b.modell || "") || !/^[0-9a-f-]{36}$/.test(b.id || "")) return json({ fel: "ogiltigt id" }, 400);
    if (req.method === "POST") { // visa eller dölj ägarens egna ord på sajten
      const s = await l.get(`svar/${b.modell}/${b.id}`, { type: "json" });
      if (!s) return json({ fel: "Svaret finns inte längre." }, 404);
      await l.setJSON(`svar/${b.modell}/${b.id}`, { ...s, visa: b.visa === true });
      return json({ visa: b.visa === true });
    }
    await l.delete(`svar/${b.modell}/${b.id}`);
    return json({ borttaget: true });
  }
  return json({ fel: "metod stöds inte" }, 405);
};
export const config = { path: "/api/agarbetyg-admin" };
