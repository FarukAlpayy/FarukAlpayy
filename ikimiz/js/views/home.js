// Ana sayfa: hoş geldin kartı, sayaçlar, birbirimize not, sıradaki maceramız, özel günler,
// son anılar, bugün ne yapsak, günün görevleri ve başarımlar.
import { db, bump } from '../db.js';
import { esc, me, daysTogether, fmtDate, media, hash, nameOf, app, openModal, field, input, select, toast, openLightbox } from '../ui.js';
import { other } from '../config.js';
import { ACTIVITIES } from '../activities.js';
import { icon } from '../icons.js';
import { duo, burst } from '../art.js';
import { gameState, upcomingDays, specialDays } from '../game.js';
import { KINDS, setStatus, openItemCard } from './library.js';

const TAPES = ['#f5a3b5cc', '#a9dcc3cc', '#fbe08acc', '#9fc3f0cc', '#c9b5eccc'];
const tape = (seed, cls = '') => `<i class="washi ${cls}" style="--t:${TAPES[hash(seed) % TAPES.length]};--tr:${(hash(seed + 't') % 14) - 7}deg"></i>`;
let suggestion = null;

const QUEST_LINK = {
  photo: '#fotograflar', letter: '#notlar', journal: '#defter', spin: '#cark', draw: '#bugun', todo: '#yapilacaklar',
  word: '#sozluk', shot: '#anilar', rate: '#puanlar', add: '#filmler',
};

export async function renderHome(view) {
  const g = await gameState();
  const { photos, movies, games, letters, shots, todos } = g.data;
  const days = daysTogether();
  const o = other(me());
  const upcoming = (await upcomingDays()).slice(0, 4);

  const watched = movies.filter((m) => m.status === 'watched').length;
  const played = games.filter((x) => x.status !== 'list').length;
  const memories = photos.length + shots.length;
  const goals = todos.length;
  const byCreated = (a, b) => (a.createdAt || '').localeCompare(b.createdAt || '');
  const nextMovie = movies.filter((m) => m.status !== 'watched').sort(byCreated)[0];
  const nextGame = games.filter((x) => x.status === 'playing').sort(byCreated)[0] || games.filter((x) => x.status === 'list').sort(byCreated)[0];
  const note = letters.filter((l) => l.to === me()).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  const recent = [
    ...photos.map((p) => ({ id: p.id, image: p.image, cap: p.note || p.place || 'Bir anımız', date: p.date || p.createdAt?.slice(0, 10) })),
    ...shots.map((s) => ({ id: s.id, image: s.image, cap: s.title || s.game || 'Oyun anısı', date: s.date || s.createdAt?.slice(0, 10) })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 4);
  const unlocked = g.ach.filter((a) => a.unlocked);
  const nextAch = g.ach.filter((a) => !a.unlocked).sort((a, b) => b.progress[0] / b.progress[1] - a.progress[0] / a.progress[1])[0];
  const doneQuests = g.quests.filter((q) => q.done).length;

  const stat = (href, ic, n, label) => `<a href="${href}" class="stat">${icon(ic)}<b data-count="${n}">${n}</b><span>${label}</span></a>`;
  const adv = (kind, item, label, ic, empty, href) => item
    ? `<article class="adv" data-kind="${kind}" data-id="${item.id}" tabindex="0">
        <div class="adv-img">${media({ imageId: item.cover, url: item.coverUrl, title: item.title, id: item.id })}</div>
        <span class="adv-tag">${icon(ic)} ${label}</span>
        <div class="adv-foot"><b>${esc(item.title)}</b>
          <button class="adv-check" data-done aria-label="${kind === 'movies' ? 'İzledik' : 'Bitirdik'} olarak işaretle" title="${kind === 'movies' ? 'İzledik!' : 'Bitirdik!'}">${icon('check')}</button></div>
      </article>`
    : `<a class="adv empty-adv" href="${href}"><span class="adv-tag">${icon(ic)} ${label}</span><span class="adv-empty">${icon('plus')}<b>${empty}</b></span></a>`;

  view.innerHTML = `
  <div class="home-grid">
    <div class="row-top">
      <section class="card welcome">
        <div class="welcome-text">
          <h2>Hoş geldin, ${esc(nameOf(me()))}! <i class="hh">♡</i></h2>
          <p>Birlikte biriktirdiğimiz her şey burada. Oyunlar, filmler, anılar ve daha fazlası…</p>
          <span class="day-pill">${icon('heart')} Birlikteyiz <b>${days}.</b> gün</span>
        </div>
        <button class="welcome-duo" id="w-duo" aria-label="Karakterlere dokun, ${esc(o.to)} kalp gönder" title="Dokun, ${esc(o.to)} kalp gönder">
          <span class="speech">${icon('heart')}</span>${duo()}
        </button>
      </section>
      <div class="stats">
        ${stat('#filmler', 'film', watched, 'İzlenen<br>film')}
        ${stat('#oyunlar', 'game', played, 'Oynanan<br>oyun')}
        ${stat('#fotograflar', 'image', memories, 'Biriktirilen<br>anı')}
        ${stat('#yapilacaklar', 'heart', goals, 'Ortak<br>hedef')}
      </div>
    </div>

    <aside class="card note-card ${note && !note.readAt ? 'sealed' : ''}">
      <span class="pin-dot" aria-hidden="true"></span>
      <h3>Birbirimize Not <i class="hh">♡</i></h3>
      ${note
        ? note.readAt
          ? `<p class="note-text">“${esc(note.text.slice(0, 150))}${note.text.length > 150 ? '…' : ''}”</p><span class="note-from">${esc(nameOf(note.from))}</span>`
          : `<p class="note-text">${esc(o.name)} sana yeni bir not bıraktı. Henüz açılmadı…</p><a href="#notlar" class="btn small primary">${icon('mail')} Notu aç</a>`
        : `<p class="note-text">“Seninle oyun oynamak da, film izlemek de, sadece yan yana olmak da çok güzel.”</p>`}
      <a href="#notlar" class="note-write">${icon('plus')} ${esc(o.to)} not yaz</a>
    </aside>

    <section class="card next">
      <h3 class="card-title">Sıradaki Maceramız <i class="hh">♡</i></h3>
      <div class="adv-row">
        ${adv('movies', nextMovie, 'Sıradaki filmimiz', 'film', 'İzleme listesine bir film ekleyin', '#filmler')}
        ${adv('games', nextGame, nextGame?.status === 'playing' ? 'Şu an oynuyoruz' : 'Sıradaki oyunumuz', 'game', 'Oyun listesine bir oyun ekleyin', '#oyunlar')}
      </div>
    </section>

    <section class="card days">
      <h3 class="card-title">${icon('calendar')} Özel Günlere Geri Sayım</h3>
      <ul class="day-list">
        ${upcoming.map((d) => `<li class="${d.left === 0 ? 'today' : ''} ${d.custom ? 'editable' : ''}" ${d.custom ? `data-day="${d.id}" tabindex="0"` : ''}>
          <span class="day-ic">${icon(d.icon || 'star')}</span>
          <span><b>${esc(d.name)}</b><small>${d.left === 0 ? 'Bugün!' : `${d.left} gün kaldı`} · ${fmtDate(d.date, { day: 'numeric', month: 'long' })}</small></span>
        </li>`).join('')}
      </ul>
      <button class="link-btn" id="add-day">${icon('plus')} Özel gün ekle</button>
    </section>

    <section class="card memories">
      <div class="card-head"><h3 class="card-title">Son Eklenen Anılar <i class="hh">♡</i></h3><a href="#fotograflar" class="more">Tüm anılar ${icon('arrow')}</a></div>
      <div class="polas">
        ${recent.map((r, i) => `<button class="pola" data-i="${i}" style="--r:${[-3, 2, -1.5, 2.5][i]}deg">
          ${tape(r.id)}<span class="pola-img">${media({ imageId: r.image, title: r.cap, id: r.id })}</span>
          <b>${esc(r.cap)} ♡</b><small>${r.date ? fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</small></button>`).join('')
          || `<a href="#fotograflar" class="pola-empty">${icon('image')}<b>İlk anınızı ekleyin</b><span>Fotoğraflar ve oyun ekran görüntüleri burada sergilenecek.</span></a>`}
      </div>
    </section>

    <section class="card suggest">
      <h3 class="card-title">${icon('dice')} Bugün Ne Yapsak?</h3>
      <div class="suggest-body" id="sg-body">
        ${suggestion
          ? `<span class="sg-mode">${esc(suggestion.modeLabel)} · ${esc(suggestion.cat)}</span><p class="sg-text">${esc(suggestion.t)}</p>`
          : `<p class="muted">Karar veremiyor musunuz?<br>Sizin için rastgele bir öneri seçelim!</p>`}
      </div>
      <button class="btn primary roll" id="roll">${icon('shuffle')} ${suggestion ? 'Başka öneri' : 'Öneri getir'}</button>
    </section>

    <section class="card quests">
      <div class="card-head"><h3 class="card-title">${icon('quest')} Günün Görevleri</h3>
        <span class="q-meta">${g.streak ? `<span class="streak">${icon('flame')} ${g.streak} gün seri</span>` : ''}<span class="q-count">${doneQuests} / ${g.quests.length}</span></span></div>
      <ul class="quest-list">
        ${g.quests.map((q) => `<li class="quest ${q.done ? 'done' : ''}">
          <span class="q-ic">${icon(q.done ? 'check' : q.icon)}</span>
          <span class="q-body"><b>${esc(q.text)}</b>
            <span class="q-bar"><i style="width:${Math.round((q.value / q.goal) * 100)}%"></i></span></span>
          <span class="q-xp">+${q.xp} XP</span>
          ${q.done ? '' : q.id === 'hearts' ? `<button class="q-go" data-heart title="Kalp gönder" aria-label="Kalp gönder">${icon('heart')}</button>` : `<a class="q-go" href="${QUEST_LINK[q.id]}" title="Göreve git" aria-label="Göreve git">${icon('arrow')}</a>`}
        </li>`).join('')}
      </ul>
      <p class="q-foot">${doneQuests === g.quests.length ? 'Bugünün bütün görevleri tamam! Yarın yenileri gelecek.' : 'Görevler her gün yenilenir; ikiniz de aynı görevleri görüyorsunuz.'}</p>
    </section>

    <section class="card trophies">
      <div class="card-head"><h3 class="card-title">${icon('trophy')} Başarımlar</h3><a href="#basarimlar" class="more">${unlocked.length} / ${g.ach.length} ${icon('arrow')}</a></div>
      <div class="medals">${unlocked.slice(-6).reverse().map((a) => `<span class="medal" title="${esc(a.title)}: ${esc(a.desc)}">${a.emoji}</span>`).join('') || '<p class="muted small">İlk rozet ilk eklediğiniz şeyle gelecek.</p>'}</div>
      ${nextAch ? `<div class="next-ach"><small>Sıradaki rozet</small><b>${nextAch.emoji} ${esc(nextAch.title)}</b><span class="muted small">${esc(nextAch.desc)}</span>
        <span class="q-bar"><i style="width:${Math.round((nextAch.progress[0] / nextAch.progress[1]) * 100)}%"></i></span><small class="muted">${nextAch.progress[0]} / ${nextAch.progress[1]}</small></div>` : ''}
    </section>
  </div>`;

  for (const b of view.querySelectorAll('[data-count]')) countUp(b, Number(b.dataset.count));

  // Karakterler: dokununca zıplar ve kalp gönderir
  const w = view.querySelector('#w-duo');
  w.onclick = (e) => {
    const chr = e.target.closest('.chr');
    for (const c of w.querySelectorAll('.chr')) c.classList.remove('jump');
    void w.offsetWidth;
    (chr ? [chr] : [...w.querySelectorAll('.chr')]).forEach((c) => c.classList.add('jump'));
    app.sendHeart(e);
  };
  const hb = view.querySelector('[data-heart]');
  if (hb) hb.onclick = (e) => app.sendHeart(e);

  // Sıradaki macera: karta dokun → detay, tik → bitti
  for (const a of view.querySelectorAll('.adv[data-id]')) {
    const kind = a.dataset.kind;
    const item = (kind === 'movies' ? movies : games).find((x) => x.id === a.dataset.id);
    a.onclick = (e) => {
      const done = e.target.closest('[data-done]');
      if (done) {
        const r = done.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, { count: 12, chars: ['★', '♥', '✦'] });
        a.classList.add('completed');
        setTimeout(() => setStatus(kind, item, KINDS[kind].doneStatus), 450);
        return;
      }
      openItemCard(kind, item);
    };
    a.onkeydown = (e) => { if (e.key === 'Enter' && e.target === a) openItemCard(kind, item); };
  }

  // Anılar: ışık kutusunda aç
  const lb = recent.map((r) => ({ imageId: r.image, title: r.cap, meta: r.date ? fmtDate(r.date) : '' }));
  for (const p of view.querySelectorAll('.pola[data-i]')) p.onclick = () => openLightbox(lb, Number(p.dataset.i));

  // Öneri zarı
  view.querySelector('#roll').onclick = (e) => {
    const btn = e.currentTarget;
    const body = view.querySelector('#sg-body');
    btn.disabled = true;
    body.classList.remove('landed');
    body.classList.add('rolling');
    let n = 0;
    const tick = setInterval(() => {
      const s = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
      body.innerHTML = `<span class="sg-mode">${esc(s.modeLabel)} · ${esc(s.cat)}</span><p class="sg-text">${esc(s.t)}</p>`;
      if (++n > 9) {
        clearInterval(tick);
        suggestion = s;
        body.classList.remove('rolling');
        body.classList.add('landed');
        btn.disabled = false;
        btn.innerHTML = `${icon('shuffle')} Başka öneri`;
        const r = body.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + 20, { count: 8, chars: ['✦', '★'] });
        bump('draws').then(() => app.syncGame?.());
      }
    }, 70);
  };

  // Özel günler
  view.querySelector('#add-day').onclick = () => dayForm();
  for (const li of view.querySelectorAll('[data-day]')) {
    li.onclick = async () => dayForm((await specialDays()).list.find((x) => x.id === li.dataset.day));
    li.onkeydown = (e) => { if (e.key === 'Enter') li.onclick(); };
  }
}

function countUp(el, to) {
  if (!to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 700);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  el.textContent = '0';
  requestAnimationFrame(step);
}

const DAY_ICONS = [['cake', 'Pasta'], ['heart', 'Kalp'], ['ring', 'Yüzük'], ['star', 'Yıldız'], ['game', 'Oyun'], ['film', 'Film'], ['calendar', 'Takvim']];

function dayForm(item) {
  openModal({
    title: item ? 'Özel günü düzenle' : 'Özel gün ekle',
    body: `<div class="form-grid">
      ${field('Adı', input('name', item?.name || '', `required placeholder="Elif'in doğum günü"`), 'full')}
      ${field('Tarih', input('date', item?.date || '', 'type="date" required'))}
      ${field('Simge', select('icon', DAY_ICONS, item?.icon || 'cake'))}
      <label class="check-field full"><input type="checkbox" name="yearly" ${(item?.yearly ?? true) ? 'checked' : ''}> Her yıl tekrar etsin</label>
    </div>`,
    onSubmit: async (fd) => {
      const name = fd.get('name').trim(), date = fd.get('date');
      if (!name || !date) { toast('Ad ve tarih gerekli'); return false; }
      const rec = await specialDays();
      const x = item || { id: Date.now().toString(36) };
      Object.assign(x, { name, date, icon: fd.get('icon'), yearly: !!fd.get('yearly'), custom: true });
      rec.list = [...rec.list.filter((d) => d.id !== x.id), x];
      await db.put('meta', rec);
      await app.refresh();
      toast(`${name} takvime eklendi`);
    },
    onDelete: item ? async () => {
      const rec = await specialDays();
      rec.list = rec.list.filter((d) => d.id !== item.id);
      await db.put('meta', rec);
      await app.refresh();
    } : null,
  });
}

export { tape };
