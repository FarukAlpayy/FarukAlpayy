// Not defterimiz: ortak bir defter. Sayfalar çevrilir, her sayfayı ikinizden biri yazar.
import { db } from '../db.js';
import { $, esc, openModal, field, input, textarea, toast, app, today, fmtDate, me, nameOf, avatar } from '../ui.js';
import { icon } from '../icons.js';

const MOODS = ['😊', '🥰', '😂', '😴', '🤔', '😢', '🤩', '😌', '😤', '🥳'];
let spread = null; // gösterilen sol sayfanın sırası

export async function renderJournal(view) {
  const pages = (await db.list('journal')).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || '').localeCompare(b.createdAt || ''));
  const maxSpread = Math.max(0, pages.length - (pages.length % 2 === 0 ? 2 : 1));
  if (spread === null || spread > maxSpread) spread = maxSpread;
  const left = pages[spread], right = pages[spread + 1];

  const page = (p, side, n) => p
    ? `<article class="jpage ${side}" data-id="${p.id}">
        <header><span class="jdate">${fmtDate(p.date)}</span><span class="jmood">${p.mood || ''}</span></header>
        ${p.title ? `<h3>${esc(p.title)}</h3>` : ''}
        <p class="jtext">${esc(p.text)}</p>
        <footer>${avatar(p.by)} ${esc(nameOf(p.by))} yazdı <span class="jnum">${n}</span></footer>
      </article>`
    : `<article class="jpage ${side} blank"><button class="btn ghost" data-new>${icon('pen')} ${pages.length ? 'Yeni sayfa yaz' : 'İlk sayfayı yaz'}</button><span class="jnum">${n}</span></article>`;

  view.innerHTML = `
    <div class="board-head">
      <div><h1 class="hand-title">Not Defterimiz</h1>
      <p class="muted">Ortak günlüğümüz. ${pages.length} sayfa yazıldı.</p></div>
      <div class="actions"><button class="btn primary" data-new>${icon('pen')} Yeni sayfa</button></div>
    </div>
    <div class="notebook">
      <button class="nb-nav prev" ${spread <= 0 ? 'disabled' : ''} aria-label="Önceki sayfalar">‹</button>
      <div class="nb-spread" id="spread">
        ${page(left, 'left', spread + 1)}
        <div class="nb-spiral">${'<i></i>'.repeat(14)}</div>
        ${page(right, 'right', spread + 2)}
      </div>
      <button class="nb-nav next" ${spread >= maxSpread ? 'disabled' : ''} aria-label="Sonraki sayfalar">›</button>
    </div>
    ${pages.length > 2 ? `<div class="nb-index chips">${pages.map((p, i) => `<button class="chip ${i === spread || i === spread + 1 ? 'active' : ''}" data-go="${i - (i % 2)}">${fmtDate(p.date, { day: 'numeric', month: 'short' })}</button>`).join('')}</div>` : ''}`;

  const turn = (d) => {
    spread = Math.max(0, Math.min(maxSpread, spread + d * 2));
    const s = $('#spread', view);
    s.classList.add(d > 0 ? 'turn-next' : 'turn-prev');
    setTimeout(() => renderJournal(view), 280);
  };
  $('.prev', view).onclick = () => turn(-1);
  $('.next', view).onclick = () => turn(1);
  view.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { spread = Number(b.dataset.go); renderJournal(view); }));
  view.querySelectorAll('[data-new]').forEach((b) => (b.onclick = () => openPageForm()));
  const byId = Object.fromEntries(pages.map((p) => [p.id, p]));
  view.querySelectorAll('.jpage[data-id]').forEach((el) => (el.onclick = () => openPageForm(byId[el.dataset.id])));
}

function openPageForm(p) {
  const it = p ? { ...p } : { date: today(), by: me(), mood: '😊' };
  openModal({
    title: p ? 'Sayfayı düzenle' : 'Yeni sayfa ✍️',
    wide: true,
    body: `<div class="form-grid">
      ${field('Başlık (isteğe bağlı)', input('title', it.title, 'placeholder="ör. Pazar sabahı"'))}
      ${field('Tarih', input('date', it.date, 'type="date"'))}
      <div class="field full"><span>Bugün nasılız?</span><div class="emoji-pick">${MOODS.map((m) => `<label><input type="radio" name="mood" value="${m}" ${it.mood === m ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div></div>
      ${field('Yaz bakalım', textarea('text', it.text, 'required rows="9" class="hand-input" placeholder="Bugün…"'), 'full')}
    </div>`,
    submitLabel: 'Deftere yaz',
    onSubmit: async (fd) => {
      Object.assign(it, { title: fd.get('title').trim(), date: fd.get('date') || today(), mood: fd.get('mood') || '', text: fd.get('text').trim() });
      await db.put('journal', it);
      if (!p) spread = null;
      toast('Deftere yazıldı ✍️');
      await app.refresh();
    },
    onDelete: p ? async () => { await db.remove('journal', it.id); await app.refresh(); } : null,
  });
}
