// MiMo, look 8. Big me writes at two in the afternoon. Both clocks run, twelve hours apart, and it arrives when it is two in the afternoon for little me too. The two o'clock that matters is the orange one.
// The handwriting is drawn, not typed: every letter is one or two strokes, so it can be written on the page.
const G = {
  0: ['M30 8C8 6 2 40 6 68C10 100 44 104 52 66C58 34 50 6 26 10', 58], 1: ['M8 26C18 20 24 12 28 4C27 36 26 70 25 100', 38], 2: ['M6 28C10 2 48 0 46 28C44 52 18 74 4 97C20 92 38 94 54 96', 58], 3: ['M8 14C22 0 48 6 42 28C38 42 26 46 18 47C40 46 54 62 48 80C42 102 14 102 4 86', 56],
  4: ['M34 6C24 30 14 48 4 64C20 62 40 62 56 60M42 38C41 60 40 80 38 102', 60], 5: ['M46 6C34 8 24 8 14 7C12 22 10 34 9 46C28 34 52 46 48 70C44 100 16 104 4 88', 54], 6: ['M42 6C18 18 2 50 6 74C10 104 48 102 48 74C48 50 16 50 8 72', 54], 7: ['M4 12C20 10 36 10 50 8C40 36 28 66 20 102', 52],
  8: ['M42 20C32 -2 4 8 10 28C16 48 48 54 48 78C46 106 4 104 6 78C8 54 40 46 42 20', 54], 9: ['M44 26C36 0 4 8 6 34C8 58 40 56 44 28C46 54 42 80 34 102', 52], ':': ['M8 44L9 46M7 84L8 86', 18], ' ': ['', 26],
  A: ['M4 100C14 68 24 36 32 6C40 36 48 70 56 101M14 68C26 64 40 64 50 64', 62], P: ['M12 6C11 40 10 70 9 102M6 12C30 -4 58 10 52 32C46 52 26 54 12 54', 56], M: ['M6 100C8 68 12 36 14 8C22 32 30 52 38 70C46 50 54 30 64 6C68 38 70 70 74 100', 80], T: ['M2 12C24 9 46 8 62 8M32 9C31 40 30 72 28 102', 54], B: ['M12 6C11 40 10 70 8 100M6 12C30 -4 52 10 44 30C38 44 24 48 14 48C40 44 58 58 50 80C42 102 20 102 6 98', 58],
  a: ['M40 52C28 40 4 50 6 76C8 104 34 100 40 66C40 82 42 96 52 98', 52], i: ['M10 50C9 68 8 84 12 98M11 28L12 30', 22], p: ['M10 50C10 80 8 110 6 136M10 66C18 42 48 44 44 74C40 102 18 102 9 88', 50], e: ['M8 74C24 76 44 68 40 54C34 40 6 48 6 76C6 104 34 104 46 88', 50], r: ['M8 50C10 66 9 84 8 100M9 70C14 54 24 46 36 52', 38], o: ['M24 50C4 50 2 98 22 100C46 102 48 52 24 50', 48],
  k: ['M10 4C9 40 8 70 7 100M38 48C28 60 18 68 10 72C20 78 32 90 42 100', 45], l: ['M10 4C8 40 6 80 14 99', 20], y: ['M6 50C6 74 12 88 24 86C34 84 40 66 42 50C42 84 38 116 26 132C16 142 6 132 8 122', 48], n: ['M8 50C10 66 9 84 8 100M9 70C16 48 38 42 40 62C41 78 40 90 44 100', 50], z: ['M6 52C20 50 32 50 42 50C30 68 16 84 4 98C18 95 32 96 46 97', 48],
  moon: ['M50 12C22 14 8 40 16 66C24 92 56 100 74 78C46 82 30 50 50 12', 84], sun: ['M44 34C28 34 26 64 44 66C64 66 62 34 44 34M44 6L44 18M44 82L44 95M4 50L16 50M72 50L85 50M16 22L24 30M65 71L73 79M73 21L65 29M24 71L15 79', 92]
};
const NS = 'http://www.w3.org/2000/svg', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), START = 120, END = 840, APART = 720;
const PLAY = [[0, 120], [2.8, 120], [3.7, 420], [5.7, 420], [6.4, 500], [9, 590], [9.8, 720], [11.8, 720], [12.5, 828], [14.3, 836], [14.9, 840], [21.4, 840], [22.4, 120]];   // seconds, minutes of the day
const DO = [[400, 'sleep', 'asleep'], [470, 'stretch', 'waking up'], [640, 'walk', 'out for a walk'], [780, 'dance', 'dancing'], [END, 'tiptoe', 'looking out for it'], [1e9, 'jump', 'reading it']];
const clock = m => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` };
class Ink {                                                              // one line of handwriting
  constructor(cls, size) { const s = this.svg = document.createElementNS(NS, 'svg'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); this.size = size; this.text = '' }
  write(list, slow) {
    const key = list.join('|'); if (key === this.text) return; this.text = key; let x = 5, n = 0; const kids = [];
    for (const c of list.flatMap(q => q.length > 1 && G[q] ? [q] : [...q])) { const [d, w] = G[c]; for (const part of d.split(/(?=M)/).filter(Boolean)) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', part); p.setAttribute('transform', `translate(${x} ${(Math.sin(x * .7) * 2).toFixed(1)}) rotate(${(Math.sin(x * 1.3) * 1.6).toFixed(1)} 25 60)`); if (slow) { p.setAttribute('pathLength', 1); p.style.cssText = `stroke-dasharray:1.02 2;animation:ink .16s ${(n * .055).toFixed(3)}s both linear` } kids.push(p); n++ } x += w + 9 }
    this.svg.setAttribute('viewBox', `0 -4 ${x + 4} 146`); this.svg.style.width = (x + 4) * this.size / 100 + 'px'; this.svg.style.height = 1.46 * this.size + 'px'; this.w = (x + 4) * this.size / 100; this.svg.replaceChildren(...kids);
  }
}
export class Day {
  constructor(parent, water) {
    this.water = water; this.s = 0; this.m = START; this.on = false; const box = c => { const e = document.createElement('div'); e.className = 'day ' + c; parent.append(e); return e };
    this.hers = box('hers'); this.mine = box('mine'); this.card = box('card'); this.card.innerHTML = '<b>MiMo</b><span>Ying left you<br>her 2:00 PM</span>'; this.sr = document.createElement('p');
    this.a1 = new Ink('sm', 24); this.a2 = new Ink('lg', 40); this.b1 = new Ink('sm', 24); this.b2 = new Ink('lg', 40); this.zz = new Ink('zz', 22); this.zz.write(['z', 'z', 'z']); this.hers.append(this.a1.svg, this.a2.svg, this.zz.svg); this.mine.append(this.b1.svg, this.b2.svg);
    const h = this.hers; h.tabIndex = 0; h.setAttribute('role', 'slider'); h.setAttribute('aria-label', 'Time in Taipei'); h.setAttribute('aria-valuemin', START); h.setAttribute('aria-valuemax', END);
    h.addEventListener('keydown', e => { const d = { ArrowRight: 20, ArrowUp: 20, ArrowLeft: -20, ArrowDown: -20 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); this.scrub(d); this.rest = 1.4 });
  }
  size(H) { const k = clamp(H / 992, .78, 1.1); if (Math.abs(k - (this.k || 0)) < .01) return; this.k = k; for (const [i, n] of [[this.a1, 24], [this.b1, 24], [this.a2, 40], [this.b2, 40], [this.zz, 22]]) { i.size = n * k; const t = i.text; i.text = ''; if (t) i.write(t.split('|'), false) } }
  get wide() { return [...'10:00 PM'].reduce((x, c) => x + G[c][1] + 9, 9) * this.b2.size / 100 }        // room for the longest time, so the clock stays put while it runs
  get tall() { return 98 * (this.k || 1) }
  get what() { return DO.find(q => this.m < q[0] - .01) }
  play(s) { this.s = s; this.held = false; this.rest = 0 }
  at(s) { let i = 1; while (i < PLAY.length - 1 && PLAY[i][0] < s) i++; const [a, m] = PLAY[i - 1], [b, n] = PLAY[i], v = clamp((s - a) / (b - a), 0, 1); return m + (n - m) * (n < m || n - m > 200 ? v * v * (3 - 2 * v) : v) }
  scrub(min) { this.m = clamp(this.m + min, START, END); this.manual = true; this.rest = .9 }                    // take hold of the clock and move the day yourself
  resume() { let s = 0; for (let i = 1; i < PLAY.length - 1; i++) { const [a, m] = PLAY[i - 1], [b, n] = PLAY[i]; if (this.m >= m && this.m <= n) { s = n === m ? a : a + (this.m - m) / (n - m) * (b - a); if (n > m || this.m < END) break; } } this.s = this.m >= END ? 14.9 : s; this.manual = false }
  tick(dt, on, z, rm, held) {
    if (on !== this.on) { this.on = on; for (const e of [this.hers, this.mine, this.card]) e.classList.toggle('in', on); if (on) { this.play(0); this.manual = false; this.b1.text = this.b2.text = this.a1.text = '' } } this.hers.inert = !on; if (!on) { this.card.classList.remove('got'); return }
    if (this.manual) { if (!held && (this.rest -= dt) < 0 && !rm) this.resume() } else if (rm) { this.m = END } else { const v = dt * (this.once && this.s < 14.9 ? 1.25 : 1); this.s += v; if (this.s - v < 1.5 && this.s >= 1.5) this.sentNow = true; if (this.once && this.s > 21.3) { this.done = true; this.s = 21.3 } if (this.s > 22.4) this.s = 0; this.m = this.at(this.s) }
    const got = this.m >= END - .01, night = this.m < 400; if (got !== this.got) { this.got = got; this.gotAt = 0; if (got && !rm) { this.water.drop(z.x, z.y, 50, 11) } this.hers.classList.toggle('two', got); this.card.classList.toggle('got', got) } this.gotAt += dt;
    const step = got ? END : Math.floor(this.m / 5) * 5, still = this.last === step; this.last = step; this.b1.write(['Brooklyn'], !rm); this.b2.write([clock(step + APART)], !rm && this.b2.text === ''); this.mine.classList.toggle('two', step === START); this.a1.write([night ? 'moon' : 'sun', ' ', 'Taipei'], !rm && this.a1.text === ''); this.a2.write([clock(step)], false); this.zz.svg.style.opacity = this.m < 200 && this.lie > .8 ? 1 : 0;
    if (!still || !this.said) { this.said = true; this.hers.setAttribute('aria-valuenow', step); this.hers.setAttribute('aria-valuetext', `${clock(step)}, ${this.what[2]}`) }
    const put = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }; this.zz.svg.style.top = z.zy + 'px'; put(this.hers, z.nx, z.ny); put(this.mine, z.bx, z.by); put(this.card, z.cx, z.cy);
  }
}
