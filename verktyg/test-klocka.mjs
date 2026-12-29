// node verktyg/test-klocka.mjs – klockan för tidsstyrda artiklar, utan nät.
import assert from "node:assert/strict";
import { svenskTid } from "../netlify/lib/tid.mjs";
import { kolla } from "../netlify/functions/publiceringsklocka.mjs";
const H = "https://api.netlify.com/build_hooks/abc123", m = new Map(), l = { get: async k => m.get(k) ?? null, setJSON: async (k, v) => void m.set(k, v) };
const alla = [{ slug: "a" }, { slug: "b", publiceras: "2026-12-30 07:00" }]; let ute = [{ slug: "a" }], starter = 0, trasig = false;
globalThis.fetch = async (u, o) => { if (o?.method === "POST") { assert.ok(u.startsWith(H + "?trigger_title=")); starter++; return { ok: true, status: 200 }; } if (trasig) return { ok: false, status: 500 }; return { ok: true, json: async () => ({ artiklar: u.includes("githubusercontent") ? alla : ute }) }; };
const t = svenskTid("2026-12-30 07:00"), min = 60e3; assert.equal(new Date(t).toISOString(), "2026-12-30T06:00:00.000Z"); assert.equal(new Date(svenskTid("2027-07-01 07:00")).toISOString(), "2027-07-01T05:00:00.000Z");
await kolla(t - min, l, H); assert.equal(starter, 0);                         // för tidigt
await kolla(t + 2 * min, l, ""); assert.equal(starter, 0);                    // ingen hook
trasig = true; await kolla(t + 2 * min, l, H); assert.equal(starter, 0); trasig = false; // sajten svarar inte: ingen chansning
await kolla(t + 2 * min, l, H); assert.equal(starter, 1);
await kolla(t + 12 * min, l, H); assert.equal(starter, 1);                    // inte dubbelt
for (const x of [22, 42, 62, 82, 102]) await kolla(t + x * min, l, H); assert.equal(starter, 3); // högst tre
ute = alla; await kolla(t + 200 * min, l, H); assert.equal(starter, 3); assert.equal(m.get("lage").besked, "Inget nytt att publicera.");
assert.ok(!JSON.stringify([...m]).includes("abc123"));
console.log("Klockan: alla tester gick igenom");
