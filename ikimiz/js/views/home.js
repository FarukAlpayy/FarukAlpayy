import { db } from '../db.js';
import {
  $, $$, esc, media, state, fmtDate, fmtNum, today, daysBetween, openLightbox, tilt, n1, n2, hydrateImages,
} from '../ui.js';
import { openSettings } from '../settings.js';
import { openPicker } from './movies.js';
import { photoItems } from './photos.js';
import { shotItems } from './shots.js';
import { STATUSES } from './games.js';

function nextAnniversary(start) {
  const t = today();
  const [, mm, dd] = start.split('-');
  let year = Number(t.slice(0, 4));
  let next = `${year}-${mm}-${dd}`;
  if (next < t) next = `${++year}-${mm}-${dd}`;
  return { days: daysBetween(t, next), years: year - Number(start.slice(0, 4)) };
}

export async function renderHome(view) {
  const [games, movies, photos, shots] = await Promise.all(['games', 'movies', 'photos', 'shots'].map((s) => db.list(s)));
  const gamesById = Object.fromEntries(games.map((g) => [g.id, g]));
  const s = state.settings;
  const t = today();
  const hasNames = s.name1 && s.name2;

  // Sayaç
  let counter = '';
  if (s.startDate) {
    const days = daysBetween(s.startDate, t);
    const a = nextAnniversary(s.startDate);
    counter = `
      <div class="counter"><b data-count="${days}">${fmtNum(days)}</b> gündür birlikteyiz</div>
      <div class="since">💞 ${fmtDate(s.startDate)} · yaklaşık ${fmtNum(Math.round(days / 30.44))} ay</div>
      <div class="anniv">${a.days === 0 ? `🎉 Bugün ${a.years}. yıldönümümüz! 🎉` : `🎂 ${a.years}. yıldönümümüze ${a.days} gün kaldı`}</div>`;
  }

  // "Geçen yıl bugün": aynı gün-ay, önceki yıllar
  const md = t.slice(5);
  const memoriesToday = [
    ...photos.filter((p) => p.date?.slice(5) === md && p.date < t).map((p) => ({ type: 'photo', x: p })),
    ...shots.filter((p) => p.date?.slice(5) === md && p.date < t).map((p) => ({ type: 'shot', x: p })),
  ];
  const pool = memoriesToday.length ? memoriesToday : [...photos.map((x) => ({ type: 'photo', x })), ...shots.map((x) => ({ type: 'shot', x }))];
  const mem = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  const yearsAgo = mem && memoriesToday.length ? Number(t.slice(0, 4)) - Number(mem.x.date.slice(0, 4)) : 0;

  const playing = games.filter((g) => g.status === 'playing');
  const watchlist = movies.filter((m) => m.status !== 'watched');
  const recent = [...photos.map((x) => ({ type: 'photo', x })), ...shots.map((x) => ({ type: 'shot', x }))]
    .sort((a, b) => (b.x.createdAt || '').localeCompare(a.x.createdAt || ''))
    .slice(0, 8);

  const hours = games.reduce((sum, g) => sum + (Number(g.hours) || 0), 0);
  const stats = [
    ['🏆', games.filter((g) => g.status === 'done').length, 'bitirdiğimiz oyun', '#/oyunlar'],
    ['🎬', movies.filter((m) => m.status === 'watched').length, 'izlediğimiz film & dizi', '#/filmler'],
    ['📸', photos.length, 'anı fotoğrafı', '#/anilar'],
    ['🕹️', shots.length, 'oyun anı', '#/oyun-anlari'],
  ];
  if (hours) stats.splice(1, 0, ['⏱️', fmtNum(hours), 'saat birlikte oyun', '#/oyunlar']);

  view.innerHTML = `
    <section class="hero">
      <div class="hearts" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<span style="--i:${i}">♥</span>`).join('')}</div>
      ${hasNames
        ? `<h1>${esc(n1())} <span class="amp">&</span> ${esc(n2())}</h1>`
        : `<h1>Bizim Köşemiz</h1>`}
      ${counter || `<p class="counter">Oyunlarımız, filmlerimiz ve anılarımız için küçük bir dünya.</p>
        <button class="btn primary" id="setup">💞 İsimlerimizi ve tarihimizi ekle</button>`}
    </section>

    <div class="stats">
      ${stats.map(([e, n, l, href]) => `<a href="${href}" class="stat card"><span class="s-emoji">${e}</span><b>${n}</b><span>${l}</span></a>`).join('')}
    </div>

    <div class="home-grid">
      <section>
        <h2 class="section-title">${memoriesToday.length ? `${yearsAgo} yıl önce bugün 🕰️` : 'Rastgele bir anı 🎲'}</h2>
        ${mem
          ? `<div class="memory card">
              <figure class="polaroid big" style="--r:${tilt(mem.x.id)}deg" id="mem">
                ${media({ imageId: mem.x.image, id: mem.x.id })}
                <figcaption>${esc(mem.x.caption || mem.x.place || (mem.type === 'shot' ? gamesById[mem.x.gameId]?.title : '') || '')}</figcaption>
              </figure>
              <div class="memory-info">
                <div class="tl-date">${fmtDate(mem.x.date)}</div>
                <div class="muted small">${mem.type === 'shot' ? `🕹️ ${esc(gamesById[mem.x.gameId]?.title || 'Oyun anı')}` : `📸 ${esc(mem.x.album || mem.x.place || 'Anılarımız')}`}</div>
                <button class="btn ghost small" id="another">🎲 Başka bir anı</button>
              </div>
            </div>`
          : `<div class="empty"><div class="e-emoji">📷</div><p>Fotoğraf eklediğinizde burada her gün bir anınız çıkacak.</p><a class="btn primary" href="#/anilar">Fotoğraf ekle</a></div>`}
      </section>

      <section>
        <h2 class="section-title">Bu akşam ne yapsak?</h2>
        <div class="tonight">
          <button class="tonight-card card" id="pick">
            <span class="t-emoji">🎡</span>
            <span><b>Film çarkını çevir</b><small>${watchlist.length ? `İzleme listesinde ${watchlist.length} seçenek var` : 'İzleme listesi şimdilik boş'}</small></span>
          </button>
          ${playing.length
            ? playing.slice(0, 3).map((g) => `<a class="tonight-card card" href="#/oyunlar/${g.id}">
                <span class="t-thumb">${media({ imageId: g.cover, url: g.coverUrl, title: g.title, id: g.id })}</span>
                <span><b>${esc(g.title)}</b><small>${STATUSES[1][2]} Kaldığımız yerden devam${g.platform ? ` · ${esc(g.platform)}` : ''}</small></span>
              </a>`).join('')
            : `<a class="tonight-card card" href="#/oyunlar"><span class="t-emoji">🎮</span><span><b>Yeni bir oyuna başla</b><small>${games.filter((g) => g.status === 'plan').length} oyun sırada bekliyor</small></span></a>`}
        </div>
      </section>
    </div>

    ${recent.length ? `
      <h2 class="section-title">Son eklenenler</h2>
      <div class="recent-strip">
        ${recent.map((r, i) => `<button class="recent ${r.type}" data-i="${i}">${media({ imageId: r.x.image, id: r.x.id })}</button>`).join('')}
      </div>` : ''}
  `;

  $('#setup', view)?.addEventListener('click', openSettings);
  $('#pick', view).onclick = openPicker;
  $('#another', view)?.addEventListener('click', () => renderHome(view).then(() => hydrateImages(view)));
  if (mem) {
    $('#mem', view).onclick = () =>
      openLightbox(mem.type === 'photo' ? photoItems([mem.x]) : shotItems([mem.x], gamesById), 0);
  }
  const recentItems = recent.map((r) => (r.type === 'photo' ? photoItems([r.x])[0] : shotItems([r.x], gamesById)[0]));
  $$('.recent', view).forEach((b) => (b.onclick = () => openLightbox(recentItems, Number(b.dataset.i))));

  // Sayaç animasyonu
  const counterEl = $('[data-count]', view);
  if (counterEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const target = Number(counterEl.dataset.count);
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / 1200);
      counterEl.textContent = fmtNum(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

