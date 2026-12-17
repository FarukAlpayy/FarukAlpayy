// Oyunlarımız: bir oyun konsolu, kartuş rafı ve kupa rafı.
// Kartuşu konsola sürükle → oynamaya başladınız. Kupa rafına sürükle → bitirdiniz.
import { db } from '../db.js';
import { $, $$, esc, media, hydrateImages, byDateDesc } from '../ui.js';
import { draggable } from '../drag.js';
import { colorOf, openItemForm, openItemCard, setStatus, filterBar, applyFilter, bindFilter, scoreBadge } from './library.js';
import { icon } from '../icons.js';

const f = { q: '', genre: '' };

const cart = (g) => `<button class="cart" data-id="${g.id}" style="--c:${colorOf(g)}" title="${esc(g.title)}">
  <span class="cart-top"></span>
  <span class="cart-label">${media({ imageId: g.cover, url: g.coverUrl, title: g.title, id: g.id })}</span>
  <b>${esc(g.title)}</b><small>${esc(g.platform || g.genre || '')}</small>${scoreBadge(g)}
</button>`;

export async function renderGames(view) {
  const all = await db.list('games');
  const shots = await db.list('shots');
  const plan = applyFilter(all.filter((g) => g.status === 'list' || !g.status), f).sort(byDateDesc('createdAt'));
  const playing = all.filter((g) => g.status === 'playing');
  const done = applyFilter(all.filter((g) => g.status === 'done'), f).sort(byDateDesc('finishedAt'));
  const hours = all.reduce((s, g) => s + (Number(g.hours) || 0), 0);

  view.innerHTML = `
    <div class="scene games-scene">
      <div class="console-wrap">
        <div class="console" data-drop="playing">
          <div class="console-slots">
            ${playing.length ? playing.map((g) => `<div class="slot-cart">${cart(g)}</div>`).join('') : '<div class="console-empty">Bir oyunu buraya bırak<small>(sürükle bırak)</small></div>'}
          </div>
          <div class="console-body">
            <span class="power ${playing.length ? 'on' : ''}"></span>
            <span class="console-name">İKİMİZ · 2P</span>
            <span class="pads"><i class="pad p1"></i><i class="pad p2"></i></span>
          </div>
        </div>
      </div>
      <div class="scene-side">
        <h1 class="hand-title">Oyunlarımız</h1>
        <p class="muted">${playing.length ? `Şu an <b>${playing.map((g) => esc(g.title)).join(', ')}</b> oynuyoruz.` : 'Şu an oynadığımız bir oyun yok.'}
          ${hours ? ` Toplam <b>${hours}</b> saat birlikte oynadık.` : ''}</p>
        <div class="actions"><button class="btn primary" id="add">+ Oyun ekle</button><a class="btn ghost" href="#cark">${icon('wheel')} Ne oynasak?</a><a class="btn ghost" href="#anilar">${icon('shot')} Oyun anları (${shots.length})</a></div>
        ${filterBar('games', all, f)}
      </div>
    </div>

    <section class="shelf-block">
      <h2 class="shelf-title">${icon('calendar','st-ic')} Oynayacaklarımız <span class="count">${plan.length}</span></h2>
      <div class="shelf carts" data-drop="list">${plan.map(cart).join('') || '<p class="shelf-empty">Oynamak istediğiniz oyunları ekleyin.</p>'}${plan.length ? `<button class="shelf-add" data-shelf-add>${icon('plus')}<span>Oyun ekle</span></button>` : ''}</div>
    </section>
    <section class="shelf-block trophy-block">
      <h2 class="shelf-title">${icon('trophy','st-ic')} Bitirdiklerimiz <span class="count">${done.length}</span></h2>
      <div class="shelf carts trophy" data-drop="done">${done.map(cart).join('') || '<p class="shelf-empty">Bitirdiğiniz oyunu buraya sürükleyin, kupası sizin!</p>'}</div>
    </section>`;

  bindFilter(view, f);
  $('#add', view).onclick = () => openItemForm('games');
  $('[data-shelf-add]', view)?.addEventListener('click', () => openItemForm('games'));
  const byId = Object.fromEntries(all.map((g) => [g.id, g]));
  for (const el of $$('.cart', view)) {
    const g = byId[el.dataset.id];
    draggable(el, {
      mode: 'ghost', hold: 220,
      onClick: () => openItemCard('games', g),
      onDrop: (t) => setStatus('games', g, t.dataset.drop),
    });
  }
  hydrateImages(view);
}
