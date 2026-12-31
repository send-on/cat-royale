import * as THREE from 'three'; import { FACE } from './shape.js'; import { MZ } from './dogs.js'; import { DOGCOAT, DOG_REAL, DOG_PAINT } from './dogcoat.js'; import { lit, NOISE } from '../gfx/shared.js';
const col = (h) => new THREE.Color(h ?? 0);
export function coatUniforms(c, J, b) {
  if (c.dog) return { ...Object.fromEntries(Object.entries({ cBase: c.base, cLight: c.light, cDark: c.dark, cUnder: c.under, cPoint: c.point, cBack: c.top, cNose: c.nose, cEar: c.ear, cTip: c.tip ?? c.under }).map(([k, v]) => [k, { value: c.gain && k !== 'cNose' && k !== 'cEar' ? col(v).multiplyScalar(c.gain) : col(v) }])), ...Object.fromEntries(['kM', 'kN', 'kT'].map((k) => [k, { value: new THREE.Vector4(...c[k]) }])),
    uHk: { value: b.hk }, uDg: { value: new THREE.Vector4(b.mid, b.hz, 0.335 + b.up, MZ(b) + b.mz) }, uHead: { value: new THREE.Vector4(...J.head, b.head) }, uGhost: { value: 0 }, uWisp: { value: 0 }, uTintC: { value: new THREE.Color(0, 0, 0) }, uTint: { value: 0 }, uPuff: { value: 0 }, uFace: { value: new THREE.Vector4(FACE(b).x, FACE(b).y, FACE(b).m, b.cute ? 1 : 0) } };
  const w = c.white; return {
    cBase: { value: col(c.base) }, cLight: { value: col(c.light) }, cDark: { value: col(c.dark) }, cUnder: { value: col(c.under) }, cPoint: { value: col(c.pointC) }, cBack: { value: col(c.backC) }, cPA: { value: col(c.patchA) }, cPB: { value: col(c.patchB) }, cNose: { value: col(c.nose) }, cEar: { value: col(c.ear) }, cTip: { value: col(c.tailTip ?? c.base) },
    kA: { value: new THREE.Vector4(c.stripe, c.freq * (c.stripe ? 1 : 1), c.points || 0, c.back || 0) }, kB: { value: new THREE.Vector4(w.muzzle, w.chest, w.fs, w.hs) }, kC: { value: new THREE.Vector4(w.belly, w.tip, w.blaze, c.patch || 0) }, kE: { value: new THREE.Vector4(c.mottle || 0, c.streak || 0, c.inner || 0, 0) }, kD: { value: new THREE.Vector4(c.legStripe || 0, c.tailBand || 0, c.tailTip ? 1 : 0, c.darkTail || 0) },
    uHead: { value: new THREE.Vector4(J.head[0], J.head[1], J.head[2], b.head) }, uGhost: { value: 0 }, uWisp: { value: 0 }, uTintC: { value: new THREE.Color(0, 0, 0) }, uTint: { value: 0 }, uPuff: { value: 0 }, uFace: { value: new THREE.Vector4(FACE(b).x, FACE(b).y, FACE(b).m, b.cute ? 1 : 0) },
  };
}
const COAT = /* glsl */`
uniform vec3 cBase,cLight,cDark,cUnder,cPoint,cBack,cPA,cPB,cNose,cEar,cTip; uniform vec4 kA,kB,kC,kD,kE,uHead,uFace; uniform vec3 uTintC; uniform float uTint,uGhost;
varying vec3 vR; varying vec4 vFur; varying float vPart;
vec3 coat(vec3 p, out float shiny){ shiny=0.;
  vec3 h=(p-uHead.xyz)/uHead.w; float ax=abs(h.x); vec3 m3=vec3(0.,-.02,.0615); m3+=(h-m3)/uFace.z; float mx=abs(m3.x); float hd=length(h); float isHead=smoothstep(.125,.095,hd+max(0.,-h.z-.02)*.9);
  float n1=vn3(p*14.), n2=vn3(p*vec3(46.,46.,30.)), n3=vn3(p*130.); float w=(n1-.5)*.05+(n2-.5)*.014; float tail=smoothstep(-.29,-.36,p.z); float leg=smoothstep(.27,.17,p.y)*(1.-tail);
  // body: pale below, deeper along the back
  float up=smoothstep(.27,.47,p.y+w); vec3 c=mix(cLight,cBase,up); c=mix(c,cBack,kA.w*smoothstep(.36,.5,p.y+w*1.4)*(1.-isHead));
  c*=.93+.14*n3;
  // mackerel stripes that follow the ribs, bars on the legs and rings on the tail
  float fr=kA.y; float s1=sin((p.z*1.05-p.y*.28+w*1.5)*118.*fr+sin(p.y*26.+n1*3.)*.7); float st=smoothstep(.15,.85,s1+(n2-.5)*.7)*smoothstep(.27,.4,p.y+w)*(1.-isHead)*(1.-tail);
  float spine=smoothstep(.03,.008,abs(p.x)+w*.4)*smoothstep(.44,.48,p.y)*(1.-isHead)*(1.-tail); st=max(st*.75,spine*.9);
  float sl=sin((p.y+w*.35)*150.); st=max(st,smoothstep(.1,.8,sl)*leg*kD.x*smoothstep(.055,.1,p.y));
  float tz=(-.32-p.z)*78.; st=mix(st,smoothstep(.0,.7,sin(tz+n1*1.5)),tail*kD.y);
  // the face: an M on the brow, lines from the eyes
  float bz=smoothstep(.02,.05,h.y)*isHead; float m=smoothstep(.25,.8,sin(ax*330.+h.z*24.+(n2-.5)*1.2))*bz*smoothstep(.052,.035,ax);
  float ch=smoothstep(.35,.9,sin((h.y*1.0+ax*.25)*230.+n1*3.))*smoothstep(.045,.06,ax)*smoothstep(.02,-.005,h.y)*smoothstep(-.06,-.045,h.y)*isHead;
  float el=smoothstep(.0065,.002,abs(h.y-uFace.y+.008+(ax-.05)*.28))*smoothstep(.052,.058,ax)*isHead; st=max(st*(1.-isHead),max(m,max(ch*.55,el*.9)));
  vec3 pc=mix(c,cPoint*(.86+.28*n2),kA.z*max(isHead*smoothstep(-.075,.02,h.y+ax*.25+w),max(leg*.75*smoothstep(.2,.08,p.y),tail*.75))); c=pc;
  c=mix(c,cPoint*.8,kD.w*max(tail,leg*smoothstep(.16,.05,p.y))); c=mix(c,cDark,st*kA.x*.86);
  c=mix(c,cTip,kD.z*smoothstep(-.74,-.79,p.z+w)*tail);
  // soft ticking: darker flecks that run with the fur along the back and legs, warmer brow
  if(kE.x>0.){ float a=vn3(p*vec3(62.,40.,24.)+5.), b=vn3(p*vec3(26.,20.,13.)+9.); float mt=smoothstep(.5,.85,a*.6+b*.5)*mix(1.,.55,isHead)*smoothstep(.12,.3,p.y+.1*tail); c=mix(c,cDark,mt*kE.x*.42); c=mix(c,cLight,smoothstep(.62,.3,a*.5+b*.5)*kE.x*.16); c=mix(c,cBack*.96,isHead*smoothstep(.02,.05,h.y)*smoothstep(.05,.02,ax)*.45*kE.x); c=mix(c,cLight*1.05,isHead*smoothstep(.04,.065,ax)*smoothstep(.02,-.02,h.y)*.5*kE.x); }
  // calico patches
  if(kC.w>0.){ float a=vn3(p*vec3(7.,8.,6.5)+3.1), b=vn3(p*vec3(8.,7.,7.)+17.3); c=mix(c,cPA*(.88+.25*n2),smoothstep(.52,.55,a+w)*kC.w); c=mix(c,cPB*(.8+.4*n2),smoothstep(.57,.6,b+w)*kC.w); }
  // white: muzzle, chin, blaze, chest, belly, socks, tail tip
  float mz=smoothstep(.012,-.012,h.y+.012+ax*.35-(h.z-.05)*.5+w*.5)*smoothstep(.03,.055,h.z)*isHead; float bl=smoothstep(.006,-.006,ax-(.012+.02*smoothstep(.03,-.03,h.y)-.008*smoothstep(.02,.08,h.y)*(1.7-kC.z))+w*.25)*smoothstep(.0,.03,h.z)*isHead*smoothstep(.095,.07,h.y);
  float jaw=smoothstep(-.03,-.05,h.y+w*.4+ax*.32)*isHead*smoothstep(-.02,.03,h.z); float wh=max(mz*kB.x,max(bl*kC.z,jaw*kB.x));
  if(kE.y>0.){ float sk=h.x-.007-(h.y-.05)*.12+(n2-.5)*.006; wh=max(wh,smoothstep(.0042,.0012,abs(sk))*smoothstep(.034,.042,h.y)*smoothstep(.078,.066,h.y)*isHead*step(0.,h.z)*.8*kE.y); }
  if(kE.z>0.){ float ic=length(vec2(ax-.017,(h.y-.012+.013*uFace.w)*.62)); wh=max(wh,smoothstep(.009,.004,ic+(n2-.5)*.004)*isHead*step(.03,h.z)*.75*kE.z); }
  float chest=smoothstep(.03,-.03,.215-.12*kB.y-p.z+(p.y-.34)*.3+abs(p.x)*(1.3-.7*kB.y)+w)*smoothstep(.15,.2,p.y)*(1.-isHead); wh=max(wh,chest*kB.y);
  wh=max(wh,smoothstep(.31,.26,p.y+w+abs(p.x)*.35)*kC.x*(1.-leg)*(1.-tail));
  float sock=p.z>-.02?kB.z:kB.w; wh=max(wh,step(.01,sock)*smoothstep(.02,-.02,p.y-sock*.2+w*1.2)*(1.-tail)); wh=max(wh,kC.y*smoothstep(-.7,-.8,p.z+w)*tail);
  c=mix(c,cUnder*(.95+.07*n3),wh);
  // nose leather, lip line, eye rims
  float ns=smoothstep(.0118,.0095,length(vec3(mx*.95,(m3.y+.0135)*1.25,(m3.z-.099)*.62)))*step(.08,m3.z); c=mix(c,cNose,ns); shiny=ns;
  float lw=1.+.7*uFace.w; float lip=smoothstep(.0021*lw,.0008*lw,abs(m3.y+.0462-(.0055-.002*uFace.w)*smoothstep(.0,.012,abs(mx-.011))-smoothstep(.016-.003*uFace.w,.034+.004*uFace.w,mx)*(.0065+.0125*uFace.w)))*smoothstep(.033+.004*uFace.w,.027+.004*uFace.w,mx)*step(.07,m3.z); lip=max(lip,smoothstep(.0017*lw,.0006*lw,mx)*step(m3.y,-.021)*step(-.0405,m3.y)*step(.080,m3.z)); c=mix(c,cNose*.4,lip*.6);
  float dots=smoothstep(.5,.2,length(fract(vec2(ax*150.,h.y*170.+floor(ax*150.)*.5))-.5)*1.6)*smoothstep(.008,.014,ax)*smoothstep(.034,.028,ax)*smoothstep(-.02,-.026,h.y)*smoothstep(-.046,-.04,h.y)*step(.075,h.z)*(1.-uFace.w); c=mix(c,c*.6,dots*.5);
  float er=length(vec2(ax-.0365,h.y-.014))*.93; c=mix(c,mix(cDark*.35,c*.3,.4),smoothstep(.0274,.0252,er)*step(.03,h.z)*.75*(1.-uFace.w));
  return c; }`;
// the coat a painter would give it: the same markings in flat washes, tufted at the edges, lit from over the shoulder
const PAINT = { ink: 1, lift: 'part>2.5?.010:0.', vert: `if(part<.5){ float tl=smoothstep(-.3,-.4,position.z); float L=fur.w*(1.+uPuff*(tl*2.6+.7)); float tf=vn3(position*vec3(70.,58.,70.)+3.); vec3 gd=normalize(objectNormal*.8+fur.xyz*.3); vec3 fh=(position-uHead.xyz)/uHead.w; float bare=smoothstep(.0,.03,fh.z)*smoothstep(.14,.11,length(fh)); transformed+=(1.-bare)*gd*min(L,.010+(L-.010)*.4)*(.45+.55*smoothstep(.35,.75,tf)*smoothstep(.006,.020,L)); }`,
  albedo: `float shiny=0.; vec3 cc; if(vPart>2.5){ vec3 q=vR; float sx=q.x<0.?-1.:1.; vec2 e0=vec2(uFace.x*sx,uFace.y)*uHead.w+uHead.xy; vec2 dv=q.xy-e0; q.xy=e0+vec2(dv.x*1.25,dv.y+(dv.y>0.?.018:-.014)*uHead.w); q.z-=.004; cc=coat(q,shiny)*.97; cc=mix(cc,cDark*.16,smoothstep(.93,.97,vFur.x)*smoothstep(-.05,.1,vFur.y)); } else if(vPart>1.5){ cc=mix(cEar*1.05,mix(cEar,cUnder,.5),smoothstep(.55,.62,vFur.y+.2*abs(vFur.x))); cc=mix(cc,coat(vR,shiny),smoothstep(.84,.9,max(abs(vFur.x),vFur.y))); } else cc=coat(vR,shiny); diffuseColor.rgb=cc;`,
  emissive: '', final: `{ float cl=dot(cc,vec3(.3,.5,.2)); vec3 q=max(mix(vec3(cl),cc,1.34),vec3(0.)); q=pow(q+1e-5,vec3(.84)); float jag=vn3(vR*vec3(78.,34.,78.))-.5; float len=vPart<.5?smoothstep(.002,.010,vFur.w):0.; vec3 fh=(vR-uHead.xyz)/uHead.w; float fc=smoothstep(.13,.10,length(fh))*smoothstep(-.02,.045,fh.z); float n1=dot(normal,normalize(vec3(-.42,.78,.46)))+jag*.30*len*(1.-.6*fc)+fc*(.45+.8*smoothstep(-.070,-.058,fh.y)); float k1=smoothstep(.02,.10,n1), k2=smoothstep(-.42,-.34,n1); vec3 li=vec3(1.01,.965,.89), mi=vec3(.76,.65,.72), lo=vec3(.52,.44,.62);
    vec3 lvl=mix(vec3(.56,.60,.84),vec3(1.03,1.,.96),smoothstep(.12,.62,t))*mix(vec3(1.),hue*1.08,.22); outgoingLight=q*mix(mix(lo,mi,k2),li,k1)*lvl*mix(.86,1.,smoothstep(.2,.6,gS)); float rm=smoothstep(.60,.68,1.-abs(dot(normal,normalize(vViewPosition)))+jag*.12)*smoothstep(.1,.35,wN.y); outgoingLight=mix(outgoingLight,min(q*1.4+.10,vec3(1.))*lvl,rm*.45); outgoingLight=mix(outgoingLight,uTintC,uTint*.75); if(uWisp>.5){ float gv=1.-abs(dot(normal,normalize(vViewPosition))); vec3 gc=mix(q*lvl,vec3(.62,.76,.98),.62)*mix(.80,1.06,k1); outgoingLight=mix(gc,vec3(.93,.98,1.),smoothstep(.42,.62,gv+jag*.12)); } inkK=uGhost+uWisp>0.?-8.:1.; }` };
const PAINTDOG = { ...PAINT, albedo: DOG_PAINT };
export function furMaterial(u, shells = 0, dog = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0 });
  return lit(m, { uniforms: u, key: (dog ? 'dog' : 'fur') + shells, paint: shells ? null : dog ? PAINTDOG : PAINT, det: 0, cut: false, rim: 0.55, frost: false,
    vertPars: `attribute vec4 fur; attribute float part; varying vec3 vR; varying vec4 vFur; varying float vPart; uniform float uPuff; uniform vec4 uHead; ${NOISE} ${shells ? 'attribute float shell; varying float vS;' : ''}`,
    vert: `vR=position; vFur=fur; vPart=part; ${shells ? 'vS=shell;' : ''} { float tl=smoothstep(-.3,-.4,position.z); float L=fur.w*(1.+uPuff*(tl*2.6+.7)); ${shells ? 'transformed+=(objectNormal*(1.-.42*shell)+fur.xyz*shell*(1.15-.8*uPuff))*L*shell;' : 'if(part<3.5) transformed+=objectNormal*L*.45;'} }`,
    fragPars: 'uniform float uWisp;' + (dog ? DOGCOAT : COAT) + (shells ? 'varying float vS;' : ''),
    first: `{ float gh=uGhost+uWisp*smoothstep(.30,.03,vR.y+.03*sin(uTime*3.+vR.z*22.)); if(gh>0.&&gh>ign(gl_FragCoord.xy)*.98+.01) discard; }` + (shells ? `
      float cs=330.; vec3 sp=vR*cs; vec3 ci=floor(sp); float hh=h13(ci); vec3 cf=fract(sp)-.5; float thin=1.-vS; float len=.35+.65*hh; if(vPart>.5||vFur.w<.0022&&vS>.3) discard; if(vS>.02&&(vS>len||dot(cf,cf)>(.62*thin*thin+.03))) discard;` : ''),
    albedo: dog ? DOG_REAL.albedo(shells) : `float shiny=0.; vec3 cc; if(vPart>2.5){ vec3 q=vR; float sx=q.x<0.?-1.:1.; vec2 ec=vec2(.0365*sx,.014)*uHead.w+uHead.xy; vec2 dv=q.xy-ec; q.xy=ec+vec2(dv.x*1.25,dv.y+(dv.y>0.?.018:-.014)*uHead.w); q.z-=.004; cc=coat(q,shiny)*.8; cc=mix(cc,cDark*.12,smoothstep(.8,.93,vFur.x)); shiny=.25*smoothstep(.8,.93,vFur.x); } else if(vPart>1.5){ vec3 q=(vR-uHead.xyz)/uHead.w; float eh=smoothstep(.045,.115,q.y); float eu=vFur.x, et=vFur.y; vec3 fr=coat(vR,shiny); cc=mix(cEar*vec3(.5,.4,.4),mix(cEar,cUnder,.22),smoothstep(-.1,.75,et+.25*abs(eu))); float hs=vn3(vec3((eu*sign(vR.x))*15.+et*4.,et*3.,2.)); cc=mix(cc,mix(cUnder,cLight,.4)*.95,smoothstep(.42,.75,hs)*smoothstep(.85,.1,et)*smoothstep(.35,-.7,eu*sign(vR.x))*.85); cc*=.92+.16*vn3(vec3(eu*3.,et*6.,7.)); cc=mix(cc,fr,smoothstep(.8,1.,max(abs(eu),et))*.75); shiny=.08; } else if(vPart>.5){ cc=coat(vR,shiny); } else cc=coat(vR,shiny);
      if(vPart<.5){ vec3 fd=normalize(vFur.xyz+1e-4), pf=vR-fd*dot(vR,fd)*.9; float hr=vn3(pf*430.)*.55+vn3(pf*170.+3.)*.45; cc*=.66+.68*hr; }
      ${shells ? 'cc*=mix(.68,1.13,vS)*(.88+.24*h13(floor(vR*330.)+7.));' : 'float fst=vPart>1.5?.5:vn3(vR*vec3(260.,150.,90.)); cc*=.86+.28*fst;'}
      diffuseColor.rgb=cc; diffuseColor.rgb=mix(diffuseColor.rgb,uTintC,uTint*.55);`,
    rough: `roughnessFactor=mix(roughnessFactor,.32,shiny);`,
    normal: shells ? '' : `{ vec3 q=vR*vec3(300.,170.,100.); float a=vn3(q), bx=vn3(q+vec3(.6,0.,0.))-a, by=vn3(q+vec3(0.,.6,0.))-a; normal=normalize(normal+(viewMatrix*vec4(bx,by,0.,0.)).xyz*.5*(1.-shiny)*(vPart>1.5?.12:1.)); }`,
    emissive: `totalEmissiveRadiance+=uTintC*uTint*.45; { vec3 V=normalize(uCam-vW), n=normalize(normal*mat3(viewMatrix)); float ff=pow(1.-clamp(dot(n,V),0.,1.),2.); vec3 i,me,dd; volume(vW,-V,i,me,dd); totalEmissiveRadiance+=diffuseColor.rgb*i*ff*.55; if(uWisp>.5) totalEmissiveRadiance+=vec3(.10,.17,.30)+vec3(.45,.72,1.)*ff*1.1; if(vPart>1.5&&vPart<2.5){ volume(vW,-n,i,me,dd); totalEmissiveRadiance+=cEar*vec3(.6,.38,.32)*i*.2*smoothstep(0.,.5,vFur.y); } }` });
}
// Eyes: a deep iris behind a wet lens, with a slit that opens in the dark or in a fight.
export function eyeMaterial(c, b) {
  const u = { eA: { value: col(c.eye) }, eB: { value: col(c.eye2) }, uSlit: { value: 0.35 }, uLook: { value: new THREE.Vector2() }, uGhost: { value: 0 }, uRnd: { value: c.dog ? 1 : 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0 });
  lit(m, { uniforms: u, key: 'eye', paint: { ink: 0.3, lift: '.006', emissive: '',
      // dark at the top, bright below, one big light and one small
      albedo: `vec2 e=vE.xy-uLook*vE.z*.6; vec2 ip=e/vec2(.70,.735); float r=length(ip); if(r>1.06) discard; vec3 a=pow(eA,vec3(1.1))*vec3(.40,.45,.62), b2=mix(eA,vec3(1.),.10)*1.3; vec3 ir=mix(a,b2,smoothstep(.40,-.55,ip.y)); ir=mix(ir,min(eA*1.9+.14,vec3(1.)),smoothstep(.11,.0,abs(length(ip*vec2(1.,1.15)-vec2(0.,-.18))-.60))*smoothstep(0.,-.5,ip.y)*.8); float pu=length(vec2(ip.x/mix(.34,.68,uSlit),(ip.y-.02)/.70)); ir=mix(vec3(.016,.012,.028),ir,smoothstep(.92,1.02,pu)); ir=mix(ir,vec3(.03,.020,.034),smoothstep(.88,.97,r)); float hl=smoothstep(.190,.160,length((vE.xy-vec2(-.20,.26))*vec2(1.,.88)))+smoothstep(.090,.070,length(vE.xy-vec2(.21,-.24))); diffuseColor.rgb=mix(ir,vec3(1.),clamp(hl,0.,1.));`,
      final: 'outgoingLight=diffuseColor.rgb*mix(.80,1.02,smoothstep(.1,.5,t));' }, det: 0, cut: false, rim: 0.1, frost: false, vertPars: 'attribute vec3 eyeP; varying vec3 vE;', vert: 'vE=eyeP;', fragPars: 'uniform vec3 eA,eB; uniform float uSlit,uGhost,uRnd; uniform vec2 uLook; varying vec3 vE;', first: 'if(uGhost>0.&&uGhost>ign(gl_FragCoord.xy)*.98+.01) discard;',
    albedo: `vec2 e=vE.xy-uLook*vE.z; float r=length(e); float a=atan(e.y,e.x); float fib=vn3(vec3(a*9.,r*5.,1.))*.6+vn3(vec3(a*26.,r*9.,4.))*.4; vec3 ir=mix(eA*1.25,eB,smoothstep(.2,.86,r+.22*(fib-.5))); ir*=.72+.55*fib; ir=mix(ir,eB*.25,smoothstep(.74,.9,r));
      float sl=mix(length(vec2(e.x/mix(.08,.6,uSlit),e.y/mix(.74,.64,uSlit))),r/mix(.34,.56,uSlit),uRnd); float pu=smoothstep(1.04,.94,sl); ir=mix(ir,vec3(.004,.004,.006),pu); diffuseColor.rgb=mix(ir,vec3(.02,.015,.012),smoothstep(.93,.99,r));`,
    emissive: `totalEmissiveRadiance+=diffuseColor.rgb*(.16+.3*vMeanL())*(1.-smoothstep(.8,.95,length(vE.xy))); { vec3 q=vE; float g=smoothstep(.17,.1,length(q.xy-vec2(-.32,.42)))+.5*smoothstep(.09,.05,length(q.xy-vec2(.3,-.36))); totalEmissiveRadiance+=vec3(1.,.95,.88)*g*(.25+1.2*vMeanL()); }` });
  const pre = m.onBeforeCompile; m.onBeforeCompile = (s) => { pre(s); s.fragmentShader = s.fragmentShader.replace('void main() {', 'float vMeanL(){ vec3 a,b,c; volume(vW,vec3(0.),a,b,c); return dot(b,vec3(.35,.5,.15)); }\nvoid main() {'); };
  m.eyeU = u; return m;
}
