// Ägarbetyget: formulär och resultat. Bilar och frågor kommer från /api/agarbetyg (netlify/lib/bilar.mjs).
(() => {
  const $ = id => document.getElementById(id), API = '/api/agarbetyg', MINNE = 'agarbetyg';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sv = n => String(n).replace('.', ','), kr = n => Math.round(n).toLocaleString('sv-SE');
  const VET = 'Vet inte';
  let D, bil = null, el = true, ankVarnad = false;
  const val = {}; // valda knappar
  let minne = {}; try { minne = JSON.parse(localStorage.getItem(MINNE)) || {}; } catch {}
  let artal = null; // årsmodellen. Ingår i nyckeln: två Golf av olika årsmodell är två bilar.
  const nyckel = () => (bil.id === 'annan' ? 'annan ' + ($('annanMarke').value + ' ' + $('annanModell').value).trim().toLowerCase() : bil.id) + ' ' + artal;
  const kom = () => { try { localStorage.setItem(MINNE, JSON.stringify(minne)); } catch {} };

  const fel = t => { $('abFel').hidden = !t; $('abFel').textContent = t || ''; };
  const knappar = (id, lista, cb, flera) => {
    const e = $(id); val[id] = flera ? [] : null;
    e.innerHTML = lista.map((x, i) => `<button type="button" aria-pressed="false" data-i="${i}"><b>${esc(x.namn ?? x)}</b>${x.info ? `<small>${esc(x.info)}</small>` : ''}</button>`).join('');
    e.onclick = v => {
      const b = v.target.closest('button'); if (!b) return;
      fel(''); const x = lista[b.dataset.i], pa = b.getAttribute('aria-pressed') !== 'true';
      if (flera) { b.setAttribute('aria-pressed', pa); val[id] = pa ? [...val[id], x] : val[id].filter(y => y !== x); }
      else { for (const c of e.children) c.setAttribute('aria-pressed', c === b); val[id] = x; cb?.(x); }
    };
  };
  const reglage = (id, lista, hoppa) => {
    const e = $(id);
    e.innerHTML = lista.map(o => `<div class="ab-q tom" data-o="${o.id}"><div class="ab-qt"><label for="r-${o.id}">${esc(o.namn)}</label><output for="r-${o.id}">Ej svarat</output></div>${o.info ? `<p>${esc(o.info)}</p>` : ''}<input type="range" id="r-${o.id}" min="0" max="5" step="0.5" value="2.5"><div class="ab-en"><span>Missnöjd</span><span>Supernöjd</span></div>${hoppa ? '<button type="button" class="ab-lank">Vet inte, hoppa över</button>' : ''}</div>`).join('');
    const satt = r => { const q = r.closest('.ab-q'); q.classList.remove('tom'); r.style.setProperty('--p', r.value * 20 + '%'); q.querySelector('output').textContent = sv(r.value); fel(''); };
    e.oninput = v => satt(v.target);
    e.onclick = v => {
      if (v.target.type === 'range') satt(v.target);
      if (v.target.className === 'ab-lank') { const q = v.target.closest('.ab-q'); q.classList.add('tom'); q.querySelector('output').textContent = 'Hoppar över'; q.querySelector('input').style.setProperty('--p', '0%'); }
    };
  };
  const betyg = id => Object.fromEntries([...document.querySelectorAll(`#${id} .ab-q:not(.tom)`)].map(q => [q.dataset.o, +q.querySelector('input').value]));
  // Decimaltal med rimlighetskoll: fångar kWh/100 km och km i stället för mil.
  const rimlig = (id, min, max, hjalp) => { const t = $(id).value.trim(); if (!t || $(id).closest('[hidden]')) return null; const n = Number(t.replace(/\s/g, '').replace(',', '.')); if (!(n >= min && n <= max)) { $(id).focus(); throw new Error(hjalp); } return n; };
  const siffra = id => $(id).value.replace(/[^\d]/g, '') || null;

  const mejlat = {}; // bilar man redan bett om mejl för, under det här besöket
  const nollstall = () => { $('mejlForm').hidden = $('mejlKlart').hidden = true; $('tack').hidden = $('langForm').hidden = true; $('skicka1').hidden = false; ankVarnad = false; };
  const visaKort = () => { $('kortDel').hidden = false; };
  // Efter generation och version: fråga om drivmedel om bilen finns med flera.
  const visaDriv = () => {
    if (bil.drivmedel.length === 1) return visaKort();
    $('drivDel').hidden = false; $('kortDel').hidden = true; knappar('bildriv', bil.drivmedel, visaKort);
  };
  const drivs = () => bil.id === 'annan' ? val.drivmedel : bil.drivmedel.length === 1 ? bil.drivmedel[0] : val.bildriv;
  const valjBil = b => {
    bil = b; artal = null; nollstall(); $('annanDel').hidden = b.id !== 'annan'; $('arDel').hidden = false;
    for (const i of ['annanDriv', 'genDel', 'batDel', 'drivDel', 'kortDel']) $(i).hidden = true;
    const i_ar = new Date().getFullYear() + 1, fran = Math.min(...(b.gen || [{ fran: 1950 }]).map(g => g.fran ?? 1950)), till = Math.min(i_ar, Math.max(...(b.gen || [{}]).map(g => g.till ?? i_ar)));
    $('artal').innerHTML = '<option value="">Välj årsmodell</option>' + Array.from({ length: till - fran + 1 }, (_, i) => `<option>${till - i}</option>`).join('');
    $('artal').onchange = e => {
      const gammal = $('tack').hidden ? null : nyckel(), id = gammal && minne[gammal]; // rättar man året direkt efter att man svarat följer svaret med
      artal = +e.target.value || null; fel('');
      if (id && artal) { delete minne[gammal]; minne[nyckel()] = id; kom(); }
      nollstall(); valjGen();
    };
  };
  // Årsmodellen avgör generationen. Bara vid ett modellskifte får ägaren välja.
  const valjGen = () => {
    const b = bil, annan = b.id === 'annan', gen = annan ? [] : b.gen.filter(g => artal >= (g.fran ?? 0) && artal <= (g.till ?? Infinity));
    for (const i of ['annanDriv', 'genDel', 'batDel', 'drivDel', 'kortDel']) $(i).hidden = true;
    val.gen = val.version = null;
    if (!artal) return;
    if (annan) { $('annanDriv').hidden = false; return visaKort(); }
    $('genDel').hidden = false;
    knappar('gen', gen.length === 1 ? gen : [...gen, { id: null, namn: VET }], g => {
      val.version = null; $('drivDel').hidden = true;
      if (g.version?.length > 1) { $('batDel').hidden = false; $('kortDel').hidden = true; knappar('version', [...g.version, { namn: VET, info: 'Går bra, betyget räknas ändå' }], visaDriv); }
      else { $('batDel').hidden = true; val.version = g.version?.[0] || null; visaDriv(); }
    });
    $('genDel').querySelector('h2').textContent = gen.length === 1 ? 'Då har du den här' : 'Vilken av dem är din?';
    if (gen.length === 1) $('gen').children[0].click();
  };
  // Samma jämförelse som i netlify/lib/modeller.mjs: "modell y", "Model Y" och "tesla model-y" är samma bil.
  const lika = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/volkswagen/g, 'vw').replace(/mercedes[- ]benz/g, 'mercedes').replace(/modell\b/g, 'model').replace(/[^a-z0-9+#]/g, '');
  const antal = n => n === 1 ? '1 ägare har satt betyg' : `${n} ägare har satt betyg`;
  const SAKNAS = { id: 'annan', namn: 'Min bil saknas', info: 'Skriv in den själv och sätt betyg direkt' };
  // Berättar om bilen man skriver in redan finns, så att ingen tror att den är först.
  const annanInfo = () => {
    const n = lika($('annanMarke').value + $('annanModell').value), finns = n && D.bilar.find(b => [b.namn, ...b.alias].some(a => lika(a) === n)), f = n && D.forslag.find(x => lika(x.marke + x.modell) === n);
    $('annanInfo').innerHTML = finns ? `<b>${esc(finns.namn)} finns redan.</b> <button type="button" class="ab-lank">Välj den här</button>` : f?.n ? `<b>${antal(f.n)} på ${esc(f.marke + ' ' + f.modell)}.</b> Din årsmodell avgör vilka du jämförs med. När tillräckligt många har svarat får bilen en egen sida.` : f ? `<b>Du blir först med ${esc(f.marke + ' ' + f.modell)}.</b> När tillräckligt många har svarat får den en egen sida.` : 'Ditt svar sparas och räknas in när bilen läggs till. De bilar som flest har kommer först.';
    if (finns) $('annanInfo').querySelector('button').onclick = () => { $('sokbil').value = finns.namn; visaBilar(); $('bil').children[0].click(); };
  };
  // Bilarna att välja på. Tomt sökfält: alla, eller de sex med flest svar när listan blir lång. Annars de som passar det man skrivit.
  const visaBilar = () => {
    const q = $('sokbil').value.split(/\s+/).map(lika).filter(Boolean), hel = lika($('sokbil').value), n = b => D.statistik.find(s => s.id === b.id)?.n || 0;
    const passar = s => { const t = lika(s); return t.includes(hel) || q.every(o => t.includes(o)); }, egen = b => ({ ...b, info: n(b) ? antal(n(b)) : '' });
    let l = D.bilar.map(egen);
    if (hel) {
      const traff = [...l.filter(b => passar([b.namn, ...b.alias].join(' '))), ...D.forslag.filter(f => passar(f.marke + ' ' + f.modell)).map(f => ({ ...f, id: 'forslag', namn: f.marke + ' ' + f.modell, info: f.n ? antal(f.n) : 'Bli först att sätta betyg' }))];
      const rang = b => { const t = lika(b.namn); return t === hel || lika(b.modell) === hel ? 0 : t.endsWith(hel) ? 1 : 2; };
      l = traff.sort((a, b) => rang(a) - rang(b)).slice(0, 8);
    } else if (l.length > 8) l = [...l].sort((a, b) => n(b) - n(a)).slice(0, 6);
    knappar('bil', [...l, SAKNAS], x => {
      if (x.id !== 'annan') { $('annanMarke').value = x.marke; $('annanModell').value = x.modell || ''; }
      else if (hel && !l.length) { const [m, ...r] = $('sokbil').value.trim().split(/\s+/); $('annanMarke').value = m; $('annanModell').value = r.join(' '); }
      else $('annanMarke').value = $('annanModell').value = '';
      valjBil(x.id === 'forslag' ? SAKNAS : x); if (bil.id === 'annan') { $('annanFalt').hidden = x.id === 'forslag'; annanInfo(); }
    });
  };
  const samla = () => ({
    id: minne[nyckel()], modell: bil.id, artal, gen: val.gen?.id, version: val.version?.namn, drivmedel: drivs(), kop: val.kop, formanskostnad: siffra('formanskostnad'),
    annan: bil.id === 'annan' ? { marke: $('annanMarke').value, modell: $('annanModell').value, drivmedel: val.drivmedel } : undefined,
    nojd: betyg('nojd').nojd, igen: val.igen, istallet: $('istallet').value, webbplats: $('webbplats').value,
    ...($('langForm').hidden ? {} : {
      anv: val.anv, varfor: val.varfor, omr: betyg('omr'), fel: val.fel, hyr: val.hyr,
      pris: siffra('pris'), leasing: siffra('leasing'), batterihyra: siffra('batterihyra'), milar: siffra('milar'), forsakring: siffra('forsakring'), service: siffra('service'), saldar: siffra('saldar'), kopar: siffra('kopar'), rep: siffra('rep'), mil: siffra('mil'),
      sommar: rimlig('sommar', 1, 100, 'Räckvidden ska anges i mil, inte kilometer.'), vinter: rimlig('vinter', 1, 100, 'Räckvidden ska anges i mil, inte kilometer.'),
      kwhSommar: rimlig('kwhSommar', 0.5, 6, 'Förbrukningen ska anges i kWh per mil. 18 kWh/100 km blir 1,8.'), kwhVinter: rimlig('kwhVinter', 0.5, 6, 'Förbrukningen ska anges i kWh per mil. 18 kWh/100 km blir 1,8.'),
      liter: rimlig('liter', 0.1, 4, 'Förbrukningen ska anges i liter per mil. 7 liter/100 km blir 0,7.'), soh: rimlig('soh', 30, 100, 'Batteriets hälsa ska vara mellan 30 och 100 procent.'),
      kvar: { 'Ja': 'Ja', 'Nej, såld': 'Såld' }[val.kvar], saldfor: siffra('saldfor'), exakt: $('exakt').value, vet: $('vet').value, bast: $('bast').value, samst: $('samst').value })
  });
  const skicka = async (metod, data) => {
    const r = await fetch(API, { method: metod, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.fel || 'Det gick inte att skicka. Försök igen.');
    return d;
  };
  const tack = (rubrik, txt, klar) => { const t = $('tack'); t.hidden = false; t.querySelector('h2').textContent = rubrik; t.querySelector('p').textContent = txt; $('dela').hidden = !klar || bil?.id === 'annan'; $('dela').textContent = 'Kopiera länken till din bil'; t.querySelector('[data-tabort]').hidden = !(bil && minne[nyckel()]); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.focus({ preventScroll: true }); };
  const med = async (knapp, jobb) => { fel(''); knapp.disabled = true; try { await jobb(); } catch (e) { fel(e.message); } finally { knapp.disabled = false; } };

  if ($('abForm')) { // bilarnas egna sidor har inget formulär
  $('abForm').onsubmit = e => { e.preventDefault(); med($('skicka1'), async () => {
    const d = samla();
    if (bil.id === 'annan' && (!d.annan.marke.trim() || !d.annan.modell.trim() || !d.annan.drivmedel)) throw new Error('Fyll i märke, modell och drivmedel.');
    if (!artal) throw new Error('Välj årsmodell.');
    if (!d.kop) throw new Error('Välj om bilen är köpt, privatleasad eller tjänstebil.');
    if (d.nojd === undefined || !d.igen) throw new Error('Svara på om du skulle välja bilen igen och dra i reglaget.');
    minne[nyckel()] = (await skicka('POST', d)).id; kom();
    const driv = drivs(); el = ['El', 'Laddhybrid'].includes(driv);
    reglage('omr', D.omraden.filter(o => !o.el || (o.el === 'ja' ? el : driv !== 'El')), true);
    knappar('fel', D.fel.filter(f => el || !D.felEl.includes(f)), null, true);
    document.querySelectorAll('.ab .el').forEach(x => { x.hidden = !el; }); document.querySelector('.ab .bransle').hidden = driv === 'El'; $('hyrDel').hidden = !bil.batterihyra;
    const kopt = val.kop.startsWith('Köpt'), tj = val.kop === 'Tjänstebil';
    document.querySelectorAll('.ab .kopt').forEach(x => { x.hidden = !kopt; }); document.querySelector('.ab .leasad').hidden = val.kop !== 'Privatleasing'; document.querySelector('.ab .tjanst').hidden = !tj;
    $('kvarDel').hidden = !kopt; $('rakningar').hidden = tj; if (!kopt) $('hyrDel').hidden = true;
    $('ekoNb').textContent = (tj ? '' : 'Fyll i så räknar jag ut vad bilen kostar dig i månaden. ') + 'Ungefärliga siffror räcker. De visas bara sammanslagna, aldrig en och en.';
    knappar('varfor', D.varfor.filter(x => !x.bara || (x.bara === 'el' ? el : tj)).map(x => x.namn), null, true);
    $('skicka1').hidden = true; $('langForm').hidden = false; $('mejlForm').hidden = bil.id === 'annan' || mejlat[bil.id];
    $('mejlBil').textContent = bil.namn;
    tack('Tack, betyget räknas!', bil.id === 'annan' ? 'Det är sparat och tas med när bilen läggs till. Har du två minuter till? Då hjälper du nästa köpare på riktigt.' : 'Har du två minuter till? Då hjälper du nästa köpare på riktigt. Hoppa över det du inte vet.');
  }); };
  // Belöningen för den som fyllt i allt: den egna kostnaden mot de andra ägarnas.
  const jamfor = min => {
    const andra = D.statistik.find(x => x.id === bil.id)?.gen.find(g => g.id === val.gen?.id)?.lopande;
    if (!andra) return '';
    const d = Math.round((min - andra) / 10) * 10;
    return Math.abs(d) < 50 ? 'Det är ungefär som andra ägare. ' : `Andra ägare betalar ${kr(andra)} kronor. ${d > 0 ? 'Din kostar cirka ' + kr(d) + ' kronor mer.' : 'Du kommer undan cirka ' + kr(-d) + ' kronor billigare.'} `;
  };
  $('langForm').onsubmit = e => { e.preventDefault(); med($('skicka2'), async () => {
    const d = samla(), v = Object.values(d.omr);
    if (!d.kop) throw new Error('Välj om bilen är köpt, privatleasad eller tjänstebil.');
    if (d.nojd === undefined || !d.igen) throw new Error('Svara på om du skulle välja bilen igen och dra i reglaget.');
    if (v.length >= D.granser.anka && (v.every(x => x === 5) || v.every(x => x === 0)) && !ankVarnad) {
      ankVarnad = true;
      throw new Error((v[0] ? 'Full pott på allt? Finns det verkligen inget som kunde vara bättre?' : 'Bottenbetyg på allt? Finns det verkligen inget som är bra?') + ' Ändra något betyg. Skickar du ändå raderas hela svaret.');
    }
    const s = await skicka('POST', d);
    $('langForm').hidden = true;
    if (s.anka) { delete minne[nyckel()]; kom(); return tack('Kalle Anka-betyg!', 'Alla betyg var likadana, så svaret är raderat. Välj bilen igen om du vill göra ett nytt försök.'); }
    minne[nyckel()] = s.id; kom();
    tack(s.lopande ? `Din bil kostar dig ${kr(s.lopande)} kronor i månaden` : 'Tack för hjälpen!', (s.lopande ? jamfor(s.lopande) + (d.kop === 'Privatleasing' ? 'Då är leasingavgiften inte med. ' : 'Då är värdetapp, skatt och ränta inte med. ') : '') + 'Nu vet nästa köpare lite mer. Känner du någon med samma bil? Skicka gärna länken.', true);
  }); };
  $('dela').onclick = async e => { const u = 'https://alriksbilar.se/agarbetyg/' + bil.id + '/'; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Länken är kopierad'; } catch { e.target.textContent = u; } };
  $('mejlForm').onsubmit = e => { e.preventDefault(); med($('mejlKnapp'), async () => {
    const epost = $('epost').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(epost)) throw new Error('Kontrollera mejladressen.');
    const s = await fetch('/api/prenumerera', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ epost, samtycke: 'ja', testbil: bil.id, bilbrev: $('medBilbrev').checked ? 'ja' : '', 'bot-field': $('webbplats').value }) });
    if (!s.ok) throw new Error('Mejladressen gick inte att spara. Försök igen om en stund.');
    mejlat[bil.id] = true; $('epost').value = ''; $('mejlForm').hidden = true; $('mejlKlart').hidden = false;
  }); };
  document.querySelector('[data-tabort]').onclick = e => med(e.target, async () => {
    await skicka('DELETE', { id: minne[nyckel()], modell: bil.id }); delete minne[nyckel()]; kom();
    $('langForm').hidden = true; $('skicka1').hidden = false; tack('Svaret är borttaget', 'Inget finns kvar i betyget. Du kan svara på nytt när du vill.');
  });

  }
  const ett = n => n.toFixed(1).replace('.', ',');
  const rader = (l, max, enhet = '') => l.map(([n, v]) => `<div class="ab-rad"><span>${esc(n)}</span><i style="--p:${v / max * 100}%"></i><b>${enhet ? v + enhet : ett(v)}</b></div>`).join('');
  const citat = s => s.citat?.length ? '<h2>Ägarna med egna ord</h2>' + s.citat.map(c => `<blockquote class="ab-citat">${[['Önskar jag hade vetat', c.vet], ['Bäst', c.bast], ['Sämst', c.samst]].filter(x => x[1]).map(([r, t]) => `<p><b>${r}:</b> ${esc(t)}</p>`).join('')}<footer>${esc([c.kop, c.artal && 'årsmodell ' + c.artal, c.gen, c.version, c.exakt].filter(Boolean).join(' · '))}</footer></blockquote>`).join('') : '';
  // En rad per generation som har ett snitt. Har ingen generation det än får bilen en gemensam rad utan betyg.
  const listrader = l => l.flatMap(s => { const k = s.gen.filter(g => g.nojd !== undefined); return k.length ? k.map(g => ({ ...g, id: s.id })) : [{ id: s.id, n: s.n }]; });
  const rad = s => {
    const b = D.bilar.find(x => x.id === s.id), klar = s.nojd !== undefined;
    return `<a class="ab-kort ab-lankkort" href="/agarbetyg/${b.id}/"><div><h3>${esc(b.namn)}</h3>${klar && b.gen.length > 1 ? `<small>${esc(s.namn)}. ${esc(s.info)}</small>` : ''}</div><span>${klar ? `<strong>${ett(s.nojd)}</strong> av 5` : `${s.n} svar`}</span><span>${klar ? `<strong>${s.igen.procent ? s.igen.procent.Ja + ' %' : `${s.igen.ja} av ${s.n}`}</strong> skulle välja den igen` : `Snitt visas när ${D.granser.snitt} med samma generation har svarat`}</span></a>`;
  };
  const kort = s => {
    const g = D.granser.snitt, rubrik = `<div><h3>${esc(s.namn)}</h3><small>${esc(s.info)}</small></div>`;
    if (!s.nojd && s.nojd !== 0) return `<div class="ab-kort ab-vantar">${rubrik}<span>${s.n} av ${g} svar</span></div>`;
    const f2 = n => (Math.round(n * 100) / 100).toString().replace('.', ',');
    const tal = [[s.igen.procent ? s.igen.procent.Ja + ' %' : `${s.igen.ja} av ${s.n}`, 'skulle välja samma bil igen'], [ett(s.nojd), 'nöjdhet av 5'], s.sommar && [sv(s.sommar) + ' mil', 'räckvidd sommar'], s.vinter && [sv(s.vinter) + ' mil', 'räckvidd vinter'], s.kwhSommar && [f2(s.kwhSommar) + ' kWh/mil', 'förbrukning sommar'], s.kwhVinter && [f2(s.kwhVinter) + ' kWh/mil', 'förbrukning vinter'], s.liter && [f2(s.liter) + ' l/mil', 'förbrukning'], s.soh && [Math.round(s.soh) + ' %', 'batterihälsa, median'], s.lopande && [kr(s.lopande) + ' kr/mån', 'löpande kostnad'], s.vardetapp && [kr(s.vardetapp) + ' kr/år', 'verkligt värdetapp'], s.formanskostnad && [kr(s.formanskostnad) + ' kr/mån', 'tjänstebil, netto'], s.leasing && [kr(s.leasing) + ' kr/mån', 'leasing'], s.prisBeg && [kr(s.prisBeg) + ' kr', 'pris som begagnad, median']].filter(Boolean);
    const del = (r, l) => l?.length ? `<h4>${r}</h4>${l}` : '';
    const grupp = l => l?.length ? rader(l.map(x => [x.namn, x.nojd]), 5) : '';
    const versioner = (s.version || []).map(x => {
      const rad = [x.sommar && `${sv(x.sommar)} mil sommar`, x.vinter && `${sv(x.vinter)} mil vinter`, x.kwhSommar && `${f2(x.kwhSommar)} kWh/mil sommar`, x.kwhVinter && `${f2(x.kwhVinter)} kWh/mil vinter`, x.soh && `batterihälsa ${Math.round(x.soh)} %`, x.pris && `${kr(x.pris)} kr som begagnad`, x.vardetapp && `tappar ${kr(x.vardetapp)} kr/år`].filter(Boolean);
      return `<div class="ab-ver"><div class="ab-vantar"><b>${esc(x.namn)}</b><span><strong>${ett(x.nojd)}</strong> av 5 · ${x.ja} av ${x.n} skulle välja den igen</span></div>${rad.length ? `<p>${rad.join(' · ')}</p>` : ''}</div>`;
    }).join('');
    const varfor = (s.varfor || []).map(x => `<div class="ab-ag"><b>${esc(x.namn)}</b><span><strong>${x.av >= D.granser.procent ? Math.round(x.n / x.av * 100) + ' %' : `${x.n} av ${x.av}`}</strong></span><span>${x.holl === null ? '' : `Så nöjda blev de: <strong>${ett(x.holl)}</strong> av 5`}</span></div>`).join('');
    const agare = (s.kop || []).map(x => `<div class="ab-ag"><b>${esc(x.namn)}</b><span><strong>${ett(x.nojd)}</strong> av 5</span><span><strong>${x.ja} av ${x.n}</strong> skulle välja den igen</span></div>`).join('');
    return `<div class="ab-kort"><div class="ab-vantar">${rubrik}<span>${s.n} ägare har svarat</span></div><div class="ab-tal">${tal.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>${s.versioner ? del('Version för version', versioner || '<p class="ab-nb">Räckvidd, förbrukning och pris visas när minst tio med samma version har svarat.</p>') : ''}${del('Därför valde de den', varfor)}${del('Köpt, leasad eller tjänstebil', agare)}${del('Så nöjda är de med delarna', rader((s.omr || []).map(o => [o.namn, o.snitt]), 5))}${del('Nöjdhet efter användning', grupp(s.anv))}${del('Efter drivmedel', (s.driv || []).map(d => `<p>${esc(d.namn)}: ${ett(d.nojd)} av 5${d.liter ? `, ${f2(d.liter)} l/mil` : ''}${d.lopande ? `, ${kr(d.lopande)} kr/mån` : ''} (${d.n} svar)</p>`).join(''))}${del('Nöjdhet efter årsmodell', s.ar?.length > 1 ? grupp(s.ar) : '')}${del('Det här har krånglat', s.fel ? rader(s.fel, 100, ' %') : '')}</div>`;
  };

  fetch(API).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
    D = d;
    const sida = document.body.dataset.bil; // bilens egen sida: bara resultat
    if (sida) {
      const s = d.statistik.find(x => x.id === sida), andra = d.statistik.filter(x => x.id !== sida);
      $('resultat').innerHTML = s.gen.map(kort).join('') + citat(s) + (andra.length ? '<h2>Fler bilar</h2>' + listrader(andra).map(rad).join('') : '');
      return;
    }
    visaBilar(); $('annanMarke').oninput = $('annanModell').oninput = annanInfo;
    $('sokbil').oninput = () => { visaBilar(); nollstall(); for (const i of ['annanDel', 'arDel', 'annanDriv', 'genDel', 'batDel', 'drivDel', 'kortDel']) $(i).hidden = true; };
    $('sokbil').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if ($('sokbil').value.trim()) $('bil').children[0].click(); } };
    knappar('drivmedel', d.drivmedel); knappar('igen', ['Ja', 'Kanske', 'Nej'], x => { $('istalletDel').hidden = x === 'Ja'; }); knappar('kvar', ['Ja', 'Nej, såld'], x => { $('saldDel').hidden = x === 'Ja'; });
    reglage('nojd', [{ id: 'nojd', namn: 'Så nöjd är jag med bilen' }]);
    knappar('anv', d.anvandning); knappar('kop', d.innehav, x => { $('igenFraga').textContent = x.startsWith('Köpt') ? 'Med facit i hand: skulle du göra om köpet?' : 'Med facit i hand: skulle du välja samma bil igen?'; }); knappar('hyr', ['Köpt', 'Hyrt', VET], x => { $('hyrKr').hidden = x !== 'Hyrt'; });
    $('abForm').hidden = false;
    $('resultat').innerHTML = '<h2>Så tycker ägarna</h2><p class="ab-nb">Tryck på en bil för alla betyg, kostnader och ägarnas egna ord.</p>' + '<div id="sortera"></div><div id="lista"></div>';
    const SORT = { 'Bokstavsordning': null, 'Nöjdast ägare': s => s.nojd, 'Flest skulle välja igen': s => s.igen && s.igen.ja / s.n, 'Billigast i månaden': s => s.lopande && -s.lopande, 'Flest svar': s => s.n };
    const lista = () => {
      const f = id => $(id)?.value || '', b = s => d.bilar.find(x => x.id === s.id), nyckel = SORT[f('sortEfter')];
      let l = listrader(d.statistik).filter(s => (!f('sortDriv') || b(s).drivmedel.includes(f('sortDriv'))) && (!f('sortMarke') || b(s).marke === f('sortMarke')));
      if (nyckel) l = [...l].sort((x, y) => (nyckel(y) ?? -Infinity) - (nyckel(x) ?? -Infinity) || 0);
      $('lista').innerHTML = l.map(rad).join('') || '<p>Ingen bil passar det valet än.</p>';
    };
    if (d.bilar.length >= 6) {
      const val = (id, t, alla, l) => `<label>${t}<select id="${id}">${alla ? `<option value="">${alla}</option>` : ''}${l.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>`, unika = l => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'sv'));
      $('sortera').className = 'ab-f ab-sort';
      $('sortera').innerHTML = val('sortEfter', 'Sortera efter', '', Object.keys(SORT)) + val('sortDriv', 'Drivmedel', 'Alla', unika(d.bilar.flatMap(x => x.drivmedel))) + val('sortMarke', 'Märke', 'Alla', unika(d.bilar.map(x => x.marke)));
      $('sortera').onchange = lista;
    }
    lista();
    const nya = d.forslag.filter(f => f.n).sort((a, b) => b.n - a.n).slice(0, 8);
    if (nya.length) $('lista').insertAdjacentHTML('afterend', `<p class="ab-nb"><b>På gång:</b> ${nya.map(f => `${esc(f.marke + ' ' + f.modell)} (${f.n} svar${f.ar ? ', årsmodell ' + [...new Set([f.ar[0], f.ar.at(-1)])].join('–') : ''})`).join(', ')}. När tillräckligt många har svarat får bilen en egen sida.</p>`);
    const nu = d.bilar.find(b => '#' + b.id === location.hash); if (nu) { if (d.bilar.length > 8) { $('sokbil').value = nu.namn; visaBilar(); } [...$('bil').children].find(k => k.querySelector('b').textContent === nu.namn).click(); } // länkbar: /agarbetyg/#renault-zoe
  }).catch(() => fel('Betygen gick inte att ladda. Försök igen om en stund.'));
})();
