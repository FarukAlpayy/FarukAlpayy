import { app, $, hydrateImages, esc, toast, avatar, today } from './ui.js';
import { restoreSession, session, login, hasPassword, setPassword, checkPassword } from './auth.js';
import { PEOPLE, person } from './config.js';
import { openSettings } from './settings.js';
import { SECTIONS, GROUPS } from './sections.js';
import { logout } from './auth.js';
import { db, bump } from './db.js';
import { icon } from './icons.js';
import { heroScene, campfire, pixelHeart, burst, confetti, duo } from './art.js';
import { gameState } from './game.js';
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
import { renderAchievements, checkNew } from './views/achievements.js';
import { renderRatings } from './views/ratings.js';

const VIEWS = {
  fotograflar: renderPhotos, anilar: renderShots, filmler: renderMovies, oyunlar: renderGames, kitaplar: renderBooks,
  cark: renderWheel, bugun: renderToday, yapilacaklar: renderTodos, defter: renderJournal, notlar: renderLetters,
  kapsul: renderCapsule, sozluk: renderWords, basarimlar: renderAchievements, puanlar: renderRatings,
};

const route = () => location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
let rendering = Promise.resolve();

const XP_HINT = {
  filmler: 'İzlenen her film +30 XP', oyunlar: 'Biten her oyun +60 XP', kitaplar: 'Biten her kitap +50 XP',
  fotograflar: 'Her fotoğraf +10 XP', anilar: 'Her oyun anısı +8 XP', yapilacaklar: 'Yapılan her şey +25 XP',
  defter: 'Her sayfa +15 XP', notlar: 'Her not +15 XP', kapsul: 'Mühürle +20 XP, aç +20 XP', sozluk: 'Her kelime +10 XP',
  puanlar: 'Verilen her puan +5 XP', cark: 'Her çevirme +3 XP', bugun: 'Çekilen her kart +2 XP', basarimlar: 'Her rozet +50 XP',
};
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
      if (XP_HINT[key]) h.insertAdjacentHTML('afterend', `<span class="xp-hint">${icon('sparkle')} ${XP_HINT[key]}</span>`);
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

// ---- Seviye, XP ve bildirimler ----
let last = null;
async function syncGame(first = false) {
  const g = await gameState();
  const pct = Math.round((g.into / g.need) * 100);
  $('#level').innerHTML = `
    <div class="lv-top"><span class="lv-badge">${g.level}</span><span><small>Seviye ${g.level}</small><b>${esc(g.title)}</b></span></div>
    <div class="xp-bar"><i style="width:${pct}%"></i></div>
    <div class="lv-foot"><span>${g.into} / ${g.need} XP</span><span class="lv-hearts">${icon('heart')} ${g.hearts}</span>${g.streak ? `<span class="lv-streak" title="Üst üste görev yapılan gün">${icon('flame')} ${g.streak}</span>` : ''}</div>`;
  const rec = await db.get('meta', 'xp');
  if (!first && last && g.xp > last.xp) {
    floatXp(g.xp - last.xp);
    if (g.level > last.level) levelUp(g);
  } else if (first && rec && g.level > rec.level) {
    levelUp(g);
  }
  if (!rec || rec.xp !== g.xp || rec.level !== g.level) await db.put('meta', { id: 'xp', xp: g.xp, level: g.level });
  last = { xp: g.xp, level: g.level };
  app.game = g;
  await syncBell();
  return g;
}
app.syncGame = () => syncGame();

function floatXp(n) {
  const lv = $('#level');
  const r = lv.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = 'xp-float';
  el.textContent = `+${n} XP`;
  const visible = r.width > 0 && r.right > 0 && getComputedStyle($('#sidebar')).visibility !== 'hidden' && r.left >= 0;
  el.style.cssText = visible ? `left:${r.left + r.width / 2}px;top:${r.top + 24}px` : 'left:50%;top:90px';
  document.body.append(el);
  lv.classList.remove('pulse'); void lv.offsetWidth; lv.classList.add('pulse');
  setTimeout(() => el.remove(), 1700);
}

function levelUp(g) {
  confetti();
  const d = document.createElement('div');
  d.className = 'levelup';
  d.innerHTML = `<div class="levelup-card">${pixelHeart(54)}<small>Seviye atladınız!</small><span class="lu-num">${g.level}</span><b>${esc(g.title)}</b>
    <button class="btn primary">Devam ♥</button></div>`;
  document.body.append(d);
  const close = () => d.remove();
  d.onclick = close;
  setTimeout(close, 6000);
}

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
    <div class="pop-me">${avatar(session.user, 'lg')}<span><b>${esc(person(session.user).name)}</b><small>Faruk & Elif · ${app.game ? `Seviye ${app.game.level}` : ''}</small></span></div>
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
  await syncGame(true).catch(console.error);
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
