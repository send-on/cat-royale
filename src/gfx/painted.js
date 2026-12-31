import * as THREE from 'three'; import { U, NOISE, VOLUME, FROST, PLAIN, safe, look, pass, draw } from './shared.js';
// The hand-painted look. Every surface keeps its colours but takes them through a brush: flat washes of light that step
// from cool shade to warm lamplight, no gloss, no film curve, and a pen line drawn round things at the end (see INK).
// Nothing here changes how a match plays, and the realistic look never runs any of it.
const RAMP = /* glsl */`
vec3 ramp(float t){ vec3 a=vec3(.115,.145,.33), b=vec3(.35,.36,.60), c=vec3(.80,.70,.66), d=vec3(1.07,.985,.84); return t<.34?mix(a,b,t/.34):t<.68?mix(b,c,(t-.34)/.34):mix(c,d,min(1.,(t-.68)/.32)); }
vec3 fresh(vec3 c){ float l=dot(c,vec3(.3,.5,.2)); c=max(mix(vec3(l),c,1.22),vec3(0.)); return pow(c+1e-5,vec3(.80))*.98; }
float steps(float t,float n){ float s=t*n; return (floor(s)+smoothstep(.36,.64,fract(s)))/n; }`;
const SHINE = { metal: 0.45, gold: 0.55, gloss: 0.5, bauble: 0.8, marble: 0.2, leather: 0.14, wax: 0.12, water: 0.5, ice: 0.4, glass: 0.4 };
const HEAD = /* glsl */`
${['STANDARD', 'PHYSICAL', 'USE_NORMALMAP', 'USE_NORMALMAP_TANGENTSPACE', 'USE_CLEARCOAT', 'USE_CLEARCOAT_NORMALMAP', 'USE_ENVMAP', 'USE_ROUGHNESSMAP', 'USE_METALNESSMAP'].map((d) => '#undef ' + d).join('\n')}
#define LAMBERT
uniform vec3 diffuse, emissive; uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphatest_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#undef RE_Direct
#define RE_Direct(a,b,c,d,e,f,g) { float nl=dot(c,a.direction); if(gK>.5){ gS=a.color.r; gN=nl; gK=0.; } else gP+=a.color*max(0.,nl*.55+.45); }
varying vec3 vW, vWN; uniform float uTime,uCut,uFogD,uFl; uniform vec3 uCam,uFocus,uFogC; varying vec3 vO; float gK=0.,gS=1.,gN=1.,inkK=1.; vec3 gP=vec3(0.); vec4 dt1=vec4(.5),dt2=vec4(.5); float dtW=0.;
`;
// builds the painted version of a material that lit() describes
export function painted(s, o, mat) {
  const { fragPars = '', first = '', albedo = '', rough = '', emissive = '', cut = true, frost = true, key = '' } = o, paint = { shine: SHINE[key], ...o.paint }, leafy = key === 'leaf' || key === 'pine', soft = leafy || paint.soft, brush = mat.userData.brush;
  if (brush) s.uniforms.tBrush = brush;
  const L = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color=vec3(1.); gK=1.;').replace(/vec3 irradiance = getAmbientLightIrradiance[\s\S]*?;/, 'vec3 irradiance = vec3(0.);');
  s.fragmentShader = `${HEAD}${NOISE}${safe.plain ? PLAIN : VOLUME}${FROST}${RAMP}\n${brush ? 'uniform sampler2D tBrush;' : ''}\n${fragPars}
void main(){ vec4 diffuseColor=vec4(diffuse,opacity); vec3 totalEmissiveRadiance=emissive; float roughnessFactor=.6, metalnessFactor=0.;
${cut ? 'if(uCut>0.){ vec3 cd=uFocus-uCam; float cl=length(cd); cd/=cl; vec3 cq=vW-uCam; float ct=dot(cq,cd); float cr=length(cq-cd*ct); float ck=0.; if(ct<cl-.12&&vW.y>uFocus.y-.17) ck=smoothstep(.62,.34,cr)*smoothstep(cl-.12,cl-.4,ct); ck=max(ck,abs(vWN.y)<.5?smoothstep(1.05,.65,length(cq)):smoothstep(.75,.4,length(cq))); ck*=uCut; if(ck>ign(gl_FragCoord.xy)*.86+.02) discard; if(ck>.02) inkK=-8.; }' : ''}
${paint.first ?? first}
#ifdef USE_MAP
${brush ? '{ vec4 tb=texture2D(tBrush,vMapUv); tb.rgb*=tb.rgb; diffuseColor*=tb; }' : 'diffuseColor*=texture2D(map,vMapUv);'}
#endif
#include <color_fragment>
${paint.albedo ?? albedo}
#include <alphatest_fragment>
${paint.albedo ? '' : rough}
#include <normal_fragment_begin>
${leafy ? o.normal : ''}
${paint.emissive ?? emissive}
${L}
vec3 wN=normalize(normal*mat3(viewMatrix)), vIrr,vMean,vDir; volume(vW,wN,vIrr,vMean,vDir); float br=vn3(vW*vec3(2.7,3.1,2.7))*.62+vn3(vW*9.)*.38-.5;
gS+=.5*(dFdx(gS)*(1.-2.*mod(floor(gl_FragCoord.x),2.))+dFdy(gS)*(1.-2.*mod(floor(gl_FragCoord.y),2.)));
float k=smoothstep(${soft ? '-.35,.45' : '.10,.34'},gN+br*.16)*smoothstep(.28,.66,gS+br*.24);
float lv=dot(vIrr*.75+vMean*(.35+1.35*k)+gP*.16,vec3(.35,.48,.17)); float t=(1.-exp(-lv*uPaintK))*mix(.70,1.,k); t=clamp(t+br*.07,0.,1.); t=mix(t,steps(t,5.),.6);
vec3 lum=max(vIrr+gP*.12,vec3(1e-3)), hue=lum/max(lum.r,max(lum.g,lum.b)); vec3 wash=ramp(uSea>1.5&&uSea<2.5?.19+.81*t:t)*mix(vec3(1.),hue*1.12,.34*smoothstep(.25,.8,t));
vec3 c=fresh(diffuseColor.rgb); c*=mix(vec3(.93,.95,1.02),vec3(1.06,1.03,.97),smoothstep(-.22,.22,br));
${frost ? 'float fz=frostAt(vW); if(fz>.001){ float fn=vn3(vW*3.)*.6+vn3(vW*11.)*.4; float fk=smoothstep(.60,.66,fn+fz*.62-.24)*fz; float up=.6+.4*smoothstep(-.2,.8,wN.y); c=mix(c,mix(vec3(.92),uColdC,.26),fk*up*(uSea>1.5?.45:.86)); wash=mix(wash,wash*(vec3(.64)+uColdC*.54)+uColdC*.10,fz*.7); }' : ''}
${paint.color || ''}
vec3 outgoingLight=c*wash+min(totalEmissiveRadiance,vec3(1.6))*.75;
${paint.final || ''}
{ vec3 V=normalize(uCam-vW); float nv=dot(wN,V); ${paint.shine ? `float h=dot(wN,normalize(V+vec3(.3,.9,.25))); outgoingLight+=vec3(1.,.95,.82)*smoothstep(.955,.972,h+br*.01)*${paint.shine.toFixed(2)}*(.25+t);` : ''} ${leafy ? '' : 'float rm=smoothstep(.70,.78,1.-abs(nv))*smoothstep(.0,.4,wN.y+.2)*k; outgoingLight+=c*rm*.16*wash;'} }
${frost ? '{ float fe=frostEdge(vW); outgoingLight+=uColdC*.88*smoothstep(.25,.75,fe)*.35; }' : ''}
float fd=length(vW-uCam); float vl=1.-exp(-max(0.,fd-3.)*uFogD*1.7); outgoingLight=mix(outgoingLight,uVeil,min(vl,.82));
gl_FragColor=vec4(ok3(outgoingLight),${mat.transparent ? 'diffuseColor.a' : `inkK<0.?-8.:${leafy ? '.35' : (paint.ink ?? 1).toFixed(2)}*inkK`});
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace('uniform vec3 uCam,uFocus,uFogC;', 'uniform vec3 uCam,uFocus,uFogC,uVeil; uniform float uPaintK;');
}
// Repaints one texture with a brush: each spot takes the calmest of four patches round it, which leaves flat dabs with
// firm edges and drops the fine grain. Kept as a square root so that dark colours keep their steps.
const KUW = `uniform sampler2D uC; uniform vec2 uPx; uniform float uAl; vec4 g(vec2 u){ vec4 c=texture(uC,u); return c; }
  void main(){ vec3 bm=vec3(0.); float bw=0.; for(int q=0;q<8;q++){ float a0=float(q)*.785398; vec3 m=vec3(0.),s=vec3(0.); float w=0.; for(int j=0;j<3;j++) for(int i=0;i<3;i++){ float r=(float(j)+.6)*1.55, a=a0+(float(i)-1.)*.30; vec4 c=g(vUv+vec2(cos(a),sin(a))*r*uPx); float k=mix(1.,c.a+.001,uAl); vec3 v=sqrt(max(c.rgb,0.)); m+=v*k; s+=v*v*k; w+=k; } m/=w; s=max(s/w-m*m,0.); float e=1./(1.+pow(sqrt(s.r+s.g+s.b)*34.,5.)); bm+=m*e; bw+=e; }
    vec4 c0=g(vUv); vec3 c=bm/bw; float n=vn3(vec3(vUv*vec2(26.,90.),2.))*.6+vn3(vec3(vUv*vec2(60.,210.),5.))*.4; c*=1.+(n-.5)*.07; o=vec4(c,c0.a); }`;
let kuw; const done = new Map();
export function brush(r, t, alpha) {
  if (done.has(t)) return done.get(t); const im = t.image, W = Math.min(512, im?.width || 256), H = Math.min(512, im?.height || 256), k = (im?.width || W) / W; kuw = kuw || pass(KUW, { uC: { value: null }, uPx: { value: new THREE.Vector2() }, uAl: { value: 0 } });
  const a = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: t.wrapS, wrapT: t.wrapT, anisotropy: t.anisotropy }); kuw.uniforms.uC.value = t; kuw.uniforms.uPx.value.set(1 / W, 1 / H); kuw.uniforms.uAl.value = alpha ? 1 : 0; draw(r, kuw, a); r.setRenderTarget(null); const u = { value: a.texture }; done.set(t, u); t.addEventListener('dispose', () => { a.dispose(); done.delete(t); }); return u;
}
// things far away that carry their own colours: paler and bluer when painted
export function far(m) { m.onBeforeCompile = (s) => { s.uniforms.uPaint = U.uPaint; s.uniforms.uVeil = U.uVeil; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPaint; uniform vec3 uVeil;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(uPaint>.5) gl_FragColor=vec4(mix(gl_FragColor.rgb*1.25,uVeil*1.15,.42),.15);'); }; m.customProgramCacheKey = () => 'far'; return m; }
// gives every material in a scene the coat of paint, or takes it off again
export function dress(r, scene, on) {
  look.on = on; U.uPaint.value = on ? 1 : 0; const seen = new Set(); scene.traverse((o) => { for (const m of [o.material].flat()) if (m && !seen.has(m)) { seen.add(m); if (!m.userData.lit) continue; if (on && m.map && !m.userData.brush) m.userData.brush = brush(r, m.map, m.alphaTest > 0); if (m.userData.style !== on) { m.userData.style = on; m.needsUpdate = true; } } }); return seen;
}
// One long painted night: a tall blue wash, a big cream moon, round heaped clouds lit from its side, and fat slow stars.
export const SKY = /* glsl */`
uniform float uPaint;
float heap(vec2 p, float s, float lo, float hi, out vec2 n){ float b=0.; n=vec2(0.); vec2 g=p*s; vec2 i0=floor(g); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 i=i0+vec2(x,y); float h=h12(i+7.3*s); vec2 c=(i+.5+(vec2(h,h12(i+31.7))-.5)*.7)/s; float el=c.y; float env=smoothstep(lo,hi,vn3(vec3(c.x*.09*s,s,3.))*(1.-smoothstep(.02,.42,el))+.10*h); if(env<.02) continue; float R=(.52+.42*h12(i+3.1))*env/s; vec2 d=(p-c)/R; float k=1.-dot(d,d); if(k>b){ b=k; n=d; } } return b; }
// the other seasons: a low red-gold dusk with fireworks, a long summer sunset, a purple night with an orange moon
vec3 seaSky(vec3 d, vec3 c, float pt){ if(uSea<.5) return c; float h=d.y, a=atan(d.x,-d.z); vec3 m=normalize(vec3(-.62,.40,-.68)); float md=dot(d,m), up=smoothstep(-.02,.62,h); float lum=dot(c,vec3(.33)); float hi=smoothstep(.10,.42,lum)*(pt>.5?1.:.8); vec3 lo,mi,tp;
  if(uSea<1.5){ lo=vec3(.62,.20,.16); mi=vec3(.30,.09,.20); tp=vec3(.07,.05,.17); } else if(uSea<2.5){ lo=vec3(1.05,.92,.70); mi=vec3(.50,.78,.96); tp=vec3(.16,.42,.86); } else { lo=vec3(.42,.17,.30); mi=vec3(.17,.08,.28); tp=vec3(.045,.03,.12); }
  vec3 g=mix(mix(lo,mi,smoothstep(.0,.22,h)),tp,smoothstep(.14,.66,h))*(pt>.5?1.:.62); vec3 cl=uSea<1.5?vec3(.98,.60,.42):uSea<2.5?vec3(1.05,1.04,1.00):vec3(.50,.34,.60); vec3 o=mix(g,g*.55+cl*(.35+.65*lum),hi*smoothstep(-.02,.06,h));
  float R=uSea>2.5?.9925:.9958; float mo=smoothstep(R,R+.0008,md); vec3 mc=uSea<1.5?vec3(1.,.86,.60):uSea<2.5?vec3(1.30,1.12,.66):vec3(1.12,.60,.20); if(uSea>2.5) mc*=.78+.35*smoothstep(.4,.62,vn3(d*24.)); o=mix(o,mc*(pt>.5?1.:1.3),mo); o+=mc*(uSea<1.5?.10:.24)*pow(max(md,0.),uSea>1.5&&uSea<2.5?9.:26.);
  if(uSea<1.5&&h>.05){ for(int i=0;i<4;i++){ float f=float(i); float T=uTime*.30+f*.71; float k=floor(T), t=fract(T); vec2 p=vec2(h12(vec2(k,f))*6.283-3.1416, .22+.30*h12(vec2(k+9.,f+3.))); vec2 q=vec2((a-p.x)*.92,h-p.y+t*t*.05); q.x=q.x>3.?q.x-5.78:q.x<-3.?q.x+5.78:q.x; float r=length(q), w=.17*(1.-pow(1.-t,3.)); if(r<.2){ float an=atan(q.y,q.x)*11./3.1416; float ray=smoothstep(.34,.08,abs(fract(an)-.5)); float ring=smoothstep(.035,.0,abs(r-w))+.55*smoothstep(.02,.0,abs(r-w*.62)); vec3 fc=mix(vec3(1.5,.52,.22),vec3(1.4,1.05,.38),step(.5,h12(vec2(k,f+7.)))); o+=fc*ray*ring*(1.-t)*smoothstep(.0,.06,t); } } }
  return o; }
vec3 paintSky(vec3 d, vec3 haze, float aur){ float h=d.y; vec3 c=mix(vec3(.105,.200,.420),vec3(.020,.052,.200),smoothstep(-.02,.62,h+.03*vn3(d*5.))); c=mix(c,haze*1.9+vec3(.03,.05,.10),exp(-max(h,0.)*7.)*.75);
  vec3 m=normalize(vec3(-.62,.40,-.68)); float md=dot(d,m); c+=vec3(.12,.15,.17)*smoothstep(.93,1.,md)+vec3(.10,.11,.10)*smoothstep(.985,.9935,md);
  if(h>.0){ vec3 sp=d*44.; vec3 id=floor(sp); float s=h13(id); float q=length(fract(sp)-.5-(h33(id)-.5)*.5); float sz=.05+.10*fract(s*91.); if(s>.955) c=mix(c,vec3(1.,.97,.86),smoothstep(sz,sz*.45,q)*(.45+.55*sin(uTime*1.3+s*700.)*.5+.27)*smoothstep(.0,.12,h)); }
  if(aur>.5&&h>.03){ float a=atan(d.x,-d.z); for(int i=0;i<2;i++){ float f=float(i); float y=.30+.13*f+.08*sin(a*2.+uTime*.08+f*2.)+.05*sin(a*5.-uTime*.05+f); float u=(h-y); float ray=.6+.4*vn3(vec3(sin(a)*16.+f*9.,cos(a)*16.+uTime*.25,f)); float b=smoothstep(-.012,.02,u)*exp(-max(u,0.)*(7.+4.*f))*ray; c+=mix(vec3(.10,.62,.42),vec3(.42,.26,.66),smoothstep(.0,.26,u))*b*(.75-.25*f); } }
  float mo=smoothstep(.9958,.9964,md); c=mix(c,mix(vec3(1.,.94,.74),vec3(.90,.80,.60),smoothstep(.5,.62,vn3(d*26.))),mo);
  vec2 p=vec2(atan(d.x,-d.z),h); p.x+=uTime*.0016; vec2 ld=normalize(vec2(-1.,.55)); for(int i=0;i<2;i++){ float f=float(i); vec2 n; float b=heap(p+vec2(f*3.7,f*.05),i==0?5.2:7.4,.38-.03*f,.62,n); b*=smoothstep(3.13,2.8,abs(atan(d.x,-d.z))); if(b>0.){ float l=dot(n,ld)+.30*(vn3(vec3(p*34.,f))-.5); vec3 q=mix(vec3(.085,.135,.300),vec3(.150,.215,.400),smoothstep(-.55,-.35,l)); q=mix(q,vec3(.33,.40,.60),smoothstep(.05,.20,l)); q=mix(q,vec3(.78,.78,.80),smoothstep(.52,.64,l)); q=mix(q,q*.8+haze*.5,exp(-max(h,0.)*10.)); c=mix(c,q,smoothstep(.0,.06,b)*smoothstep(-.02,.03,h)*.96); } }
  return seaSky(d,c,1.); }`;
look.paint = painted;
