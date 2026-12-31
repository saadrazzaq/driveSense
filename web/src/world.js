// The scenes: night city, dusk road, clear road and studio. Everything is drawn from code.
import * as T from 'three';
import { makeCar } from './car.js';
import { model, colour, PICS, picFile } from './models.js';
import { Live } from './live.js';
import { Signs } from './signs.js';
import { Fx, graded, NOISE_GL, ENV_GL, GRADE_GL } from './fx.js';
import PHOTOS from 'car-photos';
import CAMS from './car/cams.json';
// colours of the photo in each scene: tint, lamps, street light
const GRADE = { live: [1.10, 1.08, 1.09, .5, 0], city: [1.04, 1.0, 1.05, .8, .55], dusk: [1.10, 1.03, 1.04, .4, 0], clear: [1.12, 1.12, 1.12, .1, 0], studio: [1.04, 1.0, 1.10, .5, 0], liquid: [1.10, .98, 1.04, .7, 0], carbon: [1.0, 1.0, 1.04, .8, 0], pearl: [1.14, 1.12, 1.12, .2, 0] };
T.ColorManagement.enabled = false;
const C = h => new T.Color(h), P = 168;
export const LOOK = {
  city: { eTop: 0x39406a, eMid: 0x3d446c, eHor: 0x6b5262, eGnd: 0x0b0b12, eGlow: 0xffffff, box: 0, city: 1, fog: 0x141226, far: 150, sky0: 0x070918, sky1: 0x2a1f3a, road: 0x1b1c24, walk: 0x24242e, line: 0xcfd2dc, night: 1, cam: [-7.9, 4.1, .35], look: [7.5, .75, .35], fov: 47, key: [-.2, .9, .3] },
  dusk: { eTop: 0x2f3068, eMid: 0x8a5a88, eHor: 0xf2a07c, eGnd: 0x1c1830, eGlow: 0xffffff, box: 0, city: 0, fog: 0x8a5878, far: 230, sky0: 0x262659, sky1: 0xf0936c, road: 0x342c42, walk: 0x2e2744, line: 0xffe2cf, night: .55, cam: [-7.4, 2.7, .25], look: [8, 1.15, .25], fov: 44, key: [.75, .5, .35] },
  clear: { eTop: 0xffffff, eMid: 0xdfe4ea, eHor: 0xf4f6f8, eGnd: 0x7d848d, eGlow: 0xffffff, box: .5, city: 0, fog: 0xe9ecf0, far: 125, sky0: 0xdfe5ec, sky1: 0xeef0f3, road: 0xb4bcc5, walk: 0xdadee3, line: 0xffffff, night: 0, cam: [-8.2, 4.0, .3], look: [7.5, .7, .3], fov: 42, key: [.2, .9, .4] },
  studio: { eTop: 0xe4def6, eMid: 0x7a72a6, eHor: 0xb9aede, eGnd: 0x1d1932, eGlow: 0xffffff, box: .95, city: 0, fog: 0x4b4478, far: 60, sky0: 0x15132b, sky1: 0x8d82bd, road: 0x3b3562, walk: 0x3b3562, line: 0xffffff, night: .25, cam: [6.1, 1.85, 4.9], look: [0, .62, 0], fov: 27, key: [.4, .8, .45], st: 1, wide: .50 }
};
LOOK.live = { ...LOOK.dusk, eTop: 0x59647e, eMid: 0x4a5468, eHor: 0x7a8498, eGnd: 0x10151f, fog: 0x161a2a, far: 235, sky0: 0x070918, sky1: 0x232a44, road: 0x2a2b30, walk: 0x3a342f, line: 0x9da0a8, night: .9, cam: [-9.5, 5.2, 0], look: [9, .4, 0], fov: 46, key: [.2, .9, .3] };
LOOK.liquid = { ...LOOK.studio, eTop: 0xffd9d2, eMid: 0x8a4a78, eHor: 0xf08a78, eGnd: 0x241436, sky0: 0x1a1038, sky1: 0xb0305a, road: 0x4a2358, full: 1, wide: .50, foot: .665 };
LOOK.carbon = { ...LOOK.studio, eTop: 0xe8ebf0, eMid: 0x4c5158, eHor: 0x888f98, eGnd: 0x08090a, sky0: 0x050607, sky1: 0x24282d, road: 0x101215, cam: [6.6, 1.5, 4.5], shot: 'rear34', x: .66, wide: .40, foot: .70 };
LOOK.pearl = { ...LOOK.studio, eTop: 0xffffff, eMid: 0xd9dadd, eHor: 0xf6f3f0, eGnd: 0x8c8a8a, sky0: 0xe3e1e0, sky1: 0xffffff, road: 0xf0eeed, night: 0, light: 1, wide: .50, foot: .70 };
// The other half of the day. Clear Road and Pearl are drawn for the day above, all others for the night.
const BRIGHT = { eTop: 0xffffff, eMid: 0xdfe4ea, eHor: 0xf4f6f8, eGnd: 0x7d848d, night: 0 };
const OTHER = {
  city: { ...BRIGHT, city: 0, fog: 0xdfe6ec, sky0: 0x8fb4d8, sky1: 0xe6edf2, road: 0x8d949c, walk: 0xb9bfc5, line: 0xffffff },
  dusk: { ...BRIGHT, fog: 0xd5e2ea, sky0: 0x5d9bd6, sky1: 0xdcebf4, road: 0x858c92, walk: 0x8da178, line: 0xffffff },
  live: { ...BRIGHT, fog: 0xd8e2e9, far: 265, sky0: 0x5d9bd6, sky1: 0xdcebf4, road: 0x8b8a87, walk: 0xbcab8e, line: 0xffffff },
  studio: { ...BRIGHT, sky0: 0xd3cdea, sky1: 0xf6f4fc, road: 0xd2cbea, walk: 0xd2cbea },
  liquid: { ...BRIGHT, sky0: 0xf3dfe6, sky1: 0xffffff, road: 0xe9bccb },
  carbon: { ...BRIGHT, sky0: 0xc3c9cf, sky1: 0xf3f5f7, road: 0xd3d8dd },
  clear: { eTop: 0x59647e, eMid: 0x4a5468, eHor: 0x7a8498, eGnd: 0x10151f, fog: 0x15181e, sky0: 0x080a0e, sky1: 0x1f242c, road: 0x2c323a, walk: 0x1b1f25, line: 0xdfe5ec, night: .85 },
  pearl: { eTop: 0xd9d4d6, eMid: 0x5a5356, eHor: 0x8d8487, eGnd: 0x100e0f, sky0: 0x141213, sky1: 0x4a4346, road: 0x2b2729, night: .3 }
}, DAYTIME = { clear: 1, pearl: 1 }, GRADE2 = { clear: [1.09, 1.08, 1.09, .5, 0], pearl: [1.04, 1.0, 1.04, .5, 0] };
// the number plate: photo place to plate place, worked out from its four corners
const PLATE = `uniform mat3 pm;uniform sampler2D pt;uniform float pk;vec3 plate(vec3 o,vec2 v,vec3 tint){if(pk<.5)return o;vec3 q=pm*vec3(v,1.);q.xy/=q.z;vec2 e=smoothstep(vec2(-.012,-.02),vec2(.004,.008),q.xy)*smoothstep(vec2(1.012,1.02),vec2(.996,.992),q.xy);if(e.x*e.y<=0.)return o;return mix(o,texture2D(pt,clamp(q.xy,0.,1.)).rgb*dot(tint,vec3(.33))*.86*(.90+.10*q.y),e.x*e.y);}`;
const CORNERS = { back: [[638, 799], [888, 799], [888, 926], [638, 926]], front34: [[217, 626], [342, 630], [344, 728], [217, 719]], rear34: [[1085, 1208], [1261, 1152], [1270, 1236], [1099, 1298]] };
const plane = (n, c) => homog(CORNERS[n].map(p => [(p[0] / 3 - c.sx) / c.sw, 1 - (p[1] / 3 - c.sy) / c.sh]));
function homog(P) { const Q = [[0, 1], [1, 1], [1, 0], [0, 0]], A = []; P.forEach(([x, y], i) => { const [u, v] = Q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }); for (let i = 0; i < 8; i++) { let b = i; for (let j = i; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[b][i])) b = j; [A[i], A[b]] = [A[b], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } } const h = A.map((a, i) => a[8] / a[i]); return new T.Matrix3().set(h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1); }
const BACK = `precision highp float;varying vec2 v;${PLATE}uniform sampler2D col,msk;uniform vec3 tint;uniform float lampK,brake,sweep,uScroll,tl,tr,roll,fast;
// the back of a rolling tyre: tread blocks come up from the road and go under the bumper
float tyre(vec2 q){float x=q.x<.5?(q.x-.0176)/.1425:(.9866-q.x)/.1308;if(x<0.||x>1.||q.y>.172)return -1.;return x;}
void main(){vec4 m=texture2D(msk,v);if(m.r<.01)discard;vec3 c=texture2D(col,v).rgb,o=c*tint;float l=dot(c,vec3(.3,.59,.11));o=mix(o,o*o*1.45,.40);float wine=smoothstep(.10,.30,c.r-max(c.g,c.b))*(1.-m.g);o*=mix(vec3(1.),vec3(.84,.66,.80),wine);
 float x=tyre(v);if(x>=0.){float sn=clamp((.2143-v.y)/.208,-1.,1.),S=.335*asin(sn),rib=floor(x*5.),e=abs(x-.5);float t=fract((S+roll)/.058+rib*.37+e*.55),b=smoothstep(.0,.07,t)*smoothstep(.36,.29,t);float side=smoothstep(.0,.05,x)*smoothstep(1.,.95,x),up=smoothstep(.172,.150,v.y);
  vec3 r=o*1.5+vec3(.050,.050,.055);r*=1.-b*mix(.80,.50,fast)*side;r+=vec3(.07)*smoothstep(.36,.46,t)*smoothstep(.62,.5,t)*side*mix(1.,.6,fast);o=mix(o,r,up);}
 o=plate(o,v,tint);
 float s=fract(uScroll/28.)*1.9-.45,w=exp(-pow((v.y-1.2+s*1.1)*4.2,2.));o+=sweep*w*(c*vec3(1.,.72,.45)*.42+vec3(1.,.75,.5)*smoothstep(.35,.9,l)*.14);
 float third=step(.80,v.y),on=third>.5?brake:max(lampK*.8,brake);o=mix(o,o*vec3(.55,.40,.40),m.g*(1.-on)*(1.-third*.4));o+=((c+.06)*(lampK*.55*(1.-third)+brake*1.15)+vec3(1.,.09,.05)*(brake*.58+lampK*.16*(1.-third)))*m.g;
 o=mix(o,vec3(1.,.56,.08)*(.72+.75*l),clamp(m.b*1.5,0.,1.)*(v.x<.5?tl:tr));gl_FragColor=vec4(o,m.r);}`;
// the same for the other cars: a photo without its colour, so that every paint fits
const PAINTED = `precision highp float;varying vec2 v;${PLATE}uniform sampler2D col,msk;uniform vec3 tint,paint,tyY;uniform vec4 tyX;uniform float lampK,brake,sweep,uScroll,tl,tr,roll,fast,third,rf,rad,orig;
void main(){vec4 m=texture2D(msk,v);if(m.r<.01)discard;float y=clamp(v.y,.003,.997);vec3 c=texture2D(col,vec2(v.x,.5+y*.5)).rgb,d=texture2D(col,vec2(v.x,y*.5)).rgb;float dark=dot(paint,vec3(.33)),lum=clamp(dark*1.43,0.,1.),g=pow(d.g*2.,mix(1.7,1.,lum));vec3 p=paint*g*1.02+d.b*mix(.45,.9,lum)+(1.-lum)*.05*clamp(d.g*2.-.75,0.,1.);p=min(p,.80)+max(p-.80,0.)*.42;c=mix(min(c,.86),p,d.r*(1.-orig));float l=dot(c,vec3(.3,.59,.11));vec3 o=c*tint;
 if(v.y<tyY.x){float x=v.x<.5?(v.x-tyX.x)/(tyX.y-tyX.x):(tyX.w-v.x)/(tyX.w-tyX.z);if(x>0.&&x<1.){float sn=clamp((tyY.y+tyY.z-v.y)/tyY.z,-1.,1.),S=rad*asin(sn),rib=floor(x*5.),e=abs(x-.5);float t=fract((S+roll)/.058+rib*.37+e*.55),b=smoothstep(.0,.07,t)*smoothstep(.36,.29,t),side=smoothstep(.0,.05,x)*smoothstep(1.,.95,x),up=smoothstep(tyY.x,tyY.x-.02,v.y);
  vec3 r=o*1.3+vec3(.040,.040,.045);r*=1.-b*mix(.55,.38,fast)*side;r+=vec3(.04)*smoothstep(.36,.46,t)*smoothstep(.62,.5,t)*side*mix(1.,.6,fast);o=mix(o,r,up);}}
 o=plate(o,v,tint);float s=fract(uScroll/28.)*1.9-.45,w=exp(-pow((v.y-1.2+s*1.1)*4.2,2.));o+=sweep*w*(c*vec3(1.,.72,.45)*.42+vec3(1.,.75,.5)*smoothstep(.35,.9,l)*.14);
 float th=step(third,v.y),on=th>.5?brake:max(lampK*.8,brake);o=mix(o,o*vec3(.60,.42,.42),m.g*(1.-on)*(1.-th*.2));o+=((c+.06)*(lampK*.50*(1.-th)+brake*1.10)+vec3(1.,.09,.05)*(brake*.55+lampK*.16*(1.-th)))*m.g;
 o=mix(o,vec3(1.,.56,.08)*(.72+.75*l),clamp(m.b*1.5,0.,1.)*(v.x<.5?tl:tr));gl_FragColor=vec4(o,m.r*(rf>0.?rf*smoothstep(.62,.0,v.y):1.));}`;
const bend = `uniform float uBend,uScroll,uOff; vec3 bendP(vec3 p){float x=max(p.x,0.);p.z+=uBend*x*x;return p;}`;
const fogG = `uniform vec3 fogC;uniform float fogF;float fogA(float d){return 1.-exp(-d*d/(fogF*fogF)*2.2);}`;
const shot = f => 'precision highp float;' + graded(f.replace('precision highp float;', ''));
export class World {
  constructor(canvas, texSize) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: true });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false;
    const u = this.u = { eTop: { value: C(0) }, eMid: { value: C(0) }, eHor: { value: C(0) }, eGnd: { value: C(0) }, eGlow: { value: C(0) }, eBox: { value: 0 }, eCity: { value: 0 }, eScroll: { value: 0 }, key: { value: new T.Vector3(0, 1, 0) }, uBend: { value: 0 }, uScroll: { value: 0 }, uOff: { value: 0 }, fogC: { value: C(0) }, fogF: { value: 100 }, sky0: { value: C(0) }, sky1: { value: C(0) }, roadC: { value: C(0) }, walkC: { value: C(0) }, lineC: { value: C(0) }, night: { value: 0 }, brake: { value: 0 }, mode: { value: 0 }, aspect: { value: 1.7 }, uYaw: { value: 0 }, limitHot: { value: 0 }, uHz: { value: .548 }, haze: { value: 0 }, uT: { value: 0 }, lampU: { value: 0 }, tl: { value: 0 }, tr: { value: 0 }, uDrive: { value: 0 }, uFront: { value: 0 }, day: { value: 0 } };
    this.cam = new T.PerspectiveCamera(45, 1.7, .2, 600); this.scene = new T.Scene(); this.o = new T.Camera();
    this.car = null; this.texSize = texSize;
    this.photo = null; this.dist = 0; this.yaw = 0; this.bendT = 0; this.mode = '';
    this.fxs = new Fx(u, () => { this.fxs.check(); if (this.onphoto) this.onphoto(); }); this.fxq = 2; this.u.uT2 = { value: 0 }; this.sky(); this.ground(); this.city(); this.trees(); this.studio(); this.shadow(); this.real = false; this.shot = 'back'; this.shots = {}; this.lights = { head: 0, left: 0, right: 0, rev: 0 }; this.photos(); this.live = new Live(this); this.lift = 0; this.high = false; this.rain = 0; this.fog = 0; this.panel = 0; this.halo(); this.weather(); this.particles();
  }
  lean(v, f, o = {}) { const cut = t => t.replace(/uniform float ([^;]*);/g, (a, l) => { const k = l.split(',').filter(n => !/^(mode|day)$/.test(n.trim())); return k.length ? 'uniform float ' + k.join(',') + ';' : ''; }), m = this.mat(v, 'const float mode=MODE,day=DAY,LV=LEVEL;' + cut(f), o); m.defines = { MODE: '0.', DAY: '0.', LEVEL: '2.' }; (this.leans = this.leans || []).push(m); return m; }
  tune() { const u = this.u, f = n => n.toFixed(1), k = [f(u.mode.value), f(u.day.value), f(this.fxq)], key = k.join(); if (key === this.tuned) return; this.tuned = key; for (const m of this.leans) { m.defines = { MODE: k[0], DAY: k[1], LEVEL: k[2] }; m.needsUpdate = true; } }
  mat(v, f, o = {}) { return new T.ShaderMaterial({ uniforms: o.own ? { ...this.u, ...o.own } : this.u, vertexShader: v, fragmentShader: 'precision highp float;' + (o.raw ? f : graded(f)), transparent: !!o.t, depthWrite: !o.t, depthTest: !o.nd, blending: o.add ? T.AdditiveBlending : T.NormalBlending, side: o.side || T.FrontSide }); }
  sky() {
    const m = this.lean(`varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`, `varying vec2 v;uniform sampler2D skyT;uniform vec4 ray;uniform float skyOn,skyK,skyR;uniform vec3 sky0,sky1;uniform float day,mode,aspect,uYaw,uBend,uHz,haze,uT;uniform vec3 fogC;
float h(float n){return fract(sin(n*127.1)*43758.5);}float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
vec3 dome(vec2 q){vec3 d=normalize(vec3(1.,q.y*ray.z+ray.w,q.x*ray.x+ray.y));float el=asin(clamp(d.y,0.,1.))*.63661977,az=atan(d.z,d.x)*.15915494;vec3 t=texture2D(skyT,vec2(fract(az*1.35+skyR),.012+el*.976*1.25)).rgb*skyK;return t/(1.+t*.16);}
void main(){float y=v.y*.5+.5;vec2 p=vec2(v.x*aspect,v.y);vec3 c;if(mode>6.5&&y<uHz-.02){gl_FragColor=vec4(sky1,1.);return;}
 if(skyOn>.5&&(mode<2.5||mode>6.5)){c=dome(v);float hz=uHz,up=smoothstep(hz,hz+.30,y);if(mode<.5)c=mix(c*mix(.55,1.,day),sky1,(1.-up)*mix(.75,.35,day));else if(mode<1.5){if(y<hz+.37){float x=p.x+uBend*60.;float r0=hz+.12+.17*ns(x*1.1+13.)+.05*ns(x*3.7)+.015*ns(x*13.),r1=hz+.06+.12*ns(x*1.7+3.)+.045*ns(x*5.1)+.012*ns(x*19.),r2=hz+.018+.06*ns(x*2.6+9.)+.022*ns(x*9.)+.006*ns(x*37.);
  vec3 hazeC=mix(vec3(.80,.48,.52),vec3(.74,.84,.92),day);float n=y<r1+.01&&LV>.5?ns(p.x*26.+y*60.)*.5+ns(p.x*61.-y*110.)*.5:.5;
  c=mix(mix(hazeC,mix(vec3(.46,.30,.46),vec3(.52,.65,.76),day),smoothstep(hz,r0,y)),c,smoothstep(r0-.0015,r0+.0015,y));c=mix(mix(hazeC*.96,mix(vec3(.30,.19,.34),vec3(.36,.50,.52),day),smoothstep(hz,r1,y))*(.95+.10*n),c,smoothstep(r1-.0015,r1+.0015,y));c=mix(mix(vec3(.20,.13,.24),vec3(.27,.38,.24),day)*(.80+.40*n)+hazeC*.12,c,smoothstep(r2-.0015,r2+.0015,y));}}
  else if(mode<2.5)c=mix(sky1,c,up*.92);if(mode>.5&&mode<1.5&&day<.5&&y>hz+.05)c=c*mix(vec3(1.10,.80,.72),vec3(.62,.60,.86),smoothstep(hz+.10,1.,y));if(mode>6.5)c=mix(sky1,c,up*mix(.85,.70,day));
  c=mix(c,fogC,haze*smoothstep(uHz+.55,uHz+.05,y));gl_FragColor=vec4(c,1.);return;}
 if(mode<.5){c=mix(sky1,sky0,smoothstep(.5,.95,y));vec2 g=p*46.;vec2 i=floor(g);float s=h(i.x+i.y*57.);c+=step(.975,s)*smoothstep(.10,.0,length(fract(g)-.5))*.55*smoothstep(.6,1.,y)*(1.-day);}
 else if(mode<1.5&&day>.5){float hz=uHz;c=mix(sky1,sky0,smoothstep(hz,1.05,y));float x=p.x+uBend*60.,cl=ns(p.x*1.3+uT*.2+2.)*.6+ns(p.x*3.7+7.)*.4;c=mix(c,vec3(1.),.75*smoothstep(.45,.85,cl)*smoothstep(.10,.0,abs(y-hz-.34-.03*cl)));
  float r1=hz+.075+.15*ns(x*1.5+3.)+.05*ns(x*4.3)+.012*ns(x*17.),r2=hz+.02+.075*ns(x*2.3+9.)+.02*ns(x*9.);c=mix(mix(vec3(.74,.83,.86),vec3(.50,.64,.68),smoothstep(r1-.14,r1,y)),c,smoothstep(r1-.0015,r1+.0015,y));c=mix(vec3(.47,.60,.46),c,smoothstep(r2-.0015,r2+.0015,y));}
 else if(mode<1.5){float hz=uHz;c=mix(sky1,mix(vec3(.55,.30,.50),sky0,smoothstep(hz+.112,hz+.452,y)),smoothstep(hz,hz+.232,y));
  float sun=length(p-vec2(.50,hz*2.-1.+.264));c+=vec3(1.,.72,.42)*exp(-sun*3.4)*.55;c=mix(vec3(1.,.90,.70),c,smoothstep(.085,.09,sun));
  float x=p.x+uBend*60.;float r1=hz+.075+.15*ns(x*1.5+3.)+.05*ns(x*4.3)+.012*ns(x*17.),r2=hz+.02+.075*ns(x*2.3+9.)+.02*ns(x*9.);
  c=mix(mix(vec3(.60,.36,.52),vec3(.42,.27,.47),smoothstep(r1-.14,r1,y)),c,smoothstep(r1-.0015,r1+.0015,y));
  c=mix(vec3(.30,.20,.38),c,smoothstep(r2-.0015,r2+.0015,y));}
 else if(mode<2.5){c=mix(sky1,sky0,smoothstep(.55,1.,y));}
 else if(mode>3.5&&mode<4.5){ // liquid: slow streams folded into each other
  vec2 q=p*1.15;float t=uT;q+=.42*vec2(sin(q.y*1.7+t*.9),cos(q.x*1.4-t*.7));q+=.30*vec2(sin(q.y*2.9-t*1.2+1.3),cos(q.x*3.1+t*.8));q+=.17*vec2(sin(q.y*5.3+t*1.4),cos(q.x*4.7-t*1.1));
  float a=.5+.5*sin(q.x*2.1+q.y*1.3),b=.5+.5*sin(q.y*2.7-q.x*1.1+2.),e=.5+.5*sin((q.x+q.y)*3.4+t*.5);
  c=mix(vec3(.085,.055,.20),vec3(.50,.07,.20),smoothstep(.2,.85,a));c=mix(c,vec3(.93,.40,.34),smoothstep(.62,1.,b)*.72);c=mix(c,vec3(.13,.32,.62),smoothstep(.6,1.,1.-a)*smoothstep(.35,.9,e)*.8);
  float g=sin(q.x*4.2+q.y*3.1);c+=vec3(1.,.80,.82)*pow(max(0.,g),26.)*.34;c*=.60+.40*smoothstep(1.5,.2,length(v*vec2(.9,1.)));c*=mix(.72,1.,smoothstep(1.,.45,y));if(day>.5)c=mix(vec3(.985,.955,.965),min(vec3(1.),c*1.5+.12),.36); }
 else if(mode>4.5&&mode<5.5){float w=.5+.5*sin((v.x*aspect+v.y)*260.)*sin((v.x*aspect-v.y)*260.);c=mix(sky1,sky0,smoothstep(.1,1.35,length((v-vec2(.34,.05))*vec2(.95,1.2))));c*=.90+.16*w;c+=vec3(.75,.05,.12)*.16*exp(-pow((v.y-(uHz*2.-1.)-.02)*9.,2.))*smoothstep(-.6,.5,v.x);}
 else if(mode>6.5){float y1=smoothstep(uHz-.02,uHz+.30,y);c=mix(sky1,sky0,y1);}
 else if(mode>5.5){float d=length((v-vec2(.05,.1))*vec2(.9,1.2));c=mix(sky1,sky0,smoothstep(.1,1.5,d));float r=length((v-vec2(.05,.06))*vec2(aspect,1.));c=mix(c,day>.5?vec3(.93,.88,.88):vec3(.33,.27,.29),.55*smoothstep(.80,.79,r));c=mix(c,day>.5?vec3(1.):vec3(.42,.34,.37),.55*smoothstep(.60,.59,r));}
 else {float d=length((v-vec2(.05,-.02))*vec2(1.,1.5));c=mix(sky1,sky0,smoothstep(.0,1.25,d));c+=vec3(.55,.5,.75)*.22*smoothstep(.012,.0,abs(length((v-vec2(.05,-1.25))*vec2(aspect*.62,1.))-1.62));
  vec2 g=p*30.;vec2 i=floor(g);float s=h(i.x*1.3+i.y*91.);c+=step(.985,s)*smoothstep(.08,.0,length(fract(g)-.5))*.35*smoothstep(.62,1.,y)*(1.-day);}
 if(mode<2.5)c=mix(c,fogC,haze*smoothstep(uHz+.55,uHz+.05,y));gl_FragColor=vec4(c,1.);}`);
    const q = this.dome = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = 5; this.scene.add(q);
  }
  ground() {
    const g = new T.PlaneGeometry(540, 120, 150, 1); g.rotateX(-Math.PI / 2); g.translate(60, 0, 0);
    this.road = new T.Mesh(g, this.lean(bend + `varying vec3 p,wp;void main(){p=position;vec4 w=vec4(bendP(position),1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      `varying vec3 p,wp;uniform float uScroll,night,brake,mode,limitHot,lampU,tl,tr,day,wet,refOn;uniform vec3 roadC,walkC,lineC,sunD;uniform sampler2D refT;uniform vec2 res;` + NOISE_GL + ENV_GL + fogG + `
float h(vec2 n){return fract(sin(dot(n,vec2(127.1,311.7)))*43758.5);}
float bar(float x,float c,float w,float a){return smoothstep(w+a,w,abs(x-c));}
void main(){float d=distance(wp,cameraPosition);float x=p.x+uScroll,z=p.z,a=.0022*d+.0025*d*step(0.,p.x)*min(1.,d*.02);float on=smoothstep(-2.25-a,-2.25,z)*smoothstep(5.6+a,5.6,z);float city=mode<.5?1.:0.,dusk=(mode>.5&&mode<1.5)?1.:0.,near=smoothstep(110.,30.,d),n1=smoothstep(34.,5.,d);
 vec4 big=texture2D(nz,vec2(x,z)*.0119),mid=LV>.5?texture2D(nz,vec2(x,z)*.071):big.gbra*.8+.1,fine=LV>.5?texture2D(nz,vec2(x,z)*.43):vec4(.5);
 // asphalt: stones, stains, a darker strip under the engine, polished wheel tracks, cracks and repairs
 vec3 as=roadC*(.74+.30*big.r+.26*mid.r);as*=mix(1.,.78+.42*fine.a,n1*.70)*mix(1.,.86+.28*fine.g,n1);float la=mod(z+2.02,3.74)-1.87;as*=1.-.13*exp(-la*la*3.2)*(.5+mid.r);float tk=exp(-pow((abs(la)-.80)*3.4,2.));as*=1.+.10*tk*mix(1.,-.5,day);
 if(LV>1.5){float cr=texture2D(nz,vec2(x*.046,z*.061)).b*smoothstep(.46,.66,big.r)+.6*texture2D(nz,vec2(x*.013,z*.11)+.37).b*step(.55,mid.r);as*=1.-.38*clamp(cr,0.,1.)*smoothstep(46.,8.,d);}
 if(LV>.5){vec2 pc=vec2(floor(x/11.2),floor((z+2.02)/3.74));float ph=h(pc);vec2 pf=vec2(fract(x/11.2)*11.2,mod(z+2.02,3.74));vec2 pe=min(pf-vec2(1.+ph*3.,.4+ph),vec2(4.2+ph*5.,2.2+ph*1.3)-pf);as*=1.-.20*step(.80,ph)*smoothstep(0.,.05,min(pe.x,pe.y))*near;}
 // beside the road: paving, grass or plain ground
 vec3 side=walkC*(.86+.20*big.r+.12*mid.r);if(dusk<.5&&mode<1.5){vec2 t=fract(vec2(x*1.25,z*1.25+.5*step(.5,fract(x*.625)))),e=abs(t-.5);float id=h(floor(vec2(x*1.25,z*1.25)));side*=mix(1.,.90+.18*id,near);side*=1.-.34*smoothstep(.455,.495,max(e.x,e.y))*smoothstep(48.,8.,d);side*=1.-.10*fine.a*n1;}
 if(dusk>.5){vec4 g1=LV>.5?texture2D(nz,vec2(x*.19,z*.055)):big,g2=LV>1.5?texture2D(nz,vec2(x*.77,z*.31)):mid;float g=g1.r*.55+big.r*.75;side=walkC*mix(vec3(.72,.80,.62),vec3(1.30,1.16,.80),smoothstep(.45,.95,g));side*=.72+.62*mix(.5,g2.g,smoothstep(70.,8.,d))*(.6+.6*g1.a);side=mix(side,mix(vec3(.40,.31,.30),vec3(.60,.53,.42),day)*(.75+.5*mid.r),smoothstep(1.5,.1,(z<0.?-2.25-z:z-5.6)+ (mid.r-.5)*1.4)*near*.85);}
 if(mode>1.5){vec2 t=abs(fract(vec2(x,z)*.4)-.5);side*=1.-.16*smoothstep(.47,.495,max(t.x,t.y))*smoothstep(70.,14.,d);}
 vec3 c=mix(side,as,on);
 float wear=.72+.42*mid.r-.45*smoothstep(.55,.85,fine.a)*n1;float dash=step(.42,fract(x/8.4))*bar(z,1.72,.065,a);c=mix(c,lineC,clamp(dash*near*wear,0.,1.));c=mix(c,mix(lineC,vec3(1.,.70,.20),city*.85),clamp((bar(z,-2.02,.055,a)+bar(z,5.38,.055,a))*near*wear,0.,1.));
 float k=bar(z,-2.37,.10,a)+bar(z,5.72,.10,a);c=mix(c,walkC*1.45+.03,k*(1.-dusk)*near*.95);
 // ambient occlusion: gutters, kerbs and the foot of the houses
 float gut=(smoothstep(.55,0.,abs(z+2.24))*step(-2.25,z)+smoothstep(.55,0.,abs(z-5.58))*step(z,5.6))*(1.-dusk);c*=1.-.42*gut*near;c*=1.-city*.55*smoothstep(2.6,0.,z<0.?z+6.9:10.2-z);
 float zx=mod(x,${P}.)-96.;float zb=step(0.,zx)*step(zx,3.6)*on*smoothstep(.28,.32,abs(fract(z*.95)-.5));c=mix(c,lineC*.92,clamp(zb*city*near*wear,0.,1.));
 // sun: long soft shadows of the houses, warm light on the rest
 if(day>.5){float roofs=6.5+3.4*sin(floor(x/14.)*2.4)+1.8*sin(floor(x/9.)*4.1),edge=-6.6+roofs*.78,pen=.35+.05*(z+6.6);float sh=city*smoothstep(edge+pen,edge-pen,z);c*=mix(vec3(1.06,1.04,.98),vec3(.60,.66,.80),sh);}
 float lx=(fract(x/28.)-.5)*28.;float pl=exp(-(lx*lx*.028+(z+2.8)*(z+2.8)*.055))+exp(-(lx*lx*.028+(z-6.2)*(z-6.2)*.055));c+=vec3(1.,.66,.36)*pl*.27*night*city*(.55+.75*fine.a*n1+.3*mid.r);
 c+=vec3(1.,.55,.35)*dusk*(1.-day)*on*pow(clamp(p.x/120.,0.,1.),.7)*.34;
 // what lies wet mirrors what stands on it
 vec3 V=normalize(wp-cameraPosition);float fr=pow(1.-clamp(-V.y,0.,1.),3.),pud=smoothstep(.56-.30*wet,.80-.24*wet,big.r*.55+mid.r*.55);float gl=clamp(wet*(.30+.70*pud)*on+wet*.22*(1.-on)*(1.-dusk),0.,1.);
 if(LV>.5&&gl>.01){vec2 rip=(vec2(fine.g,mid.g)-.5)*mix(.030,.006,pud);vec3 R=normalize(reflect(V,vec3(rip.x*2.,1.,rip.y*2.)));vec3 m=hdr(vec3(R.x,max(R.y,.02),R.z))*mix(.45,.85,day);if(refOn>.5){vec2 uv=gl_FragCoord.xy/res+rip*vec2(.7,1.6);float st=mix(.020,.004,pud);vec4 r0=texture2D(refT,uv),r1=texture2D(refT,uv+vec2(0.,st)),r2=texture2D(refT,uv-vec2(0.,st));vec4 rr=(r0*2.+r1+r2)*.25;m=mix(m,rr.rgb*1.25,rr.a);}c=mix(c*mix(1.,.62,gl),m,gl*clamp(.10+fr*.95,0.,.80));}
 float f=p.x-1.6;float cone=smoothstep(.2,5.,f)*exp(-f*.075)*smoothstep(1.35+f*.17,.2+f*.05,abs(z));c+=vec3(.86,.92,1.)*cone*.50*lampU*max(night,.10)*(.62+.65*fine.a*n1+.25*mid.r);
 float t=length(vec2((p.x+3.)*.75,z*.8));c+=vec3(1.,.06,.05)*exp(-t*t*.62)*(.16*lampU+.46*brake)*max(night,.30)*(.7+.6*fine.a);
 float si=length(vec2(abs(p.x)-2.3,(abs(z)-1.25))*vec2(.9,.8));c+=vec3(1.,.52,.08)*exp(-si*si*.9)*(z<0.?tl:tr)*.42*max(night,.35);
 c+=vec3(1.,.12,.08)*limitHot*bar(abs(z),1.62,.03,.16)*smoothstep(40.,2.,p.x)*.6;
 gl_FragColor=vec4(mix(c,fogC,fogA(d)),1.);}`));
    this.road.frustumCulled = false; this.scene.add(this.road);
  }
  merged(boxes, extra) { // boxes: x0,x1,y0,y1,z0,z1,seed,kind
    const v = [], n = [], q = [], s = [], ix = [];
    const face = (a, b, c, d, nn, w, h, sd, k) => { const i = v.length / 3; v.push(...a, ...b, ...c, ...d); for (let j = 0; j < 4; j++) { n.push(...nn); s.push(sd, k); } q.push(0, 0, w, 0, w, h, 0, h); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    for (const [x0, x1, y0, y1, z0, z1, sd, k] of boxes) {
      const W = x1 - x0, H = y1 - y0, D = z1 - z0;
      face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], W, H, sd, k); face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], W, H, sd, k);
      face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], D, H, sd + 60, k); face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], 0, 0, sd, k);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(q, 2)); g.setAttribute('sd', new T.Float32BufferAttribute(s, 2)); g.setIndex(ix); return g;
  }
  city() {
    let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, b = [];
    for (const side of [-1, 1]) { let x = 0; while (x < P - 6) { const w = Math.min(9 + rnd() * 11, P - x), h = 9 + rnd() * rnd() * 34, dp = 14, z = side < 0 ? -6.4 - rnd() * 1.2 : 9.8 + rnd() * 1.2; b.push(side < 0 ? [x + .15, x + w - .15, 0, h, z - dp, z, Math.floor(rnd() * 50) + 1, 1] : [x + .15, x + w - .15, 0, h, z, z + dp, Math.floor(rnd() * 50) + 1, 1]); const st = 4.1; b.push(side < 0 ? [x + .15, x + w - .15, st, st + .28, z, z + .5, 0, 0] : [x + .15, x + w - .15, st, st + .28, z - .5, z, 0, 0]); if (rnd() > .5) b.push(side < 0 ? [x + 2, x + 2.25, 4.8, 9, z, z + 1.1, Math.floor(rnd() * 9) + 1, 3] : [x + 2, x + 2.25, 4.8, 9, z - 1.1, z, Math.floor(rnd() * 9) + 1, 3]); x += w + (rnd() > .8 ? 5 : .4); } }
    for (let i = 0; i < P / 28; i++) for (const [z, s] of [[-2.9, 1], [6.3, -1]]) { const x = i * 28 + 14; b.push([x - .07, x + .07, 0, 7, z - .07, z + .07, 0, 0], [x - .05, x + .05, 6.9, 7, Math.min(z, z + s * 1.7), Math.max(z, z + s * 1.7), 0, 0], [x - .32, x + .32, 6.80, 6.9, Math.min(z + s * 1.2, z + s * 1.9), Math.max(z + s * 1.2, z + s * 1.9), 0, 2]); }
    const g = this.merged(b), v = bend + `attribute vec2 sd;uniform float uFront;varying vec2 q,s;varying vec3 n;varying float d,wy;varying vec3 vw;void main(){q=uv;s=sd;n=normal;vec3 w=position;if(uFront>.5&&w.z<-.9&&w.z>-3.4)w.y=-1.;w.x+=uOff-uScroll;wy=w.y;w=bendP(w);vw=w;d=distance(w,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
    const f = `varying vec2 q,s;varying vec3 n,vw;varying float d,wy;uniform float night,mode,day;` + NOISE_GL + ENV_GL + fogG + `
float h(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5);}
void main(){float S=floor(s.x+.5);float r=h(vec2(S,3.));float N=night;vec4 g1=LV>.5?texture2D(nz,q*.021+S*.13):vec4(.5),g2=LV>1.5?texture2D(nz,q*vec2(.12,.31)+S*.7):g1;vec3 wall=N>.5?mix(vec3(.105,.092,.125),vec3(.215,.135,.13),r)*(1.+.9*exp(-wy*.22)):mix(mix(vec3(.93,.89,.82),vec3(.80,.76,.70),fract(r*7.)),mix(vec3(.72,.60,.52),vec3(.74,.78,.82),step(.5,fract(r*3.))),step(.62,r));
 // plaster, rain streaks and concrete floors, darker where the light does not reach
 wall*=.80+.26*g1.r+.18*g2.g;if(LV>1.5)wall*=1.-.20*smoothstep(.5,.9,texture2D(nz,vec2(q.x*.09+S,q.y*.006)).r)*smoothstep(0.,6.,wy);wall*=1.-.24*smoothstep(.46,.49,abs(fract((q.y-4.6)/3.1)-.5))*step(4.6,q.y);
 float sun=n.z<0.?1.:0.;wall*=n.y>.5?.85:(abs(n.x)>.5?.72:mix(1.,mix(.66,1.06,sun),day));wall*=mix(.42,1.,smoothstep(-.2,3.2,wy));wall*=1.-.30*smoothstep(3.0,4.05,wy)*step(wy,4.1);vec3 c=wall;vec3 V=normalize(vw-cameraPosition),gl=LV>.5&&s.y>.5&&s.y<1.5&&n.y<.5&&day>.5?hdr(reflect(V,normalize(n+vec3(.0,(g1.g-.5)*.03,0.)))):vec3(.55,.60,.66)*(.25+.75*day);
 if(s.y>.5&&s.y<1.5&&n.y<.5){vec2 cs=vec2(1.7+r*.9,3.1);vec2 g=vec2(q.x/cs.x,(q.y-4.6)/cs.y);vec2 i=floor(g),l=fract(g);float fade=smoothstep(130.,40.,d);
  if(q.y>4.8){float w=step(.24,l.x)*step(l.x,.76)*step(.22,l.y)*step(l.y,.78);float o=h(i+S);vec3 lit=mix(vec3(1.,.74,.42),vec3(.62,.78,1.),step(.86,h(i.yx+S)));
   vec3 win=N>.5?mix(vec3(.045,.055,.09),lit*(.45+.6*h(i*1.7))*(.72+.55*l.y),step(.70,o)):mix(vec3(.16,.19,.23)*(.7+.6*o),gl,.42+.2*o);if(N>.5)win+=gl*.10;float fr=step(.20,l.x)*step(l.x,.80)*step(.17,l.y)*step(l.y,.82);c*=1.-.35*(fr-w)*fade;c=mix(c,win,w*mix(.35,1.,fade));c*=1.-.30*w*smoothstep(.62,.78,l.y)*day*fade;}
  else if(q.y<3.9){float sw=5.2;float id=floor(q.x/sw);float x=fract(q.x/sw);float o=h(vec2(id,S));float w=step(.06,x)*step(x,.94)*step(.35,q.y)*step(q.y,2.9);
   vec3 sc=o<.35?vec3(1.,.70,.38):o<.55?vec3(.55,.80,1.):o<.72?vec3(1.,.42,.36):vec3(.10,.10,.14);
   if(N>.5){c=mix(c,sc*(.55+.35*sin(q.y*2.+o*9.))*(.75+.25*step(.02,abs(fract(x*3.)-.5)-.0)),w);float sg=step(.12,x)*step(x,.88)*step(3.12,q.y)*step(q.y,3.68);c=mix(c,sc*1.15*(.5+.5*step(.35,h(vec2(floor(q.x*3.2),floor(q.y*3.6)+S)))),sg*step(o,.72));}
   else{c=mix(c,mix(vec3(.13,.15,.18),gl,.45),w);float sg=step(.08,x)*step(x,.92)*step(3.05,q.y)*step(q.y,3.72);vec3 sn=o<.3?vec3(.12,.42,.36):o<.5?vec3(.70,.18,.16):o<.72?vec3(.16,.30,.55):vec3(.85,.66,.22);c=mix(c,sn*(.8+.2*g2.g),sg);}}}
 if(s.y>1.5&&s.y<2.5)c=N>.5?vec3(1.,.86,.64)*1.25:vec3(.8);
 if(s.y>2.5){vec3 k=h(vec2(S,1.))>.5?vec3(.25,.85,1.):vec3(1.,.28,.35);c=N>.5?k*(.45+.75*step(.3,h(vec2(floor(q.y*1.7),floor(q.x*2.)+S)))):vec3(.8,.83,.87);}
 gl_FragColor=vec4(mix(c,fogC,fogA(d)*(N>.5?.92:1.)),1.);}`;
    this.blocks = [-1, 0, 1].map(i => { const m = new T.Mesh(g, this.lean(v, f, { own: { uOff: { value: i * P } } })); m.frustumCulled = false; this.scene.add(m); return m; });
    // glow around the lamps
    const lp = []; for (let i = 0; i < 9; i++) lp.push((i - 1) * 28 + 14, 6.8, -1.35, (i - 1) * 28 + 14, 6.8, 4.75); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
    this.glow = new T.Points(lg, this.mat(bend + `uniform float aspect,uFront;varying float k;void main(){vec3 w=position;if(uFront>.5&&w.z<0.)w.y=-60.;w.x=w.x-mod(uScroll,28.);w=bendP(w);vec4 q=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*q;k=smoothstep(170.,40.,-q.z);gl_PointSize=clamp(1500./max(-q.z,4.),4.,170.);}`, `varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(vec3(1.,.72,.42)*a*k*.75,1.);}`, { t: 1, add: 1 })); this.glow.frustumCulled = false; this.scene.add(this.glow);
  }
  trees() {
    let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const stand = list => { const v = [], q = [], c = [], ix = []; const quad = (a, b, uv, l, k) => { const j = v.length / 3; v.push(...a); q.push(...uv); for (let i = 0; i < 4; i++) c.push(l, k); ix.push(j, j + 1, j + 2, j, j + 2, j + 3); };
      list.sort((a, b) => b[0] - a[0]); for (const [x, z, h, t, l] of list) { const r = h * .5 * 1.7; quad([x - r * .6, .015, z - r * .62 + h * .10, x - r * .6, .015, z + r * .62 + h * .10, x + r * .6, .015, z + r * .62 + h * .10, x + r * .6, .015, z - r * .62 + h * .10], 0, [0, 0, 1, 0, 1, 1, 0, 1], l, 1); }
      for (const [x, z, h, t, l] of list) { const w = h * .5, u = t * .25, m = rnd() > .5; quad([x, -.03, z - w, x, -.03, z + w, x, h, z + w, x, h, z - w], 0, m ? [u + .002, 0, u + .248, 0, u + .248, 1, u + .002, 1] : [u + .248, 0, u + .002, 0, u + .002, 1, u + .248, 1], l, 0); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(q, 2)); g.setAttribute('c', new T.Float32BufferAttribute(c, 2)); g.setIndex(ix); return g; };
    const mesh = g => [1, 0, -1].map(i => { const m = new T.Mesh(g, this.mat(bend + `attribute vec2 c;uniform float uT2,uFront;varying float d,y;varying vec2 q,k;void main(){vec3 w=position;q=uv;k=c;y=w.y;w.z+=y*y*.0012*sin(uT2*1.3+position.x);w.x+=uOff-uScroll;if(uFront>.5&&w.z<-.9&&w.z>-3.6)w.y=-3.;w=bendP(w);d=distance(w,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `varying float d,y;varying vec2 q,k;uniform sampler2D leaf;uniform float day,mode,night;` + fogG + `void main(){if(k.y>.5){vec2 e=q*2.-1.;float a=smoothstep(1.,.15,length(e));gl_FragColor=vec4(vec3(.02,.03,.05),a*mix(.30,.42,day)*(1.-fogA(d)));return;}
vec4 t=texture2D(leaf,q);if(t.a<.42)discard;vec3 c=t.rgb/max(t.a,.5);vec3 lit=mix(mode<.5?vec3(.42,.34,.40)*(.5+1.1*exp(-abs(y-5.)*.35)):vec3(.60,.40,.52),vec3(1.22,1.22,1.08),day);c*=lit*k.x*(.72+.5*q.y);gl_FragColor=vec4(mix(c,fogC,fogA(d)),1.);}`, { own: { uOff: { value: i * P } }, side: T.DoubleSide, t: 1 })); m.material.depthWrite = true; m.frustumCulled = false; m.renderOrder = .5 - i * .01; this.scene.add(m); return m; });
    const w = []; for (let i = 0; i < 74; i++) { const s = rnd() > .5 ? 1 : -1, t = rnd(); w.push([rnd() * P, s > 0 ? 12.5 + rnd() * rnd() * 40 : -9 - rnd() * rnd() * 40, t > .72 ? 1.3 + rnd() * 1.1 : 5.5 + rnd() * 4.5, t > .72 ? 3 : t > .36 ? 1 : 0, .8 + rnd() * .35]); }
    for (let i = 0; i < 26; i++) { const s = rnd() > .5; w.push([rnd() * P, s ? 8.4 + rnd() * 3 : -4.6 - rnd() * 3, .8 + rnd() * .8, 3, .85 + rnd() * .3]); } this.wood = mesh(stand(w));
    const c = []; for (let i = 0; i < P / 14; i++) for (const z of [-4.9, 8.2]) if (rnd() > .22) c.push([i * 14 + 6, z, 6 + rnd() * 2, rnd() > .55 ? 2 : rnd() > .5 ? 1 : 0, .85 + rnd() * .3]); this.palms = mesh(stand(c));
    // white posts beside the open road
    const v = [], ix = []; for (let i = 0; i < 6; i++) for (const z of [-2.75, 6.1]) { const x = i * 28 + 5, j = v.length / 3; v.push(x, 0, z - .06, x, 0, z + .06, x, .95, z + .06, x, .95, z - .06); ix.push(j, j + 1, j + 2, j, j + 2, j + 3); } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); pg.setIndex(ix);
    this.posts = [-1, 0, 1].map(i => { const m = new T.Mesh(pg, this.mat(bend + `varying float d,y;void main(){vec3 w=position;y=w.y;w.x+=uOff-uScroll;w=bendP(w);d=distance(w,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `varying float d,y;uniform float day;` + fogG + `void main(){vec3 c=y>.62&&y<.78?vec3(1.,.30,.16):vec3(mix(.55,.92,day))*(.6+.4*smoothstep(0.,.5,y));gl_FragColor=vec4(mix(c,fogC,fogA(d)),1.);}`, { own: { uOff: { value: i * P } }, side: T.DoubleSide })); m.frustumCulled = false; this.scene.add(m); return m; });
  }
  studio() {
    const g = new T.CircleGeometry(30, 48); g.rotateX(-Math.PI / 2);
    this.floor = new T.Mesh(g, this.mat(`varying vec3 p;varying vec4 s;void main(){p=(modelMatrix*vec4(position,1.)).xyz;s=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=s;}`, `varying vec3 p;varying vec4 s;uniform vec3 roadC,sky0,sky1;uniform float mode,uScroll,uT,uDrive,lampU,brake,tl,tr,day;void ground(){float r=length(p.xz);if(mode>3.5&&mode<4.5){float a=0.;for(int i=0;i<3;i++){float f=float(i);a+=smoothstep(.09,.0,abs(r-(2.5+mod(uT*.55+f*1.15,3.45))))*(1.-mod(uT*.55+f*1.15,3.45)/3.45);}gl_FragColor=vec4(mix(roadC*mix(.7,1.,day),mix(vec3(1.,.82,.86),vec3(.86,.45,.56),day),a*.5),(.34+a*.28)*smoothstep(6.2,2.2,r));return;}
if(mode>4.5&&mode<5.5){float l=0.;for(int i=0;i<2;i++){float z=i==0?1.55:-1.55;l+=smoothstep(.05,.0,abs(p.z-z))*(.35+.65*step(.45,fract((p.x+uScroll)*.16)));}gl_FragColor=vec4(mix(mix(roadC,sky0,smoothstep(2.,11.,r))+vec3(.85,.08,.16)*l*smoothstep(13.,3.,r)*(1.-day),vec3(.80,.05,.14),day*l*smoothstep(13.,3.,r)),mix(.84,1.,smoothstep(2.6,5.,r))*smoothstep(17.,8.,r));return;}
if(mode>5.5){gl_FragColor=vec4(mix(roadC,roadC*.91,smoothstep(1.,3.6,r)*.35),mix(.82,.9,smoothstep(2.6,4.6,r))*smoothstep(9.,3.6,r));return;}
vec3 c=mix(roadC*mix(1.35,1.06,day),sky0*1.1,smoothstep(1.5,9.,r));c+=vec3(.75,.7,1.)*.16*smoothstep(.05,.0,abs(r-2.95));c+=vec3(.6,.55,.9)*.07*smoothstep(3.,2.8,r);gl_FragColor=vec4(c,mix(.80,1.,smoothstep(2.6,4.6,r))*smoothstep(16.,7.,r));}
void main(){ground();float r=length(p.xz),z=p.z,x=p.x+uScroll,far=smoothstep(27.,9.,r),pearl=step(5.5,mode),carb=step(4.5,mode)*(1.-pearl),liq=step(3.5,mode)*(1.-carb)*(1.-pearl);vec4 g=gl_FragColor;
 // a real road slides in under the car as soon as it drives
 float on=smoothstep(-2.15,-2.05,z)*smoothstep(5.65,5.55,z)*far*uDrive;vec3 as=mix(mix(mix(vec3(.125,.115,.20),vec3(.10,.055,.15),liq),vec3(.060,.064,.072),carb),vec3(.66,.665,.68),pearl);
 float gr=fract(sin(dot(floor(vec2(x,z)*26.),vec2(12.99,78.23)))*43758.5);as*=.95+.10*gr*smoothstep(12.,3.,r);
 vec3 ln=mix(vec3(.92,.90,.98),vec3(1.),pearl);float w=.055+.004*r;float dash=step(.42,fract(x/8.4))*smoothstep(w+.03,w,abs(z-1.72)),edge=smoothstep(w+.03,w,abs(z+1.98))+smoothstep(w+.03,w,abs(z-5.42));
 vec3 c=mix(as,ln,min(1.,dash+edge*.85));float a=on*mix(.94,.74,liq);g.rgb=mix(g.rgb,c,a);g.a=max(g.a,a);
 float k=mix(1.,.40,day),f=p.x-1.9,cone=smoothstep(.0,2.2,f)*exp(-f*.16)*smoothstep(1.5+f*.22,.2+f*.05,abs(z));vec3 add=vec3(.86,.92,1.)*cone*lampU*.55*k;
 float t=length(vec2((p.x+2.9)*.75,z*.8));add+=vec3(1.,.05,.05)*exp(-t*t*.6)*(.10*lampU+.40*brake)*k;float si=length(vec2(abs(p.x)-2.25,abs(z)-1.2));add+=vec3(1.,.5,.06)*exp(-si*si*1.1)*(z<0.?tl:tr)*.55*mix(1.,.6,pearl);
 g.rgb+=add;g.a=max(g.a,min(.9,max(add.r,add.b)*1.2));gl_FragColor=g;}`, { t: 1 }));
    this.floor.position.y = 0; this.floor.renderOrder = 1; this.scene.add(this.floor);
  }
  shadow() {
const g = new T.PlaneGeometry(8.4, 6.4); g.rotateX(-Math.PI / 2);
    this.sh = new T.Mesh(g, this.mat(`varying vec2 q;void main(){q=vec2(uv.x-.5,.5-uv.y)*vec2(8.4,6.4);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.012,position.z,1.);}`, `varying vec2 q;uniform float day,mode;float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){float under=smoothstep(.16,-.42,box(q,vec2(1.98,.80),.3)),amb=smoothstep(1.05,-.55,box(q,vec2(1.95,.80),.5)),sun=smoothstep(.34,-.34,box(q-vec2(-.15,.62),vec2(2.0,.86),.45))*day*(mode>2.5&&mode<6.5?.4:1.);float ty=0.;for(int i=0;i<4;i++){vec2 w=vec2(i<2?-1.26:1.26,(i==0||i==2)?-.72:.72);ty=max(ty,smoothstep(.26,.0,length((q-w)*vec2(.75,1.3))));}
float a=1.-(1.-under*.80)*(1.-amb*amb*.62)*(1.-sun*.40)*(1.-ty*.55);gl_FragColor=vec4(.0,.0,.012,a);}`, { t: 1, raw: 1 })); this.sh.renderOrder = 2; this.scene.add(this.sh);
  }
  // the real car: a cut-out photo, drawn over a scene that is seen from the same place as the photo was
  /** text and kind: white, yellow or green */
  plate(text, kind) { this.pk.value = text ? 1 : 0; if (!text) return; const c = this.pc || (this.pc = document.createElement('canvas')); c.width = 512; c.height = 256; const g = c.getContext('2d'), bg = kind === 'yellow' ? '#f4c21c' : '#f4f4f1', x0 = kind === 'green' ? 70 : 0; g.fillStyle = bg; g.fillRect(0, 0, 512, 256); if (x0) { g.fillStyle = '#0d6b3c'; g.fillRect(0, 0, x0, 256); } g.strokeStyle = '#1a1a1a'; g.lineWidth = 7; g.strokeRect(9, 9, 494, 238); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const m = text.length > 8 && /^(.+?)[ -](.+)$/.exec(text), L = m ? [m[1], m[2]] : [text], w = 512 - x0 - 54, big = m ? 118 : 178; L.forEach((t, i) => { g.font = `700 ${big}px Fig,sans-serif`; const k = Math.min(1, w / g.measureText(t).width); g.save(); g.translate(x0 + (512 - x0) / 2, (m ? 74 + i * 112 : 132)); g.scale(k, m ? 1 : Math.min(1.15, .55 + k * .6)); g.fillText(t, 0, 6); g.restore(); });
    const t = this.pt.value; t.image = c; t.needsUpdate = true; }
  photos() {
    { const t = new T.Texture(); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; this.pt = { value: t }; this.pk = { value: 0 }; }
    const g = new T.PlaneGeometry(1, 1); this.top = new T.Scene(); this.flat = new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
    for (const [n, c, m] of PHOTOS) {
      const tex = src => { const t = new T.Texture(); t.generateMipmaps = false; t.minFilter = T.LinearFilter; const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; t.ok = 1; if (this.onphoto) this.onphoto(); }; i.src = src; return t; };
      const u = { col: { value: tex(c) }, msk: { value: tex(m) }, tint: { value: new T.Vector3(1, 1, 1) }, lampK: this.u.lampU, tl: this.u.tl, tr: this.u.tr, brake: this.u.brake, spin: { value: 0 }, sweep: { value: 0 }, uScroll: this.u.uScroll, pm: { value: plane(n, CAMS[n]) }, pt: this.pt, pk: this.pk, roll: { value: 0 }, fast: { value: 0 }, gLift: this.u.gLift, gGain: this.u.gGain, gSC: this.u.gSC };
      const q = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: n === 'back' ? shot(BACK) : shot(`precision highp float;varying vec2 v;${PLATE}uniform sampler2D col,msk;uniform vec3 tint;uniform float lampK,brake,spin,sweep,uScroll,tl,tr;
void main(){vec4 m=texture2D(msk,v);if(m.r<.01)discard;vec3 a=texture2D(col,vec2(v.x,.5+v.y*.5)).rgb,b=texture2D(col,vec2(v.x,v.y*.5)).rgb,c=mix(a,b,spin);
 float l=dot(c,vec3(.3,.59,.11));vec3 o=c*tint;o=mix(o,o*o*1.55,${n === 'rear34' ? '.45' : '.30'}*step(.5,sweep));
 o=plate(o,v,tint);float s=fract(uScroll/28.)*1.9-.45;float w=exp(-pow((1.-v.x-s+v.y*.25)*4.2,2.));o+=sweep*w*(c*vec3(1.,.72,.45)*.42+vec3(1.,.75,.5)*smoothstep(.35,.9,l)*.16);
 ${n === 'rear34' ? 'o=mix(o,o*vec3(.52,.40,.40),m.g*(1.-max(lampK,brake)));o+=(c*(lampK*.42+brake*1.0)+vec3(1.,.10,.06)*brake*.42)*m.g;' : 'o+=(c*.55+vec3(.86,.93,1.)*.62)*m.g*lampK;'}
 float ind=${n === 'rear34' ? 'v.x<.7?tl:tr' : 'v.x>.2?tl:tr'};o=mix(o,vec3(1.,.56,.08)*(.72+.75*l),clamp(m.b*1.5,0.,1.)*ind);gl_FragColor=vec4(o,m.r);}`) })); q.frustumCulled = false; q.visible = false; this.top.add(q); this.shots[n] = { q, u, c: CAMS[n] };
    }
  }
  /** The rear photo of a model comes from its own small file, only when that model is chosen. */
  picture(id) {
    const old = this.shots.back; if (old && old.id === id) return; if (old) { this.top.remove(old.q); old.u.col.value.dispose(); old.u.msk.value.dispose(); old.q.material.dispose(); delete this.shots.back; } if (!PICS[id]) return; this.wantId = id;
    window.CARPIC = (n, col, msk, M) => { if (n !== this.wantId || this.shots.back) return; let left = 2; const tex = src => { const t = new T.Texture(), i = new Image(); t.generateMipmaps = false; t.minFilter = T.LinearFilter; i.onload = () => { t.image = i; t.needsUpdate = true; if (!--left && this.shots.back === shot0) { shot0.ok = 1; if (this.mode) this.look(this.mode); if (this.onphoto) this.onphoto(); } }; i.src = src; return t; }, U = this.u;
      const u = { col: { value: tex(col) }, msk: { value: tex(msk) }, tint: { value: new T.Vector3(1, 1, 1) }, paint: { value: new T.Vector3() }, tyX: { value: new T.Vector4(M.ty[0], M.ty[1], M.ty[2], M.ty[3]) }, tyY: { value: new T.Vector3(M.ty[4], M.ty[5], M.ty[6] * M.ppm / M.back.sh) }, rad: { value: M.ty[6] }, orig: { value: 0 }, third: { value: 1 - (M.glow[2][1] - M.back.sy) / M.back.sh - .035 }, rf: { value: 0 }, lampK: U.lampU, tl: U.tl, tr: U.tr, brake: U.brake, spin: { value: 0 }, sweep: { value: 0 }, uScroll: U.uScroll, pm: { value: homog(M.plate) }, pt: this.pt, pk: this.pk, roll: { value: 0 }, fast: { value: 0 }, gLift: U.gLift, gGain: U.gGain, gSC: U.gSC };
      const q = new T.Mesh(this.flatG || (this.flatG = new T.PlaneGeometry(1, 1)), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: shot(PAINTED) })); q.frustumCulled = false; q.visible = false; this.top.add(q); const shot0 = this.shots.back = { q, u, c: M.back, high: M.high, id, M }; this.tone(); };
    const s = document.createElement('script'); s.src = picFile(id); s.onload = () => s.remove(); s.onerror = () => { s.remove(); delete PICS[id]; if (this.onmissing) this.onmissing(id); }; document.head.appendChild(s);
  }
  tone() { const o = this.shots.back; if (!o || !o.M) return; const c = C(this.paint === undefined ? 0xffffff : this.paint); o.u.paint.value.set(c.r, c.g, c.b); o.u.orig.value = this.ownCol ? 1 : 0; }
  // light that spills over the edge of the lamps
  halo() {
    const p = [], c = []; for (let i = 0; i < 7; i++) { p.push(new T.Vector4(0, 0, 1, 0)); c.push(new T.Vector3()); } this.gl = { p: { value: p }, c: { value: c }, asp: this.u.aspect }; let code = ''; for (let i = 0; i < 7; i++) code += `{vec2 d=(v-p[${i}].xy)*vec2(asp,1.)/p[${i}].z;float r=length(d);o+=c[${i}]*(exp(-r*r*5.)*.85+exp(-r*2.6)*.30+p[${i}].w*exp(-abs(d.y)*26.-abs(d.x)*1.1)*.55);}`;
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.gl, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `precision highp float;varying vec2 v;uniform vec4 p[7];uniform vec3 c[7];uniform float asp;void main(){vec3 o=vec3(0.);${code}gl_FragColor=vec4(o,1.);}` })); q.frustumCulled = false; this.shine = new T.Scene(); this.shine.add(q);
  }
  lampsOf(V, rd, am, wh, br, on) { const g = V.glow, r = V.gr, u = this.u, h = this.lights; return [[...g[0], r, .15, rd, br * .8 + on * .14], [...g[1], r, .15, rd, br * .8 + on * .14], [...g[2], r * .5, .5, rd, V.t ? br * .5 : 0], [...g[3], r * .8, 0, am, u.tl.value * .85], [...g[4], r * .8, 0, am, u.tr.value * .85], [...g[3], r * .7, .2, wh, h.rev * .8], [...g[4], r * .7, .2, wh, h.rev * .8]]; }
  glowing(ox, oy, k) {
    const h = this.lights, u = this.u, H = this.h, W = this.w, soft = this.day ? .45 : 1, am = [1, .50, .07], wh = [.80, .90, 1], rd = [1, .07, .05], br = u.brake.value, on = u.lampU.value, V = this.shots[this.shot].M, L = V ? this.lampsOf(V, rd, am, wh, br, on) : this.shot === 'back' ? [[96, 138, 36, .15, rd, br * .8 + on * .14], [419, 138, 36, .15, rd, br * .8 + on * .14], [257, 53, 20, .5, rd, br * .8], [97, 150, 28, 0, am, u.tl.value * .85], [418, 150, 28, 0, am, u.tr.value * .85], [135, 151, 30, .2, wh, h.rev * .85], [380, 151, 30, .2, wh, h.rev * .85]] : this.shot === 'front34' ? [[212, 148, 46, .8, wh, on * .85], [53, 143, 26, .5, wh, on * .55], [211, 209, 17, .2, wh, on * .35], [184, 152, 30, 0, am, u.tl.value * .8], [54, 144, 22, 0, am, u.tr.value * .7], [0, 0, 1, 0, wh, 0]]
      : [[252, 289, 58, .25, rd, br * .75 + on * .12], [462, 265, 34, .2, rd, br * .65 + on * .10], [344, 173, 24, .5, rd, br * .8], [244, 304, 34, 0, am, u.tl.value * .8], [462, 277, 26, 0, am, u.tr.value * .8], [294, 303, 36, .2, wh, h.rev * .8]];
    let any = false; while (L.length < 7) L.push([0, 0, 1, 0, wh, 0]); L.forEach((g, i) => { this.gl.p.value[i].set((ox + g[0] * k) / W, 1 - (oy + g[1] * k) / H, g[2] * k / H, g[3]); this.gl.c.value[i].set(...g[4]).multiplyScalar(g[5] * soft); if (g[5] > .01) any = true; }); if (any) this.r.render(this.shine, this.flat);
  }
  weather() { // rain streaks in front of everything
    const u = { t: { value: 0 }, k: { value: 0 }, a: this.u.aspect, v: { value: 0 }, dark: { value: 1 } }; this.wet = u; const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `precision highp float;varying vec2 p;uniform float t,k,a,v,dark;float h(vec2 n){return fract(sin(dot(n,vec2(127.1,311.7)))*43758.5);}
float lay(vec2 q,float s,float f){q.x+=q.y*(.10+v*.05)*sign(q.x+.001);q*=vec2(s,s*.16);q.y+=t*f;vec2 i=floor(q);float r=h(i);q.y+=r*3.;i=floor(q);vec2 l=fract(q);r=h(i+7.);float x=.15+.7*h(i+3.);return step(1.-k*.55,r)*smoothstep(.045,.0,abs(l.x-x))*smoothstep(.0,.25,l.y)*smoothstep(.95,.4,l.y);}
void main(){vec2 q=vec2(p.x*a,p.y);float c=lay(q,17.,4.2)*.55+lay(q+3.1,27.,5.4)*.38+lay(q+8.7,42.,6.6)*.24;gl_FragColor=vec4(mix(vec3(.35,.40,.48),vec3(.82,.88,1.),dark),c*(.55+k*.4));}` })); q.frustumCulled = false; this.drops = new T.Scene(); this.drops.add(q); }
  // the sky needs the direction of every pixel
  ray() { const e = this.cam.projectionMatrix.elements, u = this.u; u.ray.value.set(1 / e[0], e[8] / e[0], 1 / e[5], -(u.uHz.value * 2 - 1) / e[5]); }
  /** The world upside down in a small picture: what a wet road mirrors. */
  wetPass(c) {
    const u = this.u, on = this.fxq > 1 && !this.L.st && this.mode !== 'live' && u.wet.value > .04; u.refOn.value = on ? 1 : 0; if (!on) return; const r = this.r, W = Math.max(64, Math.round(r.domElement.width * .4)), H = Math.max(64, Math.round(r.domElement.height * .4)), gl = r.getContext();
    if (!this.rt) this.rt = new T.WebGLRenderTarget(W, H, { depthBuffer: true, stencilBuffer: false }); if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H); if (!this.ff) { const f = gl.frontFace.bind(gl); this.ff = { on: false }; gl.frontFace = m => f(this.ff.on ? (m === gl.CW ? gl.CCW : gl.CW) : m); }
    u.res.value.set(r.domElement.width, r.domElement.height); u.refT.value = this.fxs.px; const keep = c.matrixWorldInverse.clone(), a = c.matrixWorldAutoUpdate, h = [this.road, this.sh, this.drift, this.dome]; if (a) { c.updateMatrixWorld(); keep.copy(c.matrixWorldInverse); } c.matrixWorldAutoUpdate = false; c.matrixWorldInverse.multiply(new T.Matrix4().makeScale(1, -1, 1)); for (const o of h) { o.was = o.visible; o.visible = false; }
    this.ff.on = true; r.state.reset(); r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c);
    if (this.real) { const q = this.shots[this.shot].q, y = q.position.y, k = q.scale.y; q.position.y = y - k * .985; q.scale.y = -k; r.render(this.top, this.flat); q.position.y = y; q.scale.y = k; }
    this.ff.on = false; r.state.reset(); r.setRenderTarget(null); for (const o of h) o.visible = o.was; c.matrixWorldInverse.copy(keep); c.matrixWorldAutoUpdate = a; u.refT.value = this.rt.texture;
  }
  // the photo on the polished floor of the parked scenes
  polish() {
    if (!this.L.st || this.mode === 'liquid' || this.fxq < 1) return; const o = this.shots[this.shot], c = o.c, q = o.q; if (o.M) { const y = q.position.y, k = q.scale.y; q.position.y = y - k * .985; q.scale.y = -k; o.u.rf.value = this.day ? .30 : .36; this.r.render(this.top, this.flat); o.u.rf.value = 0; q.position.y = y; q.scale.y = k; return; } if (!o.m) { const at = (x, z) => { const d = [x - c.e[0], -c.e[1], z - c.e[2]], n = v => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], w = n(c.F); return [(c.cx + c.f * n(c.R) / w - c.sx) / c.sw, 1 - (c.cy - c.f * n(c.U) / w - c.sy) / c.sh]; }; const p = [at(1.262, .78), at(1.262, -.78), at(-1.262, .78), at(-1.262, -.78)].sort((a, b) => a[1] - b[1]), low = p[0], L = p.slice(1, 3).concat([low]).sort((a, b) => a[0] - b[0]);
      o.m = new T.Mesh(q.geometry, new T.ShaderMaterial({ uniforms: { ...o.u, a: { value: new T.Vector2(...L[0]) }, b: { value: new T.Vector2(...L[1]) }, e: { value: new T.Vector2(...L[2]) }, k: { value: .3 }, nz: this.u.nz }, transparent: true, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v;void main(){v=vec2(uv.x,uv.y*1.6-.6);vec3 p=position;p.y=(uv.y*1.6-.6)-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `precision highp float;varying vec2 v;uniform sampler2D col,msk,nz;uniform vec3 tint;uniform vec2 a,b,e;uniform float k;void main(){float l=v.x<b.x?mix(a.y,b.y,(v.x-a.x)/(b.x-a.x)):mix(b.y,e.y,(v.x-b.x)/(e.x-b.x));float y=2.*l-v.y+.012;if(v.y>l+.03||y>.99)discard;vec2 q=vec2(v.x,y);float r=(l-v.y)*.030;vec3 c=vec3(0.);float m=0.;for(int i=0;i<5;i++){vec2 o=q+vec2(float(i)-2.,mod(float(i)*2.,5.)-2.)*r*.5;float g=texture2D(msk,o).r;c+=texture2D(col,vec2(o.x,.5+o.y*.5)).rgb*g;m+=g;}gl_FragColor=vec4(c/max(m,.01)*tint,m*.2*k*smoothstep(.46,.02,l-v.y));}` })); o.m.frustumCulled = false; this.mir = this.mir || new T.Scene(); this.mir.add(o.m); }
    for (const i in this.shots) if (this.shots[i].m) this.shots[i].m.visible = this.shots[i] === o; o.m.position.copy(q.position); o.m.scale.copy(q.scale); o.m.material.uniforms.k.value = this.mode === 'pearl' && this.day ? .26 : this.day ? .30 : .36; this.r.render(this.mir, this.flat);
  }
  // particles: dust and leaves in the air, drops that burst on the road, spray behind the tyres
  particles() {
    let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, mk = (n, k, sc) => { const p = [], q = []; for (let i = 0; i < n; i++) { p.push(rnd(), rnd(), rnd()); q.push(rnd(), k); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('a', new T.Float32BufferAttribute(q, 2)); const m = new T.Points(g, this.mat(bend + `attribute vec2 a;uniform float uT2,rain,day,mode,uV,aspect,trk;varying vec4 c;varying float shp,rot;
void main(){vec3 r=position,w;float s,k=a.y,t;c=vec4(1.);shp=0.;rot=a.x*6.3;vec4 v;
 if(k<.5){w=vec3(mod(r.x*46.-uScroll*1.+uT2*.35,42.)-6.,.25+r.y*5.5+.25*sin(uT2*.7+a.x*40.),mod(r.z*30.+uT2*(.3+a.x*.4),30.)-15.);w=bendP(w);v=viewMatrix*vec4(w,1.);bool leafy=mode>.5&&mode<1.5&&a.x>.55;if(leafy){shp=1.;rot+=uT2*(1.+a.x*2.);s=95.;c=vec4(mix(vec3(.50,.30,.16),vec3(.72,.55,.22),r.y)*mix(.55,1.,day),.9);}else{s=26.+30.*a.x;c=day>.5?vec4(1.,.98,.90,.34):vec4(1.,.82,.60,.22);}c.a*=smoothstep(3.,8.,-v.z)*smoothstep(46.,24.,-v.z)*(1.-rain);}
 else if(k<1.5){t=fract(uT2*1.9+a.x);float id=floor(uT2*1.9+a.x);r=fract(r+vec3(.317,.0,.719)*id);w=vec3(mod(r.x*38.-uScroll,38.)-5.,.03,r.z*17.-7.);w=bendP(w);v=viewMatrix*vec4(w,1.);s=210.*(.25+t);shp=2.;c=vec4(vec3(.80,.87,1.)*mix(1.,.95,day),(1.-t)*.75*rain*smoothstep(44.,20.,-v.z));}
 else{t=fract(uT2*(1.5+a.x)+a.x*9.);float sd=r.z<.5?-1.:1.;w=vec3(-trk-.05-t*(1.+uV*.055)*1.5,.10+t*(.28+r.y*.62)*min(1.,uV/14.),sd*(.70+r.x*.12)+(r.y-.5)*t*1.1);v=viewMatrix*vec4(w,1.);s=900.*(.25+t*.95);c=vec4(vec3(.80,.85,.93)*mix(.62,1.,day),(1.-t)*smoothstep(0.,.12,t)*.17*rain*smoothstep(4.,16.,uV));}
 gl_Position=projectionMatrix*v;gl_PointSize=clamp(s/max(-v.z,1.),1.5,120.);if(c.a<.004)gl_Position=vec4(9.,9.,9.,1.);}`, `varying vec4 c;varying float shp,rot;void main(){vec2 q=gl_PointCoord*2.-1.;float a;if(shp<.5)a=pow(max(0.,1.-length(q)),1.6);else if(shp<1.5){q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q;q.y*=2.1+sin(rot*2.);a=smoothstep(.95,.75,length(q)+abs(q.x)*.25);}else{q.y*=2.6;float r=length(q);a=smoothstep(.55,.8,r)*smoothstep(1.,.85,r)+smoothstep(.30,.0,length(q-vec2(0.,-.9)))*.7;}gl_FragColor=vec4(c.rgb,c.a*a);}`, { t: 1 })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); return m; };
    Object.assign(this.u, { rain: { value: 0 }, uV: { value: 0 }, trk: { value: 1.35 } }); this.drift = new T.Group(); this.scene.add(this.drift); this.mt = [mk(110, 0, this.drift), mk(150, 1, this.drift)]; this.front = new T.Scene(); mk(70, 2, this.front);
    const v = { vig: { value: .3 }, t: this.u.uT2, nz: this.u.nz, a: this.u.aspect }; this.fin = v; const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: v, transparent: true, depthTest: false, depthWrite: false, vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `precision highp float;varying vec2 p;uniform float vig,t,a;uniform sampler2D nz;void main(){float r=dot(p*vec2(.72,.80),p*vec2(.72,.80));float n=texture2D(nz,p*vec2(a,1.)*1.9+fract(t*vec2(7.3,3.1))).g-.5;gl_FragColor=vec4(vec3(n>0.?.6:0.),clamp(vig*r*r+abs(n)*.045,0.,1.));if(n>0.)gl_FragColor.rgb*=1.-clamp(vig*r*r*12.,0.,1.);}` })); q.frustumCulled = false; this.film = new T.Scene(); this.film.add(q);
  }
  motes(dt, s) { const u = this.u, n = this.fxq; u.rain.value = this.rain; u.uV.value = s; this.drift.visible = n > 0 && !this.L.st && this.mode !== 'live'; this.mt[1].visible = this.rain > .02; this.mt[0].geometry.setDrawRange(0, n > 1 ? 110 : 45); this.mt[1].geometry.setDrawRange(0, n > 1 ? 150 : 60); this.fin.vig.value = this.fxs.vig; }
  after(dt, s, c) { if (this.fxq > 0) { if (this.rain > .02 && !this.L.st && s > 3) this.r.render(this.front, c); this.r.render(this.film, this.flat); } if (!this.rain || this.L.st) return; const w = this.wet; w.t.value = (w.t.value + dt * (1 + s * .03)) % 1000; w.k.value = this.rain; w.v.value = Math.min(3, s / 8); w.dark.value = this.day ? 0 : 1; this.r.render(this.drops, this.flat); }
  /** The photo is on its way: nothing needs to be drawn from code. */
  get due() { const w = this.which; return !PHOTOS.length && this.want && !!w && !!PICS[w.id] && !(this.shots.back && this.shots.back.ok); }
  model() { if (this.due || this.car && !this.fresh) return; this.fresh = false; const was = this.car; if (was) { this.scene.remove(was, this.mirror); was.free(); } const m = this.which || model('raize'); this.car = makeCar(this.texSize, this.u, m, this.paint === undefined ? 0x70091c : this.paint, { pt: this.pt, pk: this.pk }); this.scene.add(this.car); this.mirror = this.car.clone(true); this.mirror.scale.y = -1; this.mirror.traverse(o => { if (o.isMesh) o.renderOrder = .5; }); this.scene.add(this.mirror); this.sh.scale.set(m.L / 4, 1, m.W / 1.7); }
  /** Another model or colour. */
  choose(id, col) { const m = model(id), p = colour(col); if (!m) return; const same = this.which === m; this.which = m; this.paint = p; this.ownCol = col === 'own'; if (!PHOTOS.length) { this.picture(id); this.tone(); this.sh.scale.set(m.L / 4, 1, m.W / 1.7); } if (same && this.car && !this.fresh) this.car.paint(p); else { this.fresh = true; if (!this.real) this.model(); } if (this.mode) this.look(this.mode); }
  board(list, icon) { if (!this.signs) { if (!list.length) return; this.signs = new Signs(this.scene, icon); } const b = this.bendT * .0032; this.signs.set(this.L.st ? [] : list.map(e => [e[0], e[1], this.mode === 'live' ? e[2] : e[2] + b * Math.max(0, e[1]) ** 2]), this.day ? 1 : .88, this.mode === 'live' ? .74 : 1); }
  setReal(on) { this.want = on; this.real = on && !!(PHOTOS.length || this.shots.back && this.shots.back.ok); on = this.real; if (!on) this.model(); if (this.mode) this.look(this.mode); }
  onMap() { return this.map && this.mode === 'live'; }
  // the higher view: the camera climbs, the tyres stay where they are
  eye(c) { if (this.lift < .001 || this.shot !== 'back') return c; const e = [c.e[0], c.e[1] * (1 + (this.mode === 'live' ? .30 : .62) * this.lift), c.e[2]], d = -1.2625 - c.e[0]; return { ...c, e, cy: c.cy - c.f * (e[1] - c.e[1]) / d }; }
  // the map view: the camera hangs above and behind, no sky, and goes up when you drive faster
  over(s) { const v = Math.max(0, Math.min(1, (s * 3.6 - 15) / 75)), t = 25 + 17 * v * v * (3 - 2 * v) + 4 * this.lift; this.up2 = this.up2 ? this.up2 + (t - this.up2) * .02 : t; const H = this.h, W = this.w, a = 27 * Math.PI / 180, F = H / 2 / Math.tan(20 * Math.PI / 180), y = H * .80, x = W * (.478 - .14 * this.panel), b = a + Math.atan((y - H / 2) / F); return { a, F, x, y, h: this.up2, e: [-this.up2 / Math.tan(b), this.up2, 0] }; }
  placeMap(dt, s) {
    const o = this.shots[this.shot], V = this.over(s), H = this.h, W = this.w, c = o.M ? o.high || CAMS.high : CAMS.high, k = H * .215 / (o.M ? 1.61 * o.M.ppm * Math.sqrt(this.which.W / 1.695) : c.sh), foot = V.y + H * .045, n = .2, cam = this.cam, C = Math.cos(V.a), S = Math.sin(V.a), bob = Math.sin(this.dist * .9) * Math.min(1, s / 8) * .5;
    cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false; cam.matrixWorld.set(0, S, -C, V.e[0], 0, C, S, V.e[1], 1, 0, 0, 0, 0, 0, 0, 1); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.makePerspective(-n * V.x / V.F, n * (W - V.x) / V.F, n * (H / 2) / V.F, -n * (H / 2) / V.F, n, 900); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const x = V.x - c.sw * k / 2, y = foot - c.sh * k, g = this.day ? DAYTIME[this.mode] ? GRADE[this.mode] : GRADE.clear : GRADE2[this.mode] || GRADE[this.mode], a = o.u; this.spot = [x - c.sx * k, y - c.sy * k + bob, k]; this.u.uFront.value = 0; this.u.uHz.value = 1.2; a.tint.value.set(g[0], g[1], g[2]); a.sweep.value = g[4]; a.spin.value = 0; a.roll.value = (a.roll.value + Math.min(s, .5 + s * .03) * dt) % 5.8; a.fast.value = Math.min(1, s / 14);
    o.q.scale.set(c.sw * k / W, c.sh * k / H, 1); o.q.position.set((x + c.sw * k / 2) / W, 1 - (y + bob + c.sh * k / 2) / H, 0); for (const i in this.shots) this.shots[i].q.visible = i === this.shot;
  }
  place(dt, s) { // puts the photo on the screen and the camera where the photographer stood
    if (this.onMap()) return this.placeMap(dt, s); const st = this.L.st, L = this.L, o = this.shots[this.shot], c = st ? o.c : this.eye(this.mode === 'live' ? o.high || CAMS.high : o.c), H = this.h, W = this.w, k = st ? Math.min(W * (L.wide || .56) / c.sw, H * (o.M ? .55 : .62) / c.sh) : H * (this.mode === 'live' ? .40 - .075 * this.lift : .53 - .12 * this.lift) / (o.M ? 1.61 * o.M.ppm * Math.sqrt(this.which.W / 1.695) : c.sh);
    const x = W * ((st ? L.x || .5 : .478) - (L.x ? .30 : .14) * this.panel) - c.sw * k / 2, y = st ? H * (L.foot || .725) - c.sh * k : H * .955 - c.sh * k, bob = st ? 0 : Math.sin(this.dist * .9) * Math.min(1, s / 8) * .8, ox = x - c.sx * k, oy = y - c.sy * k, F = c.f * k, px = ox + c.cx * k, py = oy + c.cy * k, n = .2, cam = this.cam;
    cam.matrixAutoUpdate = false; cam.matrixWorld.set(c.R[0], c.U[0], -c.F[0], c.e[0], c.R[1], c.U[1], -c.F[1], c.e[1], c.R[2], c.U[2], -c.F[2], c.e[2], 0, 0, 0, 1); cam.matrixWorldAutoUpdate = false; cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.makePerspective(-n * px / F, n * (W - px) / F, n * py / F, -n * (H - py) / F, n, 600); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    this.spot = [ox, oy + bob, k]; this.u.uFront.value = this.shot === 'front34' ? 1 : 0; this.u.uHz.value = 1 - py / H; const g = (this.day ? DAYTIME[this.mode] ? GRADE[this.mode] : GRADE[st ? 'pearl' : 'clear'] : GRADE2[this.mode] || GRADE[this.mode]), a = o.u; a.tint.value.set(g[0], g[1], g[2]); a.sweep.value = g[4]; a.spin.value = 0; a.roll.value = (a.roll.value + Math.min(s, .5 + s * .03) * dt) % 5.8; a.fast.value = Math.min(1, s / 14);
    o.q.scale.set(c.sw * k / W, c.sh * k / H, 1); o.q.position.set((x + c.sw * k / 2) / W, 1 - (y + bob + c.sh * k / 2) / H, 0); for (const i in this.shots) this.shots[i].q.visible = i === this.shot; }
  setPhoto(img) {
    if (this.photo) { this.scene.remove(this.photo); this.photo = null; }
    if (img) { const t = new T.Texture(img); t.needsUpdate = true; t.generateMipmaps = false; t.minFilter = T.LinearFilter; const w = 2.05, h = w * img.height / img.width; this.photo = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true })); this.photo.rotation.y = -Math.PI / 2; this.photo.position.set(-1.9, h / 2, 0); this.photo.renderOrder = 3; this.scene.add(this.photo); }
    if (this.mode) this.look(this.mode);
  }
  look(m, day = this.day) {
    this.mode = m; this.day = day = !!day; const l = this.L = day === !!DAYTIME[m] ? LOOK[m] : { ...LOOK[m], ...OTHER[m] }, u = this.u; u.day.value = day ? 1 : 0;  for (const k of ['eTop', 'eMid', 'eHor', 'eGnd', 'eGlow', 'sky0', 'sky1']) u[k].value.set(l[k]);
    u.fogC.value.set(l.fog); u.fogF.value = l.far; u.roadC.value.set(l.road); u.walkC.value.set(l.walk); u.lineC.value.set(l.line); u.eBox.value = l.box; u.eCity.value = l.city; u.night.value = l.night; u.key.value.set(...l.key).normalize(); u.mode.value = { city: 0, dusk: 1, clear: 2, studio: 3, liquid: 4, carbon: 5, pearl: 6, live: 7 }[m];
    if (!PHOTOS.length) { const r = !!(this.want && this.shots.back && this.shots.back.ok); if (!r && this.real) { this.real = false; this.model(); } this.real = r; }
    const st = !!l.st, real = this.real, own = this.photo && !st && !real; this.blocks.forEach(b => b.visible = m === 'city'); this.glow.visible = m === 'city'; this.wood.forEach(b => b.visible = m === 'dusk'); this.posts.forEach(b => b.visible = m === 'dusk'); this.palms.forEach(b => b.visible = m === 'city'); this.fxs.look(m, day); this.tune(); this.road.visible = !st && m !== 'live'; this.live.g.visible = m === 'live'; this.floor.visible = st; if (this.car) { this.mirror.visible = st && !real && !this.due && m !== 'liquid'; this.car.visible = !own && !real && !this.due; } this.shot = PHOTOS.length ? l.shot || (st ? 'front34' : 'back') : 'back'; if (this.photo) this.photo.visible = !!own;
    
  }
  size(w, h, q) { if (this.mode) this.tune(); this.r.setPixelRatio(1); this.r.setSize(Math.round(w * q), Math.round(h * q), false); this.cam.aspect = w / h; this.u.aspect.value = w / h; this.w = w; this.h = h; }
  // s: speed m/s, turn: -1..1 bend, brake: 0..1, dt seconds, spin: studio angle
  draw(s, turn, brake, dt, spin, shift) {
    if (!this.real && !this.car) return;
    const u = this.u, l = this.L, c = this.cam, st = l.st; if (this.mode === 'liquid') u.uT.value = (u.uT.value + dt * (.16 + Math.min(.5, s * .014))) % 1000; u.fogF.value = l.far * (1 - (st ? 0 : this.fog * .62 + this.rain * .2)); if (this.fog && !st) u.fogC.value.set(l.fog).lerp(C(this.day ? 0xe4e7ea : this.mode === 'live' ? 0x2c3647 : this.mode === 'dusk' ? 0x9b8a9c : 0x3a3a46), this.fog * .75); else u.fogC.value.set(l.fog); u.haze.value = st ? 0 : Math.min(.95, this.fog * .92 + this.rain * .25); if (!st) for (const n of ['sky0', 'sky1']) u[n].value.set(l[n]).lerp(u.fogC.value, this.fog * .8 + this.rain * .25); this.dist = (this.dist + s * dt) % (P * 840);
    u.uScroll.value = st ? 0 : this.dist % P; u.eScroll.value = st ? 0 : (this.dist * .16) % 1000; this.bendT += (turn - this.bendT) * Math.min(1, dt * 1.6); u.uBend.value = this.bendT * .0032; u.brake.value = brake; { const h = this.lights; u.lampU.value += (h.head - u.lampU.value) * Math.min(1, dt * 9); u.tl.value = h.left; u.tr.value = h.right; u.uDrive.value = 0; } if (this.car) { const v = this.car.u; v.brake.value = brake; v.lamps.value = .2 + .8 * u.lampU.value; v.blink.value = 1; v.turnL.value = u.tl.value; v.turnR.value = u.tr.value; if (!this.real) u.uFront.value = 0; }
    { const m = this.onMap(), w = this.which; if (w) { const k = m ? 3 : 1; this.sh.scale.set(w.L / 4 * (m ? 2 : 1), 1, w.W / 1.7 * k); this.sh.position.x = m ? 2.6 : 0; } if (m) { u.fogF.value = 900; } }
    if (!this.real) if (!st) for (const w of this.car.wheels) w.rotation.z -= w.dir * s * dt / this.car.r;
    if (this.real) { /* a photo does not turn */ } else if (st) { this.car.rotation.y = this.mirror.rotation.y = this.sh.rotation.y = spin; } else { this.car.rotation.y = this.sh.rotation.y = -this.bendT * .10; if (this.photo) this.photo.rotation.y = -Math.PI / 2; }
    if (!this.real) this.car.position.y = st ? 0 : Math.sin(this.dist * .9) * .004 * Math.min(1, s / 8);
    { const v = s * 3.6; if (!this.high) this.up = false; else if (v > 40) this.up = true; else if (v < 32) this.up = false; this.lift += ((this.up ? 1 : 0) - this.lift) * Math.min(1, dt * .9); if (Math.abs(this.lift) < .002) this.lift = 0; }
    u.uT2.value = (u.uT2.value + dt) % 1000; if (!st) { const w = this.fxq < 1 ? 0 : Math.max(this.rain, this.mode === 'city' && !this.day ? .34 : 0); u.wet.value += (w - u.wet.value) * Math.min(1, dt * .8 + (this.still ? 1 : 0)); } this.motes(dt, s); if (this.fxq !== this.fxWas) { this.fxWas = this.fxq; this.u.fx.value = this.fxq; this.tune(); }
    if (this.real) { this.sh.rotation.y = 0; this.place(dt, s); this.ray(); this.wetPass(c); this.r.clear(); this.r.render(this.scene, c); this.polish(); this.r.render(this.top, this.flat); this.after(dt, s, c); this.glowing(...this.spot); return; }
    u.uHz.value = .548; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = true;
    c.fov = l.fov + (st ? 0 : Math.min(5, s * .16)); c.position.set(...l.cam); if (!st) { if (this.car && this.which) { const k = Math.max(.90, this.car.s.L / 4.3), v = this.mode === 'live'; c.position.set(-(v ? 7.6 : 6.3) * k - this.lift * 1.4, (v ? 3.7 : 2.55) * k + this.lift * 1.7, c.position.z); } } if (!st) c.position.z += this.bendT * .5; else { if (c.aspect < 1.6) c.position.multiplyScalar(1.6 / c.aspect); c.position.multiplyScalar(Math.max(.94, Math.max(this.car.s.L / 4.1, this.car.s.H / 1.72))); if (this.panel > 1.2) c.position.multiplyScalar(1.24); } c.lookAt(l.look[0], !st && this.car && this.which ? this.mode === 'live' ? .35 : 1.0 : l.look[1], l.look[2] + (st ? 0 : this.bendT * 1.4));
    if (this.onMap()) { const V = this.over(s); c.fov = 40; c.position.set(...V.e); c.lookAt(V.e[0] + Math.cos(V.a), V.e[1] - Math.sin(V.a), 0); u.lampU.value *= 1; }
    { const k = this.onMap() ? 2.9 : 1; if (this.car && this.car.scale.x !== k) this.car.scale.setScalar(k); if (this.photo && this.photo.scale.x !== k) { this.photo.scale.setScalar(k); this.photo.position.y *= k > 1 ? k : 1 / 2.9; } }
    c.setViewOffset(this.w, this.h, ((shift && shift[0] || 0) + .14 * this.panel) * this.w, (shift && shift[1] || 0) * this.h, this.w, this.h); c.updateProjectionMatrix();
    { const v = new T.Vector3(c.position.x + 300, c.position.y, c.position.z).project(c); u.uHz.value = v.y * .5 + .5; } this.ray(); this.wetPass(c); this.r.clear(); this.r.render(this.scene, c); this.after(dt, s, c);
  }
}
