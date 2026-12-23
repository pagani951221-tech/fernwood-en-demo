# The cut loaf in Cycles, with real holes, posed like the live page: what the live crumb is matched against.
# blender -b -P src/cut5.py -- <loaf.npz> <out without ending> d <scale> <samples> <state.json from the live page>
import sys,os
A_=sys.argv[sys.argv.index('--')+1:];st=A_[5];HERE=os.path.dirname(os.path.abspath(__file__))
exec(open(HERE+'/light5.py',encoding='utf8').read().split("# ---- the page's camera")[0])
from mathutils import Matrix,kdtree
import openvdb as vdb
J=json.load(open(st));lo.hide_render=cr.hide_render=True;m4=lambda e:np.array(e,float).reshape(4,4).T
im=bpy.data.images.load(HERE+'/../m/crumb.webp');im.colorspace_settings.name='Non-Color';a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(im.size[1],im.size[0],4)[::-1,:,0];cv=np.stack([a[(z//12)*128:(z//12)*128+128,(z%12)*128:(z%12)*128+128] for z in range(128)])   # z y x
def tex(p):  # the volume, repeated, between eight neighbours
    q=p*128-.5;i=np.floor(q).astype(np.int64);f=(q-i).astype(np.float32);i&=127;j=i+1&127;x,y,z=f[...,0],f[...,1],f[...,2];o=0
    for c in range(8):
        X=[j if c>>k&1 else i for k in range(3)];o=o+cv[X[2][...,2],X[1][...,1],X[0][...,0]]*(x if c&1 else 1-x)*(y if c&2 else 1-y)*(z if c&4 else 1-z)
    return o
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rot=np.array([[.8,.36,-.48],[0,.8,.6],[.6,-.48,.64]]).T   # GLSL reads columns
def cells(p,E):
    a_=(tex(p*np.array([1,1.18,1])/9.6+np.array([.13,.37,.21]))-.5)*.2*9.6;b_=(tex((p@rot.T)/2.7)-.5)*.2*2.7;k=1-ss(.15,1.3,E);return np.minimum(a_+k*.55+.02,b_+.002+k*.05+.12*ss(.17,0,a_))
PP=D['P'].astype(np.float32);K=max(1,len(PP)//300);s0=PP[::K,::K];gn=np.cross(np.gradient(s0,axis=0),np.gradient(s0,axis=1));gn/=np.maximum(np.linalg.norm(gn,axis=-1,keepdims=True),1e-9);okk=ok[::K,::K];s0,gn=s0[okk],gn[okk];kd=kdtree.KDTree(len(s0));[kd.insert(v,i) for i,v in enumerate(s0)];kd.balance()
cm=N('crumb2');ec=cm.n('Attribute',attribute_name='e').outputs['Fac'];rp=cm.n('ValToRGB',{'Fac':ec});el=rp.color_ramp.elements;rows=[(0,(.055,.020,.009)),(.03,(.16,.06,.02)),(.07,(.40,.20,.07)),(.14,(.62,.42,.20)),(.30,(.74,.56,.33)),(1,(.78,.61,.375))]
while len(el)<len(rows):el.new(.5)
for e_,(p_,c_) in zip(el,rows):e_.position=p_;e_.color=(*c_,1)
b=cm.b.inputs;cm.put(b['Base Color'],rp.outputs['Color']);b['Roughness'].default_value=.42;b['Specular IOR Level'].default_value=.5;b['Subsurface Weight'].default_value=.6;b['Subsurface Radius'].default_value=(1,.60,.32);b['Subsurface Scale'].default_value=.13;tc2=cm.n('TexCoord').outputs['Object'];nb=cm.n('TexNoise',{'Vector':tc2,'Scale':7.,'Detail':4.,'Roughness':.7});cm.put(b['Normal'],cm.n('Bump',{'Strength':.55,'Distance':.05,'Height':nb.outputs['Fac']}).outputs['Normal'])
for i,p in enumerate(J['parts']):
    M=m4(p['M']);Q0=np.array(p['Q']).reshape(-1,3);b_=-np.array(p['n'],float);t1=np.cross(b_,[0,1,0]);o0=Q0[0];go=lambda P:P@M[:3,:3].T+M[:3,3]
    h=(PP-o0)@b_;P2=PP-np.minimum(h,0)[...,None]*b_;P2=P2.reshape(-1,3);k=h.ravel();idx=np.arange(ok.size).reshape(ok.shape);qq=np.stack([idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]],-1).reshape(-1,4);qq=qq[(k[qq]>0).any(1)&ok.ravel()[qq].all(1)];u_,inv=np.unique(qq,return_inverse=True)
    c_=mesh(f'crust{i}',go(P2[u_]),inv.reshape(-1,4),dict(col=D['C'].reshape(-1,3)[u_],rgh=D['R'].ravel()[u_],sss=D['S'].ravel()[u_]));c_.data.materials.append(lo.data.materials[0])
    u=(Q0-o0)@t1;v=Q0[:,1];dx=.042;U,Vv,Ww=np.arange(u.min()-.3,u.max()+.3,dx),np.arange(-.1,v.max()+.3,dx),np.arange(-2*dx,3.4,dx);n3=(len(U),len(Vv),len(Ww));c3=[np.linspace(a.min(),a.max(),max(2,round((a.max()-a.min())/.28))) for a in(U,Vv,Ww)]
    pc=o0*[1,0,1]+np.stack(np.meshgrid(*c3,indexing='ij'),-1)@np.stack([t1,[0,1,0],b_]);E=np.empty(pc.shape[:3],np.float32)
    for I in np.ndindex(E.shape):q_,j_,d_=kd.find(pc[I]);E[I]=float((np.array(q_)-pc[I])@gn[j_])
    if np.median(E)<0:E=-E
    ax=[np.interp(a,c,np.arange(len(c))) for a,c in zip((U,Vv,Ww),c3)]
    for k_ in range(3):j_=np.minimum(np.floor(ax[k_]).astype(int),E.shape[k_]-2);f_=(ax[k_]-j_).reshape([-1 if q==k_ else 1 for q in range(3)]).astype(np.float32);E=np.take(E,j_,k_)*(1-f_)+np.take(E,j_+1,k_)*f_
    Sd=np.empty(n3,np.float32);base=o0*[1,0,1]
    for k_ in range(0,n3[0],40):p3=(base+np.stack(np.meshgrid(U[k_:k_+40],Vv,Ww,indexing='ij'),-1)@np.stack([t1,[0,1,0],b_]));e_=E[k_:k_+40];Sd[k_:k_+40]=np.minimum(e_-.03,np.maximum(cells(p3,e_),.16-e_))
    Sd[:,:,:2]=np.minimum(Sd[:,:,:2],-(1.5-np.arange(2))*dx);Sd[:,:,-5:-1]=np.maximum(Sd[:,:,-5:-1],np.minimum(E[:,:,-5:-1]-.03,1));Sd[:,:,-1]=-1
    gr=vdb.FloatGrid(1.);gr.copyFromArray(-Sd);pt,qd=gr.convertToQuads(0.);pi=np.clip(np.round(pt).astype(int),0,np.array(n3)-1);W=base+np.stack([U[0]+pt[:,0]*dx,Vv[0]+pt[:,1]*dx,Ww[0]+pt[:,2]*dx],-1)@np.stack([t1,[0,1,0],b_]);print('Time: crumb',len(pt),'depth',E.max().round(1),flush=True)
    c_=mesh(f'bread{i}',go(W),qd[:,::-1].astype(np.int64),dict(e=np.clip(E[pi[:,0],pi[:,1],pi[:,2]]/2,0,1)));c_.data.materials.append(cm.m)
# the live camera
C_=m4(J['C']);Pm=m4(J['P']);c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);co.objects.link(o);S.camera=o;X=[B(C_[:3,k]) for k in range(4)];o.matrix_world=Matrix([[X[0][r],X[1][r],X[2][r],X[3][r]] for r in range(3)]+[[0,0,0,1]]);W,H=1440,900;c.sensor_fit='VERTICAL';c.sensor_height=24;c.lens=12*Pm[1,1];c.shift_x=Pm[0,2]*W/H/2;c.shift_y=Pm[1,2]/2;c.clip_end=5000
far.data.energy=L['far'];S.render.engine='CYCLES';P=bpy.context.preferences.addons['cycles'].preferences;P.compute_device_type='OPTIX';P.get_devices();[setattr(d,'use',d.type=='OPTIX') for d in P.devices];C=S.cycles;C.device='GPU';C.samples=int(spp);C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.denoising_use_gpu=True;C.max_bounces=8;C.diffuse_bounces=5;C.sample_clamp_indirect=6
S.render.resolution_x,S.render.resolution_y=W,H;S.render.resolution_percentage=round(sc*100);S.view_settings.view_transform='Standard';f=S.render.image_settings;f.file_format='OPEN_EXR';f.color_depth='16';f.exr_codec='ZIP';S.render.filepath=out+'.exr';bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(out+'.exr');im.colorspace_settings.name='Non-Color';a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);np.save(out+'.npy',a.reshape(im.size[1],im.size[0],4)[::-1,:,:3].astype(np.float16))
