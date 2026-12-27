// Sökrutan: förstoringsglas i huvudet på alla sidor. Söker i artiklar (även brödtext), kanalens alla filmer och sajtens sidor.
// Data hämtas först när någon öppnar rutan. Länkbar: alriksbilar.se/?sok=volvo
(() => {
  const nav = document.querySelector('header nav');
  const meny = document.getElementById('menyKnapp');
  if (!nav || !window.HTMLDialogElement) return;

  const SIDOR = [
    { u: '/planboken/', r: 'Plånboken', i: 'Allt om bilens ekonomi', o: 'bilekonomi ekonomi pengar kostnad spara' },
    { u: '/bilkostnad/', r: 'Vad kostar bilen? Räkna själv', i: 'Räkna ut vad bilen kostar per månad', o: 'kalkyl kalkylator bilkostnad månadskostnad värdeminskning försäkring' },
    { u: '/agarbetyg/', r: 'Ägarbetyget – sätt betyg på din bil', i: 'Så nöjda är ägarna, och så röstar du', o: 'ägare betyg omdöme enkät databas' },
    { u: '/privatleasing/', r: 'Privatleasing – billigast just nu', i: 'Listan med låga månadskostnader', o: 'leasing leasa privatleasa hyra erbjudande' },
    { u: '/#podd', r: 'Podden Varför? – Därför!', i: 'Alrik och Felix Björklund', o: 'podd podcast poddcast spotify avsnitt felix' },
    { u: '/#fragan', r: 'Veckans fråga och tipsa Alrik', i: 'Rösta, fråga eller tipsa', o: 'omröstning rösta tips fråga' },
    { u: '/#nyhetsbrev', r: 'Alriks Bilbrev', i: 'Nyhetsbrevet, gratis i mejlen', o: 'nyhetsbrev bilbrevet prenumerera mejl' },
    { u: '/#medlem', r: 'Bli medlem', i: 'Se filmerna utan reklam', o: 'medlemskap medlem stöd reklamfri' },
    { u: '/#kontakt', r: 'Kontakt', i: 'Skriv till Alrik', o: 'mejl mail epost adress samarbete' },
    { u: '/#om', r: 'Om Alrik', i: 'Vem är han?', o: 'alrik söderlind' }
  ];
  const SYN = { vw: 'volkswagen', volkswagen: 'vw', merc: 'mercedes', merca: 'mercedes', elbilar: 'elbil', elbilen: 'elbil', begagnad: 'begagnat', begagnade: 'begagnat', begbil: 'begagnat', leasa: 'leasing', räckvidden: 'räckvidd', vinterdäcken: 'vinterdäck', podcast: 'podd' };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Små bokstäver, accenter bort (citroën = citroen) men å, ä och ö får vara kvar.
  const norm = s => String(s ?? '').toLowerCase().replace(/[^\u0000-\u007fåäö]/g, c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).replace(/[^a-z0-9åäö]+/g, ' ').trim();
  const datum = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  // Fält att söka i: " ord ord " + hopskrivna modellnamn, så att "ex 60", "EX60" och "ID.4"/"id4" ger samma träff.
  const falt = s => { const n = norm(s); return ' ' + n + ' ' + n.replace(/([a-zåäö]+) (?=\d)/g, '$1') + ' '; };

  const stil = document.createElement('style');
  stil.textContent = `
  .sokknapp{font:inherit;color:#fff;background:transparent;border:2px solid #444;border-radius:999px;width:42px;height:42px;flex:none;display:grid;place-items:center;cursor:pointer;margin-left:4px;padding:0}
  .sokknapp:hover,.sokknapp:focus-visible{border-color:var(--yellow);color:var(--yellow)}
  .sokknapp svg,.sok-rad svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;flex:none}
  dialog.sok{border:0;padding:0;margin:8vh auto auto;width:min(720px,calc(100vw - 24px));max-width:none;max-height:84vh;border-radius:16px;background:var(--paper);color:var(--ink);overflow:hidden;box-shadow:0 24px 80px rgba(0,0,0,.45)}
  dialog.sok[open]{display:flex;flex-direction:column}
  dialog.sok::backdrop{background:rgba(0,0,0,.62)}
  .sok-rad{display:flex;align-items:center;gap:12px;background:var(--black);color:var(--yellow);border-bottom:3px solid var(--yellow);padding:12px 12px 12px 18px;margin:0}
  .sok-rad input{flex:1;min-width:0;font:inherit;font-size:1.2rem;font-weight:600;color:#fff;background:transparent;border:0;outline:0;padding:8px 0;-webkit-appearance:none;appearance:none}
  .sok-rad input::placeholder{color:#a5a5a5;font-weight:400}
  .sok-rad input::-webkit-search-cancel-button{display:none}
  .sok-rad button{font:inherit;font-weight:700;font-size:.92rem;color:#fff;background:#2b2b2b;border:0;border-radius:999px;padding:10px 16px;cursor:pointer}
  .sok-rad button:hover{background:#3a3a3a}
  .sok-ut{overflow-y:auto;overscroll-behavior:contain;padding:6px 18px 20px}
  .sok-ut h2{font-size:1.15rem;margin:18px 0 6px}
  .sok-ut h2 small{font-style:normal;font-weight:600;font-size:.85rem;color:var(--muted);letter-spacing:0}
  .sok-tr{display:flex;gap:14px;align-items:center;text-decoration:none;padding:9px;margin:0 -9px;border-radius:12px}
  .sok-tr:hover,.sok-tr:focus-visible{background:#fff;outline:0;box-shadow:0 0 0 2px var(--teal)}
  .sok-tr img{width:112px;aspect-ratio:16/9;object-fit:cover;border-radius:8px;flex:none;background:var(--line)}
  .sok-tr span{min-width:0}
  .sok-tr b{display:block;color:var(--black);line-height:1.25;font-weight:800}
  .sok-tr small{display:block;color:var(--muted);font-size:.86rem;line-height:1.4;margin-top:2px}
  .sok-tr mark{background:var(--yellow);color:var(--black);border-radius:3px;padding:0 2px}
  .sok-fler{font:inherit;font-weight:700;background:transparent;border:2px solid var(--black);border-radius:999px;padding:8px 16px;margin-top:8px;cursor:pointer}
  .sok-fler:hover{background:var(--black);color:var(--yellow)}
  .sok-tips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  .sok-tips button{font:inherit;font-weight:700;background:#fff;border:2px solid var(--line);border-radius:999px;padding:8px 15px;cursor:pointer}
  .sok-tips button:hover{border-color:var(--teal)}
  .sok-ut p{margin:16px 0 0}
  .sok-ut p a{font-weight:700;color:var(--teal-dark)}
  @media (max-width:640px){dialog.sok{margin:0;width:100vw;height:100dvh;max-height:none;border-radius:0}.sok-tr img{width:92px}.sokknapp{width:40px;height:40px}nav a.join{margin-left:0}}
  @media (max-width:380px){nav a.en{display:none}}
  `;
  document.head.append(stil);

  const LUPP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
  const knapp = document.createElement('button');
  knapp.type = 'button'; knapp.className = 'sokknapp'; knapp.title = 'Sök'; knapp.setAttribute('aria-label', 'Sök på sajten'); knapp.innerHTML = LUPP;
  nav.insertBefore(knapp, meny || null);

  const ruta = document.createElement('dialog');
  ruta.className = 'sok'; ruta.setAttribute('aria-label', 'Sök på Alriks Bilar');
  ruta.innerHTML = `<form class="sok-rad" role="search">${LUPP}<input type="search" placeholder="Sök bil, märke eller ämne" aria-label="Sök bil, märke eller ämne" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="80"><button type="button">Stäng</button></form><div class="sok-ut" aria-live="polite"></div>`;
  document.body.append(ruta);
  const falten = ruta.querySelector('input'), ut = ruta.querySelector('.sok-ut');

  let artiklar = [], filmer = [], laddar = null, filmFel = false, alla = {};
  const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
  const ladda = () => laddar ||= Promise.all([
    json('/sokindex.json').catch(() => json('/artiklar.json')).then(d => {
      const nu = new Date();
      SIDOR.push(...(d.sidor || []));
      artiklar = (d.artiklar || []).filter(a => !a.publiceras || new Date(a.publiceras.replace(' ', 'T')) <= nu)
        .map(a => ({ ...a, _r: falt(a.rubrik), _m: falt([...(a.marken || []), ...(a.amnen || []), a.kategori].join(' ')), _i: falt(a.ingress), _t: falt(a.text) }));
    }).catch(() => { laddar = null; }),
    json('/api/sok').then(d => d.filmer || []).catch(() => json('/api/videos').then(d => { filmFel = true; return [...(d.svenska || []), ...(d.shorts || []).map(s => ({ ...s, s: 1 }))]; }))
      .then(l => { filmer = l.map(f => ({ ...f, _r: falt(f.titel) })); }).catch(() => { filmFel = true; })
  ]);

  // Poäng för ett ord i ett fält: helt ord bäst, början av ord näst bäst. Ord på 4+ tecken får även ligga inuti (släpvagnsvikt).
  const traff = (f, o) => f.includes(' ' + o + ' ') ? 3 : f.includes(' ' + o) ? 2 : (o.length > 3 && f.includes(o)) ? 1 : 0;
  const ordPoang = (f, o) => Math.max(traff(f, o), SYN[o] ? traff(f, SYN[o]) : 0);
  const delaUpp = q => { const n = norm(q).replace(/([a-zåäö]+) (?=\d)/g, (m, o) => o.length <= 3 ? o : m); return [...new Set(n.split(' ').filter(Boolean))]; };
  // Alla ord måste finnas någonstans; träff i rubriken väger tyngst.
  const sok = (lista, ord, vikter) => lista.map(x => {
    let p = 0;
    for (const o of ord) {
      const b = Math.max(...vikter.map(([f, v]) => x[f] ? ordPoang(x[f], o) * v : 0));
      if (!b) return null;
      p += b;
    }
    return { x, p };
  }).filter(Boolean).sort((a, b) => b.p - a.p || String(b.x.datum || '').localeCompare(String(a.x.datum || ''))).map(t => t.x);

  // Stryker under träffarna. Bokstav för bokstav mot originaltexten, så att HTML aldrig släpps in.
  const markera = (s, ord) => {
    const alt = ord.flatMap(o => [o, SYN[o]]).filter(Boolean).sort((a, b) => b.length - a.length).map(o => o.split('').join('[ .\\-]?'));
    if (!alt.length) return esc(s);
    return String(s ?? '').split(new RegExp(`(${alt.join('|')})`, 'gi')).map((d, i) => i % 2 ? `<mark>${esc(d)}</mark>` : esc(d)).join('');
  };
  const utdrag = (a, ord) => {
    if (ord.every(o => ordPoang(a._r, o) || ordPoang(a._i, o) || ordPoang(a._m, o)) || !a.text) return a.ingress || '';
    const o = ord.find(o => !ordPoang(a._r, o) && !ordPoang(a._i, o)) || ord[0];
    const m = a.text.match(new RegExp([o, SYN[o]].filter(Boolean).map(w => w.split('').join('[ .\\-]?')).join('|'), 'i'));
    if (!m) return a.ingress || '';
    const s = Math.max(0, a.text.lastIndexOf(' ', Math.max(0, m.index - 50)));
    return (s ? '… ' : '') + a.text.slice(s, m.index + 110).trim() + ' …';
  };
  const kort = s => s.length > 150 ? s.slice(0, s.lastIndexOf(' ', 145)) + ' …' : s;

  const rad = {
    artikel: (a, ord) => `<a class="sok-tr" href="/artiklar/${esc(a.slug)}/"><img src="${esc(a.bild)}" alt="" loading="lazy"><span><b>${markera(a.rubrik, ord)}</b><small>${markera(kort(utdrag(a, ord)), ord)}</small><small>${esc(a.kategori)} · ${datum(a.datum)}</small></span></a>`,
    film: (f, ord) => `<a class="sok-tr" href="https://www.youtube.com/${f.s ? 'shorts/' : 'watch?v='}${esc(f.id)}" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/${esc(f.id)}/mqdefault.jpg" alt="" loading="lazy"><span><b>${markera(f.titel, ord)}</b><small>${f.s ? 'Short' : 'Film'} på YouTube${f.datum ? ' · ' + datum(f.datum) : ''}</small></span></a>`,
    sida: (s, ord) => `<a class="sok-tr" href="${s.u}"><span><b>${markera(s.r, ord)}</b><small>${esc(s.i)}</small></span></a>`
  };
  const grupp = (nyckel, namn, lista, typ, ord, visa) => {
    if (!lista.length) return '';
    const n = alla[nyckel] ? lista.length : visa;
    return `<h2>${namn} <small>${lista.length} ${lista.length === 1 ? 'träff' : 'träffar'}</small></h2>${lista.slice(0, n).map(x => rad[typ](x, ord)).join('')}${lista.length > n ? `<button type="button" class="sok-fler" data-g="${nyckel}">Visa alla ${lista.length}</button>` : ''}`;
  };

  const start = () => {
    ut.innerHTML = `<h2>Prova till exempel</h2><div class="sok-tips">${['Volvo', 'Tesla Model Y', 'Begagnat', 'Privatleasing', 'Vinterdäck', 'Kina'].map(t => `<button type="button" data-q="${t}">${t}</button>`).join('')}</div>`;
  };
  const rita = async () => {
    const q = falten.value.trim(), ord = delaUpp(q);
    if (!ord.length || (ord.length === 1 && ord[0].length < 2)) return start();
    if (!artiklar.length && !filmer.length) ut.innerHTML = '<p>Letar …</p>';
    await ladda();
    if (falten.value.trim() !== q) return; // hann skriva vidare
    const a = sok(artiklar, ord, [['_r', 8], ['_m', 5], ['_i', 3], ['_t', 1]]);
    const f = sok(filmer.filter(x => !x.s), ord, [['_r', 1]]);
    const k = sok(filmer.filter(x => x.s), ord, [['_r', 1]]);
    const s = sok(SIDOR.map(x => ({ ...x, _r: falt(x.r), _o: falt(x.o) })), ord, [['_r', 2], ['_o', 1]]).slice(0, 3);
    ut.scrollTop = 0;
    ut.innerHTML = grupp('s', 'På sajten', s, 'sida', ord, 3) + grupp('a', 'Artiklar', a, 'artikel', ord, 5) + grupp('f', 'Filmer', f, 'film', ord, 5) + grupp('k', 'Shorts', k, 'film', ord, 3)
      || `<p>Inga träffar på <b>${esc(q)}</b>. Prova bara märket eller ett kortare ord.</p><p>Saknar du något? <a href="/#fragan">Tipsa Alrik</a></p>`;
    if (filmFel) ut.insertAdjacentHTML('beforeend', '<p><small>Just nu går det bara att söka bland de senaste filmerna.</small></p>');
  };

  const oppna = q => {
    if (meny?.getAttribute('aria-expanded') === 'true') meny.click();
    if (!ruta.open) ruta.showModal();
    document.documentElement.style.overflow = 'hidden';
    if (q != null) falten.value = q;
    falten.focus(); falten.select(); ladda(); rita();
  };
  let vanta;
  knapp.onclick = () => oppna();
  falten.oninput = () => { alla = {}; clearTimeout(vanta); vanta = setTimeout(rita, 120); };
  ruta.querySelector('form').onsubmit = e => { e.preventDefault(); clearTimeout(vanta); rita(); falten.blur(); }; // döljer mobilens tangentbord
  falten.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); ruta.close(); } };
  ruta.querySelector('.sok-rad button').onclick = () => ruta.close();
  ruta.onclose = () => { document.documentElement.style.overflow = ''; };
  ruta.onclick = e => {
    if (e.target === ruta) return ruta.close();
    const b = e.target.closest('button[data-q],button[data-g]');
    if (b?.dataset.q) { falten.value = b.dataset.q; alla = {}; rita(); }
    else if (b?.dataset.g) { const y = ut.scrollTop; alla[b.dataset.g] = 1; rita().then(() => { ut.scrollTop = y; }); }
    else if (e.target.closest('a[href^="/"]')) ruta.close();
  };
  const fran = new URLSearchParams(location.search).get('sok');
  if (fran != null) oppna(fran.slice(0, 80));
})();
