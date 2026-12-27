// Varje natt: raderar gårdagens fusk-koder och slumptal. Natten mot måndag: säkerhetskopia av alla svar (de fyra senaste sparas).
import { lager, kopior, allaSvar } from "../lib/agarlager.mjs";

export default async () => {
  const l = lager(), nu = new Date(), dag = nu.toISOString().slice(0, 10);
  for (const prefix of ["skydd/", "salt/"])
    for (const b of (await l.list({ prefix })).blobs)
      if (b.key.split("/")[1] < dag) await l.delete(b.key);
  if (nu.getUTCDay() === 1) {
    const k = kopior();
    await k.setJSON(dag, await allaSvar(l));
    const gamla = (await k.list()).blobs.map(b => b.key).sort().slice(0, -4);
    for (const g of gamla) await k.delete(g);
  }
};
export const config = { schedule: "20 2 * * *" };
