import { icon } from '../icons.js';
// Puanlarımız: podyum, sıralamalar, uyum oranımız, en tartışmalılar.
import { db } from '../db.js';
import { $$, esc, media, avgRating, fmtScore, hydrateImages, avatar } from '../ui.js';
import { PEOPLE } from '../config.js';
import { KINDS, colorOf, openItemCard } from './library.js';

let tab = 'all';

export async function renderRatings(view) {
  const data = {};
  for (const k of Object.keys(KINDS)) data[k] = (await db.list(k)).map((i) => ({ ...i, _kind: k }));
  const pool = tab === 'all' ? Object.values(data).flat() : data[tab];
  const rated = pool.filter((i) => avgRating(i) != null).sort((a, b) => avgRating(b) - avgRating(a));
  const both = rated.filter((i) => PEOPLE.every((p) => i.ratings?.[p.id]));
  const [A, B] = PEOPLE;
  const diff = (i) => Math.abs(i.ratings[A.id] - i.ratings[B.id]);
  const match = both.length ? Math.round(100 - (both.reduce((s, i) => s + diff(i), 0) / both.length) * 10) : null;
  const avgOf = (p) => { const r = rated.map((i) => Number(i.ratings?.[p.id])).filter(Boolean); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null; };
  const pending = pool.filter((i) => ['watched', 'done'].includes(i.status) && avgRating(i) == null);
  const fights = [...both].sort((a, b) => diff(b) - diff(a)).filter((i) => diff(i) >= 2).slice(0, 5);
  const podium = rated.slice(0, 3);

  const row = (i, n) => `<button class="rank-row" data-k="${i._kind}" data-id="${i.id}">
    <span class="rank-n">${n}</span>
    <span class="rank-thumb">${media({ imageId: i.cover, url: i.coverUrl, title: i.title, id: i.id })}</span>
    <span class="rank-title"><b>${esc(i.title)}</b><small>${KINDS[i._kind].emoji} ${esc(i.genre || '')}</small></span>
    <span class="rank-bars">${PEOPLE.map((p) => `<span class="rbar" style="--c:${p.color};--w:${(Number(i.ratings?.[p.id]) || 0) * 10}%"><i></i><em>${i.ratings?.[p.id] || '–'}</em></span>`).join('')}</span>
    <span class="rank-avg">♥ ${fmtScore(avgRating(i))}</span>
  </button>`;

  view.innerHTML = `
    <div class="board-head"><div><h1 class="hand-title">Puanlarımız</h1>
      <p class="muted">Herkes kendi puanını verir, ortak puanımız ikimizin ortalaması.</p></div>
      <div class="tabs">${[['all', 'Hepsi'], ['movies', icon('film') + ' Film'], ['games', icon('game') + ' Oyun'], ['books', icon('book') + ' Kitap']].map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
    </div>
    ${rated.length ? `
    <div class="podium">
      ${[1, 0, 2].map((n) => podium[n] ? `<button class="pod p${n + 1}" data-k="${podium[n]._kind}" data-id="${podium[n].id}" style="--c:${colorOf(podium[n])}">
        <span class="pod-img">${media({ imageId: podium[n].cover, url: podium[n].coverUrl, title: podium[n].title, id: podium[n].id })}</span>
        <b>${esc(podium[n].title)}</b><span class="pod-score">♥ ${fmtScore(avgRating(podium[n]))}</span>
        <span class="pod-step">${['🥇', '🥈', '🥉'][n]}</span></button>` : '<span class="pod empty"></span>').join('')}
    </div>
    <div class="score-stats">
      <div class="sstat"><small>Uyum oranımız</small><b>${match == null ? '–' : '%' + match}</b><span>${both.length} ortak puan üzerinden</span></div>
      ${PEOPLE.map((p) => `<div class="sstat" style="--c:${p.color}"><small>${avatar(p.id)} ${esc(p.name)} ortalaması</small><b>${avgOf(p) == null ? '–' : fmtScore(Math.round(avgOf(p) * 10) / 10)}</b><span>${rated.filter((i) => i.ratings?.[p.id]).length} puan verdi</span></div>`).join('')}
      <div class="sstat"><small>Daha cömert olan</small><b>${avgOf(A) == null || avgOf(B) == null ? '–' : avgOf(A) === avgOf(B) ? 'Berabere' : (avgOf(A) > avgOf(B) ? A : B).name}</b><span>puanları daha yüksek 😄</span></div>
    </div>
    <h2 class="shelf-title">${icon('trophy','st-ic')} Sıralama</h2>
    <div class="ranks">${rated.map((i, n) => row(i, n + 1)).join('')}</div>
    ${fights.length ? `<h2 class="shelf-title">${icon('flame','st-ic')} En çok anlaşamadıklarımız</h2><div class="ranks">${fights.map((i, n) => row(i, n + 1)).join('')}</div>` : ''}`
    : '<div class="cork-empty"><span>⭐</span><p>Henüz puan verilmemiş. Bitirdiğiniz bir filme, oyuna ya da kitaba puan verin.</p></div>'}
    ${pending.length ? `<h2 class="shelf-title">${icon('hourglass','st-ic')} Puan bekleyenler <span class="count">${pending.length}</span></h2>
      <div class="chips">${pending.map((i) => `<button class="chip" data-k="${i._kind}" data-id="${i.id}">${KINDS[i._kind].emoji} ${esc(i.title)}</button>`).join('')}</div>` : ''}`;

  $$('[data-tab]', view).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; renderRatings(view).then(() => hydrateImages(view)); }));
  const all = Object.fromEntries(Object.values(data).flat().map((i) => [i.id, i]));
  $$('[data-id]', view).forEach((b) => (b.onclick = () => {
    const { _kind, ...item } = all[b.dataset.id];
    openItemCard(b.dataset.k, item);
  }));
}
