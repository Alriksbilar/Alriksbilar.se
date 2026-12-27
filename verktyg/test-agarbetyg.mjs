// Testar Ägarbetygets kontroller och statistik: node verktyg/test-agarbetyg.mjs
import assert from "node:assert/strict";
import { granska, statistik, arAnka, hemma } from "../netlify/lib/agarbetyg.mjs";
const bas = { modell: "renault-zoe", gen: "g1", batteri: "41 kWh", nojd: 4.5, igen: "Ja" };
assert.equal(granska(bas).svar.batteri, "41 kWh");
assert.ok(granska({ ...bas, nojd: 4.3 }).fel); assert.ok(granska({ ...bas, nojd: "5" }).fel); assert.ok(granska({ ...bas, modell: "__proto__" }).fel);
assert.equal(granska({ ...bas, batteri: "<b>" }).svar.batteri, null);
assert.equal(granska({ ...bas, sommar: 900, pris: "140000" }).svar.sommar, null);
assert.equal(granska({ ...bas, pris: "140000" }).svar.pris, 140000);
assert.deepEqual(granska({ ...bas, fel: ["Inget alls", "App", "x"] }).svar.fel, ["App"]);
assert.ok(arAnka({ a: 5, b: 5, c: 5, d: 5, e: 5 })); assert.ok(arAnka({ a: 0, b: 0, c: 0, d: 0, e: 0 }));
assert.ok(!arAnka({ a: 5, b: 5, c: 5, d: 5 })); assert.ok(!arAnka({ a: 5, b: 5, c: 5, d: 5, e: 4.5 })); assert.ok(!arAnka({ a: 3, b: 3, c: 3, d: 3, e: 3 }));
const v70 = granska({ modell: "annan", annan: { marke: "Volvo", modell: "V70", drivmedel: "Diesel" }, nojd: 4, igen: "Ja", omr: { rackvidd: 3, forbrukning: 4 }, sommar: 40 }).svar;
assert.deepEqual(v70.omr, { forbrukning: 4 }); assert.equal(v70.sommar, undefined); assert.equal(hemma(v70), null);
assert.equal(hemma({ modell: "annan", annan: { marke: "nissan", modell: " LEAF" } }), "nissan-leaf");
const z = n => statistik(Array.from({ length: n }, (_, i) => granska({ ...bas, nojd: i % 2 ? 4 : 5, sommar: 20 + i % 3, anv: "Pendling" }).svar)).find(s => s.id === "renault-zoe");
assert.equal(z(9).nojd, undefined); assert.equal(z(10).nojd, 4.5); assert.equal(z(10).igen, null); assert.equal(z(30).igen.Ja, 100); assert.equal(z(12).anv[0].namn, "Pendling"); assert.equal(z(30).sommar, 21);
console.log("Ägarbetyget: alla tester gick igenom");
