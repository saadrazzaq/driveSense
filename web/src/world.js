// The scenes: night city, dusk road, clear road and studio. Everything is drawn from code.
import * as T from 'three';
import { makeCar } from './car.js';
import { model, colour } from './models.js';
import { Live } from './live.js';
import { Signs } from './signs.js';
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
LOOK.live = { ...LOOK.dusk, eTop: 0x59647e, eMid: 0x4a5468, eHor: 0x7a8498, eGnd: 0x10151f, fog: 0x1b2638, far: 300, sky0: 0x0a101b, sky1: 0x24324a, road: 0x47546a, walk: 0x1a2435, line: 0xe8eef8, night: .8, cam: [-9.5, 5.2, 0], look: [9, .4, 0], fov: 46, key: [.2, .9, .3] };
LOOK.liquid = { ...LOOK.studio, eTop: 0xffd9d2, eMid: 0x8a4a78, eHor: 0xf08a78, eGnd: 0x241436, sky0: 0x1a1038, sky1: 0xb0305a, road: 0x4a2358, full: 1, wide: .50, foot: .665 };
LOOK.carbon = { ...LOOK.studio, eTop: 0xe8ebf0, eMid: 0x4c5158, eHor: 0x888f98, eGnd: 0x08090a, sky0: 0x050607, sky1: 0x24282d, road: 0x101215, cam: [6.6, 1.5, 4.5], shot: 'rear34', x: .66, wide: .40, foot: .70 };
LOOK.pearl = { ...LOOK.studio, eTop: 0xffffff, eMid: 0xd9dadd, eHor: 0xf6f3f0, eGnd: 0x8c8a8a, sky0: 0xe3e1e0, sky1: 0xffffff, road: 0xf0eeed, night: 0, light: 1, wide: .50, foot: .70 };
// The other half of the day. Clear Road and Pearl are drawn for the day above, all others for the night.
const BRIGHT = { eTop: 0xffffff, eMid: 0xdfe4ea, eHor: 0xf4f6f8, eGnd: 0x7d848d, night: 0 };
const OTHER = {
  city: { ...BRIGHT, city: 0, fog: 0xdfe6ec, sky0: 0x8fb4d8, sky1: 0xe6edf2, road: 0x8d949c, walk: 0xb9bfc5, line: 0xffffff },
  dusk: { ...BRIGHT, fog: 0xd5e2ea, sky0: 0x5d9bd6, sky1: 0xdcebf4, road: 0x858c92, walk: 0x8da178, line: 0xffffff },
  live: { ...BRIGHT, fog: 0xe3e9ef, sky0: 0xa9c8e6, sky1: 0xe9f0f5, road: 0xaab6c4, walk: 0xe3e8ec, line: 0xffffff },
  studio: { ...BRIGHT, sky0: 0xd3cdea, sky1: 0xf6f4fc, road: 0xd2cbea, walk: 0xd2cbea },
  liquid: { ...BRIGHT, sky0: 0xf3dfe6, sky1: 0xffffff, road: 0xe9bccb },
  carbon: { ...BRIGHT, sky0: 0xc3c9cf, sky1: 0xf3f5f7, road: 0xd3d8dd },
  clear: { eTop: 0x59647e, eMid: 0x4a5468, eHor: 0x7a8498, eGnd: 0x10151f, fog: 0x15181e, sky0: 0x080a0e, sky1: 0x1f242c, road: 0x2c323a, walk: 0x1b1f25, line: 0xdfe5ec, night: .85 },
  pearl: { eTop: 0xd9d4d6, eMid: 0x5a5356, eHor: 0x8d8487, eGnd: 0x100e0f, sky0: 0x141213, sky1: 0x4a4346, road: 0x2b2729, night: .3 }
}, DAYTIME = { clear: 1, pearl: 1 }, GRADE2 = { clear: [1.09, 1.08, 1.09, .5, 0], pearl: [1.04, 1.0, 1.04, .5, 0] };
// the number plate: photo place to plate place, worked out from its four corners
const PLATE = `uniform mat3 pm;uniform sampler2D pt;uniform float pk;vec3 plate(vec3 o,vec2 v,vec3 tint){if(pk<.5)return o;vec3 q=pm*vec3(v,1.);q.xy/=q.z;vec2 e=smoothstep(vec2(-.012,-.02),vec2(.004,.008),q.xy)*smoothstep(vec2(1.012,1.02),vec2(.996,.992),q.xy);if(e.x*e.y<=0.)return o;return mix(o,texture2D(pt,clamp(q.xy,0.,1.)).rgb*dot(tint,vec3(.33))*.86*(.90+.10*q.y),e.x*e.y);}`;
const CORNERS = { back: [[638, 799], [888, 799], [888, 926], [638, 926]], front34: [[217, 626], [342, 630], [344, 728], [217, 719]], rear34: [[1085, 1208], [1261, 1152], [1270, 1236], [1099, 1298]] };
function plane(n, c) { const P = CORNERS[n].map(p => [(p[0] / 3 - c.sx) / c.sw, 1 - (p[1] / 3 - c.sy) / c.sh]), Q = [[0, 1], [1, 1], [1, 0], [0, 0]], A = []; P.forEach(([x, y], i) => { const [u, v] = Q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }); for (let i = 0; i < 8; i++) { let b = i; for (let j = i; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[b][i])) b = j; [A[i], A[b]] = [A[b], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } } const h = A.map((a, i) => a[8] / a[i]); return new T.Matrix3().set(h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1); }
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
const bend = `uniform float uBend,uScroll,uOff; vec3 bendP(vec3 p){float x=max(p.x,0.);p.z+=uBend*x*x;return p;}`;
const fogG = `uniform vec3 fogC;uniform float fogF;float fogA(float d){return 1.-exp(-d*d/(fogF*fogF)*2.2);}`;
export class World {
  constructor(canvas, texSize) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false;
    const u = this.u = { eTop: { value: C(0) }, eMid: { value: C(0) }, eHor: { value: C(0) }, eGnd: { value: C(0) }, eGlow: { value: C(0) }, eBox: { value: 0 }, eCity: { value: 0 }, eScroll: { value: 0 }, key: { value: new T.Vector3(0, 1, 0) }, uBend: { value: 0 }, uScroll: { value: 0 }, uOff: { value: 0 }, fogC: { value: C(0) }, fogF: { value: 100 }, sky0: { value: C(0) }, sky1: { value: C(0) }, roadC: { value: C(0) }, walkC: { value: C(0) }, lineC: { value: C(0) }, night: { value: 0 }, brake: { value: 0 }, mode: { value: 0 }, aspect: { value: 1.7 }, uYaw: { value: 0 }, limitHot: { value: 0 }, uHz: { value: .548 }, haze: { value: 0 }, uT: { value: 0 }, lampU: { value: 0 }, tl: { value: 0 }, tr: { value: 0 }, uDrive: { value: 0 }, uFront: { value: 0 }, day: { value: 0 } };
    this.cam = new T.PerspectiveCamera(45, 1.7, .2, 600); this.scene = new T.Scene(); this.back = new T.Scene(); this.o = new T.Camera();
    this.car = null; this.texSize = texSize;
    this.photo = null; this.dist = 0; this.yaw = 0; this.bendT = 0; this.mode = '';
    this.sky(); this.ground(); this.city(); this.trees(); this.studio(); this.shadow(); this.real = false; this.shot = 'back'; this.shots = {}; this.lights = { head: 0, left: 0, right: 0, rev: 0 }; this.photos(); this.live = new Live(this); this.lift = 0; this.high = false; this.rain = 0; this.fog = 0; this.panel = 0; this.halo(); this.weather();
  }
  mat(v, f, o = {}) { return new T.ShaderMaterial({ uniforms: o.own ? { ...this.u, ...o.own } : this.u, vertexShader: v, fragmentShader: 'precision highp float;' + f, transparent: !!o.t, depthWrite: !o.t, depthTest: !o.nd, blending: o.add ? T.AdditiveBlending : T.NormalBlending, side: o.side || T.FrontSide }); }
  sky() {
    const m = this.mat(`varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`, `varying vec2 v;uniform vec3 sky0,sky1;uniform float day,mode,aspect,uYaw,uBend,uHz,haze,uT;uniform vec3 fogC;
float h(float n){return fract(sin(n*127.1)*43758.5);}float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
void main(){float y=v.y*.5+.5;vec2 p=vec2(v.x*aspect,v.y);vec3 c;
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
 if(mode<2.5)c=mix(c,fogC,haze*smoothstep(uHz+.55,uHz+.05,y));gl_FragColor=vec4(c,1.);}`, { nd: 1 });
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; this.back.add(q);
  }
  ground() {
    const g = new T.PlaneGeometry(540, 120, 150, 1); g.rotateX(-Math.PI / 2); g.translate(60, 0, 0);
    this.road = new T.Mesh(g, this.mat(bend + `varying vec3 p,wp;void main(){p=position;vec4 w=vec4(bendP(position),1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      `varying vec3 p,wp;uniform float uScroll,night,brake,mode,limitHot,lampU,tl,tr,day;uniform vec3 roadC,walkC,lineC;` + fogG + `
float h(vec2 n){return fract(sin(dot(n,vec2(127.1,311.7)))*43758.5);}float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float bar(float x,float c,float w,float a){return smoothstep(w+a,w,abs(x-c));}
void main(){float d=distance(wp,cameraPosition);float x=p.x+uScroll,z=p.z,a=.0022*d+.0025*d*step(0.,p.x)*min(1.,d*.02);float on=smoothstep(-2.25-a,-2.25,z)*smoothstep(5.6+a,5.6,z);
 vec3 c=mix(walkC,roadC,on);float city=mode<.5?1.:0.,dusk=(mode>.5&&mode<1.5)?1.:0.;
 float g=n2(vec2(x*3.,z*3.))*.5+n2(vec2(x*.35,z*1.1))*.5;c*=mix(1.,.86+.28*g,mode>1.5?.25:1.);
 float near=smoothstep(110.,30.,d);
 float dash=step(.42,fract(x/8.4))*bar(z,1.72,.065,a);c=mix(c,lineC,dash*near*.9);
 c=mix(c,mix(lineC,vec3(1.,.74,.25),city*.8),(bar(z,-2.02,.055,a)+bar(z,5.38,.055,a))*near*.8);
 // kerb and paving
 float k=bar(z,-2.35,.09,a)+bar(z,5.7,.09,a);c=mix(c,walkC*1.55+.03,k*(1.-dusk)*near);
 if(on<.5&&dusk<.5){vec2 t=abs(fract(vec2(x,z)*.8)-.5);c*=1.-.16*smoothstep(.46,.5,max(t.x,t.y))*smoothstep(45.,12.,d);}
 // zebra crossing once per block
 float zx=mod(x,${P}.)-96.;float zb=step(0.,zx)*step(zx,3.6)*on*smoothstep(.28,.32,abs(fract(z*.95)-.5));c=mix(c,lineC*.92,zb*city*near);
 // lamp pools, shop light and wet shine
 float lx=(fract(x/28.)-.5)*28.;float pl=exp(-(lx*lx*.028+(z+2.8)*(z+2.8)*.055))+exp(-(lx*lx*.028+(z-6.2)*(z-6.2)*.055));
 c+=vec3(1.,.70,.42)*pl*.26*night*city;
 float wet=n2(vec2(x*.5,z*.9));c+=vec3(.95,.45,.30)*city*(1.-day)*on*smoothstep(.45,.9,wet)*.12*smoothstep(8.,60.,d);
 c+=vec3(1.,.55,.35)*dusk*(1.-day)*on*pow(clamp(p.x/120.,0.,1.),.7)*.38;
 // head lamps and tail lamps of your car
 float f=p.x-1.6;float cone=smoothstep(.2,5.,f)*exp(-f*.075)*smoothstep(1.35+f*.17,.2+f*.05,abs(z));c+=vec3(.82,.90,1.)*cone*.50*lampU*max(night,.22);
 float t=length(vec2((p.x+3.)*.75,z*.8));c+=vec3(1.,.06,.05)*exp(-t*t*.62)*(.16*lampU+.46*brake)*max(night,.30);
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
    const g = this.merged(b), v = bend + `attribute vec2 sd;uniform float uFront;varying vec2 q,s;varying vec3 n;varying float d,wy;void main(){q=uv;s=sd;n=normal;vec3 w=position;if(uFront>.5&&w.z<-.9&&w.z>-3.4)w.y=-1.;w.x+=uOff-uScroll;wy=w.y;w=bendP(w);d=distance(w,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
    const f = `varying vec2 q,s;varying vec3 n;varying float d,wy;uniform float night,mode;` + fogG + `
float h(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5);}
void main(){float S=floor(s.x+.5);float r=h(vec2(S,3.));float N=night;vec3 wall=N>.5?mix(vec3(.085,.075,.11),vec3(.20,.12,.12),r)*(1.+.7*exp(-wy*.22)):mix(vec3(.86,.88,.91),vec3(.76,.79,.83),r);
 wall*=n.y>.5?.75:(abs(n.x)>.5?.80:1.);vec3 c=wall;
 if(s.y>.5&&s.y<1.5&&n.y<.5){vec2 cs=vec2(1.7+r*.9,3.1);vec2 g=vec2(q.x/cs.x,(q.y-4.6)/cs.y);vec2 i=floor(g),l=fract(g);float fade=smoothstep(130.,40.,d);
  if(q.y>4.8){float w=step(.24,l.x)*step(l.x,.76)*step(.22,l.y)*step(l.y,.78);float o=h(i+S);vec3 lit=mix(vec3(1.,.74,.42),vec3(.62,.78,1.),step(.86,h(i.yx+S)));
   vec3 win=N>.5?mix(vec3(.045,.055,.09),lit*(.45+.6*h(i*1.7)),step(.70,o)):vec3(.70,.75,.81);c=mix(c,win,w*mix(.35,1.,fade));}
  else if(q.y<3.9){float sw=5.2;float id=floor(q.x/sw);float x=fract(q.x/sw);float o=h(vec2(id,S));float w=step(.06,x)*step(x,.94)*step(.35,q.y)*step(q.y,2.9);
   vec3 sc=o<.35?vec3(1.,.70,.38):o<.55?vec3(.55,.80,1.):o<.72?vec3(1.,.42,.36):vec3(.10,.10,.14);
   if(N>.5){c=mix(c,sc*(.55+.35*sin(q.y*2.+o*9.))*(.75+.25*step(.02,abs(fract(x*3.)-.5)-.0)),w);float sg=step(.12,x)*step(x,.88)*step(3.12,q.y)*step(q.y,3.68);c=mix(c,sc*1.15*(.5+.5*step(.35,h(vec2(floor(q.x*3.2),floor(q.y*3.6)+S)))),sg*step(o,.72));}
   else c=mix(c,vec3(.66,.71,.77),w);}}
 if(s.y>1.5&&s.y<2.5)c=N>.5?vec3(1.,.86,.64)*1.25:vec3(.8);
 if(s.y>2.5){vec3 k=h(vec2(S,1.))>.5?vec3(.25,.85,1.):vec3(1.,.28,.35);c=N>.5?k*(.45+.75*step(.3,h(vec2(floor(q.y*1.7),floor(q.x*2.)+S)))):vec3(.8,.83,.87);}
 gl_FragColor=vec4(mix(c,fogC,fogA(d)*(N>.5?.92:1.)),1.);}`;
    this.blocks = [-1, 0, 1].map(i => { const m = new T.Mesh(g, this.mat(v, f, { own: { uOff: { value: i * P } } })); m.frustumCulled = false; this.scene.add(m); return m; });
    // glow around the lamps
    const lp = []; for (let i = 0; i < 9; i++) lp.push((i - 1) * 28 + 14, 6.8, -1.35, (i - 1) * 28 + 14, 6.8, 4.75); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
    this.glow = new T.Points(lg, this.mat(bend + `uniform float aspect,uFront;varying float k;void main(){vec3 w=position;if(uFront>.5&&w.z<0.)w.y=-60.;w.x=w.x-mod(uScroll,28.);w=bendP(w);vec4 q=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*q;k=smoothstep(170.,40.,-q.z);gl_PointSize=clamp(1500./max(-q.z,4.),4.,170.);}`, `varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(vec3(1.,.72,.42)*a*k*.75,1.);}`, { t: 1, add: 1 })); this.glow.frustumCulled = false; this.scene.add(this.glow);
  }
  trees() {
    let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, v = [], ix = [];
    for (let i = 0; i < 90; i++) { const s = rnd() > .5 ? 1 : -1, x = rnd() * P, z = s > 0 ? 17 + rnd() * rnd() * 40 : -13 - rnd() * rnd() * 40, h = 3.5 + rnd() * 4.5, w = h * .22; for (let k = 0; k < 3; k++) { const y = h * (.10 + k * .27), t = h * (.55 + k * .225), a = w * (1 - k * .26), j = v.length / 3; v.push(x, y, z - a, x, y, z + a, x, t, z); ix.push(j, j + 1, j + 2); } }
    for (let i = 0; i < 6; i++) for (const z of [-2.75, 6.1]) { const x = i * 28 + 5, j = v.length / 3; v.push(x, 0, z - .07, x, 0, z + .07, x, .95, z + .07, x, .95, z - .07); ix.push(j, j + 1, j + 2, j, j + 2, j + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
    this.wood = [-1, 0, 1].map(i => { const m = new T.Mesh(g, this.mat(bend + `varying float d,y;void main(){vec3 w=position;y=w.y;w.x+=uOff-uScroll;w=bendP(w);d=distance(w,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `varying float d,y;uniform float day;` + fogG + `void main(){gl_FragColor=vec4(mix(mix(mix(vec3(.10,.08,.17),vec3(.18,.32,.21),day),mix(vec3(.22,.14,.27),vec3(.34,.50,.31),day),clamp(y/8.,0.,1.)),fogC,fogA(d)),1.);}`, { own: { uOff: { value: i * P } }, side: T.DoubleSide })); m.frustumCulled = false; this.scene.add(m); return m; });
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
    const g = new T.PlaneGeometry(5.6, 3.4); g.rotateX(-Math.PI / 2);
    this.sh = new T.Mesh(g, this.mat(`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.012,position.z,1.);}`, `varying vec2 q;void main(){vec2 d=max(abs(q)-vec2(.52,.38),0.)/vec2(.48,.62);float a=1.-smoothstep(0.,1.,length(d));gl_FragColor=vec4(0.,0.,.01,a*a*.80);}`, { t: 1 })); this.sh.renderOrder = 2; this.scene.add(this.sh);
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
      const u = { col: { value: tex(c) }, msk: { value: tex(m) }, tint: { value: new T.Vector3(1, 1, 1) }, lampK: this.u.lampU, tl: this.u.tl, tr: this.u.tr, brake: this.u.brake, spin: { value: 0 }, sweep: { value: 0 }, uScroll: this.u.uScroll, pm: { value: plane(n, CAMS[n]) }, pt: this.pt, pk: this.pk, roll: { value: 0 }, fast: { value: 0 } };
      const q = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: n === 'back' ? BACK : `precision highp float;varying vec2 v;${PLATE}uniform sampler2D col,msk;uniform vec3 tint;uniform float lampK,brake,spin,sweep,uScroll,tl,tr;
void main(){vec4 m=texture2D(msk,v);if(m.r<.01)discard;vec3 a=texture2D(col,vec2(v.x,.5+v.y*.5)).rgb,b=texture2D(col,vec2(v.x,v.y*.5)).rgb,c=mix(a,b,spin);
 float l=dot(c,vec3(.3,.59,.11));vec3 o=c*tint;o=mix(o,o*o*1.55,${n === 'rear34' ? '.45' : '.30'}*step(.5,sweep));
 o=plate(o,v,tint);float s=fract(uScroll/28.)*1.9-.45;float w=exp(-pow((1.-v.x-s+v.y*.25)*4.2,2.));o+=sweep*w*(c*vec3(1.,.72,.45)*.42+vec3(1.,.75,.5)*smoothstep(.35,.9,l)*.16);
 ${n === 'rear34' ? 'o=mix(o,o*vec3(.52,.40,.40),m.g*(1.-max(lampK,brake)));o+=(c*(lampK*.42+brake*1.0)+vec3(1.,.10,.06)*brake*.42)*m.g;' : 'o+=(c*.55+vec3(.86,.93,1.)*.62)*m.g*lampK;'}
 float ind=${n === 'rear34' ? 'v.x<.7?tl:tr' : 'v.x>.2?tl:tr'};o=mix(o,vec3(1.,.56,.08)*(.72+.75*l),clamp(m.b*1.5,0.,1.)*ind);gl_FragColor=vec4(o,m.r);}` })); q.frustumCulled = false; q.visible = false; this.top.add(q); this.shots[n] = { q, u, c: CAMS[n] };
    }
  }
  // light that spills over the edge of the lamps
  halo() {
    const p = [], c = []; for (let i = 0; i < 7; i++) { p.push(new T.Vector4(0, 0, 1, 0)); c.push(new T.Vector3()); } this.gl = { p: { value: p }, c: { value: c }, asp: this.u.aspect }; let code = ''; for (let i = 0; i < 7; i++) code += `{vec2 d=(v-p[${i}].xy)*vec2(asp,1.)/p[${i}].z;float r=length(d);o+=c[${i}]*(exp(-r*r*5.)*.85+exp(-r*2.6)*.30+p[${i}].w*exp(-abs(d.y)*26.-abs(d.x)*1.1)*.55);}`;
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.gl, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `precision highp float;varying vec2 v;uniform vec4 p[7];uniform vec3 c[7];uniform float asp;void main(){vec3 o=vec3(0.);${code}gl_FragColor=vec4(o,1.);}` })); q.frustumCulled = false; this.shine = new T.Scene(); this.shine.add(q);
  }
  glowing(ox, oy, k) {
    const h = this.lights, u = this.u, H = this.h, W = this.w, soft = this.day ? .45 : 1, am = [1, .50, .07], wh = [.80, .90, 1], rd = [1, .07, .05], br = u.brake.value, on = u.lampU.value, L = this.shot === 'back' ? [[96, 138, 36, .15, rd, br * .8 + on * .14], [419, 138, 36, .15, rd, br * .8 + on * .14], [257, 53, 20, .5, rd, br * .8], [97, 150, 28, 0, am, u.tl.value * .85], [418, 150, 28, 0, am, u.tr.value * .85], [135, 151, 30, .2, wh, h.rev * .85], [380, 151, 30, .2, wh, h.rev * .85]] : this.shot === 'front34' ? [[212, 148, 46, .8, wh, on * .85], [53, 143, 26, .5, wh, on * .55], [211, 209, 17, .2, wh, on * .35], [184, 152, 30, 0, am, u.tl.value * .8], [54, 144, 22, 0, am, u.tr.value * .7], [0, 0, 1, 0, wh, 0]]
      : [[252, 289, 58, .25, rd, br * .75 + on * .12], [462, 265, 34, .2, rd, br * .65 + on * .10], [344, 173, 24, .5, rd, br * .8], [244, 304, 34, 0, am, u.tl.value * .8], [462, 277, 26, 0, am, u.tr.value * .8], [294, 303, 36, .2, wh, h.rev * .8]];
    let any = false; while (L.length < 7) L.push([0, 0, 1, 0, wh, 0]); L.forEach((g, i) => { this.gl.p.value[i].set((ox + g[0] * k) / W, 1 - (oy + g[1] * k) / H, g[2] * k / H, g[3]); this.gl.c.value[i].set(...g[4]).multiplyScalar(g[5] * soft); if (g[5] > .01) any = true; }); if (any) this.r.render(this.shine, this.flat);
  }
  weather() { // rain streaks in front of everything
    const u = { t: { value: 0 }, k: { value: 0 }, a: this.u.aspect, v: { value: 0 }, dark: { value: 1 } }; this.wet = u; const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `precision highp float;varying vec2 p;uniform float t,k,a,v,dark;float h(vec2 n){return fract(sin(dot(n,vec2(127.1,311.7)))*43758.5);}
float lay(vec2 q,float s,float f){q.x+=q.y*(.10+v*.05)*sign(q.x+.001);q*=vec2(s,s*.16);q.y+=t*f;vec2 i=floor(q);float r=h(i);q.y+=r*3.;i=floor(q);vec2 l=fract(q);r=h(i+7.);float x=.15+.7*h(i+3.);return step(1.-k*.55,r)*smoothstep(.045,.0,abs(l.x-x))*smoothstep(.0,.25,l.y)*smoothstep(.95,.4,l.y);}
void main(){vec2 q=vec2(p.x*a,p.y);float c=lay(q,17.,4.2)*.55+lay(q+3.1,27.,5.4)*.38+lay(q+8.7,42.,6.6)*.24;gl_FragColor=vec4(mix(vec3(.35,.40,.48),vec3(.82,.88,1.),dark),c*(.55+k*.4));}` })); q.frustumCulled = false; this.drops = new T.Scene(); this.drops.add(q); }
  after(dt, s) { if (!this.rain || this.L.st) return; const w = this.wet; w.t.value = (w.t.value + dt * (1 + s * .03)) % 1000; w.k.value = this.rain; w.v.value = Math.min(3, s / 8); w.dark.value = this.day ? 0 : 1; this.r.render(this.drops, this.flat); }
  model() { if (this.car && !this.fresh) return; this.fresh = false; const was = this.car; if (was) { this.scene.remove(was, this.mirror); was.free(); } const m = this.which || model('raize'); this.car = makeCar(this.texSize, this.u, m, this.paint === undefined ? 0x70091c : this.paint, { pt: this.pt, pk: this.pk }); this.scene.add(this.car); this.mirror = this.car.clone(true); this.mirror.scale.y = -1; this.mirror.traverse(o => { if (o.isMesh) o.renderOrder = .5; }); this.scene.add(this.mirror); this.sh.scale.set(m.L / 4, 1, m.W / 1.7); }
  /** Another model or colour. */
  choose(id, col) { const m = model(id), p = colour(col); if (!m) return; const same = this.which === m; this.which = m; this.paint = p; if (same && this.car && !this.fresh) this.car.paint(p); else { this.fresh = true; if (!this.real) this.model(); } if (this.mode) this.look(this.mode); }
  board(list, icon) { if (!this.signs) { if (!list.length) return; this.signs = new Signs(this.scene, icon); } const b = this.bendT * .0032; this.signs.set(this.L.st ? [] : list.map(e => [e[0], e[1], this.mode === 'live' ? e[2] : e[2] + b * Math.max(0, e[1]) ** 2]), this.day ? 1 : .88, this.mode === 'live' ? .74 : 1); }
  setReal(on) { this.real = on; if (!on) this.model(); if (this.mode) this.look(this.mode); }
  // the higher view: the camera climbs, the tyres stay where they are
  eye(c) { if (this.lift < .001 || this.shot !== 'back') return c; const e = [c.e[0], c.e[1] * (1 + (this.mode === 'live' ? .30 : .62) * this.lift), c.e[2]], d = -1.2625 - c.e[0]; return { ...c, e, cy: c.cy - c.f * (e[1] - c.e[1]) / d }; }
  place(dt, s) { // puts the photo on the screen and the camera where the photographer stood
    const st = this.L.st, L = this.L, o = this.shots[this.shot], c = st ? o.c : this.eye(this.mode === 'live' ? CAMS.high : o.c), H = this.h, W = this.w, k = st ? Math.min(W * (L.wide || .56) / c.sw, H * .62 / c.sh) : H * (this.mode === 'live' ? .40 - .075 * this.lift : .53 - .12 * this.lift) / c.sh;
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
    this.mode = m; this.day = day = !!day; const l = this.L = day === !!DAYTIME[m] ? LOOK[m] : { ...LOOK[m], ...OTHER[m] }, u = this.u; u.day.value = day ? 1 : 0; for (const k of ['eTop', 'eMid', 'eHor', 'eGnd', 'eGlow', 'sky0', 'sky1']) u[k].value.set(l[k]);
    u.fogC.value.set(l.fog); u.fogF.value = l.far; u.roadC.value.set(l.road); u.walkC.value.set(l.walk); u.lineC.value.set(l.line); u.eBox.value = l.box; u.eCity.value = l.city; u.night.value = l.night; u.key.value.set(...l.key).normalize(); u.mode.value = { city: 0, dusk: 1, clear: 2, studio: 3, liquid: 4, carbon: 5, pearl: 6, live: 7 }[m];
    const st = !!l.st, real = this.real, own = this.photo && !st && !real; this.blocks.forEach(b => b.visible = m === 'city'); this.glow.visible = m === 'city'; this.wood.forEach(b => b.visible = m === 'dusk'); this.road.visible = !st && m !== 'live'; this.live.g.visible = m === 'live'; this.floor.visible = st; if (this.car) { this.mirror.visible = st && !real && m !== 'liquid'; this.car.visible = !own && !real; } this.shot = l.shot || (st ? 'front34' : 'back'); if (this.photo) this.photo.visible = !!own;
    
  }
  size(w, h, q) { this.r.setPixelRatio(1); this.r.setSize(Math.round(w * q), Math.round(h * q), false); this.cam.aspect = w / h; this.u.aspect.value = w / h; this.w = w; this.h = h; }
  // s: speed m/s, turn: -1..1 bend, brake: 0..1, dt seconds, spin: studio angle
  draw(s, turn, brake, dt, spin, shift) {
    const u = this.u, l = this.L, c = this.cam, st = l.st; if (this.mode === 'liquid') u.uT.value = (u.uT.value + dt * (.16 + Math.min(.5, s * .014))) % 1000; u.fogF.value = l.far * (1 - (st ? 0 : this.fog * .62 + this.rain * .2)); if (this.fog && !st) u.fogC.value.set(l.fog).lerp(C(this.day ? 0xe4e7ea : this.mode === 'live' ? 0x2c3647 : this.mode === 'dusk' ? 0x9b8a9c : 0x3a3a46), this.fog * .75); else u.fogC.value.set(l.fog); u.haze.value = st ? 0 : Math.min(.95, this.fog * .92 + this.rain * .25); if (!st) for (const n of ['sky0', 'sky1']) u[n].value.set(l[n]).lerp(u.fogC.value, this.fog * .8 + this.rain * .25); this.dist = (this.dist + s * dt) % (P * 840);
    u.uScroll.value = st ? 0 : this.dist % P; u.eScroll.value = st ? 0 : (this.dist * .16) % 1000; this.bendT += (turn - this.bendT) * Math.min(1, dt * 1.6); u.uBend.value = this.bendT * .0032; u.brake.value = brake; { const h = this.lights; u.lampU.value += (h.head - u.lampU.value) * Math.min(1, dt * 9); u.tl.value = h.left; u.tr.value = h.right; u.uDrive.value = 0; } if (this.car) { const v = this.car.u; v.brake.value = brake; v.lamps.value = .2 + .8 * u.lampU.value; v.blink.value = 1; v.turnL.value = u.tl.value; v.turnR.value = u.tr.value; if (!this.real) u.uFront.value = 0; }
    if (!this.real) if (!st) for (const w of this.car.wheels) w.rotation.z -= w.dir * s * dt / this.car.r;
    if (this.real) { /* a photo does not turn */ } else if (st) { this.car.rotation.y = this.mirror.rotation.y = this.sh.rotation.y = spin; } else { this.car.rotation.y = this.sh.rotation.y = -this.bendT * .10; if (this.photo) this.photo.rotation.y = -Math.PI / 2; }
    if (!this.real) this.car.position.y = st ? 0 : Math.sin(this.dist * .9) * .004 * Math.min(1, s / 8);
    { const v = s * 3.6; if (!this.high) this.up = false; else if (v > 40) this.up = true; else if (v < 32) this.up = false; this.lift += ((this.up ? 1 : 0) - this.lift) * Math.min(1, dt * .9); if (Math.abs(this.lift) < .002) this.lift = 0; }
    if (this.real) { this.sh.rotation.y = 0; this.place(dt, s); this.r.clear(); this.r.render(this.back, this.o); this.r.render(this.scene, c); this.r.render(this.top, this.flat); this.glowing(...this.spot); this.after(dt, s); return; }
    u.uHz.value = .548; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = true;
    c.fov = l.fov + (st ? 0 : Math.min(5, s * .16)); c.position.set(...l.cam); if (!st) { if (this.car && this.which) { const k = Math.max(.90, this.car.s.L / 4.3), v = this.mode === 'live'; c.position.set(-(v ? 7.6 : 6.3) * k - this.lift * 1.4, (v ? 3.7 : 2.55) * k + this.lift * 1.7, c.position.z); } } if (!st) c.position.z += this.bendT * .5; else { if (c.aspect < 1.6) c.position.multiplyScalar(1.6 / c.aspect); c.position.multiplyScalar(Math.max(.94, Math.max(this.car.s.L / 4.1, this.car.s.H / 1.72))); if (this.panel > 1.2) c.position.multiplyScalar(1.24); } c.lookAt(l.look[0], !st && this.car && this.which ? this.mode === 'live' ? .35 : 1.0 : l.look[1], l.look[2] + (st ? 0 : this.bendT * 1.4));
    c.setViewOffset(this.w, this.h, ((shift && shift[0] || 0) + .14 * this.panel) * this.w, (shift && shift[1] || 0) * this.h, this.w, this.h); c.updateProjectionMatrix();
    this.r.clear(); this.r.render(this.back, this.o); this.r.render(this.scene, c); this.after(dt, s);
  }
}
