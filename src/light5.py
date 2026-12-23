# Cycles pictures of the round 5 loaf in the page's own framing. blender -b -P src/light5.py -- <loaf.npz> <out without ending> d|m[1-4][:pbgont] <scale> <samples>   (p picture, b light baked onto the loaf's own disc, g light on the table and the crumbs; o n t at the end of the file)
import bpy,sys,os,json,math,numpy as np
from mathutils import Vector as V
npz,out,view,sc,spp=sys.argv[sys.argv.index('--')+1:][:5];sc=float(sc);D=np.load(npz);view,_,jobs=view.partition(':');jobs=jobs or 'p'
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;co=bpy.context.collection;W,H=(2160,1200) if view[0]=='d' else (1342,1688)   # with the same margins as the stills in style.css, so the page itself puts them in place
CAM=dict(d=(-.16,(0,3.6,0),.38,41,-.013,.133),m=(-1.30,(0,3,0),.78,74.5,0,.006),   # yaw of the loaf | target, height angle, distance, shift of the picture
    m1=(.20,(0,1.5,.2),.78,85,0,.11),m2=(-.12,(0,2.6,0),.76,86,0,.11),m3=(-1.20,(0,5.0,0),.72,90,0,.10),m4=(-1.2,(0,3.0,0),.76,86,0,.11),
    d1=(.20,(0,1.5,.2),.62,35.5,.14,.06),d2=(.55,(0,2.8,0),.62,36,.15,.062),d3=(-.45,(0,4.6,0),.66,38,.17,.08),d4=(-.42,(0,3.0,0),.60,35.5,.135,.085))   # the stops before the oven, dough5.py
CAM.update(json.loads(os.environ.get('CAMS','{}')));yaw,*c_=CAM[view];cam=dict(zip('tedxy',c_))
B=lambda p:V((p[0],-p[2],p[1]))   # the page has y up, Blender z
def mesh(name,P,Q,cols={}):
    me=bpy.data.meshes.new(name);me.vertices.add(len(P));me.vertices.foreach_set('co',np.stack([P[:,0],-P[:,2],P[:,1]],1).astype(np.float32).ravel());me.loops.add(Q.size);me.loops.foreach_set('vertex_index',Q.astype(np.int32).ravel());me.polygons.add(len(Q));me.polygons.foreach_set('loop_start',np.arange(0,Q.size,Q.shape[1],dtype=np.int32));me.update(calc_edges=True);me.shade_smooth()
    for k,a in cols.items():
        if a.ndim==2:me.attributes.new(k,'FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[a,np.ones(len(a))].astype(np.float32).ravel())
        else:me.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',a.astype(np.float32).ravel())
    o=bpy.data.objects.new(name,me);co.objects.link(o);return o
class N:  # tiny helper for shader nodes
    def __init__(s,name):s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.b=s.t.nodes['Principled BSDF']
    def n(s,k,inp={},**a):
        x=s.t.nodes.new('ShaderNode'+k);[setattr(x,q,v) for q,v in a.items()]
        for q,v in inp.items():s.put(x.inputs[q],v)
        return x
    def put(s,i,v):
        if hasattr(v,'links') or isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,i)
        else:i.default_value=v
# ---- loaf
ok=D['ok'];ix=-np.ones(ok.shape,np.int64);ix[ok]=np.arange(ok.sum());q=np.stack([ix[:-1,:-1],ix[1:,:-1],ix[1:,1:],ix[:-1,1:]],-1).reshape(-1,4);q=q[(q>=0).all(1)]
lo=mesh('loaf',D['P'][ok],q,dict(col=D['C'][ok],rgh=D['R'][ok],sss=D['S'][ok],flour=D['F'][ok]));lo.rotation_euler.z=yaw
m=N('crust');at=lambda k,o:m.n('Attribute',attribute_name=k).outputs[o];tc=m.n('TexCoord').outputs['Object'];b=m.b.inputs
nz=m.n('TexNoise',{'Vector':tc,'Scale':9.,'Detail':5.,'Roughness':.62});bu=m.n('Bump',{'Strength':.35,'Distance':.030,'Height':nz.outputs['Fac']})
m.put(b['Base Color'],at('col','Color'));m.put(b['Roughness'],at('rgh','Fac'));m.put(b['Subsurface Weight'],at('sss','Fac'));mt=D['mat'] if 'mat' in D else (.11,1,.45,.2,.42,.35,.030,9,0)   # softness: depth and colour | shine | fine relief: strength, height cm, scale | coat
b['Subsurface Scale'].default_value=mt[0];b['Subsurface Radius'].default_value=mt[1:4];b['Specular IOR Level'].default_value=mt[4];bu.inputs['Strength'].default_value=mt[5];bu.inputs['Distance'].default_value=mt[6];nz.inputs['Scale'].default_value=mt[7];b['Coat Weight'].default_value=mt[8];b['Coat Roughness'].default_value=.25;m.put(b['Normal'],bu.outputs['Normal']);lo.data.materials.append(m.m)
if 'al' in D:lo.data.attributes.new('al','FLOAT','POINT').data.foreach_set('value',D['al'][ok].astype(np.float32).ravel());m.put(b['Alpha'],at('al','Fac'))   # the foot of the heap runs out
# ---- what else stands on the table before the oven: water, basket, blade
def through(m,surf):   # clear bodies let the light pass, so what lies in them is not black
    t=m.t.nodes.new('ShaderNodeBsdfTransparent');x=m.t.nodes.new('ShaderNodeMixShader');m.t.links.new(m.n('LightPath').outputs['Is Shadow Ray'],x.inputs[0]);m.t.links.new(surf,x.inputs[1]);m.t.links.new(t.outputs[0],x.inputs[2]);m.t.links.new(x.outputs[0],m.t.nodes['Material Output'].inputs['Surface'])
for k in [k[2:-2] for k in D.files if k.startswith('x_') and k.endswith('_P')]:
    c={i:D[f'x_{k}_{i}'] for i in 'CA' if f'x_{k}_{i}' in D.files};e=mesh(k,D[f'x_{k}_P'],D[f'x_{k}_Q'],c);e.rotation_euler.z=yaw;m=N(k);b=m.b.inputs;at=lambda i:m.n('Attribute',attribute_name=i).outputs['Color'];r_=lambda:m.n('SeparateColor',{0:at('A')}).outputs[0]
    if k in('water','jet'):
        b['Transmission Weight'].default_value=1;b['Roughness'].default_value=.015;b['IOR'].default_value=1.333;su=m.b.outputs[0]
        if k=='water':
            fl=m.n('BsdfPrincipled',{'Base Color':(.86,.84,.77,1),'Roughness':.9});x=m.t.nodes.new('ShaderNodeMixShader');m.t.links.new(r_(),x.inputs[0]);m.t.links.new(su,x.inputs[1]);m.t.links.new(fl.outputs[0],x.inputs[2]);su=x.outputs[0]
            v=m.n('VolumePrincipled',{'Color':(.97,.98,.98,1),'Density':.075,'Anisotropy':.2});m.t.links.new(v.outputs[0],m.t.nodes['Material Output'].inputs['Volume'])
        through(m,su)
    elif k in('steel','blade'):b['Metallic'].default_value=1;m.put(b['Base Color'],at('C'));m.put(b['Roughness'],r_())
    else:
        m.put(b['Base Color'],at('C'));m.put(b['Roughness'],r_()) if 'A' in c else None;b['Specular IOR Level'].default_value=.4;b['Subsurface Weight'].default_value=.15;b['Subsurface Scale'].default_value=.06
        m.put(b['Normal'],m.n('Bump',{'Strength':.3,'Distance':.015,'Height':m.n('TexNoise',{'Vector':m.n('TexCoord').outputs['Object'],'Scale':12.,'Detail':4.}).outputs['Fac']}).outputs['Normal'])
    e.data.materials.append(m.m)
# ---- table: plain and light, a little uneven, flour dust round the loaf
da=[float(v) for v in D['dust']] if 'dust' in D else [1/19,1/14,.75,2.3,.22,.44,.68,6.5,.645,.76]   # dust: 1/reach in x and z, full until, none from, how much, patches from ... to, grain, specks from ... to
g=mesh('table',np.array([[-900,0,300],[900,0,300],[900,0,-1500],[-900,0,-1500]],float),np.array([[0,1,2,3]]));t=N('table');p=t.n('NewGeometry').outputs['Position'];b=t.b.inputs
big=t.n('TexNoise',{'Vector':p,'Scale':.045,'Detail':3.});fi=t.n('TexNoise',{'Vector':p,'Scale':da[7],'Detail':6.,'Roughness':.7});cl=t.n('TexNoise',{'Vector':p,'Scale':.16,'Detail':4.,'Roughness':.6});dist=t.n('VectorMath',{0:p,1:(da[0],da[1],1)},operation='MULTIPLY');ln=t.n('VectorMath',{0:dist.outputs[0]},operation='LENGTH')
fall=t.n('MapRange',{'Value':ln.outputs['Value'],'From Min':da[2],'From Max':da[3],'To Min':1.,'To Max':0.},interpolation_type='SMOOTHSTEP');pat=t.n('MapRange',{'Value':cl.outputs['Fac'],'From Min':da[5],'From Max':da[6]});am=t.n('Math',{0:fall.outputs[0],1:pat.outputs[0]},operation='MULTIPLY')
th=t.n('Math',{0:fi.outputs['Fac'],1:t.n('Math',{0:am.outputs[0],1:da[4]},operation='MULTIPLY').outputs[0]},operation='ADD');du=t.n('MapRange',{'Value':th.outputs[0],'From Min':da[8],'From Max':da[9],'To Max':.85})
c0=t.n('MixRGB',{'Fac':big.outputs['Fac'],'Color1':(.545,.625,.690,1),'Color2':(.600,.675,.730,1)});c1=t.n('MixRGB',{'Fac':du.outputs[0],'Color1':c0.outputs[0],'Color2':(.86,.83,.77,1)});t.put(b['Base Color'],c1.outputs[0]);b['Roughness'].default_value=.62;b['Specular IOR Level'].default_value=.30
t.put(b['Normal'],t.n('Bump',{'Strength':.5,'Distance':.02,'Height':du.outputs[0]}).outputs['Normal']);g.data.materials.append(t.m)
# ---- crumbs and flakes
r=np.random.default_rng(4);a=np.linspace(0,np.pi,6);z=np.linspace(0,2*np.pi,9)[:-1];Ps,Qs,Cs=[],[],[];k=0
TN=math.tan(math.radians(13));se,ce=math.sin(cam['e']),math.cos(cam['e'])
for i in range(84 if len(view)==1 else 0):
    an=r.random()*6.28;R=1.05+.80*r.random()**2.6;x0,z0=(14.2*R*np.cos(an),10.2*R*np.sin(an)) ;c,s_=np.cos(yaw),np.sin(yaw);x,zz=x0*c+z0*s_,-x0*s_+z0*c;e=min(.30,.04+.045*r.pareto(1.6));dv=np.array([x,0,zz])-np.array(cam['t']);sy=.5+cam['y']-(dv[1]*ce-dv[2]*se)/(cam['d']-dv[1]*se-dv[2]*ce)/2/TN;free=view[0]=='d' or .22<sy<.82;f=np.array([1,.22+.38*r.random(),.5+.4*r.random()])*e
    A,Z=np.meshgrid(a,z,indexing='ij');U=np.stack([np.sin(A)*np.cos(Z),np.cos(A),np.sin(A)*np.sin(Z)],-1);w=1+.33*np.sin(U@r.normal(size=3)*3+r.random()*6)+.22*np.sin(U@r.normal(size=3)*6+1)+.15*r.normal(size=A.shape);w[0]=w[0].mean();w[-1]=w[-1].mean();U=U*w[...,None]*f;t_=r.random()*6.28;U=np.stack([U[...,0]*np.cos(t_)+U[...,2]*np.sin(t_),U[...,1]-U[...,1].min(),U[...,2]*np.cos(t_)-U[...,0]*np.sin(t_)],-1)+[x,0,zz];
    if not free:continue   # no crumbs under the words of the phone
    Ps.append(U.reshape(-1,3))
    ii=np.arange(48).reshape(6,8);Qs.append(np.stack([ii[:-1],np.roll(ii,-1,1)[:-1],np.roll(ii,-1,1)[1:],ii[1:]],-1).reshape(-1,4)+k);k+=48;pal=[(.62,.36,.13),(.33,.14,.045),(.74,.55,.30),(.14,.055,.022)][r.choice(4,p=[.35,.3,.25,.1] if e<.10 else [.35,.5,0,.15])];Cs.append(np.tile(np.array(pal)*(.8+.4*r.random()),(48,1)))
if Ps:cr=mesh('crumbs',np.concatenate(Ps),np.concatenate(Qs),dict(col=np.concatenate(Cs)));m=N('crumb');m.put(m.b.inputs['Base Color'],m.n('Attribute',attribute_name='col').outputs['Color']);m.b.inputs['Roughness'].default_value=.75;m.b.inputs['Subsurface Weight'].default_value=.3;m.b.inputs['Subsurface Scale'].default_value=.1;cr.data.materials.append(m.m)
# ---- the window on the left, a dim room
def area(p,at,w,h,e,c):
    l=bpy.data.lights.new('w','AREA');l.shape='RECTANGLE';l.size=w;l.size_y=h;l.energy=e;l.color=c;o=bpy.data.objects.new('w',l);co.objects.link(o);o.location=B(p);o.rotation_euler=(B(at)-B(p)).to_track_quat('-Z','Y').to_euler();return o
L=dict(p=(-80,69,15),size=81,e=2.25e5,far=1e7,room=.18);L.update(json.loads(os.environ.get('LIGHT','{}')))   # LIGHT='{"room":.3}' tries another light
area(L['p'],(0,3,0),L['size'],L['size'],L['e'],(1.,.96,.90))
far=area((0,260,-450),(0,0,-450),1500,1300,L['far'],(.97,.98,1.));lk=bpy.data.collections.new('ground');lk.objects.link(g);far.light_linking.receiver_collection=lk   # keeps the ground behind the words light
wd=bpy.data.worlds.new('room');S.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.62,.76,.92,1);wd.node_tree.nodes['Background'].inputs[1].default_value=L['room']
# ---- the page's camera
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);co.objects.link(o);S.camera=o;T=np.array(cam['t'],float);pos=T+cam['d']*np.array([0,math.sin(cam['e']),math.cos(cam['e'])]);o.location=B(pos);o.rotation_euler=(B(T)-B(pos)).to_track_quat('-Z','Y').to_euler()
c.sensor_fit='VERTICAL';c.sensor_height=24;wide=1200/900 if view[0]=='d' else 1;c.lens=12/math.tan(math.radians(13))/wide;c.shift_x=-cam['x']*1440/1200;c.shift_y=cam['y']/wide;c.clip_end=5000;c.dof.use_dof=True;c.dof.focus_distance=cam['d']-(6. if view[0]=='d' else 5.);c.dof.aperture_fstop=.20 if view[0]=='d' else .16
S.render.engine='CYCLES';P=bpy.context.preferences.addons['cycles'].preferences;P.compute_device_type='OPTIX';P.get_devices();[setattr(d,'use',d.type=='OPTIX') for d in P.devices];C=S.cycles;C.device='GPU';C.samples=int(spp);C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.denoising_use_gpu=True;C.max_bounces=6;C.diffuse_bounces=4;C.glossy_bounces=2;C.sample_clamp_indirect=6
REF=.905   # how bright the plain ground is: the same in every picture, so one exposure fits them all
def shot(f,k,n):
    f_=S.render.image_settings;f_.file_format='OPEN_EXR';f_.color_depth='16';f_.exr_codec='ZIP';S.view_settings.view_transform='Standard';S.render.resolution_x,S.render.resolution_y=W,H;S.render.resolution_percentage=round(k*100);C.samples=n;S.render.filepath=f;bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(f);im.colorspace_settings.name='Non-Color';a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(im.size[1],im.size[0],4)[::-1,:,:3];bpy.data.images.remove(im);return a
b=(.20,.275,.187,.40) if view[0]=='d' else (.10,.2,.10,.40);ref=lambda a:np.median(a[int(a.shape[0]*b[0]):int(a.shape[0]*b[1]),int(a.shape[1]*b[2]):int(a.shape[1]*b[3])].reshape(-1,3),0)
r_=[]
for e in(0.,L['far']):far.data.energy=max(e,1e-3);r_.append(ref(shot(out+'-t.exr',.12,48)))
far.data.energy=L['far']*(REF-r_[0].mean())/(r_[1]-r_[0]).mean();rf=r_[0]+(r_[1]-r_[0])*far.data.energy/L['far'];print('Time: ground',r_[0].round(3),'far',round(far.data.energy),'ref',rf.round(3),flush=True)
def bake(o,w,h,name,**k):
    im=bpy.data.images.new(name,w,h,float_buffer=True);im.colorspace_settings.name='Non-Color';t_=o.data.materials[0].node_tree;x=t_.nodes.new('ShaderNodeTexImage');x.image=im;t_.nodes.active=x
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;C.samples=int(spp);bpy.ops.object.bake(margin=6,**k);a=np.empty(w*h*4,np.float32);im.pixels.foreach_get(a);t_.nodes.remove(x);return a.reshape(h,w,4)[:,:,:3].astype(np.float16)
if 'b' in jobs:   # light on the crust, over the loaf's own disc
    n_=ok.shape[0];ax=np.linspace(0,1,n_,dtype=np.float32);uv=np.stack([np.broadcast_to(ax[None],ok.shape)[ok],np.broadcast_to(ax[:,None],ok.shape)[ok]],-1)[q.ravel()];lo.data.uv_layers.new(name='disc').data.foreach_set('uv',uv.ravel());np.save(out+'-light.npy',bake(lo,round(1792*sc),round(1792*sc),'light',type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'}))
if 'g' in jobs:   # the table near the loaf, and the crumbs with their light on them
    lo.visible_camera=cr.visible_camera=False;a=shot(out+'-t.exr',.5*sc,int(spp));lo.hide_render=cr.hide_render=True;po=shot(out+'-t.exr',.12,96);lo.hide_render=cr.hide_render=False;lo.visible_camera=cr.visible_camera=True;C.samples=int(spp)   # the table alone, with the shadows of what stands on it; and quite empty
    S.render.bake.view_from='ACTIVE_CAMERA';ca=cr.data.color_attributes.new('lit','FLOAT_COLOR','POINT');cr.data.color_attributes.active_color=ca;bpy.ops.object.select_all(action='DESELECT');cr.select_set(True);bpy.context.view_layer.objects.active=cr;bpy.ops.object.bake(type='COMBINED',target='VERTEX_COLORS')
    lit=np.empty(len(cr.data.vertices)*4,np.float32);ca.data.foreach_get('color',lit);np.savez(out+'-ground.npz',ground=a,pool=po,ref=rf,P=np.concatenate(Ps),Q=np.concatenate(Qs),C=lit.reshape(-1,4)[:,:3],yaw=yaw)
if 'p' in jobs:np.save(out+'.npy',shot(out+'.exr',sc,int(spp)).astype(np.float16))   # linear light, graded outside
# for the stops before the oven: o what moves on its own (jet, blade) not seen but still felt, n without it, t the table alone
ex={o.name:o for o in co.objects if o.type=='MESH'};thin=[ex[k] for k in('jet','blade','steel','wood') if k in ex]
def but(objs,attr,v,f,k):
    for o in objs:setattr(o,attr,v)
    a=shot(f,k,int(spp))
    for o in objs:setattr(o,attr,not v)
    return a.astype(np.float16)
if 'o' in jobs:np.save(out+'-o.npy',but(thin,'visible_camera',False,out+'.exr',sc))
if 'n' in jobs:np.save(out+'-n.npy',but(thin,'hide_render',True,out+'.exr',sc))
if 't' in jobs:np.savez(out+'-t.npz',ground=but([o for k,o in ex.items() if k not in('table','bits','crumbs')],'visible_camera',False,out+'.exr',.6*sc),ref=rf)
