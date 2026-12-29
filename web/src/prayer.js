// Prayer times: Karachi method (18°/18°), Hanafi Asr. Returns milliseconds.
const D = Math.PI / 180, sin = x => Math.sin(x * D), cos = x => Math.cos(x * D), tan = x => Math.tan(x * D), acos = x => Math.acos(Math.max(-1, Math.min(1, x))) / D;
export function times(date, lat, lon) {
  const day0 = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()), sun = h => {
    const d = day0 / 864e5 + h / 24 - 10957.5, g = (357.529 + .98560028 * d) % 360, q = (280.459 + .98564736 * d) % 360, L = q + 1.915 * sin(g) + .020 * sin(2 * g), e = 23.439 - .00000036 * d; let ra = Math.atan2(cos(e) * sin(L), cos(L)) / D / 15; ra = ((ra % 24) + 24) % 24; let eq = ((q / 15) % 24 + 24) % 24 - ra; if (eq > 12) eq -= 24; if (eq < -12) eq += 24; return [Math.asin(sin(e) * sin(L)) / D, eq];
  };
  const noon = 12 - lon / 15, at = (ang, s) => { let h = noon + s * 5; for (let i = 0; i < 3; i++) { const [dc, eq] = sun(h), a = typeof ang === 'function' ? ang(dc) : ang; h = noon - eq + s * acos((sin(a) - sin(lat) * sin(dc)) / (cos(lat) * cos(dc))) / 15; } return day0 + h * 36e5; };
  return { fajr: at(-18, -1), sunrise: at(-.833, -1), dhuhr: day0 + (noon - sun(noon)[1]) * 36e5 + 6e4, asr: at(dc => Math.atan(1 / (2 + tan(Math.abs(lat - dc)))) / D, 1), maghrib: at(-.833, 1), isha: at(-18, 1) };
}
export function qibla(lat, lon) { const a = 21.4225, o = 39.8262; return (Math.atan2(sin(o - lon), cos(lat) * tan(a) - sin(lat) * cos(o - lon)) / D + 360) % 360; }
