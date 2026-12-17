// Anı albümümüz: oyunlardan ekran görüntüleri ve rastgele görseller. Bir ayakkabı kutusundan dökülen kartlar:
// kartı çevir, arkasında notu var; "Karıştır" ile yeniden dök.
import { db, deleteImage } from '../db.js';
import { icon } from '../icons.js';
import {
  $, $$, esc, media, openModal, field, input, textarea, datalist, dropzone, tagPicker, toast, app, fmtDate,
  dateFromTs, openLightbox, saveFiles, hydrateImages, me, nameOf, hash,
} from '../ui.js';

export const TAGS = ['komik', 'epik', 'zafer', 'yenilgi', 'bug', 'manzara', 'ilk kez', 'tatlı', 'rastgele'];
let filter = '';
let seed = 1;
let wall = false;

export async function renderShots(view) {
  const shots = await db.list('shots');
  const games = [...new Set(shots.map((s) => s.game).filter(Boolean))];
  const tags = [...new Set(shots.flatMap((s) => s.tags || []))];
  const list = shots.filter((s) => !filter || s.game === filter || (s.tags || []).includes(filter))
    .sort((a, b) => (hash(a.id + seed) % 1000) - (hash(b.id + seed) % 1000));

  view.innerHTML = `
    <div class="board-head">
      <div><h1 class="hand-title">Oyun Anılarımız</h1>
      <p class="muted">Oyunlardan yakaladığımız anlar, rastgele görseller, saçma ekran görüntüleri… Karta dokun, arkasını çevir.</p></div>
      <div class="actions">
        <button class="btn primary" id="add">+ Anı ekle</button>
        ${shots.length ? `<button class="btn ghost" id="shuffle">${icon('dice')} Karıştır</button><button class="btn ghost" id="mode">${wall ? icon('game') + ' Kutu görünümü' : icon('image') + ' Duvar görünümü'}</button>` : ''}
      </div>
    </div>
    ${shots.length ? `<div class="chips filter-row">
      <button class="chip ${!filter ? 'active' : ''}" data-f="">Hepsi <b>${shots.length}</b></button>
      ${games.map((g) => `<button class="chip ${filter === g ? 'active' : ''}" data-f="${esc(g)}">${icon('game')} ${esc(g)}</button>`).join('')}
      ${tags.map((t) => `<button class="chip ${filter === t ? 'active' : ''}" data-f="${esc(t)}">#${esc(t)}</button>`).join('')}
    </div>` : ''}
    <div class="shoebox ${wall ? 'wall' : ''}">
      ${list.map((s, i) => `
        <div class="flip" data-id="${s.id}" style="--r:${wall ? 0 : ((hash(s.id + seed) % 15) - 7)}deg;--dy:${wall ? 0 : (hash(s.id + 'y' + seed) % 30) - 15}px;--i:${i}">
          <div class="flip-inner">
            <div class="flip-front">${media({ imageId: s.image, id: s.id })}${s.game ? `<span class="flip-game">${icon('game')} ${esc(s.game)}</span>` : ''}</div>
            <div class="flip-back">
              <b>${esc(s.title || s.game || 'Bir anı')}</b>
              ${s.note ? `<p>${esc(s.note)}</p>` : ''}
              <small>${[fmtDate(s.date), s.by && nameOf(s.by)].filter(Boolean).map(esc).join(' · ')}</small>
              ${(s.tags || []).length ? `<span class="tags">${s.tags.map((t) => `<i>#${esc(t)}</i>`).join('')}</span>` : ''}
              <span class="flip-actions"><button class="btn small" data-zoom>${icon('search')} Büyüt</button><button class="btn small ghost" data-edit>${icon('pen')} </button></span>
            </div>
          </div>
        </div>`).join('') || `<div class="cork-empty"><span>📦</span><p>Kutu henüz boş.<br>Oyunlardan ekran görüntülerinizi ve sevdiğiniz rastgele görselleri buraya atın.</p></div>`}
    </div>`;

  $('#add', view).onclick = () => openShotForm();
  $('#shuffle', view)?.addEventListener('click', () => { seed++; app.refresh(); });
  $('#mode', view)?.addEventListener('click', () => { wall = !wall; app.refresh(); });
  $$('[data-f]', view).forEach((b) => (b.onclick = () => { filter = b.dataset.f; app.refresh(); }));
  const byId = Object.fromEntries(shots.map((s) => [s.id, s]));
  const items = list.map((s) => ({ imageId: s.image, title: s.title || s.game || 'Anı', meta: [s.game, fmtDate(s.date)].filter(Boolean).map(esc).join(' · '), onEdit: () => openShotForm(s) }));
  $$('.flip', view).forEach((el, i) => {
    el.onclick = (e) => {
      if (e.target.closest('[data-zoom]')) return openLightbox(items, i);
      if (e.target.closest('[data-edit]')) return openShotForm(byId[el.dataset.id]);
      el.classList.toggle('flipped');
    };
  });
  hydrateImages(view);
}

export async function openShotForm(shot, defaults = {}) {
  const games = [...new Set([...(await db.list('games')).map((g) => g.title), ...(await db.list('shots')).map((s) => s.game).filter(Boolean)])];
  const s = shot ? { ...shot, tags: [...(shot.tags || [])] } : { tags: [], ...defaults };
  openModal({
    title: shot ? 'Anıyı düzenle' : 'Kutuya anı at 📦',
    wide: true,
    body: `<div class="form-grid">
      ${shot ? `<div class="field full"><div class="edit-preview" data-img="${esc(s.image)}"></div></div>` : dropzone('Ekran görüntülerini / görselleri seç ya da sürükle')}
      ${field('Başlık', input('title', s.title, 'placeholder="ör. Tavuk kümesin üstüne çıktı"'))}
      ${field('Hangi oyun? (varsa)', input('game', s.game, 'list="dl-games"') + datalist('dl-games', games))}
      ${field('Tarih', input('date', s.date, 'type="date"'))}
      <div class="field full"><span>Etiketler</span>${tagPicker('tags', [...new Set([...TAGS, ...s.tags])], s.tags)}</div>
      ${field('Arkasına yazılacak not', textarea('note', s.note, 'rows="2"'), 'full')}
    </div>`,
    submitLabel: shot ? 'Kaydet' : 'Kutuya at',
    onSubmit: async (fd, form, btn) => {
      const common = { title: fd.get('title').trim(), game: fd.get('game').trim(), note: fd.get('note').trim(), tags: fd.getAll('tags') };
      if (shot) {
        Object.assign(s, common, { date: fd.get('date') });
        await db.put('shots', s);
      } else {
        const files = fd.getAll('files').filter((x) => x.size);
        if (!files.length) { toast('Önce bir görsel seç 📷'); return false; }
        await saveFiles(files, btn, (image, file) => ({ ...common, image, by: me(), date: fd.get('date') || dateFromTs(file.lastModified) }), 'shots', db);
        toast(`${files.length} anı kutuya atıldı 📦`);
      }
      await app.refresh();
    },
    onDelete: shot ? async () => { await deleteImage(s.image); await db.remove('shots', s.id); toast('Silindi'); await app.refresh(); } : null,
  });
}
