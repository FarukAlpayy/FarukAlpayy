import { db } from '../db.js';
import {
  $, $$, esc, media, openModal, field, input, textarea, toast, app, fmtDate, state, openLightbox, emptyState,
  ratingsHtml, today,
} from '../ui.js';
import { photoItems } from './photos.js';
import { shotItems } from './shots.js';

const EMOJIS = ['✨', '💞', '💋', '🎉', '✈️', '🏠', '🐶', '🍕', '🎂', '💍', '🌊', '🎁', '🌹', '🏆'];
let kindFilter = 'all';

/** Tüm kayıtlardan tarih sıralı olaylar üretir (ana sayfa da kullanıyor). */
export async function buildEvents() {
  const [games, movies, photos, shots, moments] = await Promise.all(
    ['games', 'movies', 'photos', 'shots', 'moments'].map((s) => db.list(s)),
  );
  const gamesById = Object.fromEntries(games.map((g) => [g.id, g]));
  const ev = [];
  const s = state.settings;
  if (s.startDate) ev.push({ kind: 'moment', date: s.startDate, emoji: '💞', title: 'Hikâyemiz başladı', special: true });

  for (const m of moments) ev.push({ kind: 'moment', date: m.date, emoji: m.emoji || '✨', title: m.title, note: m.note, moment: m });
  for (const g of games) {
    if (g.startedAt) ev.push({ kind: 'game', date: g.startedAt, emoji: '🎮', title: `${g.title} oynamaya başladık`, href: `#/oyunlar/${g.id}`, thumb: g });
    if (g.finishedAt && g.status === 'done')
      ev.push({ kind: 'game', date: g.finishedAt, emoji: '🏆', title: `${g.title} bitti!`, href: `#/oyunlar/${g.id}`, thumb: g, rated: g });
  }
  for (const m of movies.filter((x) => x.status === 'watched' && x.watchedAt))
    ev.push({ kind: 'movie', date: m.watchedAt, emoji: m.kind === 'dizi' ? '📺' : '🎬', title: `${m.title} izledik`, note: m.note, href: '#/filmler', thumb: { ...m, cover: m.poster, coverUrl: m.posterUrl }, rated: m });

  // Fotoğrafları gün + albüm, oyun anlarını gün + oyun bazında grupla
  const group = (list, keyFn) => {
    const map = new Map();
    for (const x of list.filter((x) => x.date)) {
      const k = x.date + '|' + keyFn(x);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x);
    }
    return [...map.values()];
  };
  for (const ps of group(photos, (p) => p.album || p.place || '')) {
    const p = ps[0];
    const where = p.album || p.place;
    ev.push({ kind: 'photo', date: p.date, emoji: '📸', title: where ? `${where}` : `${ps.length} yeni fotoğraf`, sub: `${ps.length} fotoğraf${p.place && p.album ? ` · 📍 ${p.place}` : ''}`, photos: ps });
  }
  for (const ss of group(shots, (x) => x.gameId || '')) {
    const g = gamesById[ss[0].gameId];
    ev.push({ kind: 'shot', date: ss[0].date, emoji: '🕹️', title: g ? `${g.title} anları` : 'Oyun anları', sub: `${ss.length} ekran görüntüsü`, shots: ss, gamesById });
  }
  return ev.sort((a, b) => b.date.localeCompare(a.date) || (a.special ? 1 : 0) - (b.special ? 1 : 0));
}

export async function renderTimeline(view) {
  const all = await buildEvents();
  const list = all.filter((e) => kindFilter === 'all' || e.kind === kindFilter);
  const years = [];
  for (const e of list) {
    const y = e.date.slice(0, 4);
    if (years.at(-1)?.year !== y) years.push({ year: y, items: [] });
    years.at(-1).items.push(e);
  }
  const filters = [['all', 'Hepsi'], ['moment', '✨ Özel anlar'], ['photo', '📸 Fotoğraflar'], ['game', '🎮 Oyunlar'], ['movie', '🎬 Filmler'], ['shot', '🕹️ Oyun anları']];

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Zaman Tünelimiz</h1><p class="sub">Birlikte yaşadığımız her şey, tarih sırasıyla</p></div>
      <button class="btn primary" id="add">+ Özel an ekle</button>
    </div>
    <div class="filters"><div class="chips">
      ${filters.map(([k, l]) => `<button class="chip ${kindFilter === k ? 'active' : ''}" data-kind="${k}">${l}</button>`).join('')}
    </div></div>
    ${list.length
      ? `<div class="timeline">${years.map((y) => `
          <div class="tl-year"><span>${y.year}</span></div>
          ${y.items.map((e, i) => eventHtml(e, `${y.year}-${i}`)).join('')}`).join('')}
        </div>`
      : emptyState('📅', 'Zaman tüneli henüz boş.<br>İlk buluşma, ilk tatil, ilk “seni seviyorum”… Özel anlarınızı ekleyin.', '<button class="btn primary" id="add2">İlk anı ekle</button>')}`;

  $('#add', view).onclick = () => openMomentForm();
  $('#add2', view)?.addEventListener('click', () => openMomentForm());
  $$('[data-kind]', view).forEach((b) => (b.onclick = () => { kindFilter = b.dataset.kind; app.refresh(); }));

  const byKey = {};
  years.forEach((y) => y.items.forEach((e, i) => (byKey[`${y.year}-${i}`] = e)));
  for (const el of $$('.tl-item', view)) {
    const e = byKey[el.dataset.key];
    $('.tl-edit', el)?.addEventListener('click', () => openMomentForm(e.moment));
    $$('.tl-thumbs > *', el).forEach((t, i) =>
      t.addEventListener('click', () => openLightbox(e.photos ? photoItems(e.photos) : shotItems(e.shots, e.gamesById), i)));
  }
}

function eventHtml(e, key) {
  const thumbs = e.photos || e.shots;
  const tag = e.href ? 'a' : 'div';
  return `<${tag} class="tl-item card ${e.special ? 'special' : ''} k-${e.kind}" data-key="${key}" ${e.href ? `href="${e.href}"` : ''}>
    <span class="tl-dot">${e.emoji}</span>
    ${e.thumb ? `<div class="tl-cover">${media({ imageId: e.thumb.cover, url: e.thumb.coverUrl, title: e.thumb.title, id: e.thumb.id })}</div>` : ''}
    <div class="tl-content">
      <div class="tl-date">${fmtDate(e.date)}</div>
      <div class="tl-title">${esc(e.title)}</div>
      ${e.sub ? `<div class="muted small">${esc(e.sub)}</div>` : ''}
      ${e.rated ? ratingsHtml(e.rated) : ''}
      ${e.note ? `<p class="tl-note">${esc(e.note)}</p>` : ''}
      ${thumbs ? `<div class="tl-thumbs">${thumbs.slice(0, 6).map((x) => media({ imageId: x.image, id: x.id })).join('')}${thumbs.length > 6 ? `<span class="more">+${thumbs.length - 6}</span>` : ''}</div>` : ''}
    </div>
    ${e.moment ? '<button class="icon-btn sm tl-edit" title="Düzenle">✏️</button>' : ''}
  </${tag}>`;
}

export function openMomentForm(moment) {
  const m = moment ? { ...moment } : { emoji: '✨', date: today() };
  openModal({
    title: moment ? 'Anı düzenle' : 'Özel an ekle ✨',
    body: `<div class="form-grid">
      ${field('Ne oldu? *', input('title', m.title, 'required placeholder="ör. İlk buluşmamız, ilk tatilimiz…"'), 'full')}
      ${field('Tarih *', input('date', m.date, 'type="date" required'))}
      <div class="field"><span>Simge</span><div class="emoji-pick">${EMOJIS.map((e) => `<label><input type="radio" name="emoji" value="${e}" ${m.emoji === e ? 'checked' : ''}><span>${e}</span></label>`).join('')}</div></div>
      ${field('Not', textarea('note', m.note, 'rows="3" placeholder="O günü anlatan birkaç cümle…"'), 'full')}
    </div>`,
    onSubmit: async (fd) => {
      Object.assign(m, { title: fd.get('title').trim(), date: fd.get('date'), emoji: fd.get('emoji') || '✨', note: fd.get('note').trim() });
      await db.put('moments', m);
      toast('Zaman tüneline eklendi ✨');
      await app.refresh();
    },
    onDelete: moment ? async () => { await db.remove('moments', m.id); toast('Silindi'); await app.refresh(); } : null,
  });
}
