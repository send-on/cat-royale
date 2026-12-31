import * as THREE from 'three';
// Uniforms shared by every material and pass.
export const U = {
  uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFocus: { value: new THREE.Vector3(0, -99, 0) }, uCut: { value: 0 },
  uVolR: { value: null }, uVolG: { value: null }, uVolB: { value: null }, uVolMin: { value: new THREE.Vector3(-10.4, 0.05, -7.4) }, uVolSize: { value: new THREE.Vector3(1, 1, 1) }, uVolN: { value: new THREE.Vector3(1, 1, 1) },
  uAmb: { value: 3.7 }, uKeyK: { value: 2.8 }, uFlick: { value: 1 }, uFrostC: { value: new THREE.Vector4(0, 0, 99, 0) }, uFrostY: { value: new THREE.Vector4(-10, 20, 0, 0) },
  uDet: { value: null }, uWn: { value: 0 }, uWa: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uWb: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
  uSea: { value: 0 }, uColdC: { value: new THREE.Color(0.16, 0.46, 1) }, uPaint: { value: 0 }, uPaintK: { value: 1.7 }, uVeil: { value: new THREE.Color(0.1, 0.15, 0.28) },
  uFogC: { value: new THREE.Color(0x141a2b) }, uFogD: { value: 0.012 }, uFl: { value: 3.5 }, uTop: { value: 6.95 }, uMeter: { value: new THREE.Vector2(0.085, 0.74) },
};
export const NOISE = /* glsl */`
uniform float uSea;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float ok1(float c){ return (c>=0.&&c<5000.)?min(c,60.):0.; } vec3 ok3(vec3 c){ return vec3(ok1(c.r),ok1(c.g),ok1(c.b)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
// Plain mode, for graphics chips that cannot manage the baked light: even light and no 3D textures.
export const safe = { plain: false, detail: 2 };
// which look is on, and how the painted one builds its shaders (painted.js fills this in)
export const look = { on: false, paint: null };
export const PLAIN = `uniform float uAmb,uKeyK,uFlick;\nvoid volume(vec3 wp, vec3 n, out vec3 irr, out vec3 mean, out vec3 dir){ mean=vec3(.115,.088,.066)*uAmb; irr=mean*(.75+.35*n.y); dir=vec3(0.,.4,0.); }`;
// Indirect light baked into a 3D grid. Each colour stores its average and its direction.
export const VOLUME = /* glsl */`
uniform highp sampler3D uVolR,uVolG,uVolB; uniform vec3 uVolMin,uVolSize,uVolN; uniform float uAmb,uKeyK,uFlick;
void volume(vec3 wp, vec3 n, out vec3 irr, out vec3 mean, out vec3 dir){
  vec3 q=(wp+n*.17-uVolMin)/uVolSize; q=(clamp(q,0.,1.)*(uVolN-1.)+.5)/uVolN;
  vec4 r=texture(uVolR,q), g=texture(uVolG,q), b=texture(uVolB,q); vec4 N=vec4(1.,n*.92);
  irr=max(vec3(dot(r,N),dot(g,N),dot(b,N)),vec3(0.))*uAmb; mean=vec3(r.x,g.x,b.x)*uAmb; dir=r.yzw*.35+g.yzw*.5+b.yzw*.15;
}`;
// The frozen part of the house: a cold blue bloom of frost outside the warm circle.
export const FROST = /* glsl */`
uniform vec4 uFrostC, uFrostY; uniform vec3 uColdC;
float frostAt(vec3 p){ float d=length(p.xz-uFrostC.xy)-uFrostC.z; float a=smoothstep(-.05,.9,d); float y=max(smoothstep(uFrostY.x+.2,uFrostY.x-.3,p.y),smoothstep(uFrostY.y-.2,uFrostY.y+.3,p.y)); return max(a,y)*uFrostC.w; }
float frostEdge(vec3 p){ float d=length(p.xz-uFrostC.xy)-uFrostC.z; return exp(-d*d*9.)*uFrostC.w*(1.-max(smoothstep(uFrostY.x+.2,uFrostY.x-.3,p.y),smoothstep(uFrostY.y-.2,uFrostY.y+.3,p.y))); }`;

// Moonlight falling in through the windows, crossed by the shadows of their bars. uWa: centre and half width.
// uWb: faces along z or x, which way is in, half height, strength.
export const BEAMS = /* glsl */`
uniform vec4 uWa[6], uWb[6]; uniform int uWn;
float beams(vec3 p){ float t=0.; for(int i=0;i<6;i++){ if(i>=uWn) break; vec4 a=uWa[i], b=uWb[i]; vec3 d=p-a.xyz; float s=(b.x>.5?d.z:d.x)*b.y; if(s<.02||s>5.) continue; float l=(b.x>.5?d.x:d.z)-s*.2, y=d.y+s*.6, e=.025+s*.035; float m=smoothstep(a.w+e,a.w-e,abs(l))*smoothstep(b.z+e,b.z-e,abs(y)); if(m<.001) continue; float bar=smoothstep(.006,.03+e,abs(l))*smoothstep(.006,.03+e,abs(abs(y)-b.z*.36)); t+=m*bar*exp(-s*.3)*b.w; } return t; }`;
// Extends a standard or physical material: baked light, light-tinted key shadows, rim light,
// frost, haze, and the see-through cut between the camera and the player's cat.
export function lit(mat, o = {}) {
  const { vertPars = '', vert = '', vertEnd = '', fragPars = '', first = '', albedo = '', rough = '', normal = '', emissive = '', rim = 0.12, cut = true, frost = true, uniforms = {}, key = '', det = 1, sss = 0 } = o; const dl = det ? safe.detail : 0;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; ${dl || look.on ? 'varying vec3 vO;' : ''} uniform float uTime; uniform vec3 uCam;\n${vertPars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`)
      .replace('#include <project_vertex>', `${vertEnd}\n#include <project_vertex>\n{ vec4 w4=vec4(transformed,1.); vec3 n4=objectNormal;\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4; n4=mat3(instanceMatrix)*n4;\n#endif\n${dl || look.on ? 'vO=transformed;' : ''} vW=(modelMatrix*w4).xyz; vWN=mat3(modelMatrix)*n4; }`);
    if (look.on) { if (o.paint?.vert) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.paint.vert}`); if (o.paint?.lift) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ float lf=${o.paint.lift}; if(lf>0.){ vec4 q=mvPosition; q.xyz*=1.-lf/max(.05,-q.z); q=projectionMatrix*q; gl_Position.z=q.z/q.w*gl_Position.w; } }`); return look.paint(s, o, mat); }
    let L = THREE.ShaderChunk.lights_fragment_begin
      .replace('IncidentLight directLight;', 'IncidentLight directLight; vec3 vIrr,vMean,vDir; vec3 wN=normalize(geometryNormal*mat3(viewMatrix)); volume(vW,wN,vIrr,vMean,vDir); vec3 keyT=vMean*uKeyK;')
      .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=keyT;')
      .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = vIrr*PI;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform float uTime,uCut,uFogD,uFl; uniform vec3 uCam,uFocus,uFogC; ${dl ? 'varying vec3 vO; uniform sampler2D uDet;' : ''} vec4 dt1,dt2; vec3 dtA,dtB; float dtK,dtW;\n${NOISE}${safe.plain ? PLAIN : VOLUME}${FROST}\n${fragPars}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${cut ? 'if(uCut>0.){ vec3 cd=uFocus-uCam; float cl=length(cd); cd/=cl; vec3 cq=vW-uCam; float ct=dot(cq,cd); float cr=length(cq-cd*ct); float ck=0.; if(ct<cl-.12&&vW.y>uFocus.y-.17) ck=smoothstep(.62,.34,cr)*smoothstep(cl-.12,cl-.4,ct); ck=max(ck,abs(vWN.y)<.5?smoothstep(1.05,.65,length(cq)):smoothstep(.75,.4,length(cq))); if(ck*uCut>ign(gl_FragCoord.xy)*.96+.02) discard; }' : ''}\n${first}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${dl ? DET(dl, det) : ''}\n${albedo}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${dl ? 'roughnessFactor=clamp(roughnessFactor*(.62+.76*dt2.b)+(dt1.a-.5)*.16+dtW*.22,.035,1.);' : ''}\n${rough}\n${frost ? 'float fz=frostAt(vW); if(fz>.001){ float fn=vn3(vW*9.)*.5+vn3(vW*31.)*.35+vn3(vW*90.)*.15; float fk=smoothstep(.62-fz*.55,.9-fz*.45,fn+fz*.12)*fz; float up=.55+.45*smoothstep(-.2,.8,normalize(vWN).y); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.80),uColdC,.28),fk*up*(uSea>1.5?.42:.82)); roughnessFactor=mix(roughnessFactor,.32,fk*.6); }' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${dl > 1 ? 'normal=normalize(normal+mat3(viewMatrix)*(dtA*(dt1.r-.5)+dtB*(dt1.g-.5))*dtK);' : ''}\n${normal}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissive}\n${sss ? `{ vec3 bi,bm,bd; volume(vW,-normalize(vWN),bi,bm,bd); totalEmissiveRadiance+=diffuseColor.rgb*bi*${sss.toFixed(3)}; }` : ''}`)
      .replace('#include <lights_fragment_begin>', L)
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
        + '\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n{ float oc=clamp(dot(vMean,vec3(.3,.5,.2))*2.6,.02,1.4); oc=mix(1.,oc,.4); radiance*=oc; clearcoatRadiance*=oc; }\n#endif')
      .replace('#include <opaque_fragment>', `{ vec3 V=normalize(uCam-vW); float fr=pow(1.-clamp(dot(wN,V),0.,1.),3.2); outgoingLight+=fr*(vMean*(.4+diffuseColor.rgb)+max(vec3(0.),vDir*vMean))*${rim.toFixed(3)}*(.55+.45*wN.y);
        ${frost ? 'float fe=frostEdge(vW)*(.6+.4*sin(uTime*3.+vW.y*4.)); outgoingLight+=uColdC*.92*fe*.35; outgoingLight=mix(outgoingLight,outgoingLight*(vec3(.62)+uColdC*.66),frostAt(vW)*.55);' : ''} }
        ${dl ? 'outgoingLight*=.9+.1*smoothstep(.2,.6,dt1.a);' : ''}\n#include <opaque_fragment>\n{ float fd=length(vW-uCam); gl_FragColor.rgb=mix(uFogC,gl_FragColor.rgb,exp(-fd*fd*uFogD*uFogD-fd*uFogD*.35)); gl_FragColor.rgb=ok3(gl_FragColor.rgb); ${mat.transparent ? '' : `float gl=1.-roughnessFactor; gl_FragColor.a=1.-${det ? 'clamp(gl*gl*1.25,0.,.9)*smoothstep(.09,.0,length(fwidth(vWN)))' : '0.'};`} }`);
  };
  const k = 'cr|' + (safe.plain ? 'p' : '') + key + '|' + [vertPars, vert, vertEnd, fragPars, first, albedo, rough, normal, emissive].map((x) => x.length).join(',') + rim + cut + frost;
  mat.userData.lit = 1; mat.customProgramCacheKey = () => (look.on ? 'pt|' + (mat.userData.brush ? 'b' : '') : '') + k + det + '|' + sss + '|' + dl + (mat.transparent ? 't' : ''); return mat;
}
// Fine detail for every surface, laid on along the face's own direction: smudges, scuffs, grain, and worn edges
// wherever the surface bends sharply. det scales how battered a material gets.
const DET = (dl, k) => `{ vec3 fx=dFdx(vO), fy=dFdy(vO); vec3 on=abs(cross(fx,fy)); vec2 du; if(on.y>=max(on.x,on.z)){ du=vO.xz; dtA=vec3(1.,0.,0.); dtB=vec3(0.,0.,1.); } else if(on.x>on.z){ du=vO.zy; dtA=vec3(0.,0.,1.); dtB=vec3(0.,1.,0.); } else { du=vO.xy; dtA=vec3(1.,0.,0.); dtB=vec3(0.,1.,0.); }
  dt2=texture2D(uDet,du*.37+.31); ${dl > 1 ? 'dt1=texture2D(uDet,du*2.9);' : 'dt1=texture2D(uDet,du*1.7);'} float px=max(length(fx),length(fy)); dtK=.5*smoothstep(.012,.001,px)*${k.toFixed(2)};
  float bend=length(fwidth(normalize(vWN)))/max(px,1e-4); dtW=smoothstep(35.,120.,bend)*smoothstep(.45,.72,dt1.a*.55+dt2.b*.5)*smoothstep(.01,.002,px)*${k.toFixed(2)};
  float low=smoothstep(.16,.0,mod(vW.y+.02,uFl)); diffuseColor.rgb*=1.-(.1*smoothstep(.45,.8,dt2.b)+.14*low*dt2.b)*${Math.min(1, k).toFixed(2)}; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.035,dtW*.55); }`;
const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null); quad.frustumCulled = false;
const qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad); qs.matrixWorldAutoUpdate = false;
export const pass = (frag, uniforms = {}, opts = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...U, ...uniforms }, ...opts,
  vertexShader: 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; precision highp sampler2D; precision highp sampler3D;\nuniform float uTime;\n${NOISE}\nin vec2 vUv; layout(location=0) out vec4 o;\n${frag}` });
export function draw(r, mat, target) { quad.material = mat; const a = r.autoClear; r.autoClear = false; r.setRenderTarget(target); r.render(qs, qc); r.autoClear = a; }
export const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o });
