// Birbirimize notlar: posta kutusu. Sana gelen zarflar mühürlü durur, açınca mektup açılır.
import { db } from '../db.js';
import { $, $$, esc, openModal, field, textarea, toast, app, fmtDate, me, nameOf, askConfirm } from '../ui.js';
import { other, person } from '../config.js';
import { confetti } from './wheel.js';
import { icon } from '../icons.js';

const PAPERS = [['#fff7e8', 'Krem'], ['#ffe4ec', 'Pembe'], ['#e4f1ff', 'Mavi'], ['#eafbe7', 'Yeşil'], ['#f3e8ff', 'Lila']];
const STICKERS = ['💌', '🌹', '🧸', '☕', '🌙', '⭐', '🍓', '🐱', '🎮', '🍿', '🌻', '💋'];

export async function renderLetters(view) {
  const letters = await db.list('letters');
  const inbox = letters.filter((l) => l.to === me()).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const sent = letters.filter((l) => l.from === me()).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const unread = inbox.filter((l) => !l.readAt).length;
  const o = other(me());

  const env = (l, mine) => `<button class="envelope ${l.readAt ? 'opened' : 'sealed'}" data-id="${l.id}" style="--paper:${l.paper || PAPERS[0][0]};--c:${person(l.from)?.color}">
    <span class="env-flap"></span><span class="env-seal">${l.sticker || '💌'}</span>
    <span class="env-to">${mine ? esc(person(l.to)?.to) : esc(person(l.from)?.from)}</span>
    <small>${fmtDate((l.createdAt || '').slice(0, 10), { day: 'numeric', month: 'short' })}${mine ? (l.readAt ? ' · okundu ✓' : ' · henüz okunmadı') : ''}</small>
  </button>`;

  view.innerHTML = `
    <div class="mail-head">
      <div class="mailbox ${unread ? 'has-mail' : ''}"><span class="mb-flag"></span><span class="mb-body"><b>${unread || ''}</b></span><span class="mb-post"></span></div>
      <div><h1 class="hand-title">Birbirimize Notlar</h1>
        <p class="muted">${unread ? `<b>${unread}</b> yeni notun var! 💌` : 'Yeni not yok.'} Küçük sürpriz mesajlar bırakın.</p>
        <button class="btn primary" id="write">${icon('pen')} ${esc(o.to)} not bırak</button></div>
    </div>
    <h2 class="shelf-title">${icon('mail','st-ic')} Sana gelenler <span class="count">${inbox.length}</span></h2>
    <div class="envelopes">${inbox.map((l) => env(l, false)).join('') || `<p class="shelf-empty">Henüz ${esc(o.from)} not yok… belki bir ipucu verirsin 😉</p>`}</div>
    <h2 class="shelf-title">${icon('arrow','st-ic')} Gönderdiklerin <span class="count">${sent.length}</span></h2>
    <div class="envelopes">${sent.map((l) => env(l, true)).join('') || '<p class="shelf-empty">Henüz not bırakmadın.</p>'}</div>`;

  $('#write', view).onclick = () => openLetterForm();
  const byId = Object.fromEntries(letters.map((l) => [l.id, l]));
  for (const b of $$('.envelope', view)) {
    b.onclick = async () => {
      const l = byId[b.dataset.id];
      const firstOpen = l.to === me() && !l.readAt;
      if (firstOpen) { b.classList.add('opening'); await new Promise((r) => setTimeout(r, 550)); l.readAt = new Date().toISOString(); await db.put('letters', l); }
      openLetter(l, firstOpen);
    };
  }
}

function openLetter(l, first) {
  openModal({
    title: `${l.sticker || '💌'} ${person(l.from)?.from} ${person(l.to)?.to}`,
    body: `<div class="letter" style="--paper:${l.paper || PAPERS[0][0]}">
      <p class="letter-text">${esc(l.text)}</p>
      <p class="letter-sign">— ${esc(nameOf(l.from))}</p>
      <small class="muted">${fmtDate((l.createdAt || '').slice(0, 10))}</small>
    </div>`,
    onOpen: (dlg, close) => {
      if (first) confetti($('.letter', dlg));
      if (l.from === me()) {
        $('footer', dlg).insertAdjacentHTML('afterbegin', '<button type="button" class="btn ghost danger" data-del>' + icon('trash') + ' Geri al</button>');
        $('[data-del]', dlg).onclick = async () => {
          if (!(await askConfirm('Bu not silinsin mi?'))) return;
          await db.remove('letters', l.id); close(); app.refresh();
        };
      }
    },
  });
  app.refresh();
}

export function openLetterForm() {
  const o = other(me());
  openModal({
    title: `${o.to} küçük bir not 💌`,
    body: `${field('Notun', textarea('text', '', `required rows="6" class="hand-input" placeholder="Sevgili ${esc(o.name)}…"`), 'full')}
      <div class="field"><span>Kâğıt</span><div class="emoji-pick papers">${PAPERS.map(([c, l], i) => `<label><input type="radio" name="paper" value="${c}" ${i ? '' : 'checked'}><span style="background:${c}" title="${l}"></span></label>`).join('')}</div></div>
      <div class="field"><span>Mühür</span><div class="emoji-pick">${STICKERS.map((s, i) => `<label><input type="radio" name="sticker" value="${s}" ${i ? '' : 'checked'}><span>${s}</span></label>`).join('')}</div></div>`,
    submitLabel: 'Zarfa koy ve gönder',
    onSubmit: async (fd) => {
      await db.put('letters', { from: me(), to: o.id, text: fd.get('text').trim(), paper: fd.get('paper'), sticker: fd.get('sticker') });
      toast(`💌 Not ${o.of} posta kutusunda!`);
      await app.refresh();
    },
  });
}
