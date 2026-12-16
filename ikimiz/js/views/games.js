import { db, deleteImage } from '../db.js';
import {
  $, $$, esc, media, ratingsHtml, openModal, field, input, select, textarea, datalist, imageField, applyImageField,
  toast, app, whoLabel, whoOptions, n1, n2, fmtDate, today, ratingOpts, openLightbox, emptyState, byDateDesc,
} from '../ui.js';
import { openShotForm, shotCard, shotItems } from './shots.js';

export const STATUSES = [
  ['plan', 'Oynayacağız', '🗓️'],
  ['playing', 'Oynuyoruz', '🔥'],
  ['done', 'Bitirdik', '🏆'],
];
const PLATFORMS = ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Mobil', 'Tarayıcı', 'Masa oyunu'];
const GENRES = ['Co-op', 'Macera', 'Aksiyon', 'Bulmaca', 'Korku', 'RPG', 'Yarış', 'Simülasyon', 'Parti', 'Hayatta kalma', 'Strateji'];

export async function renderGames(view, params) {
  if (params[0]) return renderDetail(view, params[0]);

  const [games, shots] = await Promise.all([db.list('games'), db.list('shots')]);
  const shotCount = (id) => shots.filter((s) => s.gameId === id).length;

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Oyunlarımız</h1><p class="sub">Birlikte oynadıklarımız ve sırada bekleyenler. Kartları sütunlar arasında sürükleyebilirsin.</p></div>
      <button class="btn primary" id="add">+ Oyun ekle</button>
    </div>
    <div class="kanban">
      ${STATUSES.map(([key, label, emoji]) => {
        const items = games.filter((g) => g.status === key).sort(byDateDesc(key === 'done' ? 'finishedAt' : 'updatedAt'));
        return `<section class="col" data-col="${key}">
          <h3>${emoji} ${label} <span class="count">${items.length}</span></h3>
          <div class="col-body">
            ${items.map((g) => gameCard(g, shotCount(g.id))).join('') || `<p class="col-empty">${key === 'plan' ? 'Oynamak istediğiniz oyunları ekleyin' : 'Kartı buraya sürükleyin'}</p>`}
          </div>
        </section>`;
      }).join('')}
    </div>`;

  $('#add', view).onclick = () => openGameForm();
  const byId = Object.fromEntries(games.map((g) => [g.id, g]));

  for (const card of $$('.game-card', view)) {
    const g = byId[card.dataset.id];
    for (const b of $$('[data-move]', card)) {
      b.onclick = () => {
        const idx = STATUSES.findIndex((s) => s[0] === g.status) + Number(b.dataset.move);
        moveGame(g, STATUSES[idx][0]);
      };
    }
    card.ondragstart = (e) => { e.dataTransfer.setData('text/plain', g.id); card.classList.add('dragging'); };
    card.ondragend = () => card.classList.remove('dragging');
  }
  for (const col of $$('.col', view)) {
    col.ondragover = (e) => { e.preventDefault(); col.classList.add('over'); };
    col.ondragleave = (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('over'); };
    col.ondrop = (e) => {
      e.preventDefault();
      col.classList.remove('over');
      const g = byId[e.dataTransfer.getData('text/plain')];
      if (g && g.status !== col.dataset.col) moveGame(g, col.dataset.col);
    };
  }
}

function gameCard(g, shotCount) {
  const idx = STATUSES.findIndex((s) => s[0] === g.status);
  const foot = [shotCount ? `📸 ${shotCount}` : '', g.suggestedBy ? `💡 ${esc(whoLabel(g.suggestedBy))}` : ''].filter(Boolean).join(' · ');
  return `<article class="game-card card" draggable="true" data-id="${g.id}">
    <a class="gc-cover" href="#/oyunlar/${g.id}">${media({ imageId: g.cover, url: g.coverUrl, title: g.title, id: g.id })}</a>
    <div class="gc-body">
      <a href="#/oyunlar/${g.id}" class="gc-title">${esc(g.title)}</a>
      <div class="meta">${[g.platform, g.genre].filter(Boolean).map(esc).join(' · ')}</div>
      ${g.status === 'done' ? ratingsHtml(g) : ''}
      <div class="gc-foot">
        <span class="muted small">${foot}</span>
        <span class="move">
          ${idx > 0 ? `<button class="icon-btn sm" data-move="-1" title="${STATUSES[idx - 1][1]}">‹</button>` : ''}
          ${idx < 2 ? `<button class="icon-btn sm" data-move="1" title="${STATUSES[idx + 1][1]}">›</button>` : ''}
        </span>
      </div>
    </div>
  </article>`;
}

async function moveGame(g, status) {
  g.status = status;
  if (status === 'playing' && !g.startedAt) g.startedAt = today();
  if (status === 'done' && !g.finishedAt) g.finishedAt = today();
  await db.put('games', g);
  await app.refresh();
  if (status === 'done') {
    toast('Tebrikler! 🏆 Şimdi puanlarınızı verin');
    openGameForm(g);
  }
}

export function openGameForm(game, defaults = {}) {
  const g = game ? { ...game } : { status: 'plan', ...defaults };
  openModal({
    title: game ? 'Oyunu düzenle' : 'Yeni oyun 🎮',
    wide: true,
    body: `<div class="form-grid">
      ${field('Oyunun adı *', input('title', g.title, 'required autocomplete="off"'), 'full')}
      ${field('Platform', input('platform', g.platform, 'list="dl-platforms"') + datalist('dl-platforms', PLATFORMS))}
      ${field('Tür', input('genre', g.genre, 'list="dl-genres" placeholder="ör. Co-op"') + datalist('dl-genres', GENRES))}
      ${field('Durum', select('status', STATUSES.map(([v, l, e]) => [v, `${e} ${l}`]), g.status))}
      ${field('Kim önerdi?', select('suggestedBy', whoOptions(), g.suggestedBy))}
      ${imageField('cover', { imageId: g.cover, url: g.coverUrl })}
      ${field('Başladığımız gün', input('startedAt', g.startedAt, 'type="date"'))}
      ${field('Bitirdiğimiz gün', input('finishedAt', g.finishedAt, 'type="date"'))}
      ${field(`${n1()} puanı`, select('rating1', ratingOpts(), g.rating1))}
      ${field(`${n2()} puanı`, select('rating2', ratingOpts(), g.rating2))}
      ${field('Kaç saat oynadık?', input('hours', g.hours, 'type="number" min="0" step="0.5" inputmode="decimal"'))}
      ${field('Notlarımız', textarea('note', g.note, 'placeholder="Unutamadığımız an, iç şakalar, kim kimi sattı…"'), 'full')}
    </div>`,
    onSubmit: async (fd) => {
      for (const k of ['title', 'platform', 'genre', 'status', 'suggestedBy', 'startedAt', 'finishedAt', 'rating1', 'rating2', 'hours', 'note'])
        g[k] = (fd.get(k) || '').trim();
      await applyImageField(fd, 'cover', g, 'cover', 'coverUrl');
      await db.put('games', g);
      toast(game ? 'Güncellendi ✓' : 'Oyun eklendi 🎮');
      await app.refresh();
    },
    onDelete: game
      ? async () => {
          await deleteImage(g.cover);
          await db.remove('games', g.id);
          toast('Oyun silindi');
          if (location.hash.startsWith('#/oyunlar/')) location.hash = '#/oyunlar';
          else await app.refresh();
        }
      : null,
  });
}

async function renderDetail(view, id) {
  const [g, allShots, games] = await Promise.all([db.get('games', id), db.list('shots'), db.list('games')]);
  if (!g) {
    view.innerHTML = `<a href="#/oyunlar" class="back">← Oyunlarımız</a>${emptyState('🤔', 'Bu oyun bulunamadı.')}`;
    return;
  }
  const shots = allShots.filter((s) => s.gameId === id).sort(byDateDesc('date'));
  const gamesById = Object.fromEntries(games.map((x) => [x.id, x]));
  const st = STATUSES.find((s) => s[0] === g.status) || STATUSES[0];
  const fact = (k, v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '');

  view.innerHTML = `
    <a href="#/oyunlar" class="back">← Oyunlarımız</a>
    <section class="detail">
      <div class="detail-cover card">${media({ imageId: g.cover, url: g.coverUrl, title: g.title, id: g.id })}</div>
      <div class="detail-info">
        <div class="chips">
          <span class="chip status-${g.status}">${st[2]} ${st[1]}</span>
          ${g.platform ? `<span class="chip">${esc(g.platform)}</span>` : ''}
          ${g.genre ? `<span class="chip">${esc(g.genre)}</span>` : ''}
        </div>
        <h1>${esc(g.title)}</h1>
        <dl class="facts">
          ${fact('Başladık', fmtDate(g.startedAt))}
          ${fact('Bitirdik', fmtDate(g.finishedAt))}
          ${fact('Süre', g.hours ? `${g.hours} saat` : '')}
          ${fact('Öneren', whoLabel(g.suggestedBy))}
        </dl>
        ${ratingsHtml(g, true)}
        ${g.note ? `<blockquote class="note">${esc(g.note)}</blockquote>` : ''}
        <div class="actions">
          <button class="btn ghost" id="edit">✏️ Düzenle</button>
          <button class="btn primary" id="addshot">📸 Ekran görüntüsü ekle</button>
        </div>
      </div>
    </section>
    <h2 class="section-title">Bu oyundan anlarımız <span class="count">${shots.length}</span></h2>
    ${shots.length
      ? `<div class="shot-grid">${shots.map((s) => shotCard(s, gamesById)).join('')}</div>`
      : emptyState('🕹️', 'Henüz bu oyundan bir ekran görüntüsü yok.')}`;

  $('#edit', view).onclick = () => openGameForm(g);
  $('#addshot', view).onclick = () => openShotForm(null, { gameId: g.id });
  const items = shotItems(shots, gamesById);
  $$('.shot', view).forEach((el, i) => (el.onclick = () => openLightbox(items, i)));
}
