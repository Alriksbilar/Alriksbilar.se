// Bygger sokindex.json (artiklarnas rubrik, ingress och brödtext) till sökrutan (js/sok.js).
// Körs i Netlifys build EFTER publicering.mjs, så att artiklar som väntar på sin tid aldrig går att söka fram.
// Filen skapas bara i byggkopian. Saknas den söker rutan i artiklar.json i stället (rubrik, ingress, märken, ämnen).
// Stoppar aldrig en publicering. Testa: node verktyg/sokindex.mjs --test (skriver till /tmp/sokindex.json)
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { arPublicerad } from "./publicering.mjs";
import { BILAR } from "../netlify/lib/bilar.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEST = process.argv.includes("--test");
const TECKEN = { amp: "&", quot: '"', lt: "<", gt: ">", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", aring: "å", auml: "ä", ouml: "ö", eacute: "é" };
const text = html => html
  .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&([a-z]+);/gi, (m, n) => TECKEN[n] ?? " ")
  .replace(/\s+/g, " ").trim();

try {
  const { artiklar = [] } = JSON.parse(await readFile(path.join(ROOT, "artiklar.json"), "utf-8"));
  const ut = [];
  for (const a of artiklar.filter(a => arPublicerad(a))) {
    let t = "";
    try {
      const sida = path.join(ROOT, "artiklar", a.slug, "index.html");
      const html = await readFile(sida, "utf-8");
      // Skyddsnät: glömdes sökrutans skript i en ny artikel läggs det in här.
      if (!html.includes("/js/sok.js") && !TEST) await writeFile(sida, html.replace("</head>", '<script src="/js/sok.js" defer></script>\n</head>'));
      // Bara själva artikeln: från <div class="art"> till knapparna och "Läs också" i slutet.
      const start = html.search(/<(div|article|section|main)[^>]*class="art"/);
      if (start >= 0) {
        const slut = html.slice(start).search(/<div class="(slut|relaterat)"/);
        t = text(slut > 0 ? html.slice(start, start + slut) : html.slice(start).split("<footer")[0]);
      }
    } catch {}
    if (!t) console.log(`  sökindex: ingen brödtext för ${a.slug}`);
    ut.push({ slug: a.slug, rubrik: a.rubrik, ingress: a.ingress, datum: a.datum, kategori: a.kategori, bild: a.bild, marken: a.marken, amnen: a.amnen, film: a.film, text: t });
  }
  const fil = TEST ? "/tmp/sokindex.json" : path.join(ROOT, "sokindex.json");
  await writeFile(fil, JSON.stringify({ artiklar: ut, sidor: BILAR.map(b => ({ u: `/agarbetyg/${b.id}/`, r: `${b.namn}: så tycker ägarna`, i: "Betyg, kostnad och brister", o: b.alias.join(" ") + " ägare betyg" })) }));
  console.log(`Sökindex: ${ut.length} artiklar -> ${fil}`);
} catch (e) {
  console.log("Sökindexet hoppades över:", e.message);
}
