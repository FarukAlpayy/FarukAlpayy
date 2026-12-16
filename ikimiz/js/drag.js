// Fare ve parmakla sürükleme.
// mode 'free': öğenin kendisi taşınır (fotoğraf panosu).
// mode 'ghost': öğenin bir kopyası parmağı/fareyi izler, bırakılan yerdeki [data-drop] hedefi bulunur (raflar).
// Dokunmatikte 'ghost' modunda kısa basılı tutunca sürükleme başlar, böylece sayfa kaydırması bozulmaz.

export function draggable(el, { mode = 'free', hold = 0, onStart, onMove, onEnd, onDrop, onClick } = {}) {
  let pid = null, sx = 0, sy = 0, dragging = false, timer = null, ghost = null, lastTarget = null, armed = false;
  let lx = 0, ly = 0, raf = 0;

  // Hayalet sürüklenirken ekranın kenarına gelince kaydırılabilir alanı kaydır (uzaktaki rafa ulaşmak için)
  const scroller = () => el.closest('.panel-body') || document.scrollingElement;
  const hover = () => {
    const t = targetAt(lx, ly);
    if (t !== lastTarget) { lastTarget?.classList.remove('drop-over'); t?.classList.add('drop-over'); lastTarget = t; }
  };
  const autoScroll = () => {
    if (!dragging || !ghost) return;
    const sc = scroller();
    const r = sc === document.scrollingElement ? { top: 100, bottom: innerHeight } : sc.getBoundingClientRect();
    const edge = 80;
    const v = ly < r.top + edge ? -Math.ceil((r.top + edge - ly) / 5) : ly > r.bottom - edge ? Math.ceil((ly - (r.bottom - edge)) / 5) : 0;
    if (v) { sc.scrollTop += v; hover(); }
    raf = requestAnimationFrame(autoScroll);
  };

  const start = (e) => {
    dragging = true;
    el.classList.add('dragging');
    if (mode === 'ghost') {
      const r = el.getBoundingClientRect();
      ghost = el.cloneNode(true);
      ghost.classList.add('drag-ghost');
      Object.assign(ghost.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 999, pointerEvents: 'none' });
      ghost.dataset.ox = e.clientX - r.left;
      ghost.dataset.oy = e.clientY - r.top;
      document.body.append(ghost);
      lx = e.clientX; ly = e.clientY;
      raf = requestAnimationFrame(autoScroll);
    }
    navigator.vibrate?.(15);
    onStart?.(e);
  };

  const targetAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-drop]');

  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || pid !== null) return;
    pid = e.pointerId;
    sx = e.clientX; sy = e.clientY;
    dragging = false;
    armed = !(e.pointerType === 'touch' && hold);
    if (!armed) timer = setTimeout(() => { armed = true; el.classList.add('armed'); navigator.vibrate?.(10); }, hold);
    try { el.setPointerCapture(pid); } catch {}
  });

  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!dragging) {
      if (Math.hypot(dx, dy) < 6) return;
      if (!armed) { cancel(); return; } // kaydırma hareketi
      start(e);
    }
    if (ghost) {
      ghost.style.left = e.clientX - ghost.dataset.ox + 'px';
      ghost.style.top = e.clientY - ghost.dataset.oy + 'px';
      lx = e.clientX; ly = e.clientY;
      hover();
    }
    onMove?.(e, dx, dy);
  });

  const finish = (e, cancelled) => {
    if (e.pointerId !== pid) return;
    clearTimeout(timer);
    el.classList.remove('armed');
    const wasDragging = dragging;
    pid = null;
    dragging = false;
    if (wasDragging) {
      el.classList.remove('dragging');
      cancelAnimationFrame(raf);
      ghost?.remove(); ghost = null;
      lastTarget?.classList.remove('drop-over');
      const t = cancelled ? null : targetAt(e.clientX, e.clientY);
      lastTarget = null;
      onEnd?.(e);
      if (t) onDrop?.(t, e);
      el.dataset.justDragged = '1';
      setTimeout(() => delete el.dataset.justDragged, 50);
    } else if (!cancelled) {
      onClick?.(e);
    }
  };
  const cancel = () => { clearTimeout(timer); pid = null; el.classList.remove('armed'); };

  el.addEventListener('pointerup', (e) => finish(e, false));
  el.addEventListener('pointercancel', (e) => finish(e, true));
  // Sürükleme başladıysa sayfanın kaymasını engelle (iOS/Android)
  el.addEventListener('touchmove', (e) => { if (dragging || armed) e.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', (e) => { if (hold) e.preventDefault(); });
}
