// Rastgele seçim çarkı: izlenecek film/dizi, oynanacak oyun ya da okunacak kitap listesinden seçer.
// Kaynak ve tür elle seçilebilir ya da 🎲 ile onlar da rastgele belirlenir.
import { db, bump } from '../db.js';
import { $, $$, esc, media, hydrateImages, toast, app } from '../ui.js';
import { KINDS, colorOf, openItemCard, setStatus, SPINE_COLORS } from './library.js';
import { icon } from '../icons.js';

const SOURCES = [['movies', 'film', 'Film / Dizi'], ['games', 'game', 'Oyun'], ['books', 'book', 'Kitap']];
const st = { source: 'movies', genre: '', rot: 0 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function pools() {
  const [movies, games, books] = await Promise.all(['movies', 'games', 'books'].map((s) => db.list(s)));
  return {
    movies: movies.filter((m) => m.status !== 'watched'),
    games: games.filter((g) => !g.status || g.status === 'list'),
    books: books.filter((b) => !b.status || b.status === 'list'),
  };
}

export async function renderWheel(view) {
  const P = await pools();
  const src = st.source === 'random' ? null : st.source;
  const genres = src ? [...new Set(P[src].map((i) => i.genre).filter(Boolean))] : [];
  if (st.genre && st.genre !== 'random' && !genres.includes(st.genre)) st.genre = '';
  const pool = src ? P[src].filter((i) => !st.genre || st.genre === 'random' || i.genre === st.genre) : [];

  view.innerHTML = `
    <div class="wheel-page">
      <div class="wheel-stage">
        <div class="wheel-pointer"></div>
        <div class="wheel" id="wheel" style="transform:rotate(${st.rot}deg)">${wheelSvg(pool.length ? sample(pool) : [])}</div>
        <button class="wheel-hub" id="spin" aria-label="Çevir">ÇEVİR</button>
      </div>
      <div class="wheel-controls">
        <h1 class="hand-title">Ne yapsak?</h1>
        <p class="muted">Karar veremediğinizde çark seçsin. Listelerinizden seçer.</p>
        <h3 class="mini-title">1 · Neyden seçelim?</h3>
        <div class="choice-row" id="src">
          ${SOURCES.map(([k, e, l]) => `<button class="choice ${st.source === k ? 'active' : ''}" data-src="${k}" ${P[k].length ? '' : 'disabled'}>${icon(e, 'choice-ic')}<b>${l}</b><small>${P[k].length} seçenek</small></button>`).join('')}
          <button class="choice dice ${st.source === 'random' ? 'active' : ''}" data-src="random">${icon('dice', 'choice-ic')}<b>Sürpriz</b><small>o da rastgele</small></button>
        </div>
        <h3 class="mini-title">2 · Hangi tür?</h3>
        <div class="chips" id="genres">
          <button class="chip ${!st.genre ? 'active' : ''}" data-genre="">Fark etmez</button>
          ${genres.map((g) => `<button class="chip ${st.genre === g ? 'active' : ''}" data-genre="${esc(g)}">${esc(g)}</button>`).join('')}
          <button class="chip dice ${st.genre === 'random' ? 'active' : ''}" data-genre="random">${icon('dice')} Rastgele tür</button>
        </div>
        <button class="btn primary big spin-btn" id="spin2">${icon('wheel')} Çarkı çevir!</button>
        <div id="result" class="wheel-result"></div>
      </div>
    </div>`;

  $$('[data-src]', view).forEach((b) => (b.onclick = () => { st.source = b.dataset.src; st.genre = st.source === 'random' ? 'random' : ''; renderWheel(view); }));
  $$('[data-genre]', view).forEach((b) => (b.onclick = () => { st.genre = b.dataset.genre; renderWheel(view); }));
  const go = () => spin(view, P);
  $('#spin', view).onclick = go;
  $('#spin2', view).onclick = go;
  hydrateImages(view);
}

function sample(list) {
  const a = [...list].sort(() => Math.random() - 0.5);
  return a.slice(0, 12);
}

function wheelSvg(items) {
  if (!items.length) {
    return `<svg viewBox="-100 -100 200 200"><circle r="96" fill="var(--bg2)" stroke="var(--line)" stroke-width="2"/>
      <text text-anchor="middle" y="4" font-size="9" fill="var(--muted)">Bu seçimde liste boş</text></svg>`;
  }
  const n = Math.max(items.length, 2);
  const seg = 360 / n;
  const pt = (a, r) => [Math.sin((a * Math.PI) / 180) * r, -Math.cos((a * Math.PI) / 180) * r];
  const segs = Array.from({ length: n }, (_, i) => {
    const it = items[i % items.length];
    const [x1, y1] = pt(i * seg, 96), [x2, y2] = pt((i + 1) * seg, 96);
    const WC = ['#8f6bb3', '#e0577d', '#f0a64f', '#4f9a8a', '#5b7fc4', '#c46a9e'];
    const c = WC[i === n - 1 && n > 1 && i % WC.length === 0 ? 2 : i % WC.length];
    const label = it.title.length > 13 ? it.title.slice(0, 12) + '…' : it.title;
    const mid = i * seg + seg / 2, flip = mid > 0 && mid < 180 ? -90 : 90;
    return `<path d="M0 0 L${x1} ${y1} A96 96 0 0 1 ${x2} ${y2} Z" fill="${c}" stroke="#fff" stroke-width="1.5"/>
      <text transform="rotate(${mid}) translate(0 -60) rotate(${flip})" text-anchor="middle" dominant-baseline="middle" font-size="${n > 8 ? 6.5 : 8}" font-weight="800" fill="#fff">${esc(label)}</text>`;
  }).join('');
  return `<svg viewBox="-100 -100 200 200" data-n="${n}" data-ids="${items.map((i) => i.id).join(',')}">
    <circle r="97" fill="#fff8f0" stroke="#8f6bb3" stroke-width="5"/>${segs}
    ${Array.from({ length: n }, (_, i) => { const [x, y] = pt(i * seg, 97); return `<circle cx="${x}" cy="${y}" r="2.2" fill="#ffe9a8"/>`; }).join('')}
  </svg>`;
}

let spinning = false;
async function spin(view, P) {
  if (spinning) return;
  const result = $('#result', view);
  let source = st.source;
  let genre = st.genre;
  spinning = true;
  try {
    // 1) Kaynak rastgele ise önce onu seç
    if (source === 'random') {
      const avail = SOURCES.filter(([k]) => P[k].length).map(([k]) => k);
      if (!avail.length) { toast('Listeler boş: önce film, oyun ya da kitap ekleyin'); return; }
      source = await shuffleHighlight($$('[data-src]', view).filter((b) => avail.includes(b.dataset.src)), (b) => b.dataset.src, pick(avail));
    }
    let pool = P[source];
    // 2) Tür rastgele ise türü seç
    if (genre === 'random') {
      const gs = [...new Set(pool.map((i) => i.genre).filter(Boolean))];
      if (gs.length) {
        genre = pick(gs);
        result.innerHTML = `<div class="slot-line">Tür: <b id="gslot">…</b></div>`;
        for (let i = 0; i < 14; i++) { $('#gslot', view).textContent = pick(gs); await sleep(60 + i * 8); }
        $('#gslot', view).textContent = genre;
      } else genre = '';
    }
    if (genre) pool = pool.filter((i) => i.genre === genre);
    if (!pool.length) { toast('Bu seçimde liste boş 😅'); return; }

    // 3) Çarkı bu havuzla yeniden kur ve çevir
    const items = sample(pool);
    const wheel = $('#wheel', view);
    wheel.innerHTML = wheelSvg(items);
    const n = Math.max(items.length, 2);
    const seg = 360 / n;
    const idx = Math.floor(Math.random() * n);
    const winner = items[idx % items.length];
    const center = idx * seg + seg / 2 + (Math.random() - 0.5) * seg * 0.6;
    const base = st.rot - (st.rot % 360);
    st.rot = base + 360 * 6 + (360 - center);
    wheel.classList.add('spinning');
    wheel.style.transform = `rotate(${st.rot}deg)`;
    await sleep(4300);
    wheel.classList.remove('spinning');
    await bump('spins');
    app.syncGame?.();

    const K = KINDS[source];
    const next = source === 'movies' ? null : source === 'games' ? 'playing' : 'reading';
    result.innerHTML = `<div class="win-card pop" style="--c:${colorOf(winner)}">
      <div class="win-img">${media({ imageId: winner.cover, url: winner.coverUrl, title: winner.title, id: winner.id })}</div>
      <div><small>${K.emoji} Çark konuştu${genre ? ` · ${esc(genre)}` : ''}</small><b>${esc(winner.title)}</b>
      <span class="muted small">${K.sub(winner).filter(Boolean).map(esc).join(' · ')}</span>
      <div class="actions">${next ? `<button class="btn small primary" id="accept">${source === 'games' ? icon('game') + ' Başlıyoruz!' : icon('book') + ' Okumaya başla'}</button>` : '<a class="btn small primary" href="#filmler">' + icon('film') + ' Filme git</a>'}
      <button class="btn small ghost" id="detail">Detay</button></div></div></div>`;
    hydrateImages(result);
    confetti(result);
    $('#detail', view).onclick = () => openItemCard(source, winner);
    $('#accept', view)?.addEventListener('click', () => setStatus(source, winner, next));
  } finally {
    spinning = false;
  }
}

async function shuffleHighlight(buttons, key, final) {
  for (let i = 0; i < 12; i++) {
    buttons.forEach((b) => b.classList.remove('active'));
    buttons[i % buttons.length].classList.add('active');
    await sleep(70 + i * 10);
  }
  buttons.forEach((b) => b.classList.toggle('active', key(b) === final));
  await sleep(250);
  return final;
}

export function confetti(host) {
  const box = document.createElement('div');
  box.className = 'confetti';
  box.innerHTML = Array.from({ length: 24 }, (_, i) =>
    `<i style="--x:${Math.random() * 100}%;--d:${0.6 + Math.random() * 0.8}s;--c:${SPINE_COLORS[i % SPINE_COLORS.length]};--r:${Math.random() * 360}deg"></i>`).join('');
  host.append(box);
  setTimeout(() => box.remove(), 1600);
}
