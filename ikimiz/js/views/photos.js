import { db, deleteImage } from '../db.js';
import {
  $, $$, esc, media, openModal, field, input, textarea, datalist, dropzone, toast, app, fmtDate, fmtMonth,
  dateFromTs, openLightbox, emptyState, byDateDesc, saveFiles, tilt,
} from '../ui.js';

let albumFilter = 'all';

export function photoItems(list) {
  return list.map((p) => ({
    imageId: p.image,
    title: p.caption || p.album || 'Anımız',
    meta: [p.place && `📍 ${p.place}`, fmtDate(p.date), p.album && `📁 ${p.album}`].filter(Boolean).map(esc).join(' · '),
    onEdit: () => openPhotoForm(p),
  }));
}

export async function openPhotoForm(photo, defaults = {}) {
  const photos = await db.list('photos');
  const albums = [...new Set(photos.map((p) => p.album).filter(Boolean))];
  const places = [...new Set(photos.map((p) => p.place).filter(Boolean))];
  const p = photo ? { ...photo } : { ...defaults };
  openModal({
    title: photo ? 'Fotoğrafı düzenle' : 'Anı ekle 📸',
    wide: true,
    body: `<div class="form-grid">
      ${photo ? `<div class="field full"><div class="edit-preview" data-img="${esc(p.image)}"></div></div>` : dropzone()}
      ${field('Albüm', input('album', p.album, 'list="dl-albums" placeholder="ör. Kapadokya Tatili"') + datalist('dl-albums', albums))}
      ${field('Nerede?', input('place', p.place, 'list="dl-places" placeholder="ör. Göreme"') + datalist('dl-places', places))}
      ${field('Tarih', input('date', p.date, 'type="date"'))}
      ${field('Not', textarea('caption', p.caption, 'rows="2" placeholder="Bu fotoğrafın hikâyesi…"'), 'full')}
    </div>
    ${photo ? '' : '<p class="muted small">Birden fazla fotoğraf seçersen albüm, yer ve not hepsine uygulanır. Tarihi boş bırakırsan her fotoğrafın kendi tarihi kullanılır.</p>'}`,
    submitLabel: photo ? 'Kaydet' : 'Ekle',
    onSubmit: async (fd, form, btn) => {
      const common = { album: fd.get('album').trim(), place: fd.get('place').trim(), caption: fd.get('caption').trim() };
      if (photo) {
        Object.assign(p, common, { date: fd.get('date') });
        await db.put('photos', p);
        toast('Güncellendi ✓');
      } else {
        const files = fd.getAll('files').filter((f) => f.size);
        if (!files.length) { toast('Önce en az bir fotoğraf seç 📷'); return false; }
        await saveFiles(files, btn, (image, file) => ({ ...common, image, date: fd.get('date') || dateFromTs(file.lastModified) }), 'photos', db);
        toast(`${files.length} fotoğraf eklendi 💕`);
      }
      await app.refresh();
    },
    onDelete: photo
      ? async () => { await deleteImage(p.image); await db.remove('photos', p.id); toast('Silindi'); await app.refresh(); }
      : null,
  });
}

export async function renderPhotos(view) {
  const photos = (await db.list('photos')).sort(byDateDesc('date'));
  const albums = Object.entries(
    photos.reduce((acc, p) => { if (p.album) acc[p.album] = (acc[p.album] || 0) + 1; return acc; }, {}),
  );
  if (albumFilter !== 'all' && !albums.some(([a]) => a === albumFilter)) albumFilter = 'all';
  const list = photos.filter((p) => albumFilter === 'all' || p.album === albumFilter);

  // Aya göre grupla
  const groups = [];
  for (const p of list) {
    const key = p.date ? p.date.slice(0, 7) : 'tarihsiz';
    let g = groups.at(-1);
    if (!g || g.key !== key) groups.push((g = { key, label: p.date ? fmtMonth(p.date) : 'Tarihsiz', items: [] }));
    g.items.push(p);
  }

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Anılarımız</h1><p class="sub">Birlikte çektiğimiz fotoğraflar</p></div>
      <button class="btn primary" id="add">+ Fotoğraf ekle</button>
    </div>
    ${albums.length ? `<div class="filters"><div class="chips">
      <button class="chip ${albumFilter === 'all' ? 'active' : ''}" data-album="all">Hepsi <b>${photos.length}</b></button>
      ${albums.map(([a, n]) => `<button class="chip ${albumFilter === a ? 'active' : ''}" data-album="${esc(a)}">📁 ${esc(a)} <b>${n}</b></button>`).join('')}
    </div></div>` : ''}
    ${list.length
      ? groups.map((g) => `
        <h2 class="month-title">${esc(g.label)}</h2>
        <div class="polaroids">${g.items.map((p) => `
          <figure class="polaroid" data-id="${p.id}" style="--r:${tilt(p.id)}deg" tabindex="0">
            ${media({ imageId: p.image, title: p.caption, id: p.id })}
            <figcaption>${esc(p.caption || p.place || fmtDate(p.date, { day: 'numeric', month: 'long' }))}</figcaption>
          </figure>`).join('')}
        </div>`).join('')
      : emptyState('📸', 'Henüz fotoğraf yok.<br>İlk anınızı ekleyerek başlayın!', '<button class="btn primary" id="add2">Fotoğraf ekle</button>')}`;

  $('#add', view).onclick = () => openPhotoForm(null, albumFilter !== 'all' ? { album: albumFilter } : {});
  $('#add2', view)?.addEventListener('click', () => openPhotoForm());
  $$('[data-album]', view).forEach((b) => (b.onclick = () => { albumFilter = b.dataset.album; app.refresh(); }));
  const items = photoItems(list);
  const idx = Object.fromEntries(list.map((p, i) => [p.id, i]));
  $$('.polaroid', view).forEach((el) => {
    const open = () => openLightbox(items, idx[el.dataset.id]);
    el.onclick = open;
    el.onkeydown = (e) => e.key === 'Enter' && open();
  });
}
