// Tidsstyrd publicering av artiklar. Körs först i Netlifys build (netlify.toml), före forrendera.mjs.
//
// En artikel i artiklar.json kan ha fältet "publiceras": "2026-12-10 07:00" (svensk tid, Europe/Stockholm).
// Så länge tiden inte passerat tas artikeln bort ur den publicerade versionen av sajten:
//   - posten plockas ur artiklar.json (startsidan, /artiklar/, "Läs också" och förrenderingen ser den inte)
//   - mappen artiklar/<slug>/ tas bort (sidan ger 404)
//   - sitemap.xml, JSON-LD och noscript-länkarna byggs om utan den (verktyg/seo.py)
// Ändringarna görs bara i Netlifys byggkopia, aldrig i GitHub. Artiklar utan "publiceras" syns direkt som förut.
//
// GitHub Actions (.github/workflows/tidsstyrd-publicering.yml) kollar varje halvtimme om någon artikel har
// passerat sin tid men ännu inte finns på sajten, och startar då en ny publicering via Netlifys build hook.
//
// Testa lokalt: node verktyg/publicering.mjs --test   (visar vad som skulle döljas, ändrar inget)
// Om något går fel avbryts publiceringen (kod 1), så att en ej publicerad artikel aldrig läcker ut.

import { readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEST = process.argv.includes("--test");

// Millisekunder för Stockholms klocka minus UTC vid ett visst ögonblick.
function stockholmOffset(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Stockholm", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ms;
}

// "2026-12-10 07:00" (eller "2026-12-10T07:00", eller bara "2026-12-10" = 00:00) i svensk tid -> ms sedan 1970.
export function svenskTid(s) {
  const m = String(s ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/);
  if (!m) return NaN;
  const lokal = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  let ms = lokal - stockholmOffset(lokal);
  ms = lokal - stockholmOffset(ms); // andra varvet rättar till runt sommartidsbytena
  return ms;
}

// Publicerad = saknar "publiceras", eller tiden har passerat. Ogiltigt värde räknas som ej publicerad (säkrast).
export function arPublicerad(a, nu = Date.now()) {
  if (!a.publiceras) return true;
  const t = svenskTid(a.publiceras);
  return Number.isFinite(t) && t <= nu;
}

async function main() {
  const fil = path.join(ROOT, "artiklar.json");
  const data = JSON.parse(await readFile(fil, "utf-8"));
  const alla = data.artiklar || [];
  const nu = Date.now();
  const dolda = alla.filter(a => !arPublicerad(a, nu));
  for (const a of alla) {
    if (a.publiceras && !Number.isFinite(svenskTid(a.publiceras)))
      console.log(`  VARNING: ogiltigt "publiceras" för ${a.slug}: "${a.publiceras}" – döljs tills det rättats (format: 2026-12-10 07:00)`);
  }
  console.log(`Tidsstyrd publicering: ${alla.length - dolda.length} artiklar ute, ${dolda.length} väntar.`);
  for (const a of dolda) console.log(`  väntar: ${a.slug} (publiceras ${a.publiceras} svensk tid)`);
  if (!dolda.length || TEST) return;

  const slugs = new Set(dolda.map(a => a.slug));
  data.artiklar = alla.filter(a => !slugs.has(a.slug));
  await writeFile(fil, JSON.stringify(data, null, 2) + "\n");

  for (const s of slugs) {
    if (!/^[a-z0-9-]+$/.test(s)) throw new Error(`konstig slug: ${s}`);
    await rm(path.join(ROOT, "artiklar", s), { recursive: true, force: true });
  }

  // seo.py bygger om sitemap.xml, JSON-LD och noscript-länkarna från den filtrerade artiklar.json.
  execFileSync("python3", [path.join(ROOT, "verktyg", "seo.py")], { cwd: ROOT, stdio: "inherit" });
  console.log("  dolda artiklar borttagna ur byggkopian.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error("Tidsstyrd publicering misslyckades:", e); process.exit(1); });
}
