// 拼贴 UI 层：DOM 叠在 WebGL 画面上（标题、章节标签、录音机、水尺、手写旁白）
import { rng } from './style.js';

function el(parent, cls, style = {}, html = '') {
  const e = document.createElement('div'); e.className = cls; Object.assign(e.style, style); if (html) e.innerHTML = html; parent.appendChild(e); return e;
}
// 撕纸边：沿矩形四边生成锯齿多边形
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

// 标题：三个字各贴在一张撕纸上
function titleBlock(o, { x, y, s = 7.2, sub = true }) {
  const chars = [['水', '#f6ebd9', '#2b2233', -5], ['位', '#e2332a', '#fff3e0', 3], ['线', '#2e8c8f', '#f6ebd9', -2]];
  chars.forEach(([c, bg, fg, rot], i) => {
    paper(o, { x: `calc(${x} + ${i * s * 0.92}vw)`, y: `calc(${y} + ${i === 1 ? -0.6 : 0.3 * i}vw)`, w: `${s}vw`, h: `${s * 1.05}vw`, rot, bg, seed: 11 + i * 7, jag: 4,
      html: `<span style="font-family:'Ma Shan Zheng',serif;font-size:${s * 0.78}vw;color:${fg};line-height:1;transform:translateY(-.3vw)">${c}</span>` });
  });
  tape(o, `calc(${x} - 1vw)`, `calc(${y} - 0.6vw)`, -28, '', `${s * 0.7}vw`);
  tape(o, `calc(${x} + ${s * 2.2}vw)`, `calc(${y} + ${s * 0.86}vw)`, 18, 'blue', `${s * 0.75}vw`);
  if (sub) el(o, 'dymo teal', { left: `calc(${x} + ${s * 0.3}vw)`, top: `calc(${y} + ${s * 1.12}vw)`, transform: 'rotate(-1.5deg)', fontSize: `${s * 0.2}vw` }, 'WATERLINE');
}

const builders = {
  'key-key'(o) {
    titleBlock(o, { x: '3.2vw', y: '73vh', s: 7.0 });
    // 右上：磁带 J 卡
    el(o, 'jcard', { right: '3vw', top: '4.2vh', width: '19vw', transform: 'rotate(2.2deg)' },
      `<div style="font-size:1.15vw"><span class="side">SIDE A</span>2002 夏 · 鹭溪镇</div>
       <div class="lines" style="margin-top:.5vw;height:3.3vw;font-family:'Long Cang',cursive;font-size:1.75vw;color:#2e6f8f;line-height:1.6vw;padding-top:.05vw">最后四十天的声音<br><span style="font-size:1.4vw;color:#e2332a">→ 录给将来的我</span></div>`);
    tape(o, 'calc(100% - 13vw)', '3vh', 6, 'pink', '6vw');
    // 手写旁注 + 箭头指向红线
    el(o, 'hand', { left: '4.5vw', top: '35vh', fontSize: '2.5vw', transform: 'rotate(-4deg)' }, '水会涨到这条线。');
    svg(o, { left: '9vw', top: '40.5vh', width: '7vw', height: '12vh' }, `<path d="M8 6 C 18 30, 40 40, 50 78" stroke="#fff8ec" stroke-width="3.2"/><path d="M38 66 L 50 80 L 58 62" stroke="#fff8ec" stroke-width="3.2"/>`, '0 0 70 90');
    el(o, 'stamp', { left: '19vw', top: '44vh', fontSize: '1.3vw', transform: 'rotate(-6deg)', background: '#fff8ec', mixBlendMode: 'normal' }, '▼ 156.5 m');
  },
  portrait(o) {
    // 章节 J 卡
    el(o, 'jcard', { left: '5vw', top: '4.5vw', width: '60vw', padding: '2.2vw 3vw', transform: 'rotate(-2deg)' },
      `<div style="font-size:4vw;display:flex;align-items:center"><span class="side" style="font-size:3.2vw;padding:.4vw 1.6vw;margin-right:2vw">SIDE A</span>02 · 汽水</div>
       <div style="font-family:'Long Cang',cursive;font-size:5.4vw;color:#2e6f8f;margin-top:1vw;white-space:nowrap">距离蓄水，还有 31 天</div>`);
    tape(o, '46vw', '2.5vw', 14, 'blue', '16vw');
    // 水尺（立在画面右侧的测量杆）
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
    // 世界里的手写旁白（伊迪·芬奇式）
    el(o, 'hand', { left: '30vw', top: '19vh', fontSize: '6.4vw', transform: 'rotate(-3deg)', lineHeight: '1.25' }, '外婆说，涨水之前<br>&nbsp;&nbsp;&nbsp;蝉会叫得特别响。');
    // 声源标记（树上的蝉）
    svg(o, { left: '27vw', top: '27vh', width: '12vw', height: '6vh' }, `<path d="M10 40 Q 20 25 10 10" stroke="#fff8ec" stroke-width="3.5"/><path d="M22 48 Q 38 25 22 2" stroke="#fff8ec" stroke-width="3.5"/><path d="M34 56 Q 56 25 34 -6" stroke="#fff8ec" stroke-width="3.5"/>`, '0 0 60 50');
    el(o, 'dymo', { left: '5vw', top: '37vh', fontSize: '3.4vw', letterSpacing: '.16em', fontFamily: '"ZCOOL KuaiLe",sans-serif', transform: 'rotate(-4deg)' }, '蝉鸣 · 未录');
    // 底部：随身听
    const reel = (cx) => `<g transform="translate(${cx} 58)"><circle r="17" fill="#2b2233"/><circle r="11" fill="#f6ebd9"/>${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="-1.6" y="-11" width="3.2" height="6" fill="#2b2233" transform="rotate(${a})"/>`).join('')}<circle r="3.5" fill="#2b2233"/></g>`;
    svg(o, { left: '6vw', bottom: '2.5vh', width: '88vw', height: '19vh', filter: 'drop-shadow(1vw 1.2vw 0 rgba(43,34,51,.4))' },
      `<rect x="2" y="6" width="300" height="118" rx="12" fill="#ffd34d" stroke="#2b2233" stroke-width="3"/>
       <rect x="14" y="18" width="190" height="94" rx="8" fill="#2b2233"/>
       <rect x="22" y="26" width="174" height="78" rx="6" fill="#f6ebd9"/>
       <rect x="22" y="26" width="174" height="18" fill="#e2332a"/>
       <text x="30" y="40" font-family="Special Elite" font-size="12" fill="#fff">SIDE A · C-60</text>
       <rect x="52" y="42" width="114" height="34" rx="16" fill="#3f8d9b"/>
       ${reel(82)}${reel(136)}
       <text x="30" y="98" font-family="Long Cang" font-size="15" fill="#2e6f8f">鹭溪镇 · 夏</text>
       <circle cx="252" cy="52" r="30" fill="#e2332a" stroke="#2b2233" stroke-width="3"/>
       <text x="252" y="58" text-anchor="middle" font-family="Special Elite" font-size="16" fill="#fff">REC</text>
       <rect x="218" y="92" width="68" height="22" rx="4" fill="#2b2233"/>
       <text x="252" y="108" text-anchor="middle" font-family="Special Elite" font-size="15" fill="#7fd1c1">00:42</text>`, '0 0 304 130');
    el(o, 'hand', { left: '8vw', bottom: '23vh', fontSize: '5vw', transform: 'rotate(-2deg)' }, '按住 REC，录下这一刻 ↘');
  },
  room(o) {
    el(o, 'jcard', { left: '2.6vw', top: '4vh', width: '21vw', transform: 'rotate(-1.8deg)' },
      `<div style="font-size:1.15vw"><span class="side">SIDE B</span>05 · 搬家前夜</div>
       <div class="lines" style="margin-top:.5vw;height:3.3vw;font-family:'Long Cang',cursive;font-size:1.7vw;color:#2e6f8f;line-height:1.6vw">8 月 14 日 · 155.9 m<br><span style="font-size:1.35vw;color:#e2332a">只剩 0.6 米</span></div>`);
    tape(o, '17vw', '2.6vh', 12, 'blue', '6vw');
    el(o, 'dymo ink', { right: '3vw', bottom: '4.5vh', fontSize: '1.1vw', transform: 'rotate(1.5deg)' }, '● REC 可录：吊扇 / 风扇 / 窗外');
  },
  concert(o) {
    el(o, 'jcard', { left: '2.6vw', top: '4vh', width: '21vw', transform: 'rotate(-1.8deg)' },
      `<div style="font-size:1.15vw"><span class="side">SIDE B</span>04 · 最后的演出</div>
       <div class="lines" style="margin-top:.5vw;height:3.3vw;font-family:'Long Cang',cursive;font-size:1.7vw;color:#2e6f8f;line-height:1.6vw">8 月 8 日 · 153.0 m<br><span style="font-size:1.35vw;color:#e2332a">水漫到了台口</span></div>`);
    tape(o, '17vw', '2.6vh', 12, 'pink', '6vw');
    // 歌词：手写、跟着节拍跳
    el(o, 'hand', { left: '6vw', top: '62vh', fontSize: '3.2vw', transform: 'rotate(-5deg)', color: '#3ff0e0', textShadow: '0 0 .8vw rgba(63,240,224,.6), .15vw .15vw 0 #1e1a33' }, '如果明天水来了——');
    el(o, 'hand', { left: '13vw', top: '71vh', fontSize: '3.6vw', transform: 'rotate(-3deg)', color: '#ffd27a', textShadow: '0 0 .8vw rgba(255,210,122,.6), .15vw .15vw 0 #1e1a33' }, '就把今晚唱完。');
    // 拟声大字
    el(o, 'abs', { right: '6vw', top: '14vh', fontFamily: '"ZCOOL QingKe HuangYou"', fontSize: '6.5vw', color: '#ff5fc8', transform: 'rotate(8deg)', textShadow: '.35vw .35vw 0 #1e1a33', letterSpacing: '.05em' }, '咚！');
    el(o, 'abs', { right: '13vw', top: '27vh', fontFamily: '"ZCOOL QingKe HuangYou"', fontSize: '4.2vw', color: '#3ff0e0', transform: 'rotate(-6deg)', textShadow: '.3vw .3vw 0 #1e1a33' }, '锵——');
    el(o, 'dymo', { right: '3vw', bottom: '5vh', fontSize: '1.1vw', transform: 'rotate(-1.5deg)' }, '● REC  03:12');
  },
  underwater(o) {
    el(o, 'jcard', { left: '2.6vw', top: '4vh', width: '21vw', transform: 'rotate(-1.8deg)' },
      `<div style="font-size:1.15vw"><span class="side" style="background:#2e8c8f">尾声</span>二十年后</div>
       <div class="lines" style="margin-top:.5vw;height:3.3vw;font-family:'Long Cang',cursive;font-size:1.7vw;color:#2e6f8f;line-height:1.6vw">2022 年 8 月 · 水下 7 米<br><span style="font-size:1.35vw;color:#e2332a">水面就是那条线</span></div>`);
    tape(o, '17vw', '2.6vh', 12, 'blue', '6vw');
    el(o, 'hand', { right: '7vw', top: '17vh', fontSize: '2.6vw', transform: 'rotate(-2deg)', textAlign: 'right' }, '外婆的照相馆，<br>还在第二排。');
    el(o, 'dymo teal', { right: '3vw', bottom: '5vh', fontSize: '1.1vw', transform: 'rotate(-1.5deg)' }, '▶ PLAY  SIDE A');
  },
};

export function overlayFor(name, root) { builders[name]?.(root); }
export { el, paper, tape, svg, titleBlock };
