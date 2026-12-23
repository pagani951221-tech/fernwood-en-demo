# Before the oven, in the quality of loaf5.py: a heap of flour with water in it, the folded dough, the dough in its basket, the dough with the cut half made.
# python src/dough5.py heap|fold|basket|cut <points per side> <out.npz> [how far the cut has come, -3 not begun, 3 done; or how far the flap has come, 0 to 1] [turn of the dough in the picture, for the blade]   (then light5.py with the view m1 ... m4 or d1 ... d4)
# P C R S F as for the loaf; x_<name>_P/Q/C/A are the other bodies (water, jet, cane, blade ...); mat, dust: see light5.py
import os,sys
import numpy as np
from scipy.ndimage import map_coordinates
H=os.path.dirname(os.path.abspath(__file__));exec(compile(open(H+'/make.py',encoding='utf8').read().split('def loaf():')[0],'make.py','exec'))
lin=lambda c:(lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).astype(f4))(np.asarray(c,f4)/255.)
X,Y=grid(N);s=np.hypot(X,Y);E={};nn=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9);v3=lambda *a:np.stack(np.broadcast_arrays(*a),-1);gs=lambda x,c,w:np.exp(-((x-c)/w)**2);wr=lambda a:(a+np.pi)%(2*np.pi)-np.pi
CREAM=lin([238,226,203]);FLOUR=lin([244,240,231]);BRAN=lin([172,132,90])
def body(name,P,Q,C=None,A_=None):
    P=P.reshape(-1,3).astype(f4);c=P-P.mean(0);v=lambda a,b,d:np.einsum('ij,ij->',c[Q[:,a]],np.cross(c[Q[:,b]],c[Q[:,d]]));Q=Q[:,::-1] if v(0,1,2)+v(0,2,3)<0 else Q   # outside out
    E[f'x_{name}_P']=P;E[f'x_{name}_Q']=Q.astype(np.int32)
    for k,a in(('C',C),('A',A_)):
        if a is not None:E[f'x_{name}_{k}']=a.reshape(-1,3).astype(f4)
def quads(a,b,wrap=False):
    i=np.arange(a*b).reshape(a,b);j=np.roll(i,-1,1);q=np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1);return (q if wrap else q[:,:-1]).reshape(-1,4)
def tube(p,r,m=16,up=(0,1,0)):  # round body along a line; also how far along and round it each point is
    t=nn(np.gradient(p,axis=0));u=nn(np.cross(t,np.broadcast_to(np.array(up,float),t.shape)));v=np.cross(u,t);a=np.linspace(0,2*np.pi,m,endpoint=False);r=np.broadcast_to(np.asarray(r,float).reshape(-1,1) if np.ndim(r)==1 else r,(len(p),m))
    P=p[:,None]+r[...,None]*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*v[:,None]);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];return P,quads(len(p),m,True),v3(l[:,None],a[None],0*r)
def caps(P,n,dens,r0,r1,kk,pw=2.):  # small round lumps lying on a surface
    r=np.random.default_rng(kk);f=P.reshape(-1,3);i=r.choice(len(f),n);i=i[r.random(n)<dens.ravel()[i]];rs=r0+(r1-r0)*r.random(len(i))**pw;D,I=cKDTree(f[i]).query(f,workers=4,distance_upper_bound=r1);h=np.zeros(len(f),f4);k=np.isfinite(D);h[k]=np.sqrt(np.clip(1-(D[k]/rs[I[k]])**2,0,1))*rs[I[k]];return h.reshape(s.shape)
def near(P,i,j,r):  # window round a point and the distance from it, in units of r
    g1,g2=np.linalg.norm(P[i,min(j+1,N-1)]-P[i,j-1])/2,np.linalg.norm(P[min(i+1,N-1),j]-P[i-1,j])/2;u,v=int(1.5*r/max(g1,1e-4))+2,int(1.5*r/max(g2,1e-4))+2
    if max(u,v)>N//4:return None
    q=np.s_[max(0,i-v):i+v+1,max(0,j-u):j+u+1];return q,np.linalg.norm(P[q]-P[i,j],axis=-1)/r
def specks(P,k=0):return ss(1.02,1.18,.62*ns(P,8.5,k)+.75*ns(P,17,k+1)+.22*fbm(P,.8,2,k+2))*(.30+.5*ss(-.6,.6,ns(P,2.1,k+2)))   # bran, some of it deeper under the skin
def skin(P,C,F,k):  # what all pieces of dough share: the colour, bran, a breath of flour
    C=C*np.ones(P.shape,f4)*(1+.025*fbm(P,.35,3,k)+.018*fbm(P,1.8,3,k+1))[...,None];C=mix(C,BRAN,(.60*specks(P,k))[...,None]);return mix(C,FLOUR*.985,(np.clip(F,0,1)*.92)[...,None])
def bubbles(P,ok,sizes,kk,hk=1.,fix=()):  # raised under the skin, soft at the foot, never holes
    r=np.random.default_rng(kk);h=np.zeros(s.shape,f4);m=np.zeros(s.shape,f4);I,J=np.nonzero(ok);done=[]
    for rr in [f[2] for f in fix]+list(sizes):
        if len(done)<len(fix):i,j=(int(round((v+M)/(2*M)*(N-1))) for v in(fix[len(done)][1],fix[len(done)][0]));c=P[i,j]
        else:
            for _ in range(90):
                t=r.integers(len(I));i,j=I[t],J[t];c=P[i,j]
                if all(np.linalg.norm(c-a)>.95*(rr+b)+.1 for a,b in done):break
            else:continue
        w=near(P,i,j,rr)
        if w is None:continue
        q,e=w;done.append((c,rr));e=e*(1+.13*ns(P[q],1.1/rr**.5,2));f=np.clip(1-e*e,0,1);k=hk*(.20+.16*np.exp(-rr/.3))*(.8+.4*r.random());h[q]=np.maximum(h[q],rr*k*f**1.55);m[q]=np.maximum(m[q],ss(0,.7,f))
    return h,m,done
def save_(P,C,R,S,F,mat,ok=None,**k):np.savez(A[2],P=P.astype(f4),C=np.clip(C,.004,.93).astype(np.float16),R=np.clip(R,.2,1).astype(np.float16),S=S.astype(np.float16),F=F.astype(np.float16),ok=(s<1.12) if ok is None else ok,mat=np.array(mat,f4),**k,**E);log('saved',A[0],N)

def heap():
    L=14.6;x,z=X/M*L,Y/M*L;R=np.hypot(x,z);th=np.arctan2(z,x);p=v3(x,0*x,z);an=lambda f,k:ns(v3(np.cos(th)*f,np.sin(th)*f,0*x+k*.37),1,k);lv=1.50
    Rb=10.7+.85*an(.8,1)+.45*an(2.1,2)+.22*fbm(p,.55,3,5);Hc=3.65+.60*an(.8,3)+.24*an(2.0,0);Rr=5.55+.40*an(.9,2)+.16*an(2.6,1);t=(R-Rr)/(Rb-Rr)+.05*fbm(p,.30,2,4)*ss(0,.4,R/5)
    a=wr(th+.55);press=(.5+.5*np.cos(np.clip(a/.31+.5,-2,2)*2*np.pi))**1.4*ss(.68,.5,np.abs(a+.155));Ri=Rr*(1+.030*an(3.1,2))+.20*press   # where the hand pressed the flour outwards
    q=np.clip(R/Ri,0,1.35);inn=.38+(Hc+.35-.38)*q**2.3;k=.78;y=-k*np.logaddexp(-Hc*(1-t)*(1-.20*np.clip(t,0,1))/k,-inn/k);y=y+.20*fbm(p,.20,2,1)*ss(1.15,.4,t)*ss(3,5,R);dep=0*x
    for a0,w,t0,d in((2.70,2.3,.10,.30),(1.92,1.5,.26,.22),(1.02,2.2,.16,.20),(.28,1.4,.32,.20),(-.75,2.2,.12,.25),(-2.2,2.4,.15,.25),(3.35,1.2,.42,.16)):   # places where flour slid down: a scar with a small step, loose flour below it
        a=(wr(th-a0-.06*np.sin(R*1.1+a0*3))*R+.25*ns(p,.9,1))/w;e=t-t0-.16*a*a+.02*ns(p,1.6,2);y=y-d*ss(0,.055,e)*ss(.52,.10,e)*np.clip(1.15-a*a,0,1)**.7
        b=a/(1+.55*np.clip(t-t0,0,1));g=ss(.24,.60,t-t0+.05*ns(p,1.3,2))*ss(1.17,1.0,t+.12*b*b+.05*ns(p,1.1,0))*np.clip(1.05-b*b,0,1)**.6;y=y+1.15*d*g*(1+.35*fbm(p,1.3,3,2));dep=np.maximum(dep,g)
    for j,(l,d) in enumerate(((7.6,.30),(8.7,.42),(8.3,.38))):   # four fingers drawn outwards over the rim
        a=(wr(th-1.72-(j-1)*.33+.03*(R-5.5))*R+.16*ns(p,.7,j%3))/.80;y=y-d*ss(4.0,6.0,R)*ss(l+.3,l-1.9,R+.35*a*a)*np.exp(-a*a)+.05*ss(4.8,6.2,R)*ss(l,l-1.8,R)*gs(np.abs(a),1.5,.5)+.13*d/.4*gs(R,l+.35-.25*a*a,.50)*np.exp(-a*a/1.7)
    for a0,r0 in((2.42,7.7),(2.60,8.0),(2.79,7.75)):   # three fingertips
        e=np.hypot((R-r0)/.72,wr(th-a0)*r0/.56);y=y-.24*np.clip(1-e*e,0,1)**.9+.045*gs(e,1.2,.24)
    y=.17*np.logaddexp(0,y/.17);ins=ss(.55,-.15,R-Ri);wet=ss(.74,.34,y-lv-.30*fbm(p,.9,3,7)-.12*ns(p,3.2,1))*ins;damp=ss(1.35,.55,y-lv-.28*fbm(p,.8,3,5))*ins;dry=1-.92*wet;out=ss(-.1,.25,t);log('heap')
    g=caps(p,int(70000),np.clip(.012+.55*dep*(.3+.7*ss(.35,1,t))+.30*gs(R-Rb,-.6,.6),0,1),.014,.11,3,3.4)
    g2=caps(p,1500,np.clip(.7*dep*ss(.5,1,t)+.12*gs(R-Rb,-.7,.6),0,1),.08,.21,4,2.4)*(1+.25*ns(p,6,1));rel=.040*fbm(p,.85,2,1)+.012*fbm(p,2.6,3,2)+.040*dep*ss(.0,.7,fbm(p,4.2,3,6))+.0075*ns(p,7,3)+.007*ns(p,15,1)+.005*ns(p,31,2)
    y0=y;y=y+(rel*(.45+.55*out+.5*dep)*ss(1.25,.98,t)+np.maximum(g,g2*.8))*dry;yb=y0-.010-.11*ss(-.5,.9,.7*ns(p,1.3,1)+.45*ns(p,3.6,2)+.25*ns(p,11,1));y=np.maximum(y*ss(-.02,.16,yb),.008);log('powder');P=v3(x,y,z)
    C=FLOUR*.94*(1+.030*fbm(p,.7,3,3)+.028*ns(p,11,2))[...,None];C=mix(C,BRAN,(.42*specks(p,1)*dry)[...,None]);C=C*mix(1,np.array([.90,.875,.82],f4),(damp*(1-wet))[...,None]);C=mix(C,mix(lin([203,192,167]),lin([226,219,201]),ss(-.05,-.75,y-lv+.25*fbm(p,1.1,3,2))[...,None])*(1+.05*fbm(p,2,3,6))[...,None],wet[...,None])
    ok=yb>-.006
    # the water, with rings and a dent where the jet goes in, thin rafts of dry flour, a few bubbles
    n=360;a=np.linspace(-4.75,4.75,n);u,v=np.meshgrid(a,a);j=np.hypot(u-1.0,v+.1);q=v3(u,0*u,v);h=lv+.040*np.cos(2*np.pi*j/.72)*np.exp(-j/1.3)*ss(.2,.6,j)-.18*gs(j,0,.24)+.05*gs(j,.40,.13)+.010*ns(q,.7,2)
    hy=map_coordinates(y,[(v/L*M+M)/(2*M)*(N-1),(u/L*M+M)/(2*M)*(N-1)],order=1);h=h+.11*ss(lv-.30,lv+.06,hy)**2;r=np.random.default_rng(5);bu=0*u
    for i in range(20):w=.05+.12*r.random()**2;c=r.random()*6.28;k=.5+1.1*r.random()**1.4;bu=np.maximum(bu,np.sqrt(np.clip(1-((u-1.0-k*np.cos(c))**2+(v+.1-k*np.sin(c))**2)/w**2,0,1))*w*.7)
    raft=ss(.60,.72,.45*fbm(q,2.2,3,8)+.30*ns(q,5.5,2)+.40*ss(lv-.8,lv,hy)-1.1*gs(j,0,1.5))*(bu<.001);W=v3(u,h+bu+.016*raft*(1+.5*ns(q,9,1)),v);B_=W.copy();B_[...,1]=.2;i=np.arange(n*n).reshape(n,n);rim=np.r_[i[0],i[1:,-1],i[-1,:-1][::-1],i[1:-1,0][::-1]];rq=np.stack([np.roll(rim,-1),rim,rim+n*n,np.roll(rim,-1)+n*n],-1)
    body('water',np.concatenate([W.reshape(-1,3),B_.reshape(-1,3)]),np.concatenate([quads(n,n),quads(n,n)[:,::-1]+n*n,rq]),A_=np.concatenate([v3(raft,0*u,0*u).reshape(-1,3),np.zeros((n*n,3))]))
    t=np.linspace(0,1.02,300);J=v3(14.2-13.2*t,14.6-1.0*t-11.9*t*t,-1.2+1.1*t);w=(.27-.09*t)*(1+.04*np.sin(t*90)*ss(.6,1,t));a=np.linspace(0,2*np.pi,24,endpoint=False);w=w[:,None]*(1+.14*(1-.5*t[:,None])*np.cos(2*a[None]-9*t[:,None]));body('jet',*tube(J,w,24)[:2])
    r=np.random.default_rng(8);k=230;th_=r.random(k)*6.283;R_=np.interp(th_,np.linspace(0,6.283,361),np.array([Rb[np.argmin(np.hypot(X-.8*np.cos(a),Y-.8*np.sin(a)).ravel())//N,np.argmin(np.hypot(X-.8*np.cos(a),Y-.8*np.sin(a)).ravel())%N] for a in np.linspace(0,6.283,361)[::12]]).repeat(12)[:361])+.05+4.6*r.random(k)**2.4;e=.030+.026*r.pareto(1.9,k).clip(0,5)
    a,b=np.meshgrid(np.linspace(0,np.pi,7),np.linspace(0,2*np.pi,10,endpoint=False),indexing='ij');q=v3(np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b));B=[];T_=[]
    for i in range(k):c=q*e[i]*(1+.35*ns(q*1.0+i*3.1,1.6,1))[...,None]*np.array([1,.72,1]);T_.append(quads(7,10,True)+70*i);B.append((c+np.array([R_[i]*np.cos(th_[i]),e[i]*.6,R_[i]*np.sin(th_[i])])).reshape(-1,3))
    body('bits',np.concatenate(B),np.concatenate(T_),np.tile(FLOUR*.93,(70*k,1)))
    save_(P,C,mix(.96,.30,wet),.75-.25*wet,1-wet,(.075,1,.82,.64,.12,.55,.016,16,0),ok=ok,dust=np.array([1/10.6,1/10.6,.90,1.95,.50,.27,.60,12.,.60,.80],f4),al=ss(-.006,.085,yb+.02*ns(p,9,1)*ss(0,.05,yb)))

def fold():  # Y points to the viewer; the far side has been pulled up and laid over to the front
    o=dict(pf=profile(4.7,1.7,2.35,2.5,.90),Lx=9.4,Lz=12.2,n=2.25,w=.050,fall=.06);P=base(X,Y,o);n=nrm(P);P=P+n*((.34*fbm(P,.13,2,1)+.12*fbm(P,.36,2,2))*ss(1.05,.8,s))[...,None]
    a,b=12.4,15.4;u,v=X*a,Y*b;ub=u/11.2+.16;yl=6.3-9.6*np.abs(ub)**2.7-3.1*ub+.34*np.sin(u*.40+.9)+.14*np.sin(u*.95);yr=yl.copy();go=float(A[3]) if len(A)>3 else 1.;back=-b*np.sqrt(np.clip(1-X*X,0,1));yl=mix(np.minimum(back+1.6,yl),yl,go);dy=np.gradient(yl,axis=1)/np.gradient(u,axis=1);nl=np.sqrt(1+dy*dy);d=(v-yl)/nl;w=2.9;g=np.clip(d/w,0,1);jj=v3(u*.8+v*.3,0*u,0*u)
    edge=ss(1.0,.84,s);T=(2.35+1.0*(1-go)+1.5*go*(1-go))*(1+.16*ns(jj,.28,2)+.08*ns(jj,.8,1))*(.72+.28*ss(1,.4,np.abs(ub)));K=[0,.12,.26,.40,.54,.66,.76,.88,1]
    U=PchipInterpolator(K,[1,.985,.87,.57,.22,.0,-.05,-.02,0])(g);Lt=PchipInterpolator(K,[0,.62,1.25,1.52,1.28,.70,.42,1.05,1.75])(g)*(1+.15*ns(jj,.5,3))-w*.74*g
    up=np.where(d<0,.66+.34*np.exp(np.minimum(d,0)/4.5),np.where(d>w,-.02*np.exp(-np.maximum(d-w,0)/1.2),U))*T;fw=np.where(d<0,0,np.where(d>w,(1.75-w*.74)*np.exp(-np.maximum(d-w,0)/2.6),Lt))
    n=nrm(P);tz=v3(-dy/nl,0*u,1/nl);tz=nn(tz-n*(tz*n).sum(-1,keepdims=True));P=P+n*(up*edge)[...,None]+tz*(fw*edge)[...,None];P[...,1]-=.45*gs(d,.35*w,1.6)*ss(.9,.2,np.abs(ub));P=np.stack([gaussian_filter(P[...,i],N/300) for i in range(3)],-1).astype(f4);log('fold')
    if go<1:np.savez(A[2],P=P,yl=yl[0]/b,yr=yr[0]/b,w=w/b);return   # on its way over: only the shape, and where its edge is
    # soft lines run to where the hand held the edge
    ph=np.arctan2(u-.6,15.-v)+.05*fbm(P,.14,2,3);ro=np.hypot(u-.6,15.-v);l1=ns(v3(ph*6.0,ro*.055,0*u+.4),1,1);l2=ns(v3(ph*13,ro*.075,0*u+1.4),1,2);en=ss(.2,-2.2,d)*ss(1.0,.74,s)*(.40+.75*ss(-9,3,v))*(.45+.75*ss(-.5,.6,fbm(P,.18,2,6)));fr=ss(.3,3.,d-w)*ss(1.0,.75,s)
    h=en*(.16*l1-.12*gs(l1,0,.24)+.055*l2-.05*gs(l2,0,.20))+fr*(.05*l1+.03*l2);P=P+nrm(P)*h[...,None];n=nrm(P);ok=((d<-.5)|(d>w+.7))&(s<.84)
    b,m,done=bubbles(P,ok,[1.55,1.2,1.0,.8,.72,.66,.6,.55,.5,.46,.42,.4,.38,.36,.34,.32,.3]+list(.07+.20*np.random.default_rng(3).random(260)**3),29,fix=((-.50,.27,1.75),(.47,-.10,1.30)));log('bubbles',len(done));bu=np.zeros(s.shape,f4);tear=bu.copy()
    for (c,rr),a0 in((done[4],.6),(done[10],2.4)):   # two that have just burst: a torn window in the raised skin
        c2=c+.26*rr*np.array([np.cos(a0),0,np.sin(a0)]);e=np.linalg.norm(P-c,axis=-1)/rr;dp=P-c2;e2=np.hypot(np.hypot(dp[...,0]*.62+dp[...,2]*.45,dp[...,2]*1.15-dp[...,0]*.55),dp[...,1])/(.42*rr)*(1+.34*ns(P,1.5,1)+.22*ns(P,4.2,2));k=ss(1.12,.72,e2)*(e<1.3);b=mix(b,.02*rr,k);tear=np.maximum(tear,gs(e2,1.12,.13)*(e<1.3)*ss(-.5,.5,ns(P,2.6,0)));bu=np.maximum(bu,k)
    P=P+n*(b+.013*tear+.016*fbm(P,1.5,2,3)+.0065*ns(P,4.2,1)+.004*ns(P,9,2)+.0022*ns(P,17,0))[...,None];F=.16*ss(.45,1.1,fbm(P,.32,3,9)+.30*ns(P,6,2)+.30*ns(P,14,1))+.45*ss(1.3,.1,P[...,1])*ss(-.2,.7,ns(P,7,3)*.6+fbm(P,1.2,2,2))
    mo=fbm(P,.42,3,14);m2=fbm(P,1.3,3,15);C=skin(P,CREAM*(1+(.055*mo+.03*m2)[...,None]*np.array([.7,1.0,1.7],f4)),F,1);C=mix(C,CREAM*np.array([1.0,.985,.95],f4),(m*.6)[...,None]);C=mix(C,CREAM*np.array([.90,.85,.75],f4),(bu*.6)[...,None])
    save_(P,C,.43-.10*m-.12*bu+.35*F+.11*fbm(P,.38,3,4)+.05*m2,.80+.12*m,F,(.24,1,.78,.55,.45,.10,.010,9,.24),yl=yl[0]/b)

def ringpath(k0,k1,turns,n,turn0=0.):  # the cane goes round and round, 3.6 cm of straight on either side
    t=np.linspace(0,1,n);k=k0+(k1-k0)*t;f=t*turns+turn0;r,h=wall(k*1.22);per=14.4+2*np.pi*r;S_=(f%1)*per;q=np.pi*r;o=np.zeros((n,3))
    for lo,a0,cx,st in((0,0,3.6,0),(q/2,None,3.6,-1),(q/2+7.2,np.pi/2,-3.6,0),(q*1.5+7.2,None,-3.6,1),(q*1.5+14.4,-np.pi/2,3.6,0)):
        m=S_>=lo;b=(S_-lo)
        if a0 is None:o[m]=v3(cx+st*b,h,-st*r)[m]
        else:a=a0+b/r;o[m]=v3(cx+r*np.cos(a),h,r*np.sin(a))[m]
    return o,k,r
def wall(q):a=(q-3.2)/3.2;return np.where(q<3.2,q,np.where(a<1.2,3.2+3.2*np.sin(np.clip(a,0,1.2)),6.182+(q-7.04)*.362)),np.where(q<3.2,0,np.where(a<1.2,3.2*(1-np.cos(np.clip(a,0,1.2))),2.04+(q-7.04)*.932))+.6
def basket():
    kq=np.sin(np.pi/2*np.minimum(s/1.08,1))/np.maximum(s/1.08,1e-6);x,z=X/M*12.7*kq,Y/M*9.05*kq;cx=np.clip(x,-3.6,3.6);e=np.hypot(x-cx,z);p=v3(x,0*x,z);th=np.arctan2(z,x-cx+1e-6);rr=7.28*(1+.010*ns(v3(np.cos(th)*2,np.sin(th)*2,x*.3),1,1));top=7.15
    b=np.clip(e/rr,0,1.3);y=top+3.35*np.clip(1-b**2.7,0,1)**.58*(1-.12*(x/11.4)**2)+.32*fbm(p,.13,2,1)*ss(1,.6,b)+.11*fbm(p,.33,2,2)*ss(1,.7,b)-np.clip(b-1,0,1)*22;P=v3(x,y,z);n=nrm(P);log('dome')
    pr=.45+.55*ss(-.5,.5,ns(v3(x*.3,z*.3,0*x),1,2));q=y-top;rg=gs(q,1.05+.10*ns(p,.5,1),.20)*pr+.6*gs(q,2.12+.10*ns(p,.5,2),.16)*pr**2*ss(.35,.75,b);P=P+n*(-.12*rg+.05*gs(q,1.6,.2)*pr)[...,None]   # pressed by the rings while it was lower
    ok=b<.80;h,m,done=bubbles(P,ok,[1.35,1.1,.9,.75,.62,.5,.42,.38,.33,.3,.27,.25,.22,.2,.2,.18],35,.55)
    pn=.55*ns(P,6.5,2)+.55*ns(P,14,1)+.3*ns(P,28,3);ck=np.abs(ns(P+.12*ns(P,2.5,1)[...,None],2.3,1));F=ss(-.60,.70,1.05*fbm(P,.22,3,4)+.35*fbm(P,1.1,2,6)+.55*ss(.66,.95,b)+.55*rg+.05)*(.38+.78*ss(-.5,.6,pn));F=np.clip(F*(1-.55*gs(ck,0,.07)*ss(-.3,.5,fbm(p,.4,2,9)))*(1-.45*m*ss(.1,.6,ns(p,1.1,1)+.4)),0,1)
    P=P+nrm(P)*(h+.012*fbm(P,1.6,2,2)+.020*F*(1+.6*ns(P,12,2))+.007*ns(P,7,1)+.004*ns(P,18,2))[...,None];C=skin(P,CREAM*np.array([.965,.945,.91],f4),F,2);C=mix(C,CREAM*np.array([1.01,1.0,.96],f4),(m*.35*(1-F))[...,None]);cane()
    save_(P,C,.72+.22*F-.05*m,.55+0*F,F,(.20,1,.68,.42,.28,.22,.010,14,0),ok=(b<1.013)&(s<1.08))
def cane():
    n=9000;o,k,r=ringpath(.6,10.42,10,n,.62);i=np.arange(n);tl=np.linspace(0,1,n);o[:,1]+=.012*np.sin(i*.014);w=.580*(1+.03*np.sin(i*.009+1));e=ss(1,.982,tl);o[:,1]-=1.12*(1-e)**1.3;w=w*(.55+.45*e);V,Q,U=tube(o,w,40);l=U[...,0];a=U[...,1];R_=np.random.default_rng(9)
    c=v3(l*.10,0*l,np.floor(l/57.));t=np.clip(.47+.95*(R_.random(40)[((l+17)/43.).astype(int)]-.5)+.34*ns(c,1,1)+.24*ns(v3(l*.33,a*.2,0*l),1,2)+.26*(R_.random(500)[(l/6.5).astype(int)]-.5),0,1);fi=ns(v3(l*.35,np.cos(a)*7,np.sin(a)*7),1,3)+.7*ns(v3(l*.6,np.cos(a)*15,np.sin(a)*15),1,1)
    rows=np.array([[228,206,166],[208,176,126],[178,142,96],[136,102,66]]);C=lin(np.stack([np.interp(t,[0,.35,.7,1],rows[:,i]) for i in range(3)],-1))*(1+.20*fi+.11*ns(v3(l*.8,np.cos(a)*26,np.sin(a)*26),1,2))[...,None];C=C*(1-.45*ss(.75,1.05,ns(v3(l*.9,np.cos(a)*2,np.sin(a)*2),1,0)))[...,None]
    inn=(V[...,1]*0+1)*0;ce=np.clip(o[:,0],-3.6,3.6);rad=nn(v3(o[:,0]-ce,0*ce,o[:,2]));dv=(V-o[:,None])/w[:,None,None];ins=-(dv*rad[:,None]).sum(-1);hi=dv[...,1];gap=gs(np.abs(hi),1,.30)
    pn=.6*ns(V,2.2,1)+.5*ns(V,7,2)+.35*ns(V,16,3);F=np.clip(.86*ss(.20,1.25,gap*(.86+.35*ss(-.2,.5,ins)+.30*ss(5,8.6,k)[:,None])+.55*ss(-.35,.95,ins)+.42*pn-.02)+.30*ss(.4,1.3,ss(9.3,9.6,k)[:,None]*(hi*.35+ins*.65)*.7+.75*pn),0,1);V=V+dv*(.022*fi+.020*F*(1+.5*pn))[...,None];C=mix(C,FLOUR*.97,(F*.90)[...,None]);wo=ss(9.35,9.6,k)[:,None]*ss(-.1,.75,hi)*ss(-.25,.75,.7*ns(V,.55,2)+.5*ns(V,1.9,1)+.25*fi);C=mix(C,lin([232,214,180])*(1+.10*fi)[...,None],(wo*.62*(1-F))[...,None]);nk=ss(.62,.9,ns(V,1.05,3)+.35*ns(V,4,2))*ss(9.35,9.6,k)[:,None];V=V-dv*(.075*nk)[...,None];C=C*(1-.30*nk)[...,None];body('cane',V,Q,C,v3(.60+.34*F,F,0*F));log('cane')

XB=float(A[3]) if len(A)>3 else .17   # how far the blade has come
def cut_():
    P=base(X,Y,DOUGH);n=nrm(P);P=P+n*((.36*fbm(P,.12,2,1)+.12*fbm(P,.34,2,2))*ss(1.06,.8,s))[...,None];n=nrm(P);d,w,q=cut(X,Y);g=np.clip(d/np.maximum(w,1e-4),0,1);D=(XB-X)*DOUGH['Lx'];Lz=DOUGH['Lz']
    pw=ss(-.05,.4,D)*(.10+.90*(1-np.exp(-np.maximum(D,0)/1.9)));qo=np.clip(q,0,1)**1.35;op=qo*pw;wo=1.75*op;wc=w*Lz*(q>0);dep=1.45*np.clip(q,0,1)**.7*pw*(.40+.60*qo)
    K=[0,.05,.16,.32,.50,.68,.85,.95,1];lf=PchipInterpolator(K,[0,.01,.09,.27,.47,.70,.90,.99,1])(g);dv=PchipInterpolator(K,[0,.15,.47,.85,1,.84,.46,.14,0])(g);a=np.where(d<0,-d,np.where(d>w,d-w,0));side=np.where(d<0,1.,-1.);IN=(d>0)&(d<w)&(q>0)
    Xc,Yc=closed(X,Y);ws=W0*np.clip(1-(np.abs(X-.01)/XE)**2,0,1)**.62+.004;Yc=mix(Y,Yc-(w-ws)/2*np.exp(-a/.30)*(q>0),ss(-.9,.05,D));ij=[(Yc+M)/(2*M)*(N-1),(Xc+M)/(2*M)*(N-1)];P,n=(np.stack([map_coordinates(f[...,i],ij,order=1,mode='nearest') for i in range(3)],-1).astype(f4) for f in(P,n))
    fw=np.where(IN,wo*(lf-.5),-side*wo/2*np.exp(-a/.26)*(q>0));up=np.where(IN,-dep*dv+.05*op*np.maximum(ss(.07,0,g),ss(.93,1,g)),op*(.05*np.exp(-a/.02)+.15*np.exp(-a/.13)))
    tz=v3(0*X,0*X,0*X+1);tz=nn(tz-n*(tz*n).sum(-1,keepdims=True));P=(P+n*up[...,None]+tz*fw[...,None]).astype(f4);log('cut')
    Q0=base(Xc,Yc,DOUGH);k=rings(Xc,Yc)+.13*fbm(Q0,.22,2,2)+.06*fbm(Q0,.9,2,3);li=np.floor(k+.5);ad=k-li;r1=np.random.default_rng(31).random(64)[np.clip(li.astype(int),0,63)]*2-1;gr=.55*ns(Q0,8,2)+.55*ns(Q0,17,1)+.45*ns(Q0,31,3)
    wl=np.maximum(.115+.05*fbm(Q0,.4,2,8)+.02*r1+.030*gr,.03);am=.30+.85*ss(-.65,.55,fbm(Q0,.20,3,28)+.30*r1);ln=am*np.exp(-np.abs(ad/wl)**1.7)+.22*gs(ad,.20,.13)*ss(.0,.8,fbm(Q0,.5,2,12))
    F=np.clip((1-np.exp(-2.0*(ln+.09+.16*ss(-.3,.8,fbm(Q0,.26,3,30)))*np.exp(1.05*gr)))-.05,0,1)*ss(1.05,.97,s);IK=IN*ss(0,.45,D);F=F*(1-IK);top_=ss(1.02,.9,s)
    ok=(~IN)&(s<.84)&(a>.06);h,m,done=bubbles(P,ok,[.85,.65,.5,.42,.36,.33,.3,.28,.25,.22,.2,.2,.18]+list(.07+.12*np.random.default_rng(4).random(40)),43,.8)
    # inside: moist, drawn out between the two sides, small open bubbles stretched the same way
    v=v3(P[...,0],g*1.6,0*g);st=ns(v3(P[...,0]*2.2+.5*ns(v,.8,2),g*1.0,0*g),1,1);pi_=np.clip((ns(v3(P[...,0]*2.6,g*3.6,0*g+2),1,2)-.45)/.5,0,1);ie=IN*ss(0,.14,g)*ss(1,.86,g)*ss(.1,1.2,D);hi=(.022*st-.085*pi_+.008*ns(v3(P[...,0]*7,g*4,0*g),1,3))*ie
    P=P+n*(mix(h+.020*F*(1+.5*gr)+.010*ln+.005*ns(P,7,1)+.004*ns(P,15,2),hi,IK)*top_)[...,None];C=skin(P,CREAM*np.array([.985,.965,.925],f4),F,3);C=mix(C,CREAM*np.array([1.0,.975,.925],f4)*(1-.14*pi_+.03*st)[...,None],(IK*.88*ss(0,.10,np.minimum(g,1-g)))[...,None])
    if abs(XB)<1:blade(P,d,w)
    save_(P,C,mix(.60+.32*F-.10*m,.32+.04*st,IK),mix(.62,.95,IK),F,(.24,1,.68,.42,.42,.14,.010,12,.0))
def blade(P,d,w):
    # the lame: a razor blade on a flat steel stick with a wooden handle. Its corner is in the dough
    at=lambda x:(lambda c:P[np.argmin(np.abs(d[:,c]-w[:,c]/2)),c])(np.argmin(np.abs(X[0]-x)));p0=at(XB);t=nn(at(XB+.05)-at(XB-.10));t[1]*=.5;t=nn(t);cy,sy=np.cos(YAW),np.sin(YAW);W=lambda v:np.array([v[0]*cy-v[2]*sy,v[1],v[0]*sy+v[2]*cy])   # from the picture's directions into the dough's own
    e1=nn(W((.60,.72,.26) if YAW<-1 else(.68,.60,.32)));e2=nn(t-e1*(t@e1));m=np.cross(e1,e2);o=p0-np.array([0,.55,0])-e2*.95   # corner of the blade below the skin
    nu,nv=211,106;u,v=np.meshgrid(np.linspace(0,4.2,nu),np.linspace(-1.05,1.05,nv));bend=lambda u:.34*(1-((u-2.1)/2.1)**2);Pb=o+e1*u[...,None]+e2*v[...,None]+m*bend(u)[...,None]
    hole=(np.abs(v)<.13)&(np.abs(u-2.1)<1.55)|(np.hypot(u-2.1,v)<.30)|(np.hypot(u-.95,v)<.22)|(np.hypot(u-3.25,v)<.22)|((np.abs(v)>.62)&((u<.16)|(u>4.04)));q=quads(nv,nu);kp=~hole.ravel()[q].any(1);be=ss(.80,.86,np.abs(v));body('blade',Pb,q[kp],np.stack([mix(.62,.80,be)]*3,-1),v3(mix(.24,.13,be),0*u,0*u))
    l=np.linspace(.35,6.4,120);sd=gaussian_filter(np.where((l>.95)&(l<3.25),1,-1)*.045,3);K=o+e1*l[:,None]+m*(np.where(l<4.2,bend(l),bend(np.array(4.2)))+sd)[:,None];S_=np.stack([K+e2*h+m*z for z,h in((-.03,-.17),(-.03,.17),(.03,.17),(.03,-.17))],1);body('steel',S_,quads(120,4,True),np.full((480,3),.66),np.tile([.30,0,0],(480,1)))
    l=np.linspace(0,1,460);r=.66*np.sqrt(np.clip(1-((l-.018)/.018)**2,0,1))*(l<.018)+.66*(l>=.018)*(1-.16*gs(l,.10,.05)+.05*np.sin(l*5));hd=o+e1*(5.0+l[:,None]*13)+m*bend(np.array(4.2));V,Q,U=tube(hd,np.maximum(r,.02),72,up=m);l=U[...,0];c,z=np.cos(U[...,1])*.66,np.sin(U[...,1])*.66
    w1=ns(v3(l*.10,c*1.6,z*1.6),1,1);w2=ns(v3(l*.35,c*9,z*9),1,2);body('wood',V,Q,mix(lin([176,122,74]),lin([128,80,44]),ss(-.5,.7,np.sin(w1*7)*.5+.5*w2)[...,None])*(1+.10*ns(v3(l*1.2,c*22,z*22),1,3))[...,None],v3(.42+.08*w2,0*l,0*l))
YAW=float(A[4]) if len(A)>4 else -1.2   # as in light5.py
dict(heap=heap,fold=fold,basket=basket,cut=cut_)[A[0]]()
