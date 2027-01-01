// The site on a phone: one page that scrolls, with a dock under your thumb. The desktop is main.js
import { META, STAND } from './cast.js';
import { Touch } from './touch.js';
import { resume } from './resume.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.filter(x => x != null)); return e }, btn = (c, label, fn, ...k) => { const b = el('button', c, ...k); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b }, link = (text, href, c = '') => { const a = el('a', c, text); a.href = href; return a };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, EMBED = self !== top, app = $('#app');
const C = 'home/clips/', M = 'home/m/', INTRO = 'I’m Ying, a product designer. I love creating like a child and edit like a scientist.', SHORT = 'I’m Ying, a product designer.';
const clip = (p, n, names) => names.map((name, i) => ({ name, img: `${C}${p}${i}.jpg`, vid: `${C}${p}${i}.mp4` }));
const P = {
  mimo: { name: 'MiMo', tag: 'sharing across time zones', say: 'Your 2PM arrives at her 2PM. A messaging app that turns a time difference into a reason to reach each other.', read: 'Read the case study', href: 'work.html#mimo', form: 'phone', isl: 1, s: clip('m', 4, ['Send', 'Arrive', 'Receive', 'Keep']) },
  steeped: { name: 'Steeped', tag: 'self-care for new moms', say: 'A tea ritual for new mothers, with five check-in modes from Heavy to Bright.', read: 'Read the case study', href: 'work.html#steeped', form: 'phone', s: clip('s', 4, ['Check-in', 'Rhythm', 'Tea circle', 'Community']) },
  trail: { name: 'Decision Trail', tag: 'conversation design for Claude', say: 'AI surfaces a decision, and the person approves, ignores, or dismisses it. The record stays in their own words.', read: 'Read the case study', href: 'work.html#claude', form: 'slab', s: clip('t', 3, ['Mark', 'Drift', 'Where am I?']) },
  bmlm: { name: 'Big me, little me', tag: 'What if I could play with myself as a toy?', say: 'I made a doll of myself. Then I made her share a room with a much bigger one.', read: 'Read the case study', href: 'big-me-little-me/index.html', form: 'lap', s: ['Studio', 'Foggy window', 'Face rig', 'Pose gallery'].map((name, i) => ({ name, img: `${M}b${i}.jpg`, vid: i ? null : M + 'studio.mp4' })) },
  asked: { name: 'Redesigned by AI Agents', lock: 1, tag: 'They did exactly what I asked. That was the problem.', say: 'I orchestrate them with the skills I design, to see how far a design job can run by itself.', read: 'Read the case study · Password needed', href: 'what-i-asked/index.html', form: 'lap', s: [{ name: 'Reel', img: M + 'asked.jpg', vid: M + 'asked.mp4' }] },
  today: { name: 'Today', tag: 'a day you can pour out', say: 'I made Today to see my day before I open my laptop, and to leave before the water gets too high.', read: 'See the flow', form: 'phone', isl: 1, s: clip('d', 3, ['Koi', 'Focus', 'Pour']) },
  miscast: { name: 'MisCast', tag: 'AI characters act out scenes together', say: 'AI characters act out scenes together. An experiment in AI-to-AI interaction.', read: 'See the experiment', form: 'phone', s: clip('c', 3, ['Live scene', 'Create', 'Cast']) },
  ot: { name: 'Object Timer', tag: 'two objects that keep time the way it feels', say: 'A flower pot prints what the plant would say. A lamp rises and sets with your book.', read: 'Watch the films', form: 'film', s: ['Flower pot', 'Reading light'].map((name, i) => ({ name, img: `${M}ot${i}.jpg`, film: ['880746940', '880798096'][i], more: ['https://yingchung0321.myportfolio.com/talking-flower-pot', 'https://yingchung0321.myportfolio.com/reading-light-horizon'][i] })) },
  fifty: { name: 'Fifty Something', tag: 'field guides you learn by playing', say: 'Fifty cars, fifty flowers, fifty herbs in a hundred-drawer cabinet: tap one and it shows you how it works.', read: 'Play with it', form: 'phone', isl: 1, s: clip('f', 3, ['Flowers', 'Cars', 'Herbs']).map((x, i) => ({ ...x, url: ['play/fifty-flowers.html', 'play/fifty-cars.html', 'assets/herb-cabinet.html'][i] })) },
  ltd: { name: 'Let Time Dream', tag: 'time on the lock screen', say: 'The hour arrives as a colour grid, a breathing orb or a tear-off calendar, so a glance brings presence, not pressure.', read: 'Play with it', href: 'play/lettimedream/clock/?embed', form: 'phone', isl: 1, s: clip('l', 3, ['Grid', 'Orb', 'Calendar']) },
};
const WORK = ['mimo', 'steeped', 'trail', 'asked'], PLAY = ['bmlm', 'today', 'miscast', 'ot', 'fifty', 'ltd'], ALL = [...WORK, ...PLAY];

// ---- pictures of the work ---- only what you can see is playing
const seen = new IntersectionObserver(L => L.forEach(({ target: v, isIntersecting: on }) => { v.near = on; on && !document.hidden && !RM ? v.play().catch(() => { }) : v.pause() }), { threshold: .35 }); document.addEventListener('visibilitychange', () => $$('video').forEach(v => v.near && !document.hidden && !RM ? v.play().catch(() => { }) : v.pause()));
function shot(k, i) {
  const p = P[k], s = p.s[i], d = el('div', 'd ' + p.form); let m; if (s.vid) { m = el('video'); Object.assign(m, { muted: true, loop: true, playsInline: true, preload: 'none', poster: s.img, src: s.vid, tabIndex: -1 }); m.setAttribute('aria-hidden', 'true'); seen.observe(m) } else { m = el('img'); m.src = s.img; m.alt = '' } m.draggable = false; const g = el('div', 'gl', m); if (p.isl) g.append(el('i', 'isl')); if (s.film) g.append(el('i', 'pl')); d.append(g); if (p.form === 'lap') d.append(el('i', 'base'));
  if (k === 'today' && i === 2 && s.vid) { const fl = () => { const t = m.currentTime - 2.17, e = v => (v = clamp(v, 0, 1), v * v * (3 - 2 * v)); d.style.transform = `rotate(${180 * (e(t / 1.7) - e((t - 3.3) / 1.6))}deg)`; if (!m.paused && d.isConnected) requestAnimationFrame(fl) }; m.addEventListener('play', fl) }     // you pour the day out by turning the phone over
  return d;
}
const thumb = k => { const p = P[k], i = el('i', 'th ' + p.form); i.style.backgroundImage = `url(${p.s[0].img})`; return i };

// ---- opening a piece ---- full height, one Back button at the top left, and the phone's own back gesture works too
const sheet = $('#sheet'), sb = $('#sh-b'), tabs = $('#sh-tabs'); let pushed = false;
const frame = (src, title) => { const f = el('iframe'); f.src = src; f.title = title; f.allow = 'autoplay; fullscreen; microphone'; sb.replaceChildren(f) };
function sheetUp(title) { $('#sh-t').textContent = title; sheet.showModal(); $$('#app video').forEach(v => v.pause()); if (!EMBED) { history.pushState({ sheet: 1 }, ''); pushed = true } }
function open(k, i = 0) {
  const p = P[k]; tabs.replaceChildren(); const tab = (L, go) => { L.forEach((n, j) => { const b = btn('', '', () => { go(j);[...tabs.children].forEach(x => x.setAttribute('aria-pressed', x === b)) }, n); b.setAttribute('aria-pressed', j === i); tabs.append(b) }); go(i) };
  if (k === 'today') sb.innerHTML = `<div class="wip"><p class="why">I made Today to see my day before I open my laptop, and to leave before the water gets too high. Pouring it out is the part I come back for.</p><p>Each task opens to its smallest first step. Every tap adds water, and even when it covers my list, the koi are still in there talking about my day. When the pool is full, I turn the phone over and start fresh.</p><div class="flow"></div><p class="fine">Shown with sample tasks.</p></div>`, $('.flow', sb).append(...p.s.map((s, j) => el('figure', '', shot(k, j), el('figcaption', '', s.name))));
  else if (k === 'miscast') sb.innerHTML = '<div class="wip"><video src="img/miscast-cover.mp4" poster="img/miscast.jpg" muted loop autoplay playsinline controls></video><p>AI characters act out scenes together. An experiment in AI-to-AI interaction.</p><p>The full write-up for this one is still in the works.</p></div>';
  else if (k === 'ot') tab(p.s.map(s => s.name), j => { const f = el('iframe', 'vim'); f.src = `https://player.vimeo.com/video/${p.s[j].film}?dnt=1&autoplay=1&title=0&byline=0&portrait=0`; f.allow = 'autoplay; fullscreen'; f.title = p.s[j].name; const a = link('Read the case study', p.s[j].more, 'go'); a.target = '_blank'; a.rel = 'noopener'; sb.replaceChildren(f, el('div', 'wip', el('p', '', P.ot.say), a)) });
  else if (k === 'fifty') tab(p.s.map(s => s.name), j => frame(p.s[j].url, p.s[j].name));
  else frame(p.href, p.name);
  sheetUp(p.name);
}
const music = () => { tabs.replaceChildren(); frame('music.html', 'Play a song and the page moves with it'); sheetUp('Music') };
const shut = () => { if (pushed) history.back(); else sheet.close() }; $('#sh-x').onclick = shut; sheet.addEventListener('cancel', e => { e.preventDefault(); shut() }); addEventListener('popstate', () => { if (pushed) { pushed = false; sheet.close() } }); sheet.addEventListener('close', () => { sb.replaceChildren(); $$('#app video').forEach(v => v.near && !RM && v.play().catch(() => { })) });
const cv = resume({ RM });
const resumeLink = () => { const a = link('Resume', 'Ying_Chung_Resume.pdf'); a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); cv.open() }; return a }, hi = () => link('Say hi', 'mailto:yingchung0321@gmail.com');
const eq = () => { const e = el('i', 'eq'); e.innerHTML = '<s></s><s></s><s></s><s></s>'; e.setAttribute('aria-hidden', 'true'); return e };
const hero = (...more) => el('section', 'hero', el('h1', '', ...INTRO.split(' ').flatMap(w => [el('span', '', w), ' '])), el('p', 'st', el('i', 'dot'), 'Open to full-time roles'), el('p', 'ln', resumeLink(), hi(), ...more));
const bar = (...more) => el('header', 'bar', btn('me', 'Ying Chung, back to the top', () => toTop(), SHORT), el('nav', '', resumeLink(), hi(), ...more)); let toTop = () => scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });

// ---- the people ----
function draw(im, o) { const m = META[o.p], k = o.h / STAND, src = `home/ying/${o.p}.webp`; if (im.dataset.p !== o.p) { im.dataset.p = o.p; im.src = src } const s = im.style; s.width = m[2] * k + 'px'; s.left = (m[0] - m[4]) * k + 'px'; s.top = -(m[5] - m[1]) * k + 'px'; s.transformOrigin = `${(m[4] - m[0]) * k}px ${(m[5] - m[1]) * k}px`; const q = (o.pv || 0) * o.h; s.transform = `translate(${o.x || 0}px,${(o.y || 0) + (o.dy || 0)}px) translateY(${-q}px) rotate(${o.r || 0}rad) translateY(${q}px) scaleX(${o.f || 1})` }
const person = () => { const i = new Image(); i.className = 'p'; i.alt = ''; i.draggable = false; i.decoding = 'sync'; return i };
// one little me. they stand by whatever you are looking at, and say what it is only when you tap them
const lil = new class {
  constructor() { this.h = 78; this.im = person(); this.b = btn('lil', 'Introduce this work', () => this.talk(), el('span', 'ft', this.im)); this.say = el('div', 'say'); this.say.setAttribute('role', 'status'); this.open = false; for (const p of ['pockets', 'hello', 'point', 'tiptoe', 'jump', 'fall']) new Image().src = `home/ying/${p}.webp`; this.pose('pockets'); if (!RM) setInterval(() => { if (!this.open && !document.hidden && this.k) { this.pose('hello'); setTimeout(() => !this.open && this.pose('pockets'), 1500) } }, 9000) }
  pose(p, f = -1) { draw(this.im, { p, h: this.h, f }) }
  talk(on = !this.open) { this.open = on; this.b.setAttribute('aria-expanded', on); this.say.classList.toggle('in', on); if (on) { this.say.textContent = P[this.k].say; this.pose('hello'); setTimeout(() => this.open && this.pose('point'), 900) } else this.pose('pockets') }
  go(k, spot) { if (k === this.k && this.b.parentNode === spot) return; this.talk(false); this.k = k; const put = () => { spot.append(this.b, this.say); this.b.hidden = false; this.pose('hello'); clearTimeout(this.w); this.w = setTimeout(() => !this.open && this.pose('pockets'), 1400); if (!RM) this.b.animate([{ transform: 'translateY(40%) scale(.3)', opacity: 0 }, { transform: 'translateY(-8%) scale(1.04)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }) }; clearTimeout(this.q); if (!this.b.isConnected || RM) put(); else { this.b.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.3)', opacity: 0 }], { duration: 110, fill: 'none' }); this.q = setTimeout(put, 105) } }
};
addEventListener('pointerdown', e => lil.open && !e.target.closest('.lil,.say') && lil.talk(false), { passive: true });

// first visit: the sentence is thrown up a word at a time while big me and a crowd of little mes push the first piece in. they look at it for a moment, and it goes to its place. touch anything to skip
function opening(target) {
  const done = () => document.body.classList.remove('wait', 'late'); let met = 0; try { met = sessionStorage.getItem('ying-met') } catch { } if (met || RM || scrollY > 40) return done(); try { sessionStorage.setItem('ying-met', 1) } catch { }
  const poses = ['push-big', 'shove', 'run', 'sit-edge', 'cross-legged', 'jump', 'fall', 'tiptoe', 'hello', 'point'];
  Promise.race([Promise.all([document.fonts.load('600 34px Inter').catch(() => { }), ...poses.map(p => { const i = new Image(); i.src = `home/ying/${p}.webp`; return i.decode().catch(() => { }) })]), new Promise(r => setTimeout(r, 3000))]).then(() => {
    document.body.classList.add('late');
    const lay = el('div', 'crew'), dv = el('div', 'd phone ghost', el('div', 'gl', Object.assign(new Image(), { src: P.mimo.s[0].img, alt: '' }), el('i', 'isl'))); lay.append(dv); document.body.append(lay);
    const W = innerWidth, H = innerHeight, U = Math.min(W * .8, H * .42), floor = H - 24, oy = floor - U * .963, h = U * .927, w = h * 440 / 956, set = { x: Math.max(w / 2 + 20, W * .265), y: floor - h / 2, w, h };
    const words = $$('h1 span').map((e, i) => { const r = e.getBoundingClientRect(); e.style.opacity = 0; return { e, i, x: W * .8 - r.x - r.width / 2, y: H * .62 - r.y - r.height / 2, r: Math.sin(i * 12.9) * 2, s: .25, vx: 0, vy: 0, vr: 0 } }), fix = .7 + words.length * .09;
    document.body.classList.remove('wait');
    const toss = (t, dt) => { for (const q of words) {
      const t0 = .35 + q.i * .09; if (t < t0) continue; if (!q.on) { q.on = 1; q.vx = -q.x * 2.2; q.vy = -900 - Math.random() * 260; q.vr = q.r * 4.5 }
      const k = Math.sin(q.i * 12.9), f = t > fix + q.i * .035, K = f ? 260 : 120, C = f ? 15 : 13;
      for (const [p, v, to] of [['x', 'vx', f ? 0 : k * 8], ['y', 'vy', f ? 0 : Math.sin(q.i * 7.3 + 2) * 9], ['r', 'vr', f ? 0 : k * .22]]) { q[v] += ((to - q[p]) * K - q[v] * C) * dt; q[p] += q[v] * dt }
      q.s += (1 - q.s) * (1 - Math.exp(-dt * 9)); q.e.style.opacity = 1; q.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) rotate(${q.r.toFixed(3)}rad) scale(${q.s.toFixed(3)})` } };
    const still = () => words.forEach(q => q.e.removeAttribute('style'));
    const tt = new Touch({ parent: lay, water: { drop() { } }, still: false }), d = { form: 'phone', k: 'mimo', x: W * 2, y: 0, w: 1, h: 1 }, on = {}, by = { x: set.x + w / 2 + 34, y: floor, h: 84 };
    let last = performance.now(), t = 0, go = -1, from = null, end = false, skipped = false;
    const EV = ['pointerdown', 'wheel', 'keydown'], skip = () => { if (go >= 0) return; go = 0; skipped = true; still(); if (tt.cr) { tt.cr.t = Math.max(tt.cr.t, 1.8); tt.cr.sit = false } tt.fly = null }; for (const e of EV) addEventListener(e, skip, { passive: true });
    const step = now => {
      const dt = Math.min(.034, (now - last) / 1000); last = now; t += dt; if (!skipped) toss(t, dt);
      if (go < 0) { tt.drive(d, set, dt * .8, t < .15, W, H); if (t > 4.1 && tt.st === 'on') go = 0 }
      const R = target().getBoundingClientRect(), b = lil.b.getBoundingClientRect();
      if (go >= 0) { from ||= { x: d.x, y: d.y, w: d.w, r: d.rz || 0 }; if (!end) document.body.classList.add('land'); go = Math.min(1, go + dt / .75); const e = 1 - (1 - go) ** 3; d.x = from.x + (R.x + R.width / 2 - from.x) * e; d.y = from.y + (R.y + R.height / 2 - from.y) * e; d.w = from.w + (R.width - from.w) * e; d.rz = from.r * (1 - e) }
      dv.style.width = d.w + 'px'; dv.style.setProperty('--dw', d.w + 'px'); dv.style.transform = `translate(${d.x}px,${d.y}px) translate(-50%,-50%) rotate(${d.rz || 0}rad)`;
      let L = tt.crew(dt * .8, W, U, oy); const f = tt.fly && tt.little(by, dt, U);
      if (f) L.push({ k: 'rider', o: { ...f.at, z: 9 } });
      else if (!skipped && tt.landed) { const u = Math.max(0, go), e = u * u * (3 - 2 * u); L.push({ k: 'rider', o: { x: by.x + (b.x + b.width / 2 - by.x) * e, y: by.y + (b.bottom - by.y) * e - 4 * u * (1 - u) * 60, h: by.h + (lil.h - by.h) * e, p: go > 0 ? 'jump' : t < 3.2 ? 'hello' : 'point', f: go > 0 ? 1 : -1, z: 9 } }) }
      if (end) L = L.filter(a => a.k !== 'rider');
      for (const k in on) if (!L.some(a => a.k === k)) { on[k].remove(); delete on[k] }
      for (const a of L) { const i = on[a.k] ||= lay.appendChild(person()); i.style.zIndex = a.o.z || 0; draw(i, a.o) }
      if (go >= 1 && !end) { end = true; still(); dv.remove(); document.body.classList.remove('late', 'land'); for (const e of EV) removeEventListener(e, skip) }
      if (end && !L.length) { lay.remove(); return } requestAnimationFrame(step)
    }; requestAnimationFrame(step);
  });
}

// ---- a mouse can drag like a finger ---- so the preview on a computer behaves like a phone
function finger(s, x = true) { let d = null; s.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; d = { x: e.clientX, l: s.scrollLeft, m: 0, t: e.timeStamp } }); addEventListener('pointermove', e => { if (!d) return; const q = e.clientX - d.x; if (!d.m && Math.abs(q) > 6) { d.m = 1; s.style.scrollSnapType = 'none'; s.style.scrollBehavior = 'auto' } if (d.m) s.scrollLeft = d.l - q }); addEventListener('pointerup', e => { if (!d) return; const q = e.clientX - d.x, was = d; d = null; if (!was.m) return; const kids = $$('[data-snap]', s), now = kids.reduce((a, c) => Math.abs(c.offsetLeft - was.l - s.offsetLeft) < Math.abs(a.offsetLeft - was.l - s.offsetLeft) ? c : a, kids[0]), i = clamp(kids.indexOf(now) + (Math.abs(q) > 40 ? -Math.sign(q) : 0), 0, kids.length - 1); s.addEventListener('click', c => { c.stopPropagation(); c.preventDefault() }, { capture: true, once: true }); setTimeout(() => { }, 0); to(s, kids[i]); setTimeout(() => { s.style.scrollSnapType = ''; s.style.scrollBehavior = '' }, 420) }) }
const to = (s, c, now) => s.scrollTo({ left: c.offsetLeft - (parseFloat(getComputedStyle(s).scrollPaddingLeft) || 0), behavior: now || RM ? 'auto' : 'smooth' });
// the name of each screen: tells you where you are, and takes you there
function steps(k, go) { const n = el('div', 'steps'), B = P[k].s.map((s, i) => btn('', '', () => go(i), s.name)); n.setAttribute('role', 'group'); n.setAttribute('aria-label', P[k].name + ' screens'); n.append(...B); n.set = i => B.forEach((b, j) => { b.setAttribute('aria-pressed', i === j); if (i === j && n.scrollWidth > n.clientWidth) n.scrollTo({ left: b.offsetLeft - 20, behavior: 'smooth' }) }); n.set(0); return n }
function carousel(k) { const s = el('div', 'car'); P[k].s.forEach((_, i) => { const b = btn('sl', `${P[k].name}, ${P[k].s[i].name}. ${P[k].read}`, () => open(k, P[k].s[i].film || P[k].s[i].url ? i : 0), shot(k, i)); b.dataset.snap = ''; s.append(b) }); finger(s); let at = 0; const n = steps(k, i => to(s, s.children[i])); s.addEventListener('scroll', () => { const end = s.scrollLeft + s.clientWidth > s.scrollWidth - 4, pad = s.children[0].offsetLeft; let i = [...s.children].reduce((a, c, j) => Math.abs(c.offsetLeft - pad - s.scrollLeft) < Math.abs(s.children[a].offsetLeft - pad - s.scrollLeft) ? j : a, 0); if (end && s.scrollLeft > 4) i = s.children.length - 1; if (i !== at) n.set(at = i) }, { passive: true }); return { s, n, get at() { return at } } }

// ---- the page ----
const A = () => {
  const top = bar(), H = hero(), main = el('main'), spot = {}, secs = {}; app.append(top, H, main);
  for (const k of WORK) { const p = P[k], c = carousel(k), sp = spot[k] = el('div', 'spot'), s = secs[k] = el('section', 'pc', el('h2', '', btn('nmb' + (p.lock ? ' lk' : ''), `${p.name}. ${p.read}`, () => open(k, 0), p.name)), el('p', 'tag', p.tag), c.s, el('div', 'un', c.n, sp)); s.dataset.k = k; main.append(s) }
  const g = el('div', 'grid'); for (const k of ['bmlm', 'today', 'miscast', 'fifty', 'ltd', 'ot']) g.append(btn('tl ' + P[k].form, `${P[k].name}, ${P[k].tag}`, () => open(k), shot(k, 0), el('b', '', P[k].name), el('span', '', P[k].tag))); const pl = el('section', 'plg', el('h2', '', 'Playground'), g); main.append(pl);
  const big = person(), end = el('footer', 'end', el('div', 'bye', big), el('p', 'ln', resumeLink(), hi())); app.append(end); draw(big, { p: 'hi-hello', h: 560, f: -1, x: 0, y: 0 });
  const dock = el('nav', 'dock'), D = [['Work', WORK.length, () => jump(secs.mimo)], ['Play', PLAY.length, () => jump(pl)], ['Music', null, music]].map(([n, c, f]) => { const b = btn('', '', f, n === 'Music' ? eq() : null, n, c ? el('span', '', String(c)) : null); dock.append(b); return b }); dock.setAttribute('aria-label', 'Parts of this site'); app.append(dock); const jump = s => scrollTo({ top: $('h2', s).getBoundingClientRect().top + scrollY - 62, behavior: RM ? 'auto' : 'smooth' });
  lil.go('mimo', spot.mimo); let cur = 'mimo'; const spy = () => { const mid = innerHeight * .5; document.body.classList.toggle('down', H.getBoundingClientRect().bottom < 70); const inPlay = pl.getBoundingClientRect().top < mid; D[0].setAttribute('aria-current', !inPlay); D[1].setAttribute('aria-current', inPlay); let k = cur; for (const q of WORK) { const r = secs[q].getBoundingClientRect(); if (r.top < mid && r.bottom > mid) k = q } if (k !== cur && !document.body.classList.contains('late')) lil.go(cur = k, spot[k]) }; addEventListener('scroll', spy, { passive: true }); addEventListener('resize', spy); spy();
  new IntersectionObserver(([e]) => end.classList.toggle('in', e.isIntersecting), { threshold: .5 }).observe(end);
  return () => $('.d', secs.mimo);
};

opening(A());
if (/^(localhost|127\.)/.test(location.hostname)) window.__m = { open, lil, cv, music };
