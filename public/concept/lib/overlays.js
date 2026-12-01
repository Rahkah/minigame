// Collage UI layer: DOM/SVG laid over the WebGL frame (title, chapter cards, Walkman, tide gauge, handwritten narration)
import { rng } from './style.js';

function el(parent, cls, style = {}, html = '') {
  const e = document.createElement('div'); e.className = cls; Object.assign(e.style, style); if (html) e.innerHTML = html; parent.appendChild(e); return e;
}
// torn edge: jagged polygon along the four sides of a rectangle
export function tornPath(seed = 1, jag = 2.4, n = 14) {
  const r = rng(seed); const pts = [];
  const j = () => r() * jag;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${j()}%`);
  for (let i = 1; i <= n; i++) pts.push(`${100 - j()}% ${(i / n) * 100}%`);
  for (let i = n - 1; i >= 0; i--) pts.push(`${(i / n) * 100}% ${100 - j()}%`);
  for (let i = n - 1; i >= 1; i--) pts.push(`${j()}% ${(i / n) * 100}%`);
  return `polygon(${pts.join(',')})`;
}
function paper(parent, { x, y, w, h, rot = 0, bg = '#f6ebd9', seed = 1, jag = 3, html = '', style = {}, inStyle = {} }) {
  const o = el(parent, 'paper', { left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`, ...style });
  el(o, 'in', { backgroundColor: bg, clipPath: tornPath(seed, jag), ...inStyle }, html);
  return o;
}
function tape(parent, x, y, rot, cls = '', w) { return el(parent, 'tape ' + cls, { left: x, top: y, transform: `rotate(${rot}deg)`, ...(w ? { width: w } : {}) }); }
function svg(parent, style, inner, vb) {
  const d = document.createElement('div'); d.style.position = 'absolute'; Object.assign(d.style, style);
  d.innerHTML = `<svg class="doodle" viewBox="${vb}" style="position:absolute;inset:0;width:100%;height:100%">${inner}</svg>`;
  parent.appendChild(d); return d;
}
// J-card: side tag + title, then two ruled handwritten lines
function jcard(o, { side = 'SIDE A', sideBg, title, line1, line2, style }) {
  return el(o, 'jcard', style,
    `<div style="font-size:1.15vw;white-space:nowrap"><span class="side"${sideBg ? ` style="background:${sideBg}"` : ''}>${side}</span>${title}</div>
     <div class="lines" style="margin-top:.5vw;height:3.3vw;font-family:'Caveat',cursive;font-weight:700;font-size:1.75vw;color:#2e6f8f;line-height:1.6vw">${line1}<br><span style="font-size:1.45vw;color:#e2332a">${line2}</span></div>`);
}

// Title: one letter per paper scrap, ransom-note style
function titleBlock(o, { x, y, s = 4.6, sub = 'SIDE A · SUMMER \'99' }) {
  const fonts = ['Abril Fatface', 'Archivo Black', 'Bungee', 'Permanent Marker', 'Abril Fatface', 'Special Elite', 'Archivo Black', 'Bungee', 'Abril Fatface'];
  const looks = [['#f6ebd9', '#2b2233'], ['#e2332a', '#fff3e0'], ['#2e8c8f', '#f6ebd9'], ['#ffd34d', '#2b2233'], ['#f6ebd9', '#e2332a'], ['#2b2233', '#f6ebd9'], ['#f28ca3', '#2b2233'], ['#f6ebd9', '#2e8c8f'], ['#e2332a', '#fff3e0']];
  const r = rng(99);
  'WATERLINE'.split('').forEach((c, i) => {
    const [bg, fg] = looks[i];
    const w = s * r.range(0.82, 1.0), h = s * r.range(1.02, 1.22);
    paper(o, { x: `calc(${x} + ${i * s * 0.86}vw)`, y: `calc(${y} + ${r.range(-0.5, 0.5)}vw)`, w: `${w}vw`, h: `${h}vw`, rot: r.range(-7, 7), bg, seed: 11 + i * 7, jag: 5,
      html: `<span style="font-family:'${fonts[i]}',serif;font-size:${s * 0.84}vw;color:${fg};line-height:1">${c}</span>` });
  });
  tape(o, `calc(${x} - 1vw)`, `calc(${y} - 0.7vw)`, -24, '', `${s * 1.2}vw`);
  tape(o, `calc(${x} + ${s * 6.4}vw)`, `calc(${y} + ${s * 1.05}vw)`, 14, 'blue', `${s * 1.3}vw`);
  if (sub) el(o, 'dymo teal', { left: `calc(${x} + ${s * 0.4}vw)`, top: `calc(${y} + ${s * 1.42}vw)`, transform: 'rotate(-1.5deg)', fontSize: `${s * 0.27}vw` }, sub);
}

const reel = (cx) => `<g transform="translate(${cx} 58)"><circle r="17" fill="#2b2233"/><circle r="11" fill="#f6ebd9"/>${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="-1.6" y="-11" width="3.2" height="6" fill="#2b2233" transform="rotate(${a})"/>`).join('')}<circle r="3.5" fill="#2b2233"/></g>`;

const builders = {
  'key-key'(o) {
    titleBlock(o, { x: '3.2vw', y: '76vh', s: 4.4 });
    jcard(o, { title: "SUMMER '99 · HERON BEND", line1: 'the last 40 days, on tape', line2: '→ for future me', style: { right: '3vw', top: '4.2vh', width: '20vw', transform: 'rotate(2.2deg)' } });
    tape(o, 'calc(100% - 13vw)', '3vh', 6, 'pink', '6vw');
    el(o, 'hand', { left: '4.5vw', top: '34vh', fontSize: '2.6vw', transform: 'rotate(-4deg)' }, 'The water will rise to this line.');
    svg(o, { left: '9vw', top: '40.5vh', width: '7vw', height: '12vh' }, `<path d="M8 6 C 18 30, 40 40, 50 78" stroke="#fff8ec" stroke-width="3.2"/><path d="M38 66 L 50 80 L 58 62" stroke="#fff8ec" stroke-width="3.2"/>`, '0 0 70 90');
    el(o, 'stamp', { left: '19vw', top: '44vh', fontSize: '1.3vw', transform: 'rotate(-6deg)', background: '#fff8ec', mixBlendMode: 'normal' }, '▼ 156.5 M');
  },
  portrait(o) {
    el(o, 'jcard', { left: '5vw', top: '4.5vw', width: '62vw', padding: '2.2vw 3vw', transform: 'rotate(-2deg)' },
      `<div style="font-size:4.2vw;display:flex;align-items:center;white-space:nowrap"><span class="side" style="font-size:3.2vw;padding:.4vw 1.6vw;margin-right:2vw">SIDE A</span>02 · SODA</div>
       <div style="font-family:'Caveat',cursive;font-weight:700;font-size:6.4vw;color:#2e6f8f;margin-top:.6vw;white-space:nowrap">31 days until the flood</div>`);
    tape(o, '48vw', '2.5vw', 14, 'blue', '16vw');
    // tide gauge
    const gx = 85, gTop = 30, gH = 36;
    const lvl = 145, line = 156.5, toY = (v) => (1 - (v - 138) / 22) * 100;
    const scrY = (v) => gTop + gH * (toY(v) + 4) / 108;
    let marks = '';
    for (let v = 140; v <= 160; v += 1) marks += `<rect x="0" y="${toY(v) - 1.2}" width="${v % 5 === 0 ? 20 : 12}" height="2.4" fill="${v % 5 === 0 ? '#2b2233' : '#e2332a'}"/>`;
    const g = svg(o, { left: `${gx}vw`, top: `${gTop}vh`, width: '9vw', height: `${gH}vh` },
      `<rect x="0" y="0" width="30" height="100" fill="#fff8ec" stroke="#2b2233" stroke-width="2"/>
       <rect x="0" y="${toY(lvl)}" width="30" height="${100 - toY(lvl)}" fill="#7fd1c1" opacity=".9"/>
       ${marks}
       <path d="M-6 ${toY(line)} L 36 ${toY(line)}" stroke="#e2332a" stroke-width="4"/>`, '-8 -4 46 108');
    g.querySelector('svg').setAttribute('preserveAspectRatio', 'none');
    g.style.filter = 'drop-shadow(1vw 1vw 0 rgba(43,34,51,.35))';
    el(o, 'dymo', { right: '17vw', top: `calc(${scrY(line)}vh - 3.2vw)`, fontSize: '3.6vw', letterSpacing: '.12em', padding: '.6vw 1.6vw' }, '▼156.5');
    el(o, 'dymo teal', { right: '17vw', top: `calc(${scrY(lvl)}vh - 3.2vw)`, fontSize: '3.6vw', letterSpacing: '.12em', padding: '.6vw 1.6vw' }, '145.0');
    // narration written into the world
    el(o, 'hand', { left: '27vw', top: '18vh', fontSize: '6.8vw', transform: 'rotate(-3deg)', lineHeight: '1.1' }, 'Grandma says the cicadas<br>sing loudest right before<br>&nbsp;&nbsp;the water comes.');
    // sound source marker
    svg(o, { left: '27vw', top: '33vh', width: '12vw', height: '6vh' }, `<path d="M10 40 Q 20 25 10 10" stroke="#fff8ec" stroke-width="3.5"/><path d="M22 48 Q 38 25 22 2" stroke="#fff8ec" stroke-width="3.5"/><path d="M34 56 Q 56 25 34 -6" stroke="#fff8ec" stroke-width="3.5"/>`, '0 0 60 50');
    el(o, 'dymo', { left: '5vw', top: '41vh', fontSize: '3.2vw', letterSpacing: '.14em', transform: 'rotate(-4deg)' }, 'CICADAS · NOT YET');
    // Walkman
    svg(o, { left: '6vw', bottom: '2.5vh', width: '88vw', height: '19vh', filter: 'drop-shadow(1vw 1.2vw 0 rgba(43,34,51,.4))' },
      `<rect x="2" y="6" width="300" height="118" rx="12" fill="#ffd34d" stroke="#2b2233" stroke-width="3"/>
       <rect x="14" y="18" width="190" height="94" rx="8" fill="#2b2233"/>
       <rect x="22" y="26" width="174" height="78" rx="6" fill="#f6ebd9"/>
       <rect x="22" y="26" width="174" height="18" fill="#e2332a"/>
       <text x="30" y="40" font-family="Special Elite" font-size="12" fill="#fff">SIDE A · C-60</text>
       <rect x="52" y="42" width="114" height="34" rx="16" fill="#3f8d9b"/>
       ${reel(82)}${reel(136)}
       <text x="30" y="99" font-family="Caveat" font-weight="700" font-size="17" fill="#2e6f8f">heron bend · summer</text>
       <circle cx="252" cy="52" r="30" fill="#e2332a" stroke="#2b2233" stroke-width="3"/>
       <text x="252" y="58" text-anchor="middle" font-family="Special Elite" font-size="16" fill="#fff">REC</text>
       <rect x="218" y="92" width="68" height="22" rx="4" fill="#2b2233"/>
       <text x="252" y="108" text-anchor="middle" font-family="Special Elite" font-size="15" fill="#7fd1c1">00:42</text>`, '0 0 304 130');
    el(o, 'hand', { left: '8vw', bottom: '22.5vh', fontSize: '5.6vw', transform: 'rotate(-2deg)' }, 'hold REC to keep this moment ↘');
  },
  room(o) {
    jcard(o, { side: 'SIDE B', title: '05 · THE NIGHT BEFORE', line1: 'Aug 14 · 155.9 m', line2: 'only 0.6 m to go', style: { left: '2.6vw', top: '4vh', width: '21vw', transform: 'rotate(-1.8deg)' } });
    tape(o, '17vw', '2.6vh', 12, 'blue', '6vw');
    el(o, 'dymo ink', { right: '3vw', bottom: '4.5vh', fontSize: '1.1vw', transform: 'rotate(1.5deg)' }, '● REC  CEILING FAN / FLOOR FAN / WINDOW');
  },
  concert(o) {
    jcard(o, { side: 'SIDE B', title: '04 · THE LAST SHOW', line1: 'Aug 8 · 153.0 m', line2: 'the water reached the stage', style: { left: '2.6vw', top: '4vh', width: '21vw', transform: 'rotate(-1.8deg)' } });
    tape(o, '17vw', '2.6vh', 12, 'pink', '6vw');
    el(o, 'hand', { left: '5vw', top: '61vh', fontSize: '3.6vw', transform: 'rotate(-5deg)', color: '#3ff0e0', textShadow: '0 0 .8vw rgba(63,240,224,.6), .15vw .15vw 0 #1e1a33' }, 'If the water comes tomorrow —');
    el(o, 'hand', { left: '12vw', top: '71vh', fontSize: '4vw', transform: 'rotate(-3deg)', color: '#ffd27a', textShadow: '0 0 .8vw rgba(255,210,122,.6), .15vw .15vw 0 #1e1a33' }, "let's finish tonight's song.");
    el(o, 'abs', { right: '6vw', top: '14vh', fontFamily: '"Bungee"', fontSize: '5.6vw', color: '#ff5fc8', transform: 'rotate(8deg)', textShadow: '.35vw .35vw 0 #1e1a33' }, 'BOOM!');
    el(o, 'abs', { right: '12vw', top: '28vh', fontFamily: '"Bungee"', fontSize: '3.4vw', color: '#3ff0e0', transform: 'rotate(-6deg)', textShadow: '.3vw .3vw 0 #1e1a33' }, 'CRASH—');
    el(o, 'dymo', { right: '3vw', bottom: '5vh', fontSize: '1.1vw', transform: 'rotate(-1.5deg)' }, '● REC  03:12');
  },
  underwater(o) {
    jcard(o, { side: 'EPILOGUE', sideBg: '#2e8c8f', title: 'TWENTY YEARS LATER', line1: 'Aug 2019 · 7 m down', line2: 'the surface is the line', style: { left: '2.6vw', top: '4vh', width: '21vw', transform: 'rotate(-1.8deg)' } });
    tape(o, '17vw', '2.6vh', 12, 'blue', '6vw');
    el(o, 'hand', { right: '6vw', top: '16vh', fontSize: '2.9vw', transform: 'rotate(-2deg)', textAlign: 'right' }, "Grandma's studio<br>is still on the first row.");
    el(o, 'dymo teal', { right: '3vw', bottom: '5vh', fontSize: '1.1vw', transform: 'rotate(-1.5deg)' }, '▶ PLAY  SIDE A');
  },
};

export function overlayFor(name, root) { builders[name]?.(root); }
export { el, paper, tape, svg, titleBlock };
