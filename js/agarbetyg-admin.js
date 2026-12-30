// Dashboarden för Ägarbetyget (/agarbetyg/admin/). Hämtar alla svar en gång, allt sökande sker sedan i webbläsaren.
(() => {
  const $ = i => document.getElementById(i), API = '/api/agarbetyg-admin', FA = 10; // färre svar än FA märks ut
  let svar = [], urval = [], OMR = {}, visade = 25, ordning = { k: 'n', ned: true };
  const minne = { las: () => { try { return sessionStorage.getItem('ab-nyckel') || ''; } catch { return ''; } }, spara: v => { try { v ? sessionStorage.setItem('ab-nyckel', v) : sessionStorage.removeItem('ab-nyckel'); } catch { } } };
  const e = (t, txt, k) => { const x = document.createElement(t); if (txt != null) x.textContent = txt; if (k) x.className = k; return x; };
  const fel = t => { $('abFel').hidden = !t; $('abFel').textContent = t; };
  const fraga = async o => { const r = await fetch(API, { ...o, headers: { 'x-nyckel': $('n').value, 'content-type': 'application/json' } }), d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.fel || 'Svaren gick inte att hämta. Försök igen om en stund.'), { status: r.status }); return d; };

  const finns = v => v !== null && v !== undefined && v !== '';
  const sn = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
  const med = l => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const tal = (l, k) => l.map(s => s[k]).filter(finns);
  const hel = v => Math.round(v).toLocaleString('sv-SE'), dec = d => v => v.toLocaleString('sv-SE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const harText = s => !!(s.vet || s.bast || s.samst);
  const dagar = s => (Date.now() - new Date(s.skapad)) / 864e5;
  const milgrupp = s => !finns(s.mil) ? null : s.mil < 5000 ? 'Under 5 000 mil' : s.mil < 10000 ? '5 000–9 999 mil' : s.mil < 15000 ? '10 000–14 999 mil' : '15 000 mil och mer';

  // Varje fält går att både filtrera och dela upp jämförelsen på. f ger ett värde eller en lista.
  const FALT = {
    bilar: ['Modell och årsmodell', s => s.bil + (finns(s.artal) ? ' ' + s.artal : '')], bil: ['Modell', s => s.bil], marke: ['Märke', s => s.marke], drivmedel: ['Drivmedel', s => s.drivmedel], kop: ['Hur de har bilen', s => s.kop],
    generation: ['Generation', s => s.generation && `${s.bil}, ${s.generation}`], version: ['Version', s => s.version && `${s.bil}, ${s.version}`], igen: ['Välja igen', s => s.igen], fel: ['Har krånglat', s => s.fel],
    varfor: ['Därför valde de den', s => s.varfor], anv: ['Används till', s => s.anv], artal: ['Årsmodell', s => finns(s.artal) ? String(s.artal) : null], milg: ['Mätarställning', milgrupp], kvar: ['Har bilen kvar', s => s.kvar],
    period: ['Svarade', s => [dagar(s) <= 7 && 'Senaste veckan', dagar(s) <= 30 && 'Senaste månaden'].filter(Boolean)], text: ['Ägarens egna ord', s => !harText(s) ? null : s.visa ? 'Visas på sajten' : 'Väntar på dig']
  };
  const FORST = ['bil', 'artal', 'marke', 'drivmedel', 'kop'], val = Object.fromEntries(Object.keys(FALT).map(k => [k, '']));
  const av = (s, k) => [].concat(FALT[k][1](s) ?? []);
  const KOL = [
    ['n', 'Svar', l => l.length, hel], ['nojd', 'Nöjdhet av 5', l => sn(tal(l, 'nojd')), dec(1)], ['igen', 'Väljer igen', l => l.filter(s => s.igen === 'Ja').length / l.length * 100, v => hel(v) + ' %'],
    ['lopande', 'Kostnad kr/mån', l => med(tal(l, 'lopande')), hel], ['vardetapp', 'Värdetapp kr/år', l => med(tal(l, 'vardetapp')), hel], ['sommar', 'Mil sommar', l => med(tal(l, 'sommar')), hel], ['vinter', 'Mil vinter', l => med(tal(l, 'vinter')), hel],
    ['kwhSommar', 'kWh/mil sommar', l => med(tal(l, 'kwhSommar')), dec(2)], ['kwhVinter', 'kWh/mil vinter', l => med(tal(l, 'kwhVinter')), dec(2)], ['liter', 'Liter/mil', l => med(tal(l, 'liter')), dec(2)]
  ];
  const SORT = { 'Nyast först': (a, b) => b.andrad.localeCompare(a.andrad), 'Nöjdast först': (a, b) => b.nojd - a.nojd, 'Missnöjdast först': (a, b) => a.nojd - b.nojd, 'Dyrast i månaden': (a, b) => (b.lopande ?? -1) - (a.lopande ?? -1), 'Flest mil': (a, b) => (b.mil ?? -1) - (a.mil ?? -1), 'Modell A–Ö': (a, b) => a.bil.localeCompare(b.bil, 'sv') };
  // Det ägaren har fyllt i, i läsbar ordning: fält, rubrik, enhet.
  const DETALJ = [['generation', 'Generation'], ['version', 'Version'], ['exakt', 'Exakt version'], ['drivmedel', 'Drivmedel'], ['kop', 'Har bilen som'], ['istallet', 'Hade hellre valt'], ['anv', 'Används till'], ['varfor', 'Därför valde de den'], ['fel', 'Har krånglat'], ['artal', 'Årsmodell'], ['mil', 'Mätarställning', ' mil'], ['milar', 'Kör per år', ' mil'], ['sommar', 'Räckvidd sommar', ' mil'], ['vinter', 'Räckvidd vinter', ' mil'], ['kwhSommar', 'Förbrukning sommar', ' kWh/mil'], ['kwhVinter', 'Förbrukning vinter', ' kWh/mil'], ['liter', 'Förbrukning', ' l/mil'], ['soh', 'Batterihälsa', ' %'], ['lopande', 'Löpande kostnad', ' kr/mån'], ['pris', 'Betalade', ' kr'], ['kopar', 'Köpte den'], ['leasing', 'Leasing', ' kr/mån'], ['formanskostnad', 'Tjänstebil netto', ' kr/mån'], ['hyr', 'Batteriet är'], ['batterihyra', 'Batterihyra', ' kr/mån'], ['forsakring', 'Försäkring', ' kr/mån'], ['service', 'Service senaste året', ' kr'], ['rep', 'Reparationer senaste året', ' kr'], ['kvar', 'Har bilen kvar'], ['saldfor', 'Sålde för', ' kr'], ['saldar', 'Sålde den'], ['vardetapp', 'Värdetapp', ' kr/år'], ['skapad', 'Svarade'], ['andrad', 'Ändrade senast']];
  const ARTAL = ['artal', 'kopar', 'saldar'];

  const traff = (s, utom) => Object.keys(FALT).every(k => k === utom || !val[k] || av(s, k).includes(val[k]));
  const ord = () => $('sok').value.toLowerCase().split(/\s+/).filter(Boolean);
  const text = s => [s.bil, s.artal, s.marke, s.generation, s.version, s.exakt, s.istallet, s.vet, s.bast, s.samst, ...(s.fel || []), ...(s.varfor || []), s.kop, s.anv].filter(Boolean).join(' ').toLowerCase();
  const satt = (k, v) => { val[k] = v; visade = 25; rita(); };

  // Menyerna visar bara val som finns i resten av urvalet, med antal svar bakom.
  const menyer = o => {
    for (const [i, lista] of [['filter', FORST], ['filter2', Object.keys(FALT).filter(k => !FORST.includes(k))]]) {
      $(i).replaceChildren(...lista.map(k => {
        const antal = {}; svar.filter(s => traff(s, k) && o.every(x => text(s).includes(x))).forEach(s => av(s, k).forEach(v => { antal[v] = (antal[v] || 0) + 1; }));
        if (val[k] && !antal[val[k]]) antal[val[k]] = 0;
        const l = e('label', FALT[k][0]), m = e('select'); m.name = k; m.append(new Option('Alla', ''));
        Object.keys(antal).sort((a, b) => a.localeCompare(b, 'sv', { numeric: true })).forEach(v => m.append(new Option(`${v} (${antal[v]})`, v)));
        m.value = val[k]; m.onchange = () => { satt(k, m.value); document.querySelector(`select[name=${k}]`).focus(); }; l.append(m); return l;
      }));
    }
    const knapp = (t, f, k) => { const b = e('button', t, k); b.type = 'button'; b.onclick = f; return b; }, aktiva = Object.keys(val).filter(k => val[k]);
    $('valda').replaceChildren(...aktiva.map(k => knapp(`${FALT[k][0]}: ${val[k]} ✕`, () => satt(k, ''))), ...(aktiva.length || o.length ? [knapp('Rensa allt', () => { for (const k in val) val[k] = ''; $('sok').value = ''; visade = 25; rita(); }, 'rensa')] : []));
  };
  const staplar = (id, l, max, enhet, tomt) => $(id).replaceChildren(...(l.length ? l.map(([n, v, t]) => { const r = e('div', null, 'ab-rad'), i = e('i'); i.style.setProperty('--p', v / max * 100 + '%'); r.append(e('span', n), i, e('b', t)); return r; }) : [e('p', tomt, 'ab-nb')]));
  const rakna = k => { const med = urval.filter(s => s[k]?.length), a = {}; med.forEach(s => s[k].forEach(v => { a[v] = (a[v] || 0) + 1; })); return Object.entries(a).sort((x, y) => y[1] - x[1]).map(([n, v]) => [n, v, `${v} av ${med.length}`]); };

  const talrutor = () => {
    const n = urval.length, vantar = svar.filter(s => harText(s) && !s.visa).length, ruta = (v, t, f) => { const d = e(f ? 'button' : 'div'); if (f) { d.type = 'button'; d.onclick = f; } d.append(e('b', v), t); return d; };
    const ja = urval.filter(s => s.igen === 'Ja').length, l = tal(urval, 'lopande');
    $('tal').replaceChildren(ruta(n === svar.length ? hel(n) : `${hel(n)} av ${hel(svar.length)}`, 'svar i urvalet'), ruta(n ? dec(1)(sn(tal(urval, 'nojd'))) : '–', 'nöjdhet i snitt, av 5'), ruta(n ? hel(ja / n * 100) + ' %' : '–', `skulle välja bilen igen (${ja} av ${n})`),
      ruta(l.length ? hel(med(l)) + ' kr' : '–', `löpande kostnad i månaden, median (${l.length} svar)`), ruta(hel(urval.filter(s => dagar(s) <= 7).length), 'nya senaste veckan'),
      ...(vantar ? [ruta(hel(vantar), vantar === 1 ? 'text väntar på ditt ja' : 'texter väntar på ditt ja', () => { for (const k in val) val[k] = ''; $('sok').value = ''; satt('text', 'Väntar på dig'); $('svarRubrik').scrollIntoView({ behavior: 'smooth' }); })] : []));
  };
  const tabell = () => {
    const k = $('grupp').value, g = {}; urval.forEach(s => av(s, k).forEach(v => (g[v] ||= []).push(s)));
    const kol = KOL.filter(c => Object.values(g).some(l => c[2](l) !== null)), rader = Object.entries(g).map(([namn, l]) => ({ namn, ...Object.fromEntries(kol.map(c => [c[0], c[2](l)])) }));
    if (ordning.k !== 'namn' && !kol.some(c => c[0] === ordning.k)) ordning = { k: 'n', ned: true };
    const o = ordning.ned ? -1 : 1; rader.sort((a, b) => ordning.k === 'namn' ? o * a.namn.localeCompare(b.namn, 'sv', { numeric: true }) : (a[ordning.k] === null) - (b[ordning.k] === null) || o * (a[ordning.k] - b[ordning.k]) || a.namn.localeCompare(b.namn, 'sv', { numeric: true }));
    const hr = e('tr'); for (const [id, t] of [['namn', FALT[k][0]], ...kol]) { const th = e('th'), nu = ordning.k === id, b = e('button', t + (nu ? ordning.ned ? ' ↓' : ' ↑' : '')); b.onclick = () => { ordning = { k: id, ned: nu ? !ordning.ned : id !== 'namn' }; tabell(); }; if (nu) th.setAttribute('aria-sort', ordning.ned ? 'descending' : 'ascending'); th.append(b); hr.append(th); }
    const kropp = e('tbody'); for (const r of rader) { const tr = e('tr'), td = e('td'), b = e('button', r.namn); b.onclick = () => satt(k, r.namn); td.append(b); if (r.n < FA) td.append(e('small', 'få svar')); tr.append(td, ...kol.map(c => e('td', r[c[0]] === null ? '–' : c[3](r[c[0]])))); kropp.append(tr); }
    const h = e('thead'); h.append(hr); $('tabell').replaceChildren(h, kropp); if (!rader.length) $('tabell').replaceChildren(e('caption', 'Inget svar passar det här urvalet.'));
  };
  const kort = s => {
    const k = e('article', null, 'ab-kort da-svar'); k.append(e('h3', `${s.bil}${finns(s.artal) ? ' ' + s.artal : ''} · ${dec(1)(s.nojd)} av 5 · välja igen: ${s.igen}`), e('p', [s.version, s.kop, finns(s.mil) && hel(s.mil) + ' mil', s.skapad?.slice(0, 10)].filter(Boolean).join(' · '), 'ab-nb'));
    for (const [f, t] of [['vet', 'Önskar jag hade vetat'], ['bast', 'Bäst'], ['samst', 'Sämst']]) if (s[f]) { const p = e('p'); p.append(e('b', t + ': '), s[f]); k.append(p); }
    const d = e('details'), dl = e('dl'); d.append(e('summary', 'Alla uppgifter'), dl);
    const rad = (t, v) => { const x = e('div'); x.append(e('dt', t), e('dd', v)); dl.append(x); };
    for (const [f, t, enhet = ''] of DETALJ) { const v = s[f]; if (!finns(v) || (Array.isArray(v) && !v.length)) continue; rad(t, Array.isArray(v) ? v.join(', ') : typeof v === 'number' && !ARTAL.includes(f) ? v.toLocaleString('sv-SE') + enhet : f === 'skapad' || f === 'andrad' ? v.slice(0, 10) : String(v)); }
    for (const [o, v] of Object.entries(s.omr || {})) rad('Betyg ' + (OMR[o] || o).toLowerCase(), dec(1)(v));
    k.append(d);
    if (harText(s)) { const c = e('button', s.visa ? 'Dölj texten på sajten' : 'Visa texten på sajten', 'ab-lank'); c.onclick = async () => { try { s.visa = (await fraga({ method: 'POST', body: JSON.stringify({ id: s.id, modell: s.modell, visa: !s.visa }) })).visa; fel(''); rita(); } catch (x) { fel(x.message); } }; k.append(c); }
    const b = e('button', 'Ta bort svaret', 'ab-lank'); b.onclick = async () => { if (b.dataset.saker !== '1') { b.dataset.saker = '1'; b.textContent = 'Säker? Klicka igen för att ta bort för gott'; return; } try { await fraga({ method: 'DELETE', body: JSON.stringify({ id: s.id, modell: s.modell }) }); svar = svar.filter(x => x !== s); fel(''); rita(); } catch (x) { fel(x.message); } }; k.append(b);
    return k;
  };
  const lista = () => { urval.sort(SORT[$('sort').value]); $('svarRubrik').textContent = `Svaren (${hel(urval.length)})`; $('svar').replaceChildren(...(urval.length ? urval.slice(0, visade).map(kort) : [e('p', 'Inget svar passar det här urvalet. Ta bort ett filter eller sök på något annat.')])); $('fler').hidden = urval.length <= visade; };
  const rita = () => {
    const o = ord(); urval = svar.filter(s => traff(s) && o.every(x => text(s).includes(x)));
    menyer(o); talrutor(); tabell(); lista();
    staplar('omr', Object.keys(OMR).map(k => [k, urval.map(s => s.omr?.[k]).filter(finns)]).filter(x => x[1].length).map(([k, l]) => [OMR[k], sn(l), dec(1)(sn(l))]).sort((a, b) => b[1] - a[1]), 5, '', 'Ingen i urvalet har betygsatt delarna.');
    for (const k of ['fel', 'varfor']) { const l = rakna(k); staplar(k, l, l[0]?.[1] || 1, '', 'Ingen i urvalet har svarat på det.'); }
    const on = {}; svar.filter(s => s.modell === 'annan' && !s.hemma).forEach(s => { const n = s.bil, i = n.toLowerCase(); (on[i] ||= [n, 0])[1]++; });
    const l = Object.values(on).sort((a, b) => b[1] - a[1]).slice(0, 12); staplar('onskat', l.map(([n, v]) => [n, v, String(v)]), l[0]?.[1] || 1, '', 'Ingen har föreslagit en bil än.');
  };

  const oppna = async () => { fel(''); try { const d = await fraga({}); svar = d.svar; OMR = d.omraden; minne.spara($('n').value); $('f').hidden = true; $('panel').hidden = $('knappar').hidden = false; rita(); } catch (x) { if (x.status === 401) { minne.spara(''); $('f').hidden = false; } fel(x.message); } };
  Object.entries(FALT).filter(([k]) => !['period', 'text'].includes(k)).forEach(([k, [t]]) => $('grupp').append(new Option(t, k))); Object.keys(SORT).forEach(t => $('sort').append(new Option(t)));
  $('f').onsubmit = v => { v.preventDefault(); oppna(); }; $('hamta').onclick = oppna; $('grupp').onchange = tabell; $('sort').onchange = lista; $('fler').onclick = () => { visade += 25; lista(); };
  let vanta; $('sok').oninput = () => { clearTimeout(vanta); vanta = setTimeout(() => { visade = 25; rita(); }, 200); };
  // Gör en Excel-fil (csv) av en lista med svar.
  const tillExcel = (lista, namn) => {
    const omr = Object.keys(OMR), f = ['id', 'marke', 'bil', ...DETALJ.map(x => x[0]), 'nojd', 'igen', 'vet', 'bast', 'samst'], rub = { id: 'Id', marke: 'Märke', bil: 'Modell', nojd: 'Nöjdhet', igen: 'Välja igen', vet: 'Önskar jag hade vetat', bast: 'Bäst', samst: 'Sämst', ...Object.fromEntries(DETALJ.map(([k, t, n]) => [k, t + (n ? ` (${n.trim()})` : '')])) };
    // Apostrof före = + - @ så att Excel aldrig tolkar en läsares text som en formel.
    const c = v => { let t = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : Array.isArray(v) ? v.join(', ') : String(v); if (typeof v !== 'number' && /^[=+\-@\t]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const r = [[...f.map(k => rub[k]), ...omr.map(o => 'Betyg ' + OMR[o].toLowerCase())].map(c).join(';'), ...lista.map(s => [...f.map(k => s[k]), ...omr.map(o => s.omr?.[o])].map(c).join(';'))];
    const a = e('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + r.join('\r\n')], { type: 'text/csv' })); a.download = `${namn}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  };
  $('csv').onclick = () => tillExcel(urval, 'agarbetyg');
  // Säkerhetskopia: hämtar alla svar på nytt och sparar alla, oavsett filter och sökning.
  $('kopia').onclick = async () => { fel(''); try { const d = await fraga({}); svar = d.svar; OMR = d.omraden; rita(); tillExcel(svar, 'agarbetyg-sakerhetskopia'); } catch (x) { fel(x.message); } };
  if (minne.las()) { $('n').value = minne.las(); oppna(); }
})();
