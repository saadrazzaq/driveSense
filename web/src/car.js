// Cars drawn from code: own shapes in the proportions of each model, without any maker's badge. Units are metres: x forward, y up, z right.
import * as T from 'three';
import { graded, NOISE_GL, ENV_GL } from './fx.js';
const K = 350, OX = 2.45, OY = 690; // how the side, front and rear lie on the picture
export const envGLSL = `
uniform vec3 eTop,eMid,eHor,eGnd,eGlow; uniform float eBox,eCity,eScroll;
${ENV_GL}
vec3 env(vec3 d){
  float y=d.y;
  vec3 c=y>0.?hdr(d):mix(hdr(vec3(d.x,.02,d.z)),eGnd,smoothstep(0.,-.22,y));
  // studio soft boxes
  float a=smoothstep(.62,.70,y)*smoothstep(.985,.95,y)*smoothstep(.55,.45,abs(d.z));
  float b=smoothstep(.20,.26,y)*smoothstep(.46,.40,y)*smoothstep(.93,.85,abs(d.x));
  c+=eGlow*(a*.35+b*.12)*eBox;
  // street lamps and shop windows sliding past
  float s=d.x/(abs(d.y)+abs(d.z)+.15)*1.6-eScroll;
  float lamp=smoothstep(.40,.5,abs(fract(s*.5)-.5))*smoothstep(.45,.6,y)*smoothstep(.98,.8,y);
  float shop=step(.45,fract(s*1.3))*smoothstep(.03,.07,y)*smoothstep(.30,.2,y)*(.4+.6*fract(sin(floor(s*1.3))*43.7));
  c+=(vec3(1.,.78,.5)*lamp*1.1+vec3(1.,.62,.34)*shop*.5)*eCity;
  return c;
}`;
const vert = `
varying vec3 vP,vN,vW,vV;
void main(){vP=position;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vV=w.xyz-cameraPosition;vW=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const bodyFrag = `
precision highp float; varying vec3 vP,vN,vW,vV; uniform sampler2D tCol,tMat; uniform vec3 paint,key; uniform float brake,lamps,fade,turnL,turnR,blink; uniform vec4 wh; uniform float arch,edge,day,night,rain; uniform vec3 sunD; uniform sampler2D nz;
${envGLSL}
void main(){
  vec3 n0=normalize(vN),a=abs(n0); vec4 col=vec4(0.),mat=vec4(.55,0.,1.,1.);
  vec2 u1=vec2((vP.x+${OX})*${K}.,vP.y*${K}.)/2048.,u2=vec2((vP.x<0.?720.:0.)+(vP.z+1.)*${K}.,${OY}.+vP.y*${K}.)/2048.;
  vec4 c1=texture2D(tCol,u1),m1=texture2D(tMat,u1),c2=texture2D(tCol,u2),m2=texture2D(tMat,u2);
  if(abs(vP.z)>wh.w&&vP.y<.85){vec2 q=vec2(vP.x-(vP.x>0.?wh.x:wh.y),vP.y-wh.z);if(dot(q,q)<arch*arch)discard;}
  if(a.z>.60){col=c1;mat=m1;}else if(a.x>.22){col=c2;mat=m2;}
  if(n0.y<-.45||vP.y<.27){col=vec4(.075,.08,.09,1.);mat=vec4(.1,0.,0.,1.);}
  vec3 N=normalize(vW),V=normalize(vV);
  float nv=clamp(-dot(N,V),0.,1.),fr=pow(1.-nv,4.);
  vec3 R=reflect(V,N); vec3 e=env(R);
  float d=.5+.5*dot(N,key); d=d*d;
  vec3 amb=irr(vec3(N.x,max(N.y,-.15),N.z));amb=mix(amb,eGnd,smoothstep(.1,-.8,N.y)*.8);
  // where light hardly gets: sills, wheel arches, under the bumpers and the mirrors
  float ao=mix(.42,1.,smoothstep(.16,.62,vP.y+.25*max(N.y,0.)));{vec2 q=vec2(vP.x-(vP.x>0.?wh.x:wh.y),vP.y-wh.z);ao*=mix(.55,1.,smoothstep(arch-.01,arch+.13,length(q)));}
  float flk=texture2D(nz,vP.xy*vec2(3.1,3.7)+vP.z*2.3).g-.5;
  vec3 base=mix(col.rgb,paint*mix(.78,1.,smoothstep(.12,.7,dot(paint,vec3(.33)))),mat.b);
  vec3 lit=base*(amb*.95+.16+d*.86*mix(vec3(.34,.33,.40),vec3(1.,.97,.90),day))*ao;
  lit+=mat.b*paint*pow(nv,4.)*.22;                       // depth of the metallic coat
  lit+=mat.b*paint*flk*pow(nv,2.)*.55*(.4+d);
  lit+=e*mat.r*(mix(.13,1.,fr)+mat.b*.12)*mix(.55,1.,ao);
  lit+=vec3(1.,.95,.86)*pow(max(dot(R,sunD),0.),240.)*day*mat.r*1.4;
  float em=mat.g; vec3 glow=col.rgb*em;
  bool rear=vP.x<0.;
  float k=rear?(.55+.9*brake+.35*lamps):(.25+1.1*lamps);
  if(col.g>.35&&col.g<.75&&col.b<.25&&em>.2){k=((vP.z<0.?turnL:turnR)*blink)*1.7+.06;}
  lit+=glow*k*1.25;
  if(rain>.01){vec4 b=texture2D(nz,vec2(vP.x+vP.z*.7,vP.y+vP.x*.2)*2.6);lit+=e*smoothstep(.72,.95,b.a)*rain*.18;}
  gl_FragColor=vec4(lit,fade);
}`;
const plainFrag = `
precision highp float; varying vec3 vP,vN,vW,vV; uniform vec3 tint,key; uniform float gloss,metal,fade;
${envGLSL}
void main(){vec3 N=normalize(vW),V=normalize(vV);if(dot(N,V)>0.)N=-N;float nv=clamp(-dot(N,V),0.,1.),fr=pow(1.-nv,4.);
vec3 e=env(reflect(V,N));float d=.5+.5*dot(N,key);vec3 amb=irr(vec3(N.x,max(N.y,-.15),N.z));
float ao=mix(.50,1.,smoothstep(.0,.55,vP.y+step(.6,abs(vP.z))*.2));vec3 c=tint*ao*(amb*.85+.14+d*d*.7)*(1.-metal*.35)+e*gloss*mix(mix(.08,.7,metal),1.,fr)*mix(vec3(1.),tint*1.2,metal);
gl_FragColor=vec4(c,fade);}`;


/** Share of the length and height for every kind of body. */
const KIND = {
  suv: { f: .42, xc: .262, yc: .657, yn: .535, xa: .04, xb: -.277, xt: -.433, yt: .941, xg: -.485, yg: .64, xe: .52, tum: .30, tf: .115, tr: .075, clad: 1, rails: 1, lh: .05, tail: 'bar' },
  hatch: { f: .43, xc: .222, yc: .675, yn: .52, xa: .045, xb: -.335, xt: -.418, yt: .915, xg: -.478, yg: .665, xe: .56, tum: .30, tf: .15, tr: .10, lh: .11, tail: 'block' },
  kei: { f: .47, xc: .268, yc: .655, yn: .55, xa: .085, xb: -.375, xt: -.448, yt: .930, xg: -.487, yg: .635, xe: .40, tum: .22, tf: .11, tr: .07, lh: .13, tail: 'block' },
  box: { f: .47, xc: .305, yc: .60, yn: .505, xa: .155, xb: -.40, xt: -.468, yt: .955, xg: -.490, yg: .60, xe: .30, tum: .10, tf: .08, tr: .04, lh: .16, tail: 'tall' },
  van: { f: .43, xc: .405, yc: .545, yn: .43, xa: .275, xb: -.41, xt: -.472, yt: .960, xg: -.491, yg: .56, xe: .24, tum: .09, tf: .06, tr: .03, lh: .13, tail: 'tall' },
  sedan: { f: .43, xc: .205, yc: .665, yn: .50, xa: .035, xb: -.165, xg: -.345, yg: .735, xd: -.470, yd: .735, xe: .95, tum: .30, tf: .16, tr: .13, lh: .055, tail: 'wide' }
};
export function shape(m) { // m: { k, L, W, H, wb, r }
  const k = KIND[m.k], F = m.L / 2, R = -F, H = m.H, r = m.r, fo = (m.L - m.wb) * k.f, wf = F - fo, wr = wf - m.wb, hw = m.W / 2, X = v => v * m.L, Y = v => v * H, mix = (a, b, t) => a + (b - a) * t, yn = Y(k.yn), xc = X(k.xc), yc = Y(k.yc), xa = X(k.xa), xb = X(k.xb), lift = (r - .30) * .5, lo = .20 + lift;
  const P = [[F - .28, lo], [F - .09, lo + .07], [F - .012, lo + .19], [F, mix(lo + .19, yn, .45)], [F - .02, yn - .08], [F - .10, yn + .025]], hx = F - .10, hy = yn + .025, bul = m.k === 'van' ? .0 : .03;
  for (const t of m.k === 'van' ? [.5] : [.33, .68]) P.push([mix(hx, xc + .06, t), mix(hy, yc - .02, Math.pow(t, .8)) + bul * (1 - t)]); P.push([xc, yc]);
  for (const t of [.42, .78]) P.push([mix(xc, xa, t), mix(yc, H - .07, t) + .012]); P.push([xa, H - .065], [mix(xa, xb, .28), H - .015], [mix(xa, xb, .62), H], [xb, H - .02]);
  if (m.k === 'sedan') { const xg = X(k.xg), yg = Y(k.yg), xd = X(k.xd), yd = Y(k.yd); P.push([mix(xb, xg, .38), mix(H - .02, yg, .30)], [mix(xb, xg, .74), mix(H - .02, yg, .72)], [xg, yg + .005], [mix(xg, xd, .5), yd + .008], [xd, yd], [R + .035, yd - .10], [R + .01, yd - .28]); }
  else { const xt = X(k.xt), yt = Y(k.yt), xg = X(k.xg), yg = Y(k.yg); P.push([xt, yt], [mix(xt, xg, .30), yt - .06], [mix(xt, xg, .68), mix(yt, yg, .55)], [xg, yg], [xg - .012, yg - .10], [R + .012, mix(lo + .19, yg, .55)]); }
  P.push([R, mix(lo + .19, Y(k.yg), .30)], [R + .01, lo + .19], [R + .085, lo + .06], [R + .28, lo], [-.6, lo - .015], [.6, lo - .015]);
  const cv = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p[0], p[1], 0)), true, 'centripetal'), arch = r * (k.clad ? 1.17 : 1.13), flat = .795 * hw / .85, yb = yc;
  const wide = (x, y) => { let w = hw * (.935 + .065 * ss(.25, .62, y)); w -= .045 * ss(yb - .15, yb, y) * hw / .85; w -= Math.max(0, y - yb + .03) * k.tum; w += .010 * Math.exp(-Math.pow((y - yb + .18) / .05, 2)); w *= 1 - k.tf * Math.pow(Math.max(0, (x - F + .85) / .85), 2) - k.tr * Math.pow(Math.max(0, (R + .85 - x) / .85), 2); const d = Math.min(Math.hypot(x - wf, y - r), Math.hypot(x - wr, y - r)); return w + (k.clad ? .028 : .016) * Math.exp(-Math.pow((d - arch - .03) / .10, 2)) * (y > lo + .08 ? 1 : 0); };
  const top = []; for (let i = 0; i <= 900; i++) { const p = cv.getPoint(i / 900); if (p.y > .55 * yn) top.push([p.x, p.y]); } const roof = x => { let y = 0, d = 1e9; for (const q of top) { const e = Math.abs(q[0] - x); if (e < .02 && q[1] > y) y = q[1]; if (e < d) { d = e; if (e >= .02 && !y) y = q[1]; } } return y; };
  const back = y => { let x = 0; for (let i = 0; i <= 900; i++) { const p = cv.getPoint(i / 900); if (Math.abs(p.y - y) < .02 && p.x < x) x = p.x; } return x; }, nose = y => { let x = 0; for (let i = 0; i <= 900; i++) { const p = cv.getPoint(i / 900); if (Math.abs(p.y - y) < .02 && p.x > x) x = p.x; } return x; };
  return { ...m, K: k, F, R, wf, wr, hw, yn, xc, yc, xa, xb, yb, lo, cv, arch, flat, wide, roof, back, nose, yg: Y(k.yg), yd: k.yd ? Y(k.yd) : 0, xg: X(k.xg) };
}
function atlas(size, s) {
  const k = size / 2048, mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; }, A = mk(), B = mk(), a = A.getContext('2d'), b = B.getContext('2d'), q = s.K, { F, R, wf, wr, r, yn, yc, yb, yg, H, hw, lo } = s;
  a.fillStyle = '#000'; a.fillRect(0, 0, size, size); b.fillStyle = 'rgb(140,0,255)'; b.fillRect(0, 0, size, size);
  const view = (ox, oy) => { for (const c of [a, b]) c.setTransform(K * k, 0, 0, -K * k, ox * k, size - oy * k); }, P = pts => { const p = new Path2D(); pts.forEach((v, i) => v.length === 2 ? (i ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1])) : p.quadraticCurveTo(v[0], v[1], v[2], v[3])); return p; };
  const M = m => `rgb(${m.map(v => Math.round(v * 255)).join(',')})`, fill = (p, col, m) => { a.fillStyle = col; a.fill(p); b.fillStyle = M(m); b.fill(p); }, line = (p, col, w, m) => { for (const c of [a, b]) { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; } a.strokeStyle = col; a.stroke(p); b.strokeStyle = M(m); b.stroke(p); };
  const PL = [.10, 0, 0], GL = [1, 0, 0], CH = [.9, 0, 0], GAP = [.02, 0, 0], RED = [.5, .9, 0], WHT = [.6, 1, 0], AMB = [.5, .8, 0], gap = '#160206';
  const rr = (x, y, w, h, c) => { c = Math.min(c, w / 2, h / 2); const p = new Path2D(); p.moveTo(x + c, y); p.lineTo(x + w - c, y); p.quadraticCurveTo(x + w, y, x + w, y + c); p.lineTo(x + w, y + h - c); p.quadraticCurveTo(x + w, y + h, x + w - c, y + h); p.lineTo(x + c, y + h); p.quadraticCurveTo(x, y + h, x, y + h - c); p.lineTo(x, y + c); p.quadraticCurveTo(x, y, x + c, y); return p; }, mir = f => { f(1); f(-1); };
  // ---- side
  view(OX * K, 0); const sill = q.clad ? lo + .13 : lo + .045; fill(P([[-2.4, 0], [2.4, 0], [2.4, sill], [-2.4, sill]]), '#16181b', PL);
  if (q.clad) for (const x of [wf, wr]) { const p = new Path2D(); p.arc(x, r, s.arch + .06, 0, 7); fill(p, '#16181b', PL); }
  const xs = s.xc - .17, xe = s.k === 'sedan' ? s.xg + .20 : R + q.xe, xB = wf - s.wb * .5, xC = wr + s.arch * .90 + (s.k === 'van' ? .15 : .02), belt = x => yb + .015 + (xs - x) * (s.k === 'sedan' || s.k === 'hatch' ? .022 : .004);
  const glass = (x0, x1, dt, db, col, m, slant) => { if (x0 - x1 < .06) return; const u = [], d = []; for (let i = 0; i <= 26; i++) { const x = x0 + (x1 - x0) * i / 26, y0 = belt(x) + db, y1 = Math.min(s.roof(x) - dt, H - dt - .02); if (y1 > y0 + .012) { u.push([x + (slant || 0) * Math.max(0, i - 18) / 8, y1]); d.push([x, y0]); } } if (u.length > 2) fill(P([...u, ...d.reverse()]), col, m); };
  glass(xs + .06, xe - .04, .075, -.012, '#07090c', [.55, 0, 0], .07); glass(xs - .06, xB + .045, .115, .012, '#0a0f15', GL); glass(xB - .045, Math.max(xC + .03, xe), .115, .012, '#0a0f15', GL, xC < xe + .1 ? .06 : 0); if (xC > xe + .1) glass(xC - .035, xe, .115, .014, '#0a0f15', GL, .07);
  line(P([[xs + .05, belt(xs) - .014], [xe, belt(xe) - .014]]), q.clad || s.k === 'sedan' ? '#aeb4bb' : '#101215', .010, CH);
  const df = xs - .02, dy = sill + .06; line(P([[df, belt(df) - .02], [df + .05, yb - .13, df + .04, yb - .28], [df + .03, dy + .10, df - .05, dy]]), gap, .009, GAP); line(P([[xB, belt(xB) - .01], [xB - .01, dy]]), gap, .009, GAP); line(P([[df - .05, dy], [wr + s.arch + .12, dy]]), gap, .008, GAP); line(P([[xC, belt(xC) - .01], [xC - .02, yb - .20, xC + .01, yb - .30], [wr + s.arch + .06, dy + .16, wr + s.arch + .12, dy]]), gap, .009, GAP);
  if (s.k === 'van') line(P([[xC, yb - .20], [R + .10, yb - .20]]), gap, .012, GAP);
  for (const x of [xB + .10, xC + .08]) { fill(rr(x, yb - .145, .19, .034, .017), '#2a0a10', [.3, 0, .4]); fill(rr(x + .004, yb - .138, .182, .026, .013), '#000', [.75, 0, 1]); }
  { const y = yn - .02, h = q.lh; fill(P([[F - .30, y - h * .9], [F - .20, y + .035], [F + .1, y + .02], [F + .1, y - h - .05], [F - .16, y - h - .05]]), '#0c0f13', GL); fill(P([[F - .25, y - h * .55], [F - .18, y + .010], [F + .1, y], [F + .1, y - h * .5], [F - .15, y - h * .65]]), '#eaf3ff', WHT); }
  const tl = q.tail, t1 = tl === 'wide' ? s.yd - .045 : tl === 'tall' ? yg + .16 : tl === 'bar' ? yg - .0 : yg + .03, t0 = tl === 'wide' ? s.yd - .20 : tl === 'tall' ? yg - .22 : tl === 'bar' ? yg - .155 : yg - .20, td = tl === 'tall' ? .10 : tl === 'wide' ? .34 : .30;
  fill(P([[R + td, t1 - .03], [R + td * .7, t1 + .005], [R - .1, t1], [R - .1, t0], [R + td * .5, t0 + .015]]), '#3a0308', [.9, 0, 0]); fill(P([[R + td * .85, t1 - .035], [R + td * .6, t1 - .012], [R - .1, t1 - .015], [R - .1, t1 - .065], [R + td * .55, t1 - .06]]), '#ff1a22', RED);
  // ---- front
  view(1.0 * K, OY); const wf0 = y => s.wide(F - .05, y), gw = y => s.wide(.0, y) - .095; fill(P([[-1, 0], [1, 0], [1, q.clad ? lo + .10 : lo + .02], [-1, q.clad ? lo + .10 : lo + .02]]), '#16181b', PL);
  { const y0 = yc + .02, y1 = H - .10; fill(P([[-gw(y0), y0], [gw(y0), y0], [gw(y0 + .25) + .005, y0 + .25], [gw(y1), y1], [gw(y1) * .5, y1 + .045, 0, y1 + .045], [-gw(y1) * .5, y1 + .045, -gw(y1), y1], [-gw(y0 + .25) - .005, y0 + .25]]), '#080c11', GL); line(P([[-gw(y0) * .82, y0 + .015], [-.05, y0 + .045]]), '#050608', .014, PL); line(P([[-.02, y0 + .015], [gw(y0) * .7, y0 + .045]]), '#050608', .014, PL); }
  { const e = wf0(yn) + .06, h = q.lh, y = yn - .02, li = e * (h > .08 ? .56 : .50); line(P([[-e * .66, yn + .02], [e * .66, yn + .02]]), gap, .008, GAP);
    if (h < .08) fill(P([[-e, y - h - .055], [-li * .9, y - h - .07], [li * .9, y - h - .07], [e, y - h - .055], [e, y + .03], [li * .95, y], [-li * .95, y], [-e, y + .03]]), '#0c0f13', [.75, 0, 0]); else fill(rr(-li * .92, y - h * .80, li * 1.84, h * .52, .02), '#0c0e11', [.5, 0, 0]);
    mir(z => { if (h < .08) { fill(P([[z * li, y - .028], [z * e, y + .008], [z * e, y - .020], [z * (li + .02), y - .052]]), '#eaf3ff', WHT); for (let i = 0; i < 3; i++) { const p = new Path2D(); p.arc(z * (li + .08 + i * .095), y - .080 + i * .004, .024, 0, 7); fill(p, '#dfe9f5', [.8, .75, 0]); } } else { const w = e - li; fill(P([[z * li, y - h * .85], [z * (li + w * .1), y - .01], [z * e, y + .03], [z * e, y - h], [z * (li + w * .35), y - h * 1.05]]), '#12161b', GL); const p = new Path2D(); p.arc(z * (li + w * .52), y - h * .5, Math.min(.052, h * .36), 0, 7); fill(p, '#f1f6ff', WHT); fill(rr(z > 0 ? e - w * .24 : -e + w * .04, y - h * .78, w * .2, h * .5, .02), '#ff8a12', AMB); } });
    if (h < .08) line(P([[-li * .8, y - .06], [li * .8, y - .06]]), '#7f868e', .010, CH); const g0 = lo + .10, g1 = y - h - .13; if (g1 > g0 + .06) { fill(P([[-.46, g1], [.46, g1], [.54, g0 + .04], [.47, g0], [-.47, g0], [-.54, g0 + .04]]), '#0a0c0e', PL); const n = Math.max(2, Math.floor((g1 - g0) / .055)); for (let i = 0; i < n; i++) line(P([[-.44, g0 + .03 + i * .055], [.44, g0 + .03 + i * .055]]), '#30353b', .011, [.4, 0, 0]); }
    mir(z => { fill(rr(z > 0 ? e - .22 : -e + .08, lo + .13, .14, .10, .03), '#101215', PL); if (h < .08) fill(rr(z > 0 ? e - .20 : -e + .10, lo + .19, .10, .022, .01), '#ff8a12', AMB); else { const p = new Path2D(); p.arc(z * (e - .15), lo + .18, .034, 0, 7); fill(p, '#dfe9f5', [.8, .55, 0]); } }); }
  // ---- rear
  view(720 + 1.0 * K, OY); const e = s.wide(R + .05, yg - .1) + (tl === 'tall' ? -.035 : .05), by = q.clad ? lo + .30 : lo + .05; fill(P([[-1, 0], [1, 0], [1, by], [e * .7, by + .03], [-e * .7, by + .03], [-1, by]]), '#16181b', PL);
  const ry = y => s.wide(s.k === 'sedan' ? s.xg : R + .22, y) - (s.k === 'box' || s.k === 'van' ? .13 : .115), g0 = (s.k === 'sedan' ? s.yd + .035 : yg + .055), g1 = s.k === 'sedan' ? H - .09 : H * q.yt - .075; fill(P([[-ry(g0), g0], [ry(g0), g0], [ry((g0 + g1) / 2) + .008, (g0 + g1) / 2], [ry(g1) - .02, g1 - .03], [ry(g1) * .5, g1, 0, g1], [-ry(g1) * .5, g1, -ry(g1) + .02, g1 - .03], [-ry((g0 + g1) / 2) - .008, (g0 + g1) / 2]]), '#080c11', GL);
  if (s.k !== 'sedan') { line(P([[0, g0 + .01], [.27, g0 + .075]]), '#050608', .016, PL); fill(rr(-.15, H * q.yt - .045, .30, .018, .008), '#ff1a22', RED); } else fill(rr(-.14, g0 + .012, .28, .016, .008), '#ff1a22', RED);
  mir(z => { const S = (x, w) => z > 0 ? x : -x - w;
    if (tl === 'bar') { fill(P([[z * e * .53, t0 + .02], [z * e, t0], [z * e, t1 + .01], [z * e * .53, t1 - .02]]), '#3a0308', [.9, 0, 0]); fill(P([[z * e * .55, t1 - .05], [z * e, t1 - .035], [z * e, t1 - .008], [z * e * .55, t1 - .028]]), '#ff1a22', RED); fill(P([[z * e * .60, t0 + .03], [z * e * .78, t0 + .025], [z * e * .80, t0 + .052], [z * e * .60, t0 + .056]]), '#ff8a12', AMB); }
    else if (tl === 'wide') { fill(P([[z * e * .46, t0 + .035], [z * e, t0], [z * e, t1 + .01], [z * e * .46, t1 - .02]]), '#3a0308', [.9, 0, 0]); fill(P([[z * e * .48, t1 - .052], [z * e, t1 - .045], [z * e, t1 - .006], [z * e * .48, t1 - .028]]), '#ff1a22', RED); fill(P([[z * e * .70, t0 + .025], [z * e, t0 + .015], [z * e, t0 + .055], [z * e * .70, t0 + .055]]), '#ff8a12', AMB); fill(rr(S(e * .52, e * .16), t0 + .035, e * .16, .035, .008), '#dfe4ea', [.8, 0, 0]); }
    else if (tl === 'tall') { const w = .115, x = e - w - .012; fill(rr(S(x, w + .06), t0, w + .06, t1 - t0, .03), '#3a0308', [.9, 0, 0]); fill(rr(S(x + .015, w + .04), t1 - (t1 - t0) * .46, w + .04, (t1 - t0) * .40, .02), '#ff1a22', RED); fill(rr(S(x + .015, w + .04), t0 + (t1 - t0) * .27, w + .04, (t1 - t0) * .22, .015), '#ff8a12', AMB); fill(rr(S(x + .015, w + .04), t0 + .02, w + .04, (t1 - t0) * .20, .015), '#dfe4ea', [.8, 0, 0]); }
    else { const w = e * .30, x = e - w; fill(P([[z * x, t0 + .03], [z * (x + w * .2), t0 - .005], [z * (e + .05), t0], [z * (e + .05), t1], [z * (x + w * .35), t1 + .005], [z * x, t1 - .07]]), '#3a0308', [.9, 0, 0]); fill(P([[z * (x + .02), t1 - .10], [z * (x + w * .38), t1 - .016], [z * (e + .05), t1 - .018], [z * (e + .05), t1 - .10]]), '#ff1a22', RED); fill(rr(S(x + w * .22, w), t0 + .062, w, .040, .01), '#ff8a12', AMB); fill(rr(S(x + w * .22, w), t0 + .014, w, .036, .01), '#dfe4ea', [.8, 0, 0]); }
    fill(rr(S(e * .68, .15), lo + .17, .15, .024, .010), '#d8141f', [.5, .35, 0]); });
  if (tl === 'bar') { fill(P([[-e * .52, t0 + .02], [e * .52, t0 + .02], [e * .52, t1 - .02], [-e * .52, t1 - .02]]), '#0d0f12', [.7, 0, 0]); line(P([[-e * .52, t1 - .045], [e * .52, t1 - .045]]), '#ff1a22', .012, RED); } else line(P([[-e * .40, (tl === 'tall' ? yg - .02 : t0 - .01)], [e * .40, (tl === 'tall' ? yg - .02 : t0 - .01)]]), '#9aa1aa', .014, CH);
  const lid = s.k === 'sedan' ? s.yd - .30 : lo + .33; line(P([[-e * .80, lid], [e * .80, lid]]), gap, .009, GAP); if (s.k !== 'sedan') mir(z => line(P([[z * e * .80, lid], [z * e * .82, g0 - .06]]), gap, .007, GAP)); else mir(z => line(P([[z * e * .80, lid], [z * e * .82, t0]]), gap, .007, GAP));
  if (q.clad) { fill(P([[-.44, lo + .17], [.44, lo + .17], [.38, lo + .06], [-.38, lo + .06]]), '#7d848c', [.55, 0, 0]); fill(P([[-.38, lo + .15], [.38, lo + .15], [.34, lo + .08], [-.34, lo + .08]]), '#1c1f23', PL); }
  const tex = c => { const t = new T.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }; return [tex(A), tex(B)];
}
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function bodyGeometry(s) {
  const N = 200, sil = s.cv.getSpacedPoints(N).slice(0, N), n = s.k === 'box' || s.k === 'van' ? 9 : 7, M = 26, raw = [], hl = s.L / 2;
  for (let i = 0; i <= 2000; i++) { const t = i / 2000 * Math.PI / 2; raw.push([Math.pow(Math.cos(t), 2 / n), Math.pow(Math.sin(t), 2 / n)]); }
  raw[0] = [1, 0]; raw[2000] = [0, 1]; const len = [0]; for (let i = 1; i < raw.length; i++) { const dx = raw[i][0] - raw[i - 1][0], dy = raw[i][1] - raw[i - 1][1], near = Math.min(raw[i][0], raw[i][1]) > .7 ? 3 : 1; len.push(len[i - 1] + Math.hypot(dx, dy) * near); }
  const ring = []; let j = 0; for (let i = 0; i <= M; i++) { const L = len[2000] * i / M; while (len[j] < L && j < 2000) j++; ring.push(raw[j]); }
  const Q = 2 * M + 1, v = [], idx = [], cy = Math.min(.80, s.yn - .06);
  for (let i = 0; i < N; i++) { const p = sil[i], cx = hl * .63 * Math.tanh(p.x * 1.23 / hl); for (let q = -M; q <= M; q++) { const [f, g] = ring[Math.abs(q)], x = cx + (p.x - cx) * f, y = cy + (p.y - cy) * f; v.push(x, y, Math.sign(q) * g * s.wide(x, y)); } }
  for (let i = 0; i < N; i++) for (let q = 0; q < Q - 1; q++) { const a = i * Q + q, b = ((i + 1) % N) * Q + q; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nn = g.attributes.normal, pp = g.attributes.position; let t = 0; for (let i = 0; i < pp.count; i += 37) t += nn.getY(i) * (pp.getY(i) - cy); if (t < 0) { for (let i = 0; i < idx.length; i += 3) { const w = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = w; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
/** m: the model, paint: a colour number, plate: the shared number plate picture */
export function makeCar(size, U, m, paint, plate) {
  const s = shape(m), [tCol, tMat] = atlas(size, s), car = new T.Group(), junk = [tCol, tMat], u = { ...U, tCol: { value: tCol }, tMat: { value: tMat }, paint: { value: new T.Color(paint) }, brake: { value: 0 }, lamps: { value: 1 }, fade: { value: 1 }, turnL: { value: 0 }, turnR: { value: 0 }, blink: { value: 0 }, wh: { value: new T.Vector4(s.wf, s.wr, s.r, s.hw - .28) }, arch: { value: s.arch }, edge: { value: s.F } };
  const O = { transparent: true, vertexShader: vert }; car.add(new T.Mesh(bodyGeometry(s), new T.ShaderMaterial({ uniforms: u, fragmentShader: graded(bodyFrag), ...O })));
  const mat = (c, gloss, metal) => new T.ShaderMaterial({ uniforms: { ...U, tint: { value: new T.Color(c) }, gloss: { value: gloss }, metal: { value: metal }, fade: u.fade }, fragmentShader: graded(plainFrag), side: T.DoubleSide, ...O });
  const rubber = mat(0x131416, .12, 0), black = mat(0x101114, .5, 0), alloy = mat(0x9aa1aa, .55, 1), dark = mat(0x08090a, 0, 0), coat = mat(paint, .8, 0), disc = mat(0x5a5f66, .5, 1), add = (g, mt, x, y, z, p = car) => { const o = new T.Mesh(g, mt); o.position.set(x, y, z); p.add(o); return o; };
  // wheels, drawn for a radius of .335
  const q = s.r / .335, ring = l => new T.LatheGeometry(l.map(p => new T.Vector2(p[0], p[1])), 40), tyre = ring([[.225, -.10], [.300, -.112], [.325, -.095], [.335, -.05], [.335, .05], [.325, .095], [.300, .112], [.225, .10]]), lip = ring([[.205, .02], [.215, .098], [.232, .106], [.236, .095]]);
  const sp = new T.Shape(); sp.moveTo(-.030, .02); sp.lineTo(-.062, .215); sp.lineTo(-.026, .222); sp.lineTo(0, .10); sp.lineTo(.026, .222); sp.lineTo(.062, .215); sp.lineTo(.030, .02); const spoke = new T.ExtrudeGeometry(sp, { depth: .028, bevelEnabled: true, bevelSize: .005, bevelThickness: .008, bevelSegments: 1 }), tz = s.hw - .115; car.wheels = []; car.r = s.r;
  for (const x of [s.wf, s.wr]) for (const z of [1, -1]) {
    const w = new T.Group(); w.position.set(x, s.r, z * tz); w.scale.set(q, q, Math.min(1, q)); if (z < 0) w.rotation.y = Math.PI; car.add(w); const g = new T.Group(); w.add(g); add(tyre, rubber, 0, 0, 0, g).rotation.x = Math.PI / 2; add(lip, alloy, 0, 0, 0, g).rotation.x = Math.PI / 2; add(new T.CylinderGeometry(.225, .225, .02, 32), dark, 0, 0, -.02, g).rotation.x = Math.PI / 2; add(new T.CylinderGeometry(.15, .15, .02, 28), disc, 0, 0, .005, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) add(spoke, alloy, 0, 0, .055, g).rotation.z = i * Math.PI * .4; add(new T.CylinderGeometry(.036, .042, .03, 20), black, 0, 0, .092, g).rotation.x = Math.PI / 2; g.dir = z; car.wheels.push(g);
    add(new T.CylinderGeometry(s.arch + .010, s.arch + .010, .50, 36, 1, true, 1.35, 3.6), dark, x, s.r, z * (tz - .13)).rotation.x = Math.PI / 2; add(new T.CircleGeometry(s.arch + .02, 36, 0, Math.PI), dark, x, s.r, z * (tz - .375));
  }
  const mx = s.xc - (s.k === 'van' ? .20 : .40), my = s.yb + .085, mz = s.wide(mx, my); for (const z of [1, -1]) { const a = add(new T.SphereGeometry(1, 20, 14), coat, mx, my, z * (mz + .135)); a.scale.set(.070, .070, .110); const c = add(new T.SphereGeometry(1, 16, 10), black, mx + .005, my - .025, z * (mz + .130)); c.scale.set(.072, .055, .107); add(new T.BoxGeometry(.05, .028, .12), black, mx + .01, my - .045, z * (mz + .04)).rotation.x = -z * .15; if (s.K.rails) { const y = x => s.roof(x) - .008, zz = x => s.wide(x, s.roof(x) - .06) - .075, x0 = s.xa - .06, x1 = s.xb - .22, n = 8, l = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; l.push(new T.Vector3(x, y(x) - (i % n ? 0 : .045) + .008, z * zz(x))); } add(new T.TubeGeometry(new T.CatmullRomCurve3(l), 32, .015, 8), black, 0, 0, 0); } }
  if (s.k !== 'sedan' && s.k !== 'van') { const xt = s.K.xt * s.L, yt = s.K.yt * s.H, w = (s.wide(xt, yt - .05) - .10) * 2, h = new T.Shape(); h.moveTo(xt + .20, yt + .038); h.quadraticCurveTo(xt, yt + .026, xt - .115, yt - .018); h.lineTo(xt - .108, yt - .036); h.quadraticCurveTo(xt - .05, yt - .028, xt + .02, yt - .035); h.lineTo(xt + .20, yt - .01); add(new T.ExtrudeGeometry(h, { depth: w, bevelEnabled: true, bevelSize: .010, bevelThickness: .03, bevelSegments: 3 }), coat, 0, 0, -w / 2); }
  { const x = s.xb + (s.k === 'sedan' ? .15 : .02), c = add(new T.ConeGeometry(.030, .065, 12), black, x, s.roof(x) + .012, 0); c.scale.x = 2; c.rotation.z = .5; }
  // number plates
  if (plate) { const pm = new T.ShaderMaterial({ uniforms: { pt: plate.pt, pk: plate.pk, day: U.day, fade: u.fade }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;varying vec2 q;uniform sampler2D pt;uniform float pk,day,fade;void main(){vec2 e=min(q,1.-q);vec3 c=pk>.5?texture2D(pt,q).rgb:mix(vec3(.86),vec3(.35),step(min(e.x*2.,e.y),.05));gl_FragColor=vec4(c*mix(.80,.96,day),fade);}', transparent: true, side: T.DoubleSide }), pg = new T.PlaneGeometry(.44, .19), yr = s.k === 'sedan' ? s.yd - .20 : s.K.tail === 'bar' ? s.yg - .29 : s.yg - .24, yf = s.lo + .27, x = s.back(yr) - .022, x2 = s.nose(yf) + .022, a = add(pg, pm, x, yr, 0), c = add(pg, pm, x2, yf, 0); a.rotation.y = -Math.PI / 2; c.rotation.y = Math.PI / 2; const lean = Math.atan2(s.back(yr + .08) - s.back(yr - .08), .16); a.rotation.order = 'YXZ'; a.rotation.x = -lean; }
  car.traverse(o => { if (o.isMesh) o.renderOrder = 6; }); car.u = u; car.s = s; car.free = () => { car.traverse(o => { if (o.isMesh) { o.geometry.dispose(); } }); junk.forEach(t => t.dispose()); }; car.paint = c => { u.paint.value.set(c); coat.uniforms.tint.value.set(c); }; return car;
}
