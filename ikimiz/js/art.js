// Sitenin çizimleri: gün batımı sahnesi, ikimizi temsil eden iki küçük karakter, kamp ateşi ve piksel kalp.
// Hepsi SVG; dışarıdan görsel yüklemiyoruz.

// Tekrarlanabilir "rastgele" sayı üretici: yıldızlar her açılışta aynı yerde dursun.
function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

/** Üstteki gün batımı sahnesi. İki karakter tıklanabilir (data-duo). */
export function heroScene() {
  const r = seeded(7);
  const stars = Array.from({ length: 46 }, (_, i) => {
    const x = Math.round(r() * 1200), y = Math.round(r() * 150), s = (r() * 1.4 + .5).toFixed(1);
    return `<circle class="twinkle" cx="${x}" cy="${y}" r="${s}" style="animation-delay:${(r() * 4).toFixed(1)}s"/>`;
  }).join('');
  const lights = Array.from({ length: 26 }, () => {
    const x = Math.round(890 + r() * 300), y = Math.round(246 + r() * 14);
    return `<rect x="${x}" y="${y}" width="3" height="3" rx="1"/>`;
  }).join('');
  const flies = Array.from({ length: 9 }, (_, i) => {
    const x = Math.round(60 + r() * 520), y = Math.round(140 + r() * 140);
    return `<circle class="firefly" cx="${x}" cy="${y}" r="2.2" style="animation-delay:${(i * .7).toFixed(1)}s"/>`;
  }).join('');
  const flowers = [[24, 300, '#f39ab8'], [48, 309, '#ffd27a'], [600, 306, '#f39ab8'], [1150, 304, '#f7a8c4'], [1175, 312, '#ffd27a'], [1120, 314, '#f39ab8']]
    .map(([x, y, c]) => `<g transform="translate(${x} ${y})"><circle r="5" fill="${c}"/><circle r="2" fill="#fff4d6"/></g>`).join('');

  return `<svg class="hero-art" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--sky1)"/><stop offset=".45" stop-color="var(--sky2)"/>
      <stop offset=".78" stop-color="var(--sky3)"/><stop offset="1" stop-color="var(--sky4)"/>
    </linearGradient>
    <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--sky3)"/><stop offset="1" stop-color="var(--hill2)"/>
    </linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd99a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd99a" stop-opacity="0"/></radialGradient>
    <radialGradient id="lantern"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
    <linearGradient id="shoot" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="1200" height="320" fill="url(#sky)"/>
  <g fill="#fff">${stars}</g>
  <line class="shooting" x1="0" y1="0" x2="90" y2="-34" stroke="url(#shoot)" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="840" cy="246" r="120" fill="url(#glow)" opacity=".55"/>
  <circle cx="840" cy="250" r="30" fill="#ffd38c"/>
  <path d="M0 232 L90 202 L170 222 L262 184 L360 216 L470 192 L560 222 L660 186 L760 214 L860 196 L960 212 L1060 176 L1200 206 V320 H0Z" fill="var(--hill1)" opacity=".75"/>
  <path d="M0 252 Q120 220 240 246 T480 240 T720 250 T960 240 T1200 246 V320 H0Z" fill="var(--hill2)" opacity=".9"/>
  <rect y="256" width="1200" height="64" fill="url(#lake)"/>
  <g class="shimmer" stroke="#ffd38c" stroke-linecap="round" opacity=".7">
    <line x1="800" y1="266" x2="880" y2="266" stroke-width="3"/><line x1="815" y1="276" x2="866" y2="276" stroke-width="2.4"/>
    <line x1="826" y1="286" x2="856" y2="286" stroke-width="2"/><line x1="834" y1="296" x2="848" y2="296" stroke-width="1.6"/>
  </g>
  <path d="M930 262 Q1040 196 1200 210 V320 H930Z" fill="var(--hill3)"/>
  <g fill="var(--hill3)">
    <rect x="1074" y="166" width="58" height="40"/><rect x="1064" y="150" width="16" height="56"/><rect x="1126" y="146" width="16" height="60"/>
    <rect x="1094" y="136" width="18" height="34"/>
    <path d="M1060 152 L1072 128 L1084 152Z M1122 148 L1134 122 L1146 148Z M1090 138 L1103 108 L1116 138Z"/>
  </g>
  <g fill="#ffcf7a"><rect x="1068" y="160" width="4" height="6" rx="1"/><rect x="1131" y="158" width="4" height="6" rx="1"/><rect x="1100" y="148" width="5" height="7" rx="1"/><rect x="1086" y="182" width="5" height="7" rx="1"/><rect x="1112" y="182" width="5" height="7" rx="1"/></g>
  <g fill="#ffd27a" opacity=".9">${lights}</g>
  <path d="M0 320 V244 Q110 226 250 250 Q350 266 420 320Z" fill="var(--ground)"/>
  <path d="M760 320 Q900 290 1200 296 V320Z" fill="var(--ground)"/>
  <!-- ağaç -->
  <path d="M38 320 C46 250 40 190 58 120 C66 90 60 60 70 30 L92 30 C86 70 92 100 86 130 C80 170 96 230 92 320Z" fill="var(--trunk)"/>
  <path d="M80 96 C120 88 160 96 200 92" stroke="var(--trunk)" stroke-width="9" fill="none" stroke-linecap="round"/>
  <g fill="var(--leaf1)">
    <circle cx="40" cy="30" r="52"/><circle cx="110" cy="10" r="50"/><circle cx="170" cy="40" r="40"/><circle cx="220" cy="18" r="34"/><circle cx="0" cy="70" r="44"/>
  </g>
  <g fill="var(--leaf2)">
    <circle cx="70" cy="44" r="30"/><circle cx="140" cy="44" r="26"/><circle cx="200" cy="50" r="20"/><circle cx="20" cy="92" r="22"/>
  </g>
  <line x1="170" y1="94" x2="170" y2="116" stroke="#3a2a22" stroke-width="2"/>
  <circle class="lantern-glow" cx="170" cy="132" r="40" fill="url(#lantern)"/>
  <g transform="translate(170 116)">
    <path d="M-10 4 H10 L8 0 H-8Z" fill="#3a2a22"/><rect x="-9" y="4" width="18" height="24" rx="3" fill="#ffcf6e" stroke="#3a2a22" stroke-width="2.5"/>
    <path d="M-10 28 H10 L7 33 H-7Z" fill="#3a2a22"/>
  </g>
  <!-- ikimiz, arkadan -->
  <g class="duo-back" data-duo tabindex="0" role="button" aria-label="Bir kalp gönder">
    <g class="db-dark">
      <path d="M232 168 C226 148 214 142 206 146 C216 150 220 160 224 172Z" fill="#e5b866"/>
      <path d="M278 168 C284 148 296 142 304 146 C294 150 290 160 286 172Z" fill="#e5b866"/>
      <ellipse cx="255" cy="206" rx="40" ry="44" fill="#2b2236"/>
      <path d="M220 214 Q255 234 290 214 L292 228 Q255 246 218 228Z" fill="#c2485a"/>
      <path d="M280 222 L300 256 L286 258Z" fill="#a83c4c"/>
    </g>
    <g class="db-fluff" fill="#f6efe9">
      <circle cx="330" cy="210" r="30"/><circle cx="306" cy="200" r="20"/><circle cx="354" cy="200" r="20"/><circle cx="318" cy="182" r="20"/>
      <circle cx="344" cy="182" r="20"/><circle cx="331" cy="172" r="18"/><circle cx="304" cy="224" r="18"/><circle cx="358" cy="224" r="18"/>
    </g>
  </g>
  <g fill="#ffe9a8">${flies}</g>
  ${flowers}
</svg>`;
}

/** Önden bakan iki karakter: koyu boynuzlu olan ve pofuduk beyaz olan. Elleri kumandalı. */
export function duo({ controllers = true, id = 'duo' } = {}) {
  const pad = (x, y) => controllers ? `<g transform="translate(${x} ${y})"><rect x="-17" y="-8" width="34" height="16" rx="8" fill="#6a5a7e"/><circle cx="-8" cy="0" r="2.4" fill="#f6efe9"/><circle cx="8" cy="-2" r="2" fill="#ff8fa8"/><circle cx="11" cy="2" r="2" fill="#ffd27a"/></g>` : '';
  return `<svg class="duo" viewBox="0 0 230 160" aria-hidden="true">
  <ellipse cx="115" cy="150" rx="96" ry="8" fill="#000" opacity=".1"/>
  <g class="chr chr-dark" data-chr="faruk">
    <path d="M52 52 C44 26 28 18 20 22 C32 28 36 42 42 58Z" fill="#e5b866"/>
    <path d="M104 52 C112 26 128 18 136 22 C124 28 120 42 114 58Z" fill="#e5b866"/>
    <path d="M30 100 C26 60 50 40 78 40 C106 40 130 60 126 100 C124 132 106 148 78 148 C50 148 32 132 30 100Z" fill="#2b2236"/>
    <g class="eyes"><ellipse cx="64" cy="86" rx="9" ry="11" fill="#fff"/><ellipse cx="94" cy="86" rx="9" ry="11" fill="#fff"/>
      <circle cx="66" cy="88" r="5" fill="#2b2236"/><circle cx="96" cy="88" r="5" fill="#2b2236"/>
      <circle cx="68" cy="85" r="1.8" fill="#fff"/><circle cx="98" cy="85" r="1.8" fill="#fff"/></g>
    <ellipse cx="54" cy="102" rx="7" ry="4" fill="#ff8fa8" opacity=".55"/><ellipse cx="104" cy="102" rx="7" ry="4" fill="#ff8fa8" opacity=".55"/>
    <path d="M72 104 Q79 110 86 104" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M36 116 Q78 136 122 116 L122 128 Q78 148 36 128Z" fill="#c2485a"/>
    ${pad(78, 132)}
  </g>
  <g class="chr chr-fluff" data-chr="elif">
    <g fill="#fbf6f2" stroke="#e8dad3" stroke-width="2">
      <circle cx="168" cy="110" r="38"/><circle cx="140" cy="96" r="20"/><circle cx="196" cy="96" r="20"/><circle cx="150" cy="72" r="20"/>
      <circle cx="186" cy="72" r="20"/><circle cx="168" cy="62" r="20"/><circle cx="138" cy="122" r="18"/><circle cx="198" cy="122" r="18"/>
    </g>
    <circle cx="168" cy="102" r="34" fill="#fbf6f2"/>
    <g class="eyes"><ellipse cx="156" cy="98" rx="4" ry="5" fill="#3a2c3f"/><ellipse cx="180" cy="98" rx="4" ry="5" fill="#3a2c3f"/>
      <circle cx="157.5" cy="96.5" r="1.3" fill="#fff"/><circle cx="181.5" cy="96.5" r="1.3" fill="#fff"/></g>
    <ellipse cx="146" cy="110" rx="7" ry="4" fill="#ff9fb4" opacity=".6"/><ellipse cx="190" cy="110" rx="7" ry="4" fill="#ff9fb4" opacity=".6"/>
    <path d="M162 110 Q168 116 174 110" stroke="#3a2c3f" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${pad(168, 134)}
  </g>
</svg>`;
}

/** Menünün altındaki kamp ateşi. */
export function campfire() {
  return `<svg class="campfire" viewBox="0 0 240 150" aria-hidden="true">
  <circle cx="176" cy="112" r="46" fill="#ffb24d" opacity=".18" class="fire-glow"/>
  <g transform="translate(-6 12) scale(.82)">${duo({ controllers: false }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
  <g transform="translate(176 128)">
    <rect x="-24" y="-4" width="48" height="8" rx="4" fill="#6b4630" transform="rotate(14)"/>
    <rect x="-24" y="-4" width="48" height="8" rx="4" fill="#7d533a" transform="rotate(-14)"/>
    <path class="flame f1" d="M0 -6 C-16 -18 -10 -34 0 -50 C6 -36 18 -26 12 -10 C10 -6 4 -4 0 -6Z" fill="#ff8a3d"/>
    <path class="flame f2" d="M0 -6 C-8 -14 -6 -26 0 -34 C4 -26 10 -18 6 -10 C4 -6 2 -5 0 -6Z" fill="#ffd25e"/>
  </g>
  <g fill="#ff9fb4" class="float-hearts"><path d="M120 40 c-4 -6 -12 -2 -8 4 l8 7 l8 -7 c4 -6 -4 -10 -8 -4z"/><path d="M200 24 c-3 -5 -9 -2 -6 3 l6 5 l6 -5 c3 -5 -3 -8 -6 -3z"/></g>
</svg>`;
}

/** Logo: piksel kalp. */
export function pixelHeart(size = 40) {
  const map = ['.##...##.', '#xx#.#xx#', '#xwxxxxx#', '#xxxxxxx#', '.#xxxxx#.', '..#xxx#..', '...#x#...', '....#....'];
  const rects = map.flatMap((row, y) => [...row].map((c, x) => c === '.' ? '' :
    `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c === '#' ? '#5b2d63' : c === 'w' ? '#fff' : '#ef8fb7'}"/>`)).join('');
  return `<svg class="pixel-heart" width="${size}" height="${size * 8 / 9}" viewBox="0 0 9 8" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

/** Ekrana kalp/yıldız serpme efekti. */
export function burst(x, y, { count = 10, chars = ['♥'], spread = 90 } = {}) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'burst';
    el.textContent = chars[i % chars.length];
    const a = (Math.PI * 2 * i) / count + Math.random() * .6;
    const d = spread * (.5 + Math.random() * .7);
    el.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 40}px;--rot:${(Math.random() - .5) * 120}deg;font-size:${14 + Math.random() * 14}px`;
    document.body.append(el);
    setTimeout(() => el.remove(), 1100);
  }
}

/** Seviye atlama gibi büyük anlar için konfeti. */
export function confetti(n = 90) {
  const colors = ['#ef8fb7', '#ffd27a', '#9b7bc9', '#8fd3c1', '#ff9f6e', '#fff'];
  const box = document.createElement('div');
  box.className = 'confetti';
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * .6}s;animation-duration:${1.8 + Math.random() * 1.6}s;--sx:${(Math.random() - .5) * 160}px;transform:rotate(${Math.random() * 360}deg)`;
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4000);
}
