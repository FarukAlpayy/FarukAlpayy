import { getSettings } from './db.js';
import { state, app, $, $$, hydrateImages } from './ui.js';
import { updateBrand, openSettings } from './settings.js';
import { renderHome } from './views/home.js';
import { renderGames } from './views/games.js';
import { renderMovies } from './views/movies.js';
import { renderPhotos } from './views/photos.js';
import { renderShots } from './views/shots.js';
import { renderTimeline } from './views/timeline.js';

const routes = {
  '': renderHome,
  oyunlar: renderGames,
  filmler: renderMovies,
  anilar: renderPhotos,
  'oyun-anlari': renderShots,
  'zaman-tuneli': renderTimeline,
};

async function render() {
  const [key = '', ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const view = $('#view');
  for (const a of $$('#nav a')) a.classList.toggle('active', a.dataset.route === (key || 'home'));
  await (routes[key] || renderHome)(view, params.map(decodeURIComponent));
  hydrateImages(view);
}

app.refresh = async () => {
  const y = scrollY;
  await render();
  scrollTo(0, y);
};

window.addEventListener('hashchange', async () => {
  await render();
  scrollTo(0, 0);
  const view = $('#view');
  view.classList.remove('enter');
  void view.offsetWidth;
  view.classList.add('enter');
});

// Tema
const themeBtn = $('#theme-btn');
const syncThemeIcon = () => (themeBtn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙');
themeBtn.onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch {}
  syncThemeIcon();
};
syncThemeIcon();
$('#settings-btn').onclick = openSettings;

try {
  state.settings = await getSettings();
  updateBrand();
  await render();
} catch (err) {
  console.error(err);
  $('#view').innerHTML = `<div class="empty"><div class="e-emoji">😕</div>
    <p>Bu tarayıcı verileri saklamaya izin vermiyor (gizli sekme olabilir).<br>Normal bir pencerede açmayı dene.</p></div>`;
}
