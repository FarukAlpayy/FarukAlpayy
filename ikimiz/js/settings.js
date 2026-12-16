import { getSettings, saveSettings, exportAll, importAll, clearAll } from './db.js';
import { state, app, $, openModal, field, input, toast, today, askConfirm } from './ui.js';

export function updateBrand() {
  const s = state.settings;
  $('#brand-names').textContent = s.name1 && s.name2 ? `${s.name1} & ${s.name2}` : 'İkimiz';
  document.title = s.name1 && s.name2 ? `${s.name1} & ${s.name2} ♥` : 'İkimiz ♥';
}

export function openSettings() {
  const s = state.settings;
  openModal({
    title: 'Ayarlar 💞',
    body: `
      <div class="form-grid">
        ${field('Senin adın', input('name1', s.name1, 'placeholder="ör. Faruk" autocomplete="off"'))}
        ${field('Sevgilinin adı', input('name2', s.name2, 'autocomplete="off"'))}
        ${field('Birlikte olduğunuz gün', input('startDate', s.startDate, `type="date" max="${today()}"`), 'full')}
      </div>
      <div class="settings-box">
        <h3>💾 Yedek</h3>
        <p class="muted small">Veriler şimdilik sadece bu tarayıcıda duruyor. Yedek dosyası ile başka bir cihaza taşıyabilir,
        siteyi Cloudflare'e geçirdiğimizde de oraya aktarabiliriz.</p>
        <div class="actions">
          <button type="button" class="btn ghost small" id="exp">⬇️ Yedek indir</button>
          <label class="btn ghost small">⬆️ Yedekten geri yükle<input type="file" accept="application/json,.json" id="imp" hidden></label>
        </div>
      </div>
      <div class="settings-box">
        <h3>🧪 Deneme</h3>
        <p class="muted small">Siteyi dolu haliyle görmek için örnek oyunlar, filmler ve fotoğraflar yükleyebilirsin. Sonra tek tıkla silersin.</p>
        <div class="actions">
          <button type="button" class="btn ghost small" id="demo">✨ Örnek verilerle dene</button>
          <button type="button" class="btn ghost small danger" id="wipe">🗑️ Tüm verileri sil</button>
        </div>
      </div>`,
    onSubmit: async (fd) => {
      s.name1 = fd.get('name1').trim();
      s.name2 = fd.get('name2').trim();
      s.startDate = fd.get('startDate');
      await saveSettings(s);
      updateBrand();
      await app.refresh();
      toast('Kaydedildi ♥');
    },
    onOpen: (dlg, close) => {
      $('#exp', dlg).onclick = async (e) => {
        e.target.textContent = 'Hazırlanıyor…';
        const data = await exportAll();
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        const a = Object.assign(document.createElement('a'), {
          href: URL.createObjectURL(blob),
          download: `ikimiz-yedek-${today()}.json`,
        });
        a.click();
        e.target.textContent = '⬇️ Yedek indir';
      };
      $('#imp', dlg).onchange = async (e) => {
        const file = e.target.files[0];
        if (!file || !(await askConfirm('Yedek yüklenince bu tarayıcıdaki mevcut veriler silinip yedektekiler gelecek. Devam edilsin mi?', 'Evet, yükle'))) return;
        try {
          await importAll(JSON.parse(await file.text()));
          state.settings = await getSettings();
          updateBrand();
          close();
          await app.refresh();
          toast('Yedek yüklendi ✓');
        } catch (err) {
          console.error(err);
          toast('Bu dosya okunamadı 😕');
        }
      };
      const reload = async (msg) => {
        state.settings = await getSettings();
        updateBrand();
        close();
        location.hash = '#/';
        await app.refresh();
        toast(msg);
      };
      $('#demo', dlg).onclick = async () => {
        if (!(await askConfirm('Mevcut verilerin silinip yerine örnek veriler yüklenecek. Devam edilsin mi?', 'Evet, yükle'))) return;
        close();
        toast('Örnek veriler hazırlanıyor…');
        const { loadDemo } = await import('./demo.js');
        await loadDemo();
        await reload('Örnek veriler yüklendi ✨');
      };
      $('#wipe', dlg).onclick = async () => {
        if (!(await askConfirm('Bu tarayıcıdaki TÜM veriler (fotoğraflar dahil) silinecek. Emin misin?'))) return;
        await clearAll();
        await reload('Tüm veriler silindi');
      };
    },
  });
}

