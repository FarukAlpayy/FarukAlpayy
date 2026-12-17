// Başarımlarımız: verilerden otomatik açılan rozetler (ilk oyun, 50. film, 100. anı…).
import { db, stats } from '../db.js';
import { esc, daysTogether, fmtDate, toast, today, avgRating } from '../ui.js';
import { PEOPLE } from '../config.js';

async function context() {
  const names = ['games', 'movies', 'books', 'photos', 'shots', 'journal', 'letters', 'capsules', 'todos', 'words'];
  const d = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await db.list(n)])));
  const s = await stats();
  const rated = [...d.movies, ...d.games, ...d.books];
  const both = rated.filter((i) => PEOPLE.every((p) => i.ratings?.[p.id]));
  return {
    days: daysTogether(),
    gamesAdded: d.games.length,
    gamesDone: d.games.filter((g) => g.status === 'done').length,
    hours: d.games.reduce((a, g) => a + (Number(g.hours) || 0), 0),
    watched: d.movies.filter((m) => m.status === 'watched').length,
    series: d.movies.filter((m) => m.status === 'watched' && m.kind === 'dizi').length,
    booksDone: d.books.filter((b) => b.status === 'done').length,
    photos: d.photos.length,
    memories: d.photos.length + d.shots.length,
    shots: d.shots.length,
    pages: d.journal.length,
    letters: d.letters.length,
    lettersBoth: PEOPLE.every((p) => d.letters.some((l) => l.from === p.id)),
    capsules: d.capsules.length,
    capsulesOpened: d.capsules.filter((c) => c.openedAt).length,
    todosDone: d.todos.filter((t) => t.done).length,
    placesDone: d.todos.filter((t) => t.done && t.cat === 'yer').length,
    foodsDone: d.todos.filter((t) => t.done && t.cat === 'yemek').length,
    goals: d.todos.filter((t) => t.cat === 'hedef'),
    words: d.words.length,
    spins: s.spins || 0,
    draws: s.draws || 0,
    perfectMatch: both.filter((i) => new Set(PEOPLE.map((p) => i.ratings[p.id])).size === 1).length,
    double10: both.filter((i) => PEOPLE.every((p) => Number(i.ratings[p.id]) === 10)).length,
    ratedBoth: both.length,
    bigFight: both.filter((i) => Math.abs(i.ratings[PEOPLE[0].id] - i.ratings[PEOPLE[1].id]) >= 5).length,
    avg: avgRating,
  };
}

// [id, emoji, başlık, açıklama, koşul, ilerleme (değer, hedef)]
const step = (id, emoji, title, desc, key, goal) => [id, emoji, title, desc, (c) => c[key] >= goal, (c) => [Math.min(c[key], goal), goal]];
export const ACHIEVEMENTS = [
  ['day1', '💞', 'Her şey başladı', '12 Aralık 2026: ilk günümüz', (c) => c.days >= 0, (c) => [1, 1]],
  step('week1', '🌱', 'İlk hafta', '7 gündür birlikteyiz', 'days', 7),
  step('month1', '🌸', 'İlk ay', '30 gündür birlikteyiz', 'days', 30),
  step('day100', '💯', '100 gün', '100 gün birlikte', 'days', 100),
  step('month6', '🌻', 'Yarım yıl', '6 ay birlikte', 'days', 182),
  step('year1', '💍', 'İlk yıldönümü', '1 yıl birlikte', 'days', 365),
  step('game1', '🎮', 'İlk oyun', 'Listeye ilk oyunu ekledik', 'gamesAdded', 1),
  step('gameDone1', '🏆', 'İlk zafer', 'İlk oyunu birlikte bitirdik', 'gamesDone', 1),
  step('gameDone10', '👑', 'Oyuncu çift', '10 oyun bitirdik', 'gamesDone', 10),
  step('hours50', '⏱️', 'Maraton', '50 saat birlikte oyun', 'hours', 50),
  step('movie1', '🍿', 'İlk film gecesi', 'İlk filmimizi izledik', 'watched', 1),
  step('movie10', '🎬', 'Sinefil', '10 film/dizi izledik', 'watched', 10),
  step('movie50', '🎞️', '50. film', '50 film/dizi izledik', 'watched', 50),
  step('movie100', '🌟', 'Film arşivi', '100 film/dizi izledik', 'watched', 100),
  step('series5', '📺', 'Dizi bağımlıları', '5 dizi bitirdik', 'series', 5),
  step('book1', '📖', 'İlk kitap', 'İlk kitabı bitirdik', 'booksDone', 1),
  step('book10', '📚', 'Kitap kurtları', '10 kitap bitirdik', 'booksDone', 10),
  step('photo1', '📸', 'İlk kare', 'Panoya ilk fotoğrafı astık', 'photos', 1),
  step('mem50', '🖼️', '50 anı', '50 fotoğraf ve anı biriktirdik', 'memories', 50),
  step('mem100', '🗃️', '100. anı', '100 fotoğraf ve anı biriktirdik', 'memories', 100),
  step('shot25', '🕹️', 'Ekran görüntüsü avcıları', 'Anı kutusunda 25 görsel', 'shots', 25),
  step('page1', '✍️', 'Sevgili günlük', 'Deftere ilk sayfayı yazdık', 'pages', 1),
  step('page30', '📓', 'Defter doluyor', '30 sayfa yazdık', 'pages', 30),
  step('letter1', '💌', 'İlk not', 'Birbirimize ilk notu bıraktık', 'letters', 1),
  ['letterBoth', '💞', 'Mektup arkadaşları', 'İkimiz de birbirimize not bıraktık', (c) => c.lettersBoth, (c) => [c.lettersBoth ? 1 : 0, 1]],
  step('letter25', '📮', 'Posta kutusu taşıyor', '25 not', 'letters', 25),
  step('cap1', '⏳', 'Geleceğe mesaj', 'İlk zaman kapsülünü mühürledik', 'capsules', 1),
  step('capOpen', '🔓', 'Zaman yolcuları', 'Bir zaman kapsülünü açtık', 'capsulesOpened', 1),
  step('todo1', '✅', 'Yaptık!', 'Yapılacaklardan ilkini yaptık', 'todosDone', 1),
  step('todo25', '🗺️', 'Macera çifti', 'Listeden 25 şey yaptık', 'todosDone', 25),
  step('place5', '✈️', 'Gezginler', '5 yer gezdik', 'placesDone', 5),
  step('food5', '🍜', 'Gurmeler', '5 yeni yemek denedik', 'foodsDone', 5),
  ['goals', '🌟', '2027 tamam!', 'Tüm 2027 hedeflerimizi tamamladık', (c) => c.goals.length > 0 && c.goals.every((g) => g.done), (c) => [c.goals.filter((g) => g.done).length, Math.max(1, c.goals.length)]],
  step('word1', '🔤', 'Bizim dil', 'Sözlüğe ilk kelimeyi ekledik', 'words', 1),
  step('word20', '📖', 'Sözlük yazarları', 'Sözlükte 20 madde', 'words', 20),
  step('spin1', '🎡', 'Kader çarkı', 'Çarkı ilk kez çevirdik', 'spins', 1),
  step('draw10', '🃏', 'Fikir avcıları', 'Desteden 10 kart çektik', 'draws', 10),
  step('match1', '🤝', 'Aynı kafa', 'Bir şeye ikimiz de aynı puanı verdik', 'perfectMatch', 1),
  step('ten', '💯', 'Ortak 10/10', 'İkimiz de 10 verdik', 'double10', 1),
  step('fight', '🥊', 'Büyük tartışma', 'Puanlarımız arasında 5+ fark oldu', 'bigFight', 1),
];

const ROUTES = [
  [/^(game|hours)/, 'oyunlar'], [/^(movie|series)/, 'filmler'], [/^book/, 'kitaplar'], [/^(photo|mem)/, 'fotograflar'],
  [/^shot/, 'anilar'], [/^page/, 'defter'], [/^letter/, 'notlar'], [/^cap/, 'kapsul'], [/^(todo|place|food|goals)/, 'yapilacaklar'],
  [/^word/, 'sozluk'], [/^spin/, 'cark'], [/^draw/, 'bugun'], [/^(match|ten|fight)/, 'puanlar'],
];
/** Başarımın ilgili olduğu bölüm (zamana bağlı olanlar için null). */
export const routeOf = (id) => ROUTES.find(([re]) => re.test(id))?.[1] || null;

export async function evaluate() {
  const c = await context();
  return ACHIEVEMENTS.map(([id, emoji, title, desc, ok, prog]) => ({ id, emoji, title, desc, unlocked: !!ok(c), progress: prog(c) }));
}

/** Yeni açılan başarımları bulup duyurur; açılma tarihini saklar. */
let celebrate = null;
/** Yeni rozet kutlamasını uygulama kabuğu sağlar. */
export const onUnlock = (fn) => { celebrate = fn; };

export async function checkNew() {
  const list = await evaluate();
  const rec = (await db.get('meta', 'ach')) || { id: 'ach', at: {} };
  const fresh = list.filter((a) => a.unlocked && !rec.at[a.id]);
  if (!fresh.length) return list;
  for (const a of fresh) rec.at[a.id] = today();
  await db.put('meta', rec);
  // İlk açılışta toplu açılanları kutlamıyoruz; sonrasında yeni açılanları duyur.
  if (fresh.length <= 3 && Object.keys(rec.at).length > fresh.length) celebrate?.(fresh);
  return list;
}

export async function renderAchievements(view) {
  const list = await checkNew();
  const at = ((await db.get('meta', 'ach')) || { at: {} }).at;
  const got = list.filter((a) => a.unlocked).length;
  view.innerHTML = `
    <div class="board-head"><div><h1 class="hand-title">Başarımlarımız</h1>
      <p class="muted"><b>${got}</b> / ${list.length} rozet açıldı</p></div>
      <div class="ach-meter-wrap"><span class="ach-pct">%${Math.round((got / list.length) * 100)} tamamlandı</span><div class="ach-meter"><i style="width:${Math.round((got / list.length) * 100)}%"></i></div></div>
    </div>
    <div class="badges">
      ${list.sort((a, b) => b.unlocked - a.unlocked).map((a) => {
        const [v, g] = a.progress;
        return `<div class="badge ${a.unlocked ? 'on' : ''}">
          <span class="badge-medal">${a.emoji}</span>
          <b>${esc(a.title)}</b><small>${esc(a.desc)}</small>
          ${a.unlocked ? `<span class="badge-date">${at[a.id] ? fmtDate(at[a.id], { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</span>`
            : `<span class="badge-prog"><i style="width:${Math.round((v / g) * 100)}%"></i></span><span class="badge-date">${v} / ${g}</span>`}
        </div>`;
      }).join('')}
    </div>`;
}
