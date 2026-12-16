// Hesaplar. ŞİMDİLİK şifreler sadece bu tarayıcıda (özetlenmiş olarak) duruyor:
// bu gerçek bir güvenlik değil, bir kapı. Cloudflare'e geçince gerçek oturum açmaya bağlanacak.
import { db } from './db.js';
import { PEOPLE } from './config.js';

const KEY = 'ikimiz_user';
export const session = { user: null };

async function digest(text) {
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381;
  for (const c of text) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return 'x' + (h >>> 0).toString(16);
}

export async function hasPassword(id) {
  return !!(await db.get('users', id))?.hash;
}
export async function setPassword(id, pw) {
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  await db.put('users', { id, salt, hash: await digest(salt + ':' + pw) });
}
export async function checkPassword(id, pw) {
  const u = await db.get('users', id);
  return !!u && u.hash === (await digest(u.salt + ':' + pw));
}

export function restoreSession() {
  let id = null;
  try { id = localStorage.getItem(KEY); } catch {}
  session.user = PEOPLE.some((p) => p.id === id) ? id : null;
  return session.user;
}
export function login(id) {
  session.user = id;
  try { localStorage.setItem(KEY, id); } catch {}
}
export function logout() {
  session.user = null;
  try { localStorage.removeItem(KEY); } catch {}
}
