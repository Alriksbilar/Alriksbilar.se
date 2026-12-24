/* Rörliga skyltar i artiklar. <figure class="anim" data-anim='{…}'><img …></figure>
   typ: "rackvidd" | "laddning" | "kostnad" | "laddkurva". Bilden är reserv utan JavaScript och för sökmotorer.
   Spelas när skylten rullas fram. Respekterar "minska rörelser". Fälten beskrivs i README. */
(() => {
  const F = ['#f6eedb', '#ff7a59', '#ffe600', '#7fd6ff'];
  const css = `.anim .as{background:linear-gradient(160deg,#2f8c7c,#1f6a5f);border-radius:var(--radius);padding:0 0 14px;overflow:hidden;color:#f6eedb;font-style:italic}
.anim .as-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px 12px}
.anim .as-t{font-weight:900;font-size:clamp(1.35rem,4.6vw,2.1rem);line-height:1;text-transform:uppercase;letter-spacing:-.02em;text-shadow:2px 3px 0 rgba(0,0,0,.35)}
.anim .as-t b{color:var(--yellow);font-weight:900}
.anim .as-r{flex:none;font-weight:900;font-size:1.5rem;color:var(--yellow);white-space:nowrap;font-variant-numeric:tabular-nums}.anim .as-r small{color:#f6eedb;font-size:.85rem;font-weight:800;margin-right:6px}
.anim .as-b{height:12px;background:linear-gradient(var(--yellow) 33%,#f6eedb 33% 66%,#000 66%)}
.anim .as-p{background:rgba(0,0,0,.72);border-radius:12px;margin:14px 14px 10px;padding:16px 16px 12px}
.anim .as-rad{display:grid;grid-template-columns:124px 1fr 132px;gap:4px 14px;align-items:center;padding:9px 0}
.anim .as-n{font-weight:900;text-transform:uppercase;line-height:1.05;font-size:1.12rem}.anim .as-n small{display:block;text-transform:none;color:#f6eedb;font-weight:600;font-size:.82rem;margin-top:3px}
.anim .as-v{font-weight:900;font-size:1.5rem;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}.anim .as-v small{font-size:.85rem;color:#f6eedb;font-weight:800;margin-left:5px}
.anim .as-spar{position:relative;height:46px}
.anim .as-vag{position:absolute;left:0;right:0;bottom:3px;height:8px;background:rgba(246,238,219,.16);border-radius:4px}.anim .as-vag i,.anim .as-stap i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:inherit}
.anim .as-bil{position:absolute;bottom:5px;left:0;width:70px;height:38px}
.anim .as-bat{height:46px;border:3px solid #f6eedb;border-radius:9px;padding:4px;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:3px}.anim .as-bat span{background:rgba(246,238,219,.12);border-radius:2px;overflow:hidden;position:relative}.anim .as-bat i{position:absolute;inset:0;transform-origin:left;transform:scaleX(0)}
.anim .as-stap{position:relative;height:44px;border-radius:3px;background:rgba(246,238,219,.08)}
.anim .as-mer{margin:8px 0 4px;text-align:center;opacity:0;transition:opacity .4s}.anim .as-mer.pa{opacity:1}.anim .as-mer span{display:inline-block;background:#000;border:3px solid var(--yellow);border-radius:8px;color:var(--yellow);font-weight:900;text-transform:uppercase;padding:7px 14px;font-size:clamp(.95rem,3vw,1.2rem)}
.anim .as-f{display:flex;gap:14px;align-items:flex-end;justify-content:space-between;padding:0 18px;font-size:.82rem;font-weight:600;line-height:1.35}
.anim .as-igen{flex:none;font:inherit;font-weight:800;color:#141414;background:var(--yellow);border:0;border-radius:999px;padding:7px 13px;cursor:pointer}
.anim svg.as-k{width:100%;height:auto;display:block;overflow:visible}.anim svg.as-k text{font-family:Archivo,sans-serif;font-weight:700;fill:#f6eedb;font-size:15px}
.anim .as-leg{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:8px;font-weight:900}.anim .as-leg small{color:#f6eedb;font-weight:600;margin-left:5px}
@media(max-width:620px){.anim .as-rad{grid-template-columns:1fr auto}.anim .as-n{order:1}.anim .as-v{order:2}.anim .as-m{order:3;grid-column:1/-1}.anim .as-n small{display:inline;margin-left:6px}.anim .as-f{flex-direction:column;align-items:flex-start}.anim svg.as-k text{font-size:25px}}`;
  const k1 = x => x.toFixed(1).replace('.', ','), tusen = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const cl = t => Math.max(0, Math.min(1, t)), ut = t => 1 - Math.pow(1 - cl(t), 2);
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
  const bil = c => `<svg class="as-bil" viewBox="-126 -76 170 102" aria-hidden="true"><path d="M-122 6V-22Q-120-34-104-36L-84-62Q-78-70-66-70H-34Q-24-70-16-62L6-36 30-30Q40-26 40-14V6Z" fill="${c}" stroke="#000" stroke-width="4"/><path d="M-94-38-78-58H-54V-38ZM-46-38V-58H-32Q-26-58-22-53L-8-38Z" fill="#16302b"/><circle cx="-88" cy="6" r="16" stroke="#f6eedb" stroke-width="5"/><circle cx="8" cy="6" r="16" stroke="#f6eedb" stroke-width="5"/></svg>`;
  const rader = (d, mitt, enhet) => d.bilar.map((b, i) => `<div class="as-rad"><div class="as-n" style="color:${F[i]}">${b[0]}<small>${b[1]}</small></div><div class="as-m">${mitt(F[i], i)}</div><div class="as-v" style="color:${F[i]}"><span class="tal"></span><small>${enhet}</small></div></div>`).join('');
  const typer = {
    rackvidd(d) {
      const mx = Math.ceil(Math.max(...d.varden) / 10) * 10, h = Math.max(...d.varden);
      return { tid: 3200, html: rader(d, c => `<div class="as-spar"><div class="as-vag"><i style="background:${c}"></i></div>${bil(c)}</div>`, 'mil'),
        satt(r, t) { r.querySelectorAll('.as-rad').forEach((q, i) => { const x = Math.min(d.varden[i], ut(t) * h), p = x / mx * 100; q.querySelector('i').style.width = p + '%'; q.querySelector('.as-bil').style.left = `max(0px, calc(${p}% - 66px))`; q.querySelector('.tal').textContent = k1(x); }); } };
    },
    laddning(d) {
      const n = Math.max(10, Math.ceil(Math.max(...d.varden) * 1.05 / 5) * 5);
      return { tid: 2900, hoger: '<small>minuter</small><span class="kl"></span>', html: rader(d, c => `<div class="as-bat">${`<span><i style="background:${c}"></i></span>`.repeat(n)}</div>`, 'mil'),
        satt(r, t) { t = cl(t); r.querySelector('.kl').textContent = Math.round(t * d.minuter); r.querySelectorAll('.as-rad').forEach((q, i) => { const x = d.varden[i] * t; q.querySelectorAll('i').forEach((s, j) => s.style.transform = `scaleX(${cl(x - j)})`); q.querySelector('.tal').textContent = k1(x); }); } };
    },
    kostnad(d) {
      const tot = d.varden.map(v => v * d.manader), mx = Math.max(...tot);
      return { tid: 3400, hoger: '<small>månad</small><span class="kl"></span>', html: rader(d, c => `<div class="as-stap"><i style="background:${c}"></i></div>`, 'kr') + (d.etikett ? `<div class="as-mer"><span>${d.etikett}</span></div>` : ''),
        satt(r, t) { t = cl(t); r.querySelector('.kl').textContent = Math.round(t * d.manader); r.querySelectorAll('.as-rad').forEach((q, i) => { const x = tot[i] * t; q.querySelector('i').style.width = x / mx * 100 + '%'; q.querySelector('.tal').textContent = tusen(t >= 1 ? Math.round(x / 1000) * 1000 : x); }); const m = r.querySelector('.as-mer'); if (m) m.classList.toggle('pa', t >= 1); } };
    },
    laddkurva(d) {
      const mx = Math.ceil(Math.max(...d.punkter.flat().map(p => p[1])) / 100) * 100, W = 720, H = 400, a = 52, b = 356, sx = x => a + (x - 10) / 70 * (W - a - 14), sy = y => b - y / mx * (b - 26), id = 'k' + Math.random().toString(36).slice(2);
      return { tid: 3200, html: `<svg class="as-k" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><clipPath id="${id}"><rect x="${a - 6}" y="0" width="0" height="${H}"/></clipPath></defs>${Array.from({ length: mx / 100 + 1 }, (_, i) => `<line x1="${a}" x2="${W - 14}" y1="${sy(i * 100)}" y2="${sy(i * 100)}" stroke="#f6eedb" stroke-opacity="${i ? .2 : .8}" stroke-width="${i ? 1 : 2}"/><text x="${a - 8}" y="${sy(i * 100) + 5}" text-anchor="end">${i * 100}</text>`).join('')}${[10, 20, 30, 40, 50, 60, 70, 80].filter(x => innerWidth > 620 || x % 20 === 0 ).map(x => `<text x="${sx(x)}" y="${H - 14}" text-anchor="middle">${x} %</text>`).join('')}<text x="${a + 6}" y="16">kW</text><g clip-path="url(#${id})">${d.punkter.map((p, i) => `<path d="M${p.map(q => sx(q[0]).toFixed(1) + ' ' + sy(q[1]).toFixed(1)).join('L')}" fill="none" stroke="${F[i]}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}</g></svg><div class="as-leg">${d.bilar.map((q, i) => `<span style="color:${F[i]}">${q[0]} ${q[1]}<small>topp ${d.topp[i]} kW</small></span>`).join('')}</div>`,
        satt(r, t) { r.querySelector('clipPath rect').setAttribute('width', cl(t) * (W - a + 6)); } };
    }
  };
  const stilla = matchMedia('(prefers-reduced-motion: reduce)').matches, fig = [...document.querySelectorAll('figure.anim[data-anim]')];
  if (!fig.length) return;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  fig.forEach(f => {
    let d, t; try { d = JSON.parse(f.dataset.anim); t = typer[d.typ](d); } catch (e) { return; }
    const img = f.querySelector('img');
    const r = el(`<div class="as" role="img"><div class="as-top"><div class="as-t">${d.rubrik[0]}${d.ihop ? '' : ' '}<b>${d.rubrik[1] || ''}</b></div>${t.hoger ? `<div class="as-r">${t.hoger}</div>` : ''}</div><div class="as-b"></div><div class="as-p">${t.html}</div><div class="as-f"><span>${d.fot || ''}</span><button type="button" class="as-igen">↻ Spela igen</button></div></div>`);
    r.setAttribute('aria-label', img ? img.alt : d.rubrik.join(' ')); t.satt(r, stilla ? 1 : 0); if (img) img.replaceWith(r); else f.prepend(r);
    const knapp = r.querySelector('.as-igen'); if (stilla) knapp.hidden = true;
    let nr = 0; const kor = () => { const mitt = ++nr, s = performance.now(); const steg = n => { if (mitt !== nr) return; const x = (n - s) / t.tid; t.satt(r, x); if (x < 1) requestAnimationFrame(steg); }; requestAnimationFrame(steg); };
    knapp.onclick = kor; f._satt = x => { nr++; t.satt(r, x); };
    if (!stilla) { if (!('IntersectionObserver' in window)) return t.satt(r, 1); const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); setTimeout(kor, 250); } }, { threshold: .45 }); o.observe(f); }
  });
})();
