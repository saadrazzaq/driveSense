// Original compact SUV, modelled from code. Units are metres: x forward, y up, z right.
import * as T from 'three';
const WX = 1.27, WY = 0.335, ARCH = 0.392;
export const envGLSL = `
uniform vec3 eTop,eMid,eHor,eGnd,eGlow; uniform float eBox,eCity,eScroll;
vec3 env(vec3 d){
  float y=d.y;
  vec3 c=y>0.?mix(eHor,mix(eMid,eTop,smoothstep(.25,.95,y)),smoothstep(0.,.32,y)):mix(eHor,eGnd,smoothstep(0.,-.22,y));
  // studio soft boxes
  float a=smoothstep(.62,.70,y)*smoothstep(.985,.95,y)*smoothstep(.55,.45,abs(d.z));
  float b=smoothstep(.20,.26,y)*smoothstep(.46,.40,y)*smoothstep(.93,.85,abs(d.x));
  c+=eGlow*(a*1.0+b*.42)*eBox;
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
precision highp float; varying vec3 vP,vN,vW,vV; uniform sampler2D tCol,tMat; uniform vec3 paint,key; uniform float brake,lamps,fade,turnL,turnR,blink;
${envGLSL}
void main(){
  vec3 n0=normalize(vN),a=abs(n0); vec4 col=vec4(0.),mat=vec4(.55,0.,1.,1.);
  vec2 u1=vec2((vP.x+2.05)*400.,vP.y*400.)/2048.,u2=vec2((vP.x<0.?720.:0.)+(vP.z+.9)*400.,680.+vP.y*400.)/2048.;
  vec4 c1=texture2D(tCol,u1),m1=texture2D(tMat,u1),c2=texture2D(tCol,u2),m2=texture2D(tMat,u2);
  if(abs(vP.z)>.42&&vP.y<.8){vec2 q=vec2(abs(vP.x)-${WX.toFixed(3)},vP.y-${WY.toFixed(3)});if(dot(q,q)<${(ARCH*ARCH).toFixed(5)})discard;}
  if(a.z>.60){col=c1;mat=m1;}else if(a.x>.22){col=c2;mat=m2;}
  if(n0.y<-.45||vP.y<.27){col=vec4(.075,.08,.09,1.);mat=vec4(.1,0.,0.,1.);}
  vec3 N=normalize(vW),V=normalize(vV);
  float nv=clamp(-dot(N,V),0.,1.),fr=pow(1.-nv,4.);
  vec3 R=reflect(V,N); vec3 e=env(R);
  float d=.5+.5*dot(N,key); d=d*d;
  vec3 amb=mix(eGnd,eMid,.5+.5*N.y);
  vec3 base=mix(col.rgb,paint,mat.b);
  vec3 lit=base*(amb*.62+.12+d*.80*(eTop*.35+.42));
  lit+=mat.b*paint*pow(nv,4.)*.22;                       // depth of the metallic coat
  lit+=e*mat.r*(mix(.09,.95,fr)+mat.b*.07)*mix(vec3(1.),vec3(1.,.80,.82),mat.b*(1.-fr));
  float em=mat.g; vec3 glow=col.rgb*em;
  bool rear=vP.x<-1.2; bool front=vP.x>1.2;
  float k=rear?(.55+.9*brake+.35*lamps):(.25+1.1*lamps);
  if(col.g>.35&&col.g<.75&&col.b<.25&&em>.2){k=((vP.z<0.?turnL:turnR)*blink)*1.7+.06;}
  lit+=glow*k*1.25;
  gl_FragColor=vec4(lit,fade);
}`;
const plainFrag = `
precision highp float; varying vec3 vP,vN,vW,vV; uniform vec3 tint,key; uniform float gloss,metal,fade;
${envGLSL}
void main(){vec3 N=normalize(vW),V=normalize(vV);if(dot(N,V)>0.)N=-N;float nv=clamp(-dot(N,V),0.,1.),fr=pow(1.-nv,4.);
vec3 e=env(reflect(V,N));float d=.5+.5*dot(N,key);vec3 amb=mix(eGnd,eMid,.5+.5*N.y);
vec3 c=tint*(amb*.8+.16+d*d*.9*(eTop*.35+.45))*(1.-metal*.35)+e*gloss*mix(mix(.08,.7,metal),1.,fr)*mix(vec3(1.),tint*1.2,metal);
gl_FragColor=vec4(c,fade);}`;

function atlas(size) {
  const k = size / 2048, mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const A = mk(), B = mk(), a = A.getContext('2d'), b = B.getContext('2d');
  a.fillStyle = '#000'; a.fillRect(0, 0, size, size); b.fillStyle = 'rgb(140,0,255)'; b.fillRect(0, 0, size, size);
  // canvas textures are flipped, so v=0 is the bottom row
  const view = (ox, oy) => { for (const c of [a, b]) c.setTransform(400 * k, 0, 0, -400 * k, ox * k, size - oy * k); };
  const P = pts => { const p = new Path2D(); pts.forEach((q, i) => q.length === 2 ? (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])) : p.quadraticCurveTo(q[0], q[1], q[2], q[3])); return p; };
  const fill = (p, col, m) => { a.fillStyle = col; a.fill(p); b.fillStyle = `rgb(${m.map(v => Math.round(v * 255)).join(',')})`; b.fill(p); };
  const line = (p, col, w, m) => { for (const c of [a, b]) { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; } a.strokeStyle = col; a.stroke(p); b.strokeStyle = `rgb(${m.map(v => Math.round(v * 255)).join(',')})`; b.stroke(p); };
  const PL = [.10, 0, 0], GL = [1, 0, 0], CH = [.9, 0, 0], GAP = [.02, 0, 0], RED = [.5, .9, 0], WHT = [.6, 1, 0], AMB = [.5, .8, 0];
  const rr = (x, y, w, h, r) => { const p = new Path2D(); p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); return p; };
  // ---- side
  view(2.05 * 400, 0);
  fill(P([[-2.05, 0], [2.05, 0], [2.05, .36], [-2.05, .36]]), '#16181b', PL);
  for (const s of [1, -1]) { const p = new Path2D(); p.arc(s * WX, WY, .452, 0, 7); fill(p, '#16181b', PL); }
  line(P([[-.80, .43], [.80, .43]]), '#8d939b', .012, CH);
  const dlo = P([[.86, 1.035], [.62, 1.235], [.42, 1.395, .22, 1.468], [-.10, 1.515, -.45, 1.512], [-.95, 1.505, -1.22, 1.455], [-1.42, 1.40, -1.50, 1.25], [-1.52, 1.12, -1.40, 1.045]]);
  fill(dlo, '#07090c', [.55, 0, 0]);
  const win = (p) => fill(p, '#0a0f15', GL);
  win(P([[.60, 1.055], [.50, 1.265], [.36, 1.39, .20, 1.442], [.12, 1.462, .045, 1.472], [.045, 1.055]]));
  win(P([[-.045, 1.055], [-.045, 1.480], [-.40, 1.488, -.78, 1.472], [-.86, 1.055]]));
  win(P([[-.92, 1.06], [-.845, 1.468], [-1.10, 1.455, -1.24, 1.415], [-1.38, 1.36, -1.42, 1.24], [-1.43, 1.13, -1.34, 1.07]]));
  line(P([[.88, 1.03], [-1.40, 1.035]]), '#aeb4bb', .010, CH);
  const gap = '#160206';
  line(P([[.80, 1.02], [.86, .92, .86, .80], [.86, .62, .80, .50], [.76, .43]]), gap, .009, GAP);
  line(P([[0, 1.03], [-.01, .43]]), gap, .009, GAP);
  line(P([[-.90, 1.03], [-.93, .90, -.90, .80], [-.84, .66, -.79, .43]]), gap, .009, GAP);
  line(P([[-1.92, .60], [-1.68, .60]]), gap, .007, GAP); line(P([[1.68, .62], [1.92, .60]]), gap, .007, GAP);
  for (const x of [.10, -.80]) { fill(rr(x, .905, .19, .034, .017), '#2a0a10', [.3, 0, .4]); fill(rr(x + .004, .912, .182, .026, .013), '#000', [.75, 0, 1]); }
  fill(P([[1.66, .80], [1.78, .875], [2.05, .855], [2.05, .755], [1.84, .762]]), '#0c0f13', GL);
  fill(P([[1.71, .808], [1.80, .856], [2.05, .838], [2.05, .815], [1.82, .826]]), '#eaf3ff', WHT);
  fill(P([[-1.62, .985], [-1.74, 1.035], [-2.05, 1.03], [-2.05, .87], [-1.80, .885]]), '#3a0308', [.9, 0, 0]);
  fill(P([[-1.67, .985], [-1.75, 1.015], [-2.05, 1.01], [-2.05, .965], [-1.78, .968]]), '#ff1a22', RED);
  // ---- front
  view(.9 * 400, 680);
  const mir = (f) => { f(1); f(-1); };
  fill(P([[-.9, 0], [.9, 0], [.9, .33], [-.9, .33]]), '#16181b', PL);
  fill(P([[-.70, 1.075], [.70, 1.075], [.665, 1.20], [.60, 1.44], [.30, 1.515, 0, 1.515], [-.30, 1.515, -.60, 1.44], [-.665, 1.20]]), '#080c11', GL);
  line(P([[-.60, 1.09], [-.05, 1.12]]), '#050608', .014, PL); line(P([[-.02, 1.09], [.50, 1.12]]), '#050608', .014, PL);
  mir(s => line(P([[s * .52, .90], [s * .50, 1.06]]), gap, .007, GAP)); line(P([[-.60, .885], [.60, .885]]), gap, .008, GAP);
  fill(P([[-.86, .735], [-.40, .72], [.40, .72], [.86, .735], [.86, .865], [.44, .835], [-.44, .835], [-.86, .865]]), '#0c0f13', [.75, 0, 0]);
  mir(s => { fill(P([[s * .46, .808], [s * .86, .842], [s * .86, .816], [s * .48, .784]]), '#eaf3ff', WHT); for (let i = 0; i < 3; i++) { const p = new Path2D(); p.arc(s * (.54 + i * .10), .757 + i * .004, .024, 0, 7); fill(p, '#dfe9f5', [.8, .75, 0]); } });
  line(P([[-.40, .778], [.40, .778]]), '#7f868e', .010, CH);
  fill(P([[-.50, .60], [.50, .60], [.60, .40], [.52, .34], [-.52, .34], [-.60, .40]]), '#0a0c0e', PL);
  for (let i = 0; i < 4; i++) line(P([[-.50, .395 + i * .055], [.50, .395 + i * .055]]), '#30353b', .012, [.4, 0, 0]);
  mir(s => { fill(P([[s * .66, .56], [s * .84, .60], [s * .84, .42], [s * .70, .40]]), '#101215', PL); fill(rr(s > 0 ? .70 : -.80, .515, .10, .022, .01), '#ff8a12', AMB); });
  fill(rr(-.25, .455, .50, .115, .012), '#dfe2e6', [.2, 0, 0]); line(rr(-.235, .468, .47, .09, .008), '#8f959c', .006, [.2, 0, 0]);
  // ---- rear
  view(720 + .9 * 400, 680);
  fill(P([[-.9, 0], [.9, 0], [.9, .50], [.60, .53], [-.60, .53], [-.9, .50]]), '#16181b', PL);
  fill(P([[-.655, 1.125], [.655, 1.125], [.61, 1.32], [.56, 1.44], [.25, 1.465, 0, 1.465], [-.25, 1.465, -.56, 1.44], [-.61, 1.32]]), '#080c11', GL);
  line(P([[0, 1.135], [.27, 1.20]]), '#050608', .016, PL);
  fill(rr(-.15, 1.488, .30, .018, .008), '#ff1a22', RED);
  fill(P([[-.88, .865], [-.42, .895], [.42, .895], [.88, .865], [.88, 1.035], [.46, 1.01], [-.46, 1.01], [-.88, 1.035]]), '#0d0f12', [.7, 0, 0]);
  mir(s => {
    fill(P([[s * .47, .905], [s * .87, .880], [s * .87, 1.024], [s * .47, .998]]), '#3a0308', [.9, 0, 0]);
    fill(P([[s * .49, .966], [s * .86, .982], [s * .86, 1.010], [s * .49, .990]]), '#ff1a22', RED);
    fill(P([[s * .74, .966], [s * .70, .905], [s * .73, .903], [s * .775, .968]]), '#ff1a22', RED);
    fill(P([[s * .52, .915], [s * .67, .907], [s * .69, .935], [s * .52, .940]]), '#ff8a12', AMB);
    fill(rr(s > 0 ? .60 : -.76, .430, .16, .024, .010), '#d8141f', [.5, .35, 0]);
  });
  line(P([[-.46, .962], [.46, .962]]), '#ff1a22', .012, RED);
  line(P([[-.70, .575], [-.72, .80], [-.70, .87]]), gap, .007, GAP); line(P([[.70, .575], [.72, .80], [.70, .87]]), gap, .007, GAP); line(P([[-.70, .575], [.70, .575]]), gap, .008, GAP);
  fill(P([[-.34, .845], [.34, .845], [.31, .665], [-.31, .665]]), '#000', [.3, 0, .55]);
  fill(rr(-.25, .695, .50, .115, .012), '#dfe2e6', [.2, 0, 0]); line(rr(-.235, .708, .47, .09, .008), '#8f959c', .006, [.2, 0, 0]);
  fill(P([[-.44, .40], [.44, .40], [.38, .29], [-.38, .29]]), '#7d848c', [.55, 0, 0]); fill(P([[-.38, .380], [.38, .380], [.34, .31], [-.34, .31]]), '#1c1f23', PL);
  const tex = c => { const t = new T.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };
  return [tex(A), tex(B)];
}
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function bodyGeometry() {
  const pts = [[1.70, .23], [1.90, .30], [1.975, .42], [1.985, .60], [1.965, .76], [1.89, .88], [1.70, .955], [1.35, 1.01], [1.04, 1.055], [.93, 1.085], [.66, 1.265], [.38, 1.445], [.16, 1.535], [-.15, 1.585], [-.60, 1.605], [-1.10, 1.590], [-1.50, 1.550], [-1.72, 1.510], [-1.795, 1.455], [-1.83, 1.30], [-1.875, 1.12], [-1.925, 1.03], [-1.955, .92], [-1.965, .75], [-1.985, .58], [-1.975, .42], [-1.90, .29], [-1.70, .23], [-.6, .215], [.6, .215]].map(p => new T.Vector3(p[0], p[1], 0));
  const cv = new T.CatmullRomCurve3(pts, true, 'centripetal'), N = 190, sil = cv.getSpacedPoints(N).slice(0, N);
  const n = 7, M = 26, raw = [];
  for (let i = 0; i <= 2000; i++) { const t = i / 2000 * Math.PI / 2; raw.push([Math.pow(Math.cos(t), 2 / n), Math.pow(Math.sin(t), 2 / n)]); }
  raw[0] = [1, 0]; raw[2000] = [0, 1]; const len = [0]; for (let i = 1; i < raw.length; i++) { const dx = raw[i][0] - raw[i - 1][0], dy = raw[i][1] - raw[i - 1][1]; const near = Math.min(raw[i][0], raw[i][1]) > .7 ? 3 : 1; len.push(len[i - 1] + Math.hypot(dx, dy) * near); }
  const ring = []; let j = 0; for (let i = 0; i <= M; i++) { const L = len[2000] * i / M; while (len[j] < L && j < 2000) j++; ring.push(raw[j]); }
  const W = (x, y) => {
    let w = .795 + .055 * ss(.25, .62, y); w -= .045 * ss(.90, 1.04, y); w -= Math.max(0, y - 1.02) * .30;
    w += .010 * Math.exp(-Math.pow((y - .87) / .05, 2));
    w *= 1 - .115 * Math.pow(Math.max(0, (x - 1.15) / .85), 2) - .075 * Math.pow(Math.max(0, (-x - 1.2) / .8), 2);
    const r = Math.min(Math.hypot(x - WX, y - WY), Math.hypot(x + WX, y - WY)); w += .028 * Math.exp(-Math.pow((r - .42) / .10, 2)) * (y > .3 ? 1 : 0);
    return w;
  };
  const K = 2 * M + 1, v = [], idx = [];
  for (let i = 0; i < N; i++) {
    const p = sil[i], cx = 1.25 * Math.tanh(p.x * .62), cy = .80;
    for (let q = -M; q <= M; q++) { const [f, g] = ring[Math.abs(q)], x = cx + (p.x - cx) * f, y = cy + (p.y - cy) * f; v.push(x, y, Math.sign(q) * g * W(x, y)); }
  }
  for (let i = 0; i < N; i++) for (let q = 0; q < K - 1; q++) { const a = i * K + q, b = ((i + 1) % N) * K + q; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  // make sure normals point outwards
  const nn = g.attributes.normal, pp = g.attributes.position; let s = 0; for (let i = 0; i < pp.count; i += 37) s += nn.getY(i) * (pp.getY(i) - .8);
  if (s < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
export function makeCar(size, U) {
  const [tCol, tMat] = atlas(size), car = new T.Group();
  const u = { ...U, tCol: { value: tCol }, tMat: { value: tMat }, paint: { value: new T.Color(0x70091c) }, brake: { value: 0 }, lamps: { value: 1 }, fade: { value: 1 }, turnL: { value: 0 }, turnR: { value: 0 }, blink: { value: 0 } };
  car.add(new T.Mesh(bodyGeometry(), new T.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: bodyFrag })));
  const M = (c, gloss, metal) => new T.ShaderMaterial({ uniforms: { ...U, tint: { value: new T.Color(c) }, gloss: { value: gloss }, metal: { value: metal }, fade: u.fade }, vertexShader: vert, fragmentShader: plainFrag, side: T.DoubleSide });
  const rubber = M(0x131416, .12, 0), black = M(0x101114, .5, 0), alloy = M(0x9aa1aa, .55, 1), dark = M(0x08090a, 0, 0), red = M(0x70091c, .8, 0), disc = M(0x5a5f66, .5, 1);
  const add = (g, m, x, y, z, p = car) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  // wheels
  const tyre = new T.LatheGeometry([[.225, -.10], [.300, -.112], [.325, -.095], [.335, -.05], [.335, .05], [.325, .095], [.300, .112], [.225, .10]].map(p => new T.Vector2(p[0], p[1])), 40);
  const lip = new T.LatheGeometry([[.205, .02], [.215, .098], [.232, .106], [.236, .095]].map(p => new T.Vector2(p[0], p[1])), 40);
  const sp = new T.Shape(); sp.moveTo(-.030, .02); sp.lineTo(-.062, .215); sp.lineTo(-.026, .222); sp.lineTo(0, .10); sp.lineTo(.026, .222); sp.lineTo(.062, .215); sp.lineTo(.030, .02);
  const spoke = new T.ExtrudeGeometry(sp, { depth: .028, bevelEnabled: true, bevelSize: .005, bevelThickness: .008, bevelSegments: 1 });
  car.wheels = [];
  for (const x of [WX, -WX]) for (const s of [1, -1]) {
    const w = new T.Group(); w.position.set(x, WY, s * .735); if (s < 0) w.rotation.y = Math.PI; car.add(w); const r = new T.Group(); w.add(r);
    const t = add(tyre, rubber, 0, 0, 0, r); t.rotation.x = Math.PI / 2; const l = add(lip, alloy, 0, 0, 0, r); l.rotation.x = Math.PI / 2;
    const dd = add(new T.CylinderGeometry(.225, .225, .02, 32), dark, 0, 0, -.02, r); dd.rotation.x = Math.PI / 2; const br = add(new T.CylinderGeometry(.15, .15, .02, 28), disc, 0, 0, .005, r); br.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const k = add(spoke, alloy, 0, 0, .055, r); k.rotation.z = i * Math.PI * .4; }
    const hub = add(new T.CylinderGeometry(.036, .042, .03, 20), black, 0, 0, .092, r); hub.rotation.x = Math.PI / 2; r.dir = s; car.wheels.push(r);
    const well = add(new T.CylinderGeometry(ARCH + .010, ARCH + .010, .50, 36, 1, true, 1.35, 3.6), dark, x, WY, s * .605); well.rotation.x = Math.PI / 2; add(new T.CircleGeometry(ARCH + .02, 36, 0, Math.PI), dark, x, WY, s * .36);
  }
  for (const s of [1, -1]) {
    const m = add(new T.SphereGeometry(1, 20, 14), red, .60, 1.10, s * .945); m.scale.set(.075, .070, .115); const c = add(new T.SphereGeometry(1, 16, 10), black, .605, 1.075, s * .940); c.scale.set(.077, .055, .112);
    const arm = add(new T.BoxGeometry(.05, .028, .12), black, .61, 1.055, s * .85); arm.rotation.x = -s * .15;
    const rail = new T.CatmullRomCurve3([[.10, 1.51, .545], [.02, 1.555, .545], [-.5, 1.597, .553], [-1.1, 1.582, .548], [-1.40, 1.545, .535], [-1.46, 1.505, .535]].map(p => new T.Vector3(p[0], p[1], s * p[2]))); add(new T.TubeGeometry(rail, 32, .016, 8), black, 0, 0, 0);
  }
  // roof spoiler
  const sh = new T.Shape(); sh.moveTo(-1.52, 1.552); sh.quadraticCurveTo(-1.72, 1.535, -1.845, 1.492); sh.lineTo(-1.838, 1.474); sh.quadraticCurveTo(-1.78, 1.482, -1.70, 1.475); sh.lineTo(-1.52, 1.50);
  const sg = new T.ExtrudeGeometry(sh, { depth: .98, bevelEnabled: true, bevelSize: .010, bevelThickness: .03, bevelSegments: 3 }); add(sg, red, 0, 0, -.49);
  const ant = add(new T.ConeGeometry(.032, .07, 12), black, -1.32, 1.60, 0); ant.scale.x = 2; ant.rotation.z = .5;
  car.u = u; return car;
}
