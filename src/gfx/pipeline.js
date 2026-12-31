import * as THREE from 'three'; import { U, pass, draw, rt } from './shared.js';
// Scene in HDR, contact shade, bloom, then the film look: ACES tone curve, colour grade, vignette, grain.
export class Pipeline {
  constructor(r, q) {
    this.r = r; this.q = q; this.fx = { exposure: 1.42, flash: 0, hurt: 0, cold: 0, rush: 0, fade: 1, sat: 1.08, vig: 1, bloom: 1 };
    this.mAo = pass(`uniform sampler2D uDp; uniform mat4 uPInv; uniform float uScl; uniform vec2 uPx;
      vec3 vp(vec2 u){ vec4 p=uPInv*vec4(vec3(u,texture(uDp,u).r)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ float z=texture(uDp,vUv).r; if(z>=.99999){ o=vec4(1.); return; } vec3 P=vp(vUv); float d=-P.z; vec2 e=uPx; vec3 a=vp(vUv+vec2(e.x,0.))-P,b=P-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-P,f=P-vp(vUv-vec2(0.,e.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f));
        float R=.38, sr=min(R*uScl/d,.18), j=ign(gl_FragCoord.xy), s=0.; const float n=${(q.ao || 1).toFixed(1)};
        for(float i=0.;i<n;i++){ float t=(i+.5+j*.6)/n, g=(i+j)*2.3999632; vec2 u=vUv+vec2(cos(g)*uPx.x/uPx.y,sin(g))*t*sr; vec3 v=vp(clamp(u,.001,.999))-P; float vv=dot(v,v), vn=dot(v,N)-.008*d-.004; s+=max(0.,1.-vv/(R*R))*max(0.,vn/(sqrt(vv)+.0001)); }
        o=vec4(pow(clamp(1.-s*2.6/n,0.,1.),1.2)); }`, { uDp: { value: null }, uPInv: { value: new THREE.Matrix4() }, uScl: { value: 1 }, uPx: { value: new THREE.Vector2() } });
    this.mBlur = pass(`uniform sampler2D uC,uDp; uniform vec2 uPx; void main(){ float l=1./(1.-texture(uDp,vUv).r+1e-4); float s=0.,w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 u=vUv+vec2(x,y)*uPx; float g=exp(-abs(1./(1.-texture(uDp,u).r+1e-4)-l)/(l*.06+.2)); s+=texture(uC,u).r*g; w+=g; } o=vec4(s/max(w,1e-4)); }`, { uC: { value: null }, uDp: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.mDown = pass(`uniform sampler2D uC; uniform vec2 uPx; uniform float uFirst; void main(){ vec3 s=vec3(0.); float w=0.; vec2 O[5]=vec2[5](vec2(0.),vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.)); for(int i=0;i<5;i++){ vec3 c=min(ok3(texture(uC,vUv+O[i]*uPx).rgb),vec3(24.)); float m=max(c.r,max(c.g,c.b)); if(uFirst>.5) c*=smoothstep(.55,1.9,m); float k=(i==0?.5:.125)*(uFirst>.5?1./(1.+m*.3):1.); s+=c*k; w+=k; } o=vec4(s/w,1.); }`, { uC: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.mUp = pass(`uniform sampler2D uC; uniform vec2 uPx; uniform float uK; void main(){ vec3 s=texture(uC,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?float(i*2-1):0.,i<2?0.:float(i*2-5)); s+=texture(uC,vUv+d*uPx).rgb*2.; vec2 e=vec2(i&1,i>>1)*2.-1.; s+=texture(uC,vUv+e*uPx).rgb; } o=vec4(s/16.,uK); }`, { uC: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 0.7 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    this.mFinal = pass(`uniform sampler2D uC,uB,uAo; uniform float uAoK,uEx,uFlash,uHurt,uCold,uRush,uFade,uSat,uVig,uAsp,uBloom; uniform vec2 uPx;
      vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.)/max(1.,uAsp*.7); float r=length(q); vec2 u=vUv; float ice=0.;
        if(uCold>.01){ vec2 p=vUv*vec2(uAsp,1.); float n=vn3(vec3(p*7.,1.))*.5+vn3(vec3(p*21.,2.))*.3+vn3(vec3(p*60.,3.))*.2; ice=smoothstep(1.02-uCold*.42,1.3-uCold*.3,r*1.25+n*.62)*uCold; u+=(n-.5)*.03*ice; }
        vec3 c=ok3(texture(uC,u).rgb);
        #ifdef LENS
          vec2 ca=(vUv-.5)*r*(.0022+uRush*.006); c.r=ok1(texture(uC,u+ca).r); c.b=ok1(texture(uC,u-ca).b);
        #endif
        if(uRush>.02){ vec2 dv=(vUv-.5)*smoothstep(.12,.8,r)*uRush*.07; float jt=ign(gl_FragCoord.xy); for(float i=1.;i<6.;i++) c+=ok3(texture(uC,u-dv*(i-jt)*.3).rgb); c/=6.; }
        if(uAoK>0.){ float a=mix(1.,texture(uAo,vUv).r,uAoK); c*=mix(vec3(a),vec3(1.),vec3(.12,.08,.05)*(1.-a)); }
        c+=ok3(texture(uB,u).rgb)*.2*uBloom; c*=uEx; c=mix(c,vec3(.55,.75,1.)*(.25+dot(c,vec3(.4))),ice*.6);
        c*=mix(1.,smoothstep(1.02,.2,r),.42*uVig); c.gb*=1.-uHurt*smoothstep(.2,.75,r)*vec2(.75,.65); c.r+=uHurt*smoothstep(.35,.9,r)*.06;
        c=aces(c); float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,uSat); c*=mix(vec3(.93,.99,1.12),vec3(1.05,1.005,.94),smoothstep(.03,.65,l));
        c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22); c=c*.985+vec3(.012,.013,.02)*(1.-l); c+=(h12(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.014; c=mix(c,vec3(1.,.98,.93),uFlash); o=vec4(clamp(c,0.,1.)*uFade,1.); }`,
      Object.fromEntries(['uC', 'uB', 'uAo', 'uAoK', 'uEx', 'uFlash', 'uHurt', 'uCold', 'uRush', 'uFade', 'uSat', 'uVig', 'uAsp', 'uBloom'].map((k) => [k, { value: 0 }]).concat([['uPx', { value: new THREE.Vector2() }]])), { defines: q.lens ? { LENS: 1 } : {} });
  }
  // Simpler ways to draw, for phones whose graphics chip fails at the full one.
  // 1: no contact shade or smoothing. 2: ordinary colours instead of HDR. 3: straight to the screen.
  setSafe(n) {
    this.safe = n; if (n > 0) { this.q.ao = 0; this.q.msaa = 0; this.mFinal.defines = {}; this.mFinal.needsUpdate = true; } this.type = n > 1 ? THREE.UnsignedByteType : THREE.HalfFloatType; this.direct = n > 2;
    if (this.direct) { this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.45; this.r.outputColorSpace = THREE.SRGBColorSpace; } if (this.size) { this.W = 0; this.resize(...this.size); }
  }
  // looks at a few rows of what reached the screen: true when there is a picture, false when it is black
  inspect() {
    const gl = this.r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, p = new Uint8Array(W * 4); let top = 0, sum = 0, n = 0; this.r.setRenderTarget(null); while (gl.getError()) if (++n > 9) break;
    for (const y of [0.25, 0.4, 0.5, 0.6, 0.75]) { gl.readPixels(0, (H * y) | 0, W, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); for (let i = 0; i < W; i += 7) { const v = Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); top = Math.max(top, v); sum += v; } }
    const mean = sum / ((5 * W) / 7), good = top > 40 && mean > 7; this.seen = `${good ? 'ok' : 'black'} ${mean | 0}/${top}${n ? ' e' + n : ''}`; return good;
  }
  // names any shader the chip refused
  broken() { const gl = this.r.getContext(), o = []; for (const p of this.r.info.programs) if (p.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) o.push(`${p.name || p.type || '?'}: ${(gl.getProgramInfoLog(p.program) || '').trim().slice(0, 90)}`); return o; }
  resize(w, h, pr) { this.size = [w, h, pr];
    const q = this.q; let k = pr; if (w * h * k * k > q.maxPx) k = Math.sqrt(q.maxPx / (w * h)); k *= this.scale || 1; const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (W === this.W && H === this.H) return; this.W = W; this.H = H;
    for (const t of [this.A, this.O, this.O2, ...(this.bl || [])]) t?.dispose(); let depthTexture = null; if (q.ao) { depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter; const o = { type: THREE.UnsignedByteType, format: THREE.RedFormat }; this.O = rt(W >> 1, H >> 1, o); this.O2 = rt(W >> 1, H >> 1, o); }
    const type = this.type || THREE.HalfFloatType; this.A = rt(W, H, { type, depthBuffer: true, samples: q.msaa, depthTexture }); this.bl = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < q.bloom && a > 6 && b > 6; i++) { this.bl.push(rt(a, b, { type })); a >>= 1; b >>= 1; }
    this.r.setPixelRatio(1); this.r.setSize(W, H, false);
  }
  render(scene, cam, target = null) {
    const r = this.r, fx = this.fx, f = this.mFinal.uniforms; cam.updateMatrixWorld(); cam.getWorldPosition(U.uCam.value); if (this.direct) { r.setRenderTarget(null); r.clear(true, true, false); r.render(scene, cam); return; } r.setRenderTarget(this.A); r.clear(true, true, false); r.render(scene, cam); f.uAoK.value = 0;
    if (this.q.ao) { const a = this.mAo.uniforms, b = this.mBlur.uniforms; a.uDp.value = b.uDp.value = this.A.depthTexture; a.uPInv.value.copy(cam.projectionMatrixInverse); a.uScl.value = 0.5 * cam.projectionMatrix.elements[5]; a.uPx.value.set(1 / this.W, 1 / this.H); draw(r, this.mAo, this.O); b.uC.value = this.O.texture; b.uPx.value.set(1 / this.O.width, 1 / this.O.height); draw(r, this.mBlur, this.O2); f.uAo.value = this.O2.texture; f.uAoK.value = 0.85; }
    let src = this.A; const dn = this.mDown.uniforms, up = this.mUp.uniforms; this.bl.forEach((t, i) => { dn.uC.value = src.texture; dn.uPx.value.set(1 / src.width, 1 / src.height); dn.uFirst.value = i ? 0 : 1; draw(r, this.mDown, t); src = t; });
    for (let i = this.bl.length - 1; i > 0; i--) { up.uC.value = this.bl[i].texture; up.uPx.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); up.uK.value = 0.78; draw(r, this.mUp, this.bl[i - 1]); }
    f.uC.value = this.A.texture; f.uB.value = this.bl[0].texture; f.uEx.value = fx.exposure; f.uFlash.value = fx.flash; f.uHurt.value = fx.hurt; f.uCold.value = fx.cold; f.uRush.value = fx.rush; f.uFade.value = fx.fade; f.uSat.value = fx.sat; f.uVig.value = fx.vig; f.uAsp.value = this.W / this.H; f.uBloom.value = fx.bloom; f.uPx.value.set(1 / this.W, 1 / this.H); draw(r, this.mFinal, target); r.setRenderTarget(null);
  }
}
