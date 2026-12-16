// Oyunlaştırma: ortak XP, seviye, günlük görevler, kalpler ve özel günler.
// Her şey mevcut verilerden hesaplanıyor; ayrıca saklanan tek şey tamamlanan görevler ve özel günler.
import { db, stats } from './db.js';
import { today, dateFromTs, hash, me, daysTogether, daysBetween, parseDate } from './ui.js';
import { PEOPLE, COUPLE } from './config.js';
import { evaluate } from './views/achievements.js';

export const LEVEL_TITLES = [
  'Yeni Oyuncular', 'Takım Arkadaşları', 'Co-op Ortakları', 'Görev Avcıları', 'Macera Çifti',
  'Kayıt Noktası Ustaları', 'Efsane İkili', 'Yıldız Haritacıları', 'Sonsuz Co-op',
];

/** XP'den seviye: her seviye bir öncekinden 60 XP daha fazla ister. */
export function levelFromXp(xp) {
  let level = 1, need = 120, into = xp;
  while (into >= need) { into -= need; level++; need = 120 + (level - 1) * 60; }
  return { level, into, need, title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)] };
}

const madeToday = (iso) => !!iso && dateFromTs(Date.parse(iso)) === today();

// [id, ikon, metin, XP, (veri) => [şu an, hedef]]
export const QUESTS = [
  ['photo', 'image', 'Albüme bir fotoğraf ekleyin', 40, (d) => [d.photos.filter((x) => madeToday(x.createdAt)).length, 1]],
  ['letter', 'mail', 'Birbirinize küçük bir not bırakın', 40, (d) => [d.letters.filter((x) => madeToday(x.createdAt)).length, 1]],
  ['journal', 'story', 'Hikâyemize bugünü yazın', 40, (d) => [d.journal.filter((x) => madeToday(x.createdAt)).length, 1]],
  ['spin', 'wheel', 'Seçim çarkını bir kez çevirin', 25, (d) => [d.day.spins || 0, 1]],
  ['draw', 'dice', '"Bugün ne yapsak?" önerisi çekin', 25, (d) => [d.day.draws || 0, 1]],
  ['hearts', 'heart', 'Birbirinize 10 kalp gönderin', 30, (d) => [d.day.hearts || 0, 10]],
  ['todo', 'check', 'Listeden bir şeyi tamamlayın', 50, (d) => [d.todos.filter((t) => t.done && t.doneAt === today()).length, 1]],
  ['word', 'dict', 'Sözlüğe yeni bir kelime ekleyin', 30, (d) => [d.words.filter((x) => madeToday(x.createdAt)).length, 1]],
  ['shot', 'shot', 'Bir oyun anısı kaydedin', 35, (d) => [d.shots.filter((x) => madeToday(x.createdAt)).length, 1]],
  ['rate', 'star', 'Bir film, oyun ya da kitaba puan verin', 25,
    (d) => [[...d.movies, ...d.games, ...d.books].filter((i) => i.ratings?.[me()] && madeToday(i.updatedAt)).length, 1]],
  ['add', 'plus', 'Listeye yeni bir film ya da oyun ekleyin', 25, (d) => [[...d.movies, ...d.games].filter((x) => madeToday(x.createdAt)).length, 1]],
];

/** Günün 3 görevi: tarihe göre seçiliyor, ikimiz de aynı görevleri görüyoruz. */
export function questsFor(date) {
  const pool = [...QUESTS];
  const out = [];
  for (let i = 0; out.length < 3; i++) out.push(pool.splice(hash(date + ':' + i) % pool.length, 1)[0]);
  return out;
}

const STORES = ['games', 'movies', 'books', 'photos', 'shots', 'journal', 'letters', 'capsules', 'todos', 'words'];

/** Tüm oyun durumu: XP dökümü, seviye, günün görevleri, seri. */
export async function gameState() {
  const d = Object.fromEntries(await Promise.all(STORES.map(async (s) => [s, await db.list(s)])));
  const s = await stats();
  d.day = s.day?.date === today() ? s.day : {};
  const ach = await evaluate();

  // Görevler: tamamlananları kaydet, puanları kalıcı olsun
  const t = today();
  const rec = (await db.get('meta', 'quests')) || { id: 'quests', done: {} };
  const quests = questsFor(t).map(([id, ic, text, xp, prog]) => {
    const [v, g] = prog(d);
    return { id, icon: ic, text, xp, value: Math.min(v, g), goal: g, done: v >= g };
  });
  const doneIds = quests.filter((q) => q.done).map((q) => q.id);
  const before = rec.done[t] || [];
  if (doneIds.some((id) => !before.includes(id))) {
    rec.done[t] = [...new Set([...before, ...doneIds])];
    await db.put('meta', rec);
  }
  const questXp = Object.entries(rec.done).reduce((a, [date, ids]) =>
    a + ids.reduce((b, id) => b + (QUESTS.find((q) => q[0] === id)?.[3] || 0), 0), 0);

  // Seri: üst üste en az bir görev yapılan günler
  let streak = 0;
  for (let i = 0; ; i++) {
    const day = dateFromTs(Date.now() - i * 864e5);
    if (rec.done[day]?.length) streak++;
    else if (i > 0 || rec.done[day]) break;
    if (i > 400) break;
  }

  const rated = [...d.movies, ...d.games, ...d.books];
  const ratings = rated.reduce((a, i) => a + PEOPLE.filter((p) => i.ratings?.[p.id]).length, 0);
  const parts = [
    ['Birlikte geçen günler', Math.max(0, daysTogether()) * 2],
    ['İzlenen filmler', d.movies.filter((m) => m.status === 'watched').length * 30],
    ['Biten oyunlar', d.games.filter((g) => g.status === 'done').length * 60],
    ['Biten kitaplar', d.books.filter((b) => b.status === 'done').length * 50],
    ['Listeye eklenenler', (d.movies.length + d.games.length + d.books.length) * 5],
    ['Fotoğraflar ve anılar', d.photos.length * 10 + d.shots.length * 8],
    ['Hikâye sayfaları', d.journal.length * 15],
    ['Notlar', d.letters.length * 15],
    ['Zaman kapsülleri', d.capsules.length * 20 + d.capsules.filter((c) => c.openedAt).length * 20],
    ['Yapılanlar', d.todos.filter((x) => x.done).length * 25 + d.todos.length * 3],
    ['Sözlük', d.words.length * 10],
    ['Puanlar', ratings * 5],
    ['Çark ve öneriler', (s.spins || 0) * 3 + (s.draws || 0) * 2],
    ['Kalpler', Math.floor((s.hearts || 0) / 10)],
    ['Başarımlar', ach.filter((a) => a.unlocked).length * 50],
    ['Günlük görevler', questXp],
  ];
  const xp = parts.reduce((a, [, v]) => a + v, 0);
  return { xp, parts, ...levelFromXp(xp), quests, streak, hearts: s.hearts || 0, heartsToday: d.day.hearts || 0, ach, data: d };
}

// ---- Özel günler ----
export async function specialDays() {
  const rec = (await db.get('meta', 'days')) || { id: 'days', list: [] };
  return rec;
}

/** Yaklaşan günler: yıl dönümü, ay dönümü ve eklediğimiz özel günler. */
export async function upcomingDays() {
  const t = today();
  const next = (mmdd) => {
    const y = Number(t.slice(0, 4));
    const a = `${y}-${mmdd}`;
    return a >= t ? a : `${y + 1}-${mmdd}`;
  };
  const start = COUPLE.start;
  const out = [];
  const anniv = next(start.slice(5));
  const years = Number(anniv.slice(0, 4)) - Number(start.slice(0, 4));
  out.push({ id: 'anniv', icon: 'ring', name: years > 0 ? `${years}. yıl dönümümüz` : 'İlk günümüz', date: anniv });
  // Ay dönümü: her ayın başladığımız günü
  const day = start.slice(8);
  let m = `${t.slice(0, 7)}-${day}`;
  if (m < t) { const d = parseDate(t.slice(0, 7) + '-01'); d.setMonth(d.getMonth() + 1); m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${day}`; }
  const months = Math.round(daysBetween(start, m) / 30.44);
  if (m !== anniv && months > 0) out.push({ id: 'month', icon: 'heart', name: `${months}. ay dönümümüz`, date: m });
  const rec = await specialDays();
  for (const x of rec.list) out.push({ ...x, date: x.yearly ? next(x.date.slice(5)) : x.date });
  return out
    .filter((x) => x.date >= t)
    .map((x) => ({ ...x, left: daysBetween(t, x.date) }))
    .sort((a, b) => a.left - b.left);
}
