// Look 9. Big me and a crowd of little mes push the first piece onto the page. After that one little me lives in it, and nobody turns up unless you touch something.
const NS = 'http://www.w3.org/2000/svg', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, out3 = u => 1 - (1 - clamp(u)) ** 3, in2 = u => clamp(u) ** 2, io = u => { u = clamp(u); return u * u * (3 - 2 * u) };
const SET = 1.8, GROW = .5, OFF = 2.9, FLY = .95, SMALL = .8;    // seconds: pushed in, steps up to full size, everybody gone. and how big the phone is while it is being pushed
const WAY = [[0, 1], [.30, .60], [.38, .575], [.64, .24], [.72, .225], [1, 0]], heave = u => { u = clamp(u); let i = 1; while (WAY[i][0] < u) i++; const [a, p] = WAY[i - 1], [b, q] = WAY[i]; return mix(p, q, io((u - a) / (b - a))) };    // three good shoves
export const CREW = ['push-big', 'shove', 'run', 'sit-edge', 'cross-legged'];
export class Touch {
  constructor({ parent, water, still }) {
    this.water = water; this.still = still; this.st = 'none'; this.t = 0; this.rope = { v: 0, on: false, x: 0, t: 0 }; this.at = { key: null, v: 1, t: 0, age: 0, want: null, last: null, met: new Set() }; this.over = null; this.spot = [-99, -99]; this.hi = { v: 0, on: false, heart: 0 };
    const s = this.svg = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'rope'); s.setAttribute('aria-hidden', 'true'); this.line = document.createElementNS(NS, 'path'); s.append(this.line); parent.append(s);
  }
  // what the mouse or the keyboard is on. only a real move counts, so a page that slides under a resting mouse wakes nobody
  listen(root, steps) {
    if (this.root) return; this.root = root; const of = e => { const c = q => e?.closest?.(q); if (c('#steps')) { const b = c('button'); return b ? 'step:' + [...steps.children].indexOf(b) : null } if (c('.dev.up')) return 'top'; if (!c('#look')) return null; if (c('.ft a:first-child')) return 'resume'; if (c('.ft a:last-child')) return 'hi'; if (c('.mu')) return 'music'; if (c('.act') || c('.nm.on')) return 'rope'; if (c('.lil')) return 'self'; const n = c('.nm'); if (n) return 'piece:' + n.dataset.q; const w = c('.wd'); return w ? w.closest('.sc').dataset.id : null };
    const set = k => { if (k !== this.over) { this.over = k; this.hi.on = k === 'hi' } };
    addEventListener('pointermove', e => { if (e.pointerType === 'touch' || Math.hypot(e.clientX - this.spot[0], e.clientY - this.spot[1]) < 5) return; this.spot = [-99, -99]; this.px = e.clientX; set(of(e.target)) }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => set(null));
    addEventListener('focusin', e => e.target.matches?.(':focus-visible') && set(of(e.target))); addEventListener('focusout', () => set(null));
    addEventListener('click', e => { const k = of(e.target); if (k === 'hi') this.hi.heart = 2.8; else if (k && !k.startsWith('step')) { if (e.detail) this.spot = [e.clientX, e.clientY]; set(null) } });
  }
  reset() { this.st = 'none'; this.hi.on = false; this.over = null; Object.assign(this.at, { key: null, v: 1, t: 0, want: null, met: new Set() }); this.rope.v = this.hi.v = this.hi.heart = 0; this.cr = this.fly = null; this.line.setAttribute('d', '') }
  get bare() { return this.st === 'off' }
  get busyIn() { return this.bare || this.st === 'drop' && this.t < SET + .35 }
  shut(i) { return this.bare || this.st === 'drop' && this.t < SET + .42 + i * .08 }              // the other pieces stand up one by one once the phone is in place
  // where the phone is, while they are pushing it
  drive(d, p, dt, bare, W, H) {
    const phone = d.form === 'phone'; if (this.st === 'none') { this.st = bare ? 'off' : 'on'; this.t = 0 } if (this.still) { if (!bare) this.st = 'on'; return }
    if (!bare && this.bare) { this.st = phone ? 'drop' : 'on'; this.t = 0; this.k = d.k; this.landed = false; if (phone) this.cr = { t: 0 } }
    if (this.st === 'drop' && d.k !== this.k) { this.st = 'on'; this.fly = null; if (this.cr) { this.cr.t = Math.max(this.cr.t, SET); this.cr.sit = false } }     // you moved on, so do they
    this.t += dt; const t = this.t, floor = p.y + p.h / 2, hold = (x, k, r) => { d.x = x; d.w = p.w * k; d.h = p.h * k; d.y = floor - d.h / 2; d.vx = d.vy = d.vw = d.vh = 0; d.rz = r; d.vrz = 0; d.op = 1; d.sub = d.vsub = 0; d.on = true };
    if (this.st === 'off' && phone) { hold(W + d.w, SMALL, 0); d.op = 0 }
    if (this.st === 'drop') {
      const far = W - p.x + p.w * SMALL * .5 + 30, v = heave(t / SET), go = heave(t / SET - .01) - v, g = clamp((t - SET) / GROW), b = 1 + 2.1 * (g - 1) ** 3 + 1.1 * (g - 1) ** 2;
      hold(p.x + far * v, mix(SMALL, 1, g < 1 ? b : 1), -Math.min(.022, go * 1.6)); if (go > .004 && Math.random() < dt * 14) this.water.drop(d.x - d.w * .4, floor, 20, 5);
      if (t >= SET && !this.landed) { this.landed = true; d.vrx = -1; this.water.drop(p.x, floor, 70, 22); const s = this.cr.at; this.fly = { t: 0, from: { x: s.x, y: s.y + s.h * .30, h: s.h } } }
      if (t < SET) Object.assign(this.cr, { edge: d.x + d.w / 2 * Math.cos(d.ry || 0), left: d.x - d.w / 2, top: d.y - d.h / 2, floor }); if (t > OFF) this.st = 'on';
    }
  }
  // big me pushes, one little me helps, two run to catch up, one rides on the phone and one on big me's head. then they all leave the way they came
  crew(dt, W, H, oy = 0) {
    const C = this.cr; if (!C) return []; C.t += dt; if (C.edge == null) return []; if (C.t > OFF + .2) { this.cr = null; return [] }
    const t = C.t, gone = Math.max(0, t - SET), L = [], k = H * 1.84 / 2133, big = { x: C.edge + 768 * k - H * .011 + 1.5 * H * in2(gone / .85), y: oy + H * .125 + 2062 * k }, B = { dry: true, front: true, hard: true, steady: true, now: true, rim: [0, 0, 0] }, beat = Math.floor(t * 9), add = (key, o) => L.push({ k: key, rise: 1, o: { ...B, ...o } });
    add('big', { ...big, h: H * 1.84, p: 'push-big', f: -1, aloft: true, z: 1 }); const bob = gone ? 0 : Math.sin(t * 7) * .01;
    add('hat', { x: big.x - 268 * k, y: big.y - 2040 * k, h: H * .155, p: 'cross-legged', f: 1, r: bob, aloft: true, z: 2 });
    if (!gone) { C.at = { x: C.left + H * .085, y: C.top + 2, h: H * .285 }; add('top', { ...C.at, p: 'sit-edge', f: 1, r: bob, pv: 0, aloft: true, z: 5 }) }
    const away = d => 1250 * Math.max(0, gone - d) ** 1.25 * (H / 820), out = d => gone > d, hop = i => -Math.abs(Math.sin(t * 11 + i * 1.3)) * H * .012, ph = H * .19, edge = C.edge;
    add('p1', { x: edge + 771 * ph / 2133 - 5 + away(.10), y: C.floor + 3, h: ph, p: out(.10) ? 'run' : 'shove', f: out(.10) ? 1 : -1, dy: out(.10) ? hop(0) : 0, r: out(.10) ? 0 : (beat % 2) * .02, z: 6 });
    for (const [i, x, h] of [[1, .315, .122], [2, .415, .102]]) add('r' + i, { x: edge + H * x + away(.04) + H * .05 * heave(t / SET) * i + (gone ? 0 : Math.sin(t * 5 + i * 2) * H * .008), y: C.floor + 3, h: H * h, p: 'run', f: out(.04) ? 1 : -1, dy: hop(i), z: 6 });
    return L;
  }
  // on the way from the phone to the line, or already there (null)
  little(end, dt, H) {
    const f = this.fly; if (!f) return null; f.t += dt; const u = f.t / FLY; if (u >= 1) { this.fly = null; this.water.drop(end.x, end.y, 24, 12); return null }
    return { rise: 1, at: { x: mix(f.from.x, end.x, u), y: mix(f.from.y, end.y, io(u) * .35 + u * u * .65) - 4 * u * (1 - u) * H * .10, h: mix(f.from.h, end.h, io(u)), p: u < .22 ? 'jump' : u < .86 ? 'fall' : 'tiptoe', r: io((u - .12) / .74) * Math.PI * 2, pv: .5, aloft: true, f: 1 } };
  }
  // there is only one little me. they duck out of one place and turn up in the next, and when you leave they go back to the line
  visit(dt, spots, ok) {
    const A = this.at; let w = ok ? this.over : null; if (w === 'hi' || w === 'self' || w && w !== 'rope' && !spots[w]) w = null; if (w === 'top' && (A.met.has(spots.id) || A.key === 'top' && A.t > 2.6)) w = null; if (w === 'rope' && !this.ropes) w = null;
    if (w !== A.want) { A.want = w; A.age = 0 } A.age += dt; const go = A.age > (w ? .09 : .13) || !ok || this.still ? w : A.key; A.t += dt;
    if (go !== A.key && go?.startsWith('step') && A.key?.startsWith('step')) { A.from = A.last; A.key = go; A.t = 0; A.v = 1 }
    else if (go !== A.key) { A.v -= dt / (A.key === 'top' ? .01 : .09); if (A.v <= 0 || this.still) { if (A.key === 'top') A.met.add(A.id); A.v = this.still ? 1 : 0; A.key = go; A.t = 0; A.from = null; A.id = spots.id } } else A.v = Math.min(1, A.v + dt / .26);
    if (!A.key) return A.v >= 1 ? null : { home: true, rise: this.pop(A.v, go !== A.key) }; if (A.key === 'rope') return { gone: true };
    const s = spots[A.key]?.(A.t); if (!s) return { gone: true }; const u = this.pop(A.v, go !== A.key); if (A.from) { const q = clamp(A.t / .30); if (q < 1) { s.y = mix(A.from.y, s.y, io(q)) - 4 * q * (1 - q) * 20; s.x = mix(A.from.x, s.x, io(q)) } else A.from = null }
    A.last = { x: s.x, y: s.y }; if (s.aloft) { if (!s.behind) s.h *= Math.max(.02, u); return { at: s, rise: 1 } } return { at: s, rise: u * (s.show ?? 1) };
  }
  pop(v, out) { return out ? io(v) : v >= 1 ? 1 : 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2 }
  // the green line under the link runs on until it reaches the piece. little me walks it
  walk(link, tag, dev, dt, ok) {
    const R = this.rope, ax = link.x + link.w, y = link.y + link.h - 1.5, b = dev.x - dev.w / 2 - (dev.form === 'slab' ? dev.w * .018 : 3), from = Math.max(ax, tag) + 22, can = ok && !this.still && link.w > 0 && b - from > 70; this.ropes = can; R.wait = this.at.key === 'rope' && can ? (R.wait || 0) + dt : 0; const go = R.wait > 0;
    R.v = clamp(R.v + (go ? dt / .30 : -dt / .20)); if (R.v <= 0) { R.x = 0; R.t = 0; this.line.setAttribute('d', ''); return null }
    const tip = mix(ax - 2, b, out3(R.v)), full = R.v >= 1; if (full) { R.t += dt; const beat = R.t % 1.75; R.step = beat < 1.2; if (R.step && R.t > .25) R.x += dt * 62 } const w = Math.min(from + R.x, b - 26), end = w >= b - 27, sag = full ? 7 * out3(R.t * 4) * (4 * (w - ax) * (b - w) / (b - ax) ** 2 + .15) + Math.sin(R.t * 17) * .7 : 0, q = 26;
    this.line.setAttribute('d', full ? `M${ax - 2} ${y}L${(w - q).toFixed(1)} ${(y + sag * .86).toFixed(1)}Q${w.toFixed(1)} ${(y + sag * 1.14).toFixed(1)} ${Math.min(b, w + q).toFixed(1)} ${(y + sag * (w + q < b ? .86 : 0)).toFixed(1)}L${b} ${y}` : `M${ax - 2} ${y}L${tip.toFixed(1)} ${y}`);
    if (!full) { if (!go) R.t = 0; return null } const T = R.t;
    return { k: 'rope', rise: out3(T * 5), o: { x: w, y: y + sag + 1, h: 78, p: end ? 'thumbs-up' : R.step ? ['walk', 'walk-side-round'][Math.floor(T * 5) % 2] : 'one-leg', r: end ? 0 : Math.sin(T * 5.2) * (R.step ? .05 : .13), f: 1, dry: true, front: true, hard: true, steady: true, z: 8 } };
  }
  // only once on the whole site do you see who the hand belongs to
  face(dt, W, H, ok) {
    const Q = this.hi; Q.heart = Math.max(0, Q.heart - dt); const on = ok && (Q.on || Q.heart > 0), h = H * 1.55, e = 1 - Math.exp(-dt * (on ? 8 : 11)); Q.v = this.still ? +on : mix(Q.v, on ? 1 : 0, e); Q.k = this.still ? +(Q.heart > 0) : mix(Q.k || 0, Q.heart > 0 ? 1 : 0, e); if (Q.v < .01) { Q.k = 0; return null } if (on) Q.pose = Q.heart > 0;
Q.t = (Q.t || 0) + dt; const wave = Q.pose || this.still ? 0 : Math.sin(Q.t * 9) * .011;
    return { k: 'hi', rise: 1, o: { x: W + mix(-.045, -.185, Q.k) * h + (1 - Q.v) * h * .34, y: H * .46 + h * (Q.pose ? .905 : .893), h, p: Q.pose ? 'hi-hearts' : 'hi-hello', f: Q.pose ? 1 : -1, r: wave, rim: [0, 0, 0], dry: true, front: true, hard: true, steady: true, z: 2 } };
  }
}
