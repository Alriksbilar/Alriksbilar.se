// Lagringen för Ägarbetyget: Netlify Blobs, förrådet "agarbetyg". Ett svar = en post (svar/<modell>/<id>), så att två svar
// samtidigt aldrig skriver över varandra. Ligger kvar mellan publiceringar.
import { getStore } from "@netlify/blobs";
export const lager = () => getStore({ name: "agarbetyg", consistency: "strong" });
export const kopior = () => getStore({ name: "agarbetyg-kopia", consistency: "strong" });
export const allaSvar = async (l = lager()) => {
  const { blobs } = await l.list({ prefix: "svar/" }), ut = [];
  for (let i = 0; i < blobs.length; i += 40)
    ut.push(...await Promise.all(blobs.slice(i, i + 40).map(b => l.get(b.key, { type: "json" }))));
  return ut.filter(Boolean);
};
