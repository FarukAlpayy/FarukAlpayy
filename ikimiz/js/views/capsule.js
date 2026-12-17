// Zaman kapsülü: belirli bir tarihte açılacak mesajlar. Tarih gelene kadar içi görünmez.
import { db } from '../db.js';
import { $, $$, esc, openModal, field, input, textarea, select, toast, app, today, fmtDate, me, nameOf, daysBetween, dateFromTs } from '../ui.js';
import { other, COUPLE } from '../config.js';
import { confetti } from './wheel.js';
import { icon } from '../icons.js';

const addDays = (n) => dateFromTs(Date.now() + n * 864e5);
const nextAnniv = () => {
  const t = today();
  let y = Number(t.slice(0, 4));
  let d = `${y}${COUPLE.start.slice(4)}`;
  if (d <= t) d = `${++y}${COUPLE.start.slice(4)}`;
  return d;
};

function countdown(date) {
  const ms = new Date(date + 'T00:00:00') - Date.now();
  if (ms <= 0) return 'Açılmaya hazır!';
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
  return d > 0 ? `${d} gün ${h} saat sonra açılacak` : `${h} saat ${Math.floor((ms % 36e5) / 6e4)} dakika sonra açılacak`;
}

export async function renderCapsule(view) {
  const caps = (await db.list('capsules')).filter((c) => c.to === 'both' || c.to === me() || c.from === me())
    .sort((a, b) => a.openAt.localeCompare(b.openAt));
  const t = today();
  const ready = caps.filter((c) => c.openAt <= t && !c.openedAt);
  const locked = caps.filter((c) => c.openAt > t);
  const opened = caps.filter((c) => c.openedAt);

  const card = (c) => {
    const isLocked = c.openAt > t;
    return `<button class="capsule ${isLocked ? 'locked' : c.openedAt ? 'opened' : 'ready'}" data-id="${c.id}">
      <span class="cap-icon">${isLocked ? '🔒' : c.openedAt ? '📜' : '✨'}</span>
      <b>${esc(c.title || 'İsimsiz kapsül')}</b>
      <small>${fmtDate(c.openAt)} · ${esc(nameOf(c.from))} mühürledi${c.to === 'both' ? '' : ` · ${esc(nameOf(c.to))} için`}</small>
      <span class="cap-count" data-open-at="${c.openAt}">${isLocked ? countdown(c.openAt) : c.openedAt ? `${fmtDate(c.openedAt.slice(0, 10))} açıldı` : 'Açılmaya hazır! Dokun'}</span>
    </button>`;
  };

  view.innerHTML = `
    <div class="capsule-head">
      <div class="chest ${ready.length ? 'glow' : ''}"><span class="chest-lid"></span><span class="chest-body"><i class="lock">${ready.length ? '✨' : '🔒'}</i></span></div>
      <div><h1 class="hand-title">Zaman Kapsülümüz</h1>
        <p class="muted">Geleceğe mesaj bırakın. Tarihi gelene kadar kimse içini göremez, siz bile.</p>
        <button class="btn primary" id="new">${icon('lock')} Yeni kapsül mühürle</button></div>
    </div>
    ${ready.length ? `<h2 class="shelf-title">${icon('sparkle','st-ic')} Açılmaya hazır <span class="count">${ready.length}</span></h2><div class="capsules">${ready.map(card).join('')}</div>` : ''}
    <h2 class="shelf-title">${icon('lock','st-ic')} Bekleyenler <span class="count">${locked.length}</span></h2>
    <div class="capsules">${locked.map(card).join('') || '<p class="shelf-empty">Bekleyen kapsül yok. 1. yıldönümünüze bir mesaj bırakmaya ne dersiniz?</p>'}</div>
    ${opened.length ? `<h2 class="shelf-title">${icon('mail','st-ic')} Açılanlar <span class="count">${opened.length}</span></h2><div class="capsules">${opened.map(card).join('')}</div>` : ''}`;

  $('#new', view).onclick = openCapsuleForm;
  const byId = Object.fromEntries(caps.map((c) => [c.id, c]));
  for (const b of $$('.capsule', view)) {
    const c = byId[b.dataset.id];
    b.onclick = async () => {
      if (c.openAt > t) { b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 500); return toast(`🔒 Sabır! ${countdown(c.openAt)}`); }
      const first = !c.openedAt;
      if (first) { c.openedAt = new Date().toISOString(); await db.put('capsules', c); }
      openModal({
        title: `📜 ${c.title || 'Zaman kapsülü'}`,
        body: `<div class="letter capsule-letter"><small class="muted">${fmtDate((c.createdAt || '').slice(0, 10))} tarihinde ${esc(nameOf(c.from))} yazdı, ${fmtDate(c.openAt)} için mühürledi:</small>
          <p class="letter-text">${esc(c.text)}</p><p class="letter-sign">— ${esc(nameOf(c.from))}</p></div>`,
        onOpen: (dlg) => first && confetti($('.letter', dlg)),
      });
      app.refresh();
    };
  }
  // Geri sayımları canlı tut
  const timer = setInterval(() => {
    if (!view.isConnected || !view.querySelector('[data-open-at]')) return clearInterval(timer);
    view.querySelectorAll('.locked [data-open-at]').forEach((el) => (el.textContent = countdown(el.dataset.openAt)));
  }, 30000);
}

function openCapsuleForm() {
  const o = other(me());
  const presets = [[nextAnniv(), '💞 Yıldönümümüz'], ['2027-12-31', '🎆 2027 yılbaşı'], [addDays(30), '1 ay sonra'], [addDays(182), '6 ay sonra'], [addDays(365), '1 yıl sonra']];
  openModal({
    title: 'Yeni zaman kapsülü 🔒',
    body: `<div class="form-grid">
      ${field('Başlık', input('title', '', 'placeholder="ör. 1. yıldönümümüzde aç"'), 'full')}
      ${field('Ne zaman açılsın?', input('openAt', presets[0][0], `type="date" required min="${addDays(1)}"`))}
      ${field('Kimin için?', select('to', [['both', 'İkimiz için'], [o.id, `Sadece ${o.name} için`], [me(), 'Kendime']], 'both'))}
      <div class="field full"><div class="chips">${presets.map(([d, l]) => `<button type="button" class="chip" data-preset="${d}">${l}</button>`).join('')}</div></div>
      ${field('Mesaj', textarea('text', '', 'required rows="7" class="hand-input" placeholder="Geleceğin bize…"'), 'full')}
    </div>`,
    submitLabel: '🔒 Mühürle',
    onOpen: (dlg) => dlg.querySelectorAll('[data-preset]').forEach((b) => (b.onclick = () => (dlg.querySelector('[name=openAt]').value = b.dataset.preset))),
    onSubmit: async (fd) => {
      const openAt = fd.get('openAt');
      if (openAt <= today()) { toast('Açılış tarihi en erken yarın olabilir'); return false; }
      await db.put('capsules', { from: me(), to: fd.get('to'), title: fd.get('title').trim(), text: fd.get('text').trim(), openAt });
      toast(`🔒 Mühürlendi! ${daysBetween(today(), openAt)} gün sonra görüşürüz.`);
      await app.refresh();
    },
  });
}
