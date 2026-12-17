// Bugün ne yapalım? Bir iskambil destesi gibi: kart çek, arkasındaki aktiviteyi gör.
import { db, bump } from '../db.js';
import { $, $$, esc, toast, today, me, app } from '../ui.js';
import { ACTIVITIES, MODES } from '../activities.js';
import { confetti } from './wheel.js';
import { icon } from '../icons.js';

const st = { mode: 'all', cat: '', seen: new Set(), current: null };
const CAT_EMOJI = { 'Evde': '🏠', 'Dışarıda': '🌳', 'Mutfakta': '🍳', 'Romantik': '💕', 'Yaratıcı': '🎨', 'Oyun': '🎲', 'Görüntülü': '📹', 'Online oyun': '🕹️', 'Sürpriz': '🎁', 'Sohbet': '💬', 'Kendimiz için': '🌱' };

const pool = () => ACTIVITIES.filter((a) =>
  (st.mode === 'all' || a.mode === st.mode || a.mode === 'ikisi') && (!st.cat || a.cat === st.cat));

export async function renderToday(view) {
  const cats = [...new Set(ACTIVITIES.filter((a) => st.mode === 'all' || a.mode === st.mode || a.mode === 'ikisi').map((a) => a.cat))];
  if (st.cat && !cats.includes(st.cat)) st.cat = '';
  const p = pool();
  const c = st.current;

  view.innerHTML = `
    <div class="today-page">
      <div class="today-side">
        <h1 class="hand-title">Bugün ne yapalım?</h1>
        <p class="muted">Destede <b>${ACTIVITIES.length}</b> aktivite var. Yan yanayken de, uzaktayken de.</p>
        <div class="choice-row small">
          ${[['all', '🎲', 'Fark etmez'], ['yan', '💑', 'Yan yanayız'], ['uzak', '📱', 'Uzaktayız']].map(([k, e, l]) =>
            `<button class="choice ${st.mode === k ? 'active' : ''}" data-mode="${k}">${e}<b>${l}</b></button>`).join('')}
        </div>
        <div class="chips">
          <button class="chip ${!st.cat ? 'active' : ''}" data-cat="">Hepsi</button>
          ${cats.map((k) => `<button class="chip ${st.cat === k ? 'active' : ''}" data-cat="${esc(k)}">${CAT_EMOJI[k] || ''} ${esc(k)}</button>`).join('')}
        </div>
        <p class="muted small">${p.length} kart bu seçime uyuyor</p>
      </div>
      <div class="deck-area">
        <button class="deck" id="draw" aria-label="Kart çek">
          ${[4, 3, 2, 1].map((i) => `<span class="deck-card back" style="--i:${i}"></span>`).join('')}
          <span class="deck-hint">Kart çek</span>
        </button>
        <div class="drawn ${c ? 'show' : ''}" id="drawn">
          ${c ? `<div class="act-card">
            <span class="act-cat">${CAT_EMOJI[c.cat] || '✨'} ${esc(c.cat)}</span>
            <p class="act-text">${esc(c.t)}</p>
            <span class="act-mode">${c.modeLabel}</span>
          </div>
          <div class="actions center">
            <button class="btn ghost" id="again">${icon('shuffle')} Başka kart</button>
            <button class="btn ghost" id="later">${icon('pin')} Yapılacaklara ekle</button>
            <button class="btn primary" id="did">${icon('check')} Bunu yaptık!</button>
          </div>` : '<p class="muted center-text">Desteye dokun, bir kart çek 👆</p>'}
        </div>
      </div>
    </div>`;

  $$('[data-mode]', view).forEach((b) => (b.onclick = () => { st.mode = b.dataset.mode; st.cat = ''; renderToday(view); }));
  $$('[data-cat]', view).forEach((b) => (b.onclick = () => { st.cat = b.dataset.cat; renderToday(view); }));
  const draw = async () => {
    let options = pool().filter((a) => !st.seen.has(a.t));
    if (!options.length) { st.seen.clear(); options = pool(); }
    if (!options.length) return toast('Bu seçimde kart yok');
    st.current = options[Math.floor(Math.random() * options.length)];
    st.seen.add(st.current.t);
    await bump('draws');
    app.syncGame?.();
    await renderToday(view);
    $('.act-card', view)?.classList.add('flip-in');
  };
  $('#draw', view).onclick = draw;
  $('#again', view)?.addEventListener('click', draw);
  const addTodo = async (done) => {
    await db.put('todos', { cat: 'aktivite', text: c.t, by: me(), done, doneAt: done ? today() : '' });
  };
  $('#later', view)?.addEventListener('click', async () => { await addTodo(false); toast('📌 Yapılacaklar listesine eklendi'); });
  $('#did', view)?.addEventListener('click', async () => { await addTodo(true); toast('Yaşasın! ✅ Yaptıklarımıza eklendi'); confetti($('#drawn', view)); });
}
