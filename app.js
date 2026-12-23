(() => {
'use strict';
const PARTIES = [
  {id:'fidesz', name:'Fidesz–KDNP', color:'#ff7a00'},
  {id:'tisza',  name:'Tisza Párt',  color:'#14c2b0'},
  {id:'mszp',   name:'MSZP',        color:'#e3242b'},
  {id:'dk',     name:'DK',          color:'#1f6bff'},
  {id:'jobbik', name:'Jobbik',      color:'#0f7a3d'},
  {id:'mh',     name:'Mi Hazánk',   color:'#8ee64a'},
  {id:'mkkp',   name:'Kétfarkú Kutya',color:'#9ca3af'},
  {id:'kozos',  name:'Közös lista', color:'#b06cf0'},   // joint opposition lists
  {id:'egyeb',  name:'Egyéb pártok',color:'#ffffff'},
];
// Horseshoe order, left to right
const SEAT_ORDER = ['mszp','dk','kozos','mkkp','egyeb','tisza','fidesz','jobbik','mh'];
const SRC_COLOR = {'Medián':'#5b8cff','21 Kutatóközpont':'#e879f9','Republikon':'#34d399','Ipsos':'#ff6b9a','TÁRKI':'#38d9f5','Hivatalos eredmény':'#ffd24a'};
const MONTHS = ['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
const SHORT = ['jan.','febr.','márc.','ápr.','máj.','jún.','júl.','aug.','szept.','okt.','nov.','dec.'];
const SCALE = 75; // percentage that fills the whole bar
const $ = id => document.getElementById(id);
const fmtDate = e => `${e.y}. ${MONTHS[e.m-1]}${e.d ? ' ' + e.d + '.' : ''}`;

let list = window.POLLS, idx = 0, playing = true, elapsed = 0, last = null;
const shown = Object.fromEntries(PARTIES.map(p => [p.id, 0]));
let tween = null;

/* ---------- bars with rolling (odometer) digits ---------- */
const digitStrip = () => `<span class="d"><span>${[...'01234567890'].map(n => `<b>${n}</b>`).join('')}</span></span>`;
const rows = {};
for (const p of PARTIES) {
  const el = document.createElement('div');
  el.className = 'row';
  el.style.setProperty('--c', p.color);
  el.innerHTML = `<div class="name">${p.name}</div><div class="rail"><div class="fill"></div></div>
    <div class="val">${digitStrip()}${digitStrip()}<span>,</span>${digitStrip()}<span>%</span><span class="none">–</span></div>`;
  $('bars').append(el);
  const d = el.querySelectorAll('.d');
  rows[p.id] = {el, fill: el.querySelector('.fill'), tens: d[0], ones: d[1], tenth: d[2]};
}
function roll(el, pos) { el.firstChild.style.transform = `translateY(${-pos * 1.2}em)`; }
function paint(id, v) {
  const r = rows[id], x = v * 10;
  const whole = Math.floor(x + 1e-6), frac = Math.max(0, x - whole);
  const t = whole % 10, o = Math.floor(whole / 10) % 10, h = Math.floor(whole / 100) % 10;
  roll(r.tenth, t + frac);
  roll(r.ones, o + (t === 9 ? frac : 0));
  roll(r.tens, h + (t === 9 && o === 9 ? frac : 0));
  r.tens.style.visibility = v >= 9.995 ? 'visible' : 'hidden';
  r.fill.style.width = Math.min(100, v / SCALE * 100) + '%';
}

/* ---------- horseshoe ---------- */
const SEATS = 199, seats = [];
(() => {
  const radii = Array.from({length: 7}, (_, i) => 48 + i * 8.6);
  const sum = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map(r => Math.round(SEATS * r / sum));
  counts[counts.length - 1] += SEATS - counts.reduce((a, b) => a + b, 0);
  radii.forEach((r, i) => {
    for (let k = 0; k < counts[i]; k++) {
      const a = Math.PI * (1 - k / (counts[i] - 1));
      seats.push({a, r, x: r * Math.cos(a), y: -r * Math.sin(a) - 2});
    }
  });
  seats.sort((p, q) => q.a - p.a || p.r - q.r);
  const svg = $('horseshoe');
  for (const s of seats) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', s.x.toFixed(2)); c.setAttribute('cy', s.y.toFixed(2));
    c.setAttribute('r', 3.1); c.setAttribute('fill', '#263055');
    svg.append(c); s.el = c;
  }
})();
function colorSeats(v) {
  const total = SEAT_ORDER.reduce((a, id) => a + (v[id] || 0), 0);
  const q = SEAT_ORDER.map(id => ({id, raw: (v[id] || 0) / total * SEATS}));
  q.forEach(o => o.n = Math.floor(o.raw));
  let left = SEATS - q.reduce((a, o) => a + o.n, 0);
  [...q].sort((a, b) => (b.raw - b.n) - (a.raw - a.n)).forEach(o => { if (left-- > 0) o.n++; });
  let i = 0;
  for (const o of q) {
    const color = PARTIES.find(p => p.id === o.id).color;
    for (let k = 0; k < o.n; k++) seats[i++].el.setAttribute('fill', color);
  }
}

/* ---------- ranking ---------- */
function reorder(v) {
  const hasJoint = v.kozos != null;
  const visible = PARTIES.filter(p => p.id !== 'kozos' || hasJoint);
  // measured parties first, by share; "Egyéb" keeps its place in the ranking; unmeasured sink
  const ranked = [...visible].sort((a, b) => (v[b.id] ?? -1) - (v[a.id] ?? -1));
  ranked.forEach((p, i) => {
    rows[p.id].el.style.transform = `translateY(calc(var(--rh) * ${i}))`;
    rows[p.id].el.style.zIndex = 20 - i;
  });
  for (const p of PARTIES) {
    rows[p.id].el.classList.toggle('off', v[p.id] == null);
    rows[p.id].el.classList.toggle('hidden', p.id === 'kozos' && !hasJoint);
  }
  $('bars').style.height = `calc(var(--rh) * ${visible.length})`;
}

/* ---------- timeline ---------- */
function buildTimeline() {
  const track = $('track');
  track.textContent = '';
  list.forEach((e, i) => {
    const b = document.createElement('button');
    b.className = 'tick' + (e.t === 'election' ? ' el' : '');
    b.style.setProperty('--c', SRC_COLOR[e.src]);
    const what = e.t === 'election' ? e.title.replace(' – listás eredmény', '') : 'kutatás';
    b.innerHTML = `<b>${e.y}. ${SHORT[e.m-1]}${e.d ? ' ' + e.d + '.' : ''}</b><i></i><small>${e.t === 'election' ? what : e.src + ' ' + what}</small>`;
    b.onclick = () => { pause(); go(i); };
    track.append(b);
  });
  $('slider').max = list.length - 1;
  const years = $('years'); years.textContent = '';
  let prevX = -100;
  list.forEach((e, i) => {
    if (i && list[i-1].y === e.y) return;
    const x = i / Math.max(1, list.length - 1) * 100;
    if (x - prevX < (innerWidth < 700 ? 9 : 4.5)) return;
    prevX = x;
    const s = document.createElement('span');
    s.textContent = innerWidth < 700 ? '’' + String(e.y).slice(2) : e.y;
    s.style.left = `calc(${x}% + ${8 - x * .16}px)`;
    years.append(s);
  });
}
function centerStrip() {
  const tick = $('track').children[idx];
  if (tick) $('track').style.transform = `translateX(${-(tick.offsetLeft + tick.offsetWidth / 2)}px)`;
}

/* ---------- state ---------- */
function setText(el, text) {
  if (el.textContent === text) return;
  el.textContent = text;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}
const pad = n => String(n).padStart(2, '0');
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function link(url, text) {
  const a = el('a', '', text);
  a.href = url; a.target = '_blank'; a.rel = 'noopener';
  a.addEventListener('click', () => pause());
  return a;
}
const dayNo = s => Date.parse(s) / 864e5;
/* Newest items up to the shown date, at most 10 months old. The last point of the timeline runs to year end. */
function pickNews(e, party) {
  const lastPoint = e === window.POLLS[window.POLLS.length - 1];
  const until = dayNo(lastPoint ? `${e.y}-12-31` : `${e.y}-${pad(e.m)}-${pad(e.d || 28)}`);
  return window.NEWS
    .filter(n => !!n.p === party && dayNo(n.d) <= until && until - dayNo(n.d) <= 305)
    // turning points stay while they are in the window, the rest is newest first
    .sort((a, b) => (b.pin || 0) - (a.pin || 0) || dayNo(b.d) - dayNo(a.d))
    .slice(0, party ? 3 : 4)
    .sort((a, b) => dayNo(b.d) - dayNo(a.d));
}
const CATEGORY = {
  mig: ['#ff8fab', '🌍 Migráció'],
  war: ['#ff5d5d', '⚔️ Háború'],
  debt: ['#c9a227', '📊 Államadósság, pénzügyek'],
  fx: ['#38d9f5', '💱 Forintárfolyam'],
};
function card(n) {
  const p = n.p && PARTIES.find(q => q.id === n.p);
  const li = el('li', 'news');
  const cat = CATEGORY[n.c];
  li.style.setProperty('--c', p ? p.color : cat?.[0] ?? '#8b93a7');
  const meta = el('span', 'meta', `${n.d.replaceAll('-', '. ')}. · ${n.m}`);
  if (p) meta.prepend(el('b', '', p.id === 'kozos' ? 'Közös ellenzék' : p.name), ' · ');
  else if (cat) meta.prepend(el('b', '', cat[1]), ' · ');
  const h = el('h3');
  h.append(link(n.u, n.h));
  li.append(meta, h, el('p', '', n.s));
  return li;
}
function pollCard(e) {
  const li = el('li', 'news');
  li.style.setProperty('--c', '#ffd24a');
  const top = PARTIES.filter(p => p.id !== 'egyeb' && e.v[p.id] != null)
    .sort((a, b) => e.v[b.id] - e.v[a.id]).slice(0, 3)
    .map(p => `${p.name} ${e.v[p.id].toLocaleString('hu-HU', {maximumFractionDigits: 1})}%`);
  const h = el('h3');
  h.append(link(e.url, e.title));
  li.append(el('span', 'meta', `${fmtDate(e)} · ${e.src}`), h, el('p', '', top.join(' · ')));
  return li;
}
function feeds(e) {
  for (const [id, party] of [['events', false], ['partynews', true]]) {
    const ul = $(id).querySelector('ul');
    const items = pickNews(e, party);
    const key = items.map(n => n.u).join('|') || (party ? 'none' : `poll${idx}`);
    if (ul.dataset.key === key) continue;
    // Do not swap cards while the reader is on them.
    // (touch screens keep :hover after a tap, so only a real pointer counts)
    if (playing && matchMedia('(hover: hover)').matches && $(id).matches(':hover')) continue;
    ul.dataset.key = key;
    if (items.length) ul.replaceChildren(...items.map(card));
    else if (party) ul.replaceChildren(el('li', 'empty', 'Ebből az időszakból nincs felvett párthír.'));
    else ul.replaceChildren(pollCard(e));
    ul.scrollTop = 0;
  }
}
/* fast: used by the rewind, which only needs date, bars and seats */
function go(i, duration, fast) {
  idx = (i + list.length) % list.length;
  elapsed = 0;
  const e = list[idx], v = e.v;
  const put = fast ? (n, t) => { n.textContent = t; } : setText;
  put($('dYear'), e.y + '.');
  put($('dMonth'), MONTHS[e.m-1]);
  put($('dDay'), e.d ? e.d + '.' : '');
  $('srcBadge').textContent = e.src;
  $('srcTitle').textContent = e.title;
  $('srcTitle').href = e.url;
  $('note').textContent = e.note || '';
  const com = window.COMMISSIONED[`${e.y}-${pad(e.m)}-${pad(e.d || 0)}|${e.src}`];
  if (com) {
    const a = link(com.u, `Megrendelő: ${com.by}`);
    $('note').append(e.note ? ' · ' : '', a);
  }
  if (!fast) feeds(e);
  const election = e.t === 'election';
  document.querySelector('header').classList.toggle('election', election);
  if (election && !fast) { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  $('slider').value = idx;
  $('slider').setAttribute('aria-valuetext', `${fmtDate(e)}, ${e.src}`);
  [...$('track').children].forEach((t, k) => t.classList.toggle('cur', k === idx));
  centerStrip();
  reorder(v);
  colorSeats(v);
  const lead = PARTIES.filter(p => p.id !== 'egyeb' && v[p.id] != null).sort((a, b) => v[b.id] - v[a.id])[0];
  $('leadPct').textContent = v[lead.id].toLocaleString('hu-HU', {maximumFractionDigits: 1}) + '%';
  $('leadPct').setAttribute('fill', lead.color);
  $('leadName').textContent = lead.name;
  tween = {from: {...shown}, to: v, t: 0, dur: fast ? 90 : duration ?? Math.min(+$('speed').value * .75, playing ? 7000 : 1200)};
}
function frame(now) {
  const dt = last == null ? 0 : Math.min(100, now - last);
  last = now;
  if (tween) {
    tween.t += dt;
    const k = Math.min(1, tween.t / tween.dur);
    const ease = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    for (const p of PARTIES) {
      const to = Math.round((tween.to[p.id] ?? 0) * 10) / 10;
      shown[p.id] = tween.from[p.id] + (to - tween.from[p.id]) * ease;
      paint(p.id, shown[p.id]);
    }
    if (k === 1) tween = null;
  }
  if (show) showStep(dt);
  else if (playing) {
    elapsed += dt;
    // elections stay on screen longer
    const hold = +$('speed').value * (list[idx].t === 'election' ? 2 : 1);
    if (elapsed >= hold) {
      if (idx === list.length - 1) startFinale();
      else go(idx + 1);
    }
  }
  requestAnimationFrame(frame);
}
function setPlaying(p) {
  if (!p) endShow();
  playing = p; elapsed = 0;
  $('play').textContent = p ? '⏸' : '▶';
  $('play').setAttribute('aria-label', p ? 'Megállítás' : 'Lejátszás');
}
const pause = () => setPlaying(false);

$('slider').addEventListener('input', e => { pause(); go(+e.target.value, 900); });
$('prev').onclick = () => { pause(); go(idx - 1); };
$('next').onclick = () => { pause(); go(idx + 1); };
$('play').onclick = () => setPlaying(!playing);
$('speed').onchange = () => { elapsed = 0; };
$('filter').onchange = e => {
  const cur = list[idx], key = x => x.y * 10000 + x.m * 100 + (x.d || 15);
  list = window.POLLS.filter(x => !e.target.value || x.src === e.target.value);
  buildTimeline();
  const i = list.findIndex(x => key(x) >= key(cur));
  go(i < 0 ? list.length - 1 : i);
};
const toggleFull = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
$('full').onclick = toggleFull;
if (!document.documentElement.requestFullscreen) $('full').hidden = true;
addEventListener('keydown', e => {
  const media = mediaKey(e);
  if (media) {
    e.preventDefault();
    if (media === 'stop') { pause(); toast('⏹ Megállítva'); }
    else if (media === 'toggle') { if (!e.repeat) toggle(); }
    else if (media === 'play') { if (show?.held || (!show && !playing)) toggle(); }
    else if (media === 'pause') { if (show ? !show.held : playing) toggle(); }
    else { pause(); go(idx + media); }
    return;
  }
  if (show && e.key === 'Escape') { e.preventDefault(); pause(); return; }
  // Space, or OK on a remote, when no control has the focus
  if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('a, button, input, select')) {
    e.preventDefault(); if (!e.repeat) toggle(); return;
  }
  if (e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); pause(); go(idx + (e.key === 'ArrowLeft' ? -1 : 1)); }
  else if (e.key === 'f' || e.key === 'F') toggleFull();
});
/* ---------- TV remotes, tap and click ---------- */
// Key names, plus the key codes that LG webOS, Samsung Tizen, HbbTV and Android TV browsers send instead.
const MEDIA_KEYS = {
  MediaPlayPause: 'toggle', MediaPlay: 'play', MediaPause: 'pause', MediaStop: 'stop',
  MediaFastForward: 1, MediaTrackNext: 1, MediaRewind: -1, MediaTrackPrevious: -1,
};
const MEDIA_CODES = {10252: 'toggle', 179: 'toggle', 415: 'play', 19: 'pause', 413: 'stop', 178: 'stop', 417: 1, 228: 1, 176: 1, 412: -1, 227: -1, 177: -1};
const mediaKey = e => MEDIA_KEYS[e.key] ?? MEDIA_CODES[e.keyCode];

let toastTimer;
function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
}
/* Stops or restarts whatever is moving: the timeline, or the countdown of the final screen. */
function toggle() {
  let running;
  if (show?.phase === 'finale') {
    show.held = !show.held;
    running = !show.held;
    $('finale').classList.toggle('held', show.held);
    countdown();
  } else {
    running = show ? false : !playing; // a tap during the rewind stops the tape
    setPlaying(running);
  }
  toast(running ? '▶ Folytatódik' : '⏸ Megállítva – érintésre folytatódik');
}
addEventListener('click', e => {
  if (e.target.closest('a, button, input, select, #timeline') || String(getSelection())) return;
  toggle();
});

// Smart TV browsers get larger focus outlines and a short guide to the remote.
if (/smart-?tv|web0s|webos|tizen|hbbtv|netcast|viera|bravia|aquos|hisense|vidaa|android tv|googletv|google tv|crkey|\baft[a-z]/i.test(navigator.userAgent)) {
  document.body.classList.add('tv');
  $('tvhelp').hidden = false;
}

// swipe on the timeline strip
let sx = null;
$('strip').addEventListener('pointerdown', e => sx = e.clientX);
$('strip').addEventListener('pointerup', e => {
  if (sx != null && Math.abs(e.clientX - sx) > 40) { pause(); go(idx + Math.round((sx - e.clientX) / 60)); }
  sx = null;
});
addEventListener('resize', () => { buildTimeline(); $('track').children[idx]?.classList.add('cur'); centerStrip(); });

/* ---------- finale at the end of the timeline, then VHS rewind ---------- */
const FINALE_MS = 30000, REWIND_MS = 8000;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let show = null; // {phase: 'finale' | 'rewind', t}
const pct = v => v.toLocaleString('hu-HU', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + '%';

function startFinale() {
  const first = list[0], e = list[list.length - 1];
  show = {phase: 'finale', t: 0};
  $('fTitle').textContent = `${e.y}. ${MONTHS[e.m-1]}`;
  $('fSub').textContent = `Ide jutottunk ${first.y} óta · utolsó adat: ${e.src}, ${fmtDate(e)}`;

  const ranked = PARTIES.filter(p => e.v[p.id] != null).sort((a, b) => e.v[b.id] - e.v[a.id]);
  const max = e.v[ranked[0].id];
  $('fBars').replaceChildren(...ranked.map((p, i) => {
    const li = el('li');
    li.style.setProperty('--c', p.color);
    li.style.setProperty('--w', e.v[p.id] / max);
    li.style.setProperty('--delay', `${1 + i * .35}s`);
    const was = first.v[p.id];
    li.append(el('span', 'n', p.name), el('span', 'r'), el('b', '', pct(e.v[p.id])),
      el('small', '', was == null ? `${first.y}: nincs adat` : `${first.y}: ${pct(was)}`));
    li.children[1].append(el('i'));
    return li;
  }));

  const svg = $('horseshoe').cloneNode(true);
  svg.id = 'fShoe';
  svg.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  svg.querySelectorAll('text').forEach(n => n.remove());
  svg.querySelectorAll('circle').forEach((c, i) => c.style.animationDelay = `${i * 12}ms`);
  $('fShoe').replaceWith(svg);

  $('confetti').replaceChildren(...(calm.matches ? [] : Array.from({length: 90}, (_, i) => {
    // confetti colours follow the shares
    let x = i / 90 * ranked.reduce((a, p) => a + e.v[p.id], 0);
    const p = ranked.find(q => (x -= e.v[q.id]) < 0) || ranked[0];
    const s = el('s');
    s.style.cssText = `left:${Math.random() * 100}%;background:${p.color};animation-delay:${-Math.random() * 7}s;animation-duration:${4 + Math.random() * 4}s`;
    return s;
  })));
  $('finale').hidden = false;
  $('rewindNow').focus({preventScroll: true});
  countdown();
}
function countdown() {
  const left = Math.max(0, FINALE_MS - show.t);
  $('fCount').textContent = show.held
    ? 'Megállítva – érintésre folytatódik'
    : `Visszatekerés ${Math.ceil(left / 1000)} mp múlva`;
  $('fProgress').style.transform = `scaleX(${left / FINALE_MS})`;
}
function startRewind() {
  show = {phase: 'rewind', t: 0};
  $('finale').hidden = true;
  $('vhs').hidden = false;
  document.body.classList.add('rewinding');
  scrollTo({top: 0, behavior: calm.matches ? 'auto' : 'smooth'});
}
function showStep(dt) {
  if (show.held) return;
  show.t += dt;
  if (show.phase === 'finale') {
    countdown();
    if (show.t >= FINALE_MS) startRewind();
    return;
  }
  const length = calm.matches ? 1500 : REWIND_MS;
  const k = Math.min(1, show.t / length);
  // the tape starts slowly, runs very fast, then brakes
  const ease = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const i = Math.round((list.length - 1) * (1 - ease));
  if (i !== idx) go(i, null, true);
  const s = Math.floor((length - show.t) / 40);
  $('vhsCounter').textContent = `${list[idx].y}  -00:00:${pad(Math.max(0, Math.floor(s / 25)))}:${pad(Math.max(0, s % 25))}`;
  if (k === 1) {
    endShow();
    go(0, 3000);
  }
}
function endShow() {
  show = null;
  $('finale').classList.remove('held');
  $('finale').hidden = true;
  $('vhs').hidden = true;
  document.body.classList.remove('rewinding');
}
$('rewindNow').onclick = startRewind;
$('stay').onclick = pause;

buildTimeline();
go(0, 3000);
requestAnimationFrame(frame);
})();
