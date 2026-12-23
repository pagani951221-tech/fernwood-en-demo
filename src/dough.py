# What the page loads for the four stops before the oven. python src/dough.py <folder with the npz of dough5.py and the pictures of light5.py> shape|m|d
# shape: the shapes, m/dough.bin (and m/loaf.bin without the old dough). m, d: every picture is thrown back from its camera onto the page's own net,
# so that the page at rest gives the same pixels again: m/t1..t4-<v> dough, g1..g4-<v> table, cane-<v> basket, parts-<v> water, jet, blade and its shadow
import os,sys,gzip
H=os.path.dirname(os.path.abspath(__file__));exec(compile(open(H+'/make.py',encoding='utf8').read().split('def loaf():')[0],'make.py','exec'))
from PIL import Image
D=A[0].rstrip('/\\')+'/';TOP=1.5;im8=lambda a:Image.fromarray((np.clip(srgb(np.clip(a,0,TOP)/TOP),0,1)*255+.5).astype(np.uint8))   # light, 1.5 is white
nn=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def at(I,x,y):n=len(I);ij=[(y+M)/(2*M)*(n-1),(x+M)/(2*M)*(n-1)];return np.stack([map_coordinates(I[...,i],ij,order=1,mode='nearest') for i in range(I.shape[-1])],-1).astype(f4)
soft_=lambda P,k:np.stack([gaussian_filter(P[...,i],k) for i in range(3)],-1).astype(f4)
FLIP=8.75   # the dough lies in the basket upside down
def push(X,XB):D_=(XB-X)*DOUGH['Lx'];return ss(-.05,.4,D_)*(.10+.90*(1-np.exp(-np.maximum(D_,0)/1.9)))   # how far the cut is open, as in dough5.py and pw() in scene.js

def shape():
    gx,gy,rim=disc(257);s=np.hypot(gx,gy);S={}
    q=np.load(D+'heap.npz');k=len(q['P'])/257*.4;S['heap']=at(soft_(q['P'],k),gx,gy);S['al']=at(gaussian_filter(q['al'],k*.6)[...,None],gx,gy)[...,0]
    q=np.load(D+'fold.npz');t=lambda P:P[...,[2,1,0]]*np.array([1,1,-1],f4);S['fold']=t(at(soft_(q['P'],k),-gy,gx))   # a quarter turn, so it lies like the loaf
    for i in '012':  # the flap on its way: its edge starts at the back and every point keeps its place on it
        q=np.load(D+f'lay{i}.npz');n=len(q['P']);ip=lambda c:np.interp(-gy,np.linspace(-M,M,n),c);yl,yr,wd=ip(q['yl']),ip(q['yr']),float(q['w']);E=np.sqrt(np.clip(1-gy*gy,1e-6,1));v=gx;lo=yl+E;z=np.where(v<yr,-E+(v+E)*lo/np.maximum(yr+E,1e-3),np.where(v<yr+wd,yl+v-yr,yl+wd+(v-yr-wd)*(E-yl-wd)/np.maximum(E-yr-wd,1e-3)));z=np.where((np.abs(v)>E)|(yr<-E+.02),v,z);S['lay'+i]=t(at(q['P'],-gy,z))
    # in the basket: what will be the underside of the loaf is the dome one sees. f: 0 its middle, 1 where it meets the wall
    P=np.load(D+'basket.npz')['P'];P=soft_(P,k);th=np.arctan2(-gy,gx);e=np.linspace(.6,.95,141);x,y=np.cos(th)[...,None]*e,np.sin(th)[...,None]*e;kq=np.sin(np.pi/2*np.minimum(e/1.08,1))/(e/1.08);b=np.hypot(np.maximum(np.abs(x/M*12.7*kq)-3.6,0),y/M*9.05*kq)/7.28;e1=e[np.argmin(np.abs(b-1.010),-1)]
    f=np.clip((S1-s)/(S1-1),0,1);w=at(P,f*e1*np.cos(th),f*e1*np.sin(th));dome=np.stack([w[...,0],FLIP-w[...,1],-w[...,2]],-1);lo=lambda x,y:np.hypot(x-np.clip(x,-3.6,3.6),y);k_=np.minimum(lo(gx*13,gy*13)/lo(np.cos(th)*13,np.sin(th)*13),1)*10.45;a=(k_-3.2)/3.2;r=np.where(k_<3.2,k_*(2.54/3.2),np.where(a<1.2,3.2+3.2*np.sin(np.clip(a,0,1.2)),6.182+(k_-7.04)*.362)-.66);h=np.where(k_<3.2,0,np.where(a<1.2,3.2*(1-np.cos(np.clip(a,0,1.2))),2.04+(k_-7.04)*.932))+1.2
    cx=np.clip(gx*13,-3.6,3.6);d_=nn(np.stack([gx*13-cx,gy*13+1e-6],-1));wall=np.stack([cx+d_[...,0]*np.maximum(r,0),FLIP-np.minimum(h,6.4),d_[...,1]*np.maximum(r,0)],-1);w=at(P,e1*np.cos(th),e1*np.sin(th));wall=mix(wall,np.stack([w[...,0],FLIP-w[...,1],-w[...,2]],-1),ss(.80,1,s)[...,None]);S['dome']=np.where(s[...,None]>=1,dome,wall).astype(f4)
    # turned out: the two sides of the cut still touch (shut), and open all the way
    U=np.load(D+'uncut.npz')['P'];d,wd,qc=cut(gx,gy);a=np.where(d<0,-d,np.where(d>wd,d-wd,0));_,Yc=closed(gx,gy);ws=W0*np.clip(1-(np.abs(gx-.01)/XE)**2,0,1)**.62+.004;Yc=Yc-(wd-ws)/2*np.exp(-a/.30)*(qc>0);O=np.load(D+'open.npz')['P'];far=ss(.02,.12,a)[...,None];S['shut']=at(soft_(U,3),gx,Yc);S['open']=mix(at(soft_(O,.8),gx,gy),at(soft_(O,4),gx,gy),far);S['open']=S['shut']+(S['open']-S['shut'])*ss(.62,.30,a)[...,None]   # only near the cut anything moves
    for k in('fold','lay0','lay1','lay2','dome','shut','open'):S[k][rim]=S[k][rim].mean(0)
    np.savez(D+'shape.npz',gx=gx,gy=gy,**S)
    raw=b''.join(pack16(qz(a_[...,i])) for a_ in(S['shut'],S['open']-S['shut']) for i in range(3))+b''.join(pack16(qz(S[k][::2,::2,i])) for k in('heap','lay0','lay1','lay2','fold','dome') for i in range(3))+(np.clip(S['al'][::2,::2],0,1)*255).astype(np.uint8).tobytes()
    z=gzip.compress(raw,9);open(OUT+'dough.bin','wb').write(z);log('shapes',len(z)//1024,'KB')
    b=open(OUT+'loaf.bin','rb').read();G=257;r=gzip.decompress(b[16:]);n=G*G
    if len(r)==n*13:z=gzip.compress(r[:n*6]+r[n*12:],9);open(OUT+'loaf.bin','wb').write(b[:16]+z);log('loaf.bin without the old dough',len(z)//1024,'KB')

# yaw of the thing | target, height angle, distance, shift of the picture: as in light5.py
CAM=dict(m1=(.20,(0,1.5,.2),.78,85,0,.11),m2=(-.12,(0,2.6,0),.76,86,0,.11),m3=(-1.20,(0,5.0,0),.72,90,0,.10),m4=(-1.2,(0,3.0,0),.76,86,0,.11),
    d1=(.20,(0,1.5,.2),.62,35.5,.14,.06),d2=(.55,(0,2.8,0),.62,36,.15,.062),d3=(-.45,(0,4.6,0),.66,38,.17,.08),d4=(-.42,(0,3.0,0),.60,35.5,.135,.085))
SRC=dict(m1='heap',d1='heap',m2='fold',d2='fold',m3='basket',d3='basket',m4='cut',d4='cutd')
def lit(n,g=(.42,.46,.50)):  # LIT in scene.js, everything in sight
    w=np.clip((n@np.array([-.7497,.6466,.1406],f4)+.15)/1.15,0,None)[...,None]**1.2;return np.array([2.,1.92,1.8],f4)*w+mix(np.array(g,f4),np.array([.112,.137,.166],f4),.5+.5*n[...,1:2])
def turn(P,y):c,s_=np.cos(y),np.sin(y);return np.stack([P[...,0]*c+P[...,2]*s_,P[...,1],P[...,2]*c-P[...,0]*s_],-1).astype(f4)
class View:  # points are in the thing's own coordinates
    def __init__(s,v):
        s.y,t,s.e,s.d,ox,oy=CAM[v];w=1 if v[0]=='m' else 4/3;s.t=np.array(t,f4);s.ty=np.tan(np.radians(13))*w;s.tx=s.ty*(620/780 if v[0]=='m' else 1.8);s.of=(ox*(1 if v[0]=='m' else 2/3),oy/w);s.pos=s.t+s.d*np.array([0,np.sin(s.e),np.cos(s.e)],f4)
    def __call__(s,P):  # place in the picture 0..1, and distance
        q=turn(P,s.y)-s.t;se,ce=np.sin(s.e),np.cos(s.e);z=s.d-q[...,1]*se-q[...,2]*ce;return np.stack([.5+.5*q[...,0]/(z*s.tx)+s.of[0],.5-.5*(q[...,1]*ce-q[...,2]*se)/(z*s.ty)+s.of[1]],-1).astype(f4),z.astype(f4)
    def facing(s,P,n):return (turn(n,s.y)*nn(s.pos-turn(P,s.y))).sum(-1)
def zbuf(V,Ps,w,h):  # the nearest surface at every point of the picture, its edges a pixel wider, and where there is nothing next to it but the thing itself
    b=np.full((h,w),1e9,f4)
    for P in Ps:
        u,z=V(P.reshape(-1,3));x,y=(u[:,0]*w).astype(int),(u[:,1]*h).astype(int);k=(x>=0)&(x<w)&(y>=0)&(y<h);np.minimum.at(b,(y[k],x[k]),z[k])
    b=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((5,5)));e=np.ones((3,3));return cv2.erode(b,e),cv2.erode((b<1e8).astype(f4),e)
def pull(I,m):  # fills what the camera did not see from what is round it
    if m.all() or min(m.shape)<3:return np.where(m[...,None],I,I[m].mean(0) if m.any() else 0).astype(f4)
    h,w=m.shape;mf=m.astype(f4);z=((w+1)//2,(h+1)//2);a=cv2.resize(mf,z,interpolation=cv2.INTER_AREA);b=cv2.resize(I*mf[...,None],z,interpolation=cv2.INTER_AREA)
    return np.where(m[...,None],I,cv2.resize(pull(b/np.maximum(a,1e-6)[...,None],a>.02),(w,h),interpolation=cv2.INTER_LINEAR)).astype(f4)
def take(V,pic,P,n,Z=None,tol=.30,face=.09):  # the picture's colour at the points P, and which of them it really shows
    h,w=pic.shape[:2];u,z=V(P);c=cv2.remap(pic,u[...,0]*w-.5,u[...,1]*h-.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);m=(V.facing(P,n)>face)&(u.min(-1)>.002)&(u.max(-1)<.998)
    if Z is not None:g=lambda I:cv2.remap(I,u[...,0]*I.shape[1]-.5,u[...,1]*I.shape[0]-.5,cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE);m&=(z<g(Z[0])+tol)&(g(Z[1])>.5)
    return np.maximum(c,.002),m
def whole(c,m,n,o=1):  # n in the room, o how much light gets there. Unseen places: the colour from next to them, in the light they would have
    e=lit(n)*o;k=ss(.8,1.8,cv2.distanceTransform((~m).astype(np.uint8),cv2.DIST_L2,5)*(128/len(m)))[...,None]   # right next to what is seen simply its colour: an outline is only as exact as the net
    return np.where(m[...,None],c,mix(pull(c,m),soft_(pull(c/e,m),3)*e,k))
put=lambda I,n,w,q,qw:(save(I,n+'.avif',w,q),save(I,n+'.webp',w,qw))
pic=lambda f:np.load(D+f+'.npy').astype(f4)
def small(a,n):return np.stack([cv2.resize(a[...,i].astype(f4),(n,n),interpolation=cv2.INTER_AREA) for i in range(a.shape[-1])],-1)
class Net:  # the page's triangles: what lies between their corners
    def __init__(s,S,st):
        s.st=st;s.x,s.y=S['gx'][::st,::st].ravel(),S['gy'][::st,::st].ravel();g=257//st+(st>1);i,j=np.meshgrid(np.arange(g-1),np.arange(g-1),indexing='ij');a=i*g+j;b,c,d=a+1,a+g,a+g+1;k=((i<g/2)==(j<g/2))[...,None];s.I=np.concatenate([np.where(k,np.stack([a,c,d],-1),np.stack([a,c,b],-1)).reshape(-1,3),np.where(k,np.stack([a,d,b],-1),np.stack([b,c,d],-1)).reshape(-1,3)]);s.k=3072;s.m=np.full((s.k,s.k),0,np.int32);p=np.round((np.stack([s.x,s.y],-1)+M)/(2*M)*s.k*16-8).astype(np.int32)[s.I]
        for t in range(len(p)):cv2.fillConvexPoly(s.m,p[t],t,8,4)   # which triangle lies where
    def find(s,X,Y):
        t=s.m[tuple(np.clip(((v.ravel()+M)/(2*M)*s.k).astype(int),0,s.k-1) for v in(Y,X))];q=s.I[t];x0,y0,x1,y1,x2,y2=(v[q[:,i]] for i in range(3) for v in(s.x,s.y));D_=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);u=((X.ravel()-x0)*(y2-y0)-(x2-x0)*(Y.ravel()-y0))/np.where(np.abs(D_)<1e-12,1e-12,D_);v=((x1-x0)*(Y.ravel()-y0)-(X.ravel()-x0)*(y1-y0))/np.where(np.abs(D_)<1e-12,1e-12,D_);u,v=np.clip(u,-.6,1.6),np.clip(v,-.6,1.6);s.q,s.b,s.sh=q,np.stack([1-u-v,u,v],1)[...,None],X.shape
    def pts(s,P):P=P[::s.st,::s.st].reshape(-1,3);t=P[s.I];n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);N_=np.zeros_like(P);[np.add.at(N_,s.I[:,i],n) for i in range(3)];return tuple((f_[s.q]*s.b).sum(1).reshape(*s.sh,3).astype(f4) for f_ in(P,nn(N_)))
def view(v):
    S=np.load(D+'shape.npz');T=1280 if v=='m' else 1536;net=Net(S,2 if v=='m' else 1);a=np.linspace(-M,M,T,dtype=f4);X,Y=np.meshgrid(a,a);s=np.maximum(np.hypot(X,Y),1e-6);parts=np.zeros((448,896,3),f4);log('net')
    def stamp(x,y,I):h,w=I.shape[:2];parts[y:y+h,x:x+w]=I
    for k in '1234':
        nm=SRC[v+k]+'-'+v+k;g_=np.load(D+nm+'-t.npz');put(Image.fromarray((np.clip(srgb(g_['ground'].astype(f4)/g_['ref']/1.5),0,1)*255+.5).astype(np.uint8)),f'g{k}-{v}',0,50 if k=='1' else 62,56 if k=='1' else 70)
        q=np.load(D+SRC[v+k]+'.npz');V=View(v+k);full=pic(nm+('-o','','','-n')[int(k)-1]);h,w=full.shape[:2];Z=zbuf(V,[q['P'][q['ok']]]+[q[f'x_{b}_P'] for b in('water','cane') if f'x_{b}_P' in q.files],w//2,h//2)
        if k=='3':r_=np.where(s<1,S1-(S1-1)*np.minimum(s,1)*.999,1-(np.maximum(s,1)-1)/1.4);net.find(r_*X/s,-r_*Y/s)   # beyond the round: the first bit of the side that goes down into the basket
        else:net.find(X*np.minimum(1,1.139/s),Y*np.minimum(1,1.139/s))
        if k=='4':L=S['shut']+push(S['gx'],.17)[...,None]*(S['open']-S['shut'])
        else:L=S[('heap','fold','dome')[int(k)-1]]
        P,n=net.pts(L);al_=net.pts(np.repeat(S['al'][...,None],3,-1))[0][...,0]
        if k=='2':P,n=(p_[...,[2,1,0]]*np.array([-1,1,1],f4) for p_ in(P,n))   # back to how dough5.py laid it
        if k=='3':P=np.stack([P[...,0],FLIP-P[...,1],-P[...,2]],-1);n=n*np.array([1,-1,-1],f4)
        c,m=take(V,full,P,n,Z,.55,-1) if k=='3' else take(V,full,P,n,Z);nw=turn(n,V.y)
        if k=='3':  # where the cane stands in front
            a_,b_=(zbuf(V,[p_],w//2,h//2)[0] for p_ in(q['x_cane_P'],q['P'][q['ok']]));u=V(P)[0];m&=cv2.remap(cv2.dilate((a_<b_+.05).astype(np.uint8),np.ones((5,5))),u[...,0]*(w//2)-.5,u[...,1]*(h//2)-.5,cv2.INTER_NEAREST)<1
        if k=='4':  # inside the cut beyond the blade nothing is open yet: what comes to light there later, from the picture with the cut run through. x .05 to .67, one side of the cut to the other
            bx,by=np.meshgrid(np.linspace(.05,.67,256,dtype=f4),np.linspace(0,1,128,dtype=f4));d0,wd,_=cut(bx,0*bx);net.find(bx,by*wd-d0);O,no=net.pts(S['open']);op=pic('open-'+v+k);co,mo=take(V,op,O,no,zbuf(V,[np.load(D+'open.npz')['P']],op.shape[1]//2,op.shape[0]//2));stamp(640,256,whole(co,mo,turn(no,V.y)))
            z=pic(nm+'-o').mean(-1,keepdims=True)/np.maximum(full.mean(-1,keepdims=True),.01);z,_=take(V,np.repeat(np.clip(z,.2,1),3,-1),P,n);stamp(384,0,small(soft_(pull(z,m),2),256)*TOP)   # the share of the light that the blade leaves
        put(im8(whole(c,m,nw,mix(1,.22,ss(.97,1.05,s))[...,None] if k=='3' else 1)),f't{k}-{v}',0,60,68);log(v+k,'seen',round(float(m.mean()),2))
        if k=='1':  # the loose grains on its edge, like the crumbs of the loaf: their form, and their colour out of the picture. The ones on the bare table are in the picture of the table
            G=q['x_bits_P'].reshape(-1,7,10,3)[:,[0,1,2,4,5,6]][:,:,[0,1,3,4,5,6,8,9]].reshape(-1,48,3);ce=G.mean(1,keepdims=True);b=cv2.dilate((zbuf(V,[P[al_>.02]],w//4,h//4)[0]<1e8).astype(np.uint8),np.ones((5,5)));u=np.clip(V(ce)[0][:,0],0,.999);G=G[(b[(u[:,1]*(h//4)).astype(int),(u[:,0]*(w//4)).astype(int)]>0)]
            c=take(V,full,(mix(G,G.mean(1,keepdims=True),.35)).astype(f4),0*G)[0].reshape(-1,3);z=gzip.compress(np.round(G.reshape(-1,3)*1000).astype(np.int16).T.tobytes()+(np.clip(srgb(film(c)),0,1)*255+.5).astype(np.uint8).T.tobytes(),9);open(OUT+f'grains-{v}.bin','wb').write(z);log('grains',len(G),len(z)//1024,'KB')
            wp=q['x_water_P'];r=int(round((len(wp)/2)**.5));wp=wp[:r*r].reshape(r,r,3).copy();wp[...,1]=1.5;wn=np.zeros_like(wp);wn[...,1]=1;wp=small(wp,384);wn=small(wn,384);c,m=take(V,full,wp,wn,Z,.16,.02);stamp(0,0,pull(c,m));j_=long_(V,pic(nm),q['x_jet_P'].reshape(-1,24,3),512,32);stamp(0,384,j_ if v=='m' else gaussian_filter(j_,(0,22,0)))   # on a wide screen it falls another way than in the picture: only its even part
        if k=='4':al=pic(nm);stamp(640,0,long_(V,al,q['x_blade_P'].reshape(106,211,3).transpose(1,0,2),256,128,False));stamp(640,128,long_(V,al,q['x_wood_P'].reshape(-1,72,3),256,64));stamp(640,192,long_(V,al,q['x_steel_P'].reshape(-1,4,3),256,64))
        if k=='3':cane(V,full,q,Z,v,cv2.erode((a_<b_-.03).astype(np.uint8),np.ones((3,3))))
    put(im8(parts),'parts-'+v,0,70,78)
def long_(V,p,G,w,h,rnd=True):  # a long thin body: along it over the picture's width, across it or round it over the height
    G=G.astype(f4);G=np.concatenate([G,G[:,:1]],1) if rnd else G;i,j=np.meshgrid((np.arange(w)+.5)/w*(len(G)-1),(np.arange(h)+.5)/h*(G.shape[1]-1),indexing='xy');f=lambda I:np.stack([map_coordinates(I[...,c],[i,j],order=1) for c in range(3)],-1).astype(f4);P=f(G);n=nn(np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)));n=n*np.sign((n*(P-f(np.repeat(G[:,:-1].mean(1,keepdims=True),G.shape[1],1)))).sum(-1) if rnd else V.facing(P,n))[...,None]
    c,m=take(V,p,P,n,None,face=.12 if rnd else .01);return pull(c,m)
def cane(V,p,q,Z,v,own):  # one row for each time round the basket. own: where the picture shows cane and nothing else
    G=q['x_cane_P'].reshape(-1,40,3);C=q['x_cane_C'].reshape(-1,40,3);t=np.linspace(0,1,len(G))*10+.62;w,h=(2048,44) if v=='m' else (3072,60);O=[]
    for r in range(11):
        i,j=np.meshgrid(np.interp(r+(np.arange(w)+.5)/w,t,np.arange(len(G))),(np.arange(h)+.5)/h*40,indexing='xy');f=lambda I:np.stack([map_coordinates(np.concatenate([I,I[:,:1]],1)[...,c],[i,j],order=1) for c in range(3)],-1).astype(f4)
        P=f(G);ce=f(np.repeat(G.mean(1,keepdims=True),40,1));n=nn(P-ce);c,m=take(V,p,P,n,Z,.22,.12);u=V(P)[0];m&=cv2.remap(own,u[...,0]*own.shape[1]-.5,u[...,1]*own.shape[0]-.5,cv2.INTER_NEAREST)>0;cx=np.clip(ce[...,0],-3.6,3.6);inn=-(n*nn(np.stack([ce[...,0]-cx,0*cx,ce[...,2]],-1))).sum(-1);O.append((c,m,f(C)*lit(turn(n,V.y))*mix(1,.45+.55*ss(3,7.6,P[...,1]),ss(-.2,.5,inn))[...,None]))   # deeper in it is darker
    k=np.median(np.concatenate([(c/e)[m] for c,m,e in O]),0);I=[]
    for r,(c,m,e) in enumerate(O):  # what the camera did not see: in the light the same strand has further along
        m=cv2.erode(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5 if r<6 else 1,w//50))),np.ones((3,1)))   # no teeth along its edge
        g=(3,w//22);d_=gaussian_filter(m.astype(f4),g)[...,None];R_=gaussian_filter(c/e*m[...,None],(*g,0))/np.maximum(d_,1e-6);I.append(mix(e*mix(k,R_,ss(.001,.02,d_)),c,(ss(.5,.95,gaussian_filter(m.astype(f4),(1.2,5)))*m)[...,None]))
    c=np.concatenate(I);m=np.concatenate([o[1] for o in O]);log('cane seen',round(float(m.mean()),2),'light',k.round(2));put(im8(c),'cane-'+v,0,54,62)
for a_ in A[1:]:shape() if a_=='shape' else view(a_)
