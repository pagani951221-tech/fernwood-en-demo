# Writes what the page loads into m/. python src/make.py loaf <loaf.npz from loaf5.py> <start of the names of light5.py's files> | python src/make.py crumb
# Everything is computed on a disc: s=0 is the top of the loaf, s=1 the edge it stands on, s=S1 the middle of the base. Units are centimetres.
import sys,os,gzip,time
import numpy as np,cv2
from scipy.ndimage import map_coordinates,gaussian_filter,zoom
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
A=sys.argv[1:];N=next((int(a) for a in A if a.isdigit()),2048);OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','m')+os.sep
S1=1.14;M=1.16;f4=np.float32;t0=time.time()
log=lambda *a:print(f'{time.time()-t0:5.1f}s',*a,flush=True)
R=np.random.default_rng(11)
VOL=[R.random((48,48,48),f4)*2-1 for _ in range(4)]
def ns(p,f,k=0,o=3):  # smooth 3D noise, about -1..1
    q=np.moveaxis(np.asarray(p,f4),-1,0)*np.reshape(np.broadcast_to(np.asarray(f,f4),(3,)),(3,)+(1,)*(p.ndim-1))+np.array([k*7.3,k*3.1,k*5.7],f4).reshape((3,)+(1,)*(p.ndim-1))
    return map_coordinates(VOL[k%4],q,order=o,mode='grid-wrap',prefilter=False)*(2.4 if o==3 else 1)
def fbm(p,f,n=4,k=0,g=.5):
    s=0;a=1;t=0
    for i in range(n):s=s+a*ns(p,np.asarray(f)*2.03**i,k+i);t+=a;a*=g
    return s/t*1.5
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*t

# ---- shape
def profile(H,yb,top,bot,foot):  # outline of the half loaf by arc length: top -> foot -> middle of the base
    t=np.linspace(0,np.pi,4000);c,s=np.cos(t),np.sin(t);r=np.where(c>0,np.abs(s)**(2/top),np.abs(s)**(2/bot));y=np.where(c>0,yb+(H-yb)*np.abs(c)**(2/top),yb-yb*np.abs(c)**(2/bot))
    i=np.argmin(np.where(t>np.pi/2,np.abs(r-foot),9)+0);k=np.arange(4000)<=i;d=np.r_[0,np.cumsum(np.hypot(np.diff(r*11),np.diff(y)))];s1=d/d[i];b=np.where(k,s1,1+(1-r/foot)*(S1-1));return lambda q:(np.interp(q,b,r),np.interp(q,b,y))
def base(X,Y,o):  # position on the smooth body
    s=np.hypot(X,Y);c,z=np.where(s>1e-6,X/np.maximum(s,1e-6),1),np.where(s>1e-6,Y/np.maximum(s,1e-6),0);r,y=o['pf'](s);n=o['n'];k=(np.abs(c)**n+np.abs(z)**n)**(-1/n)  # a little fuller than an ellipse
    a=np.arctan2(z,c);k=k*(1+o['w']*(.5*np.sin(2*a+.7)+.6*np.sin(3*a+2.2)+.35*np.sin(5*a+.4)))
    P=np.stack([o['Lx']*r*c*k,y,o['Lz']*r*z*k],-1);P[...,1]*=1-o['fall']*(P[...,0]/o['Lx'])**2+.012*P[...,0]/o['Lx'];return P.astype(f4)
LOAF=dict(pf=profile(9.7,3.5,2.05,2.5,.80),Lx=13.6,Lz=9.4,n=2.12,w=.016,fall=.15)
DOUGH=dict(pf=profile(6.5,2.6,2.2,2.7,.86),Lx=13.7,Lz=9.7,n=2.1,w=.012,fall=.10)
XE=.63;W0=.31
def cut(X,Y):  # distance from the slash, opening width there, how open it is
    yc=.015-.17*X*X+.012*np.sin(X*9);e=np.clip(1-(np.abs(X-.01)/XE)**2,0,1);q=e**.95;w=W0*e**.62*(1+.09*np.sin(X*13+1)+.05*np.sin(X*31))+.004;return Y-yc,w,q
def rowY(X,Y):
    yc=.015-.17*X*X+.012*np.sin(X*9);w=np.maximum(cut(X,Y*0)[1],.035);E=np.sqrt(np.maximum(S1*S1-X*X,1e-6));lo,hi=-np.minimum(E,.75),np.minimum(E,.95);k=ss(1.02,.80,np.abs(X));e=.30*np.minimum(1,hi/.6)
    y=np.where(Y<=0,yc+(lo-yc)*np.clip(Y/lo,0,1),np.where(Y<e,yc+w*np.clip(Y/e,0,1),yc+w+(hi-yc-w)*np.clip((Y-e)/np.maximum(hi-e,1e-6),0,1)));y=np.where((Y<lo)|(Y>hi),Y,y);return Y+(y-Y)*k
def save(I,name,w,q):  # webp is for browsers that cannot read avif
    if w and w!=I.width:I=I.resize((w,w),1)
    I.save(OUT+name,quality=q,**({'method':6} if name.endswith('webp') else {'speed':3}));log(name,I.size,os.path.getsize(OUT+name)//1024,'KB')
def nrm(P):
    a=np.gradient(P,axis=1);b=np.gradient(P,axis=0);n=np.cross(b,a);n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9);return n
def closed(X,Y):  # where a point of the baked skin sat before the slash opened
    d,w,q=cut(X,Y);f=np.exp(-np.maximum(0,np.where(d<0,-d,d-w))/.30);mid=w/2
    sh=np.where(d<0,mid*f,np.where(d>w,-mid*f,mid-d*.985));return X,Y+sh
def rings(X,Y):  # coil number of the oval basket
    x,z=X*16.2,Y*13.2;return np.hypot(np.maximum(np.abs(x)-3.6,0),z)/1.22
def grid(n):
    a=np.linspace(-M,M,n,dtype=f4) if n>600 else None;return np.meshgrid(a,a)

def disc(G):  # the points of the page's net on the disc
    a=np.linspace(-1,1,G);u,v=np.meshgrid(a,a);r_=np.where(np.abs(u)>np.abs(v),u,v);ph=np.where(np.abs(u)>np.abs(v),np.pi/4*np.divide(v,u,out=np.zeros_like(u),where=np.abs(u)>1e-9),np.pi/2-np.pi/4*np.divide(u,v,out=np.zeros_like(u),where=np.abs(v)>1e-9));gx,gy=r_*np.cos(ph)*S1,r_*np.sin(ph)*S1;gx=gx*(1-.4*ss(1.02,.7,np.hypot(gx,gy))*(1-(gx/S1)**2));gy=rowY(gx,gy);return gx,gy,np.maximum(np.abs(u),np.abs(v))>1-1e-6   # more columns where the ear is
def pack16(a):  # second difference along the row, difference down the columns, split into byte planes: shrinks well
    e=np.diff(np.diff(a,axis=1,prepend=0),axis=1,prepend=0);e=np.diff(e,axis=0,prepend=0);z=(e&65535).astype(np.uint16);z=np.where(z&32768,((65535-z)*2+1),z*2).astype(np.uint16);b=z.ravel().view(np.uint8);return b[::2].tobytes()+b[1::2].tobytes()
qz=lambda a:np.round((a+16)/32*8192).astype(np.int32)

EX=.807   # exposure of light5.py's linear light on the page
def film(x):  # straight in the middle, soft shoulder, a little toe. The same curve is FILM in scene.js
    x=.18*(np.maximum(x*EX,0)/.18)**1.12;x=np.where(x<.55,x,.55+.45*(1-np.exp(-(x-.55)/.45)));l=(x*[.2126,.7152,.0722]).sum(-1,keepdims=True);return np.clip(l+(x-l)*.96,0,1)
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,.0031308)**(1/2.4)-.055)
def loaf():  # the sculpt of loaf5.py and its light from light5.py -> what the page loads
    from PIL import Image
    D=np.load(A[1]);P=D['P'];N=len(P);px=2*M/(N-1);X,Y=grid(N);G=257;d,w,q=cut(X,Y);so=gaussian_filter(P,(N/G*.9,N/G*.9,0));hd=((P-so)*nrm(so)).sum(-1)
    k=(np.exp(-np.abs(d)/.012)*np.minimum(1,3*q))[...,None];Pm=mix(gaussian_filter(P,(N/G*.35,N/G*.35,0)),gaussian_filter(P,(.8,1.6,0)),k);log('smooth')   # the torn edge stays sharp
    gx,gy,rim=disc(G)
    pi=[(gy+M)/px,(gx+M)/px];V=np.stack([map_coordinates(Pm[...,i],pi,order=1) for i in range(3)],-1);V[rim]=[0,0,0];V[...,1]=np.maximum(V[...,1],0)
    dg,wg,qg=cut(gx,gy);gg=np.clip(dg/wg,0,1)
    # file: positions of the baked loaf, share of the slash. The dough is in dough.bin, see dough.py
    raw=b''.join(pack16(qz(a[...,i])) for a in(V,) for i in range(3))+(np.where((dg>0)&(dg<wg)&(qg>0),gg,0)*255).astype(np.uint8).tobytes()
    li={v:np.load(A[2]+v+'-light.npy').astype(f4) for v in 'dm'};LM=float(max(np.percentile(a,99.97) for a in li.values()))
    z=gzip.compress(raw,9);open(OUT+'loaf.bin','wb').write(np.array([G,int(S1*1000),int(M*1000),round(LM*1000)],np.uint32).tobytes()+z);log('mesh',G,len(z)//1024,'KB, light up to',round(LM,2))
    im8=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    # colour and light of the crust, desktop and phone; webp for browsers that cannot read avif
    I=im8(srgb(D['C'].astype(f4)));save(I,'skin.avif',0,52);save(I,'skin-s.avif',1536,48);save(I,'skin-s.webp',1536,60)
    for v,w_,q_ in(('d',0,50),('m',1536,50)):I=im8(srgb(np.stack([gaussian_filter(li[v][...,i],.6) for i in range(3)],-1)/LM));save(I,f'light-{v}.avif',w_,q_);save(I,f'light-{v}.webp',1280,60)
    # slope along u, slope along v, flour, roughness
    sc=16.;enc=lambda a:np.clip(a/sc/1.4*.5+.5,0,1);I=im8(np.vstack([np.hstack([enc(np.gradient(hd,axis=1)/px),enc(np.gradient(hd,axis=0)/px)]),np.hstack([D['F'].astype(f4),D['R'].astype(f4)])]));save(I,'loaf.avif',2048,42);save(I,'loaf-s.avif',1536,38);save(I,'loaf-s.webp',1536,45)
    # the table round the closed loaf as a share of its plain colour, and the crumbs with their light on them
    for v in 'dm':
        g_=np.load(A[2]+v+'-ground.npz');I=im8(srgb(g_['ground'].astype(f4)/g_['ref']/1.5));save(I,f'table-{v}.avif',0,68);save(I,f'table-{v}.webp',0,74)
        z=gzip.compress(np.round(g_['P']*1000).astype(np.int16).T.tobytes()+(srgb(film(g_['C']))*255+.5).astype(np.uint8).T.tobytes(),9);open(OUT+f'crumbs-{v}.bin','wb').write(z);log('crumbs',len(g_['P'])//48,len(z)//1024,'KB',g_['ref'].round(3))

def crumb(n=128):  # a block of open crumb that repeats: distance to the bread, cells of very different size pressed against each other
    r=np.random.default_rng(5);C=[];rad=[]
    for tgt,cnt in((.150,7),(.110,16),(.078,40),(.052,120),(.035,420),(.023,1500)):
        t=0
        while cnt and t<60000:
            t+=1;p=r.random(3);q=tgt*(.8+.45*r.random())
            if C:
                dd=np.array(C)-p;dd-=np.round(dd)
                if (np.linalg.norm(dd,axis=1)<(np.array(rad)+q)*(.80 if tgt>.07 else .90)).any():continue
            C.append(p);rad.append(q);cnt-=1
    C=np.array(C);rad=np.array(rad);log('cells',len(C),'fill',(4/3*np.pi*rad**3).sum())
    a=(np.arange(n)+.5)/n;gz,gy,gx=np.meshgrid(a,a,a,indexing='ij');p=np.stack([gx,gy,gz],-1).astype(f4)
    def pn(k,f):  # noise that repeats with the block
        v=np.random.default_rng(k).random((f,f,f)).astype(f4)*2-1;return map_coordinates(v,[gz*f,gy*f,gx*f],order=3,mode='grid-wrap',prefilter=False)*2.4
    p=p+np.stack([pn(1,5),pn(2,5),pn(3,5)],-1)*.050+np.stack([pn(4,13),pn(5,13),pn(6,13)],-1)*.012
    best=np.full((n,n,n),9,f4);ax=[np.random.default_rng(9).normal(size=(len(C),3)),1+(.35+.55*(rad>.06))*np.random.default_rng(10).random(len(C))]
    for c,q,v,e in zip(C,rad,ax[0]/np.linalg.norm(ax[0],axis=1,keepdims=True),ax[1]):
        w=int(q*2.3*n)+6;ix=[(np.arange(int(c[k]*n)-w,int(c[k]*n)+w+1))%n for k in(2,1,0)] if w*2+1<n else [np.arange(n)]*3;I=np.ix_(*ix);dd=p[I]-c;dd-=np.round(dd);al=(dd*v).sum(-1);l=np.sqrt(np.maximum((dd**2).sum(-1)-al*al,0)+(al/e)**2);best[I]=np.minimum(best[I],l*(1+.0)-q*.97)
    d=best;log('open',(d<0).mean())
    im=np.clip(d/.10*.5+.5,0,1);sheet=np.vstack([np.hstack([im[y*12+x] if y*12+x<n else im[0]*0 for x in range(12)]) for y in range(11)])
    from PIL import Image
    I=Image.fromarray((sheet*255+.5).astype(np.uint8));save(I,'crumb.avif',0,55);save(I,'crumb.webp',0,60)
if 'loaf' in A:loaf()
if 'crumb' in A:crumb()
