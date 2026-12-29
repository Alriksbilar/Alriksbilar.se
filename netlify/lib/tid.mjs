// Svensk tid för tidsstyrda artiklar. Används av verktyg/publicering.mjs (bygget) och netlify/functions/publiceringsklocka.mjs.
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
