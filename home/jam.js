// Music inside this page. The home page keeps the song and does the listening, exactly as it does today;
// this file takes what it hears and lets it move everything here: the water, the words and the pieces. Big me and little me carry on with their own thing.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), PSP = 430, PDEC = .9, PWID = 16200;
const HEAR = `window.__hear=()=>({on:!!playing,mode,title:window.songTitle||'',amp:DR.amp,base:S.amp,k:KNOW,ph:WPH,bsw:VC.bsw,shim:VC.shim,lvl:lvlS,beats:DR.beats,kick:DR.kick,shock:DR.shock,loud:feat.loud||0,bass:feat.bass||0,tre:feat.tre||0,sig:window._ink?window._ink[2]:0,wait:micWait,a:SC.a,b:SC.b,pu:pulses.filter(p=>p.x==null).slice(-6).map(p=>[(performance.now()-t0)/1000-p.t0,p.a])})`;
export class Jam {
  constructor(api) { this.api = api; this.on = false; this.lvl = 0; this.amp = 0; this.lift = 0; this.k = .02; this.ph = 0; this.bsw = 0; this.shim = 0; this.pu = []; this.a = [.965, .961, .945]; this.b = this.a; this.sway = 0; this.vs = 0; this.side = 1; this.beat = 0; this.kick = 0; this.hop = 1; this.en = 0; this.flow = .5; this.seen = 0; this.since = 9; this.units = []; this.avg = 0; this.bars = 0; this.hold = 0; this.title = ''; this.mode = ''; this.box = [0, 0, 0, 0]; this.text = new Float32Array(12) }
  start(mic) {
    const { run, home, root } = this.api; this.on = true; this.first = true; this.avg = 0; this.bars = 0; document.body.classList.add('jam');
    run(HEAR); run(`document.body.classList.add('hint-on');if(GL){window.__gl=GL;GL=null}`); home.style.visibility = 'hidden'; if (mic) run('startMic()'); else this.api.wake(); this.list(); for (const u of this.units) this.fill(u, 0); root.querySelector('.mu')?.setAttribute('aria-pressed', 'true');
  }
  stop() {
    if (!this.on) return; const { run, home, hush, root } = this.api; this.on = false; hush(); run(`document.body.classList.remove('hint-on');if(window.__gl){GL=window.__gl;window.__gl=null}`); home.style.visibility = ''; document.body.classList.remove('jam'); root.querySelectorAll('.wv,.nw').forEach(e => e.style.removeProperty('--fp')); root.querySelector('.mu')?.setAttribute('aria-pressed', 'false');
  }
  // ---- the words ----
  list() {                                                            // every word that can float, in reading order. ones we know keep their ink and glide to their new place
    const old = new Map(this.units.map(u => [u.el, u])), { root, steps } = this.api; if (this.api.n() !== 1) { for (const u of this.units) u.el.style.transform = ''; this.units = []; return }
    this.units = [...root.querySelectorAll('.wv'), ...steps.children].map(el => old.get(el) || { el, x: 0, y: 0, ox: 0, oy: 0, gx: 0, gy: 0, fp: 0, n: el.textContent.length, ink: el.classList.contains('wv') && !el.closest('.ft,.pl'), fresh: true });
    for (const u of this.units) { const r = u.el.getBoundingClientRect(), x = r.left + r.width / 2 - u.ox, y = r.top + r.height / 2 - u.oy; if (!u.fresh && u.ink && (Math.abs(x - u.x) + Math.abs(y - u.y) > 1)) { u.gx += u.x - x; u.gy += u.y - y } u.x = x; u.y = y; u.fresh = false }
  }
  fill(u, v) { if (u.fp === v) return; u.fp = v; (u.el.closest('.nw') || u.el).style.setProperty('--fp', (v * 100).toFixed(1) + '%') }
  mend() { this.list(); if (!this.on || this.byInk) return; const at = this.units.findIndex(u => u.el.dataset.k === this.api.active()); this.units.forEach((u, i) => u.ink && this.fill(u, i < at ? 1 : 0)); this.hold = 3 }   // somebody chose a piece by hand: the ink goes on from there
  read(dt, sig, beat) {                                               // only real sound pushes the ink, and a beat gives it a shove. reaching a name opens the piece
    this.avg = this.avg ? this.avg * .995 + sig * .005 : sig; if (!(sig > 0 && this.avg > 0)) return; let go = dt * 7.5 * Math.min(2.2, sig / this.avg) + (beat ? .9 : 0);
    for (let i = 0; i < this.units.length && go > 0; i++) { const u = this.units[i]; if (!u.ink || u.fp >= 1) continue; const k = u.el.dataset.k; if (k && k !== this.api.active()) { this.byInk = true; const ok = this.api.bring(k); this.byInk = false; if (!ok) return; this.bars = 0 } const pace = u.el.closest('.big') === this.api.root.firstElementChild ? 2 : 1, left = (1 - u.fp) * u.n / pace, take = Math.min(left, go); this.fill(u, take >= left ? 1 : u.fp + take * pace / u.n); go -= take; return this.end() }
  }
  end() { if (this.units.every(u => !u.ink || u.fp >= 1)) for (const u of this.units) this.fill(u, 0) }
  H(r) { let h = .35 * Math.sin(this.k * r - this.ph) * Math.exp(-r * .0009) + this.bsw * Math.sin(this.k * .32 * r - this.ph * .45) * Math.exp(-r * .0005); for (const [age, a] of this.pu) { if (age < 0 || age > 6) continue; const x = r - age * PSP; h += a * Math.exp(-x * x / PWID) * Math.sin(this.k * 1.3 * x) * Math.exp(-age * PDEC) } return h }
  // ---- every frame ----
  tick(dt, W, H) {
    const heard = this.on ? this.api.home.contentWindow.__hear?.() : null, q = heard?.on ? heard : null; if (this.on && !heard) this.api.run(HEAR); this.cx = W / 2; this.cy = H / 2; const e = r => 1 - Math.exp(-dt * r); let beat = false;
    this.lvl += ((q ? 1 : 0) - this.lvl) * e(q ? 1.6 : 2.6); this.kick *= Math.exp(-dt * 5.2); this.hop = Math.min(1, this.hop + dt * 2.7); this.since += dt; this.hold = Math.max(0, this.hold - dt);
    if (q) {
      Object.assign(this, { amp: q.amp, base: q.base, lift: q.lvl, k: q.k || .02, ph: q.ph, bsw: q.bsw, shim: q.shim, pu: q.pu, a: q.a, b: q.b, loud: q.loud, bass: q.bass, title: q.title, mode: q.mode, wait: q.wait });
      const still = q.mode === 'mic' && q.wait, hit = q.beats !== this.seen && !this.first, str = clamp(.35 + q.bass * .7 + q.loud * .3); if (this.first || q.beats !== this.seen) { this.seen = q.beats; this.first = false }
      if (hit) this.kick = Math.max(this.kick, str); if (!still && (hit && this.since > .34 || this.since > 1.25 && q.loud > .06)) { beat = true; this.since = 0; this.side = -this.side; this.beat++; this.hop = 0; this.str = hit ? str : .45 }
      this.en += ((still ? 0 : clamp(q.loud * 1.15 + .12)) - this.en) * e(2.4); this.flow = this.en;
      this.read(dt, q.sig, hit); if (beat && ++this.bars >= 4 && !this.hold) { if (this.api.next()) this.bars = 0 }
    } else { this.en += (0 - this.en) * e(3); this.amp *= Math.exp(-dt * 3) }
    const to = this.side * this.en * this.lvl; this.vs += ((to - this.sway) * 46 - this.vs * 6.2) * dt; this.sway += this.vs * dt;
    this.float(dt); return beat;
  }
  float(dt) {
    if (!this.units.length) return; const A = Math.min(this.amp, (this.base || .035) * 1.6) * 380 * this.lift * this.lvl * 1.25, k = Math.max(this.k, 1e-4), cap = v => clamp(v, -1.6, 1.6), g = Math.exp(-dt * 9); let X0 = 1e5, Y0 = 1e5, X1 = 0, Y1 = 0;
    for (const u of this.units) {
      let x = 0, y = 0, r = 0; u.gx *= g; u.gy *= g; if (u.ink) { X0 = Math.min(X0, u.x - 40); X1 = Math.max(X1, u.x + 40); Y0 = Math.min(Y0, u.y - 12); Y1 = Math.max(Y1, u.y + 12) }
      if (A > .05) { const dx = u.x - this.cx, dy = u.y - this.cy, d = Math.hypot(dx, dy) || 1, h = this.H(d), s = (this.H(d + 1.5) - h) / 1.5 / k; x = cap(-s * dx / d) * A * .12; y = cap(-s * dy / d) * A * .32 + cap(-s) * A * .16 + cap(h) * A * .18; r = cap(s) * A * .0022 }
      const ox = x + u.gx, oy = y + u.gy; if (Math.abs(ox) + Math.abs(oy) < .04) { if (u.moved) { u.el.style.transform = ''; u.moved = false } u.ox = u.oy = 0; continue } u.el.style.transform = `translate(${ox.toFixed(2)}px,${oy.toFixed(2)}px) rotate(${r.toFixed(4)}rad)`; u.ox = ox; u.oy = oy; u.moved = true;
    }
    this.box = X1 > X0 ? [X0, Y0, X1 - X0, Y1 - Y0] : [0, 0, 0, 0];
  }
}
