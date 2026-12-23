# python src/early.py   somebody who scrolls at once: new browser, open, wait 1.5 s, scroll at normal speed. In every frame the words must belong to the picture
# (the still of that step, or its live parts), and two captions are never visible together.
import os,sys,time,http.server,threading,functools
from playwright.sync_api import sync_playwright
D=os.path.abspath(os.path.dirname(__file__)+'/..');bad=0
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
http.server.ThreadingHTTPServer.request_queue_size=128
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D));threading.Thread(target=s.serve_forever,daemon=True).start()
WATCH="""window.REC=[];(function w(){const p=document.querySelector('.pin');if(p){const o=e=>{const c=getComputedStyle(e);return c.visibility=='hidden'?0:+c.opacity},s=[...p.querySelectorAll('.say')].map(o),q=[...p.querySelectorAll('.still')],c=q.map(o);
REC.push([Math.round(performance.now()),s.map((v,k)=>v>.04?k:-1).filter(k=>k>=0),c.map((v,k)=>v>.5?k:-1).filter(k=>k>=0),p.classList.contains('live'),!!p.dataset.all,q.findIndex(e=>e.classList.contains('on')),q.map(e=>e.querySelector('img')).filter(i=>i.complete&&i.naturalWidth).length,(-p.parentNode.getBoundingClientRect().top/(p.parentNode.offsetHeight-innerHeight)*6.5)%1,p.classList.contains('open')&&c.some(v=>v>.04)])}requestAnimationFrame(w)})()"""
with sync_playwright() as p:
  for w,h,v in((1440,900,1000),(390,780,800)):
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']);m=w<800;g=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,device_scale_factor=1).new_page();g.add_init_script(WATCH)
    g.on('pageerror',lambda x:print('PAGE',str(x)[:300],flush=True));g.goto(f'http://127.0.0.1:{s.server_port}/index.html',wait_until='commit');g.wait_for_timeout(1500);t0=time.time();y=0
    while y<4.6*h:y=(time.time()-t0)*v;g.evaluate(f"scrollTo({{top:{y},behavior:'instant'}})");g.wait_for_timeout(16)
    g.evaluate("()=>{const r=document.querySelector('.stage');scrollTo({top:r.offsetTop+(r.offsetHeight-innerHeight)*3/6.5,behavior:'instant'})}");g.wait_for_selector('.pin[data-all]',state='attached',timeout=60000);g.wait_for_timeout(1500);R=g.evaluate('REC');b.close()  # back to the basket: there the still must hand over to the live picture
    two=[r for r in R if len(r[1])>1];ok=lambda r,k:k in r[2] or r[5]==k or r[3] and(k==0 or r[4]);wrong=[r for r in R if len(r[1])==1 and not ok(r,r[1][0])];end=R[-1];stuck=end[5]>=0 or not end[1];ghost=[r for r in R if r[8] and r[1]!=[6] and .45<r[7]<.88]  # a still fading over a live picture that is already on its way (after the last step nothing moves any more)
    L=next((r[0] for r in R if r[3]),0);A=next((r[0] for r in R if r[4]),0);S=next((r[0] for r in R if r[6]==7),0);bad+=len(two)+len(wrong)+stuck+(len(ghost)>2)
    G=max((b[0]-a[0],a[0]) for a,b in zip(R,R[1:]));print(f'{w}: {len(R)} frames (longest wait {G[0]} ms at {G[1]}), two captions together {len(two)}, words without their picture {len(wrong)}, double pictures {len(ghost)}, handed over at the end {not stuck} | first live picture {L} ms, all steps live {A} ms, stills loaded {S} ms',(two+wrong)[:3] or '',flush=True)
print('ALL FINE' if not bad else f'{bad} WRONG');sys.stdout.flush();os._exit(bad>0)
