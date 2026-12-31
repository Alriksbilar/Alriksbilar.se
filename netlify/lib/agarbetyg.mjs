// Kontroll och statistik för Ägarbetyget. Ren logik utan lagring, så att den går att testa (verktyg/test-agarbetyg.mjs).
import { BILAR, OMRADEN, FEL, FEL_EL, ANVANDNING, VARFOR, DRIVMEDEL, INNEHAV, PRIS, MIN_SNITT, MIN_PROCENT, ANKA_MINST } from "./bilar.mjs";
import { MODELLER, kanon, lika } from "./modeller.mjs";

const text = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) || null : null;
const tal = (v, min, max) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null; };
const deci = (v, min, max) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v.replace(",", ".")) : NaN; return n >= min && n <= max ? Math.round(n * 100) / 100 : null; };
const betyg = v => typeof v === "number" && v >= 0 && v <= 5 && Number.isInteger(v * 2) ? v : null;
const ur = (v, lista) => lista.includes(v) ? v : null;
const flera = (v, lista) => Array.isArray(v) ? lista.filter(x => v.includes(x)) : [];
export const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9åäö+]+/g, " ").trim();

export const arAnka = omr => { const v = Object.values(omr || {}); return v.length >= ANKA_MINST && (v.every(x => x === 5) || v.every(x => x === 0)); };

// Generationerna som en årsmodell kan höra till. Vid ett modellskifte kan det vara två.
export const genFor = (bil, artal) => bil.gen.filter(g => artal >= (g.fran ?? 0) && artal <= (g.till ?? Infinity));
// Generationen ett svar hör till: den ägaren valde, annars den enda som årsmodellen passar in på. null = går inte att avgöra.
export const placera = (s, bil) => { const g = genFor(bil, s.artal); return g.find(x => x.id === s.gen)?.id || (g.length === 1 ? g[0].id : null); };

// Släpper bara igenom kända fält med rimliga värden. Ger { svar } eller { fel }.
export function granska(b, nu = new Date()) {
  if (!b || typeof b !== "object") return { fel: "ogiltig data" };
  const bil = BILAR.find(x => x.id === b.modell);
  const s = {}, ar = nu.getFullYear() + 1;
  s.artal = tal(b.artal, 1950, ar);
  if (!s.artal) return { fel: "Välj årsmodell." }; // utan den går betyget inte att jämföra med något
  if (bil) {
    s.modell = bil.id;
    if (!genFor(bil, s.artal).length) return { fel: "Årsmodellen stämmer inte med bilen." };
    s.gen = placera({ artal: s.artal, gen: b.gen }, bil);
    const g = bil.gen.find(x => x.id === s.gen);
    s.version = g ? ur(b.version, (g.version || []).map(v => v.namn)) : null;
    s.drivmedel = bil.drivmedel.length === 1 ? bil.drivmedel[0] : ur(b.drivmedel, bil.drivmedel);
    if (!s.drivmedel) return { fel: "Välj drivmedel." };
    if (bil.batterihyra) s.hyr = ur(b.hyr, ["Köpt", "Hyrt", "Vet inte"]);
  } else if (b.modell === "annan") {
    const a = b.annan || {};
    s.modell = "annan";
    s.annan = { marke: text(a.marke, 30), modell: text(a.modell, 40), drivmedel: ur(a.drivmedel, DRIVMEDEL) };
    if (!s.annan.marke || !s.annan.modell || !s.annan.drivmedel) return { fel: "Fyll i märke, modell och drivmedel." };
    Object.assign(s.annan, kanon(s.annan.marke, s.annan.modell)); // samma stavning för alla
    s.drivmedel = s.annan.drivmedel;
  } else return { fel: "Välj en bil." };
  const ren = s.drivmedel === "El", el = ren || s.drivmedel === "Laddhybrid";
  s.kop = ur(b.kop, INNEHAV);
  if (!s.kop) return { fel: "Välj om bilen är köpt, privatleasad eller tjänstebil." };
  const kopt = s.kop.startsWith("Köpt");
  s.nojd = betyg(b.nojd);
  s.igen = ur(b.igen, ["Ja", "Kanske", "Nej"]);
  if (s.nojd === null || !s.igen) return { fel: "Svara på om du skulle välja bilen igen och dra i reglaget." };
  s.istallet = s.igen === "Ja" ? null : text(b.istallet, 60);
  s.anv = ur(b.anv, ANVANDNING); s.varfor = flera(b.varfor, VARFOR.filter(x => !x.bara || (x.bara === "el" ? el : s.kop === "Tjänstebil")).map(x => x.namn));
  s.exakt = text(b.exakt, 60);
  s.mil = tal(b.mil, 0, 100000);
  if (el) { s.kwhSommar = deci(b.kwhSommar, 0.5, 6); s.kwhVinter = deci(b.kwhVinter, 0.5, 6); s.soh = tal(b.soh, 30, 100); }
  if (!ren) s.liter = deci(b.liter, 0.1, 4);
  if (el) { s.sommar = tal(b.sommar, 1, 100); s.vinter = tal(b.vinter, 1, 100); }
  s.pris = kopt ? tal(b.pris, 1000, 5000000) : null; s.leasing = s.kop === "Privatleasing" ? tal(b.leasing, 100, 50000) : null;
  s.formanskostnad = s.kop === "Tjänstebil" ? tal(b.formanskostnad, 0, 50000) : null;
  if (!kopt) delete s.hyr;
  s.batterihyra = s.hyr === "Hyrt" ? tal(b.batterihyra, 50, 5000) : null;
  s.milar = tal(b.milar, 10, 15000); s.forsakring = tal(b.forsakring, 0, 10000); s.service = tal(b.service, 0, 200000);
  s.kopar = kopt ? tal(b.kopar, 1950, ar) : null; s.rep = tal(b.rep, 0, 1000000);
  s.kvar = kopt ? ur(b.kvar, ["Ja", "Såld"]) : null; s.saldfor = s.kvar === "Såld" ? tal(b.saldfor, 0, 5000000) : null; s.saldar = s.kvar === "Såld" ? tal(b.saldar, 1950, ar) : null;
  s.omr = {};
  for (const o of OMRADEN) {
    if (o.el === "ja" && !el || o.el === "nej" && ren) continue;
    const v = betyg(b.omr?.[o.id]);
    if (v !== null) s.omr[o.id] = v;
  }
  s.fel = flera(b.fel, FEL.filter(x => el || !FEL_EL.includes(x)));
  if (s.fel.length > 1) s.fel = s.fel.filter(x => x !== "Inget alls");
  s.vet = text(b.vet, 300); s.bast = text(b.bast, 300); s.samst = text(b.samst, 300);
  return { svar: s };
}

// Uppdatering av ett svar som redan finns: nya uppgifter gäller, tomma fält raderar inte det som fyllts i tidigare.
export function slaIhop(gammal, ny) {
  if (!gammal) return ny;
  const tomt = v => v === null || v === undefined || (Array.isArray(v) && !v.length);
  const ut = { ...gammal };
  for (const [k, v] of Object.entries(ny)) if (!tomt(v) || ["gen", "version", "istallet", "drivmedel"].includes(k)) ut[k] = v;
  ut.omr = { ...gammal.omr, ...ny.omr };
  if (["vet", "bast", "samst"].some(k => ut[k] !== gammal[k])) ut.visa = false; // ändrad text måste godkännas på nytt
  return ut;
}

const snitt = l => Math.round(l.reduce((a, b) => a + b, 0) / l.length * 10) / 10;
const median = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const finns = v => v !== null && v !== undefined;
// Löpande kostnad i kronor per månad: energi, försäkring, service, reparationer och batterihyra. Inte värdetapp, skatt eller ränta.
// null om något saknas. Laddhybrider räknas inte, eftersom vi inte vet hur stor del som är el.
export function lopande(s) {
  if (s.kop === "Tjänstebil") return null; // arbetsgivaren betalar räkningarna
  let perMil = null;
  if (s.drivmedel === "El") { const k = [s.kwhSommar, s.kwhVinter].filter(finns); if (k.length) perMil = k.reduce((a, b) => a + b, 0) / k.length * PRIS.el; }
  else if (PRIS[s.drivmedel] && finns(s.liter)) perMil = s.liter * PRIS[s.drivmedel];
  if (perMil === null || ![s.milar, s.forsakring, s.service, s.rep].every(finns) || (s.hyr === "Hyrt" && !finns(s.batterihyra))) return null;
  return Math.round(perMil * s.milar / 12 + s.forsakring + (s.service + s.rep) / 12 + (s.batterihyra || 0));
}
// Verkligt värdetapp i kronor per år, för den som har köpt och sålt.
export const vardetapp = s => finns(s.pris) && finns(s.saldfor) && s.saldar >= s.kopar && finns(s.kopar) ? Math.round((s.pris - s.saldfor) / Math.max(1, s.saldar - s.kopar)) : null;
const varden = (l, f) => l.map(f).filter(v => v !== null && v !== undefined);
const omNog = (l, f, min = MIN_SNITT) => l.length >= min ? f(l) : null;
const procent = (l, val) => Object.fromEntries(val.map(v => [v, Math.round(l.filter(x => [].concat(x).includes(v)).length / l.length * 100)]));
const grupper = (l, falt, namn) => namn.map(([id, n]) => { const d = l.filter(s => s[falt] === id); return { namn: n, n: d.length, nojd: d.length ? snitt(varden(d, s => s.nojd)) : null, ja: d.filter(s => s.igen === "Ja").length }; }).filter(g => g.n >= MIN_SNITT);

// Vilken bil ett svar hör till. "Min bil saknas"-svar hittar hem via alias när bilen har lagts till.
export const hemma = s => s.modell !== "annan" ? s.modell : hittaBil(s.annan?.marke + " " + s.annan?.modell)?.id || null;
function hittaBil(namn) { const n = lika(namn); return BILAR.find(b => [b.namn, ...b.alias].some(a => lika(a) === n)); }
// Förslagen i sökfältet: kända modeller som inte har en egen sida än, och hur många som redan har satt betyg på dem.
export function forslag(svar) {
  const n = {}, ar = {}; for (const s of svar) if (s.modell === "annan" && !hemma(s)) { const k = kanon(s.annan.marke, s.annan.modell); if (k) { const id = k.marke + " " + k.modell; n[id] = (n[id] || 0) + 1; if (s.artal) (ar[id] ||= []).push(s.artal); } }
  return MODELLER.filter(m => !hittaBil(m.marke + " " + m.modell)).map(m => ({ ...m, n: n[m.marke + " " + m.modell] || 0, ...(ar[m.marke + " " + m.modell] ? { ar: ar[m.marke + " " + m.modell].sort() } : {}) }));
}

// En rad per bil, och under den en sammanställning per generation. Det finns med flit inget betyg för hela modellen: en Golf från 2005 och en
// från 2022 har bara namnet gemensamt.
export function statistik(svar) {
  return BILAR.map(b => {
    const l = svar.filter(s => hemma(s) === b.id && !arAnka(s.omr)).map(s => ({ ...s, gen: placera(s, b) })), ut = { id: b.id, n: l.length };
    // Ägarnas egna ord: bara det Alrik har godkänt på /agarbetyg/admin/. Visas från första svaret.
    ut.citat = l.filter(s => s.visa && (s.vet || s.bast || s.samst)).sort((x, y) => y.andrad.localeCompare(x.andrad)).slice(0, 30)
      .map(s => ({ vet: s.vet, bast: s.bast, samst: s.samst, kop: s.kop, gen: b.gen.find(g => g.id === s.gen)?.namn || null, artal: s.artal, version: s.version, exakt: s.exakt }));
    ut.gen = b.gen.map(g => ({ id: g.id, namn: g.namn, info: g.info, ...sammanstall(l.filter(s => s.gen === g.id), b, g) }));
    return ut;
  });
}
function sammanstall(l, b, g) {
    const ut = { n: l.length };
    if (l.length < MIN_SNITT) return ut;
    ut.nojd = snitt(l.map(s => s.nojd));
    ut.igen = { ja: l.filter(s => s.igen === "Ja").length, procent: l.length >= MIN_PROCENT ? procent(l.map(s => s.igen), ["Ja", "Kanske", "Nej"]) : null };
    for (const k of ["kwhSommar", "kwhVinter", "soh", ...(b.drivmedel.length === 1 ? ["liter"] : [])]) ut[k] = omNog(varden(l, s => s[k]), median);
    ut.sommar = omNog(varden(l, s => s.sommar), median); ut.vinter = omNog(varden(l, s => s.vinter), median);
    ut.prisBeg = omNog(varden(l.filter(s => s.kop === "Köpt begagnad"), s => s.pris), median);
    if (b.drivmedel.length === 1) ut.lopande = omNog(varden(l, lopande), median);
    else ut.driv = b.drivmedel.map(d => { const x = l.filter(s => s.drivmedel === d); return { namn: d, n: x.length, nojd: x.length ? snitt(x.map(s => s.nojd)) : null, liter: omNog(varden(x, s => s.liter), median), lopande: omNog(varden(x, lopande), median) }; }).filter(d => d.n >= MIN_SNITT);
    ut.vardetapp = omNog(varden(l, vardetapp), median); ut.leasing = omNog(varden(l, s => s.leasing), median);
    ut.rep = omNog(varden(l, s => s.rep), median);
    ut.omr = OMRADEN.map(o => ({ namn: o.namn, v: varden(l, s => s.omr?.[o.id]) })).filter(o => o.v.length >= MIN_SNITT).map(o => ({ namn: o.namn, n: o.v.length, snitt: snitt(o.v) })).sort((x, y) => y.snitt - x.snitt);
    ut.fel = omNog(l.map(s => s.fel || []).filter(f => f.length), v => Object.entries(procent(v, FEL)).filter(([, p]) => p > 0).sort((x, y) => y[1] - x[1]), MIN_PROCENT);
    // Därför valde de bilen, och hur nöjda just de blev med den delen (höll det?).
    const valt = l.filter(s => s.varfor?.length);
    ut.varfor = valt.length < MIN_SNITT ? null : VARFOR.map(o => {
      const d = valt.filter(s => s.varfor.includes(o.namn)), v = o.omr ? varden(d, s => s.omr?.[o.omr]) : [];
      return { namn: o.namn, n: d.length, av: valt.length, holl: v.length >= MIN_SNITT ? snitt(v) : null };
    }).filter(o => o.n).sort((x, y) => y.n - x.n).slice(0, 8);
    ut.kop = grupper(l, "kop", INNEHAV.map(x => [x, x]));
    ut.formanskostnad = omNog(varden(l, s => s.formanskostnad), median);
    ut.ar = grupper(l, "artal", [...new Set(l.map(s => s.artal))].sort().map(a => [a, String(a)]));
    // Räckvidd, förbrukning och pris skiljer för mycket mellan versionerna för att slås ihop. Finns det flera visas de bara var för sig.
    const versioner = (g.version || []).map(v => v.namn);
    if (versioner.length > 1) {
      for (const k of ["sommar", "vinter", "kwhSommar", "kwhVinter", "prisBeg", "vardetapp", "soh"]) ut[k] = null;
      ut.version = versioner.map(v => {
        const d = l.filter(s => s.version === v), m = k => omNog(varden(d, s => s[k]), median);
        return { namn: v, n: d.length, nojd: d.length ? snitt(d.map(s => s.nojd)) : null, ja: d.filter(s => s.igen === "Ja").length,
          sommar: m("sommar"), vinter: m("vinter"), kwhSommar: m("kwhSommar"), kwhVinter: m("kwhVinter"), soh: m("soh"),
          pris: omNog(varden(d.filter(s => s.kop === "Köpt begagnad"), s => s.pris), median), vardetapp: omNog(varden(d, vardetapp), median) };
      }).filter(x => x.n >= MIN_SNITT);
      ut.versioner = versioner.length;
    }
    ut.anv = grupper(l, "anv", ANVANDNING.map(x => [x, x]));
    return ut;
}
