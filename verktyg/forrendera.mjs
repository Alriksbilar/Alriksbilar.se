// Förrenderar startsidan och artikellistan vid varje publicering hos Netlify (build command i netlify.toml).
//
// Varför: rutorna på startsidan (senaste filmen, Bilnytt, artiklar, Veckans fråga, podden, Veckans nya bil)
// fylls annars bara av JavaScript i webbläsaren. Sökmotorer, länkförhandsvisningar (Facebook, LinkedIn, sms)
// och AI-sökare ser då "Laddar …" eller tomma rutor. Skriptet skriver in samma HTML direkt i sidan, så att
// innehållet finns från början. JavaScriptet på sidan hämtar sedan färskt innehåll och ersätter det som vanligt.
//
// Innehållsfilerna (nyheter.json, poll.json, podd.json, veckansbil.json) uppdateras utan ny publicering,
// så den inbyggda versionen är den som gällde vid senaste publiceringen – besökarna ser ändå alltid det senaste.
//
// Skriptet får aldrig stoppa en publicering: allt är inlindat i try/catch och det avslutar alltid med kod 0.
// Kör lokalt med:  node verktyg/forrendera.mjs --test   (skriver till /tmp i stället för att ändra filerna)

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEST = process.argv.includes("--test");
const KANAL = "UCU-4UJDGqQWK5Iv4wXDlzGQ"; // Alriks Bilar

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const avkoda = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const dag = d => new Date(String(d).slice(0, 10) + "T12:00:00Z");
const fmt = d => d ? dag(d).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" }) : "";
const fmtKort = d => d ? dag(d).toLocaleDateString("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" }).replace(".", "") : "";
const fmtDagManad = d => d ? dag(d).toLocaleDateString("sv-SE", { day: "numeric", month: "long", timeZone: "Europe/Stockholm" }) : "";
const tid = (d, text) => `<time datetime="${esc(String(d).slice(0, 10))}">${esc(text)}</time>`;

async function lasJson(fil) {
  try { return JSON.parse(await readFile(path.join(ROOT, fil), "utf-8")); } catch { return null; }
}

// Ersätter innehållet i elementet med id="…". Behållarna är tomma (eller har en enkel platshållare) i källfilen.
function fyll(html, id, inner, { visa = false } = {}) {
  const re = new RegExp(`(<([a-z0-9]+)\\b[^>]*\\bid="${id}"[^>]*>)([\\s\\S]*?)(</\\2>)`);
  const m = html.match(re);
  if (!m) { console.log(`  (hittade inte #${id})`); return html; }
  let start = m[1];
  if (visa) start = start.replace(/\s+hidden(?=[\s>])/, "");
  return html.replace(m[0], start + inner + m[4]);
}
function visaElement(html, id) {
  return html.replace(new RegExp(`(<[a-z0-9]+\\b[^>]*\\bid="${id}"[^>]*?)\\s+hidden(?=[\\s>])`), "$1");
}

// Senaste långa filmerna från YouTube (spellistan UULF… innehåller bara långa filmer, inga shorts)
async function filmerRss() {
  try {
    const ctrl = AbortSignal.timeout(8000);
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${KANAL.slice(2)}`, { signal: ctrl });
    if (!r.ok) return [];
    const xml = await r.text();
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
      id: (e.match(/<yt:videoId>(.*?)<\/yt:videoId>/) || [])[1],
      titel: avkoda((e.match(/<title>(.*?)<\/title>/) || [])[1] || ""),
      datum: ((e.match(/<published>(.*?)<\/published>/) || [])[1] || "").slice(0, 10),
    })).filter(v => v.id).sort((a, b) => b.datum.localeCompare(a.datum));
  } catch { return []; }
}

// YouTubes RSS krånglar ibland. Försök två gånger, och fråga annars sajtens egen /api/videos (som har reservlistor).
async function filmer() {
  for (let i = 0; i < 2; i++) { const f = await filmerRss(); if (f.length) return f; }
  try {
    const r = await fetch("https://alriksbilar.se/api/videos", { signal: AbortSignal.timeout(10000) });
    if (r.ok) { const d = await r.json(); if (d.svenska?.length) return d.svenska; }
  } catch {}
  return [];
}

const filmKort = v => `<button class="film" data-id="${esc(v.id)}">
    <div class="thumb"><span class="fb"><img src="img/logo-alriks-bilar.png" alt="" style="position:static;width:64px;height:64px;border-radius:50%;box-shadow:0 0 0 3px var(--yellow)"></span>
      <img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="mini"></span></div>
    <div class="t">${esc(v.titel)}</div>
    ${v.datum ? `<div class="dt">${tid(v.datum, fmt(v.datum))}</div>` : ""}
  </button>`;

async function startsidan(artiklar) {
  const fil = path.join(ROOT, "index.html");
  let s = await readFile(fil, "utf-8");

  // Senaste filmen + fler filmer
  const f = await filmer();
  if (f.length) {
    const [senaste, ...ovriga] = f;
    s = s.replace(/(<img id="posterImg" src=")[^"]*(")/, `$1https://i.ytimg.com/vi/${senaste.id}/maxresdefault.jpg$2`);
    s = s.replace(/(<img id="posterImg" src="[^"]*" alt=")[^"]*(")/, `$1${esc(senaste.titel)}$2`);
    s = s.replace(/<img id="posterImg"/, `<img id="posterImg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${senaste.id}/hqdefault.jpg'"`);
    s = fyll(s, "nowTitle", esc(senaste.titel));
    s = fyll(s, "nowMeta", tid(senaste.datum, fmt(senaste.datum)));
    s = fyll(s, "films", "\n" + ovriga.slice(0, 5).map(filmKort).join("\n") + "\n");
    console.log(`  filmer: ${f.length} (senaste: ${senaste.titel})`);
  } else console.log("  filmer: kunde inte hämtas från YouTube – lämnas åt JavaScript");

  // Artiklar
  if (artiklar.length) {
    const [a0, ...rest] = artiklar;
    s = fyll(s, "senArt", `<img src="${esc(a0.bild)}" alt="" loading="lazy"><span><small>Senaste artikeln · ${tid(a0.datum, fmtDagManad(a0.datum))} · ${esc(a0.kategori)}</small><b>${esc(a0.rubrik)}</b></span><span class="pil">Läs →</span>`, { visa: true });
    s = s.replace(/(<a class="senart" id="senArt")/, `$1 href="/artiklar/${esc(a0.slug)}/"`);
    const fler = rest.slice(0, 4);
    if (fler.length) s = fyll(s, "senArtFler", fler.map(x => `<a class="senart liten" href="/artiklar/${esc(x.slug)}/"><img src="${esc(x.bild)}" alt="" loading="lazy"><span><small>${tid(x.datum, fmtDagManad(x.datum))} · ${esc(x.kategori)}</small><b>${esc(x.rubrik)}</b></span><span class="pil">Läs →</span></a>`).join(""), { visa: true });
    const lista = artiklar.slice(5, 9);
    if (lista.length) {
      s = fyll(s, "artLista", lista.map(x => `
    <a class="art-kort" href="/artiklar/${esc(x.slug)}/">
      <img src="${esc(x.bild)}" alt="" loading="lazy">
      <div class="ak"><div class="ad">${tid(x.datum, fmtDagManad(x.datum))} · ${esc(x.kategori)}</div><h3>${esc(x.rubrik)}</h3></div>
    </a>`).join(""));
      s = visaElement(s, "artiklar");
    }
  }

  // Bilnytt
  const n = await lasJson("nyheter.json");
  if (n?.nyheter?.length) {
    s = fyll(s, "tgDate", fmtKort(n.uppdaterad));
    if (n.tema) s = fyll(s, "tgTitle", esc(n.tema));
    s = fyll(s, "news", n.nyheter.map(x => `
    <li>
      <div class="d">${x.land ? esc(x.land) + " · " : ""}${esc(x.kalla)}</div>
      <div class="r">${esc(x.rubrik)}</div>
      <div class="b"><em>Betyder</em>${esc(x.betyder)}</div>
      <div class="k"><a href="${esc(x.url)}" target="_blank" rel="noopener">Läs källan →</a></div>
    </li>`).join(""));
  }

  // Veckans fråga (knapparna blir klickbara när JavaScriptet laddat)
  const q = await lasJson("poll.json");
  if (q?.fraga && q.alternativ?.length) {
    s = fyll(s, "pollFraga", esc(q.fraga));
    s = fyll(s, "pollBody", '<div class="poll-opts">' + q.alternativ.map((a, i) =>
      `<button class="poll-opt" data-i="${i}"><b>${esc(a.kort)}</b><span>${esc(a.text)}</span></button>`).join("") +
      '</div><p class="poll-note">Rösta – sedan ser du vad alla andra tycker.</p>');
  }

  // Podden
  const p = await lasJson("podd.json");
  if (p?.avsnitt?.length) {
    const [e, ...aldre] = p.avsnitt;
    s = fyll(s, "poddBody", `
    <div class="ep-latest">
      <div class="lbl">Senaste avsnittet · ${tid(e.datum, fmtKort(e.datum))} · ${esc(e.langd)}</div>
      <div class="t">${esc(e.titel)}</div>
      ${e.text ? `<p>${esc(e.text)}</p>` : ""}
      <a class="btn yellow" href="${esc(e.url)}" target="_blank" rel="noopener">▶ Lyssna</a>
      ${e.sida ? `<a class="btn line" style="color:#fff;margin-left:8px" href="${esc(e.sida)}">Läs sammanfattningen</a>` : ""}
    </div>
    <ul class="ep-older">${aldre.map(a => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.titel)}</a><span>${tid(a.datum, fmtKort(a.datum))} · ${esc(a.langd)}</span></li>`).join("")}</ul>
    <a class="all" href="${esc(p.showUrl)}" target="_blank" rel="noopener">Alla avsnitt på Spotify →</a>`);
  }

  // Veckans nya bil (samma uppbyggnad som i index.html)
  const b = await lasJson("veckansbil.json");
  if (b?.publicerad && b.rubrik) {
    const ok = u => /^https?:\/\/|^\//.test(u || "");
    const stycken = String(b.text || "").split(/\n\s*\n/).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join("");
    const fakta = (b.fakta || []).map(x => `<div><dt>${esc(x.etikett)}</dt><dd>${esc(x.varde)}</dd></div>`).join("");
    const kallor = (b.kallor || []).filter(k => /^https?:\/\//.test(k.url || "")).map(k => `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.namn || k.url)}</a>`).join(" · ");
    const bild = ok(b.bild) ? `<img src="${esc(b.bild)}" alt="${esc((b.marke || "") + " " + (b.modell || ""))}" loading="lazy" onerror="this.remove()">` : "";
    const extra = (b.extraBilder || []).filter(x => ok(x.src)).slice(0, 2).map(x => `<img src="${esc(x.src)}" alt="${esc(x.alt || "")}" loading="lazy" onerror="this.remove()">`).join("");
    const artikel = /^\/artiklar\//.test(b.artikel || "") ? b.artikel : "";
    s = fyll(s, "vbilKicker", esc([b.vecka ? `Vecka ${b.vecka}` : "", fmt(b.datum)].filter(Boolean).join(" · ") || "Varje onsdag"));
      const harArtikel = !!artikel;
    const kortCitat = (t => {
      const meningar = String(t || "").match(/[^.!?]+[.!?]+/g) || [String(t || "")];
      let ut = meningar[0].trim();
      if (ut.length < 60 && meningar[1] && (ut + " " + meningar[1].trim()).length <= 170) ut += " " + meningar[1].trim();
      return ut;
    })(b.alriksRad);
    const lank = (inner, cls) => harArtikel ? `<a class="${cls}" href="${esc(artikel)}">${inner}</a>` : `<div class="${cls}">${inner}</div>`;
    const kortHtml = `
      <div class="vbil-topp">
        ${lank(`${bild}<div class="namn">${esc(b.marke || "")}<br>${esc(b.modell || "")}</div>${bild && b.bildkalla ? `<span class="credit">${esc(b.bildkalla)}</span>` : ""}`, "vbil-bild")}
        <div class="vbil-text">
          <div class="vbil-markning">${esc([b.marke, b.modell].filter(Boolean).join(" "))}</div>
          <h3>${harArtikel ? `<a href="${esc(artikel)}">${esc(b.rubrik)}</a>` : esc(b.rubrik)}</h3>
          ${b.ingress ? `<p class="ingress">${esc(b.ingress)}</p>` : ""}
          ${harArtikel ? "" : stycken}
          ${b.vadBetyder ? `<div class="vbil-betyder"><b>Vad betyder det?</b>${esc(b.vadBetyder)}</div>` : ""}
          ${harArtikel ? `<a class="btn yellow vbil-las" href="${esc(artikel)}">Läs hela artikeln →</a>` : ""}
        </div>
      </div>
      ${fakta ? `<dl class="vbil-fakta">${fakta}</dl>` : ""}
      ${b.alriksRad ? `<div class="vbil-alrik"><img src="/img/bakom-kameran.jpg" alt=""><div><b>Alrik:</b> <q>${esc(harArtikel ? kortCitat : b.alriksRad)}</q>${harArtikel && kortCitat.length < String(b.alriksRad).trim().length ? ` <a href="${esc(artikel)}#kommentar">Läs hela kommentaren →</a>` : ""}</div></div>` : ""}
      ${!harArtikel && kallor ? `<div class="vbil-kallor">Källor: ${kallor}</div>` : ""}`;
    s = fyll(s, "vbilKort", kortHtml);
    s = visaElement(s, "veckansbil");
  }

  await spara(fil, s);
}

// Artikellistan: alla kort med datum, kategori och ingress direkt i sidan
async function artikellistan(artiklar) {
  const fil = path.join(ROOT, "artiklar", "index.html");
  let s = await readFile(fil, "utf-8");
  if (!artiklar.length) return;
  s = fyll(s, "artLista", artiklar.map(a => `
    <a class="art-kort" href="/artiklar/${esc(a.slug)}/">
      <img src="${esc(a.bild)}" alt="" loading="lazy">
      <div class="ak"><div class="ad">${tid(a.datum, fmt(a.datum))} · ${esc(a.kategori)}</div><h3>${esc(a.rubrik)}</h3><p>${esc(a.ingress)}</p></div>
    </a>`).join(""));
  await spara(fil, s);
}

async function spara(fil, s) {
  if (TEST) {
    const ut = path.join("/tmp/forrendera", path.relative(ROOT, fil));
    await mkdir(path.dirname(ut), { recursive: true });
    await writeFile(ut, s);
    console.log(`  (test) skrev ${ut}`);
  } else {
    await writeFile(fil, s);
    console.log(`  skrev ${path.relative(ROOT, fil)}`);
  }
}

try {
  console.log("Förrenderar alriksbilar.se …");
  const artiklar = (await lasJson("artiklar.json"))?.artiklar || [];   // samma ordning som sidans JavaScript (nyast först)
  try { await startsidan(artiklar); } catch (e) { console.log("  startsidan hoppades över:", e.message); }
  try { await artikellistan(artiklar); } catch (e) { console.log("  artikellistan hoppades över:", e.message); }
  console.log("Klart.");
} catch (e) {
  console.log("Förrenderingen hoppades över:", e.message);
}
process.exit(0);
