// Kontroll och statistik för Ägarbetyget. Ren logik utan lagring, så att den går att testa (verktyg/test-agarbetyg.mjs).
import { BILAR, OMRADEN, FEL, ANVANDNING, VARFOR, DRIVMEDEL, MIN_SNITT, MIN_PROCENT, ANKA_MINST } from "./bilar.mjs";

const text = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) || null : null;
const tal = (v, min, max) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null; };
const betyg = v => typeof v === "number" && v >= 0 && v <= 5 && Number.isInteger(v * 2) ? v : null;
const ur = (v, lista) => lista.includes(v) ? v : null;
const flera = (v, lista) => Array.isArray(v) ? lista.filter(x => v.includes(x)) : [];
export const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9åäö+]+/g, " ").trim();

export const arAnka = omr => { const v = Object.values(omr || {}); return v.length >= ANKA_MINST && (v.every(x => x === 5) || v.every(x => x === 0)); };

// Släpper bara igenom kända fält med rimliga värden. Ger { svar } eller { fel }.
export function granska(b, nu = new Date()) {
  if (!b || typeof b !== "object") return { fel: "ogiltig data" };
  const bil = BILAR.find(x => x.id === b.modell);
  const s = {};
  if (bil) {
    s.modell = bil.id;
    const g = bil.gen.find(x => x.id === b.gen);
    s.gen = g ? g.id : null;
    s.batteri = g ? ur(b.batteri, g.batteri) : null;
    if (bil.batterihyra) s.hyr = ur(b.hyr, ["Köpt", "Hyrt", "Vet inte"]);
  } else if (b.modell === "annan") {
    const a = b.annan || {};
    s.modell = "annan";
    s.annan = { marke: text(a.marke, 30), modell: text(a.modell, 40), drivmedel: ur(a.drivmedel, DRIVMEDEL) };
    if (!s.annan.marke || !s.annan.modell || !s.annan.drivmedel) return { fel: "Fyll i märke, modell och drivmedel." };
  } else return { fel: "Välj en bil." };
  const el = bil ? bil.el : s.annan.drivmedel === "El" || s.annan.drivmedel === "Laddhybrid";
  s.nojd = betyg(b.nojd);
  s.igen = ur(b.igen, ["Ja", "Kanske", "Nej"]);
  if (s.nojd === null || !s.igen) return { fel: "Dra i reglaget och svara på om du skulle köpa bilen igen." };
  const ar = nu.getFullYear() + 1;
  s.anv = ur(b.anv, ANVANDNING); s.varfor = flera(b.varfor, VARFOR);
  s.artal = tal(b.artal, 1950, ar); s.mil = tal(b.mil, 0, 100000);
  if (el) { s.sommar = tal(b.sommar, 1, 100); s.vinter = tal(b.vinter, 1, 100); }
  s.kop = ur(b.kop, ["Ny", "Begagnad", "Leasing"]);
  s.pris = tal(b.pris, 1000, 5000000); s.kopar = tal(b.kopar, 1950, ar); s.rep = tal(b.rep, 0, 1000000);
  s.omr = {};
  for (const o of OMRADEN) {
    if (o.el === "ja" && !el || o.el === "nej" && bil?.el) continue;
    const v = betyg(b.omr?.[o.id]);
    if (v !== null) s.omr[o.id] = v;
  }
  s.fel = flera(b.fel, FEL);
  if (s.fel.length > 1) s.fel = s.fel.filter(x => x !== "Inget alls");
  s.vet = text(b.vet, 300); s.bast = text(b.bast, 300); s.samst = text(b.samst, 300);
  return { svar: s };
}

const snitt = l => Math.round(l.reduce((a, b) => a + b, 0) / l.length * 10) / 10;
const median = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const varden = (l, f) => l.map(f).filter(v => v !== null && v !== undefined);
const omNog = (l, f, min = MIN_SNITT) => l.length >= min ? f(l) : null;
const procent = (l, val) => Object.fromEntries(val.map(v => [v, Math.round(l.filter(x => [].concat(x).includes(v)).length / l.length * 100)]));
const grupper = (l, falt, namn) => namn.map(([id, n]) => { const d = l.filter(s => s[falt] === id); return { namn: n, n: d.length, nojd: snitt(varden(d, s => s.nojd)) }; }).filter(g => g.n >= MIN_SNITT);

// Vilken bil ett svar hör till. "Min bil saknas"-svar hittar hem via alias när bilen har lagts till.
export const hemma = s => s.modell !== "annan" ? s.modell : BILAR.find(b => b.alias.includes(norm(s.annan?.marke + " " + s.annan?.modell)))?.id || null;

export function statistik(svar) {
  return BILAR.map(b => {
    const l = svar.filter(s => hemma(s) === b.id && !arAnka(s.omr)), ut = { id: b.id, n: l.length };
    if (l.length < MIN_SNITT) return ut;
    ut.nojd = snitt(l.map(s => s.nojd));
    ut.igen = omNog(varden(l, s => s.igen), v => procent(v, ["Ja", "Kanske", "Nej"]), MIN_PROCENT);
    ut.sommar = omNog(varden(l, s => s.sommar), median); ut.vinter = omNog(varden(l, s => s.vinter), median);
    ut.prisBeg = omNog(varden(l.filter(s => s.kop === "Begagnad"), s => s.pris), median);
    ut.rep = omNog(varden(l, s => s.rep), median);
    ut.omr = OMRADEN.map(o => ({ namn: o.namn, v: varden(l, s => s.omr?.[o.id]) })).filter(o => o.v.length >= MIN_SNITT).map(o => ({ namn: o.namn, n: o.v.length, snitt: snitt(o.v) })).sort((x, y) => y.snitt - x.snitt);
    ut.fel = omNog(l.map(s => s.fel || []).filter(f => f.length), v => Object.entries(procent(v, FEL)).filter(([, p]) => p > 0).sort((x, y) => y[1] - x[1]), MIN_PROCENT);
    ut.gen = grupper(l, "gen", b.gen.map(g => [g.id, g.namn]));
    ut.batteri = grupper(l, "batteri", b.gen.flatMap(g => g.batteri).map(x => [x, x]));
    ut.anv = grupper(l, "anv", ANVANDNING.map(x => [x, x]));
    return ut;
  });
}
