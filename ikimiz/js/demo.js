// Örnek veriler: odayı dolu haliyle görmek için. Görseller tarayıcıda çiziliyor.
import { db, saveImage, clearAll, bump } from './db.js';
import { dateFromTs, today } from './ui.js';

const ago = (n) => dateFromTs(Date.now() - n * 864e5);
const after = (n) => dateFromTs(Date.now() + n * 864e5);

function pic(w, h, c1, c2, kind = 'photo') {
  return new Promise((res) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(w * 0.7, h * 0.33, h * 0.11, 0, 7); g.fill();
    g.fillStyle = kind === 'game' ? 'rgba(40,20,60,.55)' : 'rgba(50,35,30,.45)';
    g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += w / 8) g.lineTo(x, h * (0.62 + Math.sin((x / w) * 9 + c1.length) * 0.1)); g.lineTo(w, h); g.fill();
    if (kind === 'game') { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(w * 0.05, h * 0.06, w * 0.22, h * 0.04); g.fillStyle = '#7bed9f'; g.fillRect(w * 0.05, h * 0.06, w * 0.15, h * 0.04); }
    g.fillStyle = 'rgba(20,10,10,.7)'; g.beginPath(); g.arc(w * 0.42, h * 0.74, h * 0.05, 0, 7); g.arc(w * 0.5, h * 0.74, h * 0.05, 0, 7); g.fill();
    c.toBlob(res, 'image/jpeg', 0.82);
  });
}
const img = async (...a) => saveImage(await pic(...a));

export async function loadDemo() {
  await clearAll();
  const R = (f, e) => ({ faruk: f, elif: e });

  const movies = [
    ['La La Land', 'film', 'Müzikal', '2016', 'watched', R(9, 10), ['#f7797d', '#4b1248']],
    ['Before Sunrise', 'film', 'Romantik', '1995', 'watched', R(8, 9)],
    ['Arcane', 'dizi', 'Animasyon', '2021', 'watched', R(10, 9), ['#00c9ff', '#3a1c71']],
    ['Kara Şövalye', 'film', 'Aksiyon', '2008', 'watched', R(10, 6)],
    ['Ruhların Kaçışı', 'film', 'Anime', '2001', 'watched', R(9, null)],
    ['Interstellar', 'film', 'Bilim kurgu', '2014', 'list', {}, ['#f5af19', '#1a1a2e']],
    ['Normal People', 'dizi', 'Dram', '2020', 'list', {}],
    ['Amélie', 'film', 'Romantik komedi', '2001', 'list', {}, ['#56ab2f', '#a8323e']],
    ['Ratatouille', 'film', 'Animasyon', '2007', 'list', {}],
    ['Hababam Sınıfı', 'film', 'Komedi', '1975', 'list', {}],
    ['Dark', 'dizi', 'Bilim kurgu', '2017', 'list', {}],
  ];
  let i = 0;
  for (const [title, kind, genre, year, status, ratings, colors] of movies)
    await db.put('movies', { title, kind, genre, year, status, ratings, watchedAt: status === 'watched' ? ago(4 - (i++ % 4)) : '', suggestedBy: ['faruk', 'elif', 'both'][i % 3], cover: colors ? await img(400, 600, ...colors) : '' });

  const games = [
    ['It Takes Two', 'PlayStation', 'Co-op', 'done', R(10, 9), '16', ['#ff9a8b', '#6a4c93']],
    ['Overcooked! 2', 'Nintendo Switch', 'Parti', 'done', R(7, 8), '11'],
    ['Stardew Valley', 'PC', 'Simülasyon', 'playing', {}, '42', ['#a8e063', '#2f6b3a']],
    ['Split Fiction', 'PC', 'Co-op', 'list', {}, '', ['#4facfe', '#2b2e83']],
    ['Unravel Two', 'Xbox', 'Bulmaca', 'list', {}, ''],
    ['Minecraft', 'PC', 'Hayatta kalma', 'list', {}, ''],
    ['Portal 2', 'PC', 'Bulmaca', 'list', {}, ''],
  ];
  for (const [title, platform, genre, status, ratings, hours, colors] of games)
    await db.put('games', { title, platform, genre, status, ratings, hours, startedAt: status !== 'list' ? ago(4) : '', finishedAt: status === 'done' ? ago(1) : '', cover: colors ? await img(800, 450, ...colors, 'game') : '' });

  const books = [
    ['Küçük Prens', 'Antoine de Saint-Exupéry', 'Klasik', 'done', R(9, 10)],
    ['Kürk Mantolu Madonna', 'Sabahattin Ali', 'Roman', 'reading', {}],
    ['Dune', 'Frank Herbert', 'Bilim kurgu', 'list', {}],
    ['Simyacı', 'Paulo Coelho', 'Roman', 'list', {}],
    ['Hobbit', 'J. R. R. Tolkien', 'Fantastik', 'list', {}],
  ];
  for (const [title, author, genre, status, ratings] of books)
    await db.put('books', { title, author, genre, status, ratings, finishedAt: status === 'done' ? ago(2) : '' });

  const photos = [
    ['Kadıköy', 4, 'İlk günümüz ☕ Üç saat sohbet ettik.', '#fbd786', '#f7797d', 'faruk'],
    ['Moda Sahili', 3, 'Gün batımı yürüyüşü', '#ffd89b', '#19547b', 'elif'],
    ['Karaköy', 2, 'Pasta! 🍰', '#ff758c', '#7a2848', 'elif'],
    ['Bebek', 1, 'Simit ve martılar', '#e0eafc', '#5d7fa3', 'faruk'],
    ['Evde', 0, 'Film gecesi battaniyesi', '#f3904f', '#3b4371', 'elif'],
  ];
  i = 0;
  for (const [place, d, note, a, b, by] of photos)
    await db.put('photos', { place, date: ago(d), note, by, x: 4 + (i % 3) * 30 + Math.random() * 6, y: 6 + Math.floor(i / 3) * 40 + Math.random() * 8, rot: Math.round(Math.random() * 16 - 8), z: ++i, image: await img(600, 600, a, b) });

  const shots = [
    ['Fil sahnesi…', 'It Takes Two', 'Özür dileriz Cutie 😭', ['komik', 'epik'], '#ff9a8b', '#6a4c93'],
    ['Final!', 'It Takes Two', 'İkimiz de ağladık', ['zafer', 'ilk kez'], '#fda085', '#2c3e50'],
    ['Çiftliğin ilk günü', 'Stardew Valley', 'Adını "Fareli Köy" koyduk', ['tatlı', 'manzara'], '#f7b733', '#4a6741'],
    ['Tavuk kümesin üstünde', 'Stardew Valley', 'Nasıl çıktı bilmiyoruz', ['bug', 'komik'], '#c6ffdd', '#3a7b5a'],
    ['Mutfak yangını', 'Overcooked! 2', 'Bir daha asla soğan doğramıyorum', ['yenilgi', 'komik'], '#f85032', '#6d0019'],
  ];
  i = 0;
  for (const [title, game, note, tags, a, b] of shots)
    await db.put('shots', { title, game, note, tags, date: ago(i++ % 4), by: i % 2 ? 'faruk' : 'elif', image: await img(960, 540, a, b, 'game') });

  await db.put('journal', { date: ago(4), by: 'faruk', title: 'Her şeyin başladığı gün', mood: '🥰', text: 'Bugün Elif\'le ilk kez "biz" dedik. Bu defteri ileride okuyunca gülümseyelim diye yazıyorum.' });
  await db.put('journal', { date: ago(2), by: 'elif', title: 'Overcooked kavgası', mood: '😂', text: 'Faruk soğanları yine yere düşürdü. Yine de en iyi takım arkadaşım.' });
  await db.put('journal', { date: ago(0), by: 'faruk', title: 'Pazar planı', mood: '☀️', text: 'Kahvaltı, sonra sahil, akşam Interstellar. Elif mendil getirecek.' });

  await db.put('letters', { from: 'elif', to: 'faruk', text: 'Bugün seni düşündüm ve sebepsizce gülümsedim. Bu not ona kanıt 💛', paper: '#ffe4ec', sticker: '🌷' });
  await db.put('letters', { from: 'faruk', to: 'elif', text: 'Çantana bakmadan önce bunu oku: akşam sürpriz var 🎁', paper: '#e4f1ff', sticker: '⭐' });
  await db.put('letters', { from: 'faruk', to: 'elif', text: 'Kahveni ben yapacağım, itiraz yok ☕', paper: '#fff7e8', sticker: '☕', readAt: new Date().toISOString() });

  await db.put('capsules', { from: 'elif', to: 'both', title: 'İlk yıldönümümüze', text: 'Bir yıl önce bugün başladık. Şu an neredeyiz? Umarım hâlâ birbirimize gülüyoruz.', openAt: '2027-12-12' });
  await db.put('capsules', { from: 'faruk', to: 'elif', title: 'Açılmayı bekleyen not', text: 'Bunu açtıysan sabırsızlığın kazandı. Seni seviyorum 🙂', openAt: today() });

  const todos = [
    ['yer', 'Kapadokya\'da balon turu'], ['yer', 'Viyana (Before Sunrise turu!)'], ['yer', 'Bozcaada', true],
    ['yemek', 'Gaziantep\'te katmer'], ['yemek', 'Evde sushi yapmak'], ['yemek', 'Karaköy\'de baklava', true],
    ['aktivite', 'Seramik atölyesi'], ['aktivite', 'Gün doğumunu izlemek'], ['aktivite', 'Birlikte yapboz', true],
    ['hedef', '2027\'de 50 film izlemek'], ['hedef', 'Birlikte 3 şehir gezmek'], ['hedef', '10 kitap okumak'],
  ];
  for (const [cat, text, done] of todos) await db.put('todos', { cat, text, by: 'both', done: !!done, doneAt: done ? ago(1) : '' });

  const words = [
    ['Pıtırcık', 'lakap', 'Faruk\'un Elif\'e taktığı isim.', 'Günaydın pıtırcık!', 'faruk'],
    ['Ayıcık', 'lakap', 'Elif\'in Faruk\'a taktığı isim.', '', 'elif'],
    ['Soğan krizi', 'şaka', 'Overcooked\'ta yaşanan büyük felaket.', 'Yine soğan krizi çıkarma!', 'elif'],
    ['Mırnav', 'kelime', 'Hem "tamam" hem "seni seviyorum" demek.', '— Kahve? — Mırnav.', 'faruk'],
    ['Bir bölüm daha', 'söz', 'Asla bir bölümle bitmeyen söz.', '', 'elif'],
  ];
  for (const [word, type, meaning, example, coinedBy] of words) await db.put('words', { word, type, meaning, example, coinedBy, date: ago(2) });

  await bump('spins', 3);
  await bump('draws', 5);
}
