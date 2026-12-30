// The map for driving without internet: asks once, loads the area around you in the background, keeps it, and renews it by itself.
import { TILE, blockQuery, split } from './roads.js';
const DAY = 864e5, SIZE = { city: 7, near: 1 };
/** Blocks of four tiles around a place, nearest first. */
export function blocks(la, lo, k) { const a = Math.floor(la / TILE / 2) * 2, b = Math.floor(lo / TILE / 2) * 2, o = []; for (let x = -k; x <= k; x++) for (let y = -k; y <= k; y++) o.push([x, y]); return o.sort((p, q) => Math.max(Math.abs(p[0]), Math.abs(p[1])) - Math.max(Math.abs(q[0]), Math.abs(q[1])) || p[0] - q[0] || p[1] - q[1]).map(([x, y]) => [[0, 0], [0, 1], [1, 0], [1, 1]].map(d => (a + 2 * x + d[0]) + '_' + (b + 2 * y + d[1]))); }
export default function offline(o) {
  const { S, roads, now, net, save } = o; let running = false, wait = 0, fails = 0, note = '';
  const job = () => S.off && S.off.on ? S.off : null, due = () => S.off && !S.off.on && S.off.at && S.offEvery && now() - S.off.at > S.offEvery * DAY;
  function start(la, lo, size) { S.off = { la: +la.toFixed(3), lo: +lo.toFixed(3), size, i: 0, on: 1, at: 0 }; fails = wait = 0; save(); step(); }
  function renew() { if (!S.off) return; S.off = { ...S.off, i: 0, on: 1 }; fails = wait = 0; save(); step(); }
  function stop() { if (!S.off) return; if (S.off.at) S.off = { ...S.off, on: 0, i: 0 }; else S.off = null; save(); }
  // one block at a time, with a pause between them: the map server is free and shared by everyone
  function step() {
    if (due()) return renew(); const j = job(); if (!j || running || !net() || roads.busy || now() < wait) return; const all = blocks(j.la, j.lo, SIZE[j.size] || 1); if (j.i >= all.length) return done(); const keys = all[j.i];
    // the first time, what is already on the panel is not loaded again
    if (!j.at && keys.every(k => { const t = roads.read(k); return t && t.v === 2; })) { S.off = { ...j, i: j.i + 1 }; wait = 0; if (S.off.i >= all.length) done(); else setTimeout(step, 20); return; }
    running = true; roads.busy = true; o.get(blockQuery(keys)).then(r => {
      if (r.remark && /error|timed out|out of memory/i.test(r.remark)) throw new Error(r.remark); const t = split(r, keys); for (const k of keys) { const was = t[k].w.length ? null : roads.read(k); if (!(was && was.w.length)) roads.put(k, t[k]); } // an empty answer never wipes roads that were there
      fails = 0; note = ''; wait = now() + 2500; if (S.off && S.off.on) { S.off = { ...S.off, i: S.off.i + 1 }; save(); if (S.off.i >= all.length) done(); }
    }).catch(e => { fails++; note = 'The map server is busy. It tries again by itself.'; wait = now() + Math.min(600, 10 * 2 ** fails) * 1000; if (o.note) o.note(String(e.message || e)); }).then(() => { running = false; roads.busy = false; if (o.changed) o.changed(); });
  }
  function done() { const first = !S.off.at; S.off = { ...S.off, on: 0, i: 0, at: now() }; save(); if (o.done) o.done(first); }
  const total = () => S.off ? blocks(S.off.la, S.off.lo, SIZE[S.off.size] || 1).length : 0;
  return { start, renew, stop, step, due, total, ask: () => !S.off && !S.offAsked && net(), working: () => !!job(), percent: () => job() ? Math.floor(S.off.i / total() * 100) : 100, note: () => !net() && job() ? 'Waiting for internet.' : note };
}
