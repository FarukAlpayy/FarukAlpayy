// Film & Dizi kütüphanesi: bir televizyon ve VHS kasetlerden oluşan raflar.
// Kaseti TV'ye sürükle: "şimdi izliyoruz" ekranında görünür. "İzledik" rafına sürükle: izlendi olur.
import { db } from '../db.js';
import { $, $$, esc, media, app, fmtDate, hydrateImages, byDateDesc } from '../ui.js';
import { draggable } from '../drag.js';
import { KINDS, colorOf, openItemForm, openItemCard, setStatus, filterBar, applyFilter, bindFilter, scoreBadge } from './library.js';
import { icon } from '../icons.js';

const f = { q: '', genre: '' };
let onTv = null;

const tape = (m) => `<button class="tape" data-id="${m.id}" style="--c:${colorOf(m)}" title="${esc(m.title)}">
  <span class="tape-label"><b>${esc(m.title)}</b><small>${m.kind === 'dizi' ? 'DİZİ' : 'FİLM'}${m.genre ? ' · ' + esc(m.genre) : ''}</small></span>
  <span class="tape-reels"><i></i><i></i></span>${scoreBadge(m)}
</button>`;

export async function renderMovies(view) {
  const all = await db.list('movies');
  const list = applyFilter(all.filter((m) => m.status !== 'watched'), f).sort(byDateDesc('createdAt'));
  const watched = applyFilter(all.filter((m) => m.status === 'watched'), f).sort(byDateDesc('watchedAt'));
  const tv = all.find((m) => m.id === onTv) || null;

  view.innerHTML = `
    <div class="scene movies-scene">
      <div class="tv-wrap">
        <div class="tv" data-drop="tv">
          <div class="tv-screen ${tv ? 'on' : ''}">
            ${tv
              ? `<div class="tv-poster">${media({ imageId: tv.cover, url: tv.coverUrl, title: tv.title, id: tv.id })}</div>
                 <div class="tv-text"><small>ŞİMDİ OYNATILIYOR</small><b>${esc(tv.title)}</b>
                 <span>${KINDS.movies.sub(tv).filter(Boolean).map(esc).join(' · ')}</span>
                 <div class="actions"><button class="btn small primary" id="tv-done">${icon('check')} İzledik</button><button class="btn small ghost" id="tv-card">Detay</button><button class="btn small ghost" id="tv-eject">⏏</button></div></div>`
              : `<div class="tv-static"><b>Bir bileti buraya sürükle</b><span>ya da bir bilete dokunup seç</span></div>`}
          </div>
          <div class="tv-knobs"><i></i><i></i></div>
        </div>
        <div class="tv-stand"></div>
      </div>
      <div class="scene-side">
        <h1 class="hand-title">Film & Dizi<br>Kütüphanemiz</h1>
        <p class="muted">${all.filter((m) => m.status !== 'watched').length} izlenecek · ${all.filter((m) => m.status === 'watched').length} izlendi</p>
        <div class="actions">
          <button class="btn primary" id="add">+ Film ekle</button>
          <a class="btn ghost" href="#cark">${icon('wheel')} Çarkı çevir</a>
        </div>
        ${filterBar('movies', all, f)}
      </div>
    </div>

    <section class="shelf-block">
      <h2 class="shelf-title">${icon('film','st-ic')} İzleyeceklerimiz <span class="count">${list.length}</span></h2>
      <div class="shelf tapes" data-drop="list">${list.map(tape).join('') || '<p class="shelf-empty">Raf boş. İzlemek istediğiniz bir şey ekleyin.</p>'}${list.length ? `<button class="shelf-add" data-shelf-add>${icon('plus')}<span>Film ekle</span></button>` : ''}</div>
    </section>
    <section class="shelf-block">
      <h2 class="shelf-title">${icon('check','st-ic')} İzlediklerimiz <span class="count">${watched.length}</span></h2>
      <div class="shelf tapes watched" data-drop="watched">${watched.map(tape).join('') || '<p class="shelf-empty">İzlediğiniz filmlerin biletlerini buraya sürükleyin.</p>'}</div>
    </section>`;

  bindFilter(view, f);
  $('#add', view).onclick = () => openItemForm('movies');
  $('[data-shelf-add]', view)?.addEventListener('click', () => openItemForm('movies'));
  const byId = Object.fromEntries(all.map((m) => [m.id, m]));
  if (tv) {
    $('#tv-done', view).onclick = () => { onTv = null; setStatus('movies', tv, 'watched'); };
    $('#tv-card', view).onclick = () => openItemCard('movies', tv);
    $('#tv-eject', view).onclick = () => { onTv = null; app.refresh(); };
  }
  for (const el of $$('.tape', view)) {
    const m = byId[el.dataset.id];
    draggable(el, {
      mode: 'ghost', hold: 220,
      onClick: () => openItemCard('movies', m),
      onDrop: (t) => {
        const d = t.dataset.drop;
        if (d === 'tv') { onTv = m.id; app.refresh(); }
        else if (d === 'watched') setStatus('movies', m, 'watched');
        else if (d === 'list') setStatus('movies', m, 'list');
      },
    });
  }
  hydrateImages(view);
}
