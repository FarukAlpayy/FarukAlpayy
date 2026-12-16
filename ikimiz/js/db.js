// Veri katmanı. Şimdilik tarayıcının IndexedDB'sinde saklanıyor.
// İleride Cloudflare D1 (veriler) + R2 (görseller) API'sine geçerken
// sadece bu dosyanın içi değişecek; sayfalar aynı fonksiyonları kullanmaya devam edecek.

const DB_NAME = 'ikimiz';
const VERSION = 2;
export const STORES = [
  'settings', 'games', 'movies', 'books', 'photos', 'shots', 'journal', 'letters', 'capsules',
  'todos', 'words', 'meta', 'users', 'images',
];
// Yedek, silme ve örnek veri işlemlerinde hesaplara dokunulmaz.
const DATA_STORES = STORES.filter((s) => s !== 'users');

let dbPromise;
function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function tx(store, mode, fn) {
  const d = await open();
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error);
  });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const db = {
  list: (store) => tx(store, 'readonly', (s) => s.getAll()),
  get: (store, id) => tx(store, 'readonly', (s) => s.get(id)),
  async put(store, item) {
    item.id ||= uid();
    item.createdAt ||= new Date().toISOString();
    item.updatedAt = new Date().toISOString();
    await tx(store, 'readwrite', (s) => s.put(item));
    return item;
  },
  remove: (store, id) => tx(store, 'readwrite', (s) => s.delete(id)),
  clear: (store) => tx(store, 'readwrite', (s) => s.clear()),
};

// ---- Görseller ----
const urlCache = new Map();

export async function saveImage(blob) {
  const id = uid();
  await tx('images', 'readwrite', (s) => s.put({ id, blob }));
  return id;
}

export async function imageUrl(id) {
  if (!id) return null;
  if (urlCache.has(id)) return urlCache.get(id);
  const rec = await db.get('images', id);
  if (!rec) return null;
  const url = URL.createObjectURL(rec.blob);
  urlCache.set(id, url);
  return url;
}

export async function deleteImage(id) {
  if (!id) return;
  urlCache.delete(id);
  await db.remove('images', id);
}

// ---- Küçük sayaçlar (çark kaç kez döndü vb.) ----
export async function bump(key, n = 1) {
  const m = (await db.get('meta', 'stats')) || { id: 'stats' };
  m[key] = (m[key] || 0) + n;
  // Günlük görevler için bugünün sayaçları da tutuluyor
  const d = new Date();
  const day = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  if (m.day?.date !== day) m.day = { date: day };
  m.day[key] = (m.day[key] || 0) + n;
  await tx('meta', 'readwrite', (s) => s.put(m));
  return m[key];
}
export async function stats() {
  return (await db.get('meta', 'stats')) || {};
}

// ---- Yedek (dışa / içe aktarma) ----
const blobToDataURL = (blob) =>
  new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });

export async function exportAll() {
  const out = { app: 'ikimiz', version: 1, exportedAt: new Date().toISOString(), stores: {} };
  for (const s of DATA_STORES) if (s !== 'images') out.stores[s] = await db.list(s);
  const imgs = await db.list('images');
  out.images = await Promise.all(imgs.map(async (r) => ({ id: r.id, data: await blobToDataURL(r.blob) })));
  return out;
}

export async function clearAll() {
  for (const s of DATA_STORES) await db.clear(s);
  urlCache.clear();
}

export async function importAll(data) {
  if (data?.app !== 'ikimiz') throw new Error('Geçersiz yedek dosyası');
  await clearAll();
  for (const [store, items] of Object.entries(data.stores || {})) {
    if (!DATA_STORES.includes(store) || store === 'images') continue;
    for (const it of items) await tx(store, 'readwrite', (s) => s.put(it));
  }
  for (const img of data.images || []) {
    const blob = await (await fetch(img.data)).blob();
    await tx('images', 'readwrite', (s) => s.put({ id: img.id, blob }));
  }
}
