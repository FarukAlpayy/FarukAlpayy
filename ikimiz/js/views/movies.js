import { db, deleteImage } from '../db.js';
import {
  $, $$, esc, media, ratingsHtml, openModal, field, input, select, textarea, datalist, imageField, applyImageField,
  toast, app, whoLabel, whoOptions, n1, n2, fmtDate, today, ratingOpts, emptyState, byDateDesc, avgRating, hydrateImages,
} from '../ui.js';

const GENRES = ['Romantik', 'Komedi', 'Romantik komedi', 'Aksiyon', 'Bilim kurgu', 'Fantastik', 'Korku', 'Gerilim', 'Dram', 'Animasyon', 'Belgesel', 'Suç', 'Müzikal'];
const WHERE = ['Netflix', 'Prime Video', 'Disney+', 'HBO Max', 'MUBI', 'BluTV', 'YouTube', 'Sinema'];
let tab = 'watchlist';
let kindFilter = 'all';
let genreFilter = '';

export async function renderMovies(view) {
  const movies = await db.list('movies');
  const watchlist = movies.filter((m) => m.status !== 'watched');
  const watched = movies.filter((m) => m.status === 'watched');
  const source = tab === 'watched' ? watched : watchlist;
  const genres = [...new Set(source.map((m) => m.genre).filter(Boolean))];
  if (genreFilter && !genres.includes(genreFilter)) genreFilter = '';

  const list = source
    .filter((m) => kindFilter === 'all' || m.kind === kindFilter)
    .filter((m) => !genreFilter || m.genre === genreFilter)
    .sort(tab === 'watched' ? byDateDesc('watchedAt') : byDateDesc('createdAt'));

  const rated = watched.map(avgRating).filter(Boolean);
  const avg = rated.length ? (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(1).replace('.', ',') : null;

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Filmler & Diziler</h1><p class="sub">İzleyeceklerimiz ve birlikte izlediklerimiz</p></div>
      <div class="actions">
        <button class="btn ghost" id="pick">🎡 Bu akşam ne izlesek?</button>
        <button class="btn primary" id="add">+ Ekle</button>
      </div>
    </div>
    <div class="tabs">
      <button class="tab ${tab === 'watchlist' ? 'active' : ''}" data-tab="watchlist">🍿 İzleyeceklerimiz <span class="count">${watchlist.length}</span></button>
      <button class="tab ${tab === 'watched' ? 'active' : ''}" data-tab="watched">✅ İzlediklerimiz <span class="count">${watched.length}</span></button>
    </div>
    ${tab === 'watched' && watched.length ? `<p class="summary">Birlikte <b>${watched.filter((m) => m.kind !== 'dizi').length} film</b> ve <b>${watched.filter((m) => m.kind === 'dizi').length} dizi</b> izledik${avg ? ` · ortalama puanımız <b>♥ ${avg}</b>` : ''}</p>` : ''}
    ${source.length ? `<div class="filters"><div class="chips">
      ${[['all', 'Hepsi'], ['film', '🎬 Film'], ['dizi', '📺 Dizi']].map(([k, l]) => `<button class="chip ${kindFilter === k ? 'active' : ''}" data-kind="${k}">${l}</button>`).join('')}
      ${genres.length > 1 ? '<span class="chip-sep"></span>' + genres.map((g) => `<button class="chip ${genreFilter === g ? 'active' : ''}" data-genre="${esc(g)}">${esc(g)}</button>`).join('') : ''}
    </div></div>` : ''}
    ${list.length
      ? `<div class="poster-grid">${list.map(posterCard).join('')}</div>`
      : source.length
        ? emptyState('🔍', 'Bu filtreye uyan bir şey yok.')
        : tab === 'watchlist'
          ? emptyState('🍿', 'İzleme listemiz boş.<br>Birlikte izlemek istediğiniz filmleri ve dizileri ekleyin.', '<button class="btn primary" id="add2">Film / dizi ekle</button>')
          : emptyState('🎬', 'Henüz izlediğimiz bir şey işaretlenmedi.<br>İzleyeceklerimiz listesindeki “İzledik” butonuyla buraya taşıyabilirsin.')}`;

  $('#add', view).onclick = () => openMovieForm(null, { status: tab });
  $('#add2', view)?.addEventListener('click', () => openMovieForm(null, { status: tab }));
  $('#pick', view).onclick = openPicker;
  $$('[data-tab]', view).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; genreFilter = ''; app.refresh(); }));
  $$('[data-kind]', view).forEach((b) => (b.onclick = () => { kindFilter = b.dataset.kind; app.refresh(); }));
  $$('[data-genre]', view).forEach((b) => (b.onclick = () => { genreFilter = genreFilter === b.dataset.genre ? '' : b.dataset.genre; app.refresh(); }));

  const byId = Object.fromEntries(movies.map((m) => [m.id, m]));
  for (const card of $$('.poster', view)) {
    const m = byId[card.dataset.id];
    card.onclick = (e) => {
      if (e.target.closest('.watched-btn')) openMovieForm(m, { status: 'watched', watchedAt: m.watchedAt || today() }, 'Nasıldı? ⭐');
      else openMovieForm(m);
    };
  }
}

function posterCard(m) {
  const watched = m.status === 'watched';
  return `<article class="poster" data-id="${m.id}" tabindex="0">
    <div class="poster-img">
      ${media({ imageId: m.poster, url: m.posterUrl, title: m.title, id: m.id })}
      <span class="kind-badge">${m.kind === 'dizi' ? '📺 Dizi' : '🎬 Film'}</span>
    </div>
    <div class="poster-body">
      <h4>${esc(m.title)}</h4>
      <div class="meta">${[m.year, m.genre, m.where].filter(Boolean).map(esc).join(' · ')}</div>
      ${watched
        ? `${ratingsHtml(m)}<div class="muted small">${fmtDate(m.watchedAt)}</div>`
        : `<div class="poster-foot">${m.suggestedBy ? `<span class="muted small">💡 ${esc(whoLabel(m.suggestedBy))}</span>` : '<span></span>'}<button class="btn small primary watched-btn">✓ İzledik</button></div>`}
    </div>
  </article>`;
}

export function openMovieForm(movie, overrides = {}, title) {
  const m = movie ? { ...movie, ...overrides } : { kind: 'film', status: 'watchlist', ...overrides };
  openModal({
    title: title || (movie ? 'Düzenle' : 'Film / dizi ekle 🎬'),
    wide: true,
    body: `<div class="form-grid">
      ${field('Adı *', input('title', m.title, 'required autocomplete="off"'), 'full')}
      ${field('Film mi dizi mi?', select('kind', [['film', '🎬 Film'], ['dizi', '📺 Dizi']], m.kind))}
      ${field('Durum', select('status', [['watchlist', '🍿 İzleyeceğiz'], ['watched', '✅ İzledik']], m.status))}
      ${field('Tür', input('genre', m.genre, 'list="dl-mgenres"') + datalist('dl-mgenres', GENRES))}
      ${field('Yıl', input('year', m.year, 'type="number" min="1900" max="2100" inputmode="numeric"'))}
      ${field('Nerede izlenir?', input('where', m.where, 'list="dl-where"') + datalist('dl-where', WHERE))}
      ${field('Kim önerdi?', select('suggestedBy', whoOptions(), m.suggestedBy))}
      ${imageField('poster', { imageId: m.poster, url: m.posterUrl, label: 'Afiş' })}
      <div class="field full watched-only"><span class="hint">İzledikten sonra doldurun 👇</span></div>
      ${field('İzlediğimiz gün', input('watchedAt', m.watchedAt, 'type="date"'))}
      <span></span>
      ${field(`${n1()} puanı`, select('rating1', ratingOpts(), m.rating1))}
      ${field(`${n2()} puanı`, select('rating2', ratingOpts(), m.rating2))}
      ${field('En sevdiğimiz sahne / notlarımız', textarea('note', m.note, 'rows="3"'), 'full')}
    </div>`,
    onSubmit: async (fd) => {
      for (const k of ['title', 'kind', 'status', 'genre', 'year', 'where', 'suggestedBy', 'watchedAt', 'rating1', 'rating2', 'note'])
        m[k] = (fd.get(k) || '').trim();
      if (m.status === 'watched' && !m.watchedAt) m.watchedAt = today();
      await applyImageField(fd, 'poster', m, 'poster', 'posterUrl');
      await db.put('movies', m);
      toast(m.status === 'watched' && movie?.status !== 'watched' ? 'İzlediklerimize eklendi ✅' : 'Kaydedildi ✓');
      await app.refresh();
    },
    onDelete: movie
      ? async () => { await deleteImage(m.poster); await db.remove('movies', m.id); toast('Silindi'); await app.refresh(); }
      : null,
  });
}

// ---- "Bu akşam ne izlesek?" seçici ----
export async function openPicker() {
  const all = (await db.list('movies')).filter((m) => m.status !== 'watched');
  if (!all.length) {
    toast('Önce izleme listesine birkaç şey ekleyin 🍿');
    if (!location.hash.startsWith('#/filmler')) location.hash = '#/filmler';
    return;
  }
  const genres = [...new Set(all.map((m) => m.genre).filter(Boolean))];
  openModal({
    title: 'Bu akşam ne izlesek? 🎡',
    body: `<div class="picker">
      <div class="form-grid">
        ${field('Ne izleyelim?', select('pkind', [['all', 'Fark etmez'], ['film', '🎬 Film'], ['dizi', '📺 Dizi']], 'all'))}
        ${field('Tür', select('pgenre', [['', 'Fark etmez'], ...genres.map((g) => [g, g])], ''))}
      </div>
      <div class="slot-wrap">
        <div class="slot"><div class="media placeholder" style="background:var(--bg2)"><span>?</span></div></div>
        <div class="slot-title">Hazır mısınız?</div>
        <div class="slot-meta muted small">${all.length} seçenek arasından</div>
      </div>
      <button type="button" class="btn primary big" id="spin">🎲 Çevir!</button>
    </div>`,
    onOpen: (dlg) => {
      const slot = $('.slot', dlg), titleEl = $('.slot-title', dlg), metaEl = $('.slot-meta', dlg), btn = $('#spin', dlg);
      const pool = () => all.filter((m) => {
        const k = dlg.querySelector('[name=pkind]').value, g = dlg.querySelector('[name=pgenre]').value;
        return (k === 'all' || m.kind === k) && (!g || m.genre === g);
      });
      const show = (m) => {
        slot.innerHTML = media({ imageId: m.poster, url: m.posterUrl, title: m.title, id: m.id });
        hydrateImages(slot);
        titleEl.textContent = m.title;
        metaEl.textContent = [m.kind === 'dizi' ? 'Dizi' : 'Film', m.genre, m.where].filter(Boolean).join(' · ');
      };
      $$('select', dlg).forEach((s) => (s.onchange = () => (metaEl.textContent = `${pool().length} seçenek arasından`)));
      btn.onclick = async () => {
        const p = pool();
        if (!p.length) { metaEl.textContent = 'Bu filtreye uyan bir şey yok 😅'; return; }
        btn.disabled = true;
        dlg.classList.remove('picked');
        const winner = p[Math.floor(Math.random() * p.length)];
        const steps = p.length > 1 ? 22 : 1;
        for (let i = 0; i < steps; i++) {
          show(i === steps - 1 ? winner : p[Math.floor(Math.random() * p.length)]);
          await new Promise((r) => setTimeout(r, 40 + i * i * 0.9));
        }
        dlg.classList.add('picked');
        metaEl.textContent += ' · İyi seyirler! 🍿';
        btn.textContent = '🎲 Tekrar çevir';
        btn.disabled = false;
      };
    },
  });
}
