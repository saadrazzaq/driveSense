// The real map as the road: OpenStreetMap roads drawn on the ground around the car. x is ahead, z is to the right.
import * as T from 'three';
import { graded, NOISE_GL, ENV_GL } from './fx.js';
import { Scenery } from './scenery.js';
const R = Math.PI / 180, M = 111320, REACH = 900, POI = { camera: [1, .25, .32], signal: [.25, .85, .5], bump: [1, .68, .2], rail: [.68, .52, 1], toll: [.32, .6, 1], fuel: [.15, .8, .85], hospital: [.3, .55, 1], school: [1, .72, .2], mosque: [.15, .75, .45] };
export const wide = w => (w.r >= 6 ? 9.5 : w.r === 5 ? 8.4 : w.r >= 3 ? 7 : 5.4) * (w.l ? .65 : 1);
const LIGHT = `uniform float lampU,brake,tl,tr;vec3 pools(vec2 p){float f=p.x-1.6,z=p.y;vec3 c=vec3(.82,.90,1.)*smoothstep(.2,5.,f)*exp(-f*.045)*smoothstep(1.35+f*.17,.2+f*.05,abs(z))*.17*lampU;
 float t=length(vec2((p.x+3.)*.75,z*.8));c+=vec3(1.,.06,.05)*exp(-t*t*.62)*(.12*lampU+.46*brake);float s=length(vec2(abs(p.x)-2.3,abs(z)-1.25)*vec2(.9,.8));return c+vec3(1.,.52,.08)*exp(-s*s*.9)*(z<0.?tl:tr)*.42;}`;
const PAVE = 2.6, SOIL = 1.4;
const PLACE = `uniform vec4 uAt;uniform float uSide;vec2 put(vec2 q){vec2 d=q-uAt.xy;return vec2(d.x*uAt.z+d.y*uAt.w,d.y*uAt.z-d.x*uAt.w+uSide);}`;
export class Live {
  constructor(w) {
    this.w = w; this.at = { value: new T.Vector4(0, 0, 1, 0) }; this.side = { value: 1.9 }; this.off = { value: 0 }; const own = { uOff: this.off, uAt: this.at, uSide: this.side, sky1: w.u.sky1, sky0: w.u.sky0, roadC: w.u.roadC, walkC: w.u.walkC, lineC: w.u.lineC, lampU: w.u.lampU, brake: w.u.brake, tl: w.u.tl, tr: w.u.tr, fogC: w.u.fogC, fogF: w.u.fogF }; for (const k of ['nz', 'fx', 'envT', 'envK', 'envR', 'gLift', 'gGain', 'gSC', 'wet', 'day']) own[k] = w.u[k];
    this.g = new T.Group(); this.g.visible = false; const mat = (v, f, o = {}) => new T.ShaderMaterial({ uniforms: own, vertexShader: v, fragmentShader: graded('uniform vec3 fogC;uniform float fogF,wet,day;' + NOISE_GL + ENV_GL + 'float far(float d){return 1.-exp(-d*d/(fogF*fogF)*2.2);}' + f), transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, ...o });
    const gg = new T.PlaneGeometry(1400, 1400); gg.rotateX(-Math.PI / 2);
    const ground = new T.Mesh(gg, mat(`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `varying vec3 p;uniform vec4 uAt;uniform float uSide,uOff;uniform vec3 walkC,roadC;${LIGHT}
void main(){vec2 d=vec2(p.x,p.z-uSide);vec2 q=vec2(d.x*uAt.z-d.y*uAt.w,d.x*uAt.w+d.y*uAt.z)+uAt.xy;float r=distance(p,cameraPosition),n1=smoothstep(40.,6.,r);
 // dry earth: sand, dust, stones and patches of thin grass
 vec4 b=texture2D(nz,q*.0061),m=texture2D(nz,q*.031),f=fx>.5?texture2D(nz,q*.21):m;vec3 c=walkC*(.72+.34*b.r+.22*m.r);float gr=smoothstep(.50,.72,b.r*.55+m.g*.12+m.r*.40);c=mix(c,walkC*vec3(.62,.80,.50),gr*(.35+.5*f.r)*.8);c*=mix(1.,.70+.52*f.a,n1*.55)*mix(1.,.84+.30*f.g,n1);if(fx>1.5)c*=1.-.16*texture2D(nz,q*.043).b*n1;
 // no road on the map here: a plain lane under the car, the way it is going
 float ln=uOff*smoothstep(4.6,3.0,abs(p.z)+m.r*.8)*smoothstep(75.,30.,abs(p.x));c=mix(c,mix(roadC,walkC,.22)*mix(1.5,1.,day)*(.70+.26*b.r+.24*m.r)*mix(1.,.76+.44*f.a,n1*.6),ln);
 c+=pools(p.xz)*mix(.55,1.,ln);gl_FragColor=vec4(mix(c,fogC,far(r)),1.);}`)); ground.frustumCulled = false; ground.renderOrder = .1;
    // side: metres from the middle, along the road, half width, kind: 0 edge, 1 small, 2 middle, 3 large, 4 the way ahead
    // kinds below 1: 0 dusty shoulder of a small street, .5 kerb and pavement of a large one
    this.road = new T.Mesh(new T.BufferGeometry(), mat(PLACE + `attribute vec4 a;attribute float mk;varying vec4 s;varying float m,d;varying vec2 h,g;void main(){s=a;m=mk;g=position.xy;h=put(position.xy);vec4 w=vec4(h.x,0.,h.y,1.);d=distance(w.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec4 s;varying float m,d;varying vec2 h,g;uniform vec3 roadC,walkC,lineC;${LIGHT}
float hs(vec2 n){return fract(sin(dot(n,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 c;float A=1.,aa=.0022*d+.02,n1=smoothstep(34.,5.,d),near=smoothstep(110.,30.,d);vec4 b=texture2D(nz,g*.0119),t=b.gbra*.8+.1,f=vec4(.5);if(fx>.5){t=texture2D(nz,g*.071);f=texture2D(nz,g*.43);}
 if(s.w<.25){float e=s.z-abs(s.x);c=mix(walkC,roadC,.30)*(.74+.30*b.r+.24*t.r)*mix(1.,.76+.46*f.a,n1*.6);A=smoothstep(.0,.9,e-t.r*.9+.35);}
 else if(s.w<.75){float e=s.z-abs(s.x),k=${PAVE.toFixed(1)}-e;vec2 q=vec2(s.y*1.25,e*1.25);q.x+=.5*step(.5,fract(q.y*.5));vec2 u=abs(fract(q)-.5);vec3 st=mix(walkC,roadC,.42)*1.10;st*=mix(1.,.88+.20*hs(floor(q)),near);st*=1.-.30*smoothstep(.452,.495,max(u.x,u.y))*smoothstep(46.,8.,d);c=st*(.82+.22*b.r+.14*t.r);
  float kb=smoothstep(.28+aa,.25,k);vec3 kc=mix(vec3(.13,.13,.14),vec3(.78,.65,.27),step(.5,fract(s.y*.5)))*(.80+.30*t.r)*mix(.32,1.,day);kc=mix(mix(vec3(.13),vec3(.78,.65,.27),.5)*mix(.32,1.,day),kc,smoothstep(90.,35.,d));c=mix(c,mix(kc,c*1.1,smoothstep(.55,.8,t.r)*.6),kb);c*=1.-.35*smoothstep(.12,.0,abs(k-.31))*near;A=smoothstep(0.,.12+aa,e);}
 else if(s.w>3.5){float e=abs(abs(s.x)-(s.z-.62));c=vec3(.22,.60,1.);A=(smoothstep(.055+aa,.03,e)*.80+.05)*smoothstep(260.,50.,s.y);}
 else{float small=step(s.w,1.5);c=roadC*(small>.5?1.06:s.w<2.5?1.:.96);
  // asphalt: stones, stains, wheel tracks, cracks and repairs, sand at the edge
  c*=.72+.30*b.r+.26*t.r;c*=mix(1.,.78+.42*f.a,n1*.70)*mix(1.,.86+.28*f.g,n1);float lw=small>.5?s.z:s.z*.5,la=abs(abs(s.x)-lw*(small>.5?.0:1.));float tk=exp(-pow((abs(la)-.78)*3.2,2.));c*=1.+.09*tk*mix(1.,-.55,day);c*=1.-.10*exp(-la*la*4.)*(.5+t.r);
  if(fx>1.5){float cr=texture2D(nz,g*vec2(.046,.061)).b*smoothstep(.44,.66,b.r)+small*.5*texture2D(nz,g.yx*.052).b*smoothstep(.40,.62,t.r);c*=1.-.36*clamp(cr,0.,1.)*smoothstep(46.,8.,d);}
  if(fx>.5){vec2 pc=vec2(floor(s.y/9.4),step(0.,s.x));float ph=hs(pc+floor(s.z*7.));vec2 pf=vec2(fract(s.y/9.4)*9.4,abs(s.x)),pe=min(pf-vec2(1.+ph*3.,.4),vec2(3.8+ph*4.,.9+ph*1.6)-pf);c*=1.-.20*step(.76,ph)*smoothstep(0.,.05,min(pe.x,pe.y))*near;}
  float ed=s.z-abs(s.x);c=mix(c,mix(walkC,roadC,.35)*(.8+.3*t.r),smoothstep(small>.5?1.1:.55,0.,ed+t.r*.8-.4)*(small>.5?.75:.45)*mix(.35,1.,m));
  if(fx>.5&&wet>.03){vec3 V=normalize(vec3(h.x,0.,h.y)-cameraPosition);float fr=pow(1.-clamp(-V.y,0.,1.),3.);c=mix(c*(1.-.30*wet),hdr(vec3(V.x,max(-V.y,.02)+(t.g-.5)*.05,V.z)),wet*(.08+fr*.7)*(.4+.6*smoothstep(.45,.7,b.r)));}
  float n=smoothstep(170.,50.,d)*m*(.70+.42*t.r-.45*smoothstep(.55,.85,f.a)*n1);if(small<.5){c=mix(c,lineC,clamp(smoothstep(.08+aa,.06,abs(s.x))*step(.42,fract(s.y/8.4))*n,0.,1.));c=mix(c,lineC,clamp(smoothstep(.07+aa,.05,abs(ed-.38))*n*.8,0.,1.));}}
 c+=pools(h)*(s.w>3.5?.2:1.)*(.7+.5*f.a);float fo=far(d);gl_FragColor=vec4(mix(c,fogC,fo),A*(s.w>3.5?1.-fo:1.));}`)); this.road.frustumCulled = false; this.road.renderOrder = .2;
    this.way = new T.Mesh(new T.BufferGeometry(), this.road.material); this.way.frustumCulled = false; this.way.renderOrder = .3; this.way.visible = this.road.visible = false;
    this.dots = new T.Points(new T.BufferGeometry(), mat(PLACE + `attribute vec3 c;varying vec3 k;varying float d;void main(){k=c;vec2 h=put(position.xy);vec4 w=viewMatrix*vec4(h.x,1.6,h.y,1.);d=-w.z;gl_Position=projectionMatrix*w;gl_PointSize=clamp(620./max(d,4.),6.,34.);}`, `varying vec3 k;varying float d;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.),k,smoothstep(.95,.70,r)),smoothstep(1.,.88,r)*(1.-far(d)));}`)); this.dots.frustumCulled = false; this.dots.renderOrder = .4; this.dots.visible = false;
    this.g.add(ground, this.road, this.way, this.dots); w.scene.add(this.g); own.leaf = w.u.leaf; own.uT2 = w.u.uT2; this.scene = new Scenery(own, PLACE, this.g); this.sun = w.u.sunD; this.key = ''; this.wayKey = null; this.tags = []; this.tagAt = 0;
  }
  xy(x, y) { return [(x - this.o[0]) * this.kx, (y - this.o[1]) * this.ky]; }
  // one flat band along a line of points
  band(o, pts, half, kind, marks, from) {
    const n = pts.length; if (n < 2) return; let len = from || 0; const base = o.p.length / 2; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(n - 1, i + 1)]; let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; const lu = Math.hypot(ux, uy) || 1e-6, lv = Math.hypot(vx, vy) || 1e-6; if (i) len += lu; ux /= lu; uy /= lu; vx /= lv; vy /= lv; if (!i) { ux = vx; uy = vy; } if (i === n - 1) { vx = ux; vy = uy; }
      let tx = ux + vx, ty = uy + vy; const lt = Math.hypot(tx, ty); if (lt < .2) { tx = vx; ty = vy; } else { tx /= lt; ty /= lt; } const k = half * Math.min(1.7, 1 / Math.max(.4, tx * vx + ty * vy)); o.p.push(b[0] - ty * k, b[1] + tx * k, b[0] + ty * k, b[1] - tx * k); o.a.push(half, len, half, kind, -half, len, half, kind); const m = marks ? marks[i] : 1; o.m.push(m, m); if (i) { const j = base + i * 2; o.i.push(j - 2, j - 1, j, j - 1, j + 1, j); } }
    if (kind < 4) for (const b of [pts[0], pts[n - 1]]) { const j = o.p.length / 2; o.p.push(b[0], b[1]); o.a.push(0, 0, half, kind); o.m.push(0); for (let q = 0; q < 10; q++) { const t = q * Math.PI / 5; o.p.push(b[0] + Math.cos(t) * half, b[1] + Math.sin(t) * half); o.a.push(kind >= 1 ? 0 : half, 0, half, kind); o.m.push(0); o.i.push(j, j + 1 + q, j + 1 + (q + 1) % 10); } }
  }
  put(mesh, o) { const g = new T.BufferGeometry(), n = o.p.length / 2, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = o.p[i * 2]; p[i * 3 + 1] = o.p[i * 2 + 1]; } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(new Float32Array(o.a), 4)); g.setAttribute('mk', new T.BufferAttribute(new Float32Array(o.m), 1)); g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(o.i) : new Uint16Array(o.i), 1)); mesh.geometry.dispose(); mesh.geometry = g; mesh.visible = o.i.length > 0; }
  build(r, la, lo) {
    const here = [la * 1e6, lo * 1e6]; this.kx = M * 1e-6; if (!this.o || Math.hypot((here[0] - this.o[0]) * this.kx, (here[1] - this.o[1]) * this.ky) > 3000) { this.o = here; this.ky = this.kx * Math.cos(la * R); this.scene.full = 0; this.scene.c = null; this.scene.job = null; } this.mid = here; this.wayKey = null; const vis = [], D = REACH / this.kx, E = REACH / this.ky;
    for (const w of [...r.ways.values(), ...(r.own || [])]) if (w.b[1] > here[0] - D && w.b[0] < here[0] + D && w.b[3] > here[1] - E && w.b[2] < here[1] + E) vis.push(w); vis.sort((a, b) => a.r - b.r); const o = { p: [], a: [], m: [], i: [] }, L = [];
    for (const w of vis) { // lane lines stop short of every junction
      const pts = [], mk = []; let last = null; for (let i = 0; i < w.x.length; i++) { const q = this.xy(w.x[i], w.y[i]), J = (r.join.get(w.x[i] + ',' + w.y[i]) || []).some(v => v[0] !== w && !(v[0].n && v[0].n === w.n)) ? 0 : 1; if (last) { const d = Math.hypot(q[0] - last[0], q[1] - last[1]), at = (t, m) => { pts.push([last[0] + (q[0] - last[0]) * t, last[1] + (q[1] - last[1]) * t]); mk.push(m); }; if (d > 22) { if (!last[2]) { at(8 / d, 0); at(9 / d, 1); } if (!J) { at(1 - 9 / d, 1); at(1 - 8 / d, 0); } } else if (!last[2] || !J) { mk[mk.length - 1] = 0; } } pts.push(q); mk.push(J); last = [q[0], q[1], J]; }
      L.push([w, pts, mk]); }
    for (const [w, p] of L) this.band(o, p, wide(w) / 2 + (w.r >= 3 ? PAVE : SOIL), w.r >= 3 ? .5 : 0); for (const [w, p, m] of L) this.band(o, p, wide(w) / 2, w.r >= 5 ? 3 : w.r >= 3 ? 2 : 1, m); this.put(this.road, o); this.L = L;
    this.places = []; const pp = [], pc = []; for (const p of r.pois.values()) { const q = this.xy(p.x, p.y); if (Math.hypot(p.x - here[0], p.y - here[1]) * this.kx < REACH) { pp.push(q[0], q[1], 0); pc.push(...POI[p.k]); this.places.push([q[0], q[1], p.k]); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); g.setAttribute('c', new T.Float32BufferAttribute(pc, 3)); this.dots.geometry.dispose(); this.dots.geometry = g; this.dots.visible = pp.length > 0; this.grow = true;
  }
  /** r: roads, p: { la, lo, b }, A: the way ahead, w: the road under the car */
  update(r, p, A, w, dt) {
    if (!p) return; const far = this.o ? Math.hypot((p.la * 1e6 - this.mid[0]) * this.kx, (p.lo * 1e6 - this.mid[1]) * this.ky) : 1e9, k = r.stamp + '/' + r.ways.size + '/' + (r.ownAt || 0); if (far > 280 || k !== this.key) { this.key = k; this.build(r, p.la, p.lo); }
    const q = this.xy(p.la * 1e6, p.lo * 1e6); this.at.value.set(q[0], q[1], Math.cos(p.b * R), Math.sin(p.b * R)); // houses and trees follow in small slices; the sky turns with the car
    const u = this.w.u, fxq = this.w.fxq, D = this.scene; if (this.w.bare) { if (D.full) { D.full = 0; D.look(true, 0); } D.job = null; D.c = null; this.grow = true; } else if (this.grow || D.c && Math.hypot(q[0] - D.c[0], q[1] - D.c[1]) > 95 && !D.job) { const c = [q[0], q[1]]; this.grow = false; D.start(this.L, this.places, wide, c, fxq > 1 ? 330 : fxq > 0 ? 270 : 210); }
    D.run(D.full ? 3 : 9); D.look(this.w.day, fxq); { const a = p.b * R, L = this.w.fxs.turn || 0; u.skyR.value = L + p.b / 360; u.envR.value = L + p.b / 360; const n = .4, e = .45; this.sun.value.set(n * Math.cos(a) + e * Math.sin(a), .8, e * Math.cos(a) - n * Math.sin(a)); }
    { const t = p.on === undefined ? 0 : p.on > .6 ? 0 : 1; this.off.value += Math.max(-dt / 1.6, Math.min(dt / .9, t - this.off.value)); }
    const s = w && this.off.value < .5 ? wide(w) / 4 : 0; this.side.value += (s - this.side.value) * Math.min(1, dt * 1.5);
    if (A !== this.wayKey) { this.wayKey = A; const o = { p: [], a: [], m: [], i: [] }; if (A && w && A.P.length > 1) { const l = A.P.filter(q => q[2] < 340).map(q => this.xy(q[0], q[1])); if (l.length > 1) { const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) || 1; l.unshift([l[0][0] - (l[1][0] - l[0][0]) / d * 90, l[0][1] - (l[1][1] - l[0][1]) / d * 90]); } this.band(o, l, wide(w) / 2, 4); } this.put(this.way, o); }
  }
  /** Place of a map point: ahead and to the right of the car. */
  spot(x, y) { const v = this.at.value, q = this.xy(x, y), n = q[0] - v.x, e = q[1] - v.y; return [n * v.z + e * v.w, e * v.z - n * v.w + this.side.value]; }
  /** Up to five street names that are in view: [name, x, y] in parts of the screen. */
  names(own, cam) {
    const v = this.at.value, spot = q => { const n = q[0] - v.x, e = q[1] - v.y; return [n * v.z + e * v.w, e * v.z - n * v.w + this.side.value]; }, now = performance.now(); if (now - this.tagAt > 900 || this.tagKey !== this.key) { this.tagAt = now; this.tagKey = this.key; const seen = new Set([own]), old = this.tags; this.tags = []; const c = []; for (const [w, pts] of this.L || []) { if (!w.n || w.n === own) continue; let best = null, bs = 1e9; for (let i = 1; i < pts.length; i++) for (const t of [.25, .75]) { const q = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t], s = spot(q); if (s[0] < 16 || s[0] > 230 || Math.abs(s[1]) > 5 + s[0] * .46 || Math.abs(s[1]) < 7) continue; const g = s[0] + Math.abs(Math.abs(s[1]) - 22) * 1.5 - w.r * 9 - (old.some(o => o[1] === q[0] && o[2] === q[1]) ? 60 : 0); if (g < bs) { bs = g; best = q; } } if (best) c.push([bs, w.n, best]); } c.sort((a, b) => a[0] - b[0]); for (const [, n, q] of c) { if (seen.has(n)) continue; seen.add(n); this.tags.push([n, q[0], q[1]]); if (this.tags.length > 7) break; } }
    const P = new T.Vector3(), out = []; for (const [n, x, y] of this.tags) { const s = spot([x, y]); if (s[0] < 9) continue; P.set(s[0], 0, s[1]).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); const X = P.x * .5 + .5, Y = .5 - P.y * .5; if (X < .06 || X > .94 || Y < .215 || Y > .72 || X > .74 && Y < .36 || out.some(o => Math.abs(o[1] - X) < .17 && Math.abs(o[2] - Y) < .055)) continue; out.push([n, X, Y]); if (out.length > 4) break; } return out;
  }
}
