import { World } from './world.js';
import { times, qibla } from './prayer.js';
const $ = i => document.getElementById(i), N = window.App, q = new URLSearchParams(location.search), demo = !N;
const call = (f, ...a) => { try { return N && N[f] ? N[f](...a) : ''; } catch (e) { return ''; } };
const log = (k, o) => call('log', k, typeof o === 'string' ? o : JSON.stringify(o));
window.onerror = (m, s, l, c, e) => { log('js_error', `${m} @${l}:${c} ${e && e.stack ? e.stack.slice(0, 600) : ''}`); };
const S = Object.assign({ theme: 'city', auto: 0, limit: 60, sound: 1, margin: 0, gfx: 'auto', q: 1, weather: 1, photo: 0, car: 'real', boot: 1, places: 0, pins: {} }, JSON.parse(call('prefs') || localStorage.getItem('hr') || '{}'));
for (const k of ['theme']) if (q.get(k)) S[k] = q.get(k); if (q.get('car')) S.car = q.get('car'); if (demo && q.get('full')) S.gfx = 'full';
const save = () => { const j = JSON.stringify(S); call('savePrefs', j); if (demo) try { localStorage.setItem('hr', j); } catch (e) { } };
const I = {
  car: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2M18 16v2', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', music: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0', phone: 'M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z', radio: 'M4 9h16v11H4zM4 9l12-5M8 14.500a2 2 0 1 0 .01 0M14 13h3M14 16h3', apps: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', theme: 'M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.400.3-2.800 1.800-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM7.500 12h.01M10 7.500h.01M15 7.500h.01', set: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.800v4.400M8 14.800v4.400', log: 'M5 3h10l4 4v14H5zM9 11h6M9 15h6', flag: 'M5 21V4h13l-3 4 3 4H5', x: 'M6 6l12 12M18 6L6 18', list: 'M4 6h11M4 11h11M4 16h7M17 18V9l4-1M17 18a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0', shuffle: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3', find: 'M20 11a8 8 0 1 0-2.300 6.200M20 5v6h-6', play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', prev: 'M19 4v16L8 12zM5 4h2.500v16H5z', next: 'M5 4v16l11-8zM16.500 4H19v16h-2.500z'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`, esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const THEMES = [['city', 'Night City', 'Full-screen city street at night'], ['studio', 'Studio', 'Your car up close. Tap it for the other side'], ['dusk', 'Dusk Drive', 'Open road at sunset'], ['clear', 'Clear Road', 'Bright and simple for daytime']];
let world = null, last = 0, spin = 0, spinV = 0, dirty = 3, gps = null, disp = 0, acc = 0, turn = 0, turnT = 0, brake = 0, shown = '', music = {}, frames = 0, fSince = 0, worst = 0, lowT = 0, cap = 0, wx = null;
const moving = () => disp * 3.6 > 10;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 3200); }
function fit() { const h = innerHeight, w = innerWidth; document.documentElement.style.fontSize = Math.min(h / 45, w / 74) + 'px'; if (world) { const c = $('c'); const g = S.gfx === 'light' ? .6 : S.gfx === 'full' ? 1 : S.q; world.size(c.clientWidth, c.clientHeight, Math.min(1, 1280 / c.clientWidth) * g); } dirty = 3; }
const SHIFT = { city: [0, .045], dusk: [0, .055], clear: [0, .05], studio: [0, .085] };
function look() {
  let t = S.theme; if (S.auto && gps && gps.lat) { const p = times(new Date(), gps.lat, gps.lon), n = Date.now(); t = n > p.sunrise && n < p.maghrib - 18e5 ? 'clear' : n >= p.maghrib - 18e5 && n < p.maghrib + 18e5 ? 'dusk' : 'city'; }
  document.body.dataset.theme = t; $('still').src = `still-${t}.jpg`; if (world && world.mode !== t) { world.look(t); if (t === 'studio') { spin = -2.2; spinV = 2.6; } } dirty = 3;
}
// ---- drawing loop. Nothing is drawn while the car stands still, which keeps the panel cool.
function loop(now) {
  requestAnimationFrame(loop); let dt = (now - last) / 1000; if (cap && dt < cap) return; last = now; if (dt > .5) dt = .05;
  const age = gps ? (Date.now() - gps.at) / 1000 : 99; let target = 0;
  if (gps && age < 5) target = Math.max(0, gps.v + acc * Math.min(age + .25, 1.1) * (gps.v > 1 ? 1 : 0));
  const old = disp; disp += (target - disp) * (1 - Math.exp(-dt * 6)); if (disp < .15 && target < .1) disp = 0;
  turn += (turnT - turn) * Math.min(1, dt * 2); if (age > 3) turnT = 0; const b = acc < -.9 && disp > .5 || disp === 0 && gps && age < 5 ? 1 : 0; if (Math.abs(b - brake) > .01) dirty = Math.max(dirty, 1); brake += (b - brake) * Math.min(1, dt * 7);
  const txt = gps && age < 5 ? String(Math.round(disp * 3.6 + (disp * 3.6 > 5 ? S.margin : 0))) : '--'; if (txt !== shown) { shown = txt; $('speed').textContent = txt; const o = S.limit && +txt > S.limit; document.body.classList.toggle('over', !!o); if (world) world.u.limitHot.value = o ? 1 : 0; dirty = Math.max(dirty, 1); }
  if (spinV) { spin += spinV * dt; spinV *= Math.exp(-dt * 1.55); if (Math.abs(spinV) < .02) spinV = 0; dirty = Math.max(dirty, 1); }
  if (!world || !$('sheet').hidden || document.hidden) { frames = 0; fSince = now; return; }
  const run = disp > .1 || Math.abs(turn - world.bendT) > .02 || Math.abs(b - brake) > .02; if (!run && dirty <= 0) { fSince = now; frames = 0; worst = 0; return; }
  dirty--; world.draw(disp, turn, brake, dt, spin + (document.body.dataset.theme === 'studio' ? .12 : 0), SHIFT[world.mode]);
  frames++; if (frames > 1) worst = Math.max(worst, dt * 1000); const el = now - fSince;
  if (el > 5000 && disp > .1) {
    const fps = frames * 1000 / el; log('fps', { fps: +fps.toFixed(1), worst_ms: Math.round(worst), q: S.gfx === 'auto' ? S.q : S.gfx, theme: world.mode, kmh: Math.round(disp * 3.6) });
    if (S.gfx === 'auto' && fps < 26 && S.q > .5) { if (++lowT > 1) { S.q = S.q > .8 ? .75 : .5; lowT = 0; save(); fit(); log('gfx', 'quality lowered to ' + S.q); } } else lowT = 0;
    frames = 0; fSince = now; worst = 0;
  }
}
// ---- called by the app
window.HR = {
  gps(o) {
    const p = gps; o.at = Date.now() - (o.age || 0); if (o.v < .7) o.v = 0; gps = o;
    if (p) { const d = (o.at - p.at) / 1000; if (d > .05 && d < 4) { acc += (Math.max(-6, Math.min(5, (o.v - p.v) / d)) - acc) * .55; if (o.v > 4 && p.v > 4) { let r = ((o.b - p.b + 540) % 360) - 180; turnT = Math.max(-1, Math.min(1, r / d / 11)); } else turnT = 0; } else acc = 0; }
    $('gdot').className = o.rec ? 'rec' : 'ok'; $('gtx').textContent = o.rec ? 'Recording this trip' : 'GPS ready';
    if (o.km > .05) { $('tk').textContent = o.km.toFixed(1) + ' km'; $('ts').textContent = `${o.min} min  ·  avg ${Math.round(o.avg)}  ·  top ${Math.round(o.top)}`; }
    if (!p) { tick(); look(); weather(); } else if (!wx) weather();
  },
  lost() { $('gdot').className = ''; $('gtx').textContent = 'Looking for GPS'; },
  media(o) { music = o || {}; $('mt').textContent = music.title || 'No music playing'; $('ma').textContent = music.title ? music.artist || music.app || '' : 'Tap to choose a song'; const a = $('art'); a.style.backgroundImage = music.art ? `url(data:image/jpeg;base64,${music.art})` : ''; a.innerHTML = music.art ? '' : ic('music'); $('media').querySelector('[data-m=play]').innerHTML = ic(music.playing ? 'pause' : 'play'); mAt = performance.now(); if (!$('songs').hidden) mark(); progress(); },
  photo(b64) { if (!world) return; if (!b64) { S.photo = 0; world.setPhoto(null); dirty = 3; return; } const i = new Image(); i.onload = () => { world.setPhoto(i); if (!starting) S.car = 'own'; S.photo = 1; world.setReal(S.car === 'real'); save(); dirty = 3; if (!$('sheet').hidden) showSettings(); }; i.src = 'data:image/png;base64,' + b64; },
  songs(n, s) { finding = s; if (!$('songs').hidden) loadSongs(); },
  toast, back() { if (!$('songs').hidden) { $('songs').hidden = true; return true; } if ($('sheet').hidden) return false; shut(); return true; }
};
// ---- clock, prayer, weather
function tick() {
  const d = new Date(); $('clock').textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ ?[AP]M/, ''); const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); $('sub').textContent = wx ? `${wx.t}°  ${wx.w}` : day;
  if (gps && gps.lat) { const l = plist(d), n = l.find(x => x[1] > d); const p = n || plist(new Date(+d + 864e5))[0]; $('pn').textContent = `${p[0]}  ${hm(p[1])}`; const m = Math.round((p[1] - d) / 6e4); $('pt').textContent = m >= 60 ? `in ${Math.floor(m / 60)} h ${m % 60} min` : `in ${m} min`; }
}
const hm = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
const plist = d => { const p = times(d, gps.lat, gps.lon); return [['Fajr', p.fajr], ['Dhuhr', p.dhuhr], ['Asr', p.asr], ['Maghrib', p.maghrib], ['Isha', p.isha]]; };
const WC = c => c < 1 ? 'Clear' : c < 3 ? 'Some clouds' : c < 4 ? 'Cloudy' : c < 50 ? 'Fog' : c < 68 ? 'Rain' : c < 78 ? 'Snow' : c < 83 ? 'Showers' : c < 95 ? 'Snow' : 'Storm';
let wAt = 0; function weather() { if (!S.weather || !gps || !gps.lat || Date.now() - wAt < (wx ? 18e5 : 12e4) || demo) return; wAt = Date.now(); fetch(`https://api.open-meteo.com/v1/forecast?latitude=${gps.lat.toFixed(1)}&longitude=${gps.lon.toFixed(1)}&current=temperature_2m,weather_code`).then(r => r.json()).then(j => { wx = { t: Math.round(j.current.temperature_2m), w: WC(j.current.weather_code) }; tick(); }).catch(() => { }); }
// ---- dock and sheets
const DOCK = [['car', 'Car'], ['map', 'Map', 'pin'], ['music', 'Music', 'pin'], ['phone', 'Phone', 'pin'], ['radio', 'Radio', 'pin'], ['apps', 'Apps'], ['theme', 'Themes'], ['set', 'Settings']];
function dock() { $('dock').innerHTML = DOCK.map(d => `<button data-d="${d[0]}">${ic(d[0])}<span>${d[1]}</span></button>`).join(''); }
function open(t, html) { $('songs').hidden = true; $('sh').textContent = t; $('sb').innerHTML = html; $('sb').scrollTop = 0; $('sheet').hidden = false; }
function shut() { $('sheet').hidden = true; dirty = 3; }
const locked = () => { if (moving()) { toast('Stop the car first to change this.'); return true; } return false; };
let starting = true, appList = null; function apps() { if (!appList) appList = demo ? ['Maps', 'YouTube Music', 'Phone', 'Radio', 'Spotify', 'Chrome', 'Files', 'Camera', 'Settings', 'Bluetooth', 'Equaliser', 'Play Store'].map((n, i) => ({ n, p: 'demo.' + i })) : JSON.parse(call('apps') || '[]'); return appList; }
function showApps(pin) { open(pin ? `Choose the app for ${DOCK.find(d => d[0] === pin)[1]}` : 'Apps', `<div class="grid">${apps().map(a => `<button class="app" data-app="${esc(a.p)}" data-pin="${pin || ''}"><img alt="" src="${demo ? blank(a.n) : 'data:image/png;base64,' + call('icon', a.p)}"><span>${esc(a.n)}</span></button>`).join('')}</div>`); }
const blank = n => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#5a5f7a"/><text x="24" y="32" font-family="sans-serif" font-size="22" text-anchor="middle" fill="#fff">${n[0]}</text></svg>`);
const pick = (k, o) => `<div class="pick">${o.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${String(S[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`, onoff = k => pick(k, [[1, 'On'], [0, 'Off']]);
const row = (t, s, r) => `<div class="row"><div><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div>${r}</div>`, go = (a, t, c) => `<button class="go ${c || ''}" data-a="${a}">${t}</button>`;
function showThemes() { open('Themes', row('Change by itself', 'Clear Road by day, Dusk Drive at sunset, Night City at night', onoff('auto')) + `<div class="themes">${THEMES.map(t => `<button data-t="${t[0]}" class="${!S.auto && S.theme === t[0] ? 'on' : ''}"><img alt="" src="still-${t[0]}.jpg"><b>${t[1]}</b><span>${t[2]}</span></button>`).join('')}</div>`); }
function showLimit() { open('Your speed limit', `<p class="note">HamRaah does not know the legal limit of the road. Choose your own. You see red and hear two soft tones when you go above it.</p><div class="grid">${[0, 40, 50, 60, 70, 80, 90, 100, 110, 120].map(v => `<button class="go ${S.limit === v ? '' : 'soft'}" style="margin:0" data-k="limit" data-v="${v}">${v || 'Off'}</button>`).join('')}</div>`); }
function showSettings() {
  open('Settings', row('Speed alert sound', 'Two soft tones above your limit', onoff('sound')) + row('Match my speedometer', 'GPS shows the true speed. Car dials read a little higher', pick('margin', [[0, '+0'], [2, '+2'], [4, '+4'], [6, '+6']])) + row('Graphics', 'Automatic lowers the detail when your panel is slow', pick('gfx', [['auto', 'Automatic'], ['light', 'Light'], ['full', 'Full']]))
    + row('Car picture', 'Real photo, or a 3D model that you can turn', pick('car', [['real', 'Real Raize'], ['3d', '3D model']].concat(S.photo ? [['own', 'My photo']] : []))) + row('Add my own photo', 'A cut-out photo from straight behind (PNG, no background)', go('photo', 'Choose')) + row('Weather', 'Asks Open-Meteo for your area when there is internet', onoff('weather')) + row('Start with the car', 'Opens after the panel starts, where Android allows it', onoff('boot')) + row('Home screen', 'Open HamRaah when you press Home', go('home', 'Set as home')) + row('Songs of other apps', 'Shows Spotify or Bluetooth songs too. Android asks for notification access', go('access', 'Allow')) + row('Trips and logs', 'See, share or delete what was recorded', go('logs', 'Open')) + `<p class="note" style="margin-top:1.2rem">HamRaah ${esc(call('version') || '1.0')}. Developed by MSR (Muhammad Saad Razzaq).<br>The road and buildings are drawings, not a camera view. They do not show real traffic.</p>`);
}
function showLogs() {
  const t = demo ? [{ d: 'Tue 29 Dec, 6:40 pm', km: 12.4, min: 31, avg: 24, top: 71 }, { d: 'Tue 29 Dec, 8:15 am', km: 11.9, min: 27, avg: 26, top: 68 }] : JSON.parse(call('trips') || '[]');
  open('Trips and logs', `<div class="row"><div><b>Share the logs</b><span>One ZIP file, by Bluetooth, WhatsApp or USB. A copy goes to Download/HamRaah</span></div>${go('share', 'Share')}</div>` + row('Include places in the shared file', 'Off removes your position. Speed and timing stay', onoff('places')) + row('Something wrong right now?', 'Puts a mark in the log so we can find the moment', go('mark', 'Mark it')) + `<h2>Trips</h2>` + (t.length ? t.map(x => row(esc(x.d), `${x.min} min  ·  average ${Math.round(x.avg)} km/h  ·  top ${Math.round(x.top)} km/h`, `<b style="font-size:1.5rem;flex:none">${x.km.toFixed(1)} km</b>`)).join('') : '<p class="note">No trips yet. Recording starts by itself when you drive.</p>') + (t.length ? go('wipe', 'Delete all logs', 'soft') : ''));
}
function showPrayer() { if (!gps || !gps.lat) return toast('Waiting for GPS.'); open('Prayer times today', plist(new Date()).map(p => row(p[0], '', `<b style="font-size:1.6rem">${hm(p[1])}</b>`)).join('') + `<p class="note">Karachi method, Hanafi Asr. Times can differ from your mosque by a few minutes. Qibla is ${Math.round(qibla(gps.lat, gps.lon))}° from north.</p>`); }
function launch(id) { const p = S.pins[id] || call('guess', id); if (!p) return showApps(id); log('open', id); if (demo) toast('Opens your ' + id + ' app'); else if (!call('launch', p)) { delete S.pins[id]; save(); showApps(id); } }
// ---- small song list
let lib = [], view = [], tab = 'all', shown2 = 0, finding = false, mAt = 0, mix = false, held = false;
const DEMO = ['Morning Drive', 'Karachi Lights', 'Long Road Home', 'Monsoon', 'Sea View', 'Northern Hills', 'Quiet Evening', 'City Rain', 'First Gear', 'Blue Window', 'Old Bazaar', 'Highway Moon'];
function loadSongs() { const j = demo ? { songs: DEMO.map((t, i) => ['/d/' + i, t, i % 3 ? 'Sample artist' : '', i % 2 ? 'usb' : 'panel']), from: tab } : JSON.parse(call('songs') || '{"songs":[]}'); lib = j.songs; mix = !!j.shuffle; finding = !!j.searching; drawSongs(); }
function drawSongs(keep) {
  const n = f => lib.filter(s => s[3] === f).length; $('tabs').innerHTML = [['all', 'All', lib.length], ['panel', 'Panel', n('panel')], ['usb', 'USB', n('usb')]].map(t => `<button data-tab="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]} ${t[2]}</button>`).join(''); $('songs').querySelector('[data-s=shuffle]').classList.toggle('on', mix);
  view = tab === 'all' ? lib : lib.filter(s => s[3] === tab); shown2 = 0; const L = $('list'); L.innerHTML = view.length ? '' : `<p class="note" style="padding:1rem .4rem">${finding ? 'Looking for songs…' : tab === 'usb' ? 'No songs on USB. Plug in a stick with MP3 files, then press the refresh button.' : 'No songs found yet. Copy MP3 files to the panel or plug in a USB stick.'}</p>`;
  const at = view.findIndex(s => s[0] === music.path); more(Math.max(80, at + 30)); if (at > 2) L.scrollTop = L.children[at].offsetTop - L.clientHeight / 3; mark();
}
function more(n) { const L = $('list'), to = Math.min(view.length, shown2 + n); let h = ''; for (; shown2 < to; shown2++) { const s = view[shown2]; h += `<button class="s" data-i="${shown2}"><b>${esc(s[1])}</b><span>${s[2] ? esc(s[2]) + '  ·  ' : ''}${s[3] === 'usb' ? 'USB' : 'Panel'}</span></button>`; } L.insertAdjacentHTML('beforeend', h); }
function mark() { const L = $('list'), o = L.querySelector('.s.on'); if (o) o.classList.remove('on'); const i = view.findIndex(s => s[0] === music.path); if (i >= 0 && L.children[i]) L.children[i].classList.add('on'); }
const mmss = t => { t = Math.max(0, Math.floor(t / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function progress() { const d = music.dur || 0, p = Math.min(d, (music.pos || 0) + (music.playing ? performance.now() - mAt : 0)); $('bar').style.display = d ? '' : 'none'; $('bar').firstChild.style.width = d ? p / d * 100 + '%' : '0'; if ($('songs').hidden) return; $('pb').textContent = mmss(d); if (!held) { $('pa').textContent = mmss(p); $('seek').value = d ? p / d * 1000 : 0; } }
setInterval(progress, 1000);
function openSongs() { $('songs').hidden = false; loadSongs(); progress(); }
$('list').addEventListener('scroll', e => { const L = e.target; if (shown2 < view.length && L.scrollTop + L.clientHeight > L.scrollHeight - 900) { more(80); mark(); } });
$('seek').addEventListener('input', e => { held = true; $('pa').textContent = mmss((music.dur || 0) * e.target.value / 1000); }); $('seek').addEventListener('change', e => { held = false; const t = Math.round((music.dur || 0) * e.target.value / 1000); music.pos = t; mAt = performance.now(); call('seek', t); });
$('songs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.i) { const s = view[+d.i]; if (demo) HR.media({ own: true, title: s[1], artist: s[2], playing: true, path: s[0], dur: 215000, pos: 0 }); else { call('playSong', s[0], tab); music.path = s[0]; mark(); } }
  else if (d.tab) { tab = d.tab; drawSongs(); } else if (d.s === 'close') $('songs').hidden = true; else if (d.s === 'shuffle') { mix = !mix; b.classList.toggle('on', mix); call('shuffle', mix); toast(mix ? 'Shuffle is on.' : 'Shuffle is off.'); } else if (d.s === 'find') { finding = true; toast('Looking for songs.'); call('findSongs'); } else if (d.s === 'app') { $('songs').hidden = true; launch('music'); } });
$('songs').querySelectorAll('[data-s]').forEach(b => { const n = { shuffle: 'shuffle', find: 'find', close: 'x' }[b.dataset.s]; if (n) b.innerHTML = ic(n); });
let press; $('ui').addEventListener('contextmenu', e => e.preventDefault());
$('dock').addEventListener('pointerdown', e => { const b = e.target.closest('button'); press = 0; if (b && DOCK.find(d => d[0] === b.dataset.d)[2]) press = setTimeout(() => { press = -1; if (!locked()) showApps(b.dataset.d); }, 700); }); $('dock').addEventListener('pointerup', () => { if (press > 0) clearTimeout(press); }); $('dock').addEventListener('pointercancel', () => { if (press > 0) clearTimeout(press); });
$('dock').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || press === -1) return; const d = b.dataset.d; if (d === 'car') { if (S.theme === 'studio') S.theme = S.road || 'city'; else { S.road = S.theme; S.theme = 'studio'; } S.auto = 0; save(); look(); } else if (d === 'apps') showApps(); else if (d === 'theme') { if (!locked()) showThemes(); } else if (d === 'music') { if ($('songs').hidden) openSongs(); else $('songs').hidden = true; } else if (d === 'set') { if (!locked()) showSettings(); } else launch(d); });
$('close').innerHTML = ic('x'); $('close').onclick = shut; $('sheet').onclick = e => { if (e.target.id === 'sheet') shut(); };
$('limit').onclick = () => { if (!locked()) showLimit(); }; $('prayer').onclick = showPrayer; $('trip').onclick = $('state').onclick = () => { if (!locked()) showLogs(); };
$('media').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b && b.dataset.m === 'list') openSongs(); else if (b) { call('media', b.dataset.m); if (demo && b.dataset.m === 'play') HR.media({ ...music, playing: !music.playing }); } else openSongs(); });
$('sb').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.app) { if (d.pin) { S.pins[d.pin] = d.app; save(); toast('Saved. Hold the button to change it later.'); } shut(); call('launch', d.app); }
  else if (d.t) { S.theme = d.t; S.auto = 0; save(); look(); shut(); log('theme', d.t); }
  else if (d.k) { S[d.k] = isNaN(+d.v) ? d.v : +d.v; if (d.k === 'gfx') S.q = 1; save(); lim(); if (d.k === 'auto') { look(); showThemes(); } else if (d.k === 'limit') shut(); else if (d.k === 'places') showLogs(); else { if (d.k === 'gfx') fit(); if (d.k === 'car') cars(); if (d.k === 'weather') { wx = null; wAt = 0; weather(); tick(); } const y = $('sb').scrollTop; showSettings(); $('sb').scrollTop = y; } }
  else if (d.a) { const a = d.a; if (a === 'photo') call('pickPhoto'); if (a === 'home') call('home'); if (a === 'access') call('access'); if (a === 'logs') showLogs(); if (a === 'share') { toast('Preparing the file'); call('share', !!S.places); } if (a === 'mark') { log('MARK', { kmh: Math.round(disp * 3.6), theme: S.theme }); toast('Marked in the log.'); shut(); } if (a === 'wipe') { if (b.dataset.sure) { call('wipe'); showLogs(); toast('Logs deleted.'); } else { b.dataset.sure = 1; b.textContent = 'Tap again to delete for good'; } } }
});
function cars() { if (!world) return; if (S.car !== 'own') world.setPhoto(null); else call('ready'); world.setReal(S.car === 'real'); dirty = 3; }
function lim() { const l = $('limit'); l.className = S.limit ? '' : 'off'; $('limN').textContent = S.limit || 'Set'; shown = ''; }
let drag = null; const cv = $('c'); cv.addEventListener('pointerdown', e => { if (world && world.mode === 'studio') { drag = [e.clientX, performance.now()]; spinV = 0; drag.x0 = e.clientX; } }); cv.addEventListener('pointermove', e => { if (!drag || world.real) return; const dx = e.clientX - drag[0], n = performance.now(); spin += dx * .0075; spinV = Math.max(-5, Math.min(5, dx * .0075 / Math.max(.008, (n - drag[1]) / 1000))); drag = [e.clientX, n]; dirty = 2; }); const end = e => { if (drag && world.real && e.type === 'pointerup' && world.mode === 'studio') { world.shot = world.shot === 'front34' ? 'rear34' : 'front34'; dirty = 3; } drag = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
// ---- start
dock(); lim(); HR.media({}); document.querySelectorAll('[data-m]').forEach(b => { if (b.dataset.m !== 'play') b.innerHTML = ic(b.dataset.m); });
const t0 = performance.now();
try { world = new World(cv, S.gfx === 'light' || S.q < 1 ? 1024 : 2048); world.onphoto = () => { dirty = 3; }; world.setReal(S.car === 'real'); const g = world.r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); log('gpu', { gpu: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?', gl: g.getParameter(g.VERSION), screen: innerWidth + 'x' + innerHeight, ratio: devicePixelRatio, web: navigator.userAgent, ready_ms: Math.round(performance.now() - t0) }); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); log('gpu', 'context lost'); }); cv.addEventListener('webglcontextrestored', () => { log('gpu', 'context restored'); dirty = 3; }); }
catch (e) { world = null; $('still').style.display = 'block'; cv.style.display = 'none'; log('gpu', '3D not available: ' + e.message); }
fit(); addEventListener('resize', fit); look(); tick(); setInterval(() => { tick(); weather(); if (S.auto) look(); if (gps && Date.now() - gps.at > 6000) HR.lost(); }, 5000);
if (q.get('static')) { spinV = 0; spin = +q.get('spin') || 0; } requestAnimationFrame(loop); call('ready'); setTimeout(() => { starting = false; }, 4000); document.fonts && document.fonts.load('600 20px Fig');
window.__w = world;
if (demo) { // browser preview with a made-up drive
  const v0 = q.has('v') ? +q.get('v') : null; let t = 0, b = 90; const go1 = () => { t += 1; const v = v0 !== null ? v0 : Math.max(0, 38 + 26 * Math.sin(t / 9)) + (t > 200 ? 0 : 0); b += v0 !== null ? 0 : 5 * Math.sin(t / 5); HR.gps({ v: v / 3.6, b, lat: 24.86, lon: 67.01, rec: v > 5 || t > 3, km: 7.4 + t * .01, min: 18, avg: 27, top: 64 }); }; go1(); setInterval(go1, 1000); wx = { t: 21, w: 'Clear' }; tick(); HR.media({ own: true, title: 'Karachi Lights', artist: 'Sample artist', playing: true, path: '/d/1', dur: 215000, pos: 64000 });
}
