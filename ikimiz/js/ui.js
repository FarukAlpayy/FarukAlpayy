// Ortak yardımcılar: biçimlendirme, modal pencere, ışık kutusu, görsel işleme.
import { imageUrl, saveImage, deleteImage, db } from './db.js';
import { PEOPLE, person, COUPLE } from './config.js';
import { session } from './auth.js';
import { icon } from './icons.js';

export const state = {};
export const app = { refresh: async () => {} };

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---- Kişiler ----
export const me = () => session.user;
export const nameOf = (id) => person(id)?.name || '';
export const whoLabel = (v) => (v === 'both' ? 'İkimiz' : nameOf(v));
export const whoOptions = () => [['', '—'], ['both', 'İkimiz'], ...PEOPLE.map((p) => [p.id, p.name])];
export function avatar(id, cls = '') {
  const p = person(id);
  if (!p) return '';
  return `<span class="avatar ${cls}" style="--c:${p.color}" title="${esc(p.name)}">${esc(p.name[0])}</span>`;
}

// ---- Tarihler ----
export const dateFromTs = (ts) => {
  const d = new Date(ts);
  return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
export const today = () => dateFromTs(Date.now());
export const parseDate = (d) => new Date(d.length === 10 ? d + 'T12:00:00' : d);
export const fmtDate = (d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  d ? parseDate(d).toLocaleDateString('tr-TR', opts) : '';
export const fmtMonth = (d) => fmtDate(d, { month: 'long', year: 'numeric' });
export const fmtNum = (n) => Number(n).toLocaleString('tr-TR');
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5);
export const daysTogether = () => daysBetween(COUPLE.start, today());
export const byDateDesc = (key) => (a, b) => (b[key] || b.createdAt || '').localeCompare(a[key] || a.createdAt || '');

// ---- Görsel kimlik ----
export function hash(str) {
  let h = 0;
  for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}
export const tilt = (id) => ((hash(id) % 9) - 4) * 0.7;
const GRADS = [
  ['#f6d365', '#fda085'], ['#a1c4fd', '#c2e9fb'], ['#fbc2eb', '#a6c1ee'], ['#84fab0', '#8fd3f4'],
  ['#ffecd2', '#fcb69f'], ['#f093fb', '#f5576c'], ['#5ee7df', '#b490ca'], ['#fddb92', '#d1fdff'],
];
export const grad = (seed) => { const [a, b] = GRADS[hash(seed) % GRADS.length]; return `linear-gradient(135deg,${a},${b})`; };

/** Kapak/afiş/fotoğraf alanı: yüklenmiş görsel, link ya da renkli yer tutucu. */
export function media({ imageId, url, title = '', id = '', cls = '' }) {
  const label = `role="img" aria-label="${esc(title)}"`;
  if (imageId) return `<div class="media ${cls}" data-img="${esc(imageId)}" ${label}></div>`;
  if (url) return `<div class="media ${cls}" data-url="${esc(url)}" ${label}></div>`;
  const letter = esc((title || '?').trim().charAt(0).toLocaleUpperCase('tr-TR'));
  return `<div class="media placeholder ${cls}" style="background:${grad(id || title)}" ${label}><span>${letter}</span></div>`;
}

/** data-img / data-url işaretli öğelere görselleri yükler. */
export function hydrateImages(root = document) {
  for (const el of $$('[data-img]', root)) {
    const id = el.dataset.img;
    el.removeAttribute('data-img');
    imageUrl(id).then((u) => u && setBg(el, u));
  }
  for (const el of $$('[data-url]', root)) {
    setBg(el, el.dataset.url);
    el.removeAttribute('data-url');
  }
}
function setBg(el, url) {
  if (el.tagName === 'IMG') el.src = url;
  else el.style.backgroundImage = `url(${JSON.stringify(url)})`;
}

/** Fotoğrafı küçültüp JPEG'e çevirir: ekranda fark edilmez, yer 5-10 kat azalır. */
export async function resizeImage(file, max = 1800, quality = 0.84) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
}

// ---- Puanlar: herkes kendi puanını verir, ortak puan ortalamadır ----
export function avgRating(item) {
  const r = PEOPLE.map((p) => Number(item.ratings?.[p.id])).filter(Boolean);
  return r.length ? Math.round((r.reduce((x, y) => x + y, 0) / r.length) * 10) / 10 : null;
}
export const fmtScore = (n) => (n == null ? '–' : String(n).replace('.', ','));
export function ratingsHtml(item, big = false) {
  const avg = avgRating(item);
  if (avg == null) return '';
  return `<div class="ratings ${big ? 'big' : ''}">
    ${PEOPLE.map((p) => (item.ratings?.[p.id] ? `<span class="r" style="--c:${p.color}"><i>${esc(p.name)}</i>${item.ratings[p.id]}</span>` : '')).join('')}
    <span class="r avg" title="Ortak puan (ortalama)">♥ ${fmtScore(avg)}</span>
  </div>`;
}
/** Detay kartlarında puan verme: sadece giriş yapan kişi kendi satırını değiştirebilir. */
export function rateWidget(item) {
  return `<div class="rate-widget">
    ${PEOPLE.map((p) => {
      const mine = p.id === me();
      const v = Number(item.ratings?.[p.id]) || 0;
      return `<div class="rate-row ${mine ? 'mine' : ''}" style="--c:${p.color}">
        <span class="rate-name">${avatar(p.id)} ${esc(p.name)}${mine ? ' <small>(sen)</small>' : ''}</span>
        <span class="rate-dots">${Array.from({ length: 10 }, (_, i) =>
          `<button type="button" class="dot ${i < v ? 'on' : ''}" data-rate="${i + 1}" ${mine ? '' : 'disabled'} aria-label="${i + 1} puan"></button>`).join('')}</span>
        <b class="rate-val">${v || '–'}</b>
      </div>`;
    }).join('')}
    <div class="rate-avg">Ortak puanımız: <b>♥ ${fmtScore(avgRating(item))}</b></div>
  </div>`;
}
export function bindRate(root, item, store, onChange) {
  for (const btn of $$('.rate-row.mine .dot', root)) {
    btn.onclick = async () => {
      item.ratings = { ...(item.ratings || {}) };
      const v = Number(btn.dataset.rate);
      if (item.ratings[me()] === v) delete item.ratings[me()];
      else item.ratings[me()] = v;
      await db.put(store, item);
      $('.rate-widget', root).outerHTML = rateWidget(item);
      bindRate(root, item, store, onChange);
      onChange?.();
    };
  }
}

// ---- Form parçaları ----
export const field = (label, control, cls = '') => `<label class="field ${cls}"><span>${esc(label)}</span>${control}</label>`;
export const input = (name, val = '', attrs = '') => `<input name="${name}" value="${esc(val)}" ${attrs}>`;
export const textarea = (name, val = '', attrs = '') => `<textarea name="${name}" ${attrs}>${esc(val)}</textarea>`;
export const select = (name, opts, val) =>
  `<select name="${name}">${opts
    .map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(l)}</option>`)
    .join('')}</select>`;
export const datalist = (id, values) => `<datalist id="${id}">${values.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`;

export function imageField(name, { imageId, url, label = 'Kapak görseli' } = {}) {
  const src = imageId ? `data-img="${esc(imageId)}"` : url ? `data-url="${esc(url)}"` : '';
  return `<div class="field full img-field"><span>${esc(label)}</span>
    <div class="img-row">
      <div class="img-preview" ${src}></div>
      <div class="img-inputs">
        <label class="btn ghost small file-btn">📁 Bilgisayardan / telefondan seç<input type="file" accept="image/*" name="file_${name}" hidden></label>
        <input name="url_${name}" value="${esc(url || '')}" placeholder="…ya da internetten bir görsel linki yapıştır">
      </div>
    </div></div>`;
}

/** imageField'dan gelen değeri kayda uygular (yeni dosya > link > değişmedi). */
export async function applyImageField(fd, name, item, idKey, urlKey) {
  const file = fd.get('file_' + name);
  if (file && file.size) {
    if (item[idKey]) await deleteImage(item[idKey]);
    item[idKey] = await saveImage(await resizeImage(file, 1200));
    item[urlKey] = '';
    return;
  }
  const url = (fd.get('url_' + name) || '').trim();
  if (url !== (item[urlKey] || '')) {
    item[urlKey] = url;
    if (url && item[idKey]) { await deleteImage(item[idKey]); item[idKey] = null; }
  }
}

export function dropzone(label = 'Fotoğrafları seç ya da buraya sürükle') {
  return `<label class="dropzone field full">
    <input type="file" name="files" accept="image/*" multiple>
    <span class="dz-emoji">📷</span><span class="dz-label">${esc(label)}</span>
    <small class="dz-info muted">Birden fazla seçebilirsin</small>
    <div class="dz-thumbs"></div>
  </label>`;
}

export function tagPicker(name, all, selected = []) {
  return `<div class="tag-pick">${all
    .map((t) => `<label><input type="checkbox" name="${name}" value="${esc(t)}" ${selected.includes(t) ? 'checked' : ''}><span class="chip">#${esc(t)}</span></label>`)
    .join('')}</div>`;
}

// ---- Bildirim ----
let toastTimer;
export function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ---- Onay penceresi (tarayıcının confirm() yerine) ----
export function askConfirm(message, okLabel = 'Evet, sil') {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'modal confirm';
    d.innerHTML = `<div class="confirm-body"><p>${esc(message)}</p>
      <div class="actions"><button type="button" class="btn ghost" data-no>Vazgeç</button>
      <button type="button" class="btn primary" data-yes>${esc(okLabel)}</button></div></div>`;
    document.body.append(d);
    let answer = false;
    $('[data-yes]', d).onclick = () => { answer = true; d.close(); };
    $('[data-no]', d).onclick = () => d.close();
    d.addEventListener('close', () => { d.remove(); resolve(answer); });
    d.showModal();
  });
}

// ---- Modal ----
export function openModal({ title, body, submitLabel = 'Kaydet', onSubmit, onDelete, wide = false, onOpen }) {
  const dlg = document.createElement('dialog');
  dlg.className = 'modal' + (wide ? ' wide' : '');
  dlg.innerHTML = `<form class="modal-form" novalidate>
    <header><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Kapat">✕</button></header>
    <div class="modal-body">${body}</div>
    <footer>
      ${onDelete ? '<button type="button" class="btn ghost danger" data-delete>' + icon('trash') + ' Sil</button>' : ''}
      <span class="spacer"></span>
      <button type="button" class="btn ghost" data-close>${onSubmit ? 'Vazgeç' : 'Kapat'}</button>
      ${onSubmit ? `<button type="submit" class="btn primary">${esc(submitLabel)}</button>` : ''}
    </footer></form>`;
  document.body.append(dlg);
  const form = $('form', dlg);
  const close = () => dlg.close();
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  $$('[data-close]', dlg).forEach((b) => (b.onclick = close));

  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = $('button[type=submit]', form);
    const label = btn.textContent;
    btn.disabled = true;
    try {
      const result = await onSubmit(new FormData(form), form, btn);
      if (result !== false) close();
    } catch (err) {
      console.error(err);
      toast('Bir şeyler ters gitti 😕');
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  };

  const del = $('[data-delete]', dlg);
  if (del) del.onclick = async () => {
    if (!(await askConfirm('Silmek istediğine emin misin? Bu geri alınamaz.'))) return;
    await onDelete();
    close();
  };

  // Görsel önizlemeleri
  for (const f of $$('.img-field', dlg)) {
    const prev = $('.img-preview', f);
    $('input[type=file]', f).onchange = (e) => {
      const file = e.target.files[0];
      if (file) prev.style.backgroundImage = `url(${JSON.stringify(URL.createObjectURL(file))})`;
    };
    $('input[name^=url_]', f).oninput = (e) => {
      prev.style.backgroundImage = e.target.value ? `url(${JSON.stringify(e.target.value)})` : '';
    };
  }
  for (const dz of $$('.dropzone', dlg)) {
    const inp = $('input', dz);
    const show = () => {
      const files = [...inp.files];
      $('.dz-info', dz).textContent = files.length ? `${files.length} görsel seçildi ✓` : 'Birden fazla seçebilirsin';
      $('.dz-thumbs', dz).innerHTML = files.slice(0, 12)
        .map((f) => `<span style="background-image:url(${JSON.stringify(URL.createObjectURL(f))})"></span>`).join('');
      dz.classList.toggle('has-files', files.length > 0);
    };
    inp.onchange = show;
    dz.ondragover = () => dz.classList.add('over');
    dz.ondragleave = dz.ondrop = () => dz.classList.remove('over');
  }

  dlg.showModal();
  hydrateImages(dlg);
  onOpen?.(dlg, close);
  return { dlg, close };
}

/** Birden çok dosyayı küçültüp kaydeder; ilerlemeyi butonda gösterir. */
export async function saveFiles(files, btn, makeItem, store, db) {
  let i = 0;
  for (const file of files) {
    i++;
    if (btn) btn.textContent = `Yükleniyor ${i}/${files.length}…`;
    const imageId = await saveImage(await resizeImage(file));
    await db.put(store, makeItem(imageId, file));
  }
}

// ---- Işık kutusu (büyük görüntüleme) ----
export function openLightbox(items, start = 0) {
  if (!items.length) return;
  let i = start;
  const el = document.createElement('div');
  el.className = 'lightbox';
  el.tabIndex = -1;
  const render = async () => {
    const it = items[i];
    const src = it.imageId ? await imageUrl(it.imageId) : it.url;
    el.innerHTML = `
      <button class="lb-btn lb-close" aria-label="Kapat">✕</button>
      ${items.length > 1 ? '<button class="lb-btn lb-prev" aria-label="Önceki">‹</button><button class="lb-btn lb-next" aria-label="Sonraki">›</button>' : ''}
      <figure>
        <img src="${esc(src || '')}" alt="${esc(it.title || '')}">
        <figcaption>
          ${it.title ? `<div class="lb-title">${esc(it.title)}</div>` : ''}
          ${it.meta ? `<div class="lb-meta">${it.meta}</div>` : ''}
          <div class="lb-foot">${items.length > 1 ? `<span>${i + 1} / ${items.length}</span>` : ''}
          ${it.onEdit ? '<button class="btn small lb-edit">' + icon('pen') + ' Düzenle</button>' : ''}</div>
        </figcaption>
      </figure>`;
  };
  const go = (d) => { i = (i + d + items.length) % items.length; render(); };
  const close = () => { el.remove(); document.body.classList.remove('no-scroll'); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  };
  el.onclick = (e) => {
    if (e.target === el || e.target.closest('.lb-close')) close();
    else if (e.target.closest('.lb-prev')) go(-1);
    else if (e.target.closest('.lb-next')) go(1);
    else if (e.target.closest('.lb-edit')) { close(); items[i].onEdit(); }
  };
  let startX = null;
  el.addEventListener('touchstart', (e) => (startX = e.touches[0].clientX), { passive: true });
  el.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) go(dx > 0 ? -1 : 1);
    startX = null;
  });
  document.addEventListener('keydown', onKey);
  document.body.append(el);
  document.body.classList.add('no-scroll');
  render();
  el.focus();
}

export const emptyState = (emoji, text, btn = '') =>
  `<div class="empty"><div class="e-emoji">${emoji}</div><p>${text}</p>${btn}</div>`;
