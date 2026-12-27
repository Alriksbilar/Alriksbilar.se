// Bygger en egen sida per bil i Ägarbetyget (/agarbetyg/<id>/) av agarbetyg/index.html och netlify/lib/bilar.mjs,
// och lägger dem i sitemap.xml. Körs i Netlifys build, filerna skapas bara i byggkopian. Stoppar aldrig en publicering.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BILAR } from "../netlify/lib/bilar.mjs";
const ROOT = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
try {
  const mall = await readFile(path.join(ROOT, "agarbetyg/index.html"), "utf-8");
  const info = mall.match(/<section class="ab-info">[\s\S]*?<\/section>/)[0];
  let karta = await readFile(path.join(ROOT, "sitemap.xml"), "utf-8");
  for (const b of BILAR) {
    const url = `https://alriksbilar.se/agarbetyg/${b.id}/`, titel = `${b.namn}: så tycker ägarna – betyg, kostnad och brister`;
    const besk = `Vad tycker de som har en ${b.namn}? Ägarnas betyg, verklig förbrukning, vad bilen kostar i månaden, vad som krånglar och om de skulle välja den igen.`;
    const kropp = `<div class="art-top" style="padding-bottom:30px">
  <div class="wrap">
    <div class="kicker"><a class="pb-etikett" href="/planboken/">Plånboken</a><a href="/agarbetyg/" style="text-decoration:none">Ägarbetyget</a></div>
    <h1>${b.namn}: så tycker ägarna</h1>
    <p class="ab-in">Jag testar en bil i några veckor. De här har levt med den. Läs innan du köper.</p>
    <p class="ab-vag" style="margin:0"><a class="btn yellow" href="/agarbetyg/#${b.id}">Har du en? Sätt betyg!</a></p>
  </div>
</div>

<main class="ab wrap" id="ab">
  <p id="abFel" class="ab-fel" role="alert" hidden></p>
  <section id="resultat"><p>Hämtar ägarnas betyg …</p></section>
  ${info}
</main>`;
    const html = mall
      .replace(/<title>.*?<\/title>/, `<title>${titel} – Alriks Bilar</title>`)
      .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, `$1${besk}`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${titel}`)
      .replace(/https:\/\/alriksbilar\.se\/agarbetyg\/(?=")/g, url)
      .replace("<body>", `<body data-bil="${b.id}">`)
      .replace(/<div class="art-top"[\s\S]*<\/main>/, () => kropp);
    await mkdir(path.join(ROOT, "agarbetyg", b.id), { recursive: true });
    await writeFile(path.join(ROOT, "agarbetyg", b.id, "index.html"), html);
    if (!karta.includes(url)) karta = karta.replace("</urlset>", `  <url><loc>${url}</loc></url>\n</urlset>`);
  }
  await writeFile(path.join(ROOT, "sitemap.xml"), karta);
  console.log(`Ägarbetyget: ${BILAR.length} bilsidor`);
} catch (e) { console.log("Ägarbetygets bilsidor hoppades över:", e.message); }
