# The finer loaf of round 5: position, colour, roughness and softness for every point of the same disc make.py uses (so it can be baked onto the live mesh).
# python src/loaf5.py <points per side> <out.npz>
import os,sys
import numpy as np
H=os.path.dirname(os.path.abspath(__file__));exec(compile(open(H+'/make.py',encoding='utf8').read().split('def loaf():')[0],'make.py','exec'))
from scipy.interpolate import PchipInterpolator as PC
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).astype(f4)
rdg=lambda a,k=1.6:np.clip(1-np.abs(a)*k,0,1)
def ramp(t,rows):  # colours by eye (sRGB), mixed in linear light
    k=np.array([r[0] for r in rows]);c=lin(np.array([r[1:] for r in rows])/255.);return np.stack([np.interp(t,k,c[:,i]) for i in range(3)],-1).astype(f4)
X,Y=grid(N);s=np.hypot(X,Y);px=2*M/(N-1)
# ---- the body and the ear
P=base(X,Y,LOAF);n=nrm(P);d,w,q=cut(X,Y);g=np.clip(d/w,0,1)
P=P+n*((.46*fbm(P,.15,2,1)+.22*fbm(P,.38,2,2)+.05*fbm(P,1.1,2,3))*ss(1.08,.8,s))[...,None]
j=np.stack([P[...,0],0*g,0*g],-1);v=1+.36*ns(j,.33,2)+.24*ns(j,1.05,1);v2=1+.45*ns(j,.55,3)+.15*ns(j,1.9,2)
rag=.16*ns(j,2.6,3)-.30*np.abs(ns(j,1.6,0))-.20*np.abs(ns(j,4.1,2))-.10*np.abs(ns(j,9,1))+.14   # how the lip is torn
e1=np.exp(np.minimum(d,0)/.055);up=q*(1.08*(v+rag*np.exp(np.minimum(d,0)/.022))*e1+.60*np.exp(np.minimum(d,0)/.24));fw=q*1.12*v2*np.exp(np.minimum(d,0)/.045)
K=[0,.022,.06,.12,.19,.28,.40,.58,.76,.91,1]
U=PC(K,[1.68,1.62,1.26,.62,-.05,-.62,-.32,.40,.64,.33,0])(g);W=PC(K,[1.12,1.40,1.36,.72,-.10,-.45,-.18,.06,.12,.05,0])(g);a=ss(.22,0,g)
IN=(d>0)&(d<w)&(q>0);o=d>0
up=np.where(o,(U*mix(1,v,a)+1.08*rag*ss(.075,0,g))*q,up);fw=np.where(o,W*mix(1,v2,a)*q,fw);up=np.where(d>w,-.12*q*np.exp(-np.maximum(d-w,0)/.03)+.17*q*np.exp(-np.maximum(d-w-.03,0)/.09),up)
near0=np.exp(-np.abs(np.where(d<0,d*1.9,d*.9))/.020)*q;
tz=np.stack([0*g,0*g,0*g+1],-1);tz=tz-n*(tz*n).sum(-1,keepdims=True);tz/=np.maximum(np.linalg.norm(tz,axis=-1,keepdims=True),1e-6)
P=(P+n*up[...,None]+tz*fw[...,None]).astype(f4);n=nrm(P).astype(f4);y=P[...,1];Xc,Yc=closed(X,Y);top=ss(1.03,.94,s);del tz,up,fw;log('shape')
warp=np.stack([fbm(P,.55,3,5),fbm(P,.55,3,6),fbm(P,.55,3,7)],-1);near=np.exp(-np.maximum(0,np.where(d<0,-d*1.6,d-w))/.16)*np.minimum(1,q*2+.1)
def crack(sp,kk,am):
    ok=s.ravel()<1.05;pts=((P+warp*sp*am)*np.array([1.25,1,1],f4)).reshape(-1,3)[ok];seed=pts[np.random.default_rng(kk).choice(len(pts),int(1100/sp**2),False)];D=cKDTree(seed).query(pts,k=2,workers=4)[0];e=np.full(s.size,9,f4);e[ok]=D[:,1]-D[:,0];return e.reshape(s.shape)
wv=.5+.5*fbm(P,1.4,2,14)
e1c,e2c=crack(1.35,3,.6),crack(.55,4,.6)
c1=(1-ss(0,1,e1c/(.060*ss(-.5,.7,fbm(P,.30,3,12)+near*.9)*wv+.006)))*ss(-.15,.55,ns(P,.7,3)+.15);c2=(1-ss(0,1,e2c/(.045*wv+.005)))*ss(.0,.8,fbm(P,.42,3,13)+near*.6);cf=np.maximum(1-ss(0,1,e1c/(.17*wv+.03)),.85*(1-ss(0,1,e2c/(.13*wv+.02))))
c3=(1-ss(0,1,crack(.21,5,.5)/(.032*wv+.006)))*ss(.05,.7,fbm(P,.40,3,15)+.1)
fis=np.clip(1-np.abs(ns(np.stack([P[...,0]*.55,y,P[...,2]],-1)+warp*.9,.85,1))*6,0,1)*ss(.15,.85,near+.4*ns(P,.5,3));c1=np.maximum(c1,fis*.9);del warp,fis,e1c,e2c;log('cracks')
# ---- blisters: in groups, most of them tiny
r=np.random.default_rng(8);cand=r.integers(0,N,(170000,2));i_,j_=cand.T;pp=P[i_,j_];den=ss(.05,.85,fbm(pp[None],.42,3,22)[0]*1.15+.12*ns(pp[None],1.7,3)[0]+.10*near[i_,j_])**1.6;ok=(s[i_,j_]<.99)&(r.random(len(cand))<den*.62)&~IN[i_,j_];cand=cand[ok]
hb=np.zeros_like(y);tb=np.zeros_like(y);E1=np.linalg.norm(np.gradient(P,axis=1),axis=-1);E2=np.linalg.norm(np.gradient(P,axis=0),axis=-1)
for(i,jj)in cand:
    rr=min(.24,.020+.019*r.pareto(1.6));A1,B1=max(1e-4,E1[i,jj]),max(1e-4,E2[i,jj]);u,V=int(rr/A1)+2,int(rr/B1)+2
    if u>N//30 or V>N//30:continue
    sl=np.s_[max(0,i-V):min(N,i+V+1),max(0,jj-u):min(N,jj+u+1)];yy,xx=np.ogrid[sl[0].start-i:sl[0].stop-i,sl[1].start-jj:sl[1].stop-jj];an=r.random()*3;ca,sa=np.cos(an),np.sin(an);ax,ay=xx*A1,yy*B1;e=np.sqrt((ax*ca+ay*sa)**2+((-ax*sa+ay*ca)*(1+r.random()*.7))**2)/rr
    hb[sl]=np.maximum(hb[sl],np.sqrt(np.clip(1-e**2.4,0,1))*rr*(.26+.24*r.random()));tb[sl]=np.maximum(tb[sl],ss(1.2,.45,e)*(.35+.65*r.random())*min(1,.05/rr)**.6)
ok=s.ravel()<1.0;pts=P.reshape(-1,3)[ok];r3=np.random.default_rng(12);seed=pts[r3.choice(len(pts),44000,False)];D,I=cKDTree(seed).query(pts,workers=4);rs=(.018+.038*r3.random(len(seed))**2)[I];md=np.zeros(s.size,f4);md[ok]=np.sqrt(np.clip(1-(D/rs)**2,0,1))*rs;pm=ss(-.10,.75,fbm(P,.38,3,24)+.5*near+.30*ss(4.2,7.2,y));md=md.reshape(s.shape)*pm*~IN;hb=np.maximum(hb,md*.80);tb=np.maximum(tb,(md>.004)*.45*pm)
log('blisters',len(cand))
bk=ss(-.012,-.07,d)*(q>0)*ss(1.,.3,s)   # the outside of the ear: brown, with more flour than the front
# ---- flour out of the cane basket: thin lines of changing width, lost here, smeared there
k=rings(Xc,Yc)+.26*fbm(P,.20,2,2)+.09*fbm(P,.75,2,3)+.03*fbm(P,2.4,2,6);li=np.floor(k+.5).astype(int);R1,R2=[np.random.default_rng(z).random(64)[np.clip(li,0,63)]*2-1 for z in(31,32)];a=np.abs(k-li)
ad=(k-li)*np.where(R2>0,1,-1);wl=.050+.11*ss(-.7,.9,fbm(P,.26,3,8)+.45*R1);wr=wl*(1.5+1.6*ss(-.5,.6,fbm(P,.4,2,9)));L=np.exp(-np.where(ad<0,ad/wl,ad/wr)**2)   # sharp on one side, running out on the other
amt=(.15+.85*ss(-.75,.80,fbm(P,.21,3,28)+.30*R2+.45*fbm(P,.95,3,4)))*(.40+.60*ss(-.6,.5,fbm(P,2.2,2,9)))*(1-.55*near*(d>0))*(1-.30*ss(.75,.15,s)*(d>0))*(1+.35*bk)
gr=.50*ns(P,9,2)+.52*ns(P,19,1)+.45*ns(P,33,3);blot=ns(P,5.5,3);fine=fbm(P,2.6,3,9,.6);veil=.03+.10*bk+.27*ss(-.25,1.0,fbm(P,.27,3,30)+.45*fbm(P,1.3,3,10))**1.3
hm=.026*ns(P,2.6,1)+.016*ns(P,6,2)+.8*hb;hi=ss(.004,.040,hm);T=(L*amt*1.25+veil*(1+L))*(1-.55*hi)*(1-.92*cf);F=np.clip((1-np.exp(-2.1*T*np.exp(1.2*gr+.45*blot))-.09)/.91,0,1)
F=F*ss(.99,.80,s)*top*(1-.55*ss(.72,.95,s))
F=np.where(IN,ss(.66,.98,.30+gr*.42+.3*fine)*.35*ss(.55,1,g),F);del ad,wl,wr,L,T,veil;log('flour',F.mean())
# ---- how far it baked: 0 pale gold ... 1 burnt
hot=fbm(P,.20,4,16);sp2=fbm(P,1.1,4,17);mot=fbm(P,3.4,3,44);fin=.75*ns(P,9,1)+.55*ns(P,21,2)
halo=np.exp(-(a/.34)**2)*amt*1.3;B=.56+.12*ss(4.6,8.4,y)-.36*ss(4.6,.9,y)+.20*hot+.14*sp2+.09*mot+.05*fin+.06*ss(8,13,np.abs(P[...,0]))+.05*hi-.17*halo
low=ss(-.45,.55,ns(j,.8,6)+.5*ns(j,2.3,7));B=B+.44*near0*(d<w*.05)+.03*np.exp(np.minimum(d,0)/.075)*q*(d<0)-.15*bk+(.02+.20*low)*np.exp(-np.maximum(0,d-w)/(.006+.012*low))*(d>w)*q
B=B+tb*mix(-.20,.17,ss(-.35,.45,ns(P,1.1,23)))+.10*c1*(1-F)
# inside the tear: strands from the lip to the loaf, pale where it opened last
q3=np.stack([P[...,0],g*4.2,0*g],-1);un=ss(.015,.08,g)*ss(.60,.36,g);mo=ss(.32,.56,g)*ss(1.02,.90,g);late=ss(.10,.24,g)*ss(.52,.36,g)
cs=np.cumsum(E2,0);v_=cs-cs[np.clip(np.round((.015-.17*X[0]**2+.012*np.sin(X[0]*9)+M)/px),0,N-1).astype(int),np.arange(N)][None];qv=np.stack([P[...,0],v_,0*g],-1)   # cm down the wall, from the lip
uu=P[...,0]+(.80*ns(j,.24,3)+.20*ns(j,.6,1))*np.tanh(v_-1.1)+.55*fbm(qv,.65,3,41)+.10*fbm(qv,2.6,3,42);vv=v_+.45*fbm(qv,.7,3,45)+.10*fbm(qv,2.6,3,46)
def cells(su,sv,kk):
    rr=np.random.default_rng(kk);z=IN&(q>.01);pts=np.stack([uu[z]/su,vv[z]/sv],1);a0,b0=pts.min(0),pts.max(0);seed=rr.random((int(np.prod(b0-a0)*1.0),2))*(b0-a0)+a0;D,I=cKDTree(seed).query(pts,k=2,workers=4);out=[]
    for a_,fill in((D[:,1]-D[:,0],9),(D[:,0],9),(rr.random(len(seed))[I[:,0]],0)):e=np.full(s.shape,fill,f4);e[z]=a_;out.append(e)
    return out
ea,da,ra=cells(.62,1.45,71);eb,db,rb_=cells(.23,.42,72);wn=ss(-.6,.8,ns(P,.9,2))
ta=np.exp(-(ea/(.07+.26*wn))**2)*(.45+.55*ss(-.5,.5,ns(P,1.3,1)));tb2=np.exp(-(eb/(.10+.22*wn))**2)*(.35+.65*ss(-.4,.6,ns(P,1.9,0)));ha=ss(.52,.24,da)*(ra>.52);hb2=ss(.52,.24,db)*(rb_>.60)
kz=ss(.070,.026,gaussian_filter(E2,(2,6)));del qv,vv,v_,cs,ea,da,eb,db;rough_=mix(fbm(P,1.5,2,51),fbm(P,2.9,4,51,.66),kz);rough2=fbm(P,5,2,55,.7)*kz;ter=rdg(ns(np.stack([P[...,0]*.50+.3*uu*.1,g*5.5+3.0*fbm(q3,.8,3,45)+1.1*ns(j,.45,4),0*g+1],-1),1,2),1.5)**1.5*ss(-.3,.5,fbm(P,.7,2,58));por=ss(.15,.85,ns(P,3.3,2)+.45*ns(P,7.5,0))*kz;tb2=tb2*kz;hb2=hb2*kz;ta=ta*(.35+.65*kz)
jag=IN&(g>.992-.085*low*np.abs(ns(j,1.3,1))-.045*np.abs(ns(P,3.5,2))*low-.02*np.abs(ns(P,9,3)))   # the lower edge of the skin is torn too
lp=ss(.002,.10+.06*fbm(P,1.1,2,57),g);BI=.47+.12*hot+.10*sp2+.06*fin+(.10-.38*ta-.20*tb2+.26*ha+.16*hb2+.06*rough2)*un-.14*late+(.10*ter+.08*rough_-.06*ta+.05*hb2-.08)*mo+(.02+.13*low)*ss(.74,.92,g);BI=np.where(g<.18,mix(1.0-.16*np.clip(ns(j,1.9,3),0,1),BI,lp),BI);B=np.where(IN&~jag,mix(B,BI,ss(0,.35,q)),B)+(-.10+.22*low)*jag*ss(0,.3,q);B=np.clip(B,0,1.05)
# ---- relief, cm
h=.030*F*(.6+.4*gr)+.016*ns(P,10,2)*(1-.5*F)-.050*c1*(.4+.6*F)-.020*c2*(1-c1)-.008*c3+hm+.008*ns(P,15,3)+.007*ns(P,31,0)+.045*np.cos(2*np.pi*k)*ss(.86,.45,s)*(.35+.65*ss(-.3,.5,fbm(P,.3,2,19)))+.030*fbm(P,1.6,3,33)-.010*np.abs(ns(P,4.5,21))*(1-F)
hI=(.15*ta+.07*tb2+.03*rough2-.24*ha-.11*hb2)*un*ss(.03,.12,g)+(.14*ter+.05*ta+.055*tb2+.075*rough_+.05*rough2-.16*ha-.10*hb2-.05*por)*mo+(.022*ns(P,8,2)+.005*ns(P,16,3))*ss(1,.93,g)+.09*jag
h=np.where(IN,hI*ss(0,.3,q),h);P=P+n*h[...,None]
B=B+np.clip((h-gaussian_filter(h,N/1152*5))*np.where(IN,.6+2.6*mo,1.6),-.17,np.where(IN,.24,.13))*(1-.6*F)   # what stands up browns first
C=ramp(B,[(0,226,186,126),(.22,203,150,90),(.42,164,107,60),(.60,118,71,42),(.80,75,45,31),(1.0,38,26,21)]);C=C*(1+.10*mot+.05*fin)[...,None]
fl=mix(lin(np.array([206,166,116])/255.),lin(np.array([238,221,194])/255.),ss(.15,.85,F)[...,None])*(1-.24*np.clip(.45+.6*sp2+.35*blot,0,1))[...,None];C=np.where((IN&~jag)[...,None],ramp(B,[(0,238,214,176),(.28,216,182,136),(.48,184,141,98),(.68,134,92,61),(.86,77,51,38),(1.0,38,28,23)])*(1+.08*fin)[...,None],C);C=mix(C,fl,(np.clip(F,0,1)*.93)[...,None]);C=np.clip(C,.004,.92)
shine=np.clip(tb*.8+.75*ss(.012,.045,hb)+.7*np.exp(np.minimum(d,0)/.10)*q*(d<0)+.25*ss(.5,.8,B),0,1)*(1-F);rough=mix(np.where(IN,.80-.34*late*np.maximum(ta,tb2),.68),.30,shine)+.25*F+.05*mot
np.savez(sys.argv[2],P=P.astype(f4),C=C.astype(np.float16),R=np.clip(rough,.25,1).astype(np.float16),S=np.where(IN,.40,.08+.22*F).astype(np.float16),F=F.astype(np.float16),ok=(s<1.12));log('saved',N)
