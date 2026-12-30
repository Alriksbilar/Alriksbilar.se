// Testar Ägarbetygets kontroller och statistik: node verktyg/test-agarbetyg.mjs
import assert from "node:assert/strict";
import { BILAR } from "../netlify/lib/bilar.mjs";
import { forslag, granska, statistik, arAnka, hemma, slaIhop, lopande, vardetapp } from "../netlify/lib/agarbetyg.mjs";
const bas = { modell: "renault-zoe", artal: 2017, gen: "g1", version: "41 kWh", kop: "Köpt begagnad", nojd: 4.5, igen: "Ja" };
assert.equal(granska(bas).svar.version, "41 kWh");
assert.ok(granska({ ...bas, nojd: 4.3 }).fel); assert.ok(granska({ ...bas, nojd: "5" }).fel); assert.ok(granska({ ...bas, modell: "__proto__" }).fel);
assert.equal(granska({ ...bas, version: "<b>" }).svar.version, null);
assert.equal(granska({ ...bas, sommar: 900, pris: "140000" }).svar.sommar, null);
assert.equal(granska({ ...bas, pris: "140000" }).svar.pris, 140000);
assert.deepEqual(granska({ ...bas, fel: ["Inget alls", "App", "x"] }).svar.fel, ["App"]);
assert.ok(arAnka({ a: 5, b: 5, c: 5, d: 5, e: 5 })); assert.ok(arAnka({ a: 0, b: 0, c: 0, d: 0, e: 0 }));
assert.ok(!arAnka({ a: 5, b: 5, c: 5, d: 5 })); assert.ok(!arAnka({ a: 5, b: 5, c: 5, d: 5, e: 4.5 })); assert.ok(!arAnka({ a: 3, b: 3, c: 3, d: 3, e: 3 }));
const v70 = granska({ modell: "annan", artal: 2012, annan: { marke: "Volvo", modell: "V70", drivmedel: "Diesel" }, kop: "Köpt ny", nojd: 4, igen: "Ja", omr: { rackvidd: 3, forbrukning: 4 }, sommar: 40 }).svar;
assert.deepEqual(v70.omr, { forbrukning: 4 }); assert.equal(v70.sommar, undefined); assert.equal(hemma(v70), null);
assert.equal(hemma({ modell: "annan", annan: { marke: "nissan", modell: " LEAF" } }), "nissan-leaf");
const z = n => statistik(Array.from({ length: n }, (_, i) => granska({ ...bas, nojd: i % 2 ? 4 : 5, sommar: 20 + i % 3, anv: "Pendling" }).svar)).find(s => s.id === "renault-zoe").gen[0];
assert.equal(z(9).nojd, undefined); assert.equal(z(10).nojd, 4.5); assert.deepEqual(z(10).igen, { ja: 10, procent: null }); assert.equal(z(30).igen.procent.Ja, 100); assert.equal(z(12).anv[0].namn, "Pendling"); assert.equal(z(30).sommar, null); assert.equal(z(30).version[0].sommar, 21);
// Olika batterier får aldrig blandas i räckvidden
const tva = statistik([[ "g1", "22 kWh", 12, 10], ["g1", "41 kWh", 25, 11], ["g1f", "52 kWh", 32, 9]].flatMap(([gen, version, sommar, n]) => Array(n).fill(granska({ ...bas, artal: gen === "g1" ? 2017 : 2022, gen, version, sommar }).svar))).find(s => s.id === "renault-zoe").gen[0];
assert.deepEqual(tva.version.map(x => [x.namn, x.n, x.sommar]), [["22 kWh", 10, 12], ["41 kWh", 11, 25]]); assert.equal(tva.sommar, null);
const f = granska({ ...bas, igen: "Nej", istallet: "Kia e-Niro", kwhSommar: "1,45", kwhVinter: 22, liter: "0,7", soh: "91", kvar: "Såld", saldfor: "60000" }).svar;
assert.equal(f.kwhSommar, 1.45); assert.equal(f.kwhVinter, null); assert.equal(f.liter, undefined); assert.equal(f.soh, 91); assert.equal(f.istallet, "Kia e-Niro"); assert.equal(f.saldfor, 60000);
assert.equal(granska({ modell: "annan", artal: 2012, annan: { marke: "Volvo", modell: "V70", drivmedel: "Diesel" }, kop: "Köpt ny", nojd: 4, igen: "Ja", liter: "0,65", kwhSommar: 2 }).svar.liter, 0.65);
const h = slaIhop({ ...f, omr: { komfort: 3 } }, granska({ ...bas, nojd: 2, omr: { utrymme: 4 } }).svar);
assert.equal(h.soh, 91); assert.equal(h.nojd, 2); assert.equal(h.istallet, null); assert.deepEqual(h.omr, { komfort: 3, utrymme: 4 });
// Kostnad: 1,8 kWh/mil i snitt x 3 kr x 100 mil/mån = 540, + 400 försäkring + (1200 + 2400) / 12 = 300
const e = { ...bas, kwhSommar: 1.5, kwhVinter: 2.1, milar: 1200, forsakring: 400, service: 1200, rep: 2400 };
assert.equal(lopande(granska(e).svar), 1240); assert.equal(lopande(granska({ ...e, rep: "" }).svar), null); assert.equal(lopande(granska({ ...e, rep: 0 }).svar), 1040);
assert.equal(lopande(granska({ ...e, hyr: "Hyrt" }).svar), null); assert.equal(lopande(granska({ ...e, hyr: "Hyrt", batterihyra: 700 }).svar), 1940);
assert.equal(vardetapp(granska({ ...bas, pris: 140000, kopar: 2022, kvar: "Såld", saldfor: 80000, saldar: 2025 }).svar), 20000);
assert.equal(granska({ ...bas, kop: "Privatleasing", pris: 3000, leasing: 2995 }).svar.pris, null);
BILAR.push({ id: "test-v70", namn: "Test", drivmedel: ["Bensin", "Diesel"], alias: [], gen: [{ id: "g1", namn: "A" }] });
const v = (d, n) => Array.from({ length: n }, () => granska({ modell: "test-v70", artal: 2012, gen: "g1", drivmedel: d, kop: "Köpt ny", nojd: 4, igen: "Ja", liter: d === "Diesel" ? 0.6 : 0.9, omr: { laddhemma: 2, forbrukning: 3 }, milar: 1200, forsakring: 300, service: 0, rep: 0 }).svar);
assert.ok(granska({ modell: "test-v70", artal: 2012, nojd: 4, igen: "Ja" }).fel); assert.deepEqual(v("Diesel", 1)[0].omr, { forbrukning: 3 });
const vs = statistik([...v("Diesel", 10), ...v("Bensin", 12)]).at(-1).gen[0]; assert.equal(vs.liter, undefined); assert.deepEqual(vs.driv.map(d => [d.namn, d.liter, d.lopande]), [["Bensin", 0.9, 1830], ["Diesel", 0.6, 1380]]);
assert.ok(granska({ ...bas, kop: null }).fel);
const tj = granska({ ...e, kop: "Tjänstebil", formanskostnad: 3200, kvar: "Såld", hyr: "Hyrt" }).svar; assert.equal(lopande(tj), null); assert.equal(tj.formanskostnad, 3200); assert.equal(tj.kvar, null); assert.equal(tj.hyr, undefined);
const blandat = statistik([...Array(10).fill(tj), ...Array(12).fill(granska({ ...bas, igen: "Nej", nojd: 2 }).svar)]).find(x => x.id === "renault-zoe").gen[0];
assert.deepEqual(blandat.kop.map(k => [k.namn, k.n, k.nojd, k.ja]), [["Köpt begagnad", 12, 2, 0], ["Tjänstebil", 10, 4.5, 10]]);
const c = { ...granska({ ...bas, vet: "Hej" }).svar, andrad: "2026-12-27" }; assert.equal(statistik([c]).find(x => x.id === "renault-zoe").citat.length, 0); assert.equal(statistik([{ ...c, visa: true }]).find(x => x.id === "renault-zoe").citat[0].vet, "Hej");
assert.equal(slaIhop({ ...c, visa: true }, granska({ ...bas, vet: "Nytt" }).svar).visa, false); assert.equal(slaIhop({ ...c, visa: true }, granska(bas).svar).visa, true);
assert.deepEqual(granska({ ...bas, varfor: ["Räckvidd", "Design", "Lågt förmånsvärde", "x"] }).svar.varfor, ["Design", "Räckvidd"]);
const vf = statistik(Array(12).fill(granska({ ...bas, varfor: ["Design", "Märket"], omr: { design: 4.5, komfort: 2 } }).svar)).find(x => x.id === "renault-zoe").gen[0].varfor;
assert.deepEqual(vf, [{ namn: "Design", n: 12, av: 12, holl: 4.5 }, { namn: "Märket", n: 12, av: 12, holl: null }]);
assert.deepEqual(granska({ ...bas, fel: ["12-voltsbatteriet", "Elbilsbatteriet"] }).svar.fel, ["12-voltsbatteriet", "Elbilsbatteriet"]); assert.deepEqual(v("Diesel", 1).concat(granska({ modell: "test-v70", artal: 2012, drivmedel: "Diesel", kop: "Köpt ny", nojd: 4, igen: "Ja", fel: ["12-voltsbatteriet", "Elbilsbatteriet"] }).svar)[1].fel, ["12-voltsbatteriet"]);
console.log("Ägarbetyget: alla tester gick igenom");

// Samma bil hur den än stavas, och aldrig en ny bil för en som redan finns.
{
  const an = (marke, modell) => granska({ modell: "annan", artal: 2022, annan: { marke, modell, drivmedel: "El" }, kop: "Köpt ny", nojd: 4, igen: "Ja" }).svar;
  const y = [["Tesla", "Model Y"], ["tesla", "modell y"], ["TESLA", "model-y"], ["Tesla", "Tesla Model Y"]].map(x => an(...x));
  assert.ok(y.every(s => s.annan.marke === "Tesla" && s.annan.modell === "Model Y")); assert.equal(forslag(y).find(f => f.modell === "Model Y").n, 4);
  assert.equal(an("Volkswagen", "id4").annan.modell, "ID.4"); assert.equal(an("Citroen", "e-c4").annan.marke, "Citroën"); assert.equal(an("Trabant", "601").annan.modell, "601");
  assert.equal(hemma(an("Renault", "ZOE")), "renault-zoe"); assert.ok(!forslag([]).some(f => f.modell === "Zoe" || f.modell === "Leaf"));
}

// Årsmodellen är obligatorisk, styr generationen, och generationer slås aldrig ihop.
{
  assert.equal(granska({ ...bas, artal: "" }).fel, "Välj årsmodell."); assert.ok(granska({ modell: "annan", annan: { marke: "VW", modell: "Golf", drivmedel: "Bensin" }, kop: "Köpt ny", nojd: 4, igen: "Ja" }).fel);
  assert.ok(granska({ ...bas, artal: 1999 }).fel); assert.equal(granska({ ...bas, artal: 2022, gen: "g1" }).svar.gen, "g1f"); assert.equal(granska({ ...bas, gen: null }).svar.gen, "g1");
  assert.equal(granska({ ...bas, artal: 2020, gen: null }).svar.gen, null); assert.equal(granska({ ...bas, artal: 2020, gen: "g1f", version: "52 kWh" }).svar.version, "52 kWh");
  const l = (artal, nojd, n) => Array(n).fill(granska({ ...bas, artal, gen: null, nojd }).svar), s = statistik([...l(2015, 2, 10), ...l(2016, 3, 10), ...l(2023, 5, 10), ...l(2020, 0, 3)]).find(x => x.id === "renault-zoe");
  assert.equal(s.n, 33); assert.equal(s.nojd, undefined); assert.deepEqual(s.gen.map(g => [g.id, g.n, g.nojd]), [["g1", 20, 2.5], ["g1f", 10, 5]]); assert.deepEqual(s.gen[0].ar.map(a => [a.namn, a.nojd]), [["2015", 2], ["2016", 3]]);
  const golf = ar => granska({ modell: "annan", artal: ar, annan: { marke: "Volkswagen", modell: "golf", drivmedel: "Bensin" }, kop: "Köpt ny", nojd: 4, igen: "Ja" }).svar;
  assert.deepEqual(forslag([golf(2022), golf(2005)]).find(f => f.modell === "Golf").ar, [2005, 2022]);
  console.log("Årsmodell: alla tester gick igenom");
}
