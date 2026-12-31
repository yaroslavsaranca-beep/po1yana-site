/* Сцена главного экрана: гирлянда, ёлка, снег. Один canvas.
   Снаружи доступно: Сцена.показать(список), .к(номер), .фото(колбэк), .на_смене(колбэк) */
const Сцена = (() => {
const $ = id => document.getElementById(id), TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const off = (w, h) => { const g = document.createElement('canvas'); g.width = Math.max(1, Math.ceil(w)); g.height = Math.max(1, Math.ceil(h)); return g; };
const cv = $('cv'), c = cv.getContext('2d'), line = $('line');

let D = [], N = 0, xmas = true, onChange = () => {}, onPhotos = () => {};
let W = 0, H = 0, R = 1, hh = 0, phone = true, ay = 0, ph = 0, pw = 0;
let pos = 0, pv = 0, tp = 0;      // место на гирлянде, скорость, цель
let z = 0, zv = 0, tz = 0;        // 0: гирлянда, 1: ёлка
let cur = -1, was = null, dirty = true, quality = 1;

/* ---------- геометрия ---------- */
const step = () => phone ? W * .53 : Math.min(W * .3, 430);
const curve = u => -H * .075 * (1 - Math.exp(-u * u * .75));
let spots = [], cell = 50, rh = 50, top0 = 0, bot0 = 0, tw = 0;
function plant() {
  let rows = 1; while (rows * (rows + 1) / 2 < N) rows++;
  top0 = hh + (H - hh) * .13; bot0 = hh + (H - hh) * .93; rh = (bot0 - top0) / Math.max(rows, 4); tw = Math.min(W * .94, H * 1.05);
  cell = Math.min(rh * 1.12, tw / Math.max(rows, 4) * 1.22); spots = [];
  for (let r = 0, i = 0; i < N; r++) {
    const n = Math.min(r + 1, N - i), w = (tw - cell * .75) * r / Math.max(rows - 1, 3);
    for (let j = 0; j < n; j++, i++) { const f = n > 1 ? j / (n - 1) - .5 : 0; spots.push([W / 2 + (r % 2 ? -1 : 1) * f * w, top0 + rh * r + Math.cos(f * Math.PI) * rh * .12]); }
  }
}
const T = s => { s = clamp(s, 0, N - 1); const i = Math.floor(s), f = s - i, a = spots[i], b = spots[Math.min(N - 1, i + 1)]; return [mix(a[0], b[0], f), mix(a[1], b[1], f) + Math.sin(f * Math.PI) * cell * .16]; };
const A = s => { const u = s - pos; return [W / 2 + u * step(), ay + curve(u) - H * .012 * Math.sin(s * Math.PI) ** 2]; };
const E = s => ease(clamp(z * 1.45 - .45 * Math.min(1, Math.abs(s - pos) / 14), 0, 1)); // дальние вещи складываются чуть позже
function P(s) { const e = E(s); if (e <= 0) return A(s); const t = T(s); if (e >= 1) return t; const a = A(clamp(s, pos - 4, pos + 4)); return [mix(a[0], t[0], e), mix(a[1], t[1], e) - Math.sin(e * Math.PI) * H * .06]; }

/* ---------- фото: распаковка идёт в фоне, чтобы не тормозить листание ---------- */
const pics = new Map, pic = i => { const id = D[i].id; if (!pics.has(id)) pics.set(id, {}); return pics.get(id); };
const viaFetch = location.protocol.startsWith('http');
const cut = async (m, h) => { try { return await createImageBitmap(m, { resizeHeight: Math.max(1, Math.round(h)), resizeQuality: 'medium' }); } catch { return m instanceof Blob ? createImageBitmap(m) : m; } };
async function framed(url) { // новой вещи из канала рисуем такую же белую рамку
  const b = await createImageBitmap(await (await fetch(url)).blob()), k = 800 / Math.max(b.width, b.height), w = Math.round(b.width * k), h = Math.round(b.height * k), g = off(w + 108, h + 156), x = g.getContext('2d');
  x.shadowColor = 'rgba(18,37,47,.4)'; x.shadowBlur = 26; x.shadowOffsetY = 9; x.fillStyle = '#fff'; x.fillRect(34, 34, w + 40, h + 78); x.shadowColor = 'transparent'; x.drawImage(b, 54, 54, w, h); b.close(); return g;
}
async function load(i) {
  if (i < 0 || i >= N) return; const q = pic(i); if (q.go) return q.go;
  return q.go = (async () => {
    const url = `img/${D[i].id}.webp`; let src;
    try {
      if (D[i].ссылки) { src = await framed(D[i].ссылки[0]); q.nw = src.width; q.nh = src.height; } else {
      if (!viaFetch) throw 0; const r = await fetch(url); if (!r.ok) throw 0; src = await r.blob();
      const v = new DataView(await src.slice(0, 30).arrayBuffer()), u24 = o => v.getUint16(o, true) + v.getUint8(o + 2) * 65536 + 1;
      if (v.getUint32(12) === 0x56503858) { q.nw = u24(24); q.nh = u24(27); } else { const b = await createImageBitmap(src); q.nw = b.width; q.nh = b.height; b.close(); } }
    } catch { if (D[i]?.ссылки) { return; } try { src = new Image; src.src = url; await src.decode(); q.nw = src.naturalWidth; q.nh = src.naturalHeight; } catch { q.go = null; return; } }
    q.r = q.nw / q.nh; q.py = 34 / q.nh; // в файле 34 px прозрачного поля под тень
    try { q.sm = await cut(src, (q.r > 1 ? 150 : 205) * Math.min(2, devicePixelRatio || 1)); } catch { return; }
    q.src = src; q.at = performance.now(); dirty = true;
  })();
}
const box = q => { let h = ph / (1 - 78 / 956), w = h * q.r; const mw = phone ? W * .86 : pw * 1.5; if (w > mw) { w = mw; h = w / q.r; } return [w, h]; };
let cutting = 0;
function sharpen() { // крупные копии только для ближайших вещей, по одной за раз
  if (cutting || z > .4 || Math.abs(pv) > 5) return;
  for (const o of [0, 1, -1, 2, -2, 3, -3]) {
    const i = Math.round(tp) + o; if (i < 0 || i >= N) continue; const q = pic(i); if (!q.src || q.big) continue;
    const h = box(q)[1] * R; cutting = 1; const w0 = W, r0 = R;
    cut(q.src, Math.min(h, q.nh)).then(b => { if (w0 === W && r0 === R) { q.big = b; dirty = true; } }, () => { q.src = null; }).finally(() => cutting = 0); return;
  }
}
function forget() { for (let i = 0; i < N; i++) if (Math.abs(i - tp) > 6) { const q = pic(i); if (q.big && q.big !== q.src) q.big.close?.(); q.big = null; } }

/* ---------- заготовки: рисуются один раз ---------- */
const memo = new Map, once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const glow = h => once('g' + h, () => { const g = off(96, 96), x = g.getContext('2d'), r = x.createRadialGradient(48, 48, 1, 48, 48, 48); r.addColorStop(0, h + 'd0'); r.addColorStop(.3, h + '60'); r.addColorStop(1, h + '00'); x.fillStyle = r; x.fillRect(0, 0, 96, 96); return g; });
const bulb = h => once('b' + h, () => {
  const g = off(60, 84), x = g.getContext('2d'); x.fillStyle = '#2b2f2d'; x.fillRect(20, 0, 20, 20); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(20, 6, 20, 2); x.fillRect(20, 12, 20, 2);
  x.beginPath(); x.moveTo(21, 18); x.bezierCurveTo(-4, 34, 2, 80, 30, 82); x.bezierCurveTo(58, 80, 64, 34, 39, 18); x.closePath(); x.fillStyle = h; x.fill(); x.clip();
  let r = x.createRadialGradient(30, 52, 2, 30, 50, 34); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 60, 84);
  r = x.createLinearGradient(0, 0, 60, 0); r.addColorStop(.6, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.22)'); x.fillStyle = r; x.fillRect(0, 0, 60, 84); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(18, 38, 4, 10, .35, 0, TAU); x.fill(); return g;
});
const bead = () => once('bead', () => { const g = off(48, 48), x = g.getContext('2d'), a = (r, f, d = 0) => { x.fillStyle = f; x.beginPath(); x.arc(24 - d, 24 - d, r, 0, TAU); x.fill(); }; a(22, '#b46200'); a(18, '#ffbf45'); a(9, '#fff9e0', 3); return g; });
const flake = k => once('f' + k, () => { // 0: мягкая крупинка, 1: пушинка, 2: снежинка
  const g = off(48, 48), x = g.getContext('2d');
  if (k < 2) { const r = x.createRadialGradient(24, 24, 0, 24, 24, 23); r.addColorStop(0, '#fff'); r.addColorStop(k ? .35 : .7, k ? 'rgba(255,255,255,.75)' : '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 48, 48); return g; }
  x.translate(24, 24); x.strokeStyle = '#fff'; x.lineWidth = 2.6; x.lineCap = 'round';
  for (let i = 0; i < 6; i++) { x.rotate(TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -21); for (const q of [9, 15]) { x.moveTo(-5, -q - 5); x.lineTo(0, -q); x.lineTo(5, -q - 5); } x.stroke(); } return g;
});
const GREEN = ['#0f3b29', '#1a5239', '#26694a', '#357d58', '#4b9169'];
function sprig(x, X, Y, a, L, w, snow) { // веточка с иглами
  const ex = X + Math.cos(a) * L, ey = Y + Math.sin(a) * L; x.strokeStyle = '#4a3a28'; x.lineWidth = w * 1.5; x.beginPath(); x.moveTo(X, Y); x.lineTo(ex, ey); x.stroke();
  const n = Math.round(L / (w * 1.7)); for (let i = 0; i <= n; i++) { const t = i / n, px = mix(X, ex, t), py = mix(Y, ey, t), l = L * .36 * (1 - t * .55); for (const d of [-1, 1]) { const b = a + d * (.95 - t * .45) + (rnd() - .5) * .25; x.strokeStyle = snow && rnd() < snow && Math.sin(b) < .35 ? '#f7fbfc' : GREEN[rnd() * 5 | 0]; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); } }
}
const clump = k => once('c' + k, () => { seed = k * 991 + 13; const g = off(150, 130), x = g.getContext('2d'); x.lineCap = 'round'; for (let i = 0; i < 7; i++) sprig(x, 75 + (rnd() - .5) * 22, 64 + (rnd() - .5) * 8, (i % 2 ? 0 : Math.PI) + (rnd() - .5) * 1.5, 50 + rnd() * 16, 2.2, .16); return g; });
let fir = null, growing = null; function* growSteps() { // ель со снегом
  seed = 42; const h = bot0 - top0 + rh * 1.5, w = tw * 1.06, k = Math.min(R, 1.5), g = off(w * k, h * k), x = g.getContext('2d'); x.scale(k, k); x.lineCap = 'round'; const cx = w / 2;
  x.fillStyle = '#5b4230'; x.fillRect(cx - w * .03, h * .9, w * .06, h * .1);
  const L = Math.max(14, w * .075), rows = 26; for (let r = rows; r >= 0; r--) { yield; const t = r / rows, y = h * .05 + t * h * .87, half = w * .47 * Math.pow(t, .9) * (.8 + .2 * (t * 6 % 1)) + 3, n = Math.max(1, Math.round(half * 2 / (L * .52))); for (let j = 0; j <= n; j++) { const f = j / n * 2 - 1; if (j % 6 === 5) yield; sprig(x, cx + f * Math.max(0, half - L * .6), y + (rnd() - .5) * 8, Math.PI / 2 - f * 1.05 + (rnd() - .5) * .35, L * (.8 + rnd() * .5), Math.max(1, L * .045), .13 + .2 * Math.abs(f)); } }
  sprig(x, cx, h * .09, -Math.PI / 2, h * .08, 1.4, 0); return fir = { g, w, h, y: top0 - rh * .72 };
}
const growFir = () => { growing ||= growSteps(); while (!growing.next().done); growing = null; return fir; };

/* ---------- огромное название бренда ---------- */
const FONT = '900 200px Cond,Impact,sans-serif', words = new Map;
function* wordSteps(t) {
  const maxW = W - (phone ? 20 : 56), maxH = phone ? ay + ph * .03 - hh : (H - hh) * .84, m = off(1, 1).getContext('2d'); m.font = FONT;
  const q = m.measureText(t), l = q.actualBoundingBoxLeft, gw = l + q.actualBoundingBoxRight, gh = q.actualBoundingBoxAscent + 2;
  let kx = maxW / gw; const ky = Math.min(kx * (phone ? 2.3 : 2.1), maxH / gh); if (kx > ky * 1.12) kx = ky * 1.12;
  const w = gw * kx, h = gh * ky, p = 16, k = Math.min(R, phone ? 2 : 1.4), print = (x, ox, oy, ink, s) => { x.setTransform(kx * s, 0, 0, ky * s, ox * s, oy * s); x.font = FONT; x.fillStyle = ink; x.fillText(t, l, gh - 1); x.setTransform(s, 0, 0, s, 0, 0); };
  const g = off((w + p * 2) * k, (h + p * 2) * k), x = g.getContext('2d'), gr = m.createLinearGradient(0, 0, 0, gh); gr.addColorStop(0, '#14513a'); gr.addColorStop(1, '#0a3324'); print(x, p, p, gr, k);
  const out = { g, w: g.width / k, h: g.height / k, dots: [], pitch: clamp(h * .075, 4.6, 17) }; if (!xmas) return out; yield;
  // трафарет в масштабе 1:1 показывает, где буква: по нему ставим лампочки и снег
  const s = off(w, h), sx = s.getContext('2d', { willReadFrequently: true }); print(sx, 0, 0, '#000', 1); const aw = s.width, ah = s.height, d = sx.getImageData(0, 0, aw, ah).data; yield;
  const on = (i, j) => i >= 0 && i < aw && j >= 0 && j < ah && d[((j | 0) * aw + (i | 0)) * 4 + 3] > 120, pt = out.pitch, nr = Math.max(2, Math.round(h / pt));
  for (let r = 0; r < nr; r++) { if (r % 6 === 5) yield; const j = pt * .5 + r * (h - pt) / (nr - 1); let from = -1; for (let i = 0; i <= aw; i++) { const v = i < aw && on(i, j); if (v && from < 0) from = i; if (!v && from >= 0) { const a = from + pt * .5, b = i - pt * .5, n = Math.max(1, Math.round((b - a) / pt) + 1); if (b >= a - pt * .35) for (let e = 0; e < n; e++) out.dots.push([p + (n > 1 ? mix(a, b, e / (n - 1)) : (a + b) / 2), p + j]); from = -1; } } }
  const gl = glow('#ffae1f'), bd = bead(); let q1 = 0; x.globalAlpha = .2; for (const [i, j] of out.dots) { x.drawImage(gl, i - pt * 1.4, j - pt * 1.4, pt * 2.8, pt * 2.8); if (++q1 % 150 === 0) yield; } x.globalAlpha = 1; for (const [i, j] of out.dots) { x.drawImage(bd, i - pt * .42, j - pt * .42, pt * .84, pt * .84); if (++q1 % 150 === 0) yield; }
  yield; let sd = t.length * 77 + 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; const u = clamp(h * .026, 2.2, 8), dx = u * 1.5, dy = u * .9; x.fillStyle = '#fff'; x.beginPath(); let q2 = 0;
  for (let i = 0; i < aw; i += Math.max(1, u * .55)) { if (++q2 % 40 === 0) { x.fill(); yield; x.beginPath(); } let up = false; for (let j = 0; j < ah; j += 1) { const v = on(i, j); if (v && !up && j < ah * .9 && !on(i - dx, j - dy) && !on(i + dx, j - dy) && (on(i - dx, j + dy) || on(i + dx, j + dy))) { const X = p + i, Y = p + j + u * .25, a = u * (.8 + rnd() * .5), b = u * (.65 + rnd() * .75); x.moveTo(X + a, Y); x.ellipse(X, Y, a, b, 0, 0, TAU); } up = v; } } x.fill();
  return out;
}
const lines = t => phone || t.length < 9 ? [t] : t.split(' ');
const jobs = new Map; // недорисованные слова
const keep = (t, q) => { jobs.delete(t); words.set(t, q); if (words.size > 28) words.delete(words.keys().next().value); return q; };
const word = t => { const q = words.get(t); if (q) { words.delete(t); words.set(t, q); return q; } if (cur >= 0 && (Math.abs(pv) > 2.5 || held)) return null; const g = jobs.get(t) || wordSteps(t); let s; do s = g.next(); while (!s.done); return keep(t, s.value); };
// всё тяжёлое готовим заранее маленькими порциями, пока ничего не движется
let warmT, queue = []; function warm() {
  clearTimeout(warmT); const L = new Set, n = Math.round(tp); for (let o = 0; o < N; o++) for (const x of [D[n + o], D[n - o]]) if (x) for (const w of lines(x.бренд)) L.add(w); queue = [...L].filter(w => !words.has(w)); warmT = setTimeout(knead, 60);
}
function knead() {
  if (pos !== tp || held || z !== tz || document.hidden) { warmT = setTimeout(knead, 120); return; } const end = performance.now() + 4;
  while (performance.now() < end) {
    if (queue.length) { const t = queue[0]; if (words.has(t)) { queue.shift(); continue; } let g = jobs.get(t); if (!g) jobs.set(t, g = wordSteps(t)); const s = g.next(); if (s.done) { keep(t, s.value); queue.shift(); } }
    else if (xmas && !fir) { growing ||= growSteps(); if (growing.next().done) growing = null; } else return;
  }
  warmT = setTimeout(knead, 12);
}
function drawWord(t, al, f, now) {
  if (al < .01) return; const L = lines(t).map(word); if (L.includes(null)) return;
  const zone = phone ? ay + ph * .03 - hh : H - hh, sum = L.reduce((a, b) => a + b.h, 0), k = Math.min(1, zone * .99 / sum); let y = hh + (zone - sum * k) * (phone ? .5 : .55);
  for (const q of L) {
    const w = L.length > 1 ? q.w * Math.min(1, k * 1.35) : q.w, x = (W - w) / 2 + f * W * .3; c.globalAlpha = al; c.drawImage(q.g, x, y, w, q.h * k);
    if (q.dots.length && !calm && !f && quality > .6) { const gl = glow('#fff2c0'); for (let i = 0; i < 9; i++) { const t = now / 700 + i * .37, m = q.dots[(i * 7919 + Math.floor(t) * 131) % q.dots.length], g = q.pitch * 2.2; c.globalAlpha = al * Math.sin(t % 1 * Math.PI); c.drawImage(gl, x + m[0] * w / q.w - g, y + m[1] * k - g, g * 2, g * 2); } }
    y += q.h * k;
  }
  c.globalAlpha = 1;
}

/* ---------- снег: три слоя глубины, качается и сдвигается вслед за свайпом ---------- */
const snow = Array.from({ length: 70 }, (_, i) => { const deep = (i * .754877) % 1, k = i % 9 === 4 ? 2 : i % 3 === 0 ? 1 : 0; return { x: (i * .618034) % 1, y: (i * .377) % 1, k, r: k === 2 ? 6 + deep * 4 : k ? 3 + deep * 5 : 1.4 + deep * 2.2, v: 16 + deep * 34, w: .4 + (i % 5) * .16, p: i * 1.7, a: k === 1 ? .7 : .95, d: .15 + deep * .55 }; });
let wind = 0;
function drawSnow(dt, now) {
  if (!xmas || calm) return; const n = Math.round((phone ? 46 : 70) * quality); wind += (-pv * step() - wind) * Math.min(1, dt * 5);
  for (let i = 0; i < n; i++) {
    const s = snow[i]; s.y += s.v * dt / H; s.x += (Math.sin(now / 1000 * s.w + s.p) * 9 + wind * s.d * .35) * dt / W; if (s.y > 1.03) { s.y = -.03; } if (s.x > 1.04) s.x -= 1.08; else if (s.x < -.04) s.x += 1.08;
    const X = s.x * W, Y = s.y * H, r = s.r; c.globalAlpha = s.a * clamp((1 - s.y) * 7, 0, 1);
    if (s.k === 2) { const a = now / 2600 * (i % 2 ? 1 : -1) + s.p, C = Math.cos(a) * R, S = Math.sin(a) * R; c.setTransform(C, S, -S, C, X * R, Y * R); c.drawImage(flake(2), -r, -r, r * 2, r * 2); c.setTransform(R, 0, 0, R, 0, 0); }
    else c.drawImage(flake(s.k), X - r, Y - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
}

/* ---------- кадр ---------- */
let swing = new Float32Array(0), sv = new Float32Array(0);
const BULBS = ['#ffbe45', '#fff1c4', '#ffbe45', '#e0311f'];
const pin = () => once('pin', () => { const g = off(32, 104), x = g.getContext('2d'); x.scale(50, 50); x.translate(.32, .75); x.fillStyle = '#d9a566'; x.fillRect(-.32, -.75, .64, 2.1); x.fillStyle = '#a8713a'; x.fillRect(-.32, .05, .64, .18); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-.24, -.7, .12, 2); return g; });
function lamp(x, y, col, r, on, far) { if (!far) { const g = r * (4.2 + on); c.globalAlpha = .35 + .6 * on; c.drawImage(glow(col), x - g, y + r * 1.3 - g, g * 2, g * 2); c.globalAlpha = 1; } c.drawImage(bulb(col), x - r, y - r * .2, r * 2, r * 2.8); }
function star(x, y, r) {
  const g = glow('#ffae1f'); c.drawImage(g, x - r * 4, y - r * 4, r * 8, r * 8);
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, b = a + Math.PI / 5, q = k % 2 ? r * .42 : r, p = k % 2 ? r : r * .42; c.fillStyle = k % 2 ? '#ffd873' : '#e59312'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); c.lineTo(x + Math.cos(b) * p, y + Math.sin(b) * p); c.fill(); }
}
function draw(now, dt) {
  const e = ease(clamp(z, 0, 1)), near = 1 - e; c.setTransform(R, 0, 0, R, 0, 0); c.clearRect(0, 0, W, H); if (!N) return;
  if (near > .02) {
    const i = clamp(Math.floor(pos), 0, N - 1), f = clamp(pos - i, 0, 1), a = D[i].бренд, b = D[Math.min(N - 1, i + 1)].бренд, k = near * near;
    if (a === b) drawWord(a, k, 0, now); else { drawWord(a, k * (1 - ease(clamp(f / .62, 0, 1))), -f, now); drawWord(b, k * ease(clamp((f - .38) / .62, 0, 1)), 1 - f, now); }
  }
  if (e > .02 && xmas) {
    c.globalAlpha = e; const q = fir || growFir(); c.drawImage(q.g, W / 2 - q.w / 2, q.y + (1 - e) * H * .12, q.w, q.h);
    const n = Math.round((phone ? 80 : 130) * (.4 + .6 * quality)), g = glow('#ffc04d'), h = bot0 - top0 + rh * .9, y0 = top0 - rh * .35, tt = calm ? 0 : now / 9000;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = (t * 9 + tt) * TAU, s = Math.cos(a); if (s < -.55) continue; const r = (phone ? 6 : 9) * (.75 + .35 * s); c.globalAlpha = e * (.5 + .45 * s); c.drawImage(g, W / 2 + Math.sin(a) * t * tw * .5 - r * 1.6, y0 + t * h + s * t * rh * .3 - r * 1.6, r * 3.2, r * 3.2); }
    c.globalAlpha = 1;
  }
  drawSnow(dt, now);
  // провод
  const lo = e > 0 ? 0 : pos - 2.2, hi = e > 0 ? N - 1 : pos + 2.2; c.beginPath(); for (let s = lo; s <= hi + 1e-6; s += e > 0 ? 1 / 5 : 1 / 14) { const p = P(s); c.lineTo(p[0], p[1]); }
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#1c4a35'; c.lineWidth = mix(2.6, 1.3, e); c.stroke();
  if (xmas && near > .05) { // хвоя
    const d = (phone ? 24 : 40) / step(), k = phone ? .5 : .82, w = 150 * k, h = 130 * k; c.globalAlpha = near;
    for (let j = Math.ceil((pos - 2.2) / d), J = (pos + 2.2) / d; j <= J; j++) { const s = j * d; if (e > 0 && (s < 0 || s > N - 1)) continue; const p = e > 0 ? P(s) : A(s); if (p[0] < -w || p[0] > W + w) continue; const b = A(s + .01), a = A(s - .01), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, C = dx / l * R, S = dy / l * R; c.setTransform(C, S, -S, C, p[0] * R, p[1] * R); c.drawImage(clump((j % 5 + 5) % 5), -w / 2, -h / 2, w, h); }
    c.setTransform(R, 0, 0, R, 0, 0); c.globalAlpha = 1;
  }
  if (xmas) { const t = calm ? 1 : now / 620, br = mix(phone ? 6 : 8.5, phone ? 2.4 : 3.6, e), gp = e > .5 ? 4 : 8; for (let j = Math.ceil(lo * gp), J = hi * gp; j <= J; j++) { if (j % gp === 0) continue; const p = P(j / gp); if (p[0] < -40 || p[0] > W + 40) continue; lamp(p[0], p[1], BULBS[(j % 4 + 4) % 4], br, .5 + .5 * Math.sin(t + j * 2.1), e > .6); } }
  // вещи
  const ord = []; for (let i = 0; i < N; i++) if (z > 0 || Math.abs(i - pos) < 2.6) ord.push(i); if (e < .5) ord.sort((a, b) => Math.abs(b - pos) - Math.abs(a - pos));
  for (const i of ord) {
    const b = pic(i); if (!b.sm) continue; const o = i - pos, ei = E(i), [x, y] = P(i), [bw, bh] = box(b), k = .4 + .6 * Math.exp(-o * o * 2.3), s = mix(k, cell / bh * (b.r > 1 ? .82 : 1.06), ei), w = bw * s, h = bh * s; if (x < -w || x > W + w) continue;
    const a = swing[i] + (calm ? 0 : Math.sin(now / 1300 + i * 1.7) * .012), C = Math.cos(a) * R, S = Math.sin(a) * R, cl = mix(phone ? 13 : 17, phone ? 4 : 6, ei) * mix(clamp(k * 1.1, .5, 1), 1, ei);
    c.globalAlpha = calm ? 1 : clamp((now - b.at) / 260, 0, 1); c.setTransform(C, S, -S, C, x * R, y * R); c.drawImage(b.big && w * R > 190 ? b.big : b.sm, -w / 2, cl * .55 - b.py * h, w, h);
    c.drawImage(pin(), -cl * .32, -cl * .75, cl * .64, cl * 2.08);
  }
  c.setTransform(R, 0, 0, R, 0, 0); c.globalAlpha = 1;
  if (e > .02 && xmas) { c.globalAlpha = e; star(W / 2, top0 - rh * .62, clamp(rh * .42, 16, 34)); c.globalAlpha = 1; }
}

/* ---------- движение ---------- */
let last = 0, shown = true, held = false, drag = false, pinch = null, lastDraw = 0, slow = 0, settled = true;
function frame(now) {
  requestAnimationFrame(frame); if (!shown || document.hidden || !W || document.querySelector('dialog[open]')) { last = now; return; }
  const real = now - last, dt = Math.min(.05, real / 1000); last = now; if (dt <= 0) return;
  const moving = held || pinch || pos !== tp || z !== tz;
  if (!moving && !dirty && (calm || now - lastDraw < 14)) return;
  if (calm) { if (!held) pos = tp; if (!pinch) z = tz; pv = 0; }
  else { // пружина мелкими шагами: одинаково плавно на 60, 90 и 120 Гц
    const n = Math.ceil(dt / .004), h = dt / n;
    for (let k = 0; k < n; k++) {
      if (!held) { pv += ((tp - pos) * 92 - pv * 17.6) * h; pos += pv * h; }
      if (!pinch) { zv += ((tz - z) * 34 - zv * 11.4) * h; z += zv * h; }
      const push = z < .3 ? clamp(-pv * .05, -.3, .3) : 0;
      for (let i = 0; i < N; i++) { const t = Math.abs(i - pos) < 3 ? push : 0; if (t || swing[i] || sv[i]) { sv[i] += ((t - swing[i]) * 70 - sv[i] * 5.4) * h; swing[i] += sv[i] * h; if (Math.abs(sv[i]) < 1e-4 && Math.abs(swing[i]) < 1e-4) sv[i] = swing[i] = 0; } }
    }
    if (!held && Math.abs(tp - pos) < .0006 && Math.abs(pv) < .01) { pos = tp; pv = 0; } if (!pinch && Math.abs(tz - z) < .0008 && Math.abs(zv) < .01) { z = tz; zv = 0; }
  }
  // если устройство не успевает, чуть снижаем чёткость, а не плавность
  if (moving && real < 200) { slow = slow * .94 + (real > 21 ? .06 : 0); if (slow > .55 && quality > .5) { quality -= .25; slow = 0; needFit = true; } }
  const still = pos === tp && z === tz && !held; if (still && !settled) { warm(); forget(); if (needFit) { needFit = false; fit(true); } } settled = still;
  dirty = false; lastDraw = now; if (!drag) line.value = pos; label(); sharpen(); draw(now, dt);
}
let needFit = false;
function label() { const i = clamp(Math.round(pos), 0, N - 1), tree = tz > .5; if (i === cur && tree === was) return; cur = i; was = tree; onChange(D[i], tree, i); }
const go = i => { tp = clamp(i, 0, N - 1); for (let k = 0; k < 5; k++) { load(tp + k); load(tp - k); } dirty = true; };
const toTree = v => { tz = v ? 1 : 0; if (!drag) tp = Math.round(clamp(pos, 0, N - 1)); if (v) all(); };

/* ---------- жесты ---------- */
const pt = new Map; let g = null; const gap = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointerdown', e => { if (e.button) return; pt.set(e.pointerId, [e.offsetX, e.offsetY]); cv.setPointerCapture(e.pointerId); if (pt.size === 2) { pinch = { d: gap(), z }; held = false; g = null; tp = Math.round(clamp(pos, 0, N - 1)); all(); } else if (pt.size === 1) { g = { x: e.offsetX, y: e.offsetY, p: pos, move: 0, log: [[performance.now(), e.offsetX]] }; if (z < .5) { held = true; pv = 0; } } });
cv.addEventListener('pointermove', e => {
  if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (pinch && pt.size > 1) { z = clamp(pinch.z + (1 - gap() / pinch.d) * 1.5, 0, 1); zv = 0; tz = z > .5 ? 1 : 0; return; }
  if (!g) return; g.move = Math.max(g.move, Math.hypot(e.offsetX - g.x, e.offsetY - g.y)); if (z >= .5) return;
  const n = performance.now(); g.log.push([n, e.offsetX]); while (g.log.length > 2 && n - g.log[0][0] > 90) g.log.shift();
  let p = g.p - (e.offsetX - g.x) / step(); p = p < 0 ? p * .3 : p > N - 1 ? N - 1 + (p - N + 1) * .3 : p; pos = tp = p; const a = g.log[0]; pv = clamp(-(e.offsetX - a[1]) / step() / Math.max(16, n - a[0]) * 1000, -12, 12); for (const k of [-3, -2, 2, 3]) load(Math.round(p) + k);
});
function up(e) {
  if (!pt.delete(e.pointerId)) return; if (pinch) { if (pt.size < 2) { pinch = null; tz = z > (tz ? .7 : .3) ? 1 : 0; g = null; pt.clear(); } return; }
  held = false; if (!g) return; const s = g; g = null; if (e.type === 'pointerup' && s.move < 8) return tap(e.offsetX, e.offsetY);
  if (z < .5) { if (performance.now() - s.log.at(-1)[0] > 80) pv = 0; const from = Math.round(s.p); let to = Math.round(pos + clamp(pv * .24, -3, 3)); if (to === from && Math.abs(pos - s.p) > .14) to = from + Math.sign(pos - s.p); go(to); }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
function tap(x, y) {
  if (tz > .5) { let b = 0, d = 1e9; spots.forEach((s, i) => { const q = Math.hypot(s[0] - x, s[1] + cell * .5 - y); if (q < d) { d = q; b = i; } }); if (d < cell * .9) { pos = b; pv = 0; go(b); toTree(false); } return; }
  const i = Math.round(clamp(pos, 0, N - 1)), o = Math.round((x - W / 2) / step()); if (o && D[i + o]) go(i + o); else if (!o && y > ay) onPhotos(D[i]); else go(i);
}
let wt; cv.addEventListener('wheel', e => {
  if (e.ctrlKey) { e.preventDefault(); all(); z = clamp(z + e.deltaY * .01, 0, 1); zv = 0; tz = z > .5 ? 1 : 0; pinch = { d: 1, z }; clearTimeout(wt); wt = setTimeout(() => pinch = null, 160); }
  else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && z < .5) { e.preventDefault(); drag = true; tp = clamp(tp + e.deltaX / step() / 1.4, 0, N - 1); clearTimeout(wt); wt = setTimeout(() => { drag = false; go(Math.round(tp)); }, 130); }
}, { passive: false });
$('prev').onclick = () => go(Math.round(tp) - 1); $('next').onclick = () => go(Math.round(tp) + 1); $('far').onclick = () => toTree(tz < .5);
line.oninput = () => { drag = true; tz = 0; tp = +line.value; const i = Math.round(tp); for (let k = -2; k < 3; k++) load(i + k); }; line.onchange = () => { drag = false; go(Math.round(tp)); };
addEventListener('keydown', e => {
  if (!shown || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || scrollY > innerHeight * .6) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (d) { e.preventDefault(); toTree(false); go(Math.round(tp) + d); } else if (e.key === 'Escape') toTree(false); else if (e.key === 'Home' && e.target === line) { e.preventDefault(); go(0); } else if (e.key === 'End' && e.target === line) { e.preventDefault(); go(N - 1); }
});

/* ---------- размеры и запуск ---------- */
function fit(force) {
  hh = document.querySelector('header').offsetHeight; const w = $('show').clientWidth, h = $('show').clientHeight + hh; if (!w || !N || (!force && w === W && Math.abs(h - H) < 2)) return;
  W = w; H = h; phone = W < 900; R = Math.max(1, Math.min(phone ? 2 : 1.6, devicePixelRatio || 1) * quality); cv.width = W * R; cv.height = H * R; cv.style.top = -hh + 'px'; cv.style.height = H + 'px';
  const m = (H - hh) * .035; if (phone) { ph = Math.min((H - hh) * .7, W * .66 / .729); ay = H - ph - m - 12; } else { ph = (H - hh) * .82; ay = H - ph - m - 14; } pw = ph * .729;
  words.clear(); jobs.clear(); fir = growing = null; plant(); for (const q of pics.values()) q.big = null; dirty = true; cur = -1; label(); warm();
}
let filling = false; async function all() { if (filling) return; filling = true; let i = 0; const next = async () => { while (i < N) { await load(i++); if (held || pv) await new Promise(r => setTimeout(r, 60)); } }; await Promise.all([next(), next(), next(), next()]); filling = false; }

/* отрезок еловой гирлянды для разделов ниже */
function strip(g) { const w = g.clientWidth, h = g.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return; g.width = w * r; g.height = h * r; const x = g.getContext('2d'); x.scale(r, r); const n = Math.max(2, Math.round(w / 420)), y = s => h * .3 + Math.sin(s * n * Math.PI % Math.PI) * h * .28, s0 = w / Math.round(w / 20); for (let X = 0, k = 0; X <= w; X += s0, k++) { const a = Math.atan2(y((X + 2) / w) - y((X - 2) / w), 4); x.save(); x.translate(X, y(clamp(X / w, .001, .999))); x.rotate(clamp(a, -.5, .5)); x.drawImage(clump(k % 5), -33, -29, 66, 58); x.restore(); } for (let X = 24, k = 0; X < w; X += 52, k++) { const Y = y(X / w), col = BULBS[k % 4]; x.globalAlpha = .8; x.drawImage(glow(col), X - 30, Y - 20, 60, 60); x.globalAlpha = 1; x.drawImage(bulb(col), X - 6, Y, 12, 17); } }

return {
  calm, strip, get номер() { return cur; }, get состояние() { return { pos, z, quality, R, N }; },
  старт(list, праздник, смена, фото, first) {
    xmas = праздник; onChange = смена; onPhotos = фото; this.показать(list, Math.max(0, first), first < 0); if (first < 0) all(); if (!calm) sv[tp] = 1.6;
    const ro = new ResizeObserver(() => fit()); ro.observe($('show')); const io = new IntersectionObserver(e => { shown = e[0].isIntersecting; dirty = true; }); io.observe($('stage'));
    requestAnimationFrame(frame); setTimeout(all, 1500);
  },
  показать(list, i = 0, tree = false) { D = list; N = D.length; swing = new Float32Array(N); sv = new Float32Array(N); line.max = N - 1; tp = pos = clamp(i, 0, N - 1); pv = zv = 0; z = tz = tree ? 1 : 0; go(tp); fit(true); },
  к(i) { toTree(false); pos = clamp(pos, i - 3, i + 3); go(i); }, все: all,
};
})();
