import { app, $, hydrateImages, esc, toast, avatar } from './ui.js';
import { restoreSession, session, login, hasPassword, setPassword, checkPassword } from './auth.js';
import { PEOPLE, person } from './config.js';
import { openSettings } from './settings.js';
import { SECTIONS } from './sections.js';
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

let shown = null;
async function doRender() {
  const key = route();
  const view = $('#view');
  const fresh = shown !== key;
  shown = key;
  const sec = SECTIONS.find((x) => x[0] === key);
  document.title = sec ? `${sec[2]} · Faruk & Elif` : 'Faruk & Elif ♥';
  view.dataset.page = VIEWS[key] ? key : 'kapak';
  view.style.setProperty('--tab', sec ? sec[1] : '#f5a3b5');
  await (VIEWS[key] || renderHome)(view);
  hydrateImages(view);
  if (fresh) {
    scrollTo(0, 0);
    view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  }
  for (const a of document.querySelectorAll('#menu a')) {
    const on = a.dataset.k === (VIEWS[key] ? key : '');
    a.classList.toggle('active', on);
    if (on && fresh) a.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}
const render = () => (rendering = rendering.then(doRender, doRender));

app.refresh = async () => {
  const y = scrollY;
  await render();
  scrollTo(0, y);
  checkNew().catch(() => {});
};

// ---- Tema ----
function setupTheme() {
  const btn = $('#theme-btn');
  const sync = () => (btn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙');
  btn.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
    sync();
  };
  sync();
}

// ---- Giriş ekranı ----
export function renderLogin(chosen = null, error = '') {
  const root = $('#login');
  root.hidden = false;
  document.body.classList.add('logged-out');
  const p = chosen && person(chosen);
  root.innerHTML = `
    <div class="login-card">
      <div class="login-hearts" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<span style="--i:${i}">♥</span>`).join('')}</div>
      <h1 class="login-title">Faruk <span>&</span> Elif</h1>
      <p class="muted">Defterimize hoş geldin. Sen hangimizsin?</p>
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
  $('#me').innerHTML = `${avatar(p.id)}<span>${esc(p.name)}</span>`;
  await render();
  checkNew().catch(() => {});
  if (fresh) toast(`Hoş geldin ${p.name} ♥`);
}

// ---- Defter sekmeleri ----
function setupMenu() {
  $('#menu').innerHTML = `<a href="#" data-k="" style="--c:#fff7ea">Kapak</a>` +
    SECTIONS.map(([k, c, , short]) => `<a href="#${k}" data-k="${k}" style="--c:${c}">${esc(short)}</a>`).join('');
  $('#me').onclick = openSettings;
}

window.addEventListener('hashchange', () => session.user && render());
setupTheme();
setupMenu();
try {
  if (restoreSession()) await enter();
  else renderLogin();
} catch (err) {
  console.error(err);
  document.body.innerHTML = `<div class="empty" style="margin:2rem"><div class="e-emoji">😕</div>
    <p>Bu tarayıcı verileri saklamaya izin vermiyor (gizli sekme olabilir).<br>Normal bir pencerede açmayı dene.</p></div>`;
}
