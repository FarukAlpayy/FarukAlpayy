import { app, $, hydrateImages, esc, toast, avatar, today } from './ui.js';
import { restoreSession, session, login, hasPassword, setPassword, checkPassword } from './auth.js';
import { PEOPLE, person } from './config.js';
import { openSettings } from './settings.js';
import { SECTIONS, GROUPS } from './sections.js';
import { logout } from './auth.js';
import { db, bump } from './db.js';
import { icon } from './icons.js';
import { heroScene, campfire, pixelHeart, burst, confetti, duo } from './art.js';
import { gameState, nextAchievements } from './game.js';
import { renderHome } from './views/home.js';
import { renderPhotos } from './views/photos.js';
import { renderShots } from './views/shots.js';
import { renderMovies } from './views/movies.js';
import { renderGames } from './views/games.js';
import { renderBooks } from './views/books.js';
import { renderWheel } from './views/wheel.js';
import { renderToday } from './views/today.js';
import { renderTodos } from './views/todos.js';
import { renderJournal } from './views/journal.js';
import { renderLetters } from './views/letters.js';
import { renderCapsule } from './views/capsule.js';
import { renderWords } from './views/words.js';
import { renderAchievements, checkNew, onUnlock } from './views/achievements.js';
import { renderRatings } from './views/ratings.js';

const VIEWS = {
  fotograflar: renderPhotos, anilar: renderShots, filmler: renderMovies, oyunlar: renderGames, kitaplar: renderBooks,
  cark: renderWheel, bugun: renderToday, yapilacaklar: renderTodos, defter: renderJournal, notlar: renderLetters,
  kapsul: renderCapsule, sozluk: renderWords, basarimlar: renderAchievements, puanlar: renderRatings,
};

const route = () => location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
let rendering = Promise.resolve();

let shown = null;
async function doRender() {
  const key = route();
  const view = $('#view');
  const fresh = shown !== key;
  shown = key;
  const sec = SECTIONS.find((x) => x[0] === key);
  document.title = sec ? `${sec[2]} · Faruk & Elif` : 'Faruk & Elif ♥';
  view.dataset.page = VIEWS[key] ? key : 'kapak';
  document.body.dataset.page = view.dataset.page;
  $('#hero-sub').innerHTML = sec ? `${icon(sec[4])} ${esc(sec[3])}` : 'İki kişilik küçük bir evren';
  view.style.setProperty('--tab', sec ? sec[1] : '#f5a3b5');
  await (VIEWS[key] || renderHome)(view);
  if (sec) {
    const h = view.querySelector('.hand-title');
    if (h) {
      h.insertAdjacentHTML('beforebegin', `<span class="sec-badge" style="--c:${sec[1]}">${icon(sec[4])}</span>`);
      if (key !== 'basarimlar') h.insertAdjacentHTML('afterend', `<a class="xp-hint ach-hint" href="#basarimlar" data-ach-hint="${key}" hidden></a>`);
      fillHint();
    }
  }
  hydrateImages(view);
  if (fresh) {
    scrollTo(0, 0);
    view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  }
  for (const a of document.querySelectorAll('#menu a')) a.classList.toggle('active', a.dataset.k === (VIEWS[key] ? key : ''));
  closeDrawer();
}
const render = () => (rendering = rendering.then(doRender, doRender));

app.refresh = async () => {
  const y = scrollY;
  await render();
  scrollTo(0, y);
  await checkNew().catch(() => {});
  syncGame().catch(console.error);
};

// ---- Başarımlar ve bildirimler ----
async function syncGame() {
  const g = await gameState();
  const got = g.unlocked.length, total = g.ach.length;
  const next = nextAchievements(g.ach)[0];
  $('#level').innerHTML = `
    <a class="lv-top" href="#basarimlar"><span class="lv-badge">${icon('trophy')}</span><span><small>Başarımlarımız</small><b>${got} / ${total} rozet</b></span></a>
    <div class="xp-bar"><i style="width:${Math.round((got / total) * 100)}%"></i></div>
    <div class="lv-foot"><span>${next ? `Sıradaki: ${esc(next.title)} ${next.progress[0]}/${next.progress[1]}` : 'Hepsi açıldı!'}</span><span class="lv-hearts" title="Gönderilen kalpler">${icon('heart')} ${g.hearts}</span></div>`;
  app.game = g;
  fillHint();
  await syncBell();
  return g;
}
app.syncGame = async () => { await checkNew().catch(() => {}); return syncGame(); };

/** Bölüm başlığının altındaki "sıradaki rozet" etiketi. */
function fillHint() {
  const el = document.querySelector('[data-ach-hint]');
  if (!el || !app.game) return;
  const next = nextAchievements(app.game.ach, { route: el.dataset.achHint })[0];
  el.hidden = !next;
  if (next) el.innerHTML = `${icon('trophy')} Sıradaki rozet: <b>${esc(next.title)}</b> ${next.progress[0]}/${next.progress[1]}`;
}

/** Yeni rozet açılınca kutlama kartı. */
onUnlock((fresh) => {
  confetti();
  const d = document.createElement('div');
  d.className = 'levelup';
  d.innerHTML = `<div class="levelup-card"><span class="lu-medal">${fresh[0].emoji}</span><small>Yeni başarım açıldı!</small><b>${esc(fresh[0].title)}</b><p>${esc(fresh[0].desc)}</p>
    ${fresh.length > 1 ? `<small class="lu-more">+${fresh.length - 1} rozet daha: ${fresh.slice(1).map((a) => esc(a.title)).join(', ')}</small>` : ''}
    <button class="btn primary">Harika ♥</button></div>`;
  document.body.append(d);
  const close = () => d.remove();
  d.onclick = close;
  setTimeout(close, 6000);
});

async function syncBell() {
  const [letters, capsules] = await Promise.all([db.list('letters'), db.list('capsules')]);
  const t = today();
  const unread = letters.filter((l) => l.to === session.user && !l.readAt);
  const ready = capsules.filter((c) => c.openAt <= t && !c.openedAt && (c.to === 'both' || c.to === session.user || c.from === session.user));
  const items = [
    ...unread.map((l) => `<a href="#notlar" class="pop-item">${icon('mail')}<span><b>${esc(person(l.from)?.name)} sana bir not bıraktı</b><small>Açmak için dokun</small></span></a>`),
    ...ready.map((c) => `<a href="#kapsul" class="pop-item">${icon('hourglass')}<span><b>Bir zaman kapsülü açılmaya hazır</b><small>${esc(c.title || 'İsimsiz kapsül')}</small></span></a>`),
  ];
  $('#bell').innerHTML = icon('bell') + (items.length ? `<span class="dot">${items.length}</span>` : '');
  $('#bell-pop').innerHTML = `<h4>Bildirimler</h4>${items.join('') || '<p class="muted small pop-empty">Şimdilik yeni bir şey yok.</p>'}`;
}

// ---- Açılır menüler ----
const POPS = [['#bell', '#bell-pop'], ['#me', '#me-pop']];
const closePops = () => { for (const [, q] of POPS) $(q).hidden = true; };
function setupPops() {
  for (const [b, p] of POPS) {
    $(b).onclick = (e) => {
      e.stopPropagation();
      const open = $(p).hidden;
      closePops();
      if (open && p === '#me-pop') fillMe();
      $(p).hidden = !open;
    };
  }
  document.addEventListener('click', (e) => { if (!e.target.closest('.pop')) closePops(); });
}
function fillMe() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#me-pop').innerHTML = `
    <div class="pop-me">${avatar(session.user, 'lg')}<span><b>${esc(person(session.user).name)}</b><small>Faruk & Elif${app.game ? ` · ${app.game.unlocked.length} rozet` : ''}</small></span></div>
    <button class="pop-item" id="pm-theme">${icon(dark ? 'sun' : 'moon')}<span><b>${dark ? 'Gündüz teması' : 'Gece teması'}</b></span></button>
    <button class="pop-item" id="pm-set">${icon('gear')}<span><b>Ayarlar</b><small>Şifre, yedek, örnek veriler</small></span></button>
    <button class="pop-item" id="pm-out">${icon('logout')}<span><b>Çıkış yap</b></span></button>`;
  $('#pm-theme').onclick = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
    closePops();
  };
  $('#pm-set').onclick = () => { closePops(); openSettings(); };
  $('#pm-out').onclick = () => { logout(); location.hash = ''; location.reload(); };
}

// ---- Kalp gönderme: karakterlere dokununca ----
let heartTimer;
async function sendHeart(e) {
  const x = e?.clientX || innerWidth / 2, y = e?.clientY || 200;
  burst(x, y, { count: 7, chars: ['♥', '♡', '♥'] });
  await bump('hearts');
  clearTimeout(heartTimer);
  heartTimer = setTimeout(() => {
    syncGame().catch(() => {});
    document.dispatchEvent(new CustomEvent('hearts'));
  }, 450);
}
app.sendHeart = sendHeart;

// ---- Giriş ekranı ----
export function renderLogin(chosen = null, error = '') {
  const root = $('#login');
  root.hidden = false;
  document.body.classList.add('logged-out');
  const p = chosen && person(chosen);
  root.innerHTML = `
    <div class="login-card">
      <div class="login-hearts" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<span style="--i:${i}">♥</span>`).join('')}</div>
      <div class="login-duo">${duo()}</div>
      <h1 class="login-title">Faruk <span>&</span> Elif</h1>
      <p class="muted">Kayıt noktamıza hoş geldin. Sen hangimizsin?</p>
      <div class="who">
        ${PEOPLE.map((x) => `<button type="button" class="who-btn ${chosen === x.id ? 'active' : ''}" data-who="${x.id}" style="--c:${x.color}">${avatar(x.id, 'xl')}<b>${esc(x.name)}</b></button>`).join('')}
      </div>
      <form id="login-form" class="login-form" ${p ? '' : 'hidden'}></form>
      <p class="login-note">Şimdilik hesaplar yalnızca bu cihazda tutuluyor. Site Cloudflare'e taşınınca gerçek oturum açmaya geçecek.</p>
    </div>`;
  for (const b of root.querySelectorAll('[data-who]')) b.onclick = () => renderLogin(b.dataset.who);
  if (!p) return;
  const form = $('#login-form');
  hasPassword(p.id).then((has) => {
    form.innerHTML = has
      ? `<label class="field"><span>${esc(p.of)} şifresi</span><input type="password" name="pw" required autocomplete="current-password"></label>
         ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
         <button class="btn primary big">🚪 Kapıyı aç</button>`
      : `<p class="muted small">İlk kez giriyorsun ${esc(p.name)}, kendine bir şifre belirle.</p>
         <label class="field"><span>Yeni şifre</span><input type="password" name="pw" required minlength="4" autocomplete="new-password"></label>
         <label class="field"><span>Şifre tekrar</span><input type="password" name="pw2" required minlength="4" autocomplete="new-password"></label>
         ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
         <button class="btn primary big">🔑 Şifremi belirle ve gir</button>`;
    form.querySelector('input')?.focus();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const pw = form.pw.value;
      if (!has) {
        if (pw.length < 4) return renderLogin(p.id, 'Şifre en az 4 karakter olmalı');
        if (pw !== form.pw2.value) return renderLogin(p.id, 'İki şifre aynı değil');
        await setPassword(p.id, pw);
      } else if (!(await checkPassword(p.id, pw))) {
        return renderLogin(p.id, 'Şifre yanlış 🙈');
      }
      login(p.id);
      enter(true);
    };
  });
}

async function enter(fresh = false) {
  const root = $('#login');
  root.hidden = true;
  root.innerHTML = '';
  document.body.classList.remove('logged-out');
  const p = person(session.user);
  $('#me').innerHTML = `${avatar(p.id)}<span>${esc(p.name)}</span>${icon('down')}`;
  await render();
  await checkNew().catch(() => {});
  await syncGame().catch(console.error);
  if (fresh) toast(`Hoş geldin ${p.name} ♥`);
}

// ---- Sol menü ve sahne ----
function setupShell() {
  $('#logo').innerHTML = `${pixelHeart(38)}<span>Our Save Point <i>♡</i></span>`;
  $('#menu').innerHTML = `<a href="#" data-k="">${icon('home')}<span>Ana Sayfa</span></a>` +
    GROUPS.map(([g, label]) => `<p class="nav-group">${esc(label)}</p>` +
      SECTIONS.filter((x) => x[5] === g).map(([k, c, , long, ic]) => `<a href="#${k}" data-k="${k}" style="--c:${c}">${icon(ic)}<span>${esc(long)}</span></a>`).join('')).join('');
  $('#side-art').innerHTML = campfire();
  $('#hero-scene').innerHTML = heroScene();
  $('#menu-btn').innerHTML = icon('menu');
  $('#menu-btn').onclick = () => document.body.classList.add('drawer-open');
  $('#scrim').onclick = closeDrawer;
  const duo = $('#hero [data-duo]');
  duo.addEventListener('click', (e) => { duo.classList.remove('hop'); void duo.getBBox(); duo.classList.add('hop'); sendHeart(e); });
  duo.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sendHeart(); } });
  $('#side-art').onclick = (e) => sendHeart(e);
  setupPops();
}
function closeDrawer() { document.body.classList.remove('drawer-open'); }

window.addEventListener('hashchange', () => session.user && render());
setupShell();
try {
  if (restoreSession()) await enter();
  else renderLogin();
} catch (err) {
  console.error(err);
  document.body.innerHTML = `<div class="empty" style="margin:2rem"><div class="e-emoji">😕</div>
    <p>Bu tarayıcı verileri saklamaya izin vermiyor (gizli sekme olabilir).<br>Normal bir pencerede açmayı dene.</p></div>`;
}
