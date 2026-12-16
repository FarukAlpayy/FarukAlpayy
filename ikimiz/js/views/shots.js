import { db, deleteImage } from '../db.js';
import {
  $, $$, esc, media, openModal, field, input, select, textarea, dropzone, tagPicker, toast, app, fmtDate,
  dateFromTs, openLightbox, emptyState, byDateDesc, saveFiles, hydrateImages,
} from '../ui.js';

export const TAGS = ['komik', 'epik', 'zafer', 'yenilgi', 'bug', 'manzara', 'ilk kez', 'tatlı'];
let gameFilter = 'all';
let tagFilter = '';

export function shotCard(s, gamesById) {
  const game = gamesById[s.gameId];
  return `<figure class="shot" data-id="${s.id}" tabindex="0">
    ${media({ imageId: s.image, title: s.caption, id: s.id })}
    <figcaption>
      ${game ? `<span class="shot-game">🎮 ${esc(game.title)}</span>` : ''}
      ${s.caption ? `<span class="shot-cap">${esc(s.caption)}</span>` : ''}
      ${(s.tags || []).length ? `<span class="shot-tags">${s.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</span>` : ''}
    </figcaption>
  </figure>`;
}

export function shotItems(list, gamesById) {
  return list.map((s) => ({
    imageId: s.image,
    title: s.caption || gamesById[s.gameId]?.title || 'Oyun anı',
    meta: [gamesById[s.gameId]?.title, fmtDate(s.date), (s.tags || []).map((t) => '#' + t).join(' ')]
      .filter(Boolean).map(esc).join(' · '),
    onEdit: () => openShotForm(s),
  }));
}

export async function openShotForm(shot, { gameId = '' } = {}) {
  const games = (await db.list('games')).sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  const s = shot ? { ...shot, tags: [...(shot.tags || [])] } : { gameId, tags: [] };
  const allTags = [...new Set([...TAGS, ...s.tags])];
  openModal({
    title: shot ? 'Anı düzenle' : 'Oyun anı ekle 🕹️',
    wide: true,
    body: `<div class="form-grid">
      ${shot ? `<div class="field full"><div class="edit-preview" data-img="${esc(s.image)}"></div></div>` : dropzone('Ekran görüntülerini seç ya da buraya sürükle')}
      ${field('Hangi oyun?', select('gameId', [['', '— Seçilmedi'], ...games.map((g) => [g.id, g.title])], s.gameId))}
      ${field('Tarih', input('date', s.date, 'type="date"'))}
      <div class="field full"><span>Etiketler</span>${tagPicker('tags', allTags, s.tags)}
        ${input('extraTags', '', 'placeholder="Başka etiket ekle (virgülle ayır)"')}</div>
      ${field('Bu anın hikâyesi', textarea('caption', s.caption, 'placeholder="ör. Son saniyede kurtardığın o an 😅"'), 'full')}
    </div>
    ${shot ? '' : '<p class="muted small">Tarihi boş bırakırsan her dosyanın kendi tarihi kullanılır.</p>'}`,
    submitLabel: shot ? 'Kaydet' : 'Ekle',
    onSubmit: async (fd, form, btn) => {
      const tags = [...new Set([
        ...fd.getAll('tags'),
        ...(fd.get('extraTags') || '').split(',').map((t) => t.trim().toLocaleLowerCase('tr-TR').replace(/^#/, '')).filter(Boolean),
      ])];
      const common = { gameId: fd.get('gameId'), caption: fd.get('caption').trim(), tags };
      if (shot) {
        Object.assign(s, common, { date: fd.get('date') });
        await db.put('shots', s);
        toast('Güncellendi ✓');
      } else {
        const files = fd.getAll('files').filter((f) => f.size);
        if (!files.length) { toast('Önce en az bir görsel seç 📷'); return false; }
        await saveFiles(files, btn, (image, file) => ({ ...common, image, date: fd.get('date') || dateFromTs(file.lastModified) }), 'shots', db);
        toast(`${files.length} an eklendi 🕹️`);
      }
      await app.refresh();
    },
    onDelete: shot
      ? async () => { await deleteImage(s.image); await db.remove('shots', s.id); toast('Silindi'); await app.refresh(); }
      : null,
  });
}

export async function renderShots(view) {
  const [shots, games] = await Promise.all([db.list('shots'), db.list('games')]);
  const gamesById = Object.fromEntries(games.map((g) => [g.id, g]));
  const usedGames = games.filter((g) => shots.some((s) => s.gameId === g.id));
  const usedTags = [...new Set(shots.flatMap((s) => s.tags || []))];
  if (gameFilter !== 'all' && !gamesById[gameFilter]) gameFilter = 'all';

  const list = shots
    .filter((s) => gameFilter === 'all' || s.gameId === gameFilter)
    .filter((s) => !tagFilter || (s.tags || []).includes(tagFilter))
    .sort(byDateDesc('date'));

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Oyun Anlarımız</h1><p class="sub">Birlikte oynarken yakaladığımız komik, epik ve güzel anlar</p></div>
      <button class="btn primary" id="add">+ Ekran görüntüsü ekle</button>
    </div>
    ${shots.length ? `<div class="filters">
      <div class="chips">
        <button class="chip ${gameFilter === 'all' ? 'active' : ''}" data-game="all">Tüm oyunlar <b>${shots.length}</b></button>
        ${usedGames.map((g) => `<button class="chip ${gameFilter === g.id ? 'active' : ''}" data-game="${g.id}">${esc(g.title)}</button>`).join('')}
      </div>
      ${usedTags.length ? `<div class="chips">${usedTags.map((t) => `<button class="chip tag-chip ${tagFilter === t ? 'active' : ''}" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
    </div>` : ''}
    ${list.length
      ? `<div class="shot-grid">${list.map((s) => shotCard(s, gamesById)).join('')}</div>`
      : shots.length
        ? emptyState('🔍', 'Bu filtreye uyan bir an yok.')
        : emptyState('🕹️', 'Henüz hiç oyun anı eklenmedi.<br>Komik bir bug, epik bir zafer, güzel bir manzara… hepsi burada saklansın.',
            '<button class="btn primary" id="add2">İlk anı ekle</button>')}`;

  $('#add', view).onclick = () => openShotForm();
  $('#add2', view)?.addEventListener('click', () => openShotForm());
  $$('[data-game]', view).forEach((b) => (b.onclick = () => { gameFilter = b.dataset.game; app.refresh(); }));
  $$('[data-tag]', view).forEach((b) => (b.onclick = () => { tagFilter = tagFilter === b.dataset.tag ? '' : b.dataset.tag; app.refresh(); }));
  const items = shotItems(list, gamesById);
  $$('.shot', view).forEach((el, i) => {
    el.onclick = () => openLightbox(items, i);
    el.onkeydown = (e) => e.key === 'Enter' && openLightbox(items, i);
  });
  hydrateImages(view);
}
