import {T,PI,TAU,sin,cos,abs,min,max,hypot,exp,sqrt,floor,lerp,cl,ease,ss,q,qa,RM,LITE,rng,noise,fbm,mat,BUMP,mesh,studio,gl,rig,boot,noiseTex} from 'lib';
const V3=T.Vector3,X={pic:0};
// ---- files
// pictures for the scene, unpacked away from the page's own thread, so nothing stands still while they arrive; old browsers take the usual way
const img=async(u,o={})=>{let t;try{const r=await fetch('m/'+u);if(!r.ok)throw 0;t=new T.Texture(await createImageBitmap(await r.blob(),{imageOrientation:o.flipY?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.needsUpdate=true}catch{t=await new T.TextureLoader().loadAsync('m/'+u);await t.image.decode().catch(()=>0)}t.flipY=false;return Object.assign(t,o)};
const cutAt=(x,y)=>{const e=cl(1-((x-.01)/.63)**2),w=.31*e**.62*(1+.09*sin(x*13+1)+.05*sin(x*31))+.004;return{d:y-(.015-.17*x*x+.012*sin(x*9)),w,q:e**.95}};
const rowY=(x,y,S)=>{const yc=.015-.17*x*x+.012*sin(x*9),w=max(cutAt(x,0).w,.035),E=sqrt(max(S*S-x*x,1e-6)),lo=-min(E,.75),hi=min(E,.95),k=ss(1.02,.80,abs(x)),e=.30*min(1,hi/.6);if(y<lo||y>hi)return y;const n=y<=0?yc+(lo-yc)*cl(y/lo):y<e?yc+w*cl(y/e):yc+w+(hi-yc-w)*cl((y-e)/max(hi-e,1e-6));return y+(n-y)*k};
// see pack16() in make.py: numbers as second differences, low and high bytes apart
const plane=(z,o,G)=>{const N=G*G,A=new Float32Array(N),R=new Uint16Array(N);for(let i=0;i<G;i++){let d=0,v=0;for(let j=0;j<G;j++){const k=i*G+j,e=z[o+k]|z[o+N+k]<<8,D=(e>>1)^-(e&1),w=R[k]=(D+(i?R[k-G]:0))&65535;d=(d+w)&65535;v=(v+d)&65535;A[k]=v/8192*32-16}}return A};
const unzip=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
async function readLoaf(){
  const b=await(await fetch('m/loaf.bin')).arrayBuffer(),[G,s1,m,lm]=new Uint32Array(b,0,4),z=await unzip(b.slice(16)),N=G*G,ch=[0,1,2].map(c=>plane(z,c*N*2,G));
  const st=LITE?2:1,g=(G-1)/st+1,n=g*g,o={g,n,S1:s1/1e3,M:m/1e3,LM:lm/1e3,B:new Float32Array(n*3),gr:new Float32Array(n),uv:new Float32Array(n*2),X:new Float32Array(n),Y:new Float32Array(n)};
  for(let i=0;i<g;i++)for(let j=0;j<g;j++){const k=i*g+j,s=i*st*G+j*st;for(let c=0;c<3;c++)o.B[k*3+c]=ch[c][s];o.gr[k]=z[N*6+s]/255;
    const u=j/(g-1)*2-1,v=i/(g-1)*2-1,h=abs(u)>abs(v),r=(h?u:v)*o.S1,p=h?PI/4*(v/u):PI/2-(v?PI/4*(u/v):0),x0=r*cos(p)||0,x=x0*(1-.4*ss(1.02,.7,abs(r))*(1-(x0/o.S1)**2)),y=rowY(x,r*sin(p)||0,o.S1);o.X[k]=x;o.Y[k]=y;o.uv[k*2]=x/o.M/2+.5;o.uv[k*2+1]=y/o.M/2+.5}
  const I=new Uint32Array((g-1)*(g-1)*6);let t=0;for(let i=0;i<g-1;i++)for(let j=0;j<g-1;j++){const a=i*g+j,b=a+1,c=a+g,d=c+1;if((i<g/2)==(j<g/2)){I[t++]=a;I[t++]=c;I[t++]=d;I[t++]=a;I[t++]=d;I[t++]=b}else{I[t++]=a;I[t++]=c;I[t++]=b;I[t++]=b;I[t++]=c;I[t++]=d}}o.I=I;return o}
// the dough before the oven, see dough.py: the two ends of the cut on the full net, the rest on every second point
async function readDough({g,n}){const z=await unzip(await(await fetch('m/dough.bin')).arrayBuffer()),st=256/(g-1),F=257*257,H=129*129;let o=0;
  const mid=(at,w,i)=>{for(let j=0;j<257;j++){const k=j>>1;w(j,j&1?min(abs(i-j),abs(i+j-256))<3?(at(k)+at(k+1))/2:(9*(at(k)+at(k+1))-at(max(0,k-1))-at(min(128,k+2)))/16:at(k))}},up=A=>{if(st>1)return A;const O=new Float32Array(F);for(let i=0;i<129;i++)mid(j=>A[i*129+j],(j,v)=>O[i*514+j]=v,i*2);for(let j=0;j<257;j++){const c=Float32Array.from({length:129},(_,i)=>O[i*514+j]);mid(i=>c[i],(i,v)=>O[i*257+j]=v,j)}
    for(let i=1;i<256;i+=2)for(const q of[0,1]){const d=k=>{k=cl(k,0,256);return O[k*257+(q?256-k:k)]};O[i*257+(q?256-i:i)]=(9*(d(i-1)+d(i+1))-d(i-3)-d(i+3))/16}return O}; // the net turns a corner on its two diagonals: there only along them
  const full=()=>{const A=plane(z,o,257);o+=F*2;return st>1?new Float32Array(n).map((_,k)=>A[(k/g|0)*st*257+k%g*st]):A},half=()=>{const A=plane(z,o,129);o+=H*2;return up(A)},vec=f=>{const c=[f(),f(),f()],P=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)P[i*3+k]=c[k][i];return P},byte=()=>{const A=new Float32Array(z.subarray(o,o+H));o+=H;return up(A)};
  const shut=vec(full),d=vec(full),r={shut,open:shut.map((v,i)=>v+d[i])};for(const k of['heap','lay0','lay1','lay2','fold','dome']){r[k]=vec(half);await 0}r.al=byte().map(v=>cl(v/255));return r}
const normals=(P,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(I,1));g.computeVertexNormals();return g.attributes.normal.array};

// ---- materials
// the film curve of the Cycles pictures (film() in make.py) and its way back
const FILM=`vec3 film(vec3 x){x=.18*pow(max(x*.807,1e-5)/.18,vec3(1.12));x=mix(x,.55+.45*(1.-exp((.55-x)/.45)),step(.55,x));float l=dot(x,vec3(.2126,.7152,.0722));return clamp(l+(x-l)*.96,0.,1.);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,.0031),vec3(1./2.4))-.055,step(.0031308,c));}`;
const unfilm=c=>{const x=c.map(v=>(v/=255)<.04045?v/12.92:((v+.055)/1.055)**2.4),l=x[0]*.2126+x[1]*.7152+x[2]*.0722;return x.map(v=>{v=l+(v-l)/.96;if(v>.55)v=.55-.45*Math.log(1-(v-.55)/.45);return .18*(v/.18)**(1/1.12)/.807})};
// the window and the room as Cycles sees them: how much light a surface gets that looks along n; s = share of the window it sees, a = share of the room, g = light from the table
const LIT=`vec3 lit(vec3 n,float s,float a,vec3 g){float w=max(0.,(dot(n,vec3(-.7497,.6466,.1406))+.15)/1.15);return vec3(2.,1.92,1.8)*pow(w,1.2)*s+mix(g,vec3(.112,.137,.166),.5+.5*n.y)*a;}
vec2 dfg(float r,float v){vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(k.x*k.x,exp2(-9.28*v))*k.x+k.y;return vec2(-1.04,1.04)*a+k.zw;}`;
// what the shadow map says about the window, read back out of three's own direct light
const VIS='vec3 dl=directionalLights[0].direction;float nl=max(dot(normal,dl),0.),vs=nl>.02?clamp(reflectedLight.directDiffuse.g/(RECIPROCAL_PI*diffuseColor.g*nl*directionalLights[0].color.g+1e-5),0.,1.):1.;';
const filmOut=(s,x)=>{s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','#include <tonemapping_fragment>\ngl_FragColor.rgb='+x+';')};
// slope map, true to the size of the thing: N minus the slope along the surface
const SLOPE=`vec3 slope(vec3 N,vec2 uv,vec2 h){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 s=dFdx(uv),t=dFdy(uv);vec3 A=cross(b,N),B=cross(N,a);float d=dot(a,A);if(abs(d)<1e-12)return N;vec3 gu=(A*s.x+B*t.x)/d,gv=(A*s.y+B*t.y)/d;return normalize(N-(gu*h.x+gv*h.y));}`;
const crustU=()=>({at:{value:X.at},cv:{value:X.cv},tc:{value:X.skin},tl:X.li,we:X.we,LM:{value:X.LM},warm:{value:0},mv:{value:0},y0:{value:0},bake:{value:1},heap:{value:0},wm:{value:0},wipe:{value:0},line:{value:new T.Vector4(1,0,0,0)},lr:{value:new T.Vector2(0,0)},
  td:{value:null},wd:{value:0},um:{value:0},calm:{value:0},xb:{value:9},Mr:{value:new T.Matrix3()},sh:{value:null},so:{value:new V3()}});
const POSE=`attribute vec3 p2,n2,rest;attribute float al;uniform float wm,wipe;float pw(){if(wipe<.5)return wm;float D=(wm-(uv.x*2.32-1.16))*13.7;return smoothstep(-.05,.4,D)*(.10+.90*(1.-exp(-max(D,0.)/1.9)));}
vec3 place(inout vec3 n){float k=pw();n=normalize(mix(n,n2,k)+1e-5);return mix(position,p2,k);}
`; // wipe 1: the cut opens behind the blade, see push() in dough.py
// the crust of the loaf and the dough it was: both have their light from Cycles. Dough at one of its stops shows the picture made there; on the way between two stops the same window light is worked out here
const crustM=(uni,o={})=>{const m=mat({roughness:.6,shadowSide:T.DoubleSide,...o},{key:'crust',uni,vpars:'attribute float gr;attribute vec3 nr;uniform mat3 Mr;uniform float um;'+POSE,vary:'varying float vG,vA,vH;varying vec3 vR0,vR1,vN,vM;',vert:'transformed=tP;vO=rest;vG=gr;vA=al;vH=modelMatrix[1][1];vec3 nS=normalize(nr+vec3(0.,-1.6,0.)*min(um,1.));vN=Mr*nS;vM=um>.5?mat3(modelMatrix)*nS:vR1;',
  pars:FILM+LIT+SLOPE+`uniform sampler2D at,tc,tl,td,sh;uniform samplerCube we;uniform float LM,warm,bake,heap,mv,wd,um,xb,calm;uniform vec4 line;uniform vec2 lr;uniform vec3 so;float cR,cK,cT;vec3 cL;const vec3 GR=vec3(.42,.46,.50);`,
  color:`vec3 c=max(texture2D(tc,vS).rgb,.002);cR=texture2D(at,vS*.5+.5).r;cT=smoothstep(0.,1.,smoothstep(0.,1.,bake)*1.7-.7*smoothstep(.02,.45,c.g)); // what ends dark browns first
   // the line the knife has drawn so far
   cK=0.;if(line.w>0.){float q=dot(vO.xz,line.xy)-line.z,e=dot(vO.xz,vec2(-line.y,line.x)),w=.085*line.w+(ns3(vO*34.)-.5)*.03;cK=(1.-smoothstep(w,w+.03+fwidth(q),abs(q)))*step(lr.x,e)*step(e,lr.y);c=mix(c,vec3(.80,.655,.44)*smoothstep(.0,.07,abs(q)),cK);}
   if(heap>0.)diffuseColor.a=mix(1.,smoothstep(0.,.3,vA),smoothstep(.35,.8,heap));diffuseColor.rgb=c;`,
  normal:`if(bake>0.){vec2 u=vS*.5;vec2 h=vec2(texture2D(at,u).r,texture2D(at,u+vec2(.5,0.)).r)-.5;normal=slope(normal,vS,clamp(h,-.16,.16)*2.*1.4*16.*2.32*bake);}`,
  rough:'roughnessFactor=cR;',light:`cL=vec3(0.);
   #ifdef ENVMAP_TYPE_PMREM
   if(bake>0.){vec3 V=normalize(vViewPosition),r=transformDirectionByInverseViewMatrix(normalize(mix(reflect(-V,normal),normal,pow4(cR))),viewMatrix),e1=lit(normalize(vR1),1.,1.,GR),L=texture2D(tl,vS).rgb*LM*vec3(1.02,1.02,1.09)*clamp(e1/lit(normalize(vR0),1.,1.,GR),.25,2.);
    if(mv>0.){${VIS}float h=mv*(1.-smoothstep(.2,.75,vH)),s=length(vS-.5)*2.32,q=dot(normalize(vNormal),dl); // a piece that has been moved: its light follows the way it lies now. h: the heel, laid over; its underside has no table under it any more and gets warm light back from the slices and the table
     L=mix(L,e1*.75+h*vec3(.21,.13,.07)*(1.-smoothstep(-.1,.45,q)),mix(mv*smoothstep(.94,1.02,s),smoothstep(.66,.94,s),h));L*=mix(1.,.45+.55*mix(vs,1.,h*(1.-smoothstep(.15,.4,q))),mv);}
    L*=mix(vec3(1.),vec3(1.12,.92,.68),warm);vec2 k=dfg(cR,clamp(dot(normal,V),0.,1.));
    cL=diffuseColor.rgb*L;cL+=min(textureLod(we,normalize(r*104.+vWp-vec3(0.,4.,0.)),roughnessToMip(cR)).rgb*(.0336*k.x+k.y)*mix(.15,1.,smoothstep(.05,.7,L.g)),.08+cL*.8);}
   if(bake<1.){${VIS}float w=wd,s=length(vS-.5)*2.32,ins=um>.5?1.-smoothstep(.95,.985,s):0.,r3=s>1.?clamp((1.14-s)/.14,0.,1.):min(1.+(1.-s)*1.4,1.14);w*=(1.-ins)*(um>.5?1.-smoothstep(.78,.94,r3)*clamp(2.-um,0.,1.):1.); // out of the basket its side has no shadow of the rim
    vec3 n1=normalize(vR1),D=vec3(0.);
    if(w<1.){vec3 n=normalize(n1+(vec3(ns3(vO*1.3),ns3(vO*1.3+7.),ns3(vO*1.3+3.))-.5)*.16);float ao=mix(.50+.50*smoothstep(-1.,3.,vWp.y),1.,.5+.5*n.y)*(1.-ins*max(um-1.,0.)*.8);
     D=mix(vec3(.835,.74,.585),vec3(.885,.85,.78),max(heap,.45*smoothstep(.48,.72,fb3(vO*.45+7.))))*(.95+.10*ns3(vO*.9))*lit(n,mix(.25+.75*vs,1.,calm),ao,GR);}
    if(w>0.){vec2 t=vS;if(um>.5){vec2 q=(vS-.5)*2.32;t=.5+r3*vec2(q.x,-q.y)/(s*2.32);}
     vec3 td_=texture2D(td,t).rgb;
     if(xb<5.){vec2 q=vS*2.32-1.16;float e=clamp(1.-pow2((q.x-.01)/.63),0.,1.),wi=.31*pow(e,.62)*(1.+.09*sin(q.x*13.+1.)+.05*sin(q.x*31.))+.004,d=q.y-(.015-.17*q.x*q.x+.012*sin(q.x*9.)); // behind the blade the inside of the cut comes to light
      if(q.x>.14&&d>0.&&d<wi)td_=mix(td_,texture2D(sh,vec2(641.+clamp((q.x-.05)/.62,0.,1.)*254.,257.+d/wi*126.)/vec2(896.,448.)).rgb,smoothstep(.14,.20,q.x)*(1.-smoothstep(-.02,.03,q.x-xb)));}
     D=mix(D,td_*1.5*clamp(lit(normalize(vM),1.,1.,GR)/lit(normalize(vN),1.,1.,GR),.25,2.2),w);}
    if(so.z>0.){vec2 t=clamp(vS-so.xy,.01,.99);D*=mix(1.,texture2D(sh,vec2(384.+t.x*256.,t.y*256.)/vec2(896.,448.)).r,so.z);} // the shadow of the blade
    cL=bake>0.?D*pow(max(cL,.0005)/max(D,.0005),vec3(cT)):D;}
   #endif
   `});
  const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('void main() {','uniform float y0;void main() {').replace('#include <beginnormal_vertex>','vec3 objectNormal=normal,tP=place(objectNormal);{vR0=vec3(objectNormal.x*cos(y0)+objectNormal.z*sin(y0),objectNormal.y,objectNormal.z*cos(y0)-objectNormal.x*sin(y0));vR1=mat3(modelMatrix)*objectNormal;}');filmOut(s,'film(cL)')};return m};
const poseDepth=uni=>{const m=new T.MeshDepthMaterial({side:T.DoubleSide});m.onBeforeCompile=s=>{for(const k of['wm','wipe','heap'])s.uniforms[k]=uni[k];s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vE;'+POSE).replace('#include <begin_vertex>','vec3 nQ=normal,transformed=place(nQ);vE=al;');s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vE;uniform float heap;void main() {if(heap>.4&&vE<.5)discard;')};return m};
// things that carry the Cycles picture of themselves. When they turn, the light on them follows
const picM=(m,{vp='',vm='',fp='',fm='',uni={},...o}={})=>new T.ShaderMaterial({side:T.DoubleSide,...o,uniforms:{m,Mr:{value:new T.Matrix3()},...uni},vertexShader:`varying vec2 v,b;varying vec3 n0,n1;uniform mat3 Mr;${vp}void main(){v=uv;b=position.xy;vec3 p=position;n0=Mr*normal;n1=mat3(modelMatrix)*normal;${vm}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:FILM+LIT+`varying vec2 v,b;varying vec3 n0,n1;uniform sampler2D m;${fp}void main(){vec2 u=v;float a=1.;${fm}vec3 c=texture2D(m,u).rgb*1.5*clamp(lit(normalize(n1),1.,1.,vec3(.42,.46,.50))/lit(normalize(n0),1.,1.,vec3(.42,.46,.50)),.25,2.2)*k;gl_FragColor=vec4(srgb(film(c)),a);}`});
const net=(P,N,U,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g};
// crumb: the holes are really there. The cut face is a flat sheet, the view goes on through a block of cells until it meets bread
const CRUMB=`precision highp sampler3D;uniform sampler3D cv;uniform sampler2D ed;uniform vec4 eb;uniform vec3 cn;uniform vec2 ea;float edge(vec3 p){vec2 e=vec2(dot(p.xz,ea),p.y);return (texture(ed,(e-eb.xy)/eb.zw).r-.2)*2.5;}
float cE;float cr(vec3 p){float a=(texture(cv,p*vec3(1.,1.18,1.)/9.6+vec3(.13,.37,.21)).r-.5)*.2*9.6;vec3 q=mat3(.8,.36,-.48,0.,.8,.6,.6,-.48,.64)*p;float b=(texture(cv,q/2.7).r-.5)*.2*2.7;float k=1.-smoothstep(.15,1.3,cE);return min(a+k*.55+.02,b+.002+k*.05+.12*smoothstep(.17,.0,a));}
vec3 crg(vec3 p){const vec2 e=vec2(.055,-.055);return e.xyy*cr(p+e.xyy)+e.yyx*cr(p+e.yyx)+e.yxy*cr(p+e.yxy)+e.xxx*cr(p+e.xxx);}
vec3 cN,cL;float cA,cS,cG,cT;uniform samplerCube we;`;
const crumbM=uni=>{const m=mat({roughness:.7,side:T.DoubleSide},{key:'crumb',uni,vary:"varying vec3 vR,vL;varying mat3 mM;",vpars:"uniform vec3 sunD;",vert:'mat3 im=transpose(mat3(modelMatrix));vR=position-im*(cameraPosition-modelMatrix[3].xyz);vL=im*sunD;mM=mat3(modelMatrix);',pars:FILM+LIT+CRUMB,
  color:`vec3 p=vO,r=normalize(vR),L=normalize(vL),fn=cn;cE=edge(p);float e=cE+(ns3(p*7.)-.5)*.10;float d=cr(p),t=0.;float open=0.;
   if(d<0.&&e>.16){open=1.;float t0=0.,d0=d;for(int i=0;i<${LITE?18:28};i++){t0=t;d0=d;t+=max(-d*1.35,.03);d=cr(p+r*t);if(d>-.004||t>4.)break;}if(d>0.)t=mix(t0,t,d0/(d0-d));p+=r*t;} // long steps; where one ends inside the bread, the wall lies between the last two points
   vec3 g=crg(p);float gn=length(g);g=gn>1e-5?g/gn:-fn;float dn=max(0.,dot(vO-p,fn));
   float lip=smoothstep(.10,.0,d);cN=normalize(fn-g*lip*.9+(vec3(ns3(p*16.),ns3(p*16.+9.),ns3(p*16.+31.))-.5)*.34);if(open>.5)cN=-g;
   // sun inside the holes
   float sh=1.;if(open>.5&&dn>.01){float x=min(dn/max(dot(L,fn),.15),4.);for(int i=0;i<${LITE?5:8};i++){float k=x*(float(i)+.6)/${LITE?5:8}.;sh=min(sh,smoothstep(-.5,1.,-cr(p+cN*.03+L*k)/(.42*k+.03)));}} // evenly spread up to where the ray leaves the hole, so no edges show
   float th=cr(p-cN*.16);float thin=1.-smoothstep(-.03,.12,th);
   cS=sh;cA=open>.5?1./(1.+dn*1.25):mix(.82,1.,smoothstep(0.,.05,d));cG=open>.5?.27:.78;cT=thin;
   float mi=texture(cv,p/.93).r;vec3 c=mix(vec3(.70,.53,.305),vec3(.82,.65,.41),smoothstep(.30,.62,mi));if(open<.5){cN=normalize(cN+(vec3(texture(cv,(p+vec3(.02,0.,0.))/.93).r,texture(cv,(p+vec3(0.,.02,0.))/.93).r,texture(cv,(p+vec3(0.,0.,.02))/.93).r)-mi)*-3.2);cA*=mix(.80,1.,smoothstep(.28,.55,mi));}c=mix(c,c*c*1.2,(1.-cA)*.45);
   float e2=e*(.8+.5*(ns3(vO*3.)-.5));vec3 cc=mix(mix(mix(vec3(.055,.020,.009),vec3(.16,.06,.02),smoothstep(.0,.07,e2)),vec3(.40,.20,.07),smoothstep(.05,.14,e2)),vec3(.62,.42,.20),smoothstep(.11,.28,e2));c=mix(cc,c,smoothstep(.2,.62,e2));cG=mix(.6,cG,smoothstep(.05,.3,e2)); // the crust line
   diffuseColor.rgb=c;`,
  normal:'normal=normalize((viewMatrix*vec4(mM*cN,0.)).xyz);',rough:'roughnessFactor=cG;',
  light:`cL=vec3(0.);
   #ifdef ENVMAP_TYPE_PMREM
   {${VIS}vec3 n=normalize(mM*cN),V=normalize(vViewPosition),r=transformDirectionByInverseViewMatrix(normalize(mix(reflect(-V,normal),normal,pow4(cG))),viewMatrix);vec2 k=dfg(cG,clamp(dot(normal,V),.25,1.));float W=vs*smoothstep(-.36,.36,dot(normalize(vNormal),dl));vec3 s3=pow(vec3(cS),vec3(.85,1.,1.15))*W; // red light goes furthest into the crumb
    cL=diffuseColor.rgb*(lit(n,1.,0.,vec3(0.))*s3*mix(.66,.79,cA)+lit(n,0.,1.,vec3(1.02,1.,.95))*pow(vec3(cA),vec3(.95,1.08,1.2))+cT*vec3(.26,.15,.07)*W)+textureLod(we,normalize(r*104.+vWp-vec3(0.,4.,0.)),roughnessToMip(cG)).rgb*(.04*k.x+k.y)*(cG<.4?1.6:1.)*sqrt(cA)*cS*mix(.25,1.,W);
    float q=dot(normalize(vNormal),dl); // warm light back from the bright half opposite and from the table, as much as the window leaves out; what the window lights well gets none
    cL+=diffuseColor.rgb*vec3(.294,.156,.086)*pow(vec3(cA),vec3(.6,.85,1.15))*(.72+.4*dot(n,normalize(mM*cn+vec3(0.,-.55,0.))))*mix(1.12,.9,smoothstep(0.,13.,vWp.y))*(1.-smoothstep(.1,.48,q)*smoothstep(0.,.8,vs));}
   #endif
   `}),f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);filmOut(s,'film(cL)')};return m};

// ---- cutting: the triangles are really split, the two parts share one set of vertices
const EXTRA=9000,NA=[['position',3],['normal',3],['rest',3],['uv',2],['gr',1]];
function body(L){const cap=L.n+EXTRA,D={n:L.n,I:L.I,a:{}};for(const[k,s,src]of[['position',3,L.B],['normal',3,L.Bn],['rest',3,L.B],['uv',2,L.uv],['gr',1,L.gr]]){const f=new Float32Array(cap*s);f.set(src);D.a[k]=new T.BufferAttribute(f,s)}return D}
function split(D,I,n,d,keep){const P=D.a.position.array,E=new Map,seg=[],out=[[],[]];if(!keep)D.n=D.base;const f=new Float32Array(D.n);for(let i=0;i<D.n;i++)f[i]=P[i*3]*n.x+P[i*3+1]*n.y+P[i*3+2]*n.z-d||1e-6;
  const at=(a,b)=>{const k=a<b?a*1e6+b:b*1e6+a;let e=E.get(k);if(e===undefined){e=D.n++;const t=f[a]/(f[a]-f[b]);for(const[m,s]of NA){const A=D.a[m].array;for(let c=0;c<s;c++)A[e*s+c]=A[a*s+c]+(A[b*s+c]-A[a*s+c])*t}E.set(k,e)}return e};
  const A=new Uint32Array(I.length+12000),B=new Uint32Array(I.length+12000);let x=0,y=0;const lim=D.a.position.count-4;
  for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2],u=f[a]>0,v=f[b]>0,w=f[c]>0;if(u==v&&v==w||D.n>lim){if(u){A[x++]=a;A[x++]=b;A[x++]=c}else{B[y++]=a;B[y++]=b;B[y++]=c}continue}
    let p,q2,r;if(u!=v&&u!=w){p=a;q2=b;r=c}else if(v!=u&&v!=w){p=b;q2=c;r=a}else{p=c;q2=a;r=b}const e=at(p,q2),g=at(p,r),one=f[p]>0;if(one){A[x++]=p;A[x++]=e;A[x++]=g;B[y++]=e;B[y++]=q2;B[y++]=r;B[y++]=e;B[y++]=r;B[y++]=g;seg.push(e,g)}else{B[y++]=p;B[y++]=e;B[y++]=g;A[x++]=e;A[x++]=q2;A[x++]=r;A[x++]=e;A[x++]=r;A[x++]=g;seg.push(g,e)}}
  return{I:[A.slice(0,x),B.slice(0,y)],seg}}
function outline(D,seg,n){const nx=new Map;for(let i=0;i<seg.length;i+=2)nx.set(seg[i],seg[i+1]);const P=D.a.position.array;let best=[],ba=0;const seen=new Set;for(const s of nx.keys()){if(seen.has(s))continue;const L=[];let k=s;while(k!==undefined&&!seen.has(k)){seen.add(k);L.push(k);k=nx.get(k)}const Q=L.map(i=>new T.Vector2(-P[i*3]*n.z+P[i*3+2]*n.x,P[i*3+1]));const a=abs(T.ShapeUtils.area(Q));if(a>ba){ba=a;best=Q}}return best}
const sun=[-9,7.76,1.69],sunD={value:new V3(...sun).normalize()};
function face(Q,n,d){ // flat sheet for the cut and a small picture of how far each point is from the crust
  const lo=new T.Vector2(1e9,1e9),hi=new T.Vector2(-1e9,-1e9);Q.forEach(p=>{lo.min(p);hi.max(p)});lo.subScalar(.5);hi.addScalar(.5);const W=LITE?64:112,H=LITE?48:80,B=new Uint8Array(W*H),st=max(1,floor(Q.length/(LITE?90:220))),C=Q.filter((_,i)=>i%st==0),sx=(hi.x-lo.x)/W,sy=(hi.y-lo.y)/H;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=lo.x+(i+.5)*sx,y=lo.y+(j+.5)*sy;let m=1e9,s=-1;for(let k=0,l=C.length-1;k<C.length;l=k++){const a=C[k],b=C[l],ex=b.x-a.x,ey=b.y-a.y,wx=x-a.x,wy=y-a.y,t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey||1)),u=wx-ex*t,v=wy-ey*t;m=min(m,u*u+v*v);if((a.y>y)!=(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)s=-s}B[j*W+i]=cl((sqrt(m)*s/2.5+.2)*255,0,255)}
  const t=new T.DataTexture(B,W,H,T.RedFormat);t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;
  const F=T.ShapeUtils.triangulateShape(Q,[]),P=new Float32Array(Q.length*3);Q.forEach((p,i)=>{P[i*3]=n.x*d-n.z*p.x;P[i*3+1]=p.y;P[i*3+2]=n.z*d+n.x*p.x});
  return[1,-1].map(s=>{const g=new T.BufferGeometry(),N=new Float32Array(P.length);for(let i=0;i<Q.length;i++){N[i*3]=-n.x*s;N[i*3+2]=-n.z*s}g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(Q.length*2),2));g.setIndex(F.flat());
    return{g,u:{cv:{value:X.cv},ed:{value:t},eb:{value:new T.Vector4(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y)},ea:{value:new T.Vector2(-n.z,n.x)},cn:{value:new V3(-n.x*s,0,-n.z*s)},sunD,we:X.we}}})}
const partGeo=(D,I)=>{const g=new T.BufferGeometry();for(const k in D.a)g.setAttribute(k,D.a[k]);g.setIndex(new T.BufferAttribute(I,1));g.boundingSphere=new T.Sphere(new V3(0,4,0),20);return g};


// ---- the shapes the one lump of dough goes through. Same points every time, so it can flow from one into the next:
// loaf, heap, rough dough, three steps of the far side coming over, folded, in the basket, turned out, cut
const shapes=(L,d)=>{const Q=d.lay0,W=56,cx=-1.5,at=v=>cl(v/36+.5)*(W-1.01);let H=new Float32Array(W*W),C=new Float32Array(W*W),R=new Float32Array(96);
  // the rough dough: outline and height of the flat dough, its points spread evenly, so the well in the flour closes where it is
  for(let i=0;i<L.n;i++){const x=Q[i*3],z=Q[i*3+2],a=((Math.atan2(z,x-cx)/TAU+1)*96|0)%96,k=Math.round(at(z))*W+Math.round(at(x));R[a]=max(R[a],hypot(x-cx,z));if(hypot(L.X[i],L.Y[i])<1){H[k]+=Q[i*3+1];C[k]++}}
  const blur=A=>{for(let t=0;t<6;t++)A=A.map((v,k)=>(v*2+(A[k-1]||0)+(A[k+1]||0)+(A[k-W]||0)+(A[k+W]||0))/6);return A};H=blur(H);C=blur(C);H=H.map((v,k)=>v/(C[k]+1e-6));for(let t=0;t<4;t++)R=R.map((v,i)=>(v*2+R[(i+1)%96]+R[(i+95)%96])/4);
  const top=(x,z)=>{const a=at(x),b=at(z),i=a|0,j=b|0,u=a-i,v=b-j,k=j*W+i;return lerp(lerp(H[k],H[k+1],u),lerp(H[k+W],H[k+W+1],u),v)};
  const P=new Float32Array(L.n*3);for(let i=0;i<L.n;i++){const s=hypot(L.X[i],L.Y[i]),c=L.X[i]/(s||1),e=L.Y[i]/(s||1),a=(Math.atan2(e,c)/TAU+1)%1*96,j=a|0,r=lerp(R[j%96],R[(j+1)%96],a-j)*(s<1?1-(1-s)**1.5:max(0,1-(s-1)/(L.S1-1))),x=cx+c*r,z=e*r,y=s<1?top(x,z)*sqrt(1-min(1,s)**9):0,f=fbm(x*.21,y*.21,z*.21,2),b=noise(x*.40+4,y*.40,z*.40),g=noise(x*.95,y*.95+3,z*.95),k=ss(.02,1.6,y);P[i*3]=x*.94*(1+.12*f);P[i*3+1]=max(0,y*1.03+k*(.8*f+.55*b+.06*g));P[i*3+2]=z*.95*(1+.12*f)}
  return[L.B,d.heap,P,d.lay0,d.lay1,d.lay2,d.fold,d.dome,d.shut,d.open]};
// the inside wall of the basket: distance along it -> how far out, how high
const wall=q=>{if(q<3.2)return[q,0];const a=(q-3.2)/3.2;if(a<1.2)return[3.2+3.2*sin(a),3.2*(1-cos(a))];const r=q-7.04;return[6.182+r*.362,2.04+r*.932]};
const tubeAt=(f,t,w,e=1e-3)=>{const a=f(t-e),b=f(t+e),p=f(t),d=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=new V3().crossVectors(d,new V3(0,1,0)).normalize(),v=new V3().crossVectors(u,d);return(c,s)=>{const n=[u.x*c+v.x*s,u.y*c+v.y*s,u.z*c+v.z*s];return[p.map((q,i)=>q+n[i]*w),n]}};
// one long cane goes round ten times, as in dough5.py
const ring=t=>{const[r,h]=wall((.6+9.82*t)*1.22),f=(t*10+.62)%1,s=f*(14.4+TAU*r),q=PI*r,e=1-ss(.982,1,t),y=h+.6+.012*sin(t*126)-1.12*(1-e)**1.3;let x,z;if(s<q/2){x=3.6+r*cos(s/r);z=r*sin(s/r)}else if(s<q/2+7.2){x=3.6-s+q/2;z=r}else if(s<q*1.5+7.2){const a=PI/2+(s-q/2-7.2)/r;x=-3.6+r*cos(a);z=r*sin(a)}else if(s<q*1.5+14.4){x=-3.6+s-q*1.5-7.2;z=-r}else{const a=-PI/2+(s-q*1.5-14.4)/r;x=3.6+r*cos(a);z=r*sin(a)}return[x,y,z]};
function basket(m){const K=LITE?84:150,J=LITE?10:16,h=60,P=[],N=[],U=[],I=[];
  for(let r=0;r<11;r++){const f0=r?0:.62,f1=r<10?1:.62,c=Math.ceil(K*(f1-f0)),o=P.length/3;for(let i=0;i<=c;i++){const f=lerp(f0,f1,i/c),t=cl((r+f-.62)/10),at=tubeAt(ring,t,.60*(1+.03*sin(t*81+1))*(.55+.45*(1-ss(.982,1,t))),2e-4);for(let j=0;j<=J;j++){const a=j/J*TAU,[p,n]=at(cos(a),sin(a));P.push(...p);N.push(...n);U.push(cl(f,.0005,.9995),(r+cl(j/J,.5/h,1-.5/h))/11);if(i&&j){const k=o+i*(J+1)+j;I.push(k-J-2,k-J-1,k-1,k-J-1,k,k-1)}}}}
  return new T.Mesh(net(P,N,U,I),picM(m,{fm:'float k=1.;'}))}
const AT=(x,y,w,h)=>(u,v)=>[(x+1+cl(u)*(w-2))/896,(y+1+cl(v)*(h-2))/448]; // places in the small picture with water, jet and blade
function lame(m){ // baker's razor: a thin blade bent on a flat steel stick with a wooden handle, as blade() in dough5.py
  const g=new T.Group(),bn=u=>.34*(1-((u-2.1)/2.1)**2),part=(nu,nv,f,uv,o)=>{const P=[],N=[],U=[],I=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const[p,n]=f(i/nu,j/nv);P.push(...p);N.push(...n);U.push(...uv(i/nu,j/nv));if(i&&j){const k=i*(nv+1)+j;I.push(k-nv-2,k-nv-1,k-1,k-nv-1,k,k-1)}}const e=new T.Mesh(net(P,N,U,I),picM(m,o));e.castShadow=false;g.add(e);return e};
  part(24,4,(a,b)=>[[a*4.2,(b-.5)*2.1,bn(a*4.2)],[0,0,1]],AT(640,0,256,128),{fm:'float k=1.,h=min(length(vec2(abs(b.x-2.1)-1.15,b.y))-.22,max(abs(b.y)-.13,abs(b.x-2.1)-1.55));h=min(h,length(vec2(b.x-2.1,b.y))-.30);h=min(h,max(min(b.x-.16,4.04-b.x),.62-abs(b.y)));a=clamp(h/fwidth(h)+.5,0.,1.);if(a<.02)discard;',transparent:true});
  part(40,4,(a,b)=>{const l=.35+a*6.05,c=[[-.17,-.03],[.17,-.03],[.17,.03],[-.17,.03],[-.17,-.03]][Math.round(b*4)];return[[l,c[0],(l<4.2?bn(l):0)+c[1]+(l>.95&&l<3.25?.045:-.045)],[0,0,1]]},AT(640,192,256,64),{fm:'float k=1.;'});
  part(40,20,(a,b)=>{const t=b*TAU,r=.66*(a<.018?sqrt(max(0,1-((a-.018)/.018)**2)):1-.16*exp(-(((a-.10)/.05)**2))+.05*sin(a*5));return[[5+a*13,-r*cos(t),r*sin(t)],[0,-cos(t),sin(t)]]},AT(640,128,256,64),{fm:'float k=1.;'});return g}
const time={value:0};
function water(m){ // the pool in the heap and the jet that falls into it
  const g=new T.Group(),po={value:0},up={value:0},ran={value:new T.Vector2(-9,-9)},uv=AT(0,0,384,384),pg=new T.PlaneGeometry(9.5,9.5,2,2).rotateX(-PI/2),q=pg.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,...uv(q.getX(i),1-q.getY(i)));
  const pool=new T.Mesh(pg,picM(m,{uni:{T:time,po},vp:'varying vec2 w;',vm:'w=position.xz;',fp:'uniform float T,po;varying vec2 w;',fm:`vec2 q=w-vec2(1.,-.1);float d=length(q)+1e-3,A=po*exp(-d*.62)*smoothstep(.2,.7,d);vec2 g=q/d*(cos(d*8.7-T*8.)+.6*cos(d*5.1-T*5.6+1.))*A;u+=g*vec2(.0045,.009);float k=1.+dot(g,vec2(-.20,.06))+.35*pow(max(0.,dot(g,vec2(-.62,.30))),3.);`}));g.add(pool);pool.castShadow=false;
  const J=t=>[14.2-13.2*t,14.6-1*t-11.9*t*t*(t<0?-.35:1),-1.2+1.1*t],nt=LITE?70:120,na=LITE?10:14,P=[],N=[],U=[],I=[],S=[],ju=AT(0,384,512,32);for(let i=0;i<=nt;i++){const t=lerp(-.6,1.03,i/nt),at=tubeAt(J,t,.27-.09*max(0,t));for(let j=0;j<=na;j++){const a=j/na*TAU,[p,n]=at(cos(a),sin(a));P.push(...p);N.push(...n);U.push(...ju(t/1.02,j/na));S.push(t,a);if(i&&j){const k=i*(na+1)+j;I.push(k-na-2,k-na-1,k-1,k-na-1,k,k-1)}}}
  const jg=net(P,N,U,I);jg.setAttribute('ta',new T.Float32BufferAttribute(S,2));const jet=new T.Mesh(jg,picM(m,{uni:{T:time,ran,up},vp:'attribute vec2 ta;varying vec2 w;uniform float T,up;uniform vec2 ran;',vm:`w=ta;float r=.27-.09*max(0.,ta.x),e=smoothstep(0.,.10,ta.x-ran.x)*smoothstep(0.,.10,ran.y-ta.x);p+=normal*r*(sqrt(e)-1.+.10*sin(ta.x*21.-T*12.+ta.y)*smoothstep(0.,.3,ta.x));p.z+=.05*sin(ta.x*7.-T*4.)*ta.x;p.x-=up*(1.-ta.x);`,
    fp:'uniform float T;varying vec2 w;',fm:'float k=1.+.10*sin(w.y*2.+w.x*17.-T*13.)+.07*sin(w.y*5.-w.x*41.-T*21.);'}));jet.castShadow=false;jet.frustumCulled=false;g.add(jet);
  let was=0;return{g,up,set(lv,on,a){pool.position.y=lv;pool.visible=lv>.35;po.value=a;if(on)was=1;if(a<.002)was=0;jet.visible=a>.002;on||!was?ran.value.set(-.8,-.75+a*1.95):ran.value.set(1.15-a*1.9,1.2)},mats:[pool,jet]}}
function flakes(p){const N=LITE?26:46,r=rng(3),g=new T.IcosahedronGeometry(1,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const k=1+.5*noise(a.getX(i)*2.1,a.getY(i)*2.1,a.getZ(i)*2.1);a.setXYZ(i,a.getX(i)*k,a.getY(i)*k*.42,a.getZ(i)*k*.8)}g.computeVertexNormals();const e=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.8}),N),c=new T.Color(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),v=new V3(),s=new V3(),L=Array.from({length:N},(_,i)=>{const k=r();c.setRGB(...(k<.45?[.24,.075,.022]:k<.7?[.47,.2,.06]:[.80,.67,.45]));e.setColorAt(i,c);return{p:[0,-9,0],v:[0,0,0],a:[r()*6,r()*6,r()*6],w:[0,0,0],k:.05+.13*r()**2,on:0}});e.castShadow=true;e.receiveShadow=true;e.frustumCulled=false;p.add(e);
  const put=()=>{L.forEach((f,i)=>{E.set(...f.a);Q.setFromEuler(E);v.set(...f.p);s.setScalar(f.on?f.k:.0001);e.setMatrixAt(i,M.compose(v,Q,s))});e.instanceMatrix.needsUpdate=true};put();
  return{go(n,d,half){L.forEach((f,i)=>{const u=(r()-.5)*2*half,x=n.x*d-n.z*u,z=n.z*d+n.x*u,o=r()<.5?-1:1;f.p=[x,2+r()*5,z];f.v=[n.x*o*(2+r()*13)+(r()-.5)*5,r()*9,n.z*o*(2+r()*13)+(r()-.5)*5+3];f.w=[r()*20-10,r()*20-10,r()*20-10];f.on=1})},clear(){L.forEach(f=>f.on=0);put()},hide(){if(L[0].on||L[1].on){L.forEach(f=>f.on=0);put()}},
    step(dt){let mv=0;for(const f of L){if(!f.on||f.on>1)continue;f.v[1]-=120*dt;for(let c=0;c<3;c++){f.p[c]+=f.v[c]*dt;f.a[c]+=f.w[c]*dt}if(f.p[1]<f.k*.4){f.p[1]=f.k*.4;if(abs(f.v[1])<9){f.on=2;f.a[0]=f.a[2]=0}f.v[1]*=-.28;for(const c of[0,2])f.v[c]*=.5;f.w=f.w.map(q=>q*.5)}mv=1}if(mv)put();return mv}}}

const HTML=document.documentElement,STILL=/[?&]still/.test(location.search); // ?still is for src/stills.py
// a computer that draws WebGL without a graphics card is far too slow for this: it gets the pictures
const soft=()=>{const c=document.createElement('canvas').getContext('webgl2');if(!c)return 1;const e=c.getExtension('WEBGL_debug_renderer_info'),n=e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):'';c.getExtension('WEBGL_lose_context')?.loseContext();return/swiftshader|llvmpipe|softpipe|basic render|software/i.test(n)};
if(RM||soft())HTML.classList.add('no3d');else boot(async()=>{
  const ro={format:T.RedFormat,anisotropy:LITE?4:8},lo={colorSpace:T.SRGBColorSpace,anisotropy:ro.anisotropy};
  // the light Cycles baked for the turn the loaf has on a wide or a tall screen: on the crust, on the table, on the crumbs
  // crumbs and grains with the light Cycles gave them
  const grit=async f=>{const b=await new Response((await fetch(f)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=b.byteLength/9,P=new Int16Array(b,0,n*3),C=new Uint8Array(b,n*6),a=new Float32Array(n*3),c=new Float32Array(n*3),I=[],g=new T.BufferGeometry();for(let i=0;i<n;i++)for(let j=0;j<3;j++){a[i*3+j]=P[j*n+i]/1e3;c[i*3+j]=(C[j*n+i]/255+.055)**2.4/1.1371}
    for(let k=0;k<n;k+=48)for(let i=0;i<40;i++){const a=k+i,b=k+(i&~7)+(i+1&7);I.push(a,b,b+8,a,b+8,a+8)}g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(I);return g};
  const lit=async p=>{const v=p?'m':'d',[li,tb,g]=await Promise.all([...['light-','table-'].map((n,i)=>img(n+v+'.avif',i?{colorSpace:T.SRGBColorSpace}:lo).catch(()=>img(n+v+'.webp',i?{colorSpace:T.SRGBColorSpace}:lo))),grit(`m/crumbs-${v}.bin`)]);return{p,li,tb,g}};
  const tall=()=>innerWidth/innerHeight<.95,[L,at,cr,light,skin,first]=await Promise.all([readLoaf(),img(LITE?'loaf-s.avif':'loaf.avif',ro).catch(()=>img('loaf-s.webp',ro)),img('crumb.avif').catch(()=>img('crumb.webp')),img('light.webp',{flipY:true}),img(LITE?'skin-s.avif':'skin.avif',lo).catch(()=>img('skin-s.webp',lo)),lit(tall())]);
  L.Bn=normals(L.B,L.I);X.at=at;X.skin=skin;X.LM=L.LM;X.li={value:first.li};X.we={value:null};
  {const c=document.createElement('canvas'),n=128;c.width=1536;c.height=1408;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(cr.image,0,0);const d=x.getImageData(0,0,1536,1408).data,V=new Uint8Array(n*n*n);for(let z=0;z<n;z++){const ox=(z%12)*n,oy=(z/12|0)*n;for(let y=0;y<n;y++)for(let i=0;i<n;i++)V[(z*n+y)*n+i]=d[((oy+y)*1536+ox+i)*4]}const t=new T.Data3DTexture(V,n,n,n);t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;X.cv=t}
  const cv=q('#c'),sec=q('.stage'),pin=q('.pin');const R=gl(cv),sc=new T.Scene();R.setClearColor(0,0);
  const sunL=studio(R,sc,{hdr:light,hk:.62,hr:.1,env:.6,sun:[sun.map(v=>v*3),4.2,'#ffeacb'],area:27,far:110,radius:3,map:LITE?1024:2048});sunD.value.set(...sun).normalize();
  {const e=new T.Scene(),w=new T.Mesh(new T.PlaneGeometry(27,27),new T.MeshBasicMaterial({color:new T.Color(10.9,10.5,9.8),side:T.DoubleSide}));w.position.set(-26.7,22,5);w.lookAt(0,0,0);e.add(w,new T.Mesh(new T.SphereGeometry(45,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.112,.137,.166),vec3(.70,.80,.89),smoothstep(.03,-.03,normalize(p).y)),1.);}'})));
    const p=new T.PMREMGenerator(R);X.we.value=p.fromScene(e,0,.1,100,{size:LITE?256:512}).texture;p.dispose()}
  // ---- the table. With the closed loaf it is the Cycles picture of the table alone, thrown back onto the plane from the camera it was made with.
  // With everything else the same window light is worked out here: every point of a small map looks up at the window and at the room through the shadow map
  const K=(k,w,b,s,h,yaw,c)=>({...c,p:[k,w,b,s,h,yaw]});
  // 1 to 4 are the cameras of the Cycles pictures (CAM in light5.py). The folded dough lies a quarter turn further, so it comes from the loaf without spinning
  const land=[K(0,0,0,0,0,-.16,{t:[0,3.6,0],a:0,e:.38,d:41,x:-.013,y:.133}),K(1,1,0,0,0,.20,{t:[0,1.5,.2],a:0,e:.62,d:35.5,x:.14,y:.06}),K(6,1,0,0,0,.55-PI/2,{t:[0,2.8,0],a:0,e:.62,d:36,x:.15,y:.062}),K(7,0,1,0,0,-.45,{t:[0,4.6,0],a:0,e:.66,d:38,x:.17,y:.08}),K(8.6,0,3,0,0,-.42,{t:[0,3,0],a:0,e:.60,d:35.5,x:.135,y:.085}),K(10,0,3,0,1,.12,{t:[0,4.6,0],a:-.12,e:.27,d:33,x:.22,y:.15}),K(10,0,3,1,0,-.28,{t:[2.5,3.6,1],a:.30,e:.44,d:57,x:.125,y:.03})];
  // on a tall screen everything long is turned towards the viewer, so it fills the height
  const port=[K(0,0,0,0,0,-1.30,{t:[0,3,0],a:0,e:.78,d:74.5,x:0,y:.006}),K(1,1,0,0,0,.20,{t:[0,1.5,.2],a:0,e:.78,d:85,x:0,y:.11}),K(6,1,0,0,0,-.12-PI/2,{t:[0,2.6,0],a:0,e:.76,d:86,x:0,y:.11}),K(7,0,1,0,0,-1.20,{t:[0,5,0],a:0,e:.72,d:90,x:0,y:.10}),K(8.6,0,3,0,0,-1.20,{t:[0,3,0],a:0,e:.76,d:86,x:0,y:.11}),K(10,0,3,0,1,-.80,{t:[0,4,0],a:-.1,e:.50,d:56,x:0,y:.14}),K(10,0,3,1,0,-1.15,{t:[2.5,3,1],a:.2,e:.66,d:76,x:0,y:.07})];
  const NR=LITE?20:40,sr=new T.WebGLRenderTarget(LITE?160:320,LITE?208:224,{depthBuffer:false}),sm=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{d:{value:null},M:{value:null},L:sunD,r:{value:new T.Vector4()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp sampler2DShadow;uniform sampler2DShadow d;uniform mat4 M;uniform vec3 L;uniform vec4 r;varying vec2 u;
     float T(vec3 p){vec3 q=(M*vec4(p,1.)).xyz;return texture(d,vec3(q.xy,q.z-.0004));}
     float see(vec3 p,vec3 D,float tol){float s=1.,h=.12;for(int j=0;j<7;j++){vec3 q=p+D*h;s=min(s,1.-(1.-T(q))*T(q+L*(h*1.15+tol)));h*=2.1;}return s;}
     void main(){vec3 p=vec3(mix(r.x,r.y,u.x),.02,mix(r.z,r.w,u.y)),a=normalize(cross(L,vec3(0.,1.,0.))),b=cross(a,L);float v=0.,w=0.;for(int i=0;i<${NR};i++){float f=(float(i)+.5)/${NR}.,k=sqrt(f),t=float(i)*2.39996;v+=see(p,normalize(L+(a*cos(t)+b*sin(t))*k*.44),.3);w+=see(p,vec3(k*cos(t),sqrt(1.-f),k*sin(t)),5.);}gl_FragColor=vec4(v/${NR}.,w/${NR}.,0.,1.);}`}),sq=new T.Mesh(new T.PlaneGeometry(2,2),sm),sc2=new T.Scene();sq.frustumCulled=false;sc2.add(sq);
  const tm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{m:{value:null},s:{value:sr.texture},nz:{value:noiseTex()},V:{value:new T.Matrix4()},ro:{value:new T.Vector2(1,0)},of:{value:new T.Vector2()},r:sm.uniforms.r,c:{value:new V3()},po:{value:1},al:{value:0},k:{value:1}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:FILM+`uniform sampler2D m,s,nz;float ns(vec2 q){return texture2D(nz,q/256.).r;}uniform mat4 V;uniform vec2 ro,of;uniform vec3 c;uniform vec4 r;uniform float k,po,al;varying vec3 w;
     void main(){vec2 e=(w.xz-r.xz)/(r.yw-r.xz),g=min(e,1.-e);vec2 v=mix(vec2(1.),texture2D(s,e).rg,smoothstep(0.,.1,min(g.x,g.y)));
     vec3 h=vec3(-80.,69.,15.)-w;float q=dot(h,h),n=69.*dot(h,vec3(.7615,-.6283,.1428)*vec3(-1.,-1.,1.))/(q*q)*1e4;vec3 A=vec3(.673,.687,.708),B=vec3(1.168,1.112,1.045)*n,P=mix(mix(vec3(1.),A+B,po),vec3(1.),smoothstep(40.,130.,length(w.xz))),o=P*(A*mix(vec3(.20,.17,.15),vec3(1.),v.y)+B*v.x)/(A+B);
     {vec2 p=w.xz;float d=smoothstep(34.,9.,length(p*vec2(.82,1.))),l=ns(p*.35+3.)*.6+ns(p*.9)*.4,a=smoothstep(.98-.55*d*smoothstep(.25,.8,l),1.02,ns(p*13.)*.6+ns(p*29.)*.4+.12)*.85+smoothstep(.55,.95,l)*d*.16;o*=mix(vec3(1.),vec3(1.26,1.14,1.),a*d);}
     vec4 z=V*vec4(ro.x*w.x-ro.y*w.z,0.,ro.y*w.x+ro.x*w.z,1.);vec2 t=vec2(.5,.5)+vec2(.5,-.5)*z.xy/z.w+of,f=min(t,1.-t);if(k>0.&&z.w>0.)o=mix(o,texture2D(m,clamp(t,0.,1.)).rgb*1.5,k*smoothstep(-.35,-.05,min(f.x,8.*(1.-t.y)-.35))*smoothstep(.10,.30,t.y));
     gl_FragColor=vec4(srgb(film(c*o))+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1.);if(al>0.)gl_FragColor=vec4(.11,.12,.13,clamp(1.15*(1.-srgb(film(c*o)).g/srgb(film(c*P)).g),0.,1.));}`}),
    near=new T.Group(),cb=new T.Mesh(first.g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide,transparent:true})),
    // the camera a Cycles picture was made with: p 1 for tall screens
    proj=({t,e,d,x,y},p)=>{const w=p?1:4/3,c=new T.PerspectiveCamera(2*Math.atan(Math.tan(13*PI/180)*w)*180/PI,p?620/780:1.8,1,900),v=new V3(...t);c.position.set(0,sin(e),cos(e)).multiplyScalar(d).add(v);c.lookAt(v);c.updateMatrixWorld();c.updateProjectionMatrix();return{V:new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),of:new T.Vector2(x*(p?1:2/3),y/w)}},
    TB=[],table=i=>{const b=TB[i];if(!b||X.tb==b)return;X.tb=b;tm.uniforms.m.value=b.m;tm.uniforms.V.value.copy(b.V);tm.uniforms.of.value.copy(b.of)},
    set=l=>{X.set=l.p;X.li.value=l.li;cb.geometry=l.g;sm.uniforms.r.value.set(...l.p?[-26,26,-42,26]:[-52,52,-46,26]);const k=(l.p?port:land)[0];u.y0.value=k.p[5];TB[0]={m:l.tb,y:k.p[5],...proj(k,l.p)}},
    look=()=>{sm.uniforms.d.value=sunL.shadow.map.depthTexture;sm.uniforms.M.value=sunL.shadow.matrix;R.setRenderTarget(sr);R.render(sc2,S.cam);R.setRenderTarget(null)};
  near.add(cb);sc.add(near);mesh(sc,new T.PlaneGeometry(1200,1200),tm,{rot:[-PI/2,0,0],cast:false}).renderOrder=-3;
  const loaf=new T.Group();sc.add(loaf);const u=crustU(),one=v=>({value:v}),cm=crustM(u,{transparent:true}),cu={...u,mv:one(0),wm:one(0),wipe:one(0),bake:one(1),ring:one(1),heap:one(0)},cp=crustM(cu),dm=poseDepth(u),D=body(L);D.base=L.n;
  // the lump that changes shape
  const mg=new T.BufferGeometry();for(const[k,s,a]of[['position',3,L.B],['normal',3,L.Bn],['p2',3,L.B],['n2',3,L.Bn],['rest',3,L.B],['uv',2,L.uv],['gr',1,L.gr]])mg.setAttribute(k,new T.BufferAttribute(a,s));mg.setIndex(new T.BufferAttribute(L.I,1));mg.boundingSphere=new T.Sphere(new V3(0,5,0),40);
  const lump=mesh(loaf,mg,cm);lump.customDepthMaterial=dm;lump.renderOrder=1;
  set(first);table(0);
  // k runs through the shapes; Z holds places and normals of each. At 8 to 9 the cut opens along its length
  let Z=null,pi=-1;const NP=[],LP=[],pose=k=>{if(!Z)k=0;const i=min(9,floor(k)),w=k-i;if(i!=pi&&Z){pi=i;const a=Z[i],b=Z[(i+1)%10];mg.setAttribute('position',a[0]);mg.setAttribute('normal',a[1]);mg.setAttribute('p2',b[0]);mg.setAttribute('n2',b[1])}
    u.wipe.value=i==8?1:0;u.wm.value=i==8?XB(w):w;u.xb.value=i<7?9:i==7?-1:i==8?XB(w):2;u.bake.value=k<1?1-ss(0,.55,k):ss(9,9.92,k);u.heap.value=ss(.3,.95,k)*(1-ss(1.3,1.95,k));u.calm.value=.6*ss(1.2,1.6,k)*(1-ss(2.6,3.2,k))};
  const XB=w=>w<.6?lerp(-.72,.17,w/.6):.17+(w-.6)/.4*1.5; // where the blade is along the cut; at .6 it stands still for the words
  // the picture on the dough and the one on the table, and how much of them shows
  const wear=(i,w,t)=>{X.pic=i&&LP[i]?i+w+t:0;u.wd.value=LP[i]?w:0;if(LP[i]&&X.lp!=LP[i]){const l=X.lp=LP[i];mg.setAttribute('nr',NP[i]);u.td.value=l.m;u.um.value=i==3?1:0;u.Mr.value.copy(l.Mr)}if(LP[i]&&t>0)table(i);return LP[i]?t:0};
  // ---- cutting by hand
  const parts=[0,1].map(()=>{const g=new T.Group();loaf.add(g);g.visible=false;return g});let cut=null;const O={v:0,want:0};
  const split2=(n,d)=>{const s=split(D,L.I,n,d),Q=outline(D,s.seg,n),F=face(Q,n,d);for(const k in D.a)D.a[k].needsUpdate=true;parts.forEach((g,i)=>{g.traverse(e=>{e.geometry?.index&&e.geometry.dispose()});g.clear();mesh(g,partGeo(D,s.I[i]),cp);mesh(g,F[i].g,crumbM(F[i].u))});return{n:n.clone(),d,I:s.I,Q}};
  const doCut=(n,d)=>{cut=split2(n,d);const yaw=loaf.rotation.y,rt=new V3(1,0,0).applyQuaternion(S.cam.quaternion).setY(0).normalize().applyAxisAngle(new V3(0,1,0),-yaw),c=new V3().copy(S.cam.position).normalize().applyAxisAngle(new V3(0,1,0),-yaw),P=D.a.position.array,v=new V3();
    cut.side=abs(n.dot(rt))>.5?1:0;
    // cut across the picture: the halves swing open on their bases like a book. Cut along it: they are laid back so both faces look up
    cut.to=[1,-1].map((s,i)=>{const f=n.clone().multiplyScalar(-s),qt=new T.Quaternion();if(cut.side){const a=Math.atan2(f.x,f.z)-Math.atan2(c.x,c.z),d=Math.atan2(sin(a),cos(a));qt.setFromAxisAngle(new V3(0,1,0),Math.sign(d)*min(abs(d),.66)-d)}else qt.setFromAxisAngle(f.clone().cross(c).normalize(),cl(f.angleTo(c)-.72,0,1.5));const pv=n.clone().multiplyScalar(d);let lo=1e9,m=1e9;const I=cut.I[i];for(let k=0;k<I.length;k+=7){const j=I[k]*3;v.set(P[j]-pv.x,P[j+1],P[j+2]-pv.z).applyQuaternion(qt);lo=min(lo,v.y);m=min(m,s*(v.x*n.x+v.z*n.z))}let p=n.clone().multiplyScalar(s*((S.port?2.2:.7)-m)).setY(-lo),u0=1e9,u1=-1e9;for(let k=0;k<I.length;k+=7){const j=I[k]*3,x=v.set(P[j]-pv.x,P[j+1],P[j+2]-pv.z).applyQuaternion(qt).add(pv).add(p).dot(rt);u0=min(u0,x);u1=max(u1,x)}return{q:qt,pv,p,u0,u1}});
    {const a=min(cut.to[0].u0,cut.to[1].u0),b=max(cut.to[0].u1,cut.to[1].u1);cut.to.forEach(t=>t.p.addScaledVector(rt,-(a+b)/2));cut.w=(b-a)/2}
    fl.go(n,d,cl((max(...cut.Q.map(p=>p.x))-min(...cut.Q.map(p=>p.x)))/2-1,2,12));O.want=1;S.kick(4)};
  const QI=new T.Quaternion(),layHalves=o=>{const on=o>.001&&cut;parts.forEach((g,i)=>{g.visible=!!on;if(!on)return;const t=cut.to[i],e=o;g.quaternion.copy(QI).slerp(t.q,e);const r=t.pv.clone().applyQuaternion(g.quaternion);g.position.copy(t.pv).sub(r).addScaledVector(t.p,e);g.position.y+=sin(cl(e)*PI)*.9})};
  const fl=flakes(loaf);
  // ---- the rest of the story is built while the visitor looks at the loaf
  // `more` fetches the pictures of the four stops for the way the screen stands
  const load=p=>{const v=p?'m':'d',get=n=>img(n+'-'+v+'.avif',lo).catch(()=>img(n+'-'+v+'.webp',lo));return Promise.all([grit(`m/grains-${v}.bin`),...['t1','t2','t3','t4','g1','g2','g3','g4','cane','parts'].map(get)])},more=async p=>{const[gr,...f]=await(X.pre?.[0]==p?X.pre[1]:load(p));X.pre=0;gb.geometry=gr;for(const t of f){t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;R.initTexture(t);t.image.close?.();await wait(16)}
    const K=p?port:land;for(let i=1;i<5;i++){const y=K[i].p[5],Mr=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(i==3?PI:0,y,0,'YXZ')));LP[i]={m:f[i-1],Mr};TB[i]={m:f[i+3],y,...proj(K[i],p)}}
    X.cane.value=f[8];X.parts.value=f[9];u.sh.value=f[9];X.lp=X.tb=null;X.more=p;stand(p);S.kick(3)};
  let wt,bk,bl,sl,slashP=[];const gb=new T.Mesh(new T.BufferGeometry(),cb.material.clone());loaf.add(gb);gb.renderOrder=3;gb.visible=false;X.cane={value:null};X.parts={value:null};
  // the blade stands in the cut as in the picture: its own directions, for a tall and for a wide screen
  const stand=p=>{if(!bl)return;const at=x=>{const q=cl((x+.66)/1.32)*38,i=min(37,q|0);return slashP[i].clone().lerp(slashP[i+1],q-i)},Y=p?-1.2:-.42,c=cos(Y),s=sin(Y),v=p?[.60,.72,.26]:[.68,.60,.32],e1=new V3(v[0]*c-v[2]*s,v[1],v[0]*s+v[2]*c).normalize(),t=at(.22).sub(at(.07)).normalize();t.y*=.5;t.normalize();const e2=t.addScaledVector(e1,-t.dot(e1)).normalize(),m=new V3().crossVectors(e1,e2),o=at(.17).add(new V3(0,-.55,0)).addScaledVector(e2,-.95);
    bl.at=at;bl.o=o.sub(at(.17));bl.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(e1,e2,m));const M=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationY(p?port[4].p[5]:land[4].p[5]).multiply(new T.Matrix4().makeRotationFromQuaternion(bl.quaternion)));bl.children.forEach(q=>q.material.uniforms.Mr.value.copy(M));
    bk.children[0].children[0].material.uniforms.Mr.value.setFromMatrix4(new T.Matrix4().makeRotationY((p?port:land)[3].p[5]));wt.up.value=p?0:16.5;wt.mats.forEach(q=>q.material.uniforms.Mr.value.setFromMatrix4(new T.Matrix4().makeRotationY((p?port:land)[1].p[5])))};
  let dg;const todo=[async()=>{const p=!!S.port;X.pre=[p,load(p)];dg=await readDough(L)},()=>{X.P=shapes(L,dg);X.Z=[]},...Array.from({length:10},(_,i)=>()=>{X.Z.push([new T.BufferAttribute(X.P[i],3),new T.BufferAttribute(i?normals(X.P[i],L.I):L.Bn,3)])}),
    ()=>{const a=X.Z[8][1].array,b=X.Z[9][1].array,r=new Float32Array(L.n*3);for(let i=0;i<L.n;i++){const D=(.17-(L.uv[i*2]*2.32-1.16))*13.7,w=ss(-.05,.4,D)*(.1+.9*(1-exp(-max(D,0)/1.9)));for(let c=0;c<3;c++)r[i*3+c]=lerp(a[i*3+c],b[i*3+c],w)} // which way the dough looks in each of the pictures
      NP.push(null,X.Z[1][1],X.Z[6][1],X.Z[7][1],new T.BufferAttribute(r,3));mg.setAttribute('al',new T.BufferAttribute(dg.al,1));mg.setAttribute('nr',NP[1]);Z=X.Z},
    ()=>{wt=water(X.parts);loaf.add(wt.g);wt.g.traverse(o=>o.renderOrder=2);wt.g.visible=false},()=>{const e=basket(X.cane),g=new T.Group();e.castShadow=true;g.add(e);bk=new T.Group();bk.add(g);sc.add(bk);bk.visible=false},()=>{bl=lame(X.parts);loaf.add(bl);bl.children.forEach(o=>o.renderOrder=4);bl.visible=false;const Q=Array.from({length:39},()=>[0,0,0,0]);for(let i=0;i<L.n;i++){const c=cutAt(L.X[i],L.Y[i]);if(abs(c.d-c.w/2)<.03&&abs(L.X[i])<.66){const j=Math.round((L.X[i]+.66)/1.32*38),z=Q[j],A=X.P[8];z[0]+=A[i*3];z[1]+=A[i*3+1];z[2]+=A[i*3+2];z[3]++}}slashP=Q.map((z,i)=>z[3]?z:Q[max(0,i-1)]).map(z=>new V3(z[0]/z[3],z[1]/z[3],z[2]/z[3]))},()=>more(!!S.port),
    async()=>{ // the slices of the last picture
      const E=body(L);E.base=L.n;const a=.10,n=new V3(cos(a),0,sin(a)),ds=[1.6,3.5,5.4,7.3];let I=L.I;const g=new T.Group();loaf.add(g);g.visible=false;const F=[],G=[];for(const d of ds){const s=split(E,I,n,d,1);await wait(16);F.push(face(outline(E,s.seg,n),n,d));G.push(s.I[1]);I=s.I[0];await wait(16)}G.push(I);
      sl={g,n,ds,e:G.map((I,i)=>{const o=new T.Group();g.add(o);mesh(o,partGeo(E,I),cp);if(i<4){const f=F[i][1];mesh(o,f.g,crumbM(f.u),{cast:false})}if(i){const f=F[i-1][0];mesh(o,f.g,crumbM(f.u),{cast:false})}return o})}}];
  let last='',jetA=0;const day=[211,222,230],bgA=[day,day,day,day,day,[240,219,196],day];
  // the graphics programs are built in the background first, so the page does not stand still for them
  {const c=new T.PerspectiveCamera();R.setRenderTarget(sr);const a=R.compileAsync(sc2,c);R.setRenderTarget(null);await Promise.all([a,R.compileAsync(sc,c)])}
  const k8=8.6,S=rig({cv,sec,R,scene:sc,fov:26,ref:0,near:4,far:400,keys:{land,port},li:qa('.say'),par:[.10,.05],speed:8,tail:.5,rmSeg:0,render(cam){const n=R.shadowMap.needsUpdate;R.render(sc,cam);if(n){look();S.kick(1)}},update([k,w,b,s,h,yaw],{t,dt,f}){
    if(!RM)time.value=t;const still=f<.02&&!STILL;loaf.rotation.y=yaw+(still?.02*sin(t*.5):0);
    if(O.v!=O.want||O.vel){O.vel=(O.vel||0)+((O.want-O.v)*(O.want?95:190)-(O.vel||0)*(O.want?15:24))*dt;O.v+=O.vel*dt;if(RM||abs(O.want-O.v)<.0008&&abs(O.vel)<.01){O.v=O.want;O.vel=0}}
    if(k>1&&k<6&&b<.001)k=1+5*(1-(1-(k-1)/5)**1.4); // the flap is down when the words come
    const op=max(0,O.v)*(1-ss(0,.22,k));layHalves(op);
    const v=(b-1)/2;{const n=max((1-ss(0,.25,k))*(1-ss(0,.3,op)),ss(9.5,10,k)*(1-ss(0,.1,s)));cb.material.opacity=max(1-ss(0,.25,k),ss(9.5,10,k)*(1-ss(0,.1,s)));cu.mv.value=max(cl(op),s);near.visible=cb.material.opacity>.003;near.rotation.y=loaf.rotation.y-u.y0.value;u.warm.value=h;
     // which stop's picture lies on the dough, and which on the table
     const i=k<2?1:b<.4?2:v<.325?3:4,w=[0,ss(.45,.85,k)*(1-ss(1.02,1.34,k)),ss(4.4,5.95,k)*(1-ss(.10,.36,b)),ss(.42,.56,b)*(1-ss(.24,.32,v)),ss(.33,.40,v)][i],t=[0,ss(.55,.95,k)*(1-ss(1.05,1.5,k)),ss(5.6,5.97,k)*(1-ss(0,.10,b)),ss(.955,1,b)*(1-ss(0,.03,v)),ss(.80,.90,v)*(1-ss(8.75,9.1,k))][i];
     const g=k>.3&&k<9.4?wear(i,w,t):0;if(i==3&&u.um.value)u.um.value=1+ss(.80,.97,b)*(1-ss(.05,.2,v));gb.material.opacity=min(w,t);gb.visible=i==1&&t>.01&&!!LP[1];if(!g)table(0);tm.uniforms.k.value=max(n,g);{const y=loaf.rotation.y-X.tb.y;tm.uniforms.ro.value.set(cos(y),sin(y))}
     if(!!S.port!=X.set&&!X.ask){X.ask=1;const p=!!S.port;Promise.all([lit(p).then(set),X.more==null?0:more(p)]).then(()=>{X.tb=null;S.kick(3)}).finally(()=>X.ask=0)}}
    // knife line
    u.line.value.w=line.on;const sv=s>.001&&sl;lump.visible=!(op>.001)&&!sv;
    let ph=0,up=0,bx=0,by=0,a=0;const raw=b>1.001&&k<=k8; // after a jump b only comes close to 0 and 1
    if(b<=1){ph=PI*ss(.12,.50,b);up=9.4*ss(.04,.26,b)+7.3*ss(.26,.50,b)-7.95*ss(.64,.97,b);bx=54*(1-ss(.24,.68,b));if(b>.001&&b<.999)k=lerp(6,7,ss(0,.40,b));a=sin(PI*cl(b*1.05))}
    else if(b<3){ph=PI+PI*ss(.10,.42,v);up=lerp(8.75,0,ss(.26,.46,v))+4.5*sin(PI*ss(.06,.46,v));by=11*ss(.45,.54,v);bx=60*ss(.48,.66,v)**1.1;if(raw)k=7+ss(.33,.45,v)+(k8-8)*ss(.84,1,v);a=ss(0,.22,v)*(1-ss(.54,.74,v))}
    pose(k);lump.rotation.x=ph;lump.position.y=up;
    if(bk){bk.visible=b>.2&&v<.8;if(bk.visible){const r=b<=1?0:ph-PI,g=bk.children[0];bk.rotation.y=loaf.rotation.y;bk.position.set(bx,by,0);g.rotation.x=r;g.position.set(0,(b<=1?8.75:up)-8.75*cos(r),-8.75*sin(r))}}
    if(wt){wt.g.visible=k>.5&&k<1.4;const on=k>.8&&k<1.12&&!RM;jetA+=((on?1:0)-jetA)*min(1,dt*6);if(wt.g.visible)wt.set(lerp(.3,1.5,ss(.72,1,k)*(1-ss(1.08,1.36,k))),on,jetA)}
    if(bl&&bl.at){const q=k-8,on=k<8?0:(b<3?ss(.68,.85,v):1)*(1-ss(.98,1.1,q));bl.visible=on>.002&&k<9.15;u.so.value.z=bl.visible?on**4:0;if(bl.visible){const x=min(.66,XB(cl(q))),y=loaf.rotation.y,f=1-on;bl.position.copy(bl.at(x)).add(bl.o).add(new V3(f*26*cos(y),f*(S.port?5:22),f*26*sin(y)));u.so.value.x=(x-.17)/2.32}}
    if(sl){sl.g.visible=!!sv;if(sv)sl.e.forEach((o,i)=>{const e=ease(cl(s*1.5-(4-i)*.125)),d=i?sl.ds[i-1]:0;const A=[0,.20,.46,.80,1.42][i],pv=new V3().copy(sl.n).multiplyScalar(i<4?(i?sl.ds[i]:0):d);const sh=[0,1.3,3.6,6.6,9.2][i],zz=[0,.4,1.1,2.0,2.6][i];o.quaternion.setFromAxisAngle(new V3(-sl.n.z,0,sl.n.x),A*e);const r=pv.clone().applyQuaternion(o.quaternion);o.position.copy(pv).sub(r);if(i){o.position.x+=sh*e;o.position.z+=zz*e;o.position.y+=(i==4?6.3:0)*e*0+sin(e*PI)*1.2}else o.position.x-=1.5*e})}
    {const o=S.port?0:op,g=S.goal,A=S.W/S.H,D0=(g?.[6]||1)*(!S.port&&A<1.5?1.5/A:1);const sh=S.port?ss(780,640,S.H):0;
    // a narrow or low window gets a wider lens, not a step back: then the loading picture fits exactly
    S.cam.fov=360/PI*Math.atan((S.wide||1)*.230868*(S.port?1:max(1,1.5/A))*(S.H<520?1.14:1)*(1+sh*(1-ss(0,.4,k))*.035));
    const flap=S.port?0:ss(2.6,3.6,k)*(1-ss(4.4,6,k)),knife=ss(.55,.70,v)*(1-ss(.80,.97,v));S.add={d:flap*.10+knife*.08+a*(S.port?.24:.72)+op*(cut&&S.port!=null?max(S.port?0:.10,cut.w*(S.port?.94:cut.side?.93:1.03)/(D0*.2309*A)-1):0),x:-(g?.[7]||0)*op+(S.port?0:a*.10+flap*.05+knife*.08+(S.H<520?.22*ss(5.2,6,b):0)),y:flap*.075+knife*.06+(S.H<520?.07*ss(.5,1,v)*(1-ss(8.7,9.2,k)):0)+(S.H<520?.10*(1-ss(0,.6,b)):0)+(S.port?.07*op:o*(cut?.side?.062:.10))+a*(S.port?.15:.17)+sh*((1-ss(0,.4,k))*.016+s*.034)}}const fm=fl.step(dt);if(k>.3&&k<9)fl.hide();
    sunL.color.setRGB(1,lerp(.835,.62,h),lerp(.60,.30,h));sunL.intensity=lerp(4.2-(cut?.side?0:.9)*op,4.9,h);sunL.shadow.normalBias=lerp(.06,.22,u.heap.value);sc.environmentIntensity=lerp(.6,.5,h);
    const i=min(5,floor(f)),m=f<6?ss(.5,1,f-i):1,A=bgA[i],B=bgA[i+1];const col=A.map((v,c)=>lerp(v,B[c],m)|0);pin.style.backgroundColor=`rgb(${col})`;tm.uniforms.c.value.set(...unfilm(col));
    const sig=[k,b,s,op,yaw,jetA,X.pic,fm].map(v=>v.toFixed(4)).join();if(sig!=last||still){R.shadowMap.needsUpdate=sig!=last||R.shadowMap.needsUpdate;last=sig}
    return!RM&&(still||O.v!=O.want||fm||line.on||jetA>.01||k>.8&&k<1.2)}});
  // ---- the hand
  const line={on:0,a:null,b:null},hit=(e)=>{const r=cv.getBoundingClientRect(),m=new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);const rc=new T.Raycaster();rc.setFromCamera(m,S.cam);loaf.updateMatrixWorld();const h=rc.intersectObject(X.pick||lump,false)[0],p=h?h.point:rc.ray.intersectPlane(new T.Plane(new V3(0,1,0),-3.5),new V3());return p&&{p:loaf.worldToLocal(p.clone()),on:!!h}};
  const setLine=(a,b)=>{const d=new V3(b.x-a.x,0,b.z-a.z);if(d.length()<.15)return null;d.normalize();const n=new V3(d.z,0,-d.x);if(n.x<0)n.negate();const k=n.x*a.x+n.z*a.z,e=p=>-n.z*p.x+n.x*p.z;u.line.value.set(n.x,n.z,k,line.on);u.lr.value.set(min(e(a),e(b)),max(e(a),e(b)));return{n,d:k}};
  const lim=({n,d})=>{let m=0;for(let i=0;i<L.n;i+=9)m=max(m,abs(L.B[i*3]*n.x+L.B[i*3+2]*n.z));return{n,d:cl(d,-m*.72,m*.72)}};
  const slice=(a,b)=>{const l=setLine(a,b);line.on=0;u.line.value.w=0;if(!l)return;const c=lim(l);doCut(c.n,c.d);btn.textContent='Put it back';touched=1};
  const btn=q('#slice');let touched=0,down=null;
  const close=()=>{O.want=0;fl.clear();btn.textContent='Slice it';S.kick(3)};
  const auto=(dur=.75)=>{touched=1;const V=S.port?[[.6,0,-9],[.2,0,9]]:[[2.2,0,-9],[.3,0,9]],a=new V3(...V[0]),b=new V3(...V[1]);if(RM){slice(a,b);return}const t0=performance.now();line.on=1;const st=()=>{const k=ease(cl((performance.now()-t0)/1e3/dur));setLine(a,a.clone().lerp(b,max(.03,k)));S.kick(2);if(!line.on)return;k<1?requestAnimationFrame(st):slice(a,b)};st()};
  btn.addEventListener('click',()=>{if(O.want)close();else auto(.5)});
  cv.addEventListener('pointerdown',e=>{if(S.f>.3||e.button)return;const h=hit(e);if(!h)return;touched=1;down={a:h.p,in:h.on,id:e.pointerId,x:e.clientX,y:e.clientY};line.on=0});
  cv.addEventListener('pointermove',e=>{if(!down||e.pointerId!=down.id)return;const h=hit(e);if(!h)return;if(!line.on){if(hypot(e.clientX-down.x,e.clientY-down.y)<6)return;if(O.want)close();line.on=1;cv.setPointerCapture(e.pointerId)}if(!down.in){if(h.on)down.in=1;else{down.a=h.p}}down.b=h.p;setLine(down.a,h.p);if(down.in&&!h.on&&down.a.distanceTo(h.p)>7){slice(down.a,h.p);down=null}S.kick(3)});
  const end=e=>{if(!down)return;const d=down;down=null;if(line.on&&d.b&&d.a.distanceTo(d.b)>4&&e.type!='pointercancel')slice(d.a,d.b);else{line.on=0;u.line.value.w=0;S.kick(2)}};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  R.shadowMap.needsUpdate=true;S.start();requestAnimationFrame(()=>requestAnimationFrame(()=>pin.classList.add('live')));
  // Everything the page will need later is built, compiled and drawn once in small steps, in a corner of two pixels, so neither the first cut nor the first scroll has to wait
  const wait=ms=>new Promise(k=>setTimeout(k,S.f>.02?0:ms)),warm=async(f,ms=16)=>{f();R.setScissorTest(true);R.setScissor(0,0,2,2);R.shadowMap.needsUpdate=true;R.render(sc,S.cam);R.setScissorTest(false);last='';S.kick(2);await wait(ms)},born=performance.now();
  await wait(60);split2(new V3(1,0,0),.4);await R.compileAsync(sc,S.cam);if(!cut)await warm(()=>parts.forEach(g=>g.visible=true));
  if(!STILL)setTimeout(()=>{if(!touched&&S.f<.05)auto()},max(60,1500+born-performance.now()));
  for(const f of todo){await f();await wait(30)}
  await R.compileAsync(sc,S.cam);for(const g of[wt.g,bk,bl,sl.g])await warm(()=>g.visible=true,40);
  for(const i of[1,2,3,6,7,8,9])await warm(()=>pose(i),30);S.kick(3);
  pin.dataset.all=1;if(STILL)Object.assign(window,{S,O,parts,auto,slice,fl,tm,near,u});
},()=>HTML.classList.add('no3d'));
