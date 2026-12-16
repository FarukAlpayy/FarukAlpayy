// Örnek veriler: siteyi dolu haliyle denemek için. Görseller tarayıcıda çiziliyor.
import { db, saveImage, saveSettings, getSettings, clearAll } from './db.js';

export async function loadDemo() {
  const old = await getSettings();
  await clearAll();
  const pic = (w, h, c1, c2, kind) => new Promise((res) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(w * .7, h * .35, h * .12, 0, 7); g.fill();
    g.fillStyle = kind === 'game' ? 'rgba(40,20,60,.55)' : 'rgba(50,35,30,.5)';
    g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += w / 8) g.lineTo(x, h * (.6 + Math.sin(x / w * 9 + c1.length) * .12)); g.lineTo(w, h); g.fill();
    g.fillStyle = 'rgba(20,10,10,.7)'; g.beginPath(); g.arc(w * .42, h * .72, h * .05, 0, 7); g.arc(w * .5, h * .72, h * .05, 0, 7); g.fill();
    c.toBlob(res, 'image/jpeg', .85);
  });
  await saveSettings({ name1: old.name1 || 'Faruk', name2: old.name2 || 'Sevgilim', startDate: old.startDate || '2023-03-14' });
  const g = async (o) => db.put('games', o);
  const it2 = await g({ title: 'It Takes Two', platform: 'PlayStation', genre: 'Co-op', status: 'done', startedAt: '2024-01-05', finishedAt: '2024-02-11', rating1: '10', rating2: '9', hours: '16', suggestedBy: '2', note: 'Fil sahnesini hâlâ konuşuyoruz 🐘', cover: await saveImage(await pic(800, 450, '#ff9a8b', '#6a4c93', 'game')) });
  const sv = await g({ title: 'Stardew Valley', platform: 'PC', genre: 'Simülasyon', status: 'playing', startedAt: '2025-11-20', hours: '42', suggestedBy: '1', cover: await saveImage(await pic(800, 450, '#a8e063', '#2f6b3a', 'game')) });
  await g({ title: 'Overcooked! 2', platform: 'Nintendo Switch', genre: 'Parti', status: 'done', finishedAt: '2025-06-02', rating1: '8', rating2: '7', hours: '11', suggestedBy: 'both' });
  await g({ title: 'Split Fiction', platform: 'PC', genre: 'Co-op', status: 'plan', suggestedBy: '2', cover: await saveImage(await pic(800, 450, '#4facfe', '#2b2e83', 'game')) });
  await g({ title: 'Unravel Two', platform: 'Xbox', genre: 'Bulmaca', status: 'plan', suggestedBy: '1' });
  await g({ title: 'Minecraft', platform: 'PC', genre: 'Hayatta kalma', status: 'playing', startedAt: '2025-12-01', suggestedBy: 'both' });
  const m = async (o) => db.put('movies', o);
  await m({ title: 'La La Land', kind: 'film', genre: 'Müzikal', year: '2016', status: 'watched', watchedAt: '2024-02-14', rating1: '9', rating2: '10', poster: await saveImage(await pic(400, 600, '#f7797d', '#4b1248')) });
  await m({ title: 'Before Sunrise', kind: 'film', genre: 'Romantik', year: '1995', status: 'watched', watchedAt: '2023-12-16', rating1: '8', rating2: '9', note: 'Viyana’ya gitmeliyiz!' });
  await m({ title: 'Arcane', kind: 'dizi', genre: 'Animasyon', year: '2021', status: 'watched', watchedAt: '2025-01-20', rating1: '10', rating2: '9', poster: await saveImage(await pic(400, 600, '#00c9ff', '#3a1c71')) });
  await m({ title: 'Interstellar', kind: 'film', genre: 'Bilim kurgu', year: '2014', status: 'watchlist', where: 'Netflix', suggestedBy: '1', poster: await saveImage(await pic(400, 600, '#f5af19', '#1a1a2e')) });
  await m({ title: 'Normal People', kind: 'dizi', genre: 'Dram', year: '2020', status: 'watchlist', where: 'MUBI', suggestedBy: '2' });
  await m({ title: 'Amélie', kind: 'film', genre: 'Romantik komedi', year: '2001', status: 'watchlist', suggestedBy: '2', poster: await saveImage(await pic(400, 600, '#56ab2f', '#a8323e')) });
  await m({ title: 'Ratatouille', kind: 'film', genre: 'Animasyon', year: '2007', status: 'watchlist', where: 'Disney+' });
  const photos = [
    ['Kapadokya Tatili', 'Göreme', '2024-09-12', 'Balonlar havalanırken ☁️', '#fbd786', '#f7797d'],
    ['Kapadokya Tatili', 'Göreme', '2024-09-12', '', '#ffd89b', '#19547b'],
    ['Kapadokya Tatili', 'Uçhisar', '2024-09-13', 'Peri bacaları', '#f3904f', '#3b4371'],
    ['', 'Moda Sahili', '2025-12-16', 'İlk kar yürüyüşü ❄️', '#e0eafc', '#5d7fa3'],
    ['Yıldönümü', 'Karaköy', '2025-03-14', '2. yılımız 💕', '#ff758c', '#7a2848'],
    ['Yıldönümü', 'Karaköy', '2025-03-14', 'Pasta!', '#f6d365', '#c0392b'],
    ['', 'Kadıköy', '2025-11-02', 'Pazar kahvaltısı', '#fceabb', '#a1683a'],
  ];
  for (const [album, place, date, caption, a, b] of photos)
    await db.put('photos', { album, place, date, caption, image: await saveImage(await pic(700, 700, a, b)) });
  const shots = [
    [it2.id, '2024-01-20', 'Fil sahnesi… özür dileriz Cutie 😭', ['komik', 'epik'], '#ff9a8b', '#6a4c93'],
    [it2.id, '2024-02-11', 'Final! İkimiz de ağladık', ['zafer', 'ilk kez'], '#fda085', '#2c3e50'],
    [sv.id, '2025-12-10', 'Çiftliğimizin ilk sonbaharı 🍂', ['manzara', 'tatlı'], '#f7b733', '#4a6741'],
    [sv.id, '2025-12-14', 'Tavuk kümesin üstüne çıktı', ['bug', 'komik'], '#c6ffdd', '#3a7b5a'],
  ];
  for (const [gameId, date, caption, tags, a, b] of shots)
    await db.put('shots', { gameId, date, caption, tags, image: await saveImage(await pic(960, 540, a, b, 'game')) });
  await db.put('moments', { title: 'İlk buluşmamız', date: '2023-03-14', emoji: '☕', note: 'Moda’da bir kafe, üç saat sohbet.' });
  await db.put('moments', { title: 'Birlikte ilk tatil', date: '2024-09-11', emoji: '✈️' });
}
