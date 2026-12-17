// Ayarlar: isimler ve tarih sabit (config.js). Burada şifre, yedek, deneme verisi ve çıkış var.
import { exportAll, importAll, clearAll } from './db.js';
import { app, $, openModal, field, toast, today, askConfirm, avatar, esc, daysTogether, fmtDate } from './ui.js';
import { session, logout, checkPassword, setPassword } from './auth.js';
import { person, COUPLE } from './config.js';
import { icon } from './icons.js';

export function openSettings() {
  const p = person(session.user);
  if (!p) return;
  openModal({
    title: 'Ayarlar 💞',
    submitLabel: 'Kapat',
    body: `
      <div class="settings-me">${avatar(p.id, 'lg')}<div><b>${esc(p.name)}</b><br>
        <small class="muted">Faruk & Elif · ${fmtDate(COUPLE.start)} · ${daysTogether()}. gün</small></div>
        <button type="button" class="btn ghost small" id="logout">${icon('logout')} Çıkış yap</button></div>
      <div class="settings-box">
        <h3>🔑 Şifremi değiştir</h3>
        <div class="form-grid">
          ${field('Şu anki şifre', '<input type="password" id="pw-old" autocomplete="current-password">')}
          ${field('Yeni şifre', '<input type="password" id="pw-new" autocomplete="new-password" minlength="4">')}
        </div>
        <div class="actions"><button type="button" class="btn ghost small" id="pw-save">Şifreyi değiştir</button></div>
      </div>
      <div class="settings-box">
        <h3>💾 Yedek</h3>
        <p class="muted small">Veriler şimdilik sadece bu tarayıcıda duruyor. Yedek dosyasıyla başka cihaza taşıyabilir,
        Cloudflare'e geçince de oraya aktarabiliriz.</p>
        <div class="actions">
          <button type="button" class="btn ghost small" id="exp">⬇️ Yedek indir</button>
          <label class="btn ghost small">⬆️ Yedekten yükle<input type="file" accept="application/json,.json" id="imp" hidden></label>
        </div>
      </div>
      <div class="settings-box">
        <h3>🧪 Deneme</h3>
        <p class="muted small">Odayı dolu haliyle görmek için örnek veriler yükleyebilirsin. Hesaplar ve şifreler silinmez.</p>
        <div class="actions">
          <button type="button" class="btn ghost small" id="demo">${icon('sparkle')} Örnek verilerle doldur</button>
          <button type="button" class="btn ghost small danger" id="wipe">${icon('trash')} Tüm verileri sil</button>
        </div>
      </div>`,
    onSubmit: async () => {},
    onOpen: (dlg, close) => {
      $('#logout', dlg).onclick = () => { logout(); close(); location.hash = ''; location.reload(); };
      $('#pw-save', dlg).onclick = async () => {
        const o = $('#pw-old', dlg).value, n = $('#pw-new', dlg).value;
        if (!(await checkPassword(p.id, o))) return toast('Şu anki şifre yanlış 🙈');
        if (n.length < 4) return toast('Yeni şifre en az 4 karakter olmalı');
        await setPassword(p.id, n);
        $('#pw-old', dlg).value = $('#pw-new', dlg).value = '';
        toast('Şifre değişti 🔑');
      };
      $('#exp', dlg).onclick = async (e) => {
        e.target.textContent = 'Hazırlanıyor…';
        try {
          const blob = new Blob([JSON.stringify(await exportAll())], { type: 'application/json' });
          Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `faruk-elif-yedek-${today()}.json` }).click();
        } catch { toast('Bu ortamda dosya indirilemiyor 😕'); }
        e.target.textContent = '⬇️ Yedek indir';
      };
      $('#imp', dlg).onchange = async (e) => {
        const file = e.target.files[0];
        if (!file || !(await askConfirm('Yedek yüklenince mevcut veriler silinip yedektekiler gelecek. Devam edilsin mi?', 'Evet, yükle'))) return;
        try {
          await importAll(JSON.parse(await file.text()));
          close();
          await app.refresh();
          toast('Yedek yüklendi ✓');
        } catch (err) {
          console.error(err);
          toast('Bu dosya okunamadı 😕');
        }
      };
      const done = async (msg) => { close(); location.hash = ''; await app.refresh(); toast(msg); };
      $('#demo', dlg).onclick = async () => {
        if (!(await askConfirm('Mevcut verilerin yerine örnek veriler yüklenecek. Devam edilsin mi?', 'Evet, yükle'))) return;
        close();
        toast('Örnek veriler hazırlanıyor…');
        const { loadDemo } = await import('./demo.js');
        await loadDemo();
        await done('Örnek veriler yüklendi ✨');
      };
      $('#wipe', dlg).onclick = async () => {
        if (!(await askConfirm('TÜM veriler (fotoğraflar dahil) silinecek. Hesaplar kalır. Emin misin?'))) return;
        await clearAll();
        await done('Tüm veriler silindi');
      };
    },
  });
}
