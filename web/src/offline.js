// The map for driving without internet: asks once, loads the area around you in the background, keeps it, and renews it by itself.
import { TILE, blockQuery, split } from './roads.js';
const DAY = 864e5, SIZE = { city: 3, near: 1 }, SIDE = { city: 3, near: 2 };
/** Blocks of n by n tiles around a place, nearest first. */
export function blocks(la, lo, k, n = 2) { const a = n === 2 ? Math.floor(la / TILE / 2) * 2 : Math.floor(la / TILE) - 1, b = n === 2 ? Math.floor(lo / TILE / 2) * 2 : Math.floor(lo / TILE) - 1, D = []; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) D.push([x, y]); const o = []; for (let x = -k; x <= k; x++) for (let y = -k; y <= k; y++) o.push([x, y]); return o.sort((p, q) => Math.max(Math.abs(p[0]), Math.abs(p[1])) - Math.max(Math.abs(q[0]), Math.abs(q[1])) || p[0] - q[0] || p[1] - q[1]).map(([x, y]) => D.map(d => (a + n * x + d[0]) + '_' + (b + n * y + d[1]))); }
export default function offline(o) {
  const { S, roads, now, net, save } = o; const list = j => blocks(j.la, j.lo, SIZE[j.size] || 1, SIDE[j.size] || 2); let running = false, wait = 0, fails = 0, note = '';
  const job = () => S.off && S.off.on ? S.off : null, due = () => S.off && !S.off.on && S.off.at && S.offEvery && now() - S.off.at > S.offEvery * DAY;
  function start(la, lo, size) { S.off = { la: +la.toFixed(3), lo: +lo.toFixed(3), size, i: 0, on: 1, at: 0, b: 3 }; fails = wait = 0; save(); step(); }
  function renew() { if (!S.off) return; S.off = { ...S.off, i: 0, on: 1, b: 3 }; fails = wait = 0; save(); step(); }
  function stop() { if (!S.off) return; if (S.off.at) S.off = { ...S.off, on: 0, i: 0 }; else S.off = null; save(); }
  // one block at a time, with a pause between them: the map server is free and shared by everyone
  function step() {
    if (due()) return renew(); const j = job(); if (!j || running || !net() || now() < wait) return; if (j.b !== 3) { S.off = { ...j, i: 0, b: 3 }; save(); return step(); } const all = list(j); if (j.i >= all.length) return done(); const keys = all[j.i];
    // the first time, what is already on the panel is not loaded again
    if (!j.at && keys.every(k => { const t = roads.read(k); return t && t.v >= 2; })) { S.off = { ...j, i: j.i + 1 }; wait = 0; if (S.off.i >= all.length) done(); else setTimeout(step, 20); return; }
    running = true; o.get(blockQuery(keys)).then(async r => {
      if (r.remark && /error|timed out|out of memory/i.test(r.remark)) throw new Error(r.remark); const t = split(r, keys); for (const k of keys) { await new Promise(f => setTimeout(f, 0)); const was = t[k].w.length ? null : roads.read(k); if (!(was && was.w.length)) roads.put(k, t[k]); } // an empty answer never wipes roads that were there
      fails = 0; note = ''; wait = now() + 700; if (S.off && S.off.on) { S.off = { ...S.off, i: S.off.i + 1 }; save(); if (S.off.i >= all.length) done(); }
    }).catch(e => { fails++; note = 'The map server is busy. It tries again by itself.'; wait = now() + Math.min(300, 4 * 2 ** fails) * 1000; if (o.note) o.note(String(e.message || e)); }).then(() => { running = false; if (o.changed) o.changed(); });
  }
  function done() { const first = !S.off.at; S.off = { ...S.off, on: 0, i: 0, at: now() }; save(); if (o.done) o.done(first); }
  const total = () => S.off ? list(S.off).length : 0;
  return { start, renew, stop, step, due, total, ask: () => !S.off && !S.offAsked && net(), working: () => !!job(), percent: () => job() ? Math.floor(S.off.i / total() * 100) : 100, note: () => !net() && job() ? 'Waiting for internet.' : note };
}
