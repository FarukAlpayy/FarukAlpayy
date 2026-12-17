// Kitaplığımız: kitap sırtlarından oluşan bir kitaplık ve komodinde açık duran "şu an okuduğumuz" kitap.
import { db } from '../db.js';
import { $, $$, esc, hash, byDateDesc } from '../ui.js';
import { draggable } from '../drag.js';
import { colorOf, openItemForm, openItemCard, setStatus, filterBar, applyFilter, bindFilter, scoreBadge } from './library.js';
import { icon } from '../icons.js';

const f = { q: '', genre: '' };

const spine = (b) => {
  const h = 150 + (hash(b.id) % 5) * 12;
  const w = 38 + Math.min(30, Math.round((Number(b.pages) || 250) / 25));
  return `<button class="book" data-id="${b.id}" style="--c:${colorOf(b)};--h:${h}px;--w:${w}px" title="${esc(b.title)}${b.author ? ' — ' + esc(b.author) : ''}">
    <span class="book-title">${esc(b.title)}</span><span class="book-band"></span>${scoreBadge(b)}
  </button>`;
};

export async function renderBooks(view) {
  const all = await db.list('books');
  const list = applyFilter(all.filter((b) => b.status === 'list' || !b.status), f).sort(byDateDesc('createdAt'));
  const reading = all.filter((b) => b.status === 'reading');
  const done = applyFilter(all.filter((b) => b.status === 'done'), f).sort(byDateDesc('finishedAt'));
  const pages = all.filter((b) => b.status === 'done').reduce((s, b) => s + (Number(b.pages) || 0), 0);

  view.innerHTML = `
    <div class="scene books-scene">
      <div class="nightstand" data-drop="reading">
        ${reading.length
          ? reading.map((b) => `<button class="open-book" data-open="${b.id}" style="--c:${colorOf(b)}">
              <span class="page l"><b>${esc(b.title)}</b><small>${esc(b.author || '')}</small></span>
              <span class="page r"><i></i><i></i><i></i><i></i><i></i></span>
            </button>`).join('')
          : '<div class="nightstand-empty">Okumaya başladığınız kitabı buraya bırakın 📖</div>'}
        <div class="stand-top"></div><div class="stand-body"><span></span></div>
      </div>
      <div class="scene-side">
        <h1 class="hand-title">Kitaplığımız</h1>
        <p class="muted">${done.length} kitap bitti${pages ? `, toplam <b>${pages.toLocaleString('tr-TR')}</b> sayfa` : ''} · ${list.length} kitap sırada</p>
        <div class="actions"><button class="btn primary" id="add">+ Kitap ekle</button><a class="btn ghost" href="#cark">${icon('wheel')} Ne okusak?</a></div>
        ${filterBar('books', all, f)}
      </div>
    </div>
    <div class="bookcase">
      <h2 class="shelf-title">${icon('pin','st-ic')} Okuyacaklarımız <span class="count">${list.length}</span></h2>
      <div class="shelf books" data-drop="list">${list.map(spine).join('') || '<p class="shelf-empty">Okumak istediğiniz kitapları ekleyin.</p>'}${list.length ? `<button class="shelf-add" data-shelf-add>${icon('plus')}<span>Kitap ekle</span></button>` : ''}</div>
      <h2 class="shelf-title">${icon('check','st-ic')} Okuduklarımız <span class="count">${done.length}</span></h2>
      <div class="shelf books" data-drop="done">${done.map(spine).join('') || '<p class="shelf-empty">Bitirdiğiniz kitapları buraya dizin.</p>'}</div>
    </div>`;

  bindFilter(view, f);
  $('#add', view).onclick = () => openItemForm('books');
  $('[data-shelf-add]', view)?.addEventListener('click', () => openItemForm('books'));
  const byId = Object.fromEntries(all.map((b) => [b.id, b]));
  for (const el of $$('.book', view)) {
    const b = byId[el.dataset.id];
    draggable(el, { mode: 'ghost', hold: 220, onClick: () => openItemCard('books', b), onDrop: (t) => setStatus('books', b, t.dataset.drop) });
  }
  for (const el of $$('[data-open]', view)) {
    const b = byId[el.dataset.open];
    draggable(el, { mode: 'ghost', hold: 220, onClick: () => openItemCard('books', b), onDrop: (t) => setStatus('books', b, t.dataset.drop) });
  }
}
