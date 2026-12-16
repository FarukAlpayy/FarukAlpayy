// Kapak: anı defterimizin ilk sayfaları. Son fotoğraflar, bu aralar ne yaptığımız, bugünün önerisi ve içindekiler.
import { db, stats } from '../db.js';
import { esc, me, daysTogether, today, fmtDate, media, avgRating, fmtScore, hash, nameOf, app } from '../ui.js';
import { COUPLE, other } from '../config.js';
import { SECTIONS } from '../sections.js';
import { ACTIVITIES } from '../activities.js';
import { evaluate } from './achievements.js';

const TAPES = ['#f5a3b5cc', '#a9dcc3cc', '#fbe08acc', '#9fc8f0cc', '#c9b5eccc'];
const tape = (seed, cls = '') => `<i class="washi ${cls}" style="--t:${TAPES[hash(seed) % TAPES.length]};--tr:${(hash(seed + 't') % 14) - 7}deg"></i>`;
let suggestion = null;

export async function renderHome(view) {
  const [photos, movies, games, books, letters, capsules, words, journal, todos, shots, ach, st] = await Promise.all([
    ...['photos', 'movies', 'games', 'books', 'letters', 'capsules', 'words', 'journal', 'todos', 'shots'].map((s) => db.list(s)),
    evaluate(), stats(),
  ]);
  const t = today();
  const days = daysTogether();
  const o = other(me());
  const recent = [...photos].sort((a, b) => (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || '')).slice(0, 4);
  const nextMovie = movies.filter((m) => m.status !== 'watched').sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  const playing = games.filter((g) => g.status === 'playing');
  const reading = books.filter((b) => b.status === 'reading');
  const unread = letters.filter((l) => l.to === me() && !l.readAt);
  const ready = capsules.filter((c) => c.openAt <= t && !c.openedAt && (c.to === 'both' || c.to === me() || c.from === me()));
  const lastPage = [...journal].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const word = words.length ? words[hash(t) % words.length] : null;
  const got = ach.filter((a) => a.unlocked);
  const openTodos = todos.filter((x) => !x.done);
  suggestion ??= ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];

  const counts = {
    fotograflar: `${photos.length} fotoğraf`, anilar: `${shots.length} anı`,
    filmler: `${movies.filter((m) => m.status === 'watched').length} izlendi · ${movies.filter((m) => m.status !== 'watched').length} sırada`,
    oyunlar: `${games.filter((g) => g.status === 'done').length} bitti · ${games.filter((g) => g.status !== 'done').length} sırada`,
    kitaplar: `${books.filter((b) => b.status === 'done').length} okundu · ${books.filter((b) => b.status !== 'done').length} sırada`,
    yapilacaklar: `${todos.filter((x) => x.done).length} yapıldı · ${openTodos.length} bekliyor`,
    bugun: `${ACTIVITIES.length} öneri`, cark: `${st.spins || 0} kez çevrildi`, defter: `${journal.length} sayfa`,
    notlar: unread.length ? `${unread.length} yeni not!` : `${letters.length} not`,
    kapsul: ready.length ? 'açılmaya hazır!' : `${capsules.length} kapsül`, sozluk: `${words.length} kelime`,
    puanlar: `${[...movies, ...games, ...books].filter(avgRating).length} puanlı`, basarimlar: `${got.length} / ${ach.length} rozet`,
  };

  // Kapaktaki fotoğraf kolajı: fotoğraf yoksa boş çerçeveler bekliyor
  const slots = [0, 1, 2, 3].map((i) => {
    const p = recent[i];
    const rot = [-6, 4, 3, -4][i];
    return `<a href="#fotograflar" class="cover-photo c${i}" style="--r:${rot}deg">
      ${tape('cover' + i)}
      ${p ? media({ imageId: p.image, id: p.id }) : `<span class="photo-wait">${['ilk fotoğrafımız', 'bir gün batımı', 'komik bir an', 'ikimiz'][i]}<br>buraya ♥</span>`}
      <span class="cap">${p ? esc(p.note || p.place || fmtDate(p.date, { day: 'numeric', month: 'long' })) : '&nbsp;'}</span>
    </a>`;
  }).join('');

  const nowCard = (href, label, item, sub, cls) => `<a href="${href}" class="now-card ${cls}">
      ${tape(label)}
      <span class="now-img">${item ? media({ imageId: item.cover, url: item.coverUrl, title: item.title, id: item.id }) : ''}</span>
      <span class="now-txt"><small>${label}</small><b>${item ? esc(item.title) : '—'}</b><span>${sub}</span></span>
    </a>`;

  view.innerHTML = `
  <section class="cover">
    <div class="cover-text">
      <p class="hello">Merhaba ${esc(nameOf(me()))},</p>
      <h1 class="cover-title">Faruk <span>&</span> Elif</h1>
      <p class="cover-lead">Bu defter ikimizin. İzlediklerimiz, oynadıklarımız, gittiğimiz yerler ve birbirimize söylediklerimiz burada birikiyor.</p>
      <div class="stub">
        <span class="stub-main"><small>Birlikteyiz</small><b>${days}. gün</b></span>
        <span class="stub-side">${fmtDate(COUPLE.start, { day: 'numeric', month: 'long', year: 'numeric' })}'den beri</span>
      </div>
    </div>
    <div class="cover-collage">${slots}
      <span class="doodle heart" aria-hidden="true"><svg viewBox="0 0 40 36"><path d="M20 34 C6 24 2 16 4 9 C6 2 15 1 20 9 C25 1 34 2 36 9 C38 16 34 24 20 34Z"/></svg></span>
      <span class="doodle star" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M20 3 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z"/></svg></span>
    </div>
  </section>

  ${unread.length || ready.length ? `<section class="alerts">
    ${unread.length ? `<a href="#notlar" class="alert envelope-alert">${tape('mail')}<span class="mini-env"></span><span><b>${esc(o.name)} sana ${unread.length > 1 ? unread.length + ' not' : 'bir not'} bıraktı.</b><small>Açmak için dokun</small></span></a>` : ''}
    ${ready.length ? `<a href="#kapsul" class="alert capsule-alert">${tape('cap')}<span class="mini-lock">✦</span><span><b>Bir zaman kapsülünün günü geldi.</b><small>${esc(ready[0].title || 'İsimsiz kapsül')}</small></span></a>` : ''}
  </section>` : ''}

  <section class="spread">
    <h2 class="page-title">Bu aralar</h2>
    <div class="now-row">
      ${nowCard('#filmler', 'Sıradaki filmimiz', nextMovie, nextMovie ? esc([nextMovie.kind === 'dizi' ? 'Dizi' : 'Film', nextMovie.genre].filter(Boolean).join(' · ')) : 'Listeye bir film ekleyin', 'm')}
      ${nowCard('#oyunlar', 'Şu an oynuyoruz', playing[0], playing[0] ? esc(playing[0].platform || playing[0].genre || '') : 'Bir oyun seçin', 'g')}
      ${nowCard('#kitaplar', 'Okuyoruz', reading[0], reading[0] ? esc(reading[0].author || '') : 'Bir kitap seçin', 'b')}
    </div>
  </section>

  <section class="spread two">
    <div class="sticky" id="today-note">
      ${tape('today')}
      <small>Bugün ne yapalım?</small>
      <p class="sticky-text">${esc(suggestion.t)}</p>
      <span class="sticky-meta">${esc(suggestion.modeLabel)} · ${esc(suggestion.cat)}</span>
      <div class="sticky-actions"><button class="btn small" id="another">Başka bir öneri</button><a class="btn small ghost" href="#bugun">Desteyi aç</a></div>
    </div>
    <div class="side-notes">
      ${lastPage ? `<a href="#defter" class="journal-scrap">${tape('j')}
        <small>${fmtDate(lastPage.date)} · ${esc(nameOf(lastPage.by))} yazdı</small>
        <b>${esc(lastPage.title || 'Defterden')}</b>
        <p>${esc((lastPage.text || '').slice(0, 140))}${(lastPage.text || '').length > 140 ? '…' : ''}</p></a>`
        : `<a href="#defter" class="journal-scrap">${tape('j')}<small>Not defteri</small><b>Defterin ilk sayfası boş</b><p>Bugünü ilk siz yazın.</p></a>`}
      ${word ? `<a href="#sozluk" class="word-stamp"><small>Günün kelimesi</small><b>${esc(word.word)}</b><span>${esc(word.meaning)}</span></a>` : ''}
    </div>
  </section>

  <section class="spread">
    <h2 class="page-title">İçindekiler</h2>
    <ol class="toc">
      ${SECTIONS.map(([k, c, label], i) => `<li><a href="#${k}" style="--c:${c}"><span class="toc-n">${i + 1}</span><span class="toc-l">${esc(label)}</span><span class="toc-dots"></span><span class="toc-c">${esc(counts[k])}</span></a></li>`).join('')}
    </ol>
  </section>

  <section class="spread stickers">
    <h2 class="page-title">Çıkartmalarımız <small>${got.length} / ${ach.length}</small></h2>
    <div class="sticker-row">
      ${got.slice(-8).reverse().map((a, i) => `<a href="#basarimlar" class="sticker" style="--r:${((i * 37) % 18) - 9}deg" title="${esc(a.desc)}"><span>${a.emoji}</span><b>${esc(a.title)}</b></a>`).join('') || '<p class="muted">İlk çıkartmanız ilk eklediğiniz şeyle gelecek.</p>'}
    </div>
  </section>

  <footer class="foot">
    <p>Faruk & Elif · ${fmtDate(COUPLE.start, { day: 'numeric', month: 'long', year: 'numeric' })} · ${days}. gün</p>
    ${openTodos.length ? `<p class="muted">Sırada bekleyen ${openTodos.length} planımız var. <a href="#yapilacaklar">Listeye bak</a></p>` : ''}
  </footer>`;

  view.querySelector('#another').onclick = () => {
    suggestion = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
    app.refresh();
  };
}

export { tape };
