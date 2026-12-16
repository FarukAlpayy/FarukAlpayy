// Bizim odamız: sitenin ana ekranı. Odadaki her eşya bir bölümü açar.
import { db, imageUrl } from '../db.js';
import { esc, me, daysTogether, today, avgRating, fmtScore, toast } from '../ui.js';
import { evaluate } from './achievements.js';
import { other } from '../config.js';

export const SECTIONS = [
  ['fotograflar', '📸', 'Fotoğraf albümü'],
  ['anilar', '📦', 'Anı albümü'],
  ['filmler', '🎬', 'Film & dizi'],
  ['oyunlar', '🎮', 'Oyunlar'],
  ['kitaplar', '📚', 'Kitaplar'],
  ['cark', '🎡', 'Seçim çarkı'],
  ['bugun', '🌤️', 'Bugün ne yapalım?'],
  ['yapilacaklar', '🗒️', 'Yapılacaklar'],
  ['defter', '📓', 'Not defteri'],
  ['notlar', '💌', 'Birbirimize notlar'],
  ['kapsul', '⏳', 'Zaman kapsülü'],
  ['sozluk', '🔤', 'Bizim sözlüğümüz'],
  ['basarimlar', '🏆', 'Başarımlar'],
  ['puanlar', '⭐', 'Puanlarımız'],
];

const CAT_LINES = [
  'Miyav. (Çeviri: Elif ve Faruk çok tatlı.)',
  'Prrr… bu oda sevgi kokuyor.',
  'Mama saati değil mi? Peki, o zaman bir film açın.',
  'Kedi onayı: bu çift 10/10.',
  'Uyuyorum ama sizi duyuyorum 😼',
  'Bugün birbirinize not bıraktınız mı?',
];

function sky() {
  const h = new Date().getHours();
  if (h >= 7 && h < 17) return { top: '#8ecdf5', bot: '#d9f0ff', body: '#ffe27a', night: false };
  if (h >= 17 && h < 20) return { top: '#f7a06b', bot: '#ffd7a8', body: '#ffb35c', night: false };
  if (h >= 5 && h < 7) return { top: '#f7b2c4', bot: '#ffe3c7', body: '#ffd08a', night: false };
  return { top: '#0f1f45', bot: '#2b3f7a', body: '#f4f1d0', night: true };
}

const label = (x, y, text) => {
  const w = text.length * 8.6 + 26;
  return `<g class="lbl" transform="translate(${x - w / 2} ${y})"><rect width="${w}" height="30" rx="15"/><text x="${w / 2}" y="20">${esc(text)}</text></g>`;
};

export async function renderRoom(host) {
  const [photos, movies, games, books, letters, capsules] = await Promise.all(['photos', 'movies', 'games', 'books', 'letters', 'capsules'].map((s) => db.list(s)));
  const ach = await evaluate();
  const trophies = ach.filter((a) => a.unlocked).length;
  const unread = letters.filter((l) => l.to === me() && !l.readAt).length;
  const t = today();
  const capReady = capsules.some((c) => c.openAt <= t && !c.openedAt && (c.to === 'both' || c.to === me() || c.from === me()));
  const nextMovie = movies.filter((m) => m.status !== 'watched').sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  const playing = games.find((g) => g.status === 'playing');
  const rated = [...movies, ...games, ...books].map(avgRating).filter(Boolean);
  const overall = rated.length ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10 : null;
  const mini = photos.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 4);
  const days = daysTogether();
  const month = new Date().toLocaleDateString('tr-TR', { month: 'long' }).toLocaleUpperCase('tr-TR');
  const S = sky();
  const bookColors = ['#e05d7b', '#3f7fe0', '#f4a261', '#5f9a84', '#9b6bd3', '#e2a93b', '#2a9d8f', '#d1495b', '#6d597a', '#457b9d'];

  host.innerHTML = `
  <div class="room-scroll" id="room-scroll">
  <svg class="room" viewBox="0 0 1600 900" role="img" aria-label="Bizim odamız">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.top}"/><stop offset="1" stop-color="${S.bot}"/></linearGradient>
      <radialGradient id="lampglow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
      <pattern id="paper" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="2.2" class="wp-dot"/><circle cx="0" cy="0" r="2.2" class="wp-dot"/><circle cx="40" cy="40" r="2.2" class="wp-dot"/></pattern>
      <pattern id="corkp" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#c99a68"/><circle cx="3" cy="4" r="1.3" fill="#a87a4b"/><circle cx="10" cy="10" r="1" fill="#b98b5a"/></pattern>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity=".18"/></filter>
    </defs>

    <!-- duvar ve zemin -->
    <rect width="1600" height="660" class="wall"/><rect width="1600" height="660" fill="url(#paper)"/>
    <rect y="660" width="1600" height="240" class="floor"/>
    ${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 200 - 60}" y1="660" x2="${i * 200 - 160}" y2="900" class="plank"/>`).join('')}
    <rect y="648" width="1600" height="16" class="base"/>
    <ellipse cx="820" cy="800" rx="360" ry="78" class="rug"/><ellipse cx="820" cy="800" rx="300" ry="56" class="rug2"/>

    <!-- PENCERE: bugün ne yapalım -->
    <g class="obj" data-go="bugun" tabindex="0">
      <rect x="78" y="70" width="284" height="274" rx="10" class="wood"/>
      <rect x="94" y="86" width="252" height="242" fill="url(#sky)"/>
      ${S.night
        ? `<circle cx="290" cy="130" r="22" fill="${S.body}"/><circle cx="300" cy="124" r="20" fill="url(#sky)"/>${Array.from({ length: 14 }, (_, i) => `<circle cx="${110 + ((i * 53) % 220)}" cy="${100 + ((i * 37) % 190)}" r="${1 + (i % 3) * 0.7}" fill="#fff" class="star" style="animation-delay:${i * 0.3}s"/>`).join('')}`
        : `<circle cx="280" cy="140" r="26" fill="${S.body}"/><g class="cloud"><ellipse cx="160" cy="150" rx="34" ry="14" fill="#fff" opacity=".9"/><ellipse cx="185" cy="140" rx="24" ry="14" fill="#fff" opacity=".9"/></g><g class="cloud c2"><ellipse cx="230" cy="230" rx="30" ry="11" fill="#fff" opacity=".8"/></g>`}
      <path d="M94 270 Q150 240 210 262 T346 250 V328 H94Z" class="hill"/>
      <rect x="216" y="86" width="8" height="242" class="wood"/><rect x="94" y="203" width="252" height="8" class="wood"/>
      <path d="M70 60 Q110 200 88 350 L60 350 Z" class="curtain"/><path d="M370 60 Q330 200 352 350 L380 350 Z" class="curtain"/>
      <rect x="60" y="52" width="320" height="12" rx="6" class="wood2"/>
      <rect x="66" y="344" width="308" height="14" rx="5" class="wood2"/>
      ${label(220, 368, 'Bugün ne yapalım?')}
    </g>

    <!-- bitki -->
    <g class="deco plant"><path d="M30 690 L44 760 H96 L110 690Z" class="pot"/><path d="M70 690 C40 640 20 600 36 560 C60 600 70 640 70 690Z M70 690 C90 630 110 600 132 590 C120 640 100 670 70 690Z M70 690 C66 620 76 570 96 540 C100 600 88 650 70 690Z" class="leaf"/></g>

    <!-- MASA -->
    <rect x="150" y="520" width="350" height="18" rx="6" class="wood2"/>
    <rect x="166" y="538" width="14" height="150" class="wood"/><rect x="470" y="538" width="14" height="150" class="wood"/>
    <rect x="330" y="540" width="154" height="70" rx="4" class="wood"/><circle cx="407" cy="575" r="5" class="knob"/>

    <!-- LAMBA: temayı değiştirir -->
    <g class="obj lamp" data-act="lamp" tabindex="0">
      <ellipse cx="200" cy="470" rx="140" ry="110" fill="url(#lampglow)" class="glow"/>
      <rect x="180" y="508" width="44" height="12" rx="5" class="metal"/><rect x="198" y="440" width="7" height="70" class="metal"/>
      <path d="M168 448 L236 448 L220 398 L184 398Z" class="shade"/>
      ${label(110, 452, 'Lamba')}
    </g>

    <!-- DEFTER -->
    <g class="obj" data-go="defter" tabindex="0">
      <g transform="rotate(-8 300 505)"><rect x="252" y="488" width="104" height="30" rx="4" fill="#5f9a84"/><rect x="258" y="490" width="96" height="24" rx="3" fill="#fffaf0"/>
      ${Array.from({ length: 7 }, (_, i) => `<circle cx="${264 + i * 13}" cy="490" r="3" fill="none" stroke="#777" stroke-width="2"/>`).join('')}
      <text x="306" y="508" text-anchor="middle" class="hand-svg" font-size="15">defterimiz</text></g>
      ${label(286, 448, 'Not defteri')}
    </g>

    <!-- ZARFLAR: notlar -->
    <g class="obj" data-go="notlar" tabindex="0">
      <g transform="rotate(6 420 500)" class="${unread ? 'wiggle' : ''}">
        <rect x="372" y="478" width="92" height="40" rx="4" fill="#fff3e0" stroke="#e8c9a6"/><path d="M372 478 L418 503 L464 478" fill="none" stroke="#e8c9a6" stroke-width="2"/>
        <circle cx="418" cy="503" r="9" fill="#e05d7b"/><text x="418" y="507" text-anchor="middle" font-size="10" fill="#fff">♥</text>
      </g>
      ${unread ? `<g class="badge-dot"><circle cx="468" cy="474" r="14" fill="#e05d7b"/><text x="468" y="479" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">${unread}</text></g>` : ''}
      ${label(440, 412, unread ? `${unread} yeni not!` : 'Notlarımız')}
    </g>

    <!-- MANTAR PANO: fotoğraf albümü -->
    <g class="obj" data-go="fotograflar" tabindex="0">
      <rect x="430" y="80" width="340" height="250" rx="8" class="wood"/><rect x="442" y="92" width="316" height="226" fill="url(#corkp)"/>
      ${[0, 1, 2, 3].map((i) => {
        const p = mini[i];
        const [x, y, r] = [[462, 108, -6], [590, 100, 4], [478, 210, 5], [616, 206, -4]][i];
        return `<g transform="rotate(${r} ${x + 55} ${y + 50})" filter="url(#soft)"><rect x="${x}" y="${y}" width="110" height="${p ? 104 : 96}" fill="#fff"/>
          ${p ? `<image data-img-id="${p.image}" x="${x + 7}" y="${y + 7}" width="96" height="76" preserveAspectRatio="xMidYMid slice"/>` : `<rect x="${x + 7}" y="${y + 7}" width="96" height="70" fill="${['#f9c5d1', '#bfe0ff', '#ffe3a3', '#c7f0d8'][i]}"/>`}
          <circle cx="${x + 55}" cy="${y + 2}" r="6" fill="${['#e05d7b', '#3f7fe0', '#e2a93b', '#5f9a84'][i]}"/></g>`;
      }).join('')}
      ${label(600, 340, 'Fotoğraf albümümüz')}
    </g>

    <!-- TAKVİM: yapılacaklar -->
    <g class="obj" data-go="yapilacaklar" tabindex="0">
      <rect x="800" y="86" width="140" height="170" rx="8" fill="#fffdf7" filter="url(#soft)"/><rect x="800" y="86" width="140" height="40" rx="8" fill="#e05d7b"/><rect x="800" y="112" width="140" height="14" fill="#e05d7b"/>
      <circle cx="830" cy="86" r="5" fill="#555"/><circle cx="910" cy="86" r="5" fill="#555"/>
      <text x="870" y="113" text-anchor="middle" fill="#fff" font-weight="800" font-size="16">${esc(month)}</text>
      <text x="870" y="188" text-anchor="middle" class="cal-num">${days}</text>
      <text x="870" y="214" text-anchor="middle" font-size="13" font-weight="700" fill="#8a7563">gündür biz</text>
      <text x="870" y="240" text-anchor="middle" font-size="12" fill="#b39c88">yapılacaklar ✓</text>
      ${label(870, 266, 'Planlarımız')}
    </g>

    <!-- ÇARK -->
    <g class="obj" data-go="cark" tabindex="0">
      <g class="mini-wheel" style="transform-origin:1050px 180px">
        ${Array.from({ length: 8 }, (_, i) => {
          const a1 = (i * 45 * Math.PI) / 180, a2 = ((i + 1) * 45 * Math.PI) / 180;
          return `<path d="M1050 180 L${1050 + Math.sin(a1) * 78} ${180 - Math.cos(a1) * 78} A78 78 0 0 1 ${1050 + Math.sin(a2) * 78} ${180 - Math.cos(a2) * 78}Z" fill="${bookColors[i]}" stroke="#fff" stroke-width="2"/>`;
        }).join('')}
      </g>
      <circle cx="1050" cy="180" r="82" fill="none" class="wood-stroke"/><circle cx="1050" cy="180" r="14" fill="#fff8e8" stroke="#a0714f" stroke-width="3"/>
      <path d="M1040 92 L1060 92 L1050 112Z" fill="#2d2219"/>
      ${label(1050, 272, 'Seçim çarkı')}
    </g>

    <!-- YILDIZ ÇERÇEVE: puanlar -->
    <g class="obj" data-go="puanlar" tabindex="0">
      <rect x="1168" y="84" width="150" height="124" rx="6" class="wood"/><rect x="1178" y="94" width="130" height="104" fill="#2d2219"/>
      <path d="M1243 104 l9 19 21 3 -15 15 4 21 -19 -10 -19 10 4 -21 -15 -15 21 -3z" fill="#ffd34d"/>
      <text x="1243" y="188" text-anchor="middle" fill="#ffd34d" font-weight="800" font-size="20">${overall == null ? '★ ★ ★' : '♥ ' + fmtScore(overall)}</text>
      ${label(1243, 216, 'Puanlarımız')}
    </g>

    <!-- KUPA RAFI: başarımlar -->
    <g class="obj" data-go="basarimlar" tabindex="0">
      <rect x="1140" y="330" width="210" height="12" rx="4" class="wood2"/>
      ${Array.from({ length: Math.min(5, Math.max(1, trophies)) }, (_, i) => {
        const x = 1162 + i * 40, on = i < trophies;
        return `<g opacity="${on ? 1 : 0.35}"><path d="M${x} ${292} h28 v10 c0 12 -8 18 -14 18 s-14 -6 -14 -18z" fill="${on ? '#ffc93c' : '#bbb'}"/><rect x="${x + 10}" y="318" width="8" height="6" fill="${on ? '#e2a93b' : '#aaa'}"/><rect x="${x + 4}" y="324" width="20" height="6" rx="2" fill="${on ? '#c98b17' : '#999'}"/></g>`;
      }).join('')}
      <text x="1245" y="362" text-anchor="middle" font-size="13" font-weight="800" class="svg-muted">${trophies} rozet</text>
      ${label(1245, 380, 'Başarımlarımız')}
    </g>

    <!-- KİTAPLIK -->
    <g class="obj" data-go="kitaplar" tabindex="0">
      <rect x="1392" y="170" width="180" height="590" rx="6" class="wood"/><rect x="1404" y="182" width="156" height="566" class="wood-dark"/>
      ${[0, 1, 2, 3].map((s) => {
        const y = 330 + s * 140;
        let x = 1408;
        const spines = Array.from({ length: 7 }, (_, i) => {
          const w = 14 + ((i * 7 + s * 3) % 3) * 5, h = 84 + ((i * 13 + s * 5) % 4) * 9;
          const out = `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="2" fill="${bookColors[(i + s * 3) % bookColors.length]}"/>`;
          x += w + 2;
          return x > 1556 ? '' : out;
        }).join('');
        return spines + `<rect x="1404" y="${y}" width="156" height="10" class="wood2"/>`;
      }).join('')}
      ${label(1482, 770, 'Kitaplığımız')}
    </g>

    <!-- SÖZLÜK: kitaplığın üstünde -->
    <g class="obj" data-go="sozluk" tabindex="0">
      <rect x="1410" y="136" width="128" height="34" rx="4" fill="#b23a48"/><rect x="1410" y="160" width="128" height="10" fill="#fff6e6"/>
      <text x="1474" y="157" text-anchor="middle" fill="#ffd98a" font-weight="800" font-size="14" letter-spacing="1">SÖZLÜK</text>
      ${label(1474, 98, 'Bizim sözlüğümüz')}
    </g>

    <!-- TV DOLABI + TV: filmler -->
    <rect x="590" y="560" width="440" height="128" rx="8" class="wood2"/><rect x="608" y="578" width="190" height="92" rx="4" class="wood-dark"/><rect x="814" y="578" width="198" height="92" rx="4" class="wood"/>
    <circle cx="913" cy="624" r="5" class="knob"/>
    <g class="obj" data-go="filmler" tabindex="0">
      <rect x="630" y="360" width="360" height="200" rx="14" fill="#2b2b33"/><rect x="646" y="374" width="328" height="164" rx="6" class="tv-screen-svg"/>
      ${nextMovie
        ? `<text x="810" y="440" text-anchor="middle" font-size="13" fill="#ffd98a" font-weight="800" letter-spacing="2">SIRADAKİ FİLMİMİZ</text><text x="810" y="474" text-anchor="middle" font-size="24" fill="#fff" font-weight="800">${esc(nextMovie.title.length > 22 ? nextMovie.title.slice(0, 21) + '…' : nextMovie.title)}</text>`
        : '<text x="810" y="462" text-anchor="middle" font-size="20" fill="#cfd8ff" font-weight="700">🍿 Film gecesi?</text>'}
      <rect x="790" y="548" width="40" height="12" fill="#2b2b33"/>
      ${label(810, 326, 'Film & dizi kütüphanemiz')}
    </g>

    <!-- KONSOL: oyunlar -->
    <g class="obj" data-go="oyunlar" tabindex="0">
      <rect x="622" y="620" width="160" height="40" rx="8" fill="#f4f1ea"/><rect x="636" y="630" width="70" height="6" rx="3" fill="#c9c3b6"/>
      <circle cx="760" cy="640" r="6" fill="${playing ? '#3ddc84' : '#c9c3b6'}" class="${playing ? 'blink' : ''}"/>
      <g transform="rotate(-12 690 760)"><rect x="650" y="744" width="76" height="34" rx="16" fill="#3f7fe0"/><circle cx="668" cy="761" r="6" fill="#2a5fb0"/><circle cx="708" cy="755" r="4" fill="#ffd34d"/><circle cx="716" cy="765" r="4" fill="#ff6b6b"/></g>
      <g transform="rotate(10 790 770)"><rect x="752" y="752" width="76" height="34" rx="16" fill="#e05d7b"/><circle cx="770" cy="769" r="6" fill="#b8445f"/><circle cx="810" cy="763" r="4" fill="#ffd34d"/><circle cx="818" cy="773" r="4" fill="#5fd38d"/></g>
      ${label(740, 702, playing ? `Şu an: ${playing.title.length > 16 ? playing.title.slice(0, 15) + '…' : playing.title}` : 'Oyunlarımız')}
    </g>

    <!-- AYAKKABI KUTUSU: anı albümü -->
    <g class="obj" data-go="anilar" tabindex="0">
      <rect x="436" y="728" width="62" height="48" fill="#fff" transform="rotate(-14 467 752)"/><rect x="442" y="734" width="50" height="34" fill="#bfe0ff" transform="rotate(-14 467 752)"/>
      <rect x="500" y="722" width="62" height="48" fill="#fff" transform="rotate(9 531 746)"/><rect x="506" y="728" width="50" height="34" fill="#f9c5d1" transform="rotate(9 531 746)"/>
      <rect x="420" y="760" width="170" height="70" rx="6" fill="#e8a87c"/><rect x="420" y="760" width="170" height="14" fill="#d48d5f"/>
      <rect x="560" y="722" width="120" height="22" rx="4" fill="#f0b98e" transform="rotate(24 600 733)"/>
      <text x="505" y="808" text-anchor="middle" class="hand-svg" font-size="20" fill="#7a4a2a">anılar</text>
      ${label(505, 844, 'Anı albümümüz')}
    </g>

    <!-- SANDIK: zaman kapsülü -->
    <g class="obj" data-go="kapsul" tabindex="0">
      ${capReady ? '<ellipse cx="1220" cy="700" rx="140" ry="70" fill="#ffe27a" opacity=".45" class="pulse"/>' : ''}
      <path d="M1110 690 Q1220 620 1330 690 V700 H1110Z" fill="#8b5a3c"/><rect x="1110" y="700" width="220" height="110" rx="8" fill="#a0694a"/>
      <rect x="1110" y="700" width="220" height="14" fill="#7a4a2e"/><rect x="1150" y="690" width="14" height="120" fill="#c7a35a"/><rect x="1276" y="690" width="14" height="120" fill="#c7a35a"/>
      <rect x="1205" y="712" width="30" height="36" rx="5" fill="#e2c26b"/><circle cx="1220" cy="728" r="5" fill="#7a4a2e"/>
      ${label(1220, 826, capReady ? '✨ Bir kapsül açılmaya hazır!' : 'Zaman kapsülü')}
    </g>

    <!-- KEDİ -->
    <g class="obj cat" data-act="cat" tabindex="0">
      <ellipse cx="1010" cy="808" rx="58" ry="26" fill="#f4a261"/><circle cx="1058" cy="790" r="22" fill="#f4a261"/>
      <path d="M1044 774 L1048 758 L1058 770Z M1064 770 L1074 758 L1074 776Z" fill="#f4a261"/>
      <path d="M1050 792 q4 3 8 0 M1062 792 q4 3 8 0" stroke="#5a3a22" stroke-width="2" fill="none"/>
      <path d="M956 812 q-30 -6 -24 -30" stroke="#f4a261" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M990 796 q6 -6 12 0 M1012 800 q6 -6 12 0" stroke="#e08a45" stroke-width="3" fill="none"/>
      <text x="1086" y="772" class="zzz" font-size="16" fill="#8a7563">z</text>
    </g>
  </svg>
  </div>

  <div class="room-hud">
    <div class="hud-card"><b>${days}</b><span>gündür<br>birlikteyiz</span></div>
    <p class="hud-hint">Odadaki eşyalara dokun 👆 ${unread ? `· <a href="#notlar">💌 ${other(me()).name} sana not bıraktı!</a>` : ''}</p>
  </div>`;

  // Panodaki küçük fotoğraflar
  for (const im of host.querySelectorAll('image[data-img-id]')) imageUrl(im.dataset.imgId).then((u) => u && im.setAttribute('href', u));

  // Telefonda odanın ortasından başla
  const sc = host.querySelector('#room-scroll');
  requestAnimationFrame(() => { if (sc.scrollWidth > sc.clientWidth && !sc.dataset.init) { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; sc.dataset.init = 1; } });

  for (const g of host.querySelectorAll('.obj')) {
    const go = () => {
      if (g.dataset.go) {
        const r = g.getBoundingClientRect();
        document.documentElement.style.setProperty('--ox', `${r.left + r.width / 2}px`);
        document.documentElement.style.setProperty('--oy', `${r.top + r.height / 2}px`);
        location.hash = g.dataset.go;
      } else if (g.dataset.act === 'lamp') {
        document.getElementById('theme-btn').click();
      } else if (g.dataset.act === 'cat') {
        g.classList.remove('purr'); void g.getBBox(); g.classList.add('purr');
        toast('🐱 ' + CAT_LINES[Math.floor(Math.random() * CAT_LINES.length)]);
      }
    };
    g.addEventListener('click', go);
    g.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go()));
  }
}
