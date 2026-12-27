// /api/agarbetyg-admin – alla svar, för Alrik (sidan /agarbetyg/admin/). Kräver miljövariabeln AGARBETYG_NYCKEL i Netlify (minst 16 tecken).
import { createHash, timingSafeEqual } from "node:crypto";
import { lager, allaSvar } from "../lib/agarlager.mjs";
import { hemma } from "../lib/agarbetyg.mjs";

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hash = s => createHash("sha256").update(String(s)).digest();

export default async (req) => {
  const ratt = process.env.AGARBETYG_NYCKEL || "";
  if (ratt.length < 16) return json({ fel: "Nyckeln AGARBETYG_NYCKEL saknas i Netlify eller är kortare än 16 tecken." }, 503);
  if (!timingSafeEqual(hash(req.headers.get("x-nyckel") || ""), hash(ratt))) return json({ fel: "Fel nyckel." }, 401);
  const l = lager();
  if (req.method === "GET") return json({ svar: (await allaSvar(l)).map(s => ({ ...s, hemma: hemma(s) })) });
  if (req.method === "DELETE") {
    const b = await req.json().catch(() => ({}));
    if (!/^[a-z0-9-]{1,60}$/.test(b.modell || "") || !/^[0-9a-f-]{36}$/.test(b.id || "")) return json({ fel: "ogiltigt id" }, 400);
    await l.delete(`svar/${b.modell}/${b.id}`);
    return json({ borttaget: true });
  }
  return json({ fel: "metod stöds inte" }, 405);
};
export const config = { path: "/api/agarbetyg-admin" };
