// Real roads from OpenStreetMap: which road the car is on, its limit, and what comes next. No screen code here, so it can be tested alone.
export const TILE = .02, RANK = { motorway: 7, trunk: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 1, living_street: 1 };
const R = Math.PI / 180, M = 111320, near = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
export const key = (la, lo) => Math.floor(la / TILE) + '_' + Math.floor(lo / TILE);
export const query = k => { const [a, b] = k.split('_').map(Number), f = v => (v * TILE).toFixed(3), box = `(${f(a)},${f(b)},${f(a + 1)},${f(b + 1)})`; return `[out:json][timeout:25];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$"]${box};node["highway"~"^(speed_camera|traffic_signals)$"]${box};node["traffic_calming"]${box};node["railway"="level_crossing"]${box};node["barrier"="toll_booth"]${box};node["amenity"="fuel"]${box};);out body geom qt;`; };
export function limit(t) { const s = String(t.maxspeed || t['maxspeed:forward'] || ''), m = s.match(/^(\d{1,3})(\s*(km\/h|kmh|kph|mph))?$/i); if (!m) return 0; const v = +m[1] * (/mph/i.test(m[2] || '') ? 1.609 : 1); return v >= 10 && v <= 140 ? Math.round(v) : 0; }
/** Keeps only what is needed: about a tenth of the size. */
export function pack(j) {
  const w = [], p = []; for (const e of j.elements || []) {
    const t = e.tags || {}; if (e.type === 'way' && e.geometry) { const h = t.highway || '', link = h.endsWith('_link'), g = []; let a = 0, b = 0; for (const q of e.geometry) { if (!q) continue; const x = Math.round(q.lat * 1e6), y = Math.round(q.lon * 1e6); g.push(x - a, y - b); a = x; b = y; } if (g.length >= 4) w.push([e.id, RANK[h.replace('_link', '')] || 1, t['name:en'] || t.name || t.ref || '', limit(t), t.oneway === '-1' ? -1 : t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout' || (h === 'motorway' && t.oneway !== 'no') ? 1 : 0, link ? 1 : 0, t.junction === 'roundabout' ? 1 : 0, g]); }
    else if (e.type === 'node') { const k = t.highway === 'speed_camera' ? 'camera' : t.highway === 'traffic_signals' ? 'signal' : t.railway ? 'rail' : t.barrier ? 'toll' : t.amenity ? 'fuel' : t.traffic_calming && !/^(no|island|choker|chicane)$/.test(t.traffic_calming) ? 'bump' : ''; if (k) p.push([k, Math.round(e.lat * 1e6), Math.round(e.lon * 1e6), k === 'camera' ? limit(t) : 0, e.id]); }
  } return { v: 1, w, p };
}
export class Roads {
  constructor(o) { this.o = o; this.tiles = new Map(); this.want = []; this.busy = false; this.pauseTo = 0; this.reset(); }
  reset() { this.ways = new Map(); this.pois = new Map(); this.grid = new Map(); this.join = new Map(); this.pgrid = new Map(); }
  cell(x, y) { return Math.floor(x / 2000) + ',' + Math.floor(y / 2000); }
  // keeps the nine tiles around the car
  around(la, lo, net) {
    const a = Math.floor(la / TILE), b = Math.floor(lo / TILE), c = a + '_' + b; if (c !== this.centre) { this.centre = c; const keep = new Map(); let fresh = false; for (const d of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = (a + d[0]) + '_' + (b + d[1]); let t = this.tiles.get(k); if (!t) { t = this.read(k); if (t) fresh = true; } if (t) keep.set(k, t); } if (keep.size !== this.tiles.size) fresh = true; this.tiles = keep; if (fresh) this.build(); this.want = []; }
    if (net && !this.busy && this.o.now() > this.pauseTo && !(this.o.one && this.tiles.size)) { let best = null, bd = 1e9; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) { const k = (a + x) + '_' + (b + y), d = Math.hypot((a + x + .5) * TILE - la, (b + y + .5) * TILE - lo); if (!this.tiles.has(k) && d < bd) { bd = d; best = k; } } if (best) this.fetch(best); }
  }
  read(k) { try { const s = this.o.load(k); const j = s ? JSON.parse(s) : null; return j && j.v === 1 ? j : null; } catch (e) { return null; } }
  fetch(k) { this.busy = true; return this.o.get(query(k)).then(j => { if (j.remark && !(j.elements || []).length) throw new Error(j.remark); const t = pack(j); this.o.save(k, JSON.stringify(t)); if (this.centre) { const [a, b] = this.centre.split('_').map(Number), [x, y] = k.split('_').map(Number); if (Math.abs(a - x) < 2 && Math.abs(b - y) < 2) { this.tiles.set(k, t); this.build(); } } this.fails = 0; this.pauseTo = this.o.now() + 1500; this.busy = false; return true; }).catch(e => { this.fails = (this.fails || 0) + 1; this.pauseTo = this.o.now() + Math.min(300, 10 * 2 ** this.fails) * 1000; this.busy = false; if (this.o.note) this.o.note(String(e.message || e)); return false; }); }
  build() {
    this.reset(); for (const t of this.tiles.values()) {
      for (const w of t.w) { if (this.ways.has(w[0])) continue; const g = w[7], n = g.length / 2, x = new Int32Array(n), y = new Int32Array(n); let a = 0, b = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { x[i] = a += g[2 * i]; y[i] = b += g[2 * i + 1]; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; } this.ways.set(w[0], { id: w[0], r: w[1], n: w[2], s: w[3], o: w[4], l: w[5], c: w[6], x, y, b: [x0, x1, y0, y1] }); }
      for (const p of t.p) this.pois.set(p[4], { k: p[0], x: p[1], y: p[2], s: p[3] });
    }
    for (const w of this.ways.values()) for (let i = 0; i < w.x.length; i++) { const j = w.x[i] + ',' + w.y[i]; let l = this.join.get(j); if (!l) this.join.set(j, l = []); l.push([w, i]); if (i) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(w.x[i] - w.x[i - 1]), Math.abs(w.y[i] - w.y[i - 1])) / 1500)); let was = ''; for (let q = 0; q <= n; q++) { const c = this.cell(w.x[i - 1] + (w.x[i] - w.x[i - 1]) * q / n, w.y[i - 1] + (w.y[i] - w.y[i - 1]) * q / n); if (c === was) continue; was = c; let s = this.grid.get(c); if (!s) this.grid.set(c, s = []); s.push([w, i]); } } }
    for (const p of this.pois.values()) { const c = this.cell(p.x, p.y); let s = this.pgrid.get(c); if (!s) this.pgrid.set(c, s = []); s.push(p); } this.stamp = (this.stamp || 0) + 1;
  }
  bearing(x0, y0, x1, y1) { return (Math.atan2((y1 - y0) * Math.cos(x0 * 1e-6 * R), x1 - x0) / R + 360) % 360; }
  /** The road under the car, or null when none fits. */
  match(la, lo, brg, moving) {
    const X = la * 1e6, Y = lo * 1e6, kx = M * 1e-6, ky = kx * Math.cos(la * R), cx = Math.floor(X / 2000), cy = Math.floor(Y / 2000); let best = null, top = 1e9; const last = this.on;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [w, i] of this.grid.get((cx + a) + ',' + (cy + b)) || []) {
      const ax = (w.x[i - 1] - X) * kx, ay = (w.y[i - 1] - Y) * ky, bx = (w.x[i] - X) * kx, by = (w.y[i] - Y) * ky, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-6, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)), d = Math.hypot(ax + t * dx, ay + t * dy); if (d > 32) continue;
      const h = (Math.atan2(dy, dx) / R + 360) % 360; let dir = 1, off = near(h, brg); if (off > 90) { dir = -1; off = 180 - off; } if (!moving) off = 0; if (moving && off > 50) continue; let s = d + off * .35 + (w.l ? 3 : 0) - w.r * .4; if (w.o && w.o !== dir) s += moving ? 25 : 6; if (last && last.w.id !== w.id) s += last.w.n && last.w.n === w.n ? 1 : 6;
      if (s < top) { top = s; best = { w, i, t, dir: w.o && !moving ? w.o : dir, d }; }
    } return this.on = best;
  }
  /** Follows the road from the car on. Straight on is preferred where roads meet. */
  ahead(m, far, la) {
    const kx = M * 1e-6, ky = kx * Math.cos(la * R); let { w, i, t, dir } = m, x = w.x[i - 1] + (w.x[i] - w.x[i - 1]) * t, y = w.y[i - 1] + (w.y[i] - w.y[i - 1]) * t, n = dir > 0 ? i : i - 1, len = 0; const P = [[x, y, 0]], seen = new Set([w.id]), roads = [[0, w]], nodes = [];
    while (len < far) {
      if (n < 0 || n >= w.x.length) { // end of this way
        const e = [P[P.length - 1][0], P[P.length - 1][1]], b = P.length > 1 ? this.bearing(P[P.length - 2][0], P[P.length - 2][1], e[0], e[1]) : 0; let best = null, top = 62; for (const [v, k] of this.join.get(e[0] + ',' + e[1]) || []) for (const d of [1, -1]) { if (v === w && !v.c || seen.has(v.id + '/' + k + d) || v.o && v.o !== d) continue; const q = k + d; if (q < 0 || q >= v.x.length) continue; const s = near(this.bearing(e[0], e[1], v.x[q], v.y[q]), b) + (v.n && v.n === w.n ? 0 : 12) + (v.l && !w.l ? 14 : 0) + Math.max(0, w.r - v.r) * 3; if (s < top) { top = s; best = [v, k, d]; } }
        if (!best) break; seen.add(best[0].id + '/' + best[1] + best[2]); w = best[0]; dir = best[2]; n = best[1] + dir; roads.push([len, w]); continue;
      }
      const X = w.x[n], Y = w.y[n], d = Math.hypot((X - x) * kx, (Y - y) * ky); if (d > .5) { len += d; P.push([X, Y, len]); x = X; y = Y; } nodes.push([len, X, Y, w]); n += dir; if (P.length > 900 || nodes.length > 1500) break;
    } return { P, roads, nodes, len };
  }
  at(A, s) { const P = A.P; for (let i = 1; i < P.length; i++) if (P[i][2] >= s) { const f = (s - P[i - 1][2]) / (P[i][2] - P[i - 1][2] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; } return null; }
  /** How far the road has moved sideways after s metres, right is plus. */
  side(A, s, la) { const a = this.at(A, 0) || A.P[0], b = this.at(A, 8), c = this.at(A, s); if (!b || !c) return null; const kx = M * 1e-6, ky = kx * Math.cos(la * R), hx = (b[0] - a[0]) * kx, hy = (b[1] - a[1]) * ky, L = Math.hypot(hx, hy) || 1, dx = (c[0] - a[0]) * kx, dy = (c[1] - a[1]) * ky; return (hx * dy - hy * dx) / L; }
  /** Everything worth telling, nearest first. */
  next(A, la, kmh) {
    const out = [], kx = M * 1e-6, ky = kx * Math.cos(la * R), cells = new Set(); for (const p of A.P) { const a = Math.floor(p[0] / 2000), b = Math.floor(p[1] / 2000); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) cells.add((a + i) + ',' + (b + j)); }
    for (let s = 0; s < A.len; s += 100) { const q = this.at(A, s); if (q) cells.add(this.cell(q[0], q[1])); }
    for (const c of cells) for (const p of this.pgrid.get(c) || []) { const lim = { camera: 14, signal: 16, bump: 9, rail: 9, toll: 18, fuel: 45 }[p.k]; let bd = 1e9, bs = 0; for (let i = 1; i < A.P.length; i++) { const ax = (A.P[i - 1][0] - p.x) * kx, ay = (A.P[i - 1][1] - p.y) * ky, dx = (A.P[i][0] - A.P[i - 1][0]) * kx, dy = (A.P[i][1] - A.P[i - 1][1]) * ky, L = dx * dx + dy * dy || 1e-6, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)), d = Math.hypot(ax + t * dx, ay + t * dy); if (d < bd) { bd = d; bs = A.P[i - 1][2] + t * Math.sqrt(L); } } if (bd < lim && bs > 4) out.push({ k: p.k, m: bs, s: p.s }); }
    // sharp bends: radius over 30 m of road
    let last = -200; for (let s = 25; s + 32 < Math.min(A.len, 450); s += 8) { const a = this.at(A, s - 10), b = this.at(A, s + 6), c = this.at(A, s + 14), d = this.at(A, s + 30); if (!a || !b || !c || !d) break; const h0 = this.bearing(a[0], a[1], b[0], b[1]), h1 = this.bearing(c[0], c[1], d[0], d[1]), t = near(h0, h1); if (t > 24 && s - last > 90) { const r = 24 / (t * R), safe = Math.sqrt(2.6 * r) * 3.6; if (kmh > safe + 8) { out.push({ k: 'bend', m: s, right: ((h1 - h0 + 540) % 360) - 180 > 0, s: Math.round(safe / 5) * 5 }); last = s; } } }
    // U-turn: a short link on a divided road that leads to the other side
    let lu = -500; for (const [s, X, Y, w] of A.nodes) { if (!w.o || w.r < 3 || w.c || s < 15 || s - lu < 60) continue; for (const [v, k] of this.join.get(X + ',' + Y) || []) { if (v === w || v.x.length > 8) continue; for (const e of [0, v.x.length - 1]) { if (e === k) continue; if (v.o && (v.o > 0) !== (e > k)) continue; if (Math.hypot((v.x[e] - X) * kx, (v.y[e] - Y) * ky) > 45) continue; const f = Math.min(A.len, s + 6), h = this.at(A, Math.max(0, s - 12)), g = this.at(A, f); if (!h || !g) continue; const mine = this.bearing(h[0], h[1], g[0], g[1]); for (const [o, i] of this.join.get(v.x[e] + ',' + v.y[e]) || []) { if (o === v || !o.o || o === w) continue; const j = i + o.o, i0 = j >= 0 && j < o.x.length ? i : i - o.o, j0 = j >= 0 && j < o.x.length ? j : i; if (i0 < 0 || i0 >= o.x.length) continue; if (near(this.bearing(o.x[i0], o.y[i0], o.x[j0], o.y[j0]), mine) > 150 && s - lu >= 60) { out.push({ k: 'uturn', m: s }); lu = s; } } } } }
    for (const [s, w] of A.roads) if (s > 0 && w.s && w.s !== A.roads[0][1].s) { out.push({ k: 'limit', m: s, s: w.s }); break; }
    return out.sort((a, b) => a.m - b.m);
  }
}
/** Draws the roads around the car, the way of driving is up. */
export function drawMap(g, W, H, R0, la, lo, brg, o) {
  const k = o.scale, X = la * 1e6, Y = lo * 1e6, kx = M * 1e-6, ky = kx * Math.cos(la * R), c = Math.cos(brg * R), s = Math.sin(brg * R), cx = W / 2, cy = H * .68, reach = Math.hypot(W, H) / k / kx, C = o.dark ? { bg: '#151d29', case: '#0d131c', r: ['', '#33404f', '#3b495a', '#4a5a6e', '#5c6d83', '#75869c', '#c08a4a', '#c9764a'], t: '#dfe6ee' } : { bg: '#e9ecef', case: '#c4cad1', r: ['', '#fff', '#fff', '#fff', '#fff6d8', '#ffe9a8', '#ffcf7d', '#ffb56b'], t: '#23292f' };
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H); const px = (x, y) => { const n = (x - X) * kx * k, e = (y - Y) * ky * k; return [cx + e * c - n * s, cy - n * c - e * s]; }, vis = []; for (const w of R0.ways.values()) if (w.b[1] > X - reach && w.b[0] < X + reach && w.b[3] > Y - reach * 1.2 && w.b[2] < Y + reach * 1.2) vis.push(w); vis.sort((a, b) => a.r - b.r); g.lineCap = g.lineJoin = 'round';
  const wide = w => Math.max(1.5, (w.r >= 5 ? 11 : w.r >= 3 ? 8.5 : 6) * (w.l ? .7 : 1) * k) , run = w => { g.beginPath(); for (let i = 0; i < w.x.length; i++) { const p = px(w.x[i], w.y[i]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); };
  g.strokeStyle = C.case; for (const w of vis) { g.lineWidth = wide(w) + 2.5; run(w); } for (const w of vis) { g.strokeStyle = C.r[w.r]; g.lineWidth = wide(w); run(w); }
  if (o.path) { g.strokeStyle = '#3f8cff'; g.lineWidth = Math.max(4, 5 * k); g.beginPath(); o.path.P.forEach((q, i) => { const p = px(q[0], q[1]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }
  const col = { camera: '#e23b50', signal: '#2fae66', bump: '#e79a2e', rail: '#8c6be0', toll: '#3a7de0', fuel: '#18a0a8' }, let1 = { camera: 'C', signal: '', bump: '', rail: 'X', toll: 'T', fuel: 'F' }; for (const p of R0.pois.values()) { const q = px(p.x, p.y); if (q[0] < -10 || q[1] < -10 || q[0] > W + 10 || q[1] > H + 10 || (k < .25 && (p.k === 'bump' || p.k === 'signal'))) continue; const r = (let1[p.k] ? 9 : 5) * o.dpr; g.fillStyle = col[p.k]; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); if (let1[p.k]) { g.fillStyle = '#fff'; g.font = `700 ${11 * o.dpr}px Fig,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(let1[p.k], q[0], q[1] + 1); } }
  const used = new Set(), boxes = []; g.font = `600 ${12.5 * o.dpr}px Fig,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = vis.length - 1; i >= 0 && boxes.length < 9; i--) { const w = vis[i]; if (!w.n || used.has(w.n) || (w.r < 3 && k < .5)) continue; const q = px(w.x[w.x.length >> 1], w.y[w.y.length >> 1]), l = g.measureText(w.n).width / 2 + 6, z = 11 * o.dpr; if (q[0] < l || q[0] > W - l || q[1] < 20 * o.dpr || q[1] > H - 34 * o.dpr || Math.hypot(q[0] - cx, q[1] - cy) < 34 * o.dpr || boxes.some(b => Math.abs(b[0] - q[0]) < b[1] + l && Math.abs(b[2] - q[1]) < 2 * z)) continue; used.add(w.n); boxes.push([q[0], l, q[1]]); g.lineWidth = 4 * o.dpr; g.strokeStyle = C.bg; g.strokeText(w.n, q[0], q[1]); g.fillStyle = C.t; g.fillText(w.n, q[0], q[1]); }
  const z = 15 * o.dpr; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, z * 1.25, 0, 7); g.fill(); g.fillStyle = '#a3122e'; g.beginPath(); g.moveTo(cx, cy - z); g.lineTo(cx + z * .72, cy + z * .75); g.lineTo(cx, cy + z * .38); g.lineTo(cx - z * .72, cy + z * .75); g.fill();
}
