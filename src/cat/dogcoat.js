// What a dog's coat looks like, for both looks. The cats keep their own shader, so dogs cost them nothing.
// p: where on the resting body. uDg: middle of the body, hips, top of the legs, tip of the muzzle.
// kM: mask, blaze, white muzzle, white collar. kN: white belly, white legs, brow spots, dark overlay. kT: tail lining, tail tip, white seat, chest
export const DOGCOAT = /* glsl */`
uniform vec3 cBase,cLight,cDark,cUnder,cPoint,cBack,cNose,cEar,cTip; uniform vec4 uDg,kM,kN,kT,uHead,uFace; uniform vec3 uTintC; uniform float uTint,uGhost,uHk;
varying vec3 vR; varying vec4 vFur; varying float vPart;
#define SS smoothstep
vec3 coat(vec3 p, out float shiny){ shiny=0.; vec3 h=(p-uHead.xyz)/uHead.w; float ax=abs(h.x), q=p.y-uDg.x; float jaw=step(.1,vPart)*step(vPart,.5);
  float n1=vn3(p*15.), n2=vn3(p*vec3(52.,52.,34.)), n3=vn3(p*130.), w=(n1-.5)*.045+(n2-.5)*.02;
  float isHead=max(jaw,SS(.128,.104,length(h-vec3(0.,0.,clamp(h.z,0.,uDg.w)))+max(0.,-h.z-.03)*.8+max(0.,-h.y-.062)*.6));
  float tail=max(SS(uDg.y-.098,uDg.y-.125,p.z+q*.1),SS(.128,.15,q)*SS(.04,-.02,p.z))*(1.-isHead); float leg=SS(-.075,-.13*uHk-.02,q)*(1.-tail)*(1.-isHead);
  // body: deeper along the back, pale below, with soft edges where the hair overlaps
  vec3 c=mix(cBase,cBack,SS(-.015,.06,q+w)); c=mix(c,cDark,SS(.055,.105,q+w)*.5); c=mix(c,cDark,kN.w*SS(.5,.72,vn3(p*vec3(34.,24.,11.)+4.)*.7+n1*.3)*SS(-.02,.05,q)*.75);
  float wh=SS(-.035,-.066,q+w-abs(p.x)*.12)*kN.x; wh=max(wh,SS(.215,.262,p.z+(.02-q)*.42+w-abs(p.x)*.35)*kT.w); wh=max(wh,SS(.075,.052,abs(p.z-.212-q*.42)+w)*SS(.12,.06,-q)*kM.w);
  wh=max(wh,SS(.02,-.03,p.y-uDg.z*kN.y+w)*step(.01,kN.y)*(1.-tail)); wh=max(wh,SS(uDg.y-.055,uDg.y-.082,p.z-q*.35+w)*SS(.05,.012,q+w)*kT.z);
  c=mix(c,cUnder,wh*(1.-isHead)*(1.-tail));
  if(tail>0.){ float in_=clamp(vFur.w*0.+dot(vec2(p.z-uDg.y+.11,q-.2),normalize(vec2(.55,-.35)))*9.+.35+(n1-.5)*.8,0.,1.); vec3 t=mix(cBack,cUnder,in_*kT.x); t=mix(t,cDark,(1.-in_)*.45*SS(.02,.12,q)); float tp=max(SS(.0,-.06,p.z-(uDg.y+.115)),0.); tp=kT.y>1.5?SS(uDg.y-.30,uDg.y-.335,p.z+w):1.-SS(uDg.y+.02,uDg.y+.0,p.z+w)*1.; tp*=step(.5,kT.y); t=mix(t,cTip,tp); c=mix(c,t,tail); }
  if(isHead>0.){ float X=ax/.0223, Y=(h.y-uFace.y)/.0223, Z=h.z/.0223, hw=(n1-.5)*.5+(n2-.5)*.55; vec3 f=mix(cBase,cBack,SS(0.,2.,Y+hw)); float back=SS(.2,-1.2,Z);
    if(kM.x>0.){ float ln=X<.42?-.9:X<1.5?mix(-.4,1.35,SS(.42,1.15,X)):mix(1.35,-1.5,SS(1.55,3.25,X)); float dk=SS(-.25,.25,Y-ln+hw*.8); vec3 m=mix(cUnder,cBack,max(dk*SS(-.6,.4,Z+.4),back*SS(-2.4,-1.4,Y+hw))); m=mix(m,cDark,dk*SS(2.,.6,abs(Y-ln))*.6*SS(.3,1.,Z)); f=mix(f,m,kM.x); }
    float bw=kM.y*(.55+.55*SS(1.4,-.6,Y)), bl=SS(.18,-.18,X-bw+hw*.5)*SS(3.6,2.6,Y)*SS(0.,1.,Z)*step(.01,kM.y); float mz=SS(.2,-.3,Y+.95+max(0.,X-.9)*.55-max(0.,Z-3.)*.2+hw)*SS(.4,1.8,Z)*kM.z;
    f=mix(f,cDark,kN.w*SS(.35,.9,X)*SS(2.9,2.,X)*SS(.5,1.3,Y+hw)*SS(3.,2.2,Y)*SS(.2,1.2,Z)*.6); float br=SS(.68,.40,length(vec2((X-1.42)/1.25,(Y-1.5)/.8))+hw*.3)*SS(.5,1.2,Z)*kN.z; float th=SS(-1.9,-2.7,Y+hw)*max(kN.x,kM.z);
    f=mix(f,cUnder,clamp(max(max(bl,mz),max(br,th)),0.,1.));
    // eyeliner, dark lips, the line under the nose
    float er=length((vec3(ax,h.y,h.z)-vec3(uFace.xy,uFace.w>.5?.0455:.0525))*vec3(.92,1.12,1.))/(uFace.w>.5?.0283:.0158); vec3 ink=mix(cNose,cDark*.4,.25); f=mix(f,ink,SS(1.2,1.09,er)*(uFace.w>.5?.5:.92));
    float mzl=uDg.w, y1=uFace.w>.5?-.02:-.015, lipY=y1-.0215+.004*SS(.6,1.6,X)*uFace.w, fr=SS(.052,.066,h.z);
    if(jaw>.5){ f=mix(cUnder,mix(cBase,cUnder,.5),1.-max(kM.z,kN.x)); f=mix(f,ink,SS(y1-.0305,y1-.0268,h.y)*.92); f=mix(f,vec3(.16,.035,.045),SS(y1-.0262,y1-.0252,h.y)); }
    else { float lp=SS(lipY+.0022,lipY-.0012,h.y)*fr*SS(-.075,-.060,h.y); f=mix(f,ink,lp*.92); f=mix(f,vec3(.16,.035,.045),SS(y1-.0262,y1-.0272,h.y)*fr*SS(.034,.026,ax)); f=mix(f,ink,SS(.0013,.0005,ax)*SS(y1+.004,y1,h.y)*step(mzl-.012,h.z)*.8);
      f*=1.-.35*SS(.45,.15,length(fract(vec2(h.z*140.,h.y*150.+floor(h.z*140.)*.5))-.5)*1.5)*SS(.010,.016,ax)*SS(y1+.004,y1-.004,h.y)*SS(y1-.018,y1-.012,h.y)*SS(mzl-.034,mzl-.026,h.z)*SS(mzl,mzl-.006,h.z)*(1.-uFace.w); }
    c=mix(c,f,isHead); }
  return c*(.92+.16*n3); }
vec3 extra(out float shiny){ vec3 c; if(vPart>4.5){ c=mix(vec3(.72,.23,.26),vec3(.86,.36,.38),SS(0.,.7,vFur.y)); c*=1.-.28*vFur.z; shiny=.75; } else { c=mix(cNose*1.15,cNose*.25,SS(.05,.6,vFur.z)); shiny=.8; } return c; }`;
export const DOG_REAL = { albedo: (shells) => `float shiny=0.; vec3 cc; if(vPart>3.5) cc=extra(shiny); else if(vPart>2.5){ vec3 q=vR; float sx=q.x<0.?-1.:1.; vec2 e0=vec2(uFace.x*sx,uFace.y)*uHead.w+uHead.xy; vec2 dv=q.xy-e0; q.xy=e0+vec2(dv.x*1.3,dv.y+(dv.y>0.?.026:-.026)*uHead.w); cc=coat(q,shiny)*.8; cc=mix(cc,cNose*.5,smoothstep(.72,.9,vFur.x)); shiny=.25*smoothstep(.8,.93,vFur.x); }
      else if(vPart>1.5){ float eu=vFur.x, et=vFur.y, k=eu*sign(vR.x); vec3 fr=mix(cPoint,cBack,.3); cc=mix(cEar*vec3(.85,.66,.62),mix(cEar,cUnder,.25),smoothstep(-.1,.75,et+.25*abs(eu))); float hs=vn3(vec3(k*15.+et*4.,et*3.,2.)); cc=mix(cc,mix(cUnder,cLight,.4)*.95,smoothstep(.38,.72,hs)*smoothstep(.9,.1,et)*.85); cc=mix(cc,fr,smoothstep(.78,1.,max(abs(eu),et))*.8); shiny=.06; } else if(vPart>.5){ cc=mix(cPoint,cDark,smoothstep(.09,.15,(vR.y-uHead.y)/uHead.w)*.4)*(.86+.28*vn3(vR*vec3(200.,90.,200.))); } else cc=coat(vR,shiny);
      if(vPart<.5){ vec3 fd=normalize(vFur.xyz+1e-4), pf=vR-fd*dot(vR,fd)*.9; float hr=vn3(pf*430.)*.55+vn3(pf*170.+3.)*.45; cc*=.68+.64*hr; }
      ${shells ? 'cc*=mix(.68,1.13,vS)*(.88+.24*h13(floor(vR*330.)+7.));' : 'float fst=vPart>1.5?.5:vn3(vR*vec3(260.,150.,90.)); cc*=.86+.28*fst;'}
      diffuseColor.rgb=cc; diffuseColor.rgb=mix(diffuseColor.rgb,uTintC,uTint*.55);` };
export const DOG_PAINT = `float shiny=0.; vec3 cc; if(vPart>3.5){ cc=extra(shiny); cc=mix(cc,vec3(1.),vPart<4.5?smoothstep(.30,.22,length(vec2((vFur.x-.80)*3.4,vFur.y-.26)*2.2))*.85:0.); } else if(vPart>2.5){ vec3 q=vR; float sx=q.x<0.?-1.:1.; vec2 e0=vec2(uFace.x*sx,uFace.y)*uHead.w+uHead.xy; vec2 dv=q.xy-e0; q.xy=e0+vec2(dv.x*1.25,dv.y+(dv.y>0.?.026:-.022)*uHead.w); cc=coat(q,shiny)*.97; cc=mix(cc,cNose*.5,smoothstep(.93,.97,vFur.x)*smoothstep(-.05,.1,vFur.y)); }
  else if(vPart>1.5){ cc=mix(cEar*1.05,mix(cEar,cUnder,.5),smoothstep(.55,.62,vFur.y+.2*abs(vFur.x))); cc=mix(cc,cPoint,smoothstep(.82,.88,max(abs(vFur.x),vFur.y))); } else if(vPart>.5) cc=cPoint; else cc=coat(vR,shiny); diffuseColor.rgb=cc;`;
