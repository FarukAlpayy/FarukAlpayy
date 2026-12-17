// Oyunlaştırma: başarımlar, kalpler ve özel günler.
// Her şey mevcut verilerden hesaplanıyor; ayrıca saklanan tek şey özel günler.
import { db, stats } from './db.js';
import { today, dateFromTs, hash, me, daysTogether, daysBetween, parseDate } from './ui.js';
import { PEOPLE, COUPLE } from './config.js';
import { evaluate, routeOf } from './views/achievements.js';

const STORES = ['games', 'movies', 'books', 'photos', 'shots', 'journal', 'letters', 'capsules', 'todos', 'words'];

/** Ortak durum: başarımlar ve kalpler. Hepsi mevcut verilerden hesaplanır. */
export async function gameState() {
  const d = Object.fromEntries(await Promise.all(STORES.map(async (s) => [s, await db.list(s)])));
  const s = await stats();
  d.day = s.day?.date === today() ? s.day : {};
  const ach = await evaluate();
  const unlocked = ach.filter((a) => a.unlocked);
  return { ach, unlocked, hearts: s.hearts || 0, heartsToday: d.day.hearts || 0, data: d };
}

/** Kilitli başarımları açılmaya en yakın olandan sıralar (zamana bağlı olanlar isteğe göre dışarıda). */
export function nextAchievements(ach, { route = null, actionable = false } = {}) {
  return ach
    .filter((a) => !a.unlocked && (!route || routeOf(a.id) === route) && (!actionable || routeOf(a.id)))
    .sort((a, b) => b.progress[0] / b.progress[1] - a.progress[0] / a.progress[1]);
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
