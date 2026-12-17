// Film, oyun ve kitap kütüphaneleri için ortak parçalar: form, detay kartı, raf öğeleri.
import { db, deleteImage } from '../db.js';
import { icon } from '../icons.js';
import {
  $, esc, media, openModal, field, input, select, textarea, datalist, imageField, applyImageField, toast, app,
  whoLabel, whoOptions, fmtDate, today, rateWidget, bindRate, ratingsHtml, avgRating, fmtScore, me, hash,
  hydrateImages,
} from '../ui.js';

export const KINDS = {
  movies: {
    store: 'movies', noun: 'film / dizi', emoji: '🎬',
    statuses: [['list', 'İzleyeceğiz', '🍿'], ['watched', 'İzledik', '✅']],
    doneStatus: 'watched', doneDate: 'watchedAt', doneLabel: 'İzlediğimiz gün',
    genres: ['Romantik', 'Komedi', 'Romantik komedi', 'Aksiyon', 'Bilim kurgu', 'Fantastik', 'Korku', 'Gerilim', 'Dram', 'Animasyon', 'Belgesel', 'Suç', 'Müzikal', 'Anime'],
    extra: [['kind', 'Film mi dizi mi?', 'select', [['film', '🎬 Film'], ['dizi', '📺 Dizi']]], ['year', 'Yıl', 'number'], ['where', 'Nerede izlenir?', 'list', ['Netflix', 'Prime Video', 'Disney+', 'HBO Max', 'MUBI', 'YouTube', 'Sinema']]],
    sub: (m) => [m.kind === 'dizi' ? 'Dizi' : 'Film', m.year, m.genre, m.where],
  },
  games: {
    store: 'games', noun: 'oyun', emoji: '🎮',
    statuses: [['list', 'Oynayacağız', '🗓️'], ['playing', 'Oynuyoruz', '🔥'], ['done', 'Bitirdik', '🏆']],
    doneStatus: 'done', doneDate: 'finishedAt', doneLabel: 'Bitirdiğimiz gün',
    genres: ['Co-op', 'Macera', 'Aksiyon', 'Bulmaca', 'Korku', 'RPG', 'Yarış', 'Simülasyon', 'Parti', 'Hayatta kalma', 'Strateji', 'Platform'],
    extra: [['platform', 'Platform', 'list', ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Mobil', 'Tarayıcı', 'Masa oyunu']], ['hours', 'Kaç saat oynadık?', 'number']],
    sub: (g) => [g.platform, g.genre, g.hours && `${g.hours} saat`],
  },
  books: {
    store: 'books', noun: 'kitap', emoji: '📚',
    statuses: [['list', 'Okuyacağız', '🔖'], ['reading', 'Okuyoruz', '📖'], ['done', 'Okuduk', '✅']],
    doneStatus: 'done', doneDate: 'finishedAt', doneLabel: 'Bitirdiğimiz gün',
    genres: ['Roman', 'Bilim kurgu', 'Fantastik', 'Polisiye', 'Klasik', 'Şiir', 'Kişisel gelişim', 'Tarih', 'Felsefe', 'Çizgi roman', 'Biyografi', 'Bilim'],
    extra: [['author', 'Yazar', 'text'], ['pages', 'Sayfa sayısı', 'number']],
    sub: (b) => [b.author, b.genre, b.pages && `${b.pages} sayfa`],
  },
};

export const SPINE_COLORS = ['#e05d7b', '#3f7fe0', '#f4a261', '#5f9a84', '#9b6bd3', '#e2a93b', '#2a9d8f', '#d1495b', '#6d597a', '#457b9d', '#c9724b', '#3a5a40'];
export const colorOf = (item) => item.color || SPINE_COLORS[hash(item.id || item.title) % SPINE_COLORS.length];
export const statusOf = (kind, s) => KINDS[kind].statuses.find((x) => x[0] === s) || KINDS[kind].statuses[0];

export function openItemForm(kind, item, defaults = {}) {
  const K = KINDS[kind];
  const it = item ? { ...item } : { status: K.statuses[0][0], by: me(), ...defaults };
  const extra = K.extra.map(([k, label, type, opts]) => {
    if (type === 'select') return field(label, select(k, opts, it[k]));
    if (type === 'list') return field(label, input(k, it[k], `list="dl-${k}"`) + datalist(`dl-${k}`, opts));
    return field(label, input(k, it[k], type === 'number' ? 'type="number" min="0" inputmode="numeric"' : ''));
  }).join('');
  openModal({
    title: item ? 'Düzenle' : `Yeni ${K.noun} ${K.emoji}`,
    wide: true,
    body: `<div class="form-grid">
      ${field('Adı *', input('title', it.title, 'required autocomplete="off"'), 'full')}
      ${extra}
      ${field('Tür', input('genre', it.genre, 'list="dl-genre"') + datalist('dl-genre', K.genres))}
      ${field('Durum', select('status', K.statuses.map(([v, l, e]) => [v, `${e} ${l}`]), it.status))}
      ${field('Kim önerdi?', select('suggestedBy', whoOptions(), it.suggestedBy))}
      ${field(K.doneLabel, input(K.doneDate, it[K.doneDate], 'type="date"'))}
      ${imageField('cover', { imageId: it.cover, url: it.coverUrl, label: 'Kapak / afiş (isteğe bağlı)' })}
      ${field('Notlarımız', textarea('note', it.note, 'rows="3" placeholder="Unutamadığımız an, iç şakalar…"'), 'full')}
    </div>
    <p class="muted small">Puanları kaydettikten sonra kartın üstünden verebilirsiniz; herkes kendi puanını verir.</p>`,
    onSubmit: async (fd) => {
      for (const k of ['title', 'genre', 'status', 'suggestedBy', 'note', K.doneDate, ...K.extra.map((e) => e[0])]) it[k] = (fd.get(k) || '').trim();
      if (it.status === K.doneStatus && !it[K.doneDate]) it[K.doneDate] = today();
      await applyImageField(fd, 'cover', it, 'cover', 'coverUrl');
      await db.put(K.store, it);
      toast(item ? 'Kaydedildi ✓' : `Eklendi ${K.emoji}`);
      await app.refresh();
    },
    onDelete: item ? async () => { await deleteImage(it.cover); await db.remove(K.store, it.id); toast('Silindi'); await app.refresh(); } : null,
  });
}

/** Bir öğenin detay kartı: kapak, bilgiler, durum düğmeleri, iki kişilik puanlama. */
export function openItemCard(kind, item) {
  const K = KINDS[kind];
  const st = statusOf(kind, item.status);
  const sub = K.sub(item).filter(Boolean).map(esc).join(' · ');
  openModal({
    title: `${K.emoji} ${item.title}`,
    wide: true,
    body: `<div class="item-card" style="--spine:${colorOf(item)}">
      <div class="ic-cover">${media({ imageId: item.cover, url: item.coverUrl, title: item.title, id: item.id })}</div>
      <div class="ic-info">
        <div class="chips"><span class="chip on">${st[2]} ${st[1]}</span>${item.suggestedBy ? `<span class="chip">💡 ${esc(whoLabel(item.suggestedBy))}</span>` : ''}</div>
        ${sub ? `<p class="muted">${sub}</p>` : ''}
        ${item[K.doneDate] ? `<p class="small">🗓️ ${fmtDate(item[K.doneDate])}</p>` : ''}
        ${item.note ? `<blockquote class="note">${esc(item.note)}</blockquote>` : ''}
        <div class="status-switch">${K.statuses.map(([v, l, e]) => `<button type="button" class="btn small ${v === item.status ? 'primary' : 'ghost'}" data-status="${v}">${e} ${l}</button>`).join('')}</div>
      </div>
    </div>
    <h3 class="mini-title">Puanlarımız</h3>
    ${rateWidget(item)}`,
    onOpen: (dlg, close) => {
      hydrateImages(dlg);
      bindRate(dlg, item, K.store, () => app.refresh());
      for (const b of dlg.querySelectorAll('[data-status]')) {
        b.onclick = async () => { close(); await setStatus(kind, item, b.dataset.status); };
      }
      const foot = $('footer', dlg);
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn ghost';
      edit.innerHTML = `${icon('pen')} Düzenle`;
      edit.onclick = () => { close(); openItemForm(kind, item); };
      foot.prepend(edit);
    },
  });
}

export async function setStatus(kind, item, status) {
  const K = KINDS[kind];
  if (item.status === status) return;
  item.status = status;
  if (status === K.doneStatus && !item[K.doneDate]) item[K.doneDate] = today();
  if (status === 'playing' && !item.startedAt) item.startedAt = today();
  await db.put(K.store, item);
  await app.refresh();
  const st = statusOf(kind, status);
  toast(`${st[2]} ${item.title} → ${st[1]}`);
  if (status === K.doneStatus) setTimeout(() => openItemCard(kind, item), 350);
}

export function filterBar(kind, items, f) {
  const genres = [...new Set(items.map((i) => i.genre).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  return `<div class="lib-filters">
    <input type="search" class="search" placeholder="🔎 Ara…" value="${esc(f.q)}" data-f="q">
    <div class="chips">
      <button class="chip ${!f.genre ? 'active' : ''}" data-genre="">Hepsi</button>
      ${genres.map((g) => `<button class="chip ${f.genre === g ? 'active' : ''}" data-genre="${esc(g)}">${esc(g)}</button>`).join('')}
    </div>
  </div>`;
}
export function applyFilter(items, f) {
  const q = f.q.toLocaleLowerCase('tr-TR');
  return items.filter((i) => (!f.genre || i.genre === f.genre) && (!q || `${i.title} ${i.author || ''} ${i.genre || ''}`.toLocaleLowerCase('tr-TR').includes(q)));
}
export function bindFilter(view, f) {
  const s = view.querySelector('[data-f=q]');
  if (s) s.oninput = () => { f.q = s.value; app.refresh().then(() => { const n = document.querySelector('[data-f=q]'); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length); }); };
  for (const b of view.querySelectorAll('[data-genre]')) b.onclick = () => { f.genre = b.dataset.genre; app.refresh(); };
}

export const scoreBadge = (item) => {
  const a = avgRating(item);
  return a == null ? '' : `<span class="score-badge">♥ ${fmtScore(a)}</span>`;
};
export { ratingsHtml };
