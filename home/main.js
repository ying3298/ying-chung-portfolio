// One page, two states. Quiet: the pieces are out, and live in the bar. Music: the water opens onto the home page and the bar becomes its bar.
import { Water, painter } from './water.js';
import { Worlds, ID } from './worlds.js';
import { Cast, POSES, META, STAND } from './cast.js';
import { PROPS, paint as props } from './props.js';
import { looks } from './looks.js';
import { Jam } from './jam.js';
import { resume } from './resume.js';
import { Day } from './day.js';
import { Touch, CREW } from './touch.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v) };
const KEYS = Object.keys(STEPS), MAIN = 4, LIME = [.80, .95, .28];
const TINT = { mimo: [.95, .43, .24], steeped: [.96, .78, .30], trail: [.87, .50, .39], bmlm: [.78, .55, .62], asked: [.62, .66, .58], today: [.88, .30, .15], miscast: [.20, .50, .27], ot: [.80, .24, .24], fifty: [.56, .46, .82], ltd: [.32, .38, .90] };
const water = new Water(), wd = new Worlds(water), cast = new Cast(water, wd), day = cast.day = new Day($('#stage'), water), hint = $('#hint'), home = $('#home'), layer = $('#layer'), bar = $('#bar'), back = $('#back'), stepsEl = $('#steps');
let gl = null; try { gl = painter($('#water')) } catch (e) { console.error(e) } if (gl) body.classList.add('gl');
let W, H, mode = 'work', active = 'mimo', now = 0, quality = 2, away = false;

// ---- things that move ----
const AR = { phone: 440 / 956, slab: 1200 / 678, photo: 4 / 3, lap: 1.6, film: 16 / 9 };
const devs = $$('.dev').map((el, n) => ({ el, n, k: el.dataset.k, i: +el.dataset.i, form: el.dataset.form, phone: el.dataset.form === 'phone', isl: el.dataset.isl === '1', vid: el.firstElementChild, x: 0, y: 0, vx: 0, vy: 0, w: 1, h: 1, vw: 0, vh: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, sub: 1, vsub: 0, op: 0, lift: 0, flip: 0, seed: n * 2.1, on: false, gone: false }));
const screens = Object.fromEntries(KEYS.map(k => [k, devs.filter(d => d.k === k)])), leads = KEYS.map(k => screens[k][0]), lead = k => screens[k][0];
const pager = Object.fromEntries(KEYS.map(k => [k, { p: 0, v: 0, to: 0, drag: false }]));
const words = $$('.w').map(el => ({ el, name: !!el.closest('h2'), g: el.closest('.intro')?.dataset.g, k: el.closest('.piece')?.dataset.k, x: 0, y: 0, vx: 0, vy: 0, s: 1, vs: 0, r: 0, vr: 0, gone: false }));
const shown = w => w.g ? true : w.k === active;
const slot = {}, seat = {}, front = { x: 0, y: 0, R: 0, v: 0, hole: true }, shell = { x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, vw: 0, vh: 0, to: null, op: 1 }; let rest;
const rect = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } };
function measure() {
  body.classList.add('measuring');
  for (const w of words) { const r = rect(w.el); w.lx = r.cx; w.ly = r.cy; w.ls = parseFloat(getComputedStyle(w.el).fontSize) }
  inks = [...$$(innerWidth < 761 ? '.px-logo' : '.px-logo,.open,.links,.where,.piece .line,.piece .read,#list h3,#bar .by')].map(el => { const r = rect(el); return { el, k: el.closest('.piece')?.dataset.k, x: r.cx, y: r.cy } });
  $$('.slot').forEach(e => slot[e.dataset.form] = rect(e)); $$('.mini').forEach(e => seat[e.dataset.k] = rect(e.querySelector('.seat'))); rest = rect(skin() ? look.trigger : $('#bar .sw')); if (skin()) for (const k of KEYS) { const a = rect(look.anchor(k)); seat[k] = { cx: a.x + Math.min(a.w, 60) / 2, cy: a.cy, w: lead(k).phone ? 14 : 36, h: lead(k).phone ? 30 : 24 } } seats5(); if (W < 761) { const a = rect($('#all')); for (const k of KEYS) seat[k] = { cx: a.cx, cy: a.cy, w: lead(k).phone ? 10 : 28, h: 21 } }
  body.classList.remove('measuring');
}
const spring = (o, p, v, to, k, c, dt) => { o[v] += ((to - o[p]) * k - o[v] * c) * dt; o[p] += o[v] * dt };
let hot = false, look = null;
const phone = () => W < 761, tale = { cards: [], at: 0, e: 0, press: null, held: false }, card = () => tale.cards[tale.at] || {}, hid = d => phone() && (d.k !== active || !card().k || card().t === 'scene' && (d.form === 'phone' || d.form === 'slab'));
function place(d) {                                                  // on stage, or in its seat in the bar
  if (phone() && d.k !== active) { const s = stage(d); return { ...s, w: s.w * .5, h: s.h * .5, mini: true } }
  const up = d.k === active; if (!up) { const s = seat[d.k]; return { x: s.cx, y: s.cy, w: s.w, h: s.h, ry: 0, mini: true } }
  return stage(d) }
function stage(d) {
  const s = slot[d.form], ar = phone() && d.form === 'slab' ? .92 : AR[d.form], h = Math.min(s.h, s.w / ar), w = h * ar, g = pager[d.k];
  const x = d.phone || d.form === 'photo' || d.form === 'film' ? s.x + w / 2 : s.cx, y = d.form === 'lap' ? s.cy : d.form === 'slab' ? s.y + s.h - h / 2 : d.phone ? s.y + s.h / 2 : s.y + h / 2;
  if (phone()) return { x: s.cx, y: d.form === 'phone' ? s.y + Math.min(s.h / 2, h / 2 + 8) : s.cy, w, h, ry: d.phone ? -.05 : 0, rx: 0, mini: false };
  if (d.form === 'lap' || d.form === 'film') return { x, y, w, h, ry: 0, rx: 0, mini: false };
  return { x, y, w, h, ry: (d.phone ? -.13 : -.1) * (W < 761 ? .5 : 1) + clamp(g.v * (0), -.25, .25), rx: clamp(g.v * (-.05), -.2, .2), mini: false };
}
const seatNow = d => { const p = place(d); d.x = p.x; d.y = p.y; d.w = p.w; d.h = p.h; d.vx = d.vy = d.vw = d.vh = 0; d.ry = p.ry };
function layout(hard) {
  placeList(); measure(); for (const w of words) if (!w.gone || hard) { w.x = w.lx; w.y = w.ly; w.s = w.ls; w.vx = w.vy = w.vs = 0 }
  if (hard) for (const d of leads) seatNow(d); if (mode === 'work') { Object.assign(shell, { ...rest, vx: 0, vy: 0, vw: 0, vh: 0, to: rest }) } putSteps();
}
function resize(force) { const w = innerWidth, h = $('#water').clientHeight || innerHeight; if (!force && w === W && Math.abs(h - H) < 2) return; W = w; H = h; water.resize(W, H); wd.size(W, H, devicePixelRatio || 1); if (gl) gl.resize(W, H, Math.min(devicePixelRatio || 1, quality)); if (away) { putBack(); return } front.v = 0; front.hole = true; front.R = 0; veil(false); for (const o of [...words, ...devs]) o.gone = false; layout(true) }

const later = [], after = (ms, fn, tag) => later.push({ t: now + ms, fn, tag }), cancel = tag => { for (let i = later.length; i--;) if (later[i].tag === tag) later.splice(i, 1) };
function plop(x, y, a = 1, color, r = 15) { if (RM) return; water.drop(x, y, r, 13 * a); if (color) water.ink(x, y, 34 + 26 * a, color, .34 * a) }

// ---- the piece on stage ----
const skin = () => look && look.n && !phone(), five = () => skin() ? look.five : '';
let acting = 0, seen7 = 0, glance = 0, byKey = false; const lined = () => five() === 'b' || five() === 'c', full = () => five() === 'c' || five() === 'b' && !!acting;   // look 7: little me waits at the end of the line. press them, they walk on and their scene plays once, then they walk back. the line never leaves
let placeAt = 0; const tt = new Touch({ parent: body, water, still: RM }), touched = () => five() === 'b' && look.touch, ready = new Set(), bare = () => touched() && (now < placeAt || now < placeAt + 3000 && !CREW.every(p => ready.has(p))), shut = d => touched() && (d.k === active ? tt.st === 'off' : tt.shut(crew().slice(crew().indexOf(active) + 1).concat(crew().slice(0, crew().indexOf(active))).indexOf(d.k)));   // look 9
function perform(on) { if (on && (mode !== 'work' || touched() && tt.st !== 'on')) return; const was = !!acting; acting = on ? now + (active === 'mimo' && !RM ? 1e9 : (SCENE[active] || 13) * 1000) : 0; if (on) { seen7 = 1; day.once = true; day.done = false } if (was === !!on) return; body.classList.toggle('acting', !!on); if (lined()) layoutSlots(); if (!on && byKey) { byKey = false; const b = look.tap; setTimeout(() => b?.isConnected && b.focus(), 60) } }
const crew = () => KEYS.indexOf(active) < MAIN ? KEYS.slice(0, MAIN) : KEYS.slice(MAIN), queue = { x: 0, end: 0, h: 0 };
function seats5() {                                                    // where the small ones are, every frame, so they ride along when the column opens and closes
  if (five() === 'a') for (const k of KEYS) { const r = rect(look.anchor(k)); seat[k] = { cx: r.cx, cy: r.cy, w: r.w, h: r.h } }
  if (!lined()) return; const L = crew(), i = L.indexOf(active), next = L.slice(i + 1).concat(L.slice(0, i)), top = parseFloat(getComputedStyle(body).getPropertyValue('--top')) || 40, base = H - top, s = slot.phone, pw = Math.min(s.h * AR.phone, s.w), edge = parseFloat(getComputedStyle(body).getPropertyValue('--edge')) || 28;
  const names = stepsEl.classList.contains('side') ? 0 : rect(stepsEl).x + stepsEl.offsetWidth + 40, x0 = Math.max(s.x + pw + 28, names); let h = Math.min(124, H * .135), g = Math.min(28, W * .016);
  const span = () => next.reduce((n, k) => { const f = lead(k).form, v = f === 'phone' ? h : f === 'slab' ? h * .82 : h * .68; return n + v * (f === 'slab' ? 1 : AR[f]) + g }, h * .44), fit = Math.min(1, (W - edge - (W <= 1000 ? s.x : lead(active).form === 'phone' ? x0 : 0)) / span()); h *= fit; g *= fit; queue.h = h; const most = W - span() - edge;   // the whole line gets smaller together before it would run off the page
  let x = queue.x = W <= 1000 ? Math.min(s.x, most) : lead(active).form === 'phone' ? x0 : Math.min(x0, most); for (const k of KEYS) seat[k].off = true;
  for (const k of next) { const f = lead(k).form, hh = f === 'phone' ? h : f === 'slab' ? h * .82 : h * .68, w = hh * (f === 'slab' ? 1 : AR[f]); seat[k] = { cx: x + w / 2, cy: base - hh / 2, w, h: hh, off: false }; x += w + g } queue.end = x; queue.base = base;
  for (const k of KEYS) { const b = look.line[k], q = seat[k], on = next.includes(k) && !shut(lead(k)); b.hidden = !on; if (on) { b.style.cssText = `left:${q.cx - q.w / 2}px;top:${q.cy - q.h / 2}px;width:${q.w}px;height:${q.h}px` } }
  if (look.tap) { look.tap.hidden = !!acting || touched() && (tt.st !== 'on' || !!tt.fly || !!tt.busy); look.tap.style.cssText = `left:${x}px;top:${base - h * .88}px;width:${h * .44}px;height:${h * .88}px` }
}
function placeList(flip) {                                             // the open piece takes its own place in the list, and the rest make room
  const rows = $$('#list li,#list h3'), was = flip && !RM ? rows.map(e => e.getBoundingClientRect()) : null; for (const e of rows) e.getAnimations().forEach(a => a.cancel()); const p = $(`.piece[data-k=${active}]`), wide = W > 760, work = KEYS.indexOf(active) < MAIN;
  $$('#list li').forEach(e => { const on = wide && e.dataset.k === active; e.firstElementChild.style.display = on ? 'none' : ''; e.style.height = on && work ? p.offsetHeight + 'px' : ''; if (on && !work) e.style.display = 'none'; else e.style.display = '' }); const gap = $('#list .gap'); gap.style.height = wide && !work ? p.offsetHeight + 'px' : '0';
  if (wide) p.style.top = (work ? $(`#list li[data-k=${active}]`) : gap).getBoundingClientRect().top + 'px'; else p.style.top = '';
  return () => was && rows.forEach((e, i) => { const n = e.getBoundingClientRect(), dx = was[i].left - n.left, dy = was[i].top - n.top; if (was[i].width && n.width && Math.abs(dx) + Math.abs(dy) > 1) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1)' }) });
}
function putSteps() {                                                // the screen names belong to the device: beside a phone, under anything wide
  const p = place(lead(active)), side = !['slab', 'lap', 'film'].includes(lead(active).form) && W > 760, low = lead(active).form === 'lap' ? p.w * .055 : 0; stepsEl.classList.toggle('side', side); const n = stepsEl.offsetHeight;
  stepsEl.style.transform = side ? `translate(${Math.round(p.x + p.w / 2 + 28)}px,${Math.round(p.y - p.h / 2 + (lead(active).phone ? 14 : 0))}px)` : `translate(${Math.round(W < 761 ? 20 : p.x - p.w / 2)}px,${Math.round(p.y + p.h / 2 + low + (W < 761 ? 8 : 18))}px)`;
}
function fillSteps() { stepsEl.replaceChildren(...STEPS[active].map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => turn(active, i); return b })); mark(); fillHint() }
const HINT = { mimo: 'Press to send the light', steeped: 'Hold the water to steep it', trail: 'Drag the sand to leave a trail', today: 'Hold the water to call the koi', miscast: 'Hold the water to step into the light', ot: '', fifty: 'Hold the water to grow flowers', ltd: 'Hold the water to spin the clock', asked: '', bmlm: 'Grab the little one' };
let restAt = 0, tipOn = false, tipT = 0; const fillHint = () => { hint.textContent = HINT[active]; restAt = now };
function tip() {                                                     // one instruction, only when somebody is resting on the water and has not tried it yet
  const say = day.on ? { mimo: 'Drag to move the day' } : wd.clean ? { ...HINT, steeped: 'Hold the cup to make a splash', miscast: '', trail: 'Drag to leave a trail' } : HINT;
  if (!tipOn) hint.textContent = say[active];
  const free = say[active] && !wd.quiet && mode === 'work' && !front.v && !covered() && !pan && !wd.done[ID[active]], quiet = now - restAt; let on = false;
  if (FINE) { on = free && overWater && quiet > 650 && !cast.hit(ptr.x, ptr.y); if (on && !tipOn) hint.style.transform = `translate(${Math.min(W - hint.offsetWidth - 12, ptr.x + 16)}px,${Math.min(H - 60, ptr.y + 20)}px)` }
  else { on = free && active === 'mimo' && !tipT && 0 && quiet > 2600; if (quiet > 8000) tipT = 1; if (on && !tipOn) hint.style.transform = `translate(${(W - hint.offsetWidth) / 2}px,${place(lead(active)).y + place(lead(active)).h / 2 - 62}px)` }
  if (on !== tipOn) { tipOn = on; hint.classList.toggle('show', on) }
}
const mark = () => [...stepsEl.children].forEach((b, i) => b.setAttribute('aria-current', i === pager[active].to));
const menu = on => { body.classList.toggle('menu', on); if (!phone()) $('#all').textContent = on ? 'Close' : 'All pieces'; $('#all').setAttribute('aria-expanded', on) };
function dress() { body.dataset.active = active; menu(false); $('#here').textContent = $(KEYS.indexOf(active) < MAIN ? '#g1' : '#g2').textContent; body.dataset.group = KEYS.indexOf(active) < MAIN ? 'work' : 'play'; $$('.piece').forEach(e => { const on = e.dataset.k === active; e.classList.toggle('on', on); e.inert = !on }); $$('.mini').forEach(e => e.setAttribute('aria-current', e.dataset.k === active)); for (const d of leads) d.el.classList.toggle('up', d.k === active) }
function bring(k, page) {
  if (!k || k === active || mode !== 'work' || front.v) return false; byKey = false; perform(false); const from = lead(active), to = lead(k); active = k; to.hot = false; dress(); const settle = placeList(true); if (skin()) { look.update(); jam.mend() } measure(); settle(); for (const w of words) if (w.k === active) { w.x = w.lx; w.y = w.ly; w.s = w.ls }
  if (page != null) { turn(k, page); pager[k].p = pager[k].to; pager[k].v = 0 } stepsEl.classList.add('wait'); fillSteps(); putSteps(); jam.list(); after(320, () => { stepsEl.classList.remove('wait') }, 'steps'); wd.lift(); frame_ = 0; wd.become(ID[k], to.x, to.y, RM);
  if (RM) { for (const d of leads) seatNow(d); stepsEl.classList.remove('wait'); return true }
  water.calm = 0; plop(to.x, to.y, .8, null, 26); const p = place(to); after(260, () => plop(p.x, p.y, 1.5, TINT[k], 70), 'land2'); to.vry += 5 * (to.x < p.x ? -1 : 1); from.vry += 3; from.vrx -= 2; return true;
}
function turn(k, i, from) { const g = pager[k], n = screens[k].length - 1, was = g.to; if (from != null) i = clamp(i, Math.round(from) - 1, Math.round(from) + 1); g.to = clamp(i, 0, n); if (RM) g.p = g.to; if (k === 'today' && g.to === 2 && was !== 2) try { screens.today[2].vid.currentTime = 0 } catch { } if (k === active) mark() }
const around8 = d => { const L = lined() ? crew() : KEYS; return L[(L.indexOf(active) + d + L.length) % L.length] }, step = d => bring(around8(d), 0);
function onward(d) { if (bare()) return; const g = pager[active], next = g.to + d; g.free = false; if (next >= 0 && next < screens[active].length) turn(active, next); else bring(around8(d), d > 0 ? 0 : 99) }
let flowAt = 0, flowWait = 0; const UNIT = 300;
function flow(px) { if (bare()) return;                                                  // one endless scroll: through the screens, into the next piece, round and round
  if (mode !== 'work' || now < flowWait || front.v || body.classList.contains('menu')) return; const g = pager[active], n = screens[active].length - 1; if (!g.free) { g.pos = g.to; g.free = true } g.pos += px / UNIT; flowAt = now; const d = g.pos > n + .5 ? 1 : g.pos < -.5 ? -1 : 0;
  if (d) { g.free = false; if (bring(around8(d), d > 0 ? 0 : 99)) flowWait = now + 380; return } const i = clamp(Math.round(g.pos), 0, n); if (i !== g.to) turn(active, i);
}

// ---- music on, music off ----
const run = code => { try { return home.contentWindow.eval(code) } catch { return undefined } };
const real = () => { try { return home.contentDocument.getElementById('statement') } catch { return null } };
let landing = false, veilT; function veil(on) { const st = real(); if (!st) return; clearTimeout(veilT); if (on) { st.style.transition = 'none'; st.style.opacity = 0 } else if (st.style.opacity !== '') { st.style.transition = 'opacity .28s'; st.style.opacity = 1; veilT = setTimeout(() => { st.style.removeProperty('opacity'); st.style.removeProperty('transition') }, 320) } }
function theirBar() { try { const d = home.contentDocument, W1 = innerWidth, els = [d.getElementById('bar'), ...d.querySelectorAll('.cap.gl')], r = els.map(e => e && rect(e)).find(r => r && r.w > 200 && r.h > 30 && r.h < 90); if (r) return W1 < 761 ? { ...r, x: 14, w: W1 - 28, cx: W1 / 2 } : r } catch { } return { x: W / 2 - 195, y: H - 100, w: 390, h: 46, cx: W / 2, cy: H - 77 } }
function meet() {                                                    // the same words, where the home page has them
  const st = real(), T = st ? [...st.querySelectorAll('.w')] : [], text = T.map(e => e.textContent); for (const w of words) { w.px = null }
  const groups = [words.filter(w => w.g), words.filter(w => w.k === active && w.name), words.filter(w => w.k === active && !w.name)];
  for (const g of groups) { const t = g.map(w => w.el.textContent), at = text.findIndex((_, i) => t.every((x, j) => text[i + j] === x)); if (at < 0 || !g.length) continue; g.forEach((w, j) => { const r = rect(T[at + j]); w.px = r.cx; w.py = r.cy; w.ps = parseFloat(home.contentWindow.getComputedStyle(T[at + j]).fontSize) }) }
  for (const w of words) { const lost = w.px == null; w.el.classList.toggle('lost', lost); if (lost) { w.px = w.lx; w.py = w.ly; w.ps = w.ls } }
}
function setMode(to) { mode = to; body.dataset.mode = to; home.inert = to === 'work'; layer.inert = bar.inert = to === 'play'; if (to === 'work') { body.classList.remove('reading'); back.hidden = true } }
let wasOn = false;
function wake() { if (run('mode') === 'file' && run('!!(audioEl&&audioEl.src)') && wasOn) run('togglePlay()'); else if (!run('playing') || run('typeof autoPending!=="undefined"&&autoPending')) run('startDemo()') }
function hushMusic() { wasOn = !!run('playing') && run('mode') !== 'mic'; run('if(playing){stopAll();setPlaying(false)}') }   // quiet means quiet: the song stops, and the mic is let go
function go(to) {
  if (to === mode) return; const moving = front.v !== 0; let p; cancel('land');
  if (to === 'play') { const r = rect(skin() ? look.trigger : $('#go')); p = { x: r.cx, y: r.cy }; wake() } else { const r = rect($('#scroll')); p = { x: r.cx, y: r.cy }; hushMusic() }
  landing = false; release(); setMode(to); shell.to = to === 'play' ? theirBar() : rest;
  if (RM || !gl) { if (to === 'play') arrive(); else { away = false; body.classList.remove('away'); layout(true) } return }
  if (moving) { front.v *= -1; water.warp = 2.3; return }
  if (to === 'work') { after(1800, () => mode === 'work' && rest4(true), 'rest'); away = false; body.classList.remove('away'); measure(); meet(); water.resize(W, H); shell.to = rest; shell.op = 1; for (const w of words) { w.gone = shown(w); if (w.gone) { w.x = w.px; w.y = w.py; w.s = w.ps; w.vx = w.vy = w.vs = 0 } } for (const d of leads) { seatNow(d); d.gone = true; d.sub = 1; d.op = 0 } } else meet();
  veil(true); Object.assign(front, { x: p.x, y: p.y, R: 1, v: 1, hole: to === 'play' }); front.max = Math.hypot(Math.max(p.x, W - p.x), Math.max(p.y, H - p.y)) + 90;
  water.calm = 0; water.warp = 2.3; plop(p.x, p.y, 2.4, LIME, 30); water.drop(p.x, p.y, 64, 9);
}
function sweep(dt) {
  if (!front.v) return; front.R += front.v * water.speed * dt; const far = (x, y) => Math.hypot(x - front.x, y - front.y) < front.R === front.hole;
  for (const w of words) { if (!shown(w)) continue; const g = front.hole ? far(w.lx, w.ly) : far(w.px, w.py); if (g !== w.gone) { w.gone = g; const d = Math.hypot(w.x - front.x, w.y - front.y) || 1; w.vx += (w.x - front.x) / d * 220; w.vy += (w.y - front.y) / d * 220; w.vr += rnd(-2.5, 2.5) } }
  for (const d of leads) { const g = far(d.x, d.y); if (g !== d.gone) { d.gone = g; d.vrx += g ? 5 : -4; d.vry += rnd(-3, 3); plop(d.x, d.y, d.k === active ? 1 : .4, null, d.k === active ? 60 : 16) } }
  if (front.v > 0 ? front.R <= front.max : front.R >= 0) return; front.v = 0; front.hole = true;
  if (mode === 'work') { front.R = 0; after(420, () => veil(false), 'land') } else { front.R = 9e3; after(560, () => { if (mode === 'play' && !front.v) land() }, 'land') }
}
function land() { veil(false); landing = true; $('#stage').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }).finished.then(a => { if (mode === 'play' && !front.v) arrive(); a.cancel() }, () => { }) }
function arrive() { veil(false); away = true; front.v = 0; landing = false; body.classList.add('away'); back.hidden = false; putBack() }
function putBack() { const b = theirBar(), w = back.offsetWidth; back.style.left = (innerWidth < 761 ? (innerWidth - w) / 2 : Math.max(20, b.x - w - 18)) + 'px'; back.style.top = (innerWidth < 761 ? b.y - 58 : b.cy - 23) + 'px' }
$('#go').addEventListener('click', () => { rest4(false); go('play') }); cast.onDj = () => five() === 'b' ? 0 : look.n === 1 && !phone() ? jamming() : go('play'); hot = false; for (const [e, v] of [['pointerenter', 1], ['pointerleave', 0], ['focus', 1], ['blur', 0]]) $('#go').addEventListener(e, q => { if (q.pointerType === 'touch') return; hot = !!v; body.classList.toggle('hot', hot && !RM) });
$$('#list b').forEach((b, i) => b.style.setProperty('--n', i)); $('#scroll').addEventListener('click', () => { go('work'); $('#go').focus({ preventScroll: true }) });

// ---- the phone ---- a story: one card, one thing. tap right for the next, left for the last, hold to stop time
const SCENE = { mimo: 10, steeped: 16, trail: 9, bmlm: 15, today: 9, miscast: 9.3, fifty: 9, ltd: 12 }, helloEl = $('#hello'), barsEl = $('#bars'), HI = [...helloEl.children].map((el, i) => ({ el, i, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, s: .2, o: 0 }));
tale.cards = [{ t: 'hello' }, { t: 'home' }, ...KEYS.flatMap(k => [...(k === KEYS[MAIN] ? [{ t: 'play' }] : []), ...(k === 'ot' ? [{ t: 'scene', k, i: 0 }, { t: 'scene', k, i: 1 }] : k === 'bmlm' ? STEPS[k].map((_, i) => ({ t: i ? 'screen' : 'scene', k, i })) : [...STEPS[k].map((_, i) => ({ t: 'screen', k, i })), { t: 'scene', k, i: 0, x: true }])])];
const isWork = k => KEYS.indexOf(k) < MAIN, first = k => tale.cards.findIndex(c => c.k === k), PLAY = tale.cards.findIndex(c => c.t === 'play');
const go3 = (dir, x, y) => { const L = tale.cards, c = card(); if (c.x) return go2(first(c.k), x, y); let i = tale.at; do i += dir; while (L[i]?.x); go2(i < 1 ? 1 : i, x, y) };   // the acted scenes are extras, so next and back walk past them
const pages = {}; for (const [t, name, keys] of [['home', 'Selected work', KEYS.slice(0, MAIN)], ['play', 'Playground', KEYS.slice(MAIN)]]) {      // two pages of contents: the work first, the playground behind one door
  const el = document.createElement('section'), pic = k => `<i data-form="${lead(k).form}" style="background-image:url(${lead(k).vid.getAttribute('poster')})"></i>`, title = k => $(`.mini[data-k=${k}] b`).textContent; el.className = 'page'; el.dataset.t = t;
  el.innerHTML = `<p class="ph" role="heading" aria-level="2">${name} <span>${keys.length}</span></p><div class="grid">${keys.map(k => `<button type="button" data-k="${k}">${pic(k)}<b>${title(k)}</b></button>`).join('')}</div>` + (t === 'home' ? `<button type="button" class="door"><b>Playground <span>${KEYS.length - MAIN}</span></b><span class="row">${KEYS.slice(MAIN).map(pic).join('')}</span></button><p class="foot"></p>` : '');
  if (t === 'home') { el.querySelector('.foot').append(...$$('.links a').map(a => a.cloneNode(true))); el.querySelector('.door').onclick = () => go2(PLAY) } el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => go2(first(b.dataset.k), W / 2, H / 2, rect(b.querySelector('i')))); el.addEventListener('click', e => { if (performance.now() - (tale.since || 0) < 380) { e.stopPropagation(); e.preventDefault() } }, true); $('#stage').append(el); pages[t] = el;   // the tap that opened this page must not also press what lands under the finger
}
function sign() {                                                     // where you are, and the way back
  const c = card(), w = isWork(c.k), n = w ? MAIN : KEYS.length - MAIN, at = KEYS.indexOf(c.k) + 1 - (w ? 0 : MAIN); $('#all').innerHTML = c.t === 'play' ? 'Selected work' : c.k ? `${w ? 'Selected work' : 'Playground'}<span>${at} of ${n}</span>` : ''; for (const t in pages) pages[t].inert = c.t !== t;
}
const GAP = .09, HELLO = { fix: .75 + HI.length * GAP + .5, end: .75 + HI.length * GAP + 1.9 }, zero = { kind: '', e: 0, floor: 0, hand: [0, 0], fix: HELLO.fix, end: HELLO.end }, lasts = c => c.t === 'hello' ? HELLO.end + .85 : !c.k ? Infinity : c.k === 'ot' ? filmEl.firstElementChild?.live ? FILM[c.i][2] : 13 : c.t === 'scene' ? SCENE[c.k] : 7;
function go2(i, x = W * .5, y = H * .55, from) {                          // go to a card
  const n = tale.cards.length, was = card(); if (i >= n) i = 1; if (i < 0) i = 0; tale.at = i; tale.e = 0; const c = card(); body.dataset.card = c.t; wd.lift(); wd.quiet = cast.quiet = c.t === 'screen';
  if (c.k) { const fresh = c.k !== active; if (fresh) { active = c.k; dress(); measure(); for (const w of words) if (w.k === active) { w.x = w.lx; w.y = w.ly; w.s = w.ls; w.vx = w.vy = w.vs = 0 } for (const d of leads) if (d.k !== active) { d.op = 0; d.sub = 1 } } const g = pager[c.k]; if (c.k === 'today' && c.i === 2) try { screens.today[2].vid.currentTime = 0 } catch { } g.to = c.i; g.free = false; if (fresh || was.t !== c.t && c.t === 'screen') { g.p = c.i; g.v = 0 } if (fresh || was.t !== c.t) { layoutSlots(); if (c.t === 'screen' || c.k === 'bmlm' || c.k === 'ot') { const d = lead(c.k); if (fresh || d.op < .1) { seatNow(d); d.sub = 1; d.op = 0; d.on = true; d.vrx = -2; if (from) { Object.assign(d, { x: from.cx, y: from.cy, w: from.w, h: from.h, sub: 0, op: 1, vrx: 0 }) } } } }
    if (c.k === 'mimo') { wd.want = 0; if (fresh || c.t === 'scene') { wd.side = 0; wd.ball = null; wd.lampA = 1; if (c.t === 'scene') wd.lampB = 0 } if (c.t === 'screen' && was.t !== 'scene') wd.lampB = 1; } fillSteps(); $('#here').textContent = STEPS[c.k][c.i]; $('#here').classList.remove('lt'); $('#here').lite = false; wd.become(ID[c.k], x, y, RM) } else { wd.become(0, x, y, RM); if (c.t === 'home') try { sessionStorage.setItem('ying-met', 1) } catch { } if (c.t === 'hello') for (const w of HI) Object.assign(w, { o: 0, s: .2, thrown: false }) }
  sign(); const mine = tale.cards.filter(q => q.k && q.k === c.k && !q.x), at = mine.indexOf(c); barsEl.replaceChildren(...(c.x ? [] : mine).map((q, j) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = STEPS[q.k][q.i]; b.style.setProperty('--v', j < at ? 1 : 0); if (j === at) b.setAttribute('aria-current', 'step'); b.onclick = () => go2(tale.cards.indexOf(q)); return b })); tale.bar = barsEl.children[at]; if (!RM) plop(x, y, .7); frame_ = 0;
}
const layoutSlots = () => { body.classList.add('measuring'); $$('.slot').forEach(e => slot[e.dataset.form] = rect(e)); body.classList.remove('measuring') };
const jump = d => { const L = tale.cards, c = card(); let i = tale.at; if (d > 0) { do i++; while (i < L.length && L[i].k && L[i].k === c.k); } else { while (i > 0 && L[i - 1].k === c.k && c.k) i--; i--; const k = L[i]?.k; while (i > 0 && k && L[i - 1].k === k) i-- } if (i < 1) i = 1; go2(i, d > 0 ? W * .9 : W * .1) };
function tell(dt) {
  const c = card(), P = tale.press; if (P && !P.held && pan !== 'toss' && now - P.t > 190 && P.far < 12) { P.held = true; pan = 'piece'; if (active !== 'mimo') wd.touch(ptr.x, ptr.y) }
  const stop = RM || P || body.classList.contains('menu') || covered() || mode !== 'work' || front.v; if (!stop) tale.e += dt; const T = lasts(c); if (tale.bar) tale.bar.style.setProperty('--v', Math.min(1, tale.e / T).toFixed(4));
  if (c.k === 'mimo' && c.t === 'scene') wd.want = tale.e < 2.4 ? 0 : tale.e < 7.6 ? 1 : 0; if (c.k === 'trail' && c.t === 'screen') { const v = clamp((tale.e - 1.2) / 4.2, 0, 1), f = .92 * 678 / 1200, l = .145; for (const d of screens.trail) d.win = [l + (1 - f - l) * smooth(v), f]; lead('trail').win = lead('trail').win } if (c.t === 'hello') hello(dt); if (!stop && tale.e >= T) go3(1);
}
function hello(dt) {                                                 // the sentence, thrown up one word at a time
  const e = RM ? HELLO.fix + 1 : tale.e, base = rect(helloEl), logo = rect($('.px-logo'));
  for (const w of HI) { const t0 = .75 + w.i * GAP; if (w.hx == null || w.W !== W) { w.W = W; w.hx = w.el.offsetLeft + w.el.offsetWidth / 2; w.hy = w.el.offsetTop + w.el.offsetHeight / 2 } const X = base.x + w.hx, Y = base.y + w.hy, k = Math.sin(w.i * 12.9) , q = Math.sin(w.i * 7.3 + 2);
    if (RM) { w.x = w.y = w.r = 0; w.s = w.o = 1 } else if (e < t0) { w.o = 0; w.x = zero.hand[0] - X; w.y = zero.hand[1] - Y; w.r = k * 2; w.s = .25; w.vx = w.vy = w.vr = 0 } else { if (!w.thrown) { w.thrown = true; w.vx = -w.x * 2.2; w.vy = -900 - Math.random() * 260; w.vr = k * 9 } const fix = e > HELLO.fix + w.i * .035, out = e > HELLO.end + w.i * .018, tx = out ? logo.cx - X : fix ? 0 : k * 8, ty = out ? logo.cy - Y : fix ? 0 : q * 9, tr = fix ? 0 : k * .22, ks = out ? 60 : fix ? 260 : 120, cs = out ? 15 : fix ? 15 : 13; for (const [p, v, to] of [['x', 'vx', tx], ['y', 'vy', ty], ['r', 'vr', tr]]) { w[v] += ((to - w[p]) * ks - w[v] * cs) * dt; w[p] += w[v] * dt } w.s += ((out ? .10 : 1) - w.s) * (1 - Math.exp(-dt * (out ? 5.5 : 9))); w.o = out ? Math.max(0, w.o - dt * 1.9) : 1 }
    w.el.style.opacity = w.o; w.el.style.transform = `translate(${w.x.toFixed(1)}px,${w.y.toFixed(1)}px) rotate(${w.r.toFixed(3)}rad) scale(${w.s.toFixed(3)})` }
}
function cards(pour) { day.live = wd.day = false;                                               // where everybody stands when they have the whole screen
  const c = card(), k = active, d = place(lead(k)), y1 = H - 142, x0 = 10, x1 = W - 10, w = x1 - x0, y0 = 188, z = { pour, page: pager.ot.to, A: { x0, x1, y0, y1 } }; zero.kind = c.t === 'hello' ? c.t : ''; zero.e = RM ? HELLO.fix + 1.2 : tale.e; zero.floor = H - (c.t === 'hello' ? 70 : 90); cast.zone(0, zero); cast.dj = null; wd.path = null; if (c.t === 'home') { const r = rect(pages.home.querySelector('.row')); cast.dj = { x: W - 44, y: r.y + r.h, h: 74, p: 'pockets', f: -1 } } if (c.t === 'screen' && k !== 'bmlm') { const s = d.form === 'slab' || lead(k).form === 'slab'; cast.dj = s ? { x: W - 52, y: d.y - d.h / 2 + 3, h: 62, p: 'pockets', f: -1 } : { x: Math.min(W - 24, d.x + d.w / 2 + 30), y: d.y + d.h / 2, h: 74, p: 'pockets', f: -1 } } if (!c.k) return;
  z.L = { x0, x1: x0 + w * .62, y0, y1 }; z.R = { x0: x0 + w * .60, x1, y0, y1: y1 + 6 }; wd.cut = x0 + w * .66; if (k === 'today' || k === 'fifty') z.L = { ...z.A }; if (k === 'steeped') z.A = { x0: 14, x1: W - 14, y0: y0 + 10, y1: y1 - 14 };
  if (k === 'ltd') { const R = Math.min(w / 2.06, (y1 - y0) / 2.26); z.C = { x: W / 2, y: y1 - 14, h: R * 1.16 } } if (k === 'trail') { z.R = { x0: W * .30, x1: W - 4, y0: y0 + 60, y1 }; z.T = null; wd.path = [[W + 50, 206], [-W * .12, 236], [W * .92, 420], [W * .20, H - 176]] }
  if (k === 'bmlm') { const L = lead('bmlm'); z.dev = L; z.floor = y1 - 6 } if (k === 'ot') { z.dev = d; z.W = { x0: 12, x1: W - 12, y0: d.y + d.h / 2 + 26, y1 } } cast.zone(ID[k], z);
}
function fingerDown(e) { ptr.x = e.clientX; ptr.y = e.clientY; moved = 0; track = [[e.timeStamp, e.clientX, e.clientY]]; downAt = e.timeStamp; const who = cast.hit(ptr.x, ptr.y); tale.press = { x: ptr.x, y: ptr.y, t: now, far: 0, who }; if (who?.small && card().t === 'scene' && cast.grab(who, ptr.x, ptr.y)) { pan = 'toss'; tale.press.toss = true } try { layer.setPointerCapture(e.pointerId) } catch { } }
addEventListener('pointermove', e => { const P = tale.press; if (P) P.far = Math.max(P.far, Math.hypot(e.clientX - P.x, e.clientY - P.y)) }, { passive: true });
function fingerUp(e) {
  const P = tale.press; if (!P) return; tale.press = null; tale.since = performance.now(); const dx = e.clientX - P.x, dy = e.clientY - P.y, quick = now - P.t < 330; if (P.toss && !(quick && P.far < 12)) { release(); return } if (P.toss) { cast.toss = null; pan = null } if (P.held) { release(); return } pan = null; if (card().t !== 'hello' && !card().k && P.far < 40) return; if (!card().k && P.far < 40) { go2(tale.at + (e.clientX < W * .3 && tale.at ? -1 : 1), e.clientX, e.clientY); return }
  if (P.far < 14 && P.who?.k.endsWith('dj')) { if (card().k) go2(tale.cards.findIndex(c => c.x && c.k === card().k), e.clientX, e.clientY) } else if (P.far < 14) go3(e.clientX < W * .32 ? -1 : 1, e.clientX, e.clientY); else if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) jump(dx < 0 ? 1 : -1); else if (dy < -60 && card().k) openSheet(active);
}
$('header').addEventListener('click', () => { if (phone()) go2(0) });
const rest4 = on => { if (phone() || !on) home.classList.toggle('rest', on) };                    // the music page sleeps while the story is on, so the phone stays cool

// ---- hands ----
const ptr = { x: -999, y: -999 }; let from = [0, 0], overWater = false, downAt = 0, grab = null, pan = null, moved = 0, dragged = false, track = [];
$$('.mini').forEach(b => { const d = lead(b.dataset.k); b.addEventListener('click', () => { if (phone()) { menu(false); go2(tale.cards.findIndex(c => c.k === b.dataset.k)) } else if (b.dataset.k === active) openSheet(active); else bring(b.dataset.k, 0) }); const hot = on => { d.hot = on }; b.addEventListener('pointerenter', e => e.pointerType !== 'touch' && hot(true)); b.addEventListener('pointerleave', () => hot(false)); b.addEventListener('focus', () => b.matches(':focus-visible') && hot(true)); b.addEventListener('blur', () => hot(false)) });
$('#all').addEventListener('click', () => phone() ? go2(card().k && !isWork(card().k) ? PLAY : 1) : menu(!body.classList.contains('menu'))); addEventListener('keydown', e => e.key === 'Escape' && (perform(false), menu(false), tellMe(false)));
layer.addEventListener('pointerdown', e => { if (e.button || mode !== 'work' || e.target.closest('a,button,#list')) return; if (body.classList.contains('menu')) { menu(false); return } if (phone()) return fingerDown(e); ptr.x = e.clientX; ptr.y = e.clientY; moved = 0; dragged = false; track = [[e.timeStamp, e.clientX, e.clientY]]; from = [ptr.x, ptr.y]; const el = e.target.closest('.dev.up'), who = cast.hit(ptr.x, ptr.y); downAt = e.timeStamp; if (who && (!el || who.front)) { if (cast.grab(who, ptr.x, ptr.y)) { pan = 'toss'; layer.style.cursor = 'grabbing' } try { layer.setPointerCapture(e.pointerId) } catch { } return } plop(ptr.x, ptr.y, el ? .5 : .7); if (el) { grab = lead(active); grab.press = 1; pan = 'screen'; try { el.setPointerCapture(e.pointerId) } catch { } } else { pan = 'piece'; wd.touch(ptr.x, ptr.y); try { layer.setPointerCapture(e.pointerId) } catch { } } });
layer.addEventListener('contextmenu', e => { if (!FINE) e.preventDefault() });
addEventListener('pointermove', e => {
  if (away) return; overWater = !!e.target.closest?.('#layer') && !e.target.closest('a,button,.dev'); if (Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 3) restAt = now; const x = e.clientX, y = e.clientY, dx = x - ptr.x, dy = y - ptr.y, d = Math.hypot(dx, dy); ptr.x = x; ptr.y = y; if (d > 600) return; moved += d; if (moved > 6) dragged = true; track.push([e.timeStamp, x, y]); while (track.length > 2 && e.timeStamp - track[0][0] > 90) track.shift();
  if (pan === 'piece' && e.pointerType === 'touch' && moved > 9 && e.timeStamp - downAt < 240) { pan = 'flow'; wd.still0() }   // a quick swipe scrolls, a rest and then a drag plays
  if (pan === 'screen' || pan === 'flow') { if (e.pointerType !== 'touch') flow(-(Math.abs(dy) >= Math.abs(dx) ? dy : dx) * (pan === 'flow' ? 1.7 : 1.2)); if (dragged && grab) grab.press = 0 }
  if (!pan && FINE) layer.style.cursor = cast.hit(x, y)?.small ? 'grab' : day.on && overWater ? 'ew-resize' : '';
  if (pan === 'piece') { if (day.on) day.scrub(dx * 2.3); else wd.drag(x, y) }
  if (RM || e.pointerType === 'touch' && !pan) return; if (d > 1 && !e.target.closest?.('#bar,header,dialog')) { const n = Math.min(8, Math.ceil(d / 16)); for (let i = 1; i <= n; i++) water.drop(x - dx * (1 - i / n), y - dy * (1 - i / n), 9, Math.min(.85, d * .035)) }
}, { passive: true });
function release(vx = 0, vy = 0, touch = false) {
  const p = pan, t = grab; pan = grab = null; if (t) t.press = 0; if (p === 'piece') wd.lift();
  if (p === 'toss') { cast.drop(); layer.style.cursor = '' } if ((p === 'screen' || p === 'flow') && touch) { const dx = ptr.x - from[0], dy = ptr.y - from[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) > 36) Math.abs(dy) >= Math.abs(dx) ? step(dy < 0 ? 1 : -1) : turn(active, pager[active].to + (dx < 0 ? 1 : -1)) }   // up and down for the next piece, sideways for the next screen
  else if (p === 'screen' || p === 'flow') flow(-clamp((Math.abs(vy) > Math.abs(vx) ? vy : vx) * .16, -170, 170));
}
addEventListener('pointerup', e => { if (phone()) return fingerUp(e); if (e.pointerType === 'touch') setTimeout(() => { if (!pan) ptr.x = ptr.y = -999 }, 0); if (!pan) return; const tap = pan === 'screen' && moved < 7, a = track[0], b = track[track.length - 1], dt = Math.max(16, b[0] - a[0]) / 1000; release((b[1] - a[1]) / dt, (b[2] - a[2]) / dt, e.pointerType === 'touch'); if (tap) openSheet(active) }); addEventListener('pointercancel', () => { tale.press = null; release() });
addEventListener('wheel', e => { if (mode !== 'work' || covered() || e.ctrlKey) return; e.preventDefault(); flow(clamp((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1), -160, 160)) }, { passive: false });
addEventListener('keydown', e => { if (mode !== 'work' || covered()) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key], v = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); step(k) } else if (v) { e.preventDefault(); onward(v) } });

// ---- the resume ----
const cv = resume({ RM, onOpen: () => { still = now + 900; perform(false) }, onClose: early => { still = 0; if (!early) tt.over = null } }), covered = () => sheet.open || cv.on;
addEventListener('click', e => { const a = e.target.closest?.('#look .ft a:first-child'); if (!a || !touched() || phone() || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); cv.open() });

const sheet = $('#sheet'), sb = $('#sheet-b'); let still = 0, nudged = false, openedAt = 0; const FIFTY = [['Flowers', 'play/fifty-flowers.html'], ['Cars', 'play/fifty-cars.html'], ['Herbs', 'assets/herb-cabinet.html']];
function fit() { const f = sb.querySelector('iframe[data-wide]'); if (!f) return; const w = sb.clientWidth, h = sb.clientHeight, k = w < 700 ? 1 : Math.min(1, w / 1440); f.style.cssText = `width:${w / k}px;height:${h / k}px;transform:scale(${k})` }
function frame(src, title, wide) { const f = document.createElement('iframe'); f.title = title; f.src = src; if (wide) f.dataset.wide = 1; f.addEventListener('load', () => { try { f.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) sheet.close() }) } catch { } }); sb.replaceChildren(f); fit() }
function openSheet(k) {
  if (jam.on) run('duck(true)');
  const a = $(`.read[data-k=${k}]`), name = $(`.piece[data-k=${k}] h2`).textContent;  $('#sheet-t').textContent = name; $('#tabs').replaceChildren(); const M = 'home/clips/';
  if (k === 'miscast') sb.innerHTML = '<div class="wip"><video src="img/miscast-cover.mp4" poster="img/miscast.jpg" muted loop autoplay playsinline controls></video><p>AI characters act out scenes together. An experiment in AI-to-AI interaction.</p><p>The full write-up for this one is still in the works.</p></div>';
  else if (k === 'today') sb.innerHTML = '<div class="wip flow"><p class="why">I made Today to see my day before I open my laptop, and to leave before the water gets too high. Pouring it out is the part I come back for.</p><p>Each task opens to its smallest first step. Every tap adds water, and even when it covers my list, the koi are still in there talking about my day. When the pool is full, I turn the phone over and start fresh.</p><div>' + STEPS.today.map((t, i) => `<figure><video${i === 2 ? ' data-flip' : ''} src="${M}d${i}.mp4" poster="${M}d${i}.jpg" muted loop autoplay playsinline></video><figcaption>${t}</figcaption></figure>`).join('') + '</div><p class="fine">Shown with sample tasks.</p></div>';
  else if (k === 'ot') { const play = i => { frame(vimeo(FILM[i][0], 'autoplay=1&title=0&byline=0&portrait=0'), FILM[i][1]); const f = sb.firstChild; f.className = 'film'; f.allow = 'autoplay; fullscreen' }, at = pager.ot.to; FILM.forEach(([, n], i) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', i === at); b.onclick = () => { play(i); [...$('#tabs').children].forEach(o => o.setAttribute('aria-pressed', o === b)) }; $('#tabs').append(b) }); play(at) }
  else if (k === 'fifty') { const at = pager.fifty.to; FIFTY.forEach(([n, u], i) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', i === at); b.onclick = () => { frame(u, n); [...$('#tabs').children].forEach(o => o.setAttribute('aria-pressed', o === b)) }; $('#tabs').append(b) }); frame(FIFTY[at][1], FIFTY[at][0]) }
  else frame(a.getAttribute('href'), name, k !== 'ltd');
  plop(lead(k).x, lead(k).y, 1.6, null, 40); sheet.showModal(); openedAt = performance.now(); fit(); still = now + 900;
}
$$('.read').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openSheet(a.dataset.k) }));
$('#sheet-x').addEventListener('click', () => sheet.close()); sheet.addEventListener('click', e => { if (e.target === sheet && performance.now() - openedAt > 600) sheet.close() });   // a tap that opened it must not close it again
sheet.addEventListener('close', () => { still = 0; setTimeout(() => { if (!sheet.open) sb.replaceChildren() }, 450); if (!nudged) { nudged = true; setTimeout(() => $('#go').classList.add('nudge'), 800) } });

// ---- every frame ----
const at = {}, FLIP = { at: 2.17, out: [.9, 2.3] }, ez = v => v < 0 ? 0 : v > 1 ? 1 : v * v * v * (v * (v * 6 - 15) + 10), flipAt = s => Math.PI * (ez((s - FLIP.at) / 1.7) - ez((s - FLIP.at - 3.3) / 1.6));
const crop = d => { if (d.form === 'slab') { const c = !phone() && five() ? clamp(d.w / Math.max(1, d.h) / AR.slab, .3, 1) : 1, z = clamp((1 - c) / .435, 0, 1), y = 1 - .26 * z; if (!phone()) for (const q of screens[d.k]) q.win = z < .03 ? null : [.21 * z, c * y]; d.winY = z < .03 ? null : [.05 * z, y]; } };                       // a small picture of a wide page is a close-up, so you can tell what it is
function live(dt) {
  for (const w of words) { if (!shown(w)) continue; const g = w.gone; spring(w, 'x', 'vx', g ? w.px : w.lx, 125, 16, dt); spring(w, 'y', 'vy', g ? w.py : w.ly, 125, 16, dt); spring(w, 's', 'vs', g ? w.ps : w.ls, 130, 18, dt); spring(w, 'r', 'vr', 0, 130, 11, dt) }
  for (const k of KEYS) { const g = pager[k]; if (g.free && now - flowAt > 170) g.free = false; const n = screens[k].length - 1; spring(g, 'p', 'v', g.free ? clamp(g.pos, -.1, n + .1) : g.to, g.free ? 260 : 150, g.free ? 28 : 19, dt) }
  for (const d of leads) {
    const p = place(d), up = d.on && !d.gone && !hid(d) && !shut(d) && !(skin() && p.mini && (!five() || seat[d.k].off) && Math.hypot(d.x - p.x, d.y - p.y) < 90), g = pager[d.k], n = screens[d.k].length - 1, a = clamp(Math.floor(g.p), 0, n); d.mini = p.mini; crop(d); d.show = screens[d.k][a]; d.show2 = screens[d.k][Math.min(n, a + 1)]; d.frac = clamp(g.p - a, 0, 1); d.axis = FINE ? 1 : 0;
    const stand = five() && p.mini, big = (d.hot && up && p.mini ? stand ? 1.12 : 1.16 : 1) * (1 - .1 * clamp(d.sub, 0, 1)); spring(d, 'x', 'vx', p.x, 78, 13.5, dt); spring(d, 'y', 'vy', p.y - (d.hot && p.mini ? stand ? p.h * .06 : 7 : 0), 78, 13.5, dt); spring(d, 'w', 'vw', p.w * big, 84, 15, dt); spring(d, 'h', 'vh', p.h * big, 84, 15, dt);
    spring(d, 'sub', 'vsub', (up ? 0 : 1) + (d.press ? .07 : 0), 46, 10, dt); d.op += ((up ? 1 : 0) - d.op) * (1 - Math.exp(-dt * (up ? 7 : 5))); const over = d.k === active && FINE && !p.mini && Math.abs(ptr.x - d.x) < d.w / 2 && Math.abs(ptr.y - d.y) < d.h / 2;
    d.lift += ((over ? 22 : 13) * (p.mini ? .2 : 1) * (1 - clamp(d.sub, 0, 1)) - d.lift) * (1 - Math.exp(-dt * 9)); water.at(d.x, d.y, at); const c = p.mini ? .5 : 1.7;
    let ax = clamp(at.gy * c, -.3, .3), ay = clamp(-at.gx * c, -.3, .3); if (over) { ax += clamp((ptr.y - d.y) / d.h, -.5, .5) * -.2; ay += clamp((ptr.x - d.x) / d.w, -.5, .5) * .36 }
    if ((d.form === 'lap' || d.form === 'film') && !p.mini) { ax *= .12; ay *= d.form === 'film' ? 0 : .12; if (d.form === 'film') ax = 0 } const J = p.mini || d.k !== active || !jam ? 0 : jam.lvl * jam.sway, flat = d.form === 'lap' || d.form === 'film'; if (J && !flat) ay += J * .10;
    spring(d, 'rx', 'vrx', ax + (p.rx || 0), 80, 10, dt); spring(d, 'ry', 'vry', ay + p.ry + clamp(d.vx * .00012, -.3, .3), 80, 10, dt); spring(d, 'rz', 'vrz', p.mini ? 0 : Math.sin(now / 2600 + d.seed) * .005 + (flat ? 0 : J * .030) + clamp(d.vx * .00006, -.12, .12), 70, 9, dt);
    if (d.k === 'today') { const v = screens.today[2].vid, near = p.mini ? 0 : 1 - Math.min(1, Math.abs(pager.today.p - 2)); d.flip = near * flipAt(v.currentTime); const u = v.currentTime - FLIP.at; if (near > .9 && up && !v.paused && u > FLIP.out[0] && u < FLIP.out[1]) { const c = Math.cos(d.flip), q = Math.sin(d.flip), lx = rnd(-.42, .42) * d.w, ly = -d.h / 2 - 8, X = d.x + lx * c - ly * q, Y = d.y + lx * q + ly * c; water.drop(X, Y, rnd(9, 20), rnd(2, 5) * dt * 60); water.ink(X, Y + rnd(0, 26), rnd(18, 40), TINT.today, .028 * dt * 60) } }
    const sp = Math.hypot(d.vx, d.vy); if (up && sp > 140 && sp < 6000) water.drop(d.x, d.y, d.w * .3, Math.min(.8, sp * .0006) * dt * 60);
  }
  shell.op += ((landing || mode === 'work' && !front.v && (skin() || phone()) ? 0 : 1) - shell.op) * (1 - Math.exp(-dt * 16)); if (shell.to) for (const [p, v] of [['x', 'vx'], ['y', 'vy'], ['w', 'vw'], ['h', 'vh']]) spring(shell, p, v, shell.to[p], 70, 14, dt);
}
// ---- the water around the piece ----
let inks = [], air = [1, 1, 1], glow = 0, zones = [], frame_ = 0; const AIR = { mimo: null, steeped: [1, .86, .66], trail: [1, .97, .92], today: [1, .88, .78], miscast: [.62, .5, .66], ot: [.8, .66, .48], fifty: [.96, .94, 1.04], ltd: [1, 1, .98] };
const lite = (x, y) => !!gl && !(front.v || mode === 'play' ? Math.hypot(x - front.x, y - front.y) < front.R === front.hole : false) && wd.dark(x, y);
const wash = (el, x, y) => { const v = lite(x, y); if (el.lite !== v) { el.lite = v; el.classList.toggle('lt', v) } };
const inkOf = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect() };
function room(pour) { if (phone()) return cards(pour);                                                // the empty parts of the page, where there is space for somebody to stand
  const d = place(lead(active)), l = d.x - d.w / 2, r = d.x + d.w / 2, t = d.y - d.h / 2, one = k => $('.piece.on ' + k), nm = inkOf(one('h2')), tg = inkOf(one('.tag')), ln = one('.line').offsetHeight ? inkOf(one('.line')) : inkOf(one('.read')), it = inkOf($('.intro:not([aria-hidden=true])')), st = rect(stepsEl), z = { pour };
  const m = W < 761, form = lead(active).form, bot = d.y + d.h / 2; wd.path = null;
  if (form === 'phone') { const x0 = r + (m ? 6 : 26), x1 = W - (m ? 8 : 34), w = x1 - x0, y1 = bot - (m ? 26 : 46), y0 = m ? t + 10 : Math.max(st.y + st.h, H * .24) + 8; z.A = { x0, x1, y0, y1 }; z.L = { x0, x1: x0 + w * .58, y0, y1 }; z.R = { x0: x0 + w * .60, x1, y0, y1: y1 + (m ? 4 : 10) }; if (active === 'today' || active === 'fifty') z.L = { ...z.A }; wd.cut = x0 + w * .62;
    if (active === 'ltd') { const R = Math.min(w / 2.06, (y1 - y0) / 2.26); z.C = { x: x0 + w / 2, y: y1, h: R * 1.16 } } }
  else if (form === 'slab') { z.T = { x0: d.x + d.w * .06, x1: r - (m ? 6 : 60), y0: m ? 128 : 46, y1: t + 5 }; const e = l + d.w * .34; wd.path = m ? [[W + 50, 150], [W * .8, 170], [W * .62, t - 70], [e, t - 14]] : [[W * .80, -60], [W * .74, H * .16], [W * .50, H * .02], [e, t - 20]] }
  else if (form === 'lap') { const L = lead(active); z.dev = L.gone || bare() ? null : L; z.floor = m ? nm.top - 26 : H - (H < 800 ? 40 : 54) }
  else if (form === 'film') { z.dev = d; z.W = m ? { x0: 16, x1: W - 16, y0: st.y + st.h + 14, y1: nm.top - 14 } : { x0: l + d.w * .26, x1: r, y0: bot + 16, y1: H - (H < 800 ? 34 : 48) } }
  else z.W = m ? { x0: 20, x1: W - 20, y0: Math.max(bot, st.y + st.h) + 6, y1: nm.top - 16 } : { x0: l, x1: W - 40, y0: bot + 26, y1: H - 52 };
  z.page = pager.ot.to; { const s = rect($('#bar .sw')), g = rect(skin() ? look.trigger : $('#go')); cast.dj = m || mode !== 'work' ? null : skin() ? hot && !jam.on ? { x: g.x + g.w + 34, y: g.y + g.h + 6, h: 74, hot, bx: g.cx, by: g.cy } : null : { x: s.x + s.w + 34, y: s.y + s.h - 1, h: 74, hot, bx: g.cx, by: g.cy } }
  if (acting && (now > acting || active === 'mimo' && day.done)) perform(false); wd.quiet = cast.quiet = five() === 'b' && !acting; if (five() === 'b') { wd.path = acting ? wd.path : null; const g = rect(look.trigger); cast.dj = acting ? null : { x: queue.end + queue.h * .22, y: queue.base, h: queue.h * .86, p: look.tap?.classList.contains('hov') ? 'tiptoe' : glance > 0 ? 'hips' : 'pockets', f: -1, stay: true, hot, bx: g.cx, by: g.cy } }
  cast.host = five() === 'b' && !acting && look.open === 'ying' && form === 'phone' && mode === 'work' && !front.v; cast.floor = { x: queue.end + queue.h * .5, y: queue.base };   // the page about Ying is where big me belongs
  cast.mir = full() && form === 'phone' ? .07 : 0;                // a long reflection would run through the line
  { const was = wd.day; day.live = full(); wd.day = lined(); if (five() === 'c') day.once = false; if (wd.day && !was) wd.lampA = wd.lampB = 1 } if (five() === 'c' && day.page !== pager.mimo.to) { day.page = pager.mimo.to; if (active === 'mimo') day.play(day.page ? 12.5 : 0) }
  if (full()) {                                                // look 8: the scene is the back row, the line is the front row. further back means a little higher on the floor
    const back = queue.base - queue.h - 50; for (const q of [z.A, z.L, z.R]) if (q) q.y1 = back; if (z.C) { const w = z.A.x1 - z.A.x0, R = Math.min(w / 2.06, (back - z.A.y0) / 2.26); z.C = { x: z.A.x0 + w / 2, y: back, h: R * 1.16 } }
    if (form === 'film') z.W = { x0: l, x1: queue.x - 24, y0: st.y + st.h + 12, y1: queue.base } }
  cast.zone(ID[active], z);
  wd.want = wd.follow === pager.mimo.to ? wd.want : [0, 1, 1, 2][pager.mimo.to]; wd.follow = pager.mimo.to;
}
function hands(dt) {                                                   // look 9: whoever you touch
  const on = touched() && mode === 'work' && !front.v; body.classList.toggle('bare', on && tt.busyIn); body.classList.toggle('touchy', touched()); if (!touched()) { if (tt.st !== 'none') tt.reset(); cast.extra = null; return } if (!on) { tt.line.setAttribute('d', ''); cast.extra = null; return }
  tt.listen(look.root, stepsEl); const d = lead(active); tt.drive(d, place(d), dt, bare(), W, H); const a = look.root.querySelector('.ls .nm.on, .act'), g = look.root.querySelector('.de .tg'), rg = document.createRange(); rg.selectNodeContents(g); const tr = rg.getBoundingClientRect(), ar = a.getBoundingClientRect();
  const w = tt.walk({ x: ar.x, y: ar.y, w: ar.width, h: ar.height }, tr.right, d, dt, tt.st === 'on' && !acting && !covered()), f = tt.face(dt, W, H, !acting && !covered()); cast.extra = [w, f, ...tt.crew(dt, W, H)].filter(Boolean); tt.busy = tt.at.key !== null;
}
// where little me can turn up, one place for each thing you can touch, and a face to go with it
const io9 = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u) };
const MOOD = { mimo: 'wave-high', steeped: 'eat-tea', trail: 'think', asked: 'arms-crossed-2', bmlm: 'hug', today: 'yawn', miscast: 'facepalm', ot: 'chin-rest', fifty: 'blow-nose', ltd: 'sleep' };
const SEEN = { laptop: 590, 'chin-rest': 395, 'wave-high': 950, 'eat-tea': 760 }, bust = (x, y, v, p) => { const m = META[p], n = SEEN[p] || 800; return { x, y, h: v * STAND / n, p, f: 1, cut: true, show: Math.min(1, n / (m[5] - m[6])) } };   // from behind a thing, only the top half: close enough to read the face
function room9() {
  const q = s => look.root.querySelector(s), box = e => e.getBoundingClientRect(), base = (r, fs) => r.y + r.height / 2 + fs * .346, S = { id: active }, d = lead(active), size = e => parseFloat(getComputedStyle(e).fontSize);
  S.resume = t => { const r = box(q('.ft')), st = inkOf(q('.st')), a = box(q('.ft a:last-child')); return { x: Math.max(st.right, a.right) + 50, y: r.bottom - 1, h: 64, p: t < .28 ? 'pockets' : t < 1.7 ? 'bow-deep' : 'thank-you', f: -1 } };
  S.work = () => { const b = q('[data-id=work] .wd'), r = box(b), fs = size(b), y = r.y + r.height / 2 - fs * .20, up = look.open === 'work' ? box(q('.ft')).bottom : 0; return bust(r.x + fs * 1.36, y + 1, clamp(y - up - 10, 34, 74), 'laptop') };
  S.play = t => { const b = q('[data-id=play] .wd'), r = box(b), w = inkOf(b), fs = size(b), c = (t % .62) / .62, hop = RM ? 0 : 4 * c * (1 - c); if (!RM) { const n = Math.floor(t / .62); if (n && n !== b.beat) { b.beat = n; [...b.children].reverse().forEach((s, i) => s.animate([{ transform: 'none' }, { transform: `translateY(${.07 - i * .012}em)`, offset: .25 }, { transform: 'translateY(-.018em)', offset: .6 }, { transform: 'none' }], { duration: 420, delay: i * 38, easing: 'ease-out' })) } } const last = look.open === 'work' ? inkOf(q('[data-id=work] .ls .nm:last-of-type')).right + 34 : 0; return { x: Math.max(w.right + 46, last), y: base(r, fs), h: 80, p: hop > .22 ? 'jump' : 'tiptoe', dy: -hop * 24, f: 1 } };
  S.music = () => { const r = box(q('.nav .eq')); return { x: r.x + r.width / 2, y: r.y + r.height / 2 - r.height * .13, h: 78, p: 'shush', f: 1 } };
  for (const k of KEYS) if (k !== active && !seat[k].off && !shut(lead(k))) S['piece:' + k] = () => { const o = lead(k), p = MOOD[k]; const y = o.y - o.h / 2 + 2; return p === 'sleep' ? { x: o.x, y, h: queue.h * .95, p, f: 1, cut: true } : bust(o.x, y, queue.h * (p === 'chin-rest' ? .56 : p === 'wave-high' ? .86 : o.phone ? .68 : .84), p) };
  if (d.on && d.sub < .1 && !d.mini && !told.open) S.top = t => { const edge = d.x - d.w / 2, h = Math.min(H * .44, 360), a = -.30, x = edge + h * .17, out = io9(t / .32) * (1 - io9((t - 2.3) / .3)); return { x: x + (1 - out) * h * .42, y: d.y - d.h / 2 + Math.max(d.h * .30, h * .62) + h * .5, h, p: 'peace', f: 1, r: a, aloft: true, behind: true, steady: true } };
  const side = stepsEl.classList.contains('side'); [...stepsEl.children].forEach((b, i) => S['step:' + i] = () => { const r = inkOf(b), e = box(b); return side ? { x: r.right + 30, y: e.bottom - 1, h: 64, p: 'sit-edge', f: 1, aloft: true } : { x: r.x + r.width / 2, y: e.bottom + 46, h: 40, p: 'stretch', f: 1 } });
  return S;
}
// what little me says about the piece on stage, once you click them. it waits while they are off somewhere else, and a second click puts it away
const told = { k: '', open: false, here: 0, age: 0, at: '' }, tellMe = on => { told.open = on ?? !told.open; told.age = 0; told.at = '' };
function speak(dt, here) {
  const e = look.say; if (!e) return; if (told.k !== active) { if (told.k) e.classList.remove('in'); told.k = active; told.here = 0; tellMe(false) } look.tap.setAttribute('aria-expanded', told.open);
  if (here) told.here += dt; if (!here || !told.open) { e.classList.remove('in'); return }
  const key = [active, W, H, queue.end, queue.h].join(); if (key !== told.at) { told.at = key; e.textContent = look.words(active); e.classList.toggle('wide', lead(active).form !== 'phone'); e.style.width = ''; const g = document.createRange(); g.selectNodeContents(e); const cs = getComputedStyle(e), x = queue.end + queue.h * .22, w = Math.ceil(Math.max(...[...g.getClientRects()].map(r => r.width)) / (+cs.scale || 1) + parseFloat(cs.paddingLeft) * 2) + 2; e.style.width = w + 'px'; const l = clamp(x - w / 2, 16, W - w - Math.max(16, parseFloat(getComputedStyle(look.root).left) || 40)); e.style.left = l + 'px'; e.style.bottom = H - queue.base + queue.h * .88 + 19 + 'px'; e.style.setProperty('--tail', x - l + 'px') }
  e.classList.add('in'); told.age += dt;
}
function little9(dt, S) {
  const e = { x: queue.end + queue.h * .22, y: queue.base, h: queue.h * .86 }, n = tt.little(e, dt, H), free = tt.st === 'on' && !n && !acting && !cv.on && !sheet.open && !jam.on && !pan && !body.classList.contains('menu');
  cast.host = false; const s = tt.visit(dt, S, free); body.classList.toggle('hushed', tt.at.key === 'music' && tt.at.v > .55); tt.self = free && tt.over === 'self' ? (tt.self || 0) + dt : 0;
  speak(dt, free && !s); if (n) { cast.dj = n; return } if (acting) return; if (tt.bare || tt.st === 'drop' && !tt.landed) { cast.dj = null; return } if (cv.on || s?.gone) { cast.dj = null; return } if (s?.at) { cast.dj = s; return } const p = tt.self ? tt.self < .75 ? 'hello' : 'point' : told.open ? told.age < .9 ? 'hello' : 'point' : told.here > .3 && told.here < 1.9 || glance > 0 ? 'hello' : null; cast.dj = s ? { at: { ...e, p: 'pockets', f: -1 }, rise: s.rise } : { ...e, p: p || (glance > 0 ? 'hips' : 'pockets'), f: p === 'hello' ? 1 : -1, stay: true, hot: false, bx: 0, by: 0, rise: 1 };
}
function around(dt) {
  if (skin()) look.tick(dt); if (five()) seats5(); if (five() === 'b' && !acting && !RM) { const q = (now / 1000) % 13; glance = q > 11.4 ? 1 : 0 } if (jam.on && frame_ % 30 === 7) { jam.list(); line() }
  const v = screens.today[2].vid, u = v.currentTime - FLIP.at, pour = active === 'today' && Math.abs(pager.today.p - 2) < .4 && !v.paused && u > FLIP.out[0] && u < FLIP.out[1];
  if (++frame_ % 20 === 1) zones = [...$$('.intro:not([aria-hidden=true]),.piece.on h2,.piece.on .tag,.piece.on .line,.piece.on .read'), $('.links'), stepsEl, skin() ? look.n === 4 ? null : look.root : $('#list'), skin() ? null : bar].filter(Boolean).map(rect).concat(W < 761 ? [{ x: -60, y: -60, w: W + 120, h: 250 }, { x: -60, y: H - 84, w: W + 120, h: 200 }] : []).filter(r => r.w && r.h && (!phone() || r.w > W || r.y > 0 && r.h < 90)), wd.calm.fill(0), [[$('header'), 1], [$('#list')], [$('.piece.on h2')], [$('.piece.on .tag')], [$('.piece.on .line')], [stepsEl]].forEach(([e], i) => { let r = rect(e); if (i > 1 && i < 5) { const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); r = { w: b.width, h: b.height + (i === 4 ? 50 : 0), cx: b.left + b.width / 2, cy: b.top + b.height / 2 + (i === 4 ? 25 : 0) } } wd.calm.set([r.cx, r.cy, r.w, r.h], i * 4) });
  wd.show = (wd.show ?? 1) + ((wd.quiet ? 0 : 1) - (wd.show ?? 1)) * (1 - Math.exp(-dt * 5));
  if (phone()) tell(dt);
  wd.tick(dt, pan === 'piece' && mode === 'work', ptr, KEYS.map(k => { const p = stage(lead(k)); return [ID[k], [p.x, p.y, p.w, p.h]] }), zones, pour, RM);
  if (frame_ % 6 === 1 || frame_ < 3) room(pour); { const d = lead('steeped'); if (touched() && mode === 'work' && !front.v) { cast.host = false; little9(dt, room9()) }
    cast.dev = phone() ? { x: W / 2, y: H / 2, w: W, h: H } : active === 'steeped' && d.sub < .3 && !d.gone ? d : null } cast.tick(dt, pan === 'piece' && mode === 'work', ptr, W, H, RM); for (const a of cast.list) a.op = 1; if (front.v || mode === 'play') for (const a of cast.list) if (Math.hypot(a.x - front.x, a.foot - a.h * .4 - front.y) < front.R === front.hole) a.op = 0;
  const to = !wd.clean && AIR[active] || [1, 1, 1], e = 1 - Math.exp(-dt * 5); air = air.map((a, i) => a + (to[i] - a) * e); glow += ((active === 'mimo' ? .16 * (1 - Math.min(wd.lampA, wd.lampB)) : wd.dark(lead(active).x, lead(active).y - 4) ? 1 : 0) - glow) * e;
  if (day.z) day.tick(dt, day.live && active === 'mimo' && mode === 'work' && !front.v && !phone(), day.z, RM, pan === 'piece');
  tip();
  body.classList.toggle('sweeping', !!front.v);
  if (frame_ % 2) return; for (const w of words) wash(w.el, w.x, w.y); for (const i of inks) if (!i.k || i.k === active) wash(i.el, i.x, i.y);
  if (W < 761) $$('#list :is(b,h3).lt').forEach(e => { e.classList.remove('lt'); e.lite = false });
  if (skin()) for (const el of [...look.texts(), ...stepsEl.children]) { const r = rect(el); wash(el, r.x + Math.min(r.w, 380) / 2, r.cy) } else for (const el of W < 761 ? [$('#here'), $('#bars')] : [...stepsEl.children, ...$$('#list b')]) { const r = rect(el); wash(el, r.cx, r.cy) }
}
function still0() { shell.op = mode === 'work' && !front.v && (skin() || phone()) ? 0 : 1; for (const d of leads) { if (!d.gone) seatNow(d); d.on = true; d.sub = 0; d.op = hid(d) || shut(d) || skin() && d.k !== active && (!five() || seat[d.k].off) ? 0 : 1; crop(d); d.ry = 0; d.lift = d.k === active ? 10 : 2; d.show = d.show2 = screens[d.k][pager[d.k].to]; d.frac = 0 } if (shell.to) Object.assign(shell, shell.to) }
function paint() {
  for (const w of words) { if (!shown(w) && !w.dirty) continue; w.dirty = shown(w); let ox = 0, oy = 0, r = w.r * .05; if (!RM) { water.at(w.x, w.y, at); const k = w.gone ? 0 : front.v ? .7 : w.name ? .4 : .1; ox = clamp(-at.gx * 26, -16, 16) * k; oy = clamp(-at.gy * 26 - at.h * .9, -20, 20) * k; r += clamp(at.gx * .5, -.24, .24) * k * .6 } w.el.style.transform = `translate(${(w.x - w.lx + ox).toFixed(2)}px,${(w.y - w.ly + oy).toFixed(2)}px) rotate(${r.toFixed(4)}rad) scale(${(w.s / w.ls).toFixed(4)})` }
  const d = lead(active), s = d.el.style; s.transform = `translate(${(d.x - d.w / 2).toFixed(1)}px,${(d.y - d.h / 2).toFixed(1)}px)`; s.width = d.w.toFixed(0) + 'px'; s.height = d.h.toFixed(0) + 'px';
  if (!gl) for (const d of leads) { const s = d.el.style; s.transform = `translate(${d.x - d.w / 2}px,${d.y - d.h / 2}px)`; s.width = d.w + 'px'; s.height = d.h + 'px' }
  const q = $('#shell').style; q.width = shell.w.toFixed(1) + 'px'; q.height = shell.h.toFixed(1) + 'px'; q.transform = `translate(${shell.x.toFixed(1)}px,${shell.y.toFixed(1)}px)`;
}
// Ying's own films, from Vimeo. The cover picture stays until the film really plays, so a blocked player never shows.
const FILM = [['880746940', 'Flower pot', 89], ['880798096', 'Reading light', 45]], filmEl = $('#film'), vimeo = (id, q) => `https://player.vimeo.com/video/${id}?dnt=1&${q}`; let filmAt = -1;
addEventListener('message', e => { if (e.origin !== 'https://player.vimeo.com') return; const f = filmEl.firstElementChild; if (!f || e.source !== f.contentWindow) return; let d = e.data; try { if (typeof d === 'string') d = JSON.parse(d) } catch { return } if (d.event === 'ready') for (const v of ['play', 'playing', 'timeupdate', 'ended']) f.contentWindow.postMessage(JSON.stringify({ method: 'addEventListener', value: v }), 'https://player.vimeo.com'); if (d.event === 'playing' || d.event === 'timeupdate' && d.data?.seconds > .1) f.live = true; if (d.event === 'ended') other() });
let filmFrom = 0; const other = () => { if (phone()) { if (card().k === 'ot') go3(1); return } if (active === 'ot' && mode === 'work' && !covered()) turn('ot', 1 - pager.ot.to) };      // one ends, the other begins
function film() {
  const d = lead('ot'), g = pager.ot, want = active === 'ot' && mode === 'work' && !front.v && !covered() && !RM ? g.to : -1, calm = Math.hypot(d.vx, d.vy) < 14 && d.sub < .06 && Math.abs(g.p - g.to) < .02;
  if (want !== filmAt) { filmEl.classList.remove('on'); filmEl.replaceChildren(); filmAt = -1; if (want >= 0 && calm) { const f = document.createElement('iframe'); f.allow = 'autoplay'; f.tabIndex = -1; f.title = FILM[want][1]; f.src = vimeo(FILM[want][0], 'autoplay=1&muted=1&controls=0&loop=0&title=0&byline=0&portrait=0&keyboard=0&pip=0'); filmEl.append(f); filmAt = want; filmFrom = now } }
  if (filmAt >= 0 && now - filmFrom > (filmEl.firstElementChild?.live ? FILM[filmAt][2] + 12 : 14) * 1000) { filmFrom = now; other() }
  if (filmAt >= 0) { const s = filmEl.style; s.width = d.w.toFixed(1) + 'px'; s.height = d.h.toFixed(1) + 'px'; s.transform = `translate(${(d.x - d.w / 2).toFixed(1)}px,${(d.y - d.h / 2).toFixed(1)}px)`; filmEl.classList.toggle('on', !!filmEl.firstElementChild?.live && calm) }
}
function films() { for (const d of devs) { const v = d.vid; if (d.k === 'bmlm' && d.i === 0) v.loop = !!cast.quiet; if (d.k === 'bmlm' && d.i === 0 && !cast.clip && !cast.quiet) { if (!v.paused) v.pause(); continue } const see = !away && d.k === active && Math.abs(d.i - pager[d.k].p) < 1.05 || !away && d.i === 0 && lead(d.k).hot; if (!RM) { if (see && v.paused) v.play().catch(() => { }); else if (!see && !v.paused) v.pause() } if (gl && !RM && see && v.readyState >= 2 && v.currentTime > 0 && v.currentTime !== d.vt) { gl.picture(d, v, v.videoWidth, v.videoHeight); d.vt = v.currentTime } } }
let last = 0, slow = 0, vt = 0, pace = 16, trial = null, capped = false;
function tick(ms) {
  requestAnimationFrame(tick); const raw = last ? ms - last : 16; last = ms; if (document.hidden) return; const dt = Math.min(.034, raw / 1000);
  if (covered()) { const v = sb.querySelector('[data-flip]'); if (v && !RM) v.style.transform = `rotate(${flipAt(v.currentTime).toFixed(4)}rad)`; if (still && now > still) return } now += dt * 1000;
  for (let i = 0; i < later.length;) if (later[i].t <= now) later.splice(i, 1)[0].fn(); else i++;
  if (ms - vt > 32) { vt = ms; film(); films(); if (mode === 'work' && !jam.on && run('playing')) hushMusic();   // a song that finished loading after you left stays quiet
    let r = false; try { r = mode === 'play' && home.contentDocument.body.classList.contains('cs-open') } catch { } body.classList.toggle('reading', r) } if (away) return;
  water.warp += (1 - water.warp) * (1 - Math.exp(-dt * (front.v ? .25 : 1.6))); water.calm += ((front.v ? 0 : .55) - water.calm) * (1 - Math.exp(-dt * .8));
  if (!RM) { if (Math.random() < dt * .5) water.drop(rnd(0, W), rnd(0, H), rnd(26, 60), rnd(.8, 2.2)); water.tick(dt); sweep(dt); if (jam.tick(dt, W, H)) onBeat(); live(dt / 2); live(dt / 2) } else { still0(); if (jam.on) jam.tick(dt, W, H) } hands(dt); around(dt); paint();
  if (gl) gl.draw(water, [...leads].sort((a, b) => (a.k === active) - (b.k === active) || a.w - b.w), RM ? 20 : now / 1000, front, shell, wd, air, glow, cast.list, cast.rings, front.v || mode === 'play' ? [] : cast.bits, jam.lvl > .004 && !RM ? jam : null);
  pace += (Math.min(raw, 100) - pace) * .05; slow = raw > 26 && raw < 200 ? slow + 1 : Math.max(0, slow - .5); const sharp = q => { quality = q; slow = 0; gl.resize(W, H, Math.min(devicePixelRatio || 1, q)) };
  if (trial && ++trial.n > 70) { if (pace > trial.pace * .85) { sharp(trial.q); capped = true } trial = null }                                 // softer did not make it faster, so the screen itself is slow (low battery): stay sharp
  else if (!trial && !capped && slow > 50 && quality > 1 && gl) { trial = { n: 0, q: quality, pace }; sharp(quality - .5) }
}
addEventListener('resize', () => { resize(); fit(); if (phone()) jam.stop(); jam.list() });
if (gl) for (const d of devs) { const im = new Image(); im.onload = () => { d.im = im; if (!d.tex) gl.picture(d, im, im.naturalWidth, im.naturalHeight) }; im.src = d.vid.poster }
Promise.race([document.fonts.load('560 90px Inter').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 1500))]).then(() => {
  body.classList.add('hush'); dress(); fillSteps(); setMode('work'); resize(true); body.classList.remove('booting'); requestAnimationFrame(tick); if (RM) { if (!phone()) wd.become(1, 0, 0, true); body.classList.remove('hush'); return }
  after(60, () => { water.warp = 2.3; plop(W * .6, H * .5, 1.8, null, 34) }); after(520, () => { if (phone()) return; const p = place(lead('mimo')); wd.become(1, p.x, p.y) }); after(200, () => body.classList.remove('hush')); leads.forEach((d, i) => after(180 + (d.k === active ? 0 : 160 + i * 70), () => { d.on = true; d.sub = 1; d.vrx = -3; d.vry = rnd(-2, 2) }));
});
document.fonts.load('500 60px Inter').finally(() => { if (gl) for (const k in PROPS) props(k).then(c => gl.figure(k, c, META[k])) });
cast.paint = (k, c) => gl && gl.figure(k, c, META[k]);
for (const p of POSES) { const im = new Image(); im.onload = () => { gl && gl.figure(p, im, META[p]); ready.add(p) }; im.src = `home/ying/${p}.webp` }
const setBg = n => { wd.clean = n === 'clean'; $$('#size [data-bg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bg === n)); if (W) water.drop(W * .5, H * .5, 60, 12) };
$$('#size [data-bg]').forEach(b => b.onclick = () => setBg(b.dataset.bg)); setBg('clean');
{ const s = screens.bmlm[0], v = s.vid; v.loop = false; cast.onTap = () => { try { v.currentTime = 0 } catch { } s.vt = -1; cast.clip = true }; cast.onReset = () => { cast.clip = false; v.pause(); if (gl && s.im) gl.picture(s, s.im, s.im.naturalWidth, s.im.naturalHeight) } }
{ let was = phone(); const start = () => { if (phone()) { let met = 0; try { met = +sessionStorage.getItem('ying-met') || 0 } catch { } go2(+(new URLSearchParams(location.search).get('card') ?? met)); setTimeout(() => mode === 'work' && rest4(true), 5000) } else { delete body.dataset.card; menu(false) } }; const wait = () => W ? start() : setTimeout(wait, 60); wait(); addEventListener('resize', () => { if (phone() !== was) { was = phone(); byKey = false; perform(false); wd.quiet = cast.quiet = false; wd.show = 1; rest4(false); start(); if (!was) { layout(true); wd.become(ID[active], 0, 0, true) } } }) }
look = looks({ tell: () => tellMe(), KEYS, MAIN, RM, perform: key => { perform(true); byKey = key }, active: () => active, form: k => lead(k).form, heat: (k, on) => { lead(k).hot = on && k !== active }, bring: k => bring(k, 0), open: k => openSheet(k), play: () => look.n === 1 ? jamming() : go('play'), song: () => { const mic = jam.on && jam.mode === 'mic'; if (mic) run('startDemo()'); else run('startMic()'); jam.first = true }, hot: v => { v = v && !touched(); hot = v; body.classList.toggle('hot', v && !RM) }, pager: k => ({ p: pager[k].p, n: screens[k].length }) });
const jam = new Jam({ run, home, root: look.root, steps: stepsEl, n: () => phone() ? 0 : look.n, active: () => active, wake, hush: hushMusic, bring: k => !covered() && bring(k, 0), next: () => { const n = screens[active].length - 1, i = pager[active].to; if (covered() || active === 'ot' || active === 'bmlm' || i >= n) return false; turn(active, i + 1); return true } }); cast.jam = jam; window.__jam = jam;
function jamming() { if (jam.on) jam.stop(); else { hot = false; body.classList.remove('hot'); jam.start() } line(); jam.list(); after(700, () => { measure(); jam.list() }, 'jam') }
let said = ''; function line() {                                        // what is playing, and the two things you can do about it
  const P = look.parts; if (look.n !== 1 || !P.song) return; const mic = jam.mode === 'mic', q = (jam.on ? 1 : 0) + jam.title + jam.mode + (jam.wait ? 1 : 0); if (q === said && P.song.textContent) return; said = q; P.song.textContent = !jam.on ? '' : mic ? jam.wait ? 'Listening… Play a song out loud' : 'Moving to your song' : jam.title ? `Playing ${jam.title}` : 'Playing'; P.own.textContent = mic ? 'Play Ying’s pick' : 'Use your song'; jam.list();
}
function onBeat() {                                                    // one beat: the device dips. big me and little me keep doing what they always do
  const d = lead(active), s = jam.str * jam.lvl; if (!d.gone && mode === 'work') { d.vy += 70 * s; if (d.form !== 'lap' && d.form !== 'film') { d.vrx += .9 * s; d.vrz += jam.side * .16 * s } }
  line();
}
sheet.addEventListener('close', () => jam.on && run('duck(false)'));
const setLook = n => { if (jam.on && n !== 1) jam.stop(); said = ''; byKey = false; perform(false); look.touch = n === 9; body.toggleAttribute('data-touch', n === 9); tt.reset(); placeAt = now + (W ? 500 : 1100); if (n === 9) return dressLook(9, 5, 'b'); dressLook(n,n > 5 ? 5 : n, n === 6 ? 'a' : n === 7 ? 'b' : n === 8 ? 'c' : '') }; const dressLook = (n, i, way) => { look.set(i, way); if (W && !phone()) { layout(false); for (const d of leads) if (d.k !== active) seatNow(d); frame_ = 0; putSteps() } jam.list() }; setLook(9);
if (/^(localhost|127\.)/.test(location.hostname)) window.__one = { tt, jam, look, setLook, tale, go2, card, gl, get args() { return [water, [...leads].sort((a, b) => (a.k === active) - (b.k === active) || a.w - b.w), now / 1000, front, shell, wd, air, glow, cast.list] }, cast, flow, water, wd, lite, words, devs, leads, pager, front, shell, run, get active() { return active }, get mode() { return mode }, get away() { return away } };
