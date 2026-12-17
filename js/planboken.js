// Plånboken – avdelningen för bilekonomi.
// Används på /planboken/ (listar verktyg, filmer och artiklar med "avdelning": "Plånboken")
// och i artiklar som hör till avdelningen (laddas av relaterat.js): etikett ovanför rubriken
// och rutan "Mer från Plånboken" före "Läs också".
// Sponsorer och filmer läses från planboken.json via /api/innehall/planboken (ingen publicering behövs).
// Sponsorlänkar går via /api/klick?till=<id> så att klicken räknas.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const datum = d => new Date(d).toLocaleDateString('sv-SE', {day:'numeric', month:'long', year:'numeric'});
  const hamta = async (api, fil) => {
    try { const r = await fetch(api); if (r.ok) return await r.json(); } catch {}
    try { const r = await fetch(fil); if (r.ok) return await r.json(); } catch {}
    return null;
  };
  const lank = s => `/api/klick?till=${encodeURIComponent(s.id)}`;
  const sponsorNamn = s => s.logga ? `<img src="${esc(s.logga)}" alt="${esc(s.namn)}">` : `<b>${esc(s.namn)}</b>`;
  const kod = s => s.kod ? `<span class="pb-kod"><small>${esc(s.kodtext || 'Rabattkod')}</small><code>${esc(s.kod)}</code></span>` : '';
  const sponsorRuta = (s, rubrik) => `
    <div class="pb-annons">
      <span class="pb-ann">Annons</span>
      <span class="pb-av">${esc(rubrik)}</span>
      <a class="pb-namn" href="${lank(s)}" target="_blank" rel="sponsored noopener">${sponsorNamn(s)}</a>
      ${s.rad ? `<span class="pb-rad">${esc(s.rad)}</span>` : ''}
      ${kod(s)}
      <a class="pb-till" href="${lank(s)}" target="_blank" rel="sponsored noopener">Till ${esc(s.namn)} →</a>
    </div>`;
  const ar = a => a.avdelning === 'Plånboken';
  const nyastForst = (x, y) => String(y.datum).localeCompare(String(x.datum));

  // ---------- Avdelningssidan /planboken/ ----------
  const lista = document.getElementById('pbLista');
  if (lista) {
    hamta('/artiklar.json', '/artiklar.json').then(d => {
      const art = (d?.artiklar || []).filter(ar).sort(nyastForst);
      lista.innerHTML = art.map(a => `
        <a class="art-kort" href="/artiklar/${esc(a.slug)}/">
          <img src="${esc(a.bild)}" alt="" loading="lazy">
          <div class="ak"><div class="ad">${datum(a.datum)} · ${esc(a.kategori)}</div><h3>${esc(a.rubrik)}</h3><p>${esc(a.ingress)}</p></div>
        </a>`).join('');
    });
    hamta('/api/innehall/planboken', '/planboken.json').then(p => {
      if (!p) return;
      const sp = document.getElementById('pbSponsor');
      if (p.huvudsponsor) { sp.innerHTML = sponsorRuta(p.huvudsponsor, 'Plånboken presenteras av'); sp.hidden = false; }
      else document.getElementById('pbPartner').hidden = false;
      document.getElementById('pbFilmer').innerHTML = (p.filmer || []).map(f => {
        const till = f.artikel || `https://www.youtube.com/watch?v=${encodeURIComponent(f.id)}`;
        const ny = f.artikel ? '' : ' target="_blank" rel="noopener"';
        return `<a class="pb-film" href="${esc(till)}"${ny}>
          <span class="pb-tumme"><img src="https://i.ytimg.com/vi/${esc(f.id)}/hqdefault.jpg" alt="" loading="lazy"><span class="play"></span></span>
          <b>${esc(f.titel)}</b></a>`;
      }).join('');
      if (p.spellista) document.getElementById('pbFilmer').insertAdjacentHTML('afterend',
        `<p class="pb-spellista"><a class="btn line" href="${esc(p.spellista)}" target="_blank" rel="noopener">▶ Hela spellistan Plånboken på YouTube</a></p>`);
    });
    hamta('/api/innehall/leasing', '/leasing.json').then(d => {
      const kand = (d?.bilar || []).filter(b => +b.bilpris > 0 && +b.hyra > 0).map(b => ({...b,
        per100: b.hyra / b.bilpris * 100000,
        andel: ((+b.forstaHyraExtra || 0) + (+b.uppl || 0) + (b.manader || 36) * (+b.hyra + (+b.avi || 0))) / b.bilpris}));
      if (!kand.length) return;
      const b = kand.sort((x, y) => x.andel - y.andel)[0];
      const kr = n => Math.round(n).toLocaleString('sv-SE');
      document.getElementById('pbLeasing').innerHTML =
        `Veckans fynd: <b>${esc(b.marke)} ${esc(b.modell)}</b> – ${kr(b.per100)} kr/mån per 100 000 kr i nypris${b.per100 <= 1000 ? ', under min tumregel' : ''}.`;
    });
    return;
  }

  // ---------- I en artikel som hör till Plånboken ----------
  const slug = location.pathname.split('/').filter(Boolean)[1];
  Promise.all([hamta('/artiklar.json', '/artiklar.json'), hamta('/api/innehall/planboken', '/planboken.json')]).then(([d, p]) => {
    const alla = d?.artiklar || [];
    const denna = alla.find(a => a.slug === slug);
    if (!denna || !ar(denna)) return;
    const kicker = document.querySelector('.art-top .kicker');
    if (kicker) kicker.insertAdjacentHTML('afterbegin', '<a class="pb-etikett" href="/planboken/">Plånboken</a>');
    const andra = alla.filter(a => ar(a) && a.slug !== slug).sort(nyastForst).slice(0, 3);
    // Ämnesruta om artikelns ämnen matchar en sponsor, annars huvudsponsorn.
    const amnen = (denna.amnen || []).map(x => String(x).toLowerCase());
    const amnesruta = (p?.amnesrutor || []).find(s => (s.amnen || []).some(x => amnen.includes(String(x).toLowerCase())));
    const sponsor = amnesruta || p?.huvudsponsor;
    const ruta = document.createElement('div');
    ruta.className = 'pb-ruta';
    ruta.innerHTML = `
      <div class="pb-ruta-topp"><a href="/planboken/" class="pb-ruta-namn">Plånboken</a><span>Mer om bilens ekonomi</span></div>
      <ul>${andra.map(a => `<li><a href="/artiklar/${esc(a.slug)}/"><small>${esc(a.kategori)}</small>${esc(a.rubrik)}</a></li>`).join('')}</ul>
      <div class="pb-ruta-verktyg"><a href="/bilkostnad/">🧮 Vad kostar bilen per månad?</a><a href="/privatleasing/">🔑 Billigast att privatleasa</a><a href="/planboken/">Hela Plånboken →</a></div>
      ${sponsor ? sponsorRuta(sponsor, amnesruta ? 'Tips från' : 'Plånboken presenteras av') : ''}`;
    const mal = document.getElementById('relaterat');
    mal.parentNode.insertBefore(ruta, mal);
    // "Läs också" ska inte upprepa samma artiklar
    const visade = new Set(andra.map(a => `/artiklar/${a.slug}/`));
    const rensa = () => mal.querySelectorAll('.art-kort').forEach(k => { if (visade.has(k.getAttribute('href'))) k.remove(); });
    rensa(); new MutationObserver(rensa).observe(mal, {childList: true, subtree: true});
  });
})();
