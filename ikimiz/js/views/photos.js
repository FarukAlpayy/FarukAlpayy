// Fotoğraf albümümüz: mantar pano. Fotoğraflar fareyle ya da parmakla tutulup panoda istenen yere bırakılır.
import { db, deleteImage, imageUrl } from '../db.js';
import {
  $, $$, esc, media, openModal, field, input, textarea, datalist, dropzone, toast, app, fmtDate, dateFromTs,
  saveFiles, hydrateImages, me, nameOf, askConfirm,
} from '../ui.js';
import { draggable } from '../drag.js';
import { icon } from '../icons.js';

const PINS = ['#e05d7b', '#3f7fe0', '#e2a93b', '#5f9a84', '#9b6bd3'];
const rnd = (a, b) => a + Math.random() * (b - a);
const place = () => ({ x: rnd(2, 82), y: rnd(3, 72), rot: rnd(-12, 12) });

export async function renderPhotos(view) {
  const photos = await db.list('photos');
  let zTop = Math.max(1, ...photos.map((p) => p.z || 1));

  view.innerHTML = `
    <div class="board-head">
      <div><h1 class="hand-title">Fotoğraf Albümümüz</h1>
      <p class="muted">${photos.length ? `${photos.length} fotoğraf · tut, sürükle, istediğin yere bırak. Dokununca hikâyesi açılır.` : 'Panoya ilk fotoğrafınızı asın.'}</p></div>
      <div class="actions">
        <button class="btn primary" id="add">${icon('image')} Fotoğraf as</button>
        ${photos.length > 1 ? '<button class="btn ghost" id="shuffle">' + icon('shuffle') + ' Dağıt</button><button class="btn ghost" id="tidy">' + icon('calendar') + ' Tarihe göre diz</button>' : ''}
      </div>
    </div>
    <div class="cork" id="cork">
      ${photos.map((p) => `
        <figure class="pin-photo" data-id="${p.id}" style="left:${p.x ?? 10}%;top:${p.y ?? 10}%;--r:${p.rot ?? 0}deg;z-index:${p.z || 1}">
          <span class="pin" style="--pin:${PINS[(p.id.charCodeAt(p.id.length - 1) || 0) % PINS.length]}"></span>
          ${media({ imageId: p.image, id: p.id })}
          <figcaption>${esc(p.note || p.place || fmtDate(p.date, { day: 'numeric', month: 'short' }))}</figcaption>
        </figure>`).join('')}
      ${photos.length ? '' : `<div class="cork-empty"><span>📌</span><p>Birlikte çekildiğiniz fotoğrafları buraya asın.<br>Tarihini, yerini ve o güne ait küçük notunuzu yazabilirsiniz.</p></div>`}
    </div>`;

  const cork = $('#cork', view);
  const byId = Object.fromEntries(photos.map((p) => [p.id, p]));
  $('#add', view).onclick = () => openPhotoForm();

  const save = (p) => db.put('photos', p);
  $('#shuffle', view)?.addEventListener('click', async () => {
    for (const p of photos) Object.assign(p, place());
    animateTo(cork, photos);
    await Promise.all(photos.map(save));
  });
  $('#tidy', view)?.addEventListener('click', async () => {
    const sorted = [...photos].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const cols = Math.max(2, Math.floor(cork.clientWidth / 190));
    const rows = Math.ceil(sorted.length / cols);
    sorted.forEach((p, i) => Object.assign(p, {
      x: 2 + (i % cols) * (86 / Math.max(1, cols - 1)),
      y: 3 + Math.floor(i / cols) * (70 / Math.max(1, rows - 1 || 1)),
      rot: rnd(-3, 3), z: i + 1,
    }));
    animateTo(cork, sorted);
    await Promise.all(sorted.map(save));
  });

  for (const el of $$('.pin-photo', cork)) {
    const p = byId[el.dataset.id];
    let startLeft = 0, startTop = 0;
    draggable(el, {
      mode: 'free',
      onStart: () => {
        startLeft = el.offsetLeft; startTop = el.offsetTop;
        el.style.zIndex = ++zTop;
        el.style.setProperty('--r', '0deg');
      },
      onMove: (e, dx, dy) => {
        const maxX = cork.clientWidth - el.offsetWidth, maxY = cork.clientHeight - el.offsetHeight;
        el.style.left = Math.max(0, Math.min(maxX, startLeft + dx)) + 'px';
        el.style.top = Math.max(0, Math.min(maxY, startTop + dy)) + 'px';
      },
      onEnd: async () => {
        p.x = (el.offsetLeft / cork.clientWidth) * 100;
        p.y = (el.offsetTop / cork.clientHeight) * 100;
        p.rot = rnd(-8, 8);
        p.z = zTop;
        el.style.left = p.x + '%';
        el.style.top = p.y + '%';
        el.style.setProperty('--r', p.rot + 'deg');
        await save(p);
      },
      onClick: () => openPhotoCard(p),
    });
  }
  hydrateImages(view);
}

function animateTo(cork, list) {
  for (const p of list) {
    const el = cork.querySelector(`[data-id="${p.id}"]`);
    if (!el) continue;
    el.classList.add('flying');
    Object.assign(el.style, { left: p.x + '%', top: p.y + '%', zIndex: p.z || 1 });
    el.style.setProperty('--r', p.rot + 'deg');
    setTimeout(() => el.classList.remove('flying'), 700);
  }
}

async function openPhotoCard(p) {
  const src = await imageUrl(p.image);
  openModal({
    title: p.place || 'Anımız',
    wide: true,
    body: `<div class="photo-card">
      <div class="pc-img"><img src="${esc(src || '')}" alt=""></div>
      <div class="pc-info">
        ${p.date ? `<p class="pc-date">🗓️ ${fmtDate(p.date)}</p>` : ''}
        ${p.place ? `<p>📍 ${esc(p.place)}</p>` : ''}
        ${p.note ? `<p class="pc-note">${esc(p.note)}</p>` : '<p class="muted">Bu fotoğrafa henüz not yazılmamış.</p>'}
        ${p.by ? `<p class="muted small">${esc(nameOf(p.by))} astı</p>` : ''}
      </div></div>`,
    onOpen: (dlg, close) => {
      const foot = $('footer', dlg);
      foot.insertAdjacentHTML('afterbegin', '<button type="button" class="btn ghost danger" data-del>' + icon('trash') + ' Panodan kaldır</button><button type="button" class="btn ghost" data-edit>' + icon('pen') + ' Düzenle</button>');
      $('[data-edit]', dlg).onclick = () => { close(); openPhotoForm(p); };
      $('[data-del]', dlg).onclick = async () => {
        if (!(await askConfirm('Bu fotoğraf panodan kaldırılsın mı?', 'Evet, kaldır'))) return;
        await deleteImage(p.image); await db.remove('photos', p.id);
        close(); toast('Fotoğraf kaldırıldı'); app.refresh();
      };
    },
  });
}

export async function openPhotoForm(photo) {
  const places = [...new Set((await db.list('photos')).map((x) => x.place).filter(Boolean))];
  const p = photo ? { ...photo } : {};
  openModal({
    title: photo ? 'Fotoğrafı düzenle' : 'Panoya fotoğraf as 📌',
    wide: true,
    body: `<div class="form-grid">
      ${photo ? `<div class="field full"><div class="edit-preview" data-img="${esc(p.image)}"></div></div>` : dropzone()}
      ${field('Nerede?', input('place', p.place, 'list="dl-places" placeholder="ör. Moda sahili"') + datalist('dl-places', places))}
      ${field('Tarih', input('date', p.date, 'type="date"'))}
      ${field('O güne ait küçük bir not', textarea('note', p.note, 'rows="3" placeholder="O gün ne olmuştu?"'), 'full')}
    </div>
    ${photo ? '' : '<p class="muted small">Birden çok fotoğraf seçersen yer ve not hepsine yazılır; tarihi boş bırakırsan her fotoğrafın kendi tarihi kullanılır.</p>'}`,
    submitLabel: photo ? 'Kaydet' : 'Panoya as',
    onSubmit: async (fd, form, btn) => {
      const common = { place: fd.get('place').trim(), note: fd.get('note').trim() };
      if (photo) {
        Object.assign(p, common, { date: fd.get('date') });
        await db.put('photos', p);
        toast('Kaydedildi ✓');
      } else {
        const files = fd.getAll('files').filter((x) => x.size);
        if (!files.length) { toast('Önce bir fotoğraf seç 📷'); return false; }
        const z = Math.max(1, ...(await db.list('photos')).map((x) => x.z || 1));
        let i = 0;
        await saveFiles(files, btn, (image, file) => ({ ...common, ...place(), z: z + ++i, image, by: me(), date: fd.get('date') || dateFromTs(file.lastModified) }), 'photos', db);
        toast(`${files.length} fotoğraf panoya asıldı 📌`);
      }
      await app.refresh();
    },
  });
}
