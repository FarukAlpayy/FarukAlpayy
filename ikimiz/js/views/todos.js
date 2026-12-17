import { icon } from '../icons.js';
// Yapılacaklarımız: buzdolabına mıknatısla tutturulmuş dört liste.
// Gidilecek yerler, denenecek yemekler, aktiviteler ve 2027 hedeflerimiz. Tik atınca "YAPTIK!" damgası basılır.
import { db } from '../db.js';
import { $, $$, esc, openModal, field, input, textarea, select, toast, app, today, fmtDate, me, nameOf } from '../ui.js';
import { confetti } from './wheel.js';

export const TODO_CATS = [
  ['yer', '📍', 'Gidilecek yerler', '#fde68a', 'ör. Kapadokya, Viyana, o küçük kafe…'],
  ['yemek', '🍜', 'Denenecek yemekler', '#fbcfe8', 'ör. Ramen, Gürcü mutfağı, ev yapımı mantı…'],
  ['aktivite', '🎯', 'Aktiviteler', '#bfdbfe', 'ör. Dalış, çömlek atölyesi, konser…'],
  ['hedef', '🌟', '2027 hedeflerimiz', '#bbf7d0', 'ör. Birlikte bir yabancı dil öğrenmek'],
];

export async function renderTodos(view) {
  const all = await db.list('todos');
  view.innerHTML = `
    <div class="board-head">
      <div><h1 class="hand-title">Yapılacaklarımız</h1>
      <p class="muted">${all.filter((t) => t.done).length} tanesini yaptık, ${all.filter((t) => !t.done).length} tanesi bizi bekliyor.</p></div>
    </div>
    <div class="fridge">
      ${TODO_CATS.map(([k, e, label, color, ph], i) => {
        const items = all.filter((t) => t.cat === k).sort((a, b) => (a.done - b.done) || (a.createdAt || '').localeCompare(b.createdAt || ''));
        const done = items.filter((t) => t.done).length;
        return `<section class="list-paper" style="--paper:${color};--r:${[-1.5, 1, -0.6, 1.4][i]}deg">
          <header class="lp-head"><span class="magnet">${e}</span><h2>${label}</h2><span class="lp-count">${done}/${items.length}</span></header>
          ${k === 'hedef' && items.length ? `<div class="goal-bar"><i style="width:${Math.round((done / items.length) * 100)}%"></i><span>%${Math.round((done / items.length) * 100)}</span></div>` : ''}
          <ul>${items.map((t) => `<li class="${t.done ? 'done' : ''}" data-id="${t.id}">
              <button class="check" aria-label="Yaptık">${t.done ? '✓' : ''}</button>
              <span class="todo-text">${esc(t.text)}${t.note ? `<small>${esc(t.note)}</small>` : ''}${t.done && t.doneAt ? `<small>✓ ${fmtDate(t.doneAt)}</small>` : ''}</span>
              ${t.done ? '<span class="stamp">YAPTIK!</span>' : ''}
            </li>`).join('') || `<li class="empty-li">Henüz bir şey yok</li>`}</ul>
          <form class="quick-add" data-cat="${k}"><input name="t" placeholder="${esc(ph)}" autocomplete="off"><button class="icon-btn sm" aria-label="Ekle">${icon('plus')}</button></form>
        </section>`;
      }).join('')}
    </div>`;

  const byId = Object.fromEntries(all.map((t) => [t.id, t]));
  for (const f of $$('.quick-add', view)) {
    f.onsubmit = async (e) => {
      e.preventDefault();
      const text = f.t.value.trim();
      if (!text) return;
      await db.put('todos', { cat: f.dataset.cat, text, by: me(), done: false });
      await app.refresh();
      $(`.quick-add[data-cat="${f.dataset.cat}"] input`)?.focus();
    };
  }
  for (const li of $$('li[data-id]', view)) {
    const t = byId[li.dataset.id];
    $('.check', li).onclick = async () => {
      t.done = !t.done;
      t.doneAt = t.done ? today() : '';
      await db.put('todos', t);
      if (t.done) { li.classList.add('done', 'stamping'); confetti(li); toast('YAPTIK! 🎉'); setTimeout(() => app.refresh(), 700); }
      else app.refresh();
    };
    $('.todo-text', li).onclick = () => openTodoForm(t);
  }
}

function openTodoForm(t) {
  const it = { ...t };
  openModal({
    title: 'Düzenle',
    body: `<div class="form-grid">
      ${field('Ne?', input('text', it.text, 'required'), 'full')}
      ${field('Liste', select('cat', TODO_CATS.map(([k, e, l]) => [k, `${e} ${l}`]), it.cat))}
      ${field('Yaptığımız gün', input('doneAt', it.doneAt, 'type="date"'))}
      ${field('Not', textarea('note', it.note, 'rows="2"'), 'full')}
    </div>${it.by ? `<p class="muted small">${esc(nameOf(it.by))} ekledi</p>` : ''}`,
    onSubmit: async (fd) => {
      Object.assign(it, { text: fd.get('text').trim(), cat: fd.get('cat'), note: fd.get('note').trim(), doneAt: fd.get('doneAt') });
      it.done = !!it.doneAt;
      await db.put('todos', it);
      await app.refresh();
    },
    onDelete: async () => { await db.remove('todos', it.id); await app.refresh(); },
  });
}
