# Pictures from the live scene: what shows before the 3D is ready, what shows without 3D, and the half loaf further down the page.
# The stills carry a margin round the 1440x900 / 390x780 view (same scale, wider lens), so style.css can lay them exactly over the live picture in every window.
# python src/stills.py land|port|half
import sys,os,io,http.server,threading,functools
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
D=os.path.abspath(os.path.dirname(__file__)+'/..');M=sys.argv[1];P=M=='port';w,h=(620,860) if P else (1500,1100) if M=='half' else (2160,1200)
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
http.server.ThreadingHTTPServer.request_queue_size=128
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
  b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']);g=b.new_context(viewport={'width':w,'height':h},is_mobile=P,has_touch=P,device_scale_factor=2 if P else 1).new_page();g.on('pageerror',lambda x:print('PAGE',str(x)[:300],flush=True))
  g.goto(f'http://127.0.0.1:{s.server_port}/index.html?still');g.wait_for_selector('.pin[data-all]',state='attached',timeout=40000);g.add_style_tag(content='.top,.say,.still{display:none!important}');g.wait_for_timeout(900)
  if M=='half':
    g.evaluate("()=>{tm.uniforms.al.value=1;Object.defineProperty(tm.uniforms.k,'value',{get:()=>0,set(){}});near.children[0].visible=false;slice({x:-2.7,z:-9},{x:-1.9,z:9})}");g.wait_for_timeout(2500)
    g.evaluate("()=>{const k=S.keys.land[0];fl.clear();O.v=O.want=.002;O.vel=0;parts[1].scale.setScalar(1e-4);Object.assign(k,{t:[1.2,3.8,-2],a:.50,e:.25,d:36,x:.0,y:0});k.p=[...k.p];k.p[5]=1.02;S.jump()}");g.add_style_tag(content='.pin,body,html{background:none!important}');g.wait_for_timeout(900)
    i=Image.open(io.BytesIO(g.screenshot(omit_background=True)));a=np.array(i)[:,::-1].copy();q=np.arange;r=np.clip((w-q(w))/300,0,1)[None]*np.clip((h-q(h))/160,0,1)[:,None];s=a[...,3]/255.;a[...,3]=(255*np.where(s>.97,s,np.clip((s-.05)/.95,0,1)*r)).astype(np.uint8);i=Image.fromarray(a)  # this half has its cut side to the window; mirrored, because it comes in from the left. The shadow runs out softly before the edge
    x0,y0,x1,y1=i.getchannel('A').point(lambda v:255*(v>3)).getbbox();i=i.crop((x0,y0,x1+40,y1));i.save(f'{D}/img/half.webp',quality=80,method=6);print('half',i.size,os.path.getsize(f'{D}/img/half.webp')//1024,'KB',flush=True);os._exit(0)
  if P:g.evaluate("()=>{S.wide=860/780;for(const k of S.keys.port)k.y=(40+780*k.y)/860;S.jump()}")
  else:g.evaluate("()=>{S.wide=1200/900;for(const k of S.keys.land){k.x*=1440/2160;k.y*=900/1200}S.jump()}")
  for f in range(7):
    g.evaluate("f=>{const r=document.querySelector('.stage');scrollTo({top:r.offsetTop+(r.offsetHeight-innerHeight)*f/6.5,behavior:'instant'})}",f);g.wait_for_timeout(1700);n=f'{D}/img/s{f}'+('-m' if P else '')+'.webp'
    Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(n,quality=74,method=6);print(n[-10:],os.path.getsize(n)//1024,'KB',flush=True)
os._exit(0)
