// Where the car is and where it looks, without jumps. Two parts:
// 1. which road it is on: several possible roads are followed at once, each keeps a cost, and only connected roads are cheap to change to
// 2. what the screen shows: on a road the car runs on the line of that road, like a train. Only where the map has no road it follows the GPS itself.
const R = Math.PI / 180, M = 111320, diff = (a, b) => ((a - b + 540) % 360) - 180, lim = (x, a, b) => Math.max(a, Math.min(b, x)), OFF = 'off';
export class Track {
  constructor(roads) { this.r = roads; this.reset(); }
  reset() { this.H = []; this.m = null; this.A = null; this.p = null; this.f = null; this.k = 0; this.back = false; this.backM = 0; this.stood = true; this.o = null; this.rail = this.road = this.was = null; this.s = 0; this.left = [0, 0]; }
  xy(x, y) { return [(x - this.o[0]) * M * 1e-6, (y - this.o[1]) * M * 1e-6 * this.c]; }
  ll(p) { return [this.o[0] + p[0] / (M * 1e-6), this.o[1] + p[1] / (M * 1e-6 * this.c)]; }
  base(la, lo) { const was = this.o && this.p ? this.ll(this.p) : null; this.o = [la * 1e6, lo * 1e6]; this.c = Math.cos(la * R); if (was) { const q = this.xy(was[0], was[1]); this.p[0] = q[0]; this.p[1] = q[1]; } }
  /** The best place on every road near p. */
  near(p, brg, v, acc) {
    const r = this.r, q = this.ll(p), kx = M * 1e-6, ky = kx * this.c, cx = Math.floor(q[0] / 2000), cy = Math.floor(q[1] / 2000), far = lim(acc * 3 + 25, 40, 65), sg = lim(acc * 1.1, 8, 18), best = new Map();
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [w, i] of r.grid.get((cx + a) + ',' + (cy + b)) || []) {
      const ax = (w.x[i - 1] - q[0]) * kx, ay = (w.y[i - 1] - q[1]) * ky, dx = (w.x[i] - w.x[i - 1]) * kx, dy = (w.y[i] - w.y[i - 1]) * ky, L = dx * dx + dy * dy || 1e-6, t = lim(-(ax * dx + ay * dy) / L, 0, 1), d = Math.hypot(ax + t * dx, ay + t * dy); if (d > far) continue;
      const h = (Math.atan2(dy, dx) / R + 360) % 360, fast = brg !== null && v > 1.4; let off = fast ? Math.abs(diff(h, brg)) : 0, dir = 1; if (off > 90) { off = 180 - off; dir = -1; } if (!fast) dir = w.o || (this.m && this.m.w === w ? this.m.dir : brg !== null && Math.abs(diff(h, brg)) > 90 ? -1 : 1);
      const e = Math.max(0, d - (w.r >= 5 ? 4 : 2)) / sg; let c = .5 * e * e + Math.min(9, .5 * (off / 24) ** 2) * lim((v - 1) / 3, 0, 1) + (w.o && w.o !== dir ? 3 : 0) + (w.l ? .5 : 0) - w.r * .10;
      const k = w.id + '/' + dir, o = best.get(k); if (!o || c < o.e) best.set(k, { k, w, i, t, dir, d, off, e: c });
    } return [...best.values()].sort((a, b) => a.e - b.e).slice(0, 10);
  }
  /** Roads that can be reached from a place within so many metres. */
  reach(h, most) {
    const kx = M * 1e-6, ky = kx * this.c, out = new Map([[h.w.id, 0]]), seen = new Set(), x = h.w.x[h.i - 1] + (h.w.x[h.i] - h.w.x[h.i - 1]) * h.t, y = h.w.y[h.i - 1] + (h.w.y[h.i] - h.w.y[h.i - 1]) * h.t, Q = [];
    const walk = (w, n, s, len, px, py) => { for (; n >= 0 && n < w.x.length; n += s) { len += Math.hypot((w.x[n] - px) * kx, (w.y[n] - py) * ky); if (len > most) return; px = w.x[n]; py = w.y[n]; const k = px + ',' + py; if (seen.has(k)) continue; seen.add(k); Q.push([len, k, px, py]); } }; walk(h.w, h.i, 1, 0, x, y); walk(h.w, h.i - 1, -1, 0, x, y);
    for (let g = 0; Q.length && g < 60; g++) { Q.sort((a, b) => a[0] - b[0]); const [len, k, px, py] = Q.shift(); for (const [w, i] of this.r.join.get(k) || []) { if (!out.has(w.id) || out.get(w.id) > len) out.set(w.id, len); walk(w, i + 1, 1, len, px, py); walk(w, i - 1, -1, len, px, py); } } return out;
  }
  /** One GPS fix: place, course, speed m/s, accuracy m, time ms. rev: the reverse gear is known to be on (or off), else undefined. */
  fix(o, rev) {
    if (!this.o || Math.hypot(...this.xy(o.lat * 1e6, o.lon * 1e6)) > 15000) this.base(o.lat, o.lon);
    const p = this.xy(o.lat * 1e6, o.lon * 1e6), v = o.v, acc = o.acc || 8, was = this.f, gone = was ? Math.hypot(p[0] - was.p[0], p[1] - was.p[1]) : 0, gap = was ? (o.at - was.at) / 1000 : 0; if (was && gap <= .05) return;
    // course: from the receiver when it rolls, else the last one
    let b = v > .9 ? o.b : was ? was.b : null; if (b === null && this.p) b = this.p[2];
    if (v < .6) { this.stood = true; } else if (this.p && v > .9) { const turned = Math.abs(diff(o.b, this.p[2])); if (rev === true || !this.back && this.stood && turned > 120 && v < 4 && rev !== false && this.known) { if (!this.back) this.backM = 0; this.back = true; } if (this.back) { this.backM += v * Math.min(2, gap); if (rev === false || turned < 60 || v > 4.5 || rev !== true && this.backM > 45) this.back = false; } if (v > 2.5) this.stood = false; } if (v > 1.5) this.known = true;
    if (this.back && b !== null) b = (b + 180) % 360; this.f = { p, b: b === null ? 0 : b, v, at: o.at, acc, turn: was && gap < 3 && v > 2 && was.v > 2 ? lim(diff(b, was.b) / gap, -45, 45) : 0 };
    if (gap > 12 || gone > 250) this.H = [];
    if (v > .6 || !this.H.length) this.choose(p, b, v, acc, gone);
    // the way ahead starts where the car is on its road
    const m = this.m; this.A = m && !this.back ? this.r.ahead(m, 900, o.lat) : null; if (this.A && this.A.len < 3) this.A = null;
    if (!this.p) { this.p = [p[0], p[1], b === null ? 0 : b]; this.k = m ? 1 : 0; }
    this.lay(o.lat, v);
  }
  choose(p, b, v, acc, gone) {
    const C = this.near(p, b, v, acc), N = [], old = this.H; let low = 1e9; const R0 = old.map(h => h.w ? this.reach(h, gone * 1.5 + 30) : null);
    for (const c of C) { let best = 1e9; if (!old.length) best = 0; old.forEach((h, j) => { let t; if (!h.w) t = 1.0; else if (h.w === c.w) t = h.dir === c.dir ? 0 : 2.5; else { const l = R0[j].get(c.w.id); t = l === undefined ? 5 : h.w.n && h.w.n === c.w.n ? .1 : .7; } best = Math.min(best, h.c * .82 + t); }); N.push({ ...c, c: best + c.e }); }
    { let best = old.length ? 1e9 : .5; for (const h of old) best = Math.min(best, h.c * .82 + (h.w ? 1.6 + v * .15 : 0)); N.push({ k: OFF, w: null, c: best + lim(1 + v * .45, 1.5, 7) }); }
    for (const n of N) low = Math.min(low, n.c); for (const n of N) n.c -= low; N.sort((a, b) => a.c - b.c); this.H = N.filter(n => n.c < 12).slice(0, 8); const top = this.H[0], cur = this.m && this.H.find(h => h.w === this.m.w && h.dir === this.m.dir) || !this.m && this.H.find(h => !h.w);
    // stay on the road unless another one is clearly better
    const pick = cur && cur !== top && cur.c < 1.4 ? cur : top; this.m = pick.w ? pick : null;
  }
  /** The rail: the line of the road from 70 m behind the fix to far ahead of it, in metres of this map. Behind a corner it runs back along the road the car came from. */
  lay(lat, v) {
    const m = this.m, P = this.p; if (!m) { if (this.rail) { this.rail = null; } this.was = null; return; } const r = this.r, F = r.ahead(m, 160, lat), xy = q => this.xy(q[0], q[1]); let B = r.ahead({ ...m, dir: -m.dir }, 70, lat).P;
    if (this.road && this.road.w !== m.w) this.was = this.road; this.road = { w: m.w, dir: m.dir }; const o = this.was; let turned = false; if (o) for (let i = 0; i < B.length && !turned; i++) for (const [w, k] of r.join.get(B[i][0] + ',' + B[i][1]) || []) if (w === o.w) { const d = -o.dir, n = k + d; if (n < 0 || n >= w.x.length) continue; const back = r.ahead({ w, i: d > 0 ? k + 1 : k, t: d > 0 ? 0 : 1, dir: d }, 70, lat).P; B = [...B.slice(0, i + 1), ...back.slice(1).map(q => [q[0], q[1], q[2] + B[i][2]])]; turned = true; break; }
    const L = []; for (let i = B.length - 1; i > 0; i--) L.push([...xy(B[i]), -B[i][2]]); for (const q of F.P) L.push([...xy(q), q[2]]); if (L.length < 2) { this.rail = null; return; } this.rail = L;
    // where the shown car is on the new rail; what is left over fades away while it rolls
    let best = 1e9, at = 0, px = L[0][0], py = L[0][1]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1e-9, t = lim(((P[0] - a[0]) * dx + (P[1] - a[1]) * dy) / l, 0, 1), x = a[0] + t * dx, y = a[1] + t * dy, s = a[2] + t * (b[2] - a[2]), d = Math.hypot(P[0] - x, P[1] - y) + Math.abs(s) * .04 + Math.abs(diff(Math.atan2(dy, dx) / R, P[2])) * .02; if (d < best) { best = d; at = s; px = x; py = y; } }
    if (Math.hypot(P[0] - px, P[1] - py) > 80) { at = 0; const q = this.on(0); P[0] = px = q[0]; P[1] = py = q[1]; P[2] = q[2]; } this.s = at; this.left = [P[0] - px, P[1] - py];
  }
  /** Place and direction on the rail. */
  on(s) { const L = this.rail; if (!L) return null; const n = L.length, at = z => { z = lim(z, L[0][2], L[n - 1][2]); let i = 1; while (i < n - 1 && L[i][2] < z) i++; const a = L[i - 1], b = L[i], t = (z - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, p = at(s), e = lim(s, L[0][2] + 1.5, L[n - 1][2] - 3), a = at(e - 1.5), b = at(e + 3); return [p[0], p[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) / R + 360) % 360]; }
  /** A moment later: dt seconds, now ms, v the speed on the dial in m/s. Returns { la, lo, b, on } with on 0..1: how surely it is on a road. */
  step(dt, now, v) {
    // by the clock, in small steps: a slow screen must not leave the car behind
    const real = this.t ? (now - this.t) / 1000 : dt; this.t = now; if (real > 0 && real < 1.5) dt = real; const n = Math.max(1, Math.ceil(dt / .06)); let o = null; for (let i = n - 1; i >= 0; i--) o = this.move(dt / n, now - i * dt / n * 1000, v); return o;
  }
  move(dt, now, v) {
    const f = this.f, P = this.p; if (!f || !P) return null; const age = lim((now - f.at) / 1000, 0, 2.5), go = v * age, dir = this.back ? -1 : 1; this.k += lim((this.rail ? 1 : 0) - this.k, -dt / .8, dt / .8);
    if (this.rail) {
      // on a road the car runs on its line. GPS only says how far along it is
      const L = this.rail; if (v > .35) this.s += (dir * v + lim((dir * go - this.s) * .9, -.55 * v - .3, .6 * v + .8)) * dt; this.s = lim(this.s, L[0][2], L[L.length - 1][2]); const q = this.on(this.s), e = this.left, d = Math.hypot(e[0], e[1]), cut = d ? Math.min(d, Math.min(Math.max(d / .5, 1), v > .35 ? 2.5 + .7 * v : 1.5) * dt) / d : 0; e[0] -= e[0] * cut; e[1] -= e[1] * cut; P[0] = q[0] + e[0]; P[1] = q[1] + e[1]; P[2] = (P[2] + lim(diff(q[2], P[2]) / .3, -110, 110) * dt + 360) % 360;
    } else {
      // away from all roads it rolls and steers after the GPS
      const turn = f.turn * Math.min(age, 1), h = f.b + turn * .6, ex = f.p[0] + dir * go * Math.cos(h * R) - P[0], ey = f.p[1] + dir * go * Math.sin(h * R) - P[1]; if (Math.hypot(ex, ey) > 90) { P[0] += ex; P[1] += ey; P[2] = f.b; } else if (v > .35) { const c = Math.cos(P[2] * R), n = Math.sin(P[2] * R), al = ex * c + ey * n, la = -ex * n + ey * c, most = lim(v / 5.2 / R, 10, 75); P[2] = (P[2] + lim(diff(f.b + turn, P[2]) / .42, -most, most) * dt + 360) % 360; const fw = dir * v + lim(al * .9, -.45 * v - .4, .5 * v + .8), sw = lim(la * .85, -.32 * v - .3, .32 * v + .3), c2 = Math.cos(P[2] * R), n2 = Math.sin(P[2] * R); P[0] += (fw * c2 - sw * n2) * dt; P[1] += (fw * n2 + sw * c2) * dt; }
    }
    const l = this.ll(P); return this.out = { la: l[0] / 1e6, lo: l[1] / 1e6, b: P[2], on: this.k };
  }
}
