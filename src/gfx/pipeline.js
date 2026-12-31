import * as THREE from 'three'; import { U, BEAMS, VOLUME, FROST, pass, draw, rt } from './shared.js';
// How a frame is finished, in order: the scene in high dynamic range, contact shade (AO), floor reflections (SSR),
// marched haze and light shafts, bloom, background blur (DoF), then exposure, ACES, grade, vignette, fringing and grain.
// Every pass can be switched off on its own, and setSafe() falls back to simpler ways of drawing if a chip cannot cope.
const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }), F = (v = 0) => ({ value: v }), M4 = () => ({ value: new THREE.Matrix4() });
const POS = `uniform sampler2D uDp; uniform mat4 uPInv; vec3 vp(vec2 u){ vec4 p=uPInv*vec4(vec3(u,texture(uDp,u).r)*2.-1.,1.); return p.xyz/p.w; }
  vec3 nrm(vec2 u, vec3 P, vec2 e){ vec3 a=vp(u+vec2(e.x,0.))-P,b=P-vp(u-vec2(e.x,0.)),c=vp(u+vec2(0.,e.y))-P,f=P-vp(u-vec2(0.,e.y)); return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f)); }`;
export class Pipeline {
  constructor(r, q) {
    this.r = r; this.q = q; this.fx = { exposure: 1.42, flash: 0, hurt: 0, cold: 0, rush: 0, fade: 1, sat: 1.08, vig: 1, bloom: 1, focus: 2.5, blur: 1, haze: 1 }; this.dt = 0.016;
    const cam = (this.cu = { uDp: T(), uPInv: M4(), uCamW: M4(), uP: M4(), uPx: V2() });
    this.mAo = pass(`${POS} uniform float uScl,uN; uniform vec2 uPx;
      void main(){ float z=texture(uDp,vUv).r; if(z>=.99999){ o=vec4(1.); return; } vec3 P=vp(vUv); float d=-P.z; vec3 N=nrm(vUv,P,uPx);
        float R=.38, sr=min(R*uScl/d,.18), j=ign(gl_FragCoord.xy), s=0.;
        for(int k=0;k<24;k++){ float i=float(k); if(i>=uN) break; float t=(i+.5+j*.6)/uN, g=(i+j)*2.3999632; t*=t*.5+.5; vec2 u=vUv+vec2(cos(g)*uPx.x/uPx.y,sin(g))*t*sr; vec3 v=vp(clamp(u,.001,.999))-P; float vv=dot(v,v), vn=dot(v,N)-.008*d-.004; s+=max(0.,1.-vv/(R*R))*max(0.,vn/(sqrt(vv)+.0001)); }
        o=vec4(pow(clamp(1.-s*2.7/uN,0.,1.),1.25)); }`, { ...cam, uScl: F(1), uN: F(8) });
    // walks each reflected ray across the depth buffer until it meets something
    this.mSsr = pass(`${POS} uniform sampler2D uC; uniform mat4 uP; uniform float uN; uniform vec2 uPx;
      void main(){ o=vec4(0.); float g=1.-clamp(texture(uC,vUv).a,0.,1.); float z=texture(uDp,vUv).r; if(g<.03||z>=.9999) return; vec3 P=vp(vUv); if(-P.z>11.) return; vec3 N=nrm(vUv,P,uPx), I=normalize(P), R=reflect(I,N); float fr=pow(1.-max(dot(-I,N),0.),4.); float w=g*mix(.22,1.,fr)*smoothstep(11.,7.,-P.z)*smoothstep(.85,.35,R.z); if(w<.01) return;
        float j=ign(gl_FragCoord.xy+3.), t=.03+.05*j, st=.07; vec3 h; vec2 u=vUv; bool ok=false; float pt=0.; for(int k=0;k<48;k++){ if(float(k)>=uN) break; pt=t; t+=st*(.7+.6*j); st*=uN>24.?1.13:1.24; h=P+N*.012+R*t; vec4 c=uP*vec4(h,1.); u=c.xy/c.w*.5+.5; if(c.w<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float dz=vp(u).z-h.z; if(dz>0.&&dz<.16+st*1.3){ ok=true; break; } }
        if(!ok) return; float a=pt,b=t; for(int k=0;k<5;k++){ float m=(a+b)*.5; h=P+N*.012+R*m; vec4 c=uP*vec4(h,1.); u=c.xy/c.w*.5+.5; if(vp(u).z>h.z) b=m; else a=m; }
        vec2 e=smoothstep(vec2(0.),vec2(.1),u)*smoothstep(vec2(1.),vec2(.9),u); o=vec4(min(ok3(texture(uC,u).rgb),vec3(9.)),w*e.x*e.y*smoothstep(6.,1.5,t)); }`, { ...cam, uC: T(), uN: F(16) });
    // haze: marches from the eye to the surface, gathering lamp light from the baked grid, firelight and moonbeams
    this.mFog = pass(`${POS} ${VOLUME} ${BEAMS} ${FROST} uniform mat4 uCamW; uniform sampler2D uDet; uniform vec4 uFire; uniform float uN,uK,uFl,uTop;
      void main(){ vec3 P=vp(vUv); float L=min(length(P),15.); vec3 d=normalize(mat3(uCamW)*P), c0=uCamW[3].xyz; float j=ign(gl_FragCoord.xy), tr=1.; vec3 sum=vec3(0.); float hg=dot(d,normalize(vec3(-.2,.45,-.2))); hg=.55+.9*pow(max(0.,.5+.5*hg),3.);
        for(int k=0;k<40;k++){ float i=float(k); if(i>=uN) break; float a=(i+j)/uN, t=L*a*(.35+.65*a), dt=L/uN*(.35+1.3*a); vec3 p=c0+d*t; float h=mod(clamp(p.y,.01,uTop),uFl); float n=1.; if(uN>8.5) n=.45+1.1*texture(uDet,p.xz*.09+vec2(p.y*.13+uTime*.006,uTime*.004)).b;
          float ice=frostAt(p)*.8; float den=(.035+.075*exp(-h*1.7))*n+ice*(.05+.22*exp(-h*2.4))*n; vec3 ir,me,di; volume(p,vec3(0.),ir,me,di); vec3 f=p-uFire.xyz; me+=vec3(1.,.36,.1)*uFire.w/(1.+dot(f,f)*2.4); vec3 S=me*.62+vec3(.02,.03,.05)+ice*vec3(.1,.2,.36); float bm=beams(p); S+=vec3(.36,.52,.92)*bm*hg*2.6;
          float x=exp(-den*uK*dt); sum+=S*tr*(1.-x); tr*=x; }
        o=vec4(ok3(sum),tr); }`, { ...cam, uFire: { value: new THREE.Vector4(0, -9, 0, 0) }, uN: F(12), uK: F(1) });
    this.mBlur = pass(`uniform sampler2D uC,uDp; uniform vec2 uPx; void main(){ float l=1./(1.-texture(uDp,vUv).r+1e-4); vec4 s=vec4(0.); float w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*uPx; float g=exp(-abs(1./(1.-texture(uDp,u).r+1e-4)-l)/(l*.06+.2)); s+=texture(uC,u)*g; w+=g; } o=w>1e-3?s/w:texture(uC,vUv); }`, { uC: T(), uDp: T(), uPx: V2() });
    // joins shade, reflections, moonlit patches and haze to the scene
    const JOIN = `${POS} ${BEAMS} uniform sampler2D uA,uAo,uFog,uSsr; uniform mat4 uCamW; uniform float uAoK,uFogK,uSsrK,uMoonK; uniform vec2 uPx,uFx;
      vec3 join(vec2 u){ vec3 c=ok3(texture(uA,u).rgb); if(uAoK+uFogK+uSsrK+uMoonK<.001) return c; float z=texture(uDp,u).r;
        if(uMoonK>0.&&z<.9999){ vec3 P=vp(u); vec3 w=(uCamW*vec4(P,1.)).xyz; float b=beams(w); if(b>.002){ vec3 n=mat3(uCamW)*nrm(u,P,uPx); float nl=max(n.y*.75+.12,0.); float l=dot(c,vec3(.3,.5,.2)); c+=(c/(l+.03)*.6+.4)*vec3(.40,.56,.95)*b*nl*uMoonK*(.06+.3*min(l*4.,1.)); } }
        if(uAoK>0.){ float a=mix(1.,texture(uAo,u).r,uAoK); c*=mix(vec3(a),vec3(1.),vec3(.12,.08,.05)*(1.-a)); }
        if(uSsrK>0.){ vec4 s=texture(uSsr,u); c=mix(c,ok3(s.rgb),clamp(s.a*uSsrK,0.,.92)); }
        if(uFogK>0.){ float l=1./(1.-z+1e-4); vec2 q=u/uFx-.5, f=fract(q); vec2 b=(floor(q)+.5)*uFx; vec4 s=vec4(0.); float w=1e-5; for(int i=0;i<4;i++){ vec2 o2=vec2(i&1,i>>1), v=b+o2*uFx; float g=(o2.x>.5?f.x:1.-f.x)*(o2.y>.5?f.y:1.-f.y)+.002; g*=exp(-abs(1./(1.-texture(uDp,v).r+1e-4)-l)/(l*.05+.3))+.0005; s+=texture(uFog,v)*g; w+=g; } s/=w; c=c*clamp(s.a,0.,1.)+ok3(s.rgb); } return c; }`;
    const ju = (this.ju = { ...cam, uA: T(), uAo: T(), uFog: T(), uSsr: T(), uAoK: F(), uFogK: F(), uSsrK: F(), uMoonK: F(), uFx: V2() });
    this.mJoin = pass(`${JOIN} void main(){ o=vec4(join(vUv),1.); }`, ju);
    this.mDown = pass(`uniform sampler2D uC; uniform vec2 uPx; uniform float uFirst,uEv; void main(){ vec3 s=vec3(0.); float w=0.; vec2 O[5]=vec2[5](vec2(0.),vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.)); for(int i=0;i<5;i++){ vec3 c=min(ok3(texture(uC,vUv+O[i]*uPx).rgb),vec3(24.)); float m=max(c.r,max(c.g,c.b)); if(uFirst>.5) c*=smoothstep(.95,2.4,m); float k=(i==0?.5:.125)*(uFirst>.5?1./(1.+m*.3):1.); s+=c*k; w+=k; } o=vec4(s/w,1.); }`, { uC: T(), uPx: V2(), uFirst: F() });
    this.mUp = pass(`uniform sampler2D uC; uniform vec2 uPx; uniform float uK; void main(){ vec3 s=texture(uC,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?float(i*2-1):0.,i<2?0.:float(i*2-5)); s+=texture(uC,vUv+d*uPx).rgb*2.; vec2 e=vec2(i&1,i>>1)*2.-1.; s+=texture(uC,vUv+e*uPx).rgb; } o=vec4(s/16.,uK); }`, { uC: T(), uPx: V2(), uK: F(0.7) }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    // soft round blur that grows behind the cat; sharp things in front never smear into it
    const COC = `uniform vec4 uDf; float coc(float z){ return clamp((z-uDf.x)*uDf.y,0.,1.)*uDf.z; }`;
    this.mDof = pass(`${POS} ${COC} uniform sampler2D uC; uniform float uN; uniform vec2 uPx; void main(){ float c0=coc(-vp(vUv).z); vec3 s=min(ok3(texture(uC,vUv).rgb),vec3(12.)); float w=1., j=ign(gl_FragCoord.xy)*6.283; if(c0>.4) for(int k=1;k<32;k++){ float i=float(k); if(i>=uN) break; float r=sqrt(i/uN)*c0, a=i*2.3999632+j; vec2 u=vUv+vec2(cos(a),sin(a))*r*uPx; float cc=coc(-vp(u).z); float g=smoothstep(r-1.2,r+.4,cc); vec3 c=min(ok3(texture(uC,u).rgb),vec3(12.)); g*=1.+.35*min(dot(c,vec3(.33)),4.); s+=c*g; w+=g; } o=vec4(s/w,c0/max(uDf.z,.01)); }`, { ...cam, uC: T(), uN: F(16), uDf: { value: new THREE.Vector4() } });
    // the eye's adjustment, kept in a single pixel
    this.mMeter = pass(`uniform sampler2D uC,uB; uniform float uK,uEx; uniform vec2 uMeter; void main(){ float s=0.,w=0.; for(int y=0;y<8;y++) for(int x=0;x<8;x++){ vec2 u=(vec2(x,y)+.5)/8.; float g=1.-.65*length(u-.5); vec3 c=ok3(texture(uC,u).rgb); s+=log2(clamp(dot(c,vec3(.25,.6,.15)),.004,4.))*g; w+=g; } float e=clamp(pow(uMeter.x/exp2(s/w),.42),uMeter.y,1.5); float p=texture(uB,vec2(.5)).r; o=vec4(p>.3&&p<3.?mix(p,e,uK):e); }`, { uC: T(), uB: T(), uK: F(1) });
    this.mFinal = pass(`${JOIN} uniform sampler2D uC,uB,uD,uMt; uniform float uJoined,uDofK,uFxaa,uEx,uFlash,uHurt,uCold,uRush,uFade,uSat,uVig,uAsp,uBloom,uLens;
      vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      vec3 enc(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
      float lm(vec3 c){ return sqrt(dot(min(c,vec3(3.)),vec3(.3,.59,.11))); }
      vec3 src(vec2 u){ vec3 c=uJoined>.5?ok3(texture(uC,u).rgb):join(u); return c; }
      void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.)/max(1.,uAsp*.7); float r=length(q); vec2 u=vUv, fd=vec2(0.); float ice=0.;
        if(uCold>.01){ vec2 p=vUv*vec2(uAsp,1.); float n=vn3(vec3(p*7.,1.))*.5+vn3(vec3(p*21.,2.))*.3+vn3(vec3(p*60.,3.))*.2; ice=smoothstep(1.02-uCold*.42,1.3-uCold*.3,r*1.25+n*.62)*uCold; u+=(n-.5)*.03*ice; }
        if(uFxaa>.5){ float a=lm(ok3(texture(uA,u+vec2(-.5,-.5)*uPx).rgb)),b=lm(ok3(texture(uA,u+vec2(.5,-.5)*uPx).rgb)),c2=lm(ok3(texture(uA,u+vec2(-.5,.5)*uPx).rgb)),d=lm(ok3(texture(uA,u+vec2(.5,.5)*uPx).rgb)); float mx=max(max(a,b),max(c2,d)),mn=min(min(a,b),min(c2,d)); if(mx-mn>max(.05,mx*.14)){ vec2 g=vec2((c2+d)-(a+b),(a+c2)-(b+d)); g=g/(min(abs(g.x),abs(g.y))+.05); fd=clamp(vec2(-g.y,g.x),-1.5,1.5)*uPx*.5; } }
        vec3 c=dot(fd,fd)>0.?(src(u-fd*.6)+src(u+fd*.6))*.5:src(u);
        if(uDofK>0.){ vec4 b=texture(uD,u); c=mix(c,ok3(b.rgb),smoothstep(.08,.4,b.a)*uDofK); }
        if(uLens>.5){ vec2 ca=(vUv-.5)*r*r*(.0034+uRush*.008); c.r=mix(c.r,src(u+ca).r,.8); c.b=mix(c.b,src(u-ca).b,.8); }
        if(uRush>.02){ vec2 dv=(vUv-.5)*smoothstep(.12,.8,r)*uRush*.07; float jt=ign(gl_FragCoord.xy); for(float i=1.;i<6.;i++) c+=src(u-dv*(i-jt)*.3); c/=6.; }
        c+=ok3(texture(uB,u).rgb)*.2*uBloom; float mt=texture(uMt,vec2(.5)).r; c*=uEx*(mt>.3&&mt<3.?mt:1.); c=mix(c,vec3(.55,.75,1.)*(.25+dot(c,vec3(.4))),ice*.6);
        c*=mix(1.,smoothstep(1.02,.2,r),.42*uVig); c.gb*=1.-uHurt*smoothstep(.2,.75,r)*vec2(.75,.65); c.r+=uHurt*smoothstep(.35,.9,r)*.06;
        c=aces(c); float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,uSat); c*=mix(vec3(.93,.99,1.12),vec3(1.05,1.005,.94),smoothstep(.03,.65,l));
        c=enc(max(c,0.)); c=mix(c,c*c*(3.-2.*c),.24); c=c*.99+vec3(.008,.009,.014)*(1.-l); c+=(h12(gl_FragCoord.xy+fract(uTime)*61.)-.5)*mix(.018,.008,l); c=mix(c,vec3(1.,.98,.93),uFlash); o=vec4(clamp(c,0.,1.)*uFade,1.); }`,
      { ...ju, uC: T(), uB: T(), uD: T(), uMt: T(), uJoined: F(), uDofK: F(), uFxaa: F(), uLens: F(), ...Object.fromEntries(['uEx', 'uFlash', 'uHurt', 'uCold', 'uRush', 'uFade', 'uSat', 'uVig', 'uAsp', 'uBloom'].map((k) => [k, F()])) });
    // the painted finish: a pen line where the depth of the picture bends or jumps, a soft glow, paper grain. No film curve.
    this.mPaint = pass(`uniform sampler2D uA,uB,uDp; uniform vec2 uPx; uniform float uInk,uFxaa,uFlash,uHurt,uCold,uRush,uFade,uSat,uVig,uAsp,uBloom,uW;
      vec3 enc(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); } float lm(vec3 c){ return sqrt(dot(min(c,vec3(1.)),vec3(.3,.59,.11))); }
      vec3 roll(vec3 c){ float m=max(c.r,max(c.g,c.b)); return m>.8?c*(.8+.24*(1.-exp(-(m-.8)*1.4)))/m+vec3(.10,.09,.05)*smoothstep(1.2,3.5,m):c; }
      void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.)/max(1.,uAsp*.7); float r=length(q); vec2 u=vUv, fd=vec2(0.); float ice=0.;
        if(uCold>.01){ vec2 p=vUv*vec2(uAsp,1.); float n=vn3(vec3(p*6.,1.))*.6+vn3(vec3(p*17.,2.))*.4; ice=smoothstep(.98-uCold*.40,1.02-uCold*.40,r*1.25+n*.62)*uCold; }
        if(uFxaa>.5){ float a=lm(ok3(texture(uA,u+vec2(-.5,-.5)*uPx).rgb)),b=lm(ok3(texture(uA,u+vec2(.5,-.5)*uPx).rgb)),c2=lm(ok3(texture(uA,u+vec2(-.5,.5)*uPx).rgb)),d=lm(ok3(texture(uA,u+vec2(.5,.5)*uPx).rgb)); float mx=max(max(a,b),max(c2,d)),mn=min(min(a,b),min(c2,d)); if(mx-mn>max(.05,mx*.12)){ vec2 g=vec2((c2+d)-(a+b),(a+c2)-(b+d)); g=g/(min(abs(g.x),abs(g.y))+.05); fd=clamp(vec2(-g.y,g.x),-1.5,1.5)*uPx*.5; } }
        vec4 s0=texture(uA,u-fd*.6), s1=texture(uA,u+fd*.6); vec3 c=(ok3(s0.rgb)+ok3(s1.rgb))*.5;
        // things that fade out of the camera's way are drawn as a fine grid of dots: smooth them into real see-through paint
        bool thin=false; { float a=min(min(texture(uA,u+vec2(-.5,-.5)*uPx).a,texture(uA,u+vec2(.5,-.5)*uPx).a),min(texture(uA,u+vec2(-.5,.5)*uPx).a,texture(uA,u+vec2(.5,.5)*uPx).a)); if(a<-.05){ thin=true; c=vec3(0.); for(int i=0;i<9;i++){ vec2 g=vec2(i%3-1,i/3-1); c+=ok3(texture(uA,u+(g*1.9+.5)*uPx).rgb)*(g.x==0.?.38:.31)*(g.y==0.?.38:.31); } } }
        if(uRush>.02){ vec2 dv=(vUv-.5)*smoothstep(.12,.8,r)*uRush*.07; float jt=ign(gl_FragCoord.xy); for(float i=1.;i<6.;i++) c+=ok3(texture(uA,u-dv*(i-jt)*.3).rgb); c/=6.; }
        if(uInk>.5&&!thin){ vec2 e=uPx*uW*(1.+.35*(vn3(vec3(vUv*vec2(uAsp,1.)*22.,4.))-.5)); float z=1.-texture(uDp,u).r; if(z>1e-5){ float l=1.-texture(uDp,u-vec2(e.x,0.)).r,rr=1.-texture(uDp,u+vec2(e.x,0.)).r,t=1.-texture(uDp,u+vec2(0.,e.y)).r,b=1.-texture(uDp,u-vec2(0.,e.y)).r; float di=.05/z; float x=max(abs(l+rr-2.*z),abs(t+b-2.*z))/z; float k=smoothstep(.022,.060,x)*smoothstep(13.,5.,di)*.82; if(k>.01){ vec2 e2=e*1.2; k*=clamp(min(texture(uA,u).a,min(min(texture(uA,u+vec2(e2.x,0.)).a,texture(uA,u-vec2(e2.x,0.)).a),min(texture(uA,u+vec2(0.,e2.y)).a,texture(uA,u-vec2(0.,e2.y)).a))),0.,1.); } vec3 ink=c*vec3(.26,.19,.24)+vec3(.012,.008,.016); c=mix(c,ink,k); } }
        c+=min(ok3(texture(uB,u).rgb),vec3(2.))*.16*uBloom; c=mix(c,vec3(.80,.92,1.)*(.55+.45*dot(c,vec3(.4))),ice*.72); c=roll(c);
        c*=mix(vec3(1.),mix(vec3(.62,.60,.80),vec3(1.),smoothstep(1.05,.35,r)),.55*uVig); c.gb*=1.-uHurt*smoothstep(.2,.75,r)*vec2(.75,.65); c.r+=uHurt*smoothstep(.35,.9,r)*.06;
        float l2=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l2),c,uSat); c=enc(max(c,0.)); vec2 g=gl_FragCoord.xy/max(1.,1./(uPx.y*900.)); float pg=vn3(vec3(g*.55,1.))*.6+vn3(vec3(g*vec2(.11,.9),3.))*.4; c*=1.+(pg-.5)*.045; c=mix(c,vec3(1.,.98,.93),uFlash); o=vec4(clamp(c,0.,1.)*uFade,1.); }`,
      { uA: T(), uB: T(), uDp: T(), uPx: V2(), uInk: F(), uW: F(1), uFxaa: F(), ...Object.fromEntries(['uFlash', 'uHurt', 'uCold', 'uRush', 'uFade', 'uSat', 'uVig', 'uAsp', 'uBloom'].map((k) => [k, F()])) });
    this.one = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.one.needsUpdate = true; this.zero = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); this.zero.needsUpdate = true;
  }
  // Simpler ways to draw, for phones whose graphics chip fails at the full one.
  // 1: none of the extra passes or smoothing. 2: ordinary colours instead of HDR. 3: straight to the screen.
  setSafe(n) {
    this.safe = n; const q = this.q; if (n > 0) { q.ao = q.ssr = q.fogSteps = q.dof = q.msaa = q.meter = q.moonPatch = 0; } this.type = n > 1 ? THREE.UnsignedByteType : THREE.HalfFloatType; this.direct = n > 2;
    if (this.direct) { this.r.toneMapping = U.uPaint.value ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.45; this.r.outputColorSpace = THREE.SRGBColorSpace; } if (this.size) { this.W = 0; this.resize(...this.size); }
  }
  // looks at a few rows of what reached the screen: true when there is a picture, false when it is black
  inspect() {
    const gl = this.r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, p = new Uint8Array(W * 4); let top = 0, sum = 0, n = 0; this.r.setRenderTarget(null); while (gl.getError()) if (++n > 9) break;
    for (const y of [0.25, 0.4, 0.5, 0.6, 0.75]) { gl.readPixels(0, (H * y) | 0, W, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); for (let i = 0; i < W; i += 7) { const v = Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); top = Math.max(top, v); sum += v; } }
    const mean = sum / ((5 * W) / 7), good = top > 40 && mean > 7; this.seen = `${good ? 'ok' : 'black'} ${mean | 0}/${top}${n ? ' e' + n : ''}`; return good;
  }
  // names any shader the chip refused
  broken() { const gl = this.r.getContext(), o = []; for (const p of this.r.info.programs) if (p.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) o.push(`${p.name || p.type || '?'}: ${(gl.getProgramInfoLog(p.program) || '').trim().slice(0, 90)}`); return o; }
  // which passes are running, for the settings page
  running() { const q = this.q; return [q.ao && 'shade', q.ssr && 'reflections', q.fogSteps && 'haze', q.dof && 'blur', q.meter && 'exposure', q.msaa && 'msaa' + q.msaa].filter(Boolean).join(', ') || 'basic'; }
  resize(w, h, pr) { this.size = [w, h, pr];
    const q = this.q; let k = pr; if (w * h * k * k > q.maxPx) k = Math.sqrt(q.maxPx / (w * h)); k *= this.scale || 1; const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (W === this.W && H === this.H) return; this.W = W; this.H = H;
    for (const t of [this.A, this.C, this.O, this.O2, this.S, this.S2, this.G, this.G2, this.D, ...(this.bl || [])]) { t?.depthTexture?.dispose(); t?.dispose(); } this.O = this.O2 = this.S = this.S2 = this.G = this.G2 = this.D = this.C = null;
    const type = this.type || THREE.HalfFloatType, hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1); let depthTexture = null; if (q.ao || q.ssr || q.fogSteps || q.dof || q.moonPatch) { depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter; }
    this.A = rt(W, H, { type, depthBuffer: true, samples: q.msaa, depthTexture }); if (q.ao) { const o = { type: THREE.UnsignedByteType, format: THREE.RedFormat }; this.O = rt(hw, hh, o); this.O2 = rt(hw, hh, o); }
    if (q.ssr) { this.S = rt(hw, hh); this.S2 = rt(hw, hh); } if (q.fogSteps) { const a = Math.max(2, Math.round(W * q.fogScale)), b = Math.max(2, Math.round(H * q.fogScale)); this.G = rt(a, b); this.G2 = rt(a, b); } if (q.ssr || q.dof) this.C = rt(W, H); if (q.dof) this.D = rt(hw, hh);
    if (q.meter && !this.L) { this.L = [rt(1, 1), rt(1, 1)]; this.li = 0; this.fresh = 2; }
    this.bl = []; let a = hw, b = hh; for (let i = 0; i < q.bloom && a > 6 && b > 6; i++) { this.bl.push(rt(a, b, { type })); a >>= 1; b >>= 1; }
    this.r.setPixelRatio(1); this.r.setSize(W, H, false);
    // a buffer the chip will not accept shows up here, before anything is drawn into it
    if (depthTexture) { const gl = this.r.getContext(); this.r.setRenderTarget(this.A); const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER); this.r.setRenderTarget(null); if (st !== gl.FRAMEBUFFER_COMPLETE && !this.safe) { this.fault = 'buffer ' + st; this.setSafe(1); } }
  }
  // light patches, haze, reflections and the rest are left out: a painting has none of them, and phones are glad of it
  paint(target) {
    const r = this.r, q = this.q, fx = this.fx, A = this.A, f = this.mPaint.uniforms, src = this.glow(A); f.uA.value = A.texture; f.uB.value = src; f.uDp.value = A.depthTexture || this.one; f.uInk.value = A.depthTexture ? 1 : 0; f.uPx.value.set(1 / this.W, 1 / this.H); f.uW.value = Math.max(1, this.H / 620);
    f.uFxaa.value = q.fxaa && !q.msaa ? 1 : 0; f.uFlash.value = fx.flash; f.uHurt.value = fx.hurt; f.uCold.value = fx.cold; f.uRush.value = fx.rush; f.uFade.value = fx.fade; f.uSat.value = Math.min(1.12, fx.sat); f.uVig.value = fx.vig; f.uAsp.value = this.W / this.H; f.uBloom.value = fx.bloom; draw(r, this.mPaint, target); r.setRenderTarget(null);
  }
  glow(S) {
    const r = this.r; let src = S; const dn = this.mDown.uniforms, up = this.mUp.uniforms; for (let i = 0; i < this.bl.length; i++) { const t = this.bl[i]; dn.uC.value = src.texture; dn.uPx.value.set(1 / src.width, 1 / src.height); dn.uFirst.value = i ? 0 : 1; draw(r, this.mDown, t); src = t; }
    for (let i = this.bl.length - 1; i > 0; i--) { up.uC.value = this.bl[i].texture; up.uPx.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); up.uK.value = 0.78; draw(r, this.mUp, this.bl[i - 1]); } return this.bl[0].texture;
  }
  render(scene, cam, target = null) {
    const r = this.r, q = this.q, fx = this.fx, f = this.mFinal.uniforms, W = this.W, H = this.H, ju = this.ju; cam.updateMatrixWorld(); cam.getWorldPosition(U.uCam.value); if (this.direct) { r.setRenderTarget(null); r.clear(true, true, false); r.render(scene, cam); return; }
    const A = this.A; r.setRenderTarget(A); r.clear(true, true, false); r.render(scene, cam); const cu = this.cu; cu.uDp.value = A.depthTexture; cu.uPInv.value.copy(cam.projectionMatrixInverse); cu.uCamW.value.copy(cam.matrixWorld); cu.uP.value.copy(cam.projectionMatrix); cu.uPx.value.set(1 / W, 1 / H); const bl = this.mBlur.uniforms; bl.uDp.value = A.depthTexture;
    if (U.uPaint.value) return this.paint(target);
    const soften = (a, b) => { bl.uC.value = a.texture; bl.uPx.value.set(1 / a.width, 1 / a.height); draw(r, this.mBlur, b); };
    ju.uA.value = A.texture; ju.uAoK.value = ju.uSsrK.value = ju.uFogK.value = 0; ju.uAo.value = ju.uSsr.value = ju.uFog.value = this.one; ju.uMoonK.value = q.moonPatch && A.depthTexture ? 1 : 0;
    if (q.ao && this.O) { const a = this.mAo.uniforms; a.uScl.value = 0.5 * cam.projectionMatrix.elements[5]; a.uN.value = Math.min(24, q.ao); draw(r, this.mAo, this.O); soften(this.O, this.O2); ju.uAo.value = this.O2.texture; ju.uAoK.value = 0.88; }
    if (q.ssr && this.S) { const s = this.mSsr.uniforms; s.uC.value = A.texture; s.uN.value = Math.min(48, q.ssr); draw(r, this.mSsr, this.S); soften(this.S, this.S2); ju.uSsr.value = this.S2.texture; ju.uSsrK.value = 1; }
    if (q.fogSteps && this.G) { const g = this.mFog.uniforms; g.uN.value = Math.min(40, q.fogSteps); g.uK.value = fx.haze; draw(r, this.mFog, this.G); soften(this.G, this.G2); ju.uFog.value = this.G2.texture; ju.uFogK.value = 1; ju.uFx.value.set(1 / this.G.width, 1 / this.G.height); }
    let S = A; f.uJoined.value = 0; if (this.C && (q.ssr || q.dof)) { draw(r, this.mJoin, this.C); S = this.C; f.uJoined.value = 1; }
    f.uMt.value = this.one; if (q.meter && this.L) { const m = this.mMeter.uniforms, p = this.L[this.li], n = this.L[(this.li ^= 1)]; m.uC.value = S.texture; m.uB.value = p.texture; m.uK.value = this.fresh > 0 ? 1 : 1 - Math.exp(-this.dt * 1.7); if (this.fresh > 0) this.fresh--; draw(r, this.mMeter, n); f.uMt.value = n.texture; }
    this.glow(S);
    f.uDofK.value = 0; f.uD.value = this.one; if (q.dof && this.D && this.C) { const d = this.mDof.uniforms, px = H * 0.0075 * fx.blur; d.uC.value = S.texture; d.uN.value = Math.min(32, q.dof); d.uDf.value.set(fx.focus * 1.35 + 0.8, 1 / 7, px, 0); draw(r, this.mDof, this.D); f.uD.value = this.D.texture; f.uDofK.value = 1; }
    f.uC.value = S.texture; f.uB.value = this.bl[0].texture; f.uFxaa.value = q.fxaa && !q.msaa ? 1 : 0; f.uLens.value = q.lens && !this.safe ? 1 : 0; f.uEx.value = fx.exposure; f.uFlash.value = fx.flash; f.uHurt.value = fx.hurt; f.uCold.value = fx.cold; f.uRush.value = fx.rush; f.uFade.value = fx.fade; f.uSat.value = fx.sat; f.uVig.value = fx.vig; f.uAsp.value = W / H; f.uBloom.value = fx.bloom; draw(r, this.mFinal, target); r.setRenderTarget(null);
  }
}
