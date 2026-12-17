// Bizim sözlüğümüz: aramızdaki özel kelimeler, lakaplar ve şakalar.
import { db } from '../db.js';
import { $, $$, esc, openModal, field, input, textarea, select, toast, app, today, fmtDate, me, whoOptions, whoLabel } from '../ui.js';
import { icon } from '../icons.js';

const TYPES = [['kelime', '🔤 Kelime'], ['lakap', '🐣 Lakap'], ['şaka', '😂 İç şaka'], ['söz', '💬 Bizim söz']];
let q = '';
let wotd = null;

export async function renderWords(view) {
  const words = (await db.list('words')).sort((a, b) => a.word.localeCompare(b.word, 'tr'));
  if (!wotd || !words.some((w) => w.id === wotd)) wotd = words.length ? words[Math.floor(Math.random() * words.length)].id : null;
  const w0 = words.find((w) => w.id === wotd);
  const ql = q.toLocaleLowerCase('tr-TR');
  const list = words.filter((w) => !ql || `${w.word} ${w.meaning} ${w.example || ''}`.toLocaleLowerCase('tr-TR').includes(ql));
  const groups = {};
  for (const w of list) (groups[w.word[0].toLocaleUpperCase('tr-TR')] ||= []).push(w);

  view.innerHTML = `
    <div class="dict">
      <div class="dict-cover">
        <h1 class="hand-title">Bizim Sözlüğümüz</h1>
        <p class="muted">Faruk & Elif dilinden Türkçeye · ${words.length} madde</p>
        <div class="actions"><button class="btn primary" id="add">+ Yeni kelime</button>${words.length > 1 ? '<button class="btn ghost" id="random">' + icon('dice') + ' Rastgele kelime</button>' : ''}</div>
        ${w0 ? `<div class="wotd"><small>Günün kelimesi</small><b>${esc(w0.word)}</b><p>${esc(w0.meaning)}</p></div>` : ''}
      </div>
      <div class="dict-pages">
        ${words.length ? `<input type="search" class="search" placeholder="🔎 Sözlükte ara…" value="${esc(q)}" id="q">
          <div class="letters">${Object.keys(groups).map((k) => `<a href="#sozluk" data-jump="${esc(k)}">${esc(k)}</a>`).join('')}</div>` : ''}
        ${Object.entries(groups).map(([k, ws]) => `
          <h2 class="dict-letter" id="harf-${esc(k)}">${esc(k)}</h2>
          ${ws.map((w) => `<article class="entry" data-id="${w.id}">
            <b class="entry-word">${esc(w.word)}</b> <i class="entry-type">${esc((TYPES.find((t) => t[0] === w.type) || TYPES[0])[1])}</i>
            <p>${esc(w.meaning)}</p>
            ${w.example ? `<p class="entry-ex">“${esc(w.example)}”</p>` : ''}
            <small class="muted">${[w.coinedBy && `${whoLabel(w.coinedBy)} buldu`, w.date && fmtDate(w.date)].filter(Boolean).map(esc).join(' · ')}</small>
          </article>`).join('')}`).join('') || `<div class="cork-empty"><span>📖</span><p>${words.length ? 'Bulunamadı.' : 'Sözlük henüz boş. İlk kelimeniz ne olsun?'}</p></div>`}
      </div>
    </div>`;

  $('#add', view).onclick = () => openWordForm();
  $('#random', view)?.addEventListener('click', () => { wotd = null; renderWords(view); });
  const qi = $('#q', view);
  if (qi) qi.oninput = () => { q = qi.value; renderWords(view).then(() => { const n = $('#q', view); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); };
  $$('[data-jump]', view).forEach((a) => (a.onclick = (e) => { e.preventDefault(); view.querySelector(`#harf-${CSS.escape(a.dataset.jump)}`)?.scrollIntoView({ behavior: 'smooth' }); }));
  const byId = Object.fromEntries(words.map((w) => [w.id, w]));
  $$('.entry', view).forEach((el) => (el.onclick = () => openWordForm(byId[el.dataset.id])));
}

function openWordForm(w) {
  const it = w ? { ...w } : { type: 'kelime', coinedBy: me(), date: today(), by: me() };
  openModal({
    title: w ? 'Maddeyi düzenle' : 'Sözlüğe yeni madde 📖',
    body: `<div class="form-grid">
      ${field('Kelime / lakap *', input('word', it.word, 'required autocomplete="off"'))}
      ${field('Türü', select('type', TYPES, it.type))}
      ${field('Anlamı *', textarea('meaning', it.meaning, 'required rows="2"'), 'full')}
      ${field('Örnek cümle', input('example', it.example, 'placeholder="ör. Bugün çok pıtırsın"'), 'full')}
      ${field('Kim buldu?', select('coinedBy', whoOptions(), it.coinedBy))}
      ${field('Ne zaman?', input('date', it.date, 'type="date"'))}
    </div>`,
    onSubmit: async (fd) => {
      for (const k of ['word', 'type', 'meaning', 'example', 'coinedBy', 'date']) it[k] = (fd.get(k) || '').trim();
      await db.put('words', it);
      toast('Sözlüğe eklendi 📖');
      await app.refresh();
    },
    onDelete: w ? async () => { await db.remove('words', it.id); await app.refresh(); } : null,
  });
}
