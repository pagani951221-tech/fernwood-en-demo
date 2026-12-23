# Uses the page like a person: cuts with the mouse, with a finger and with the keyboard, puts the loaf back, swipes up, changes the day.
# python src/hand.py   prints what the page says; pictures in shots/hand-*.jpg
import os,sys,http.server,threading,functools
sys.stdout.reconfigure(encoding='utf8')
from playwright.sync_api import sync_playwright
D=os.path.abspath(os.path.dirname(__file__)+'/..');bad=0
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
http.server.ThreadingHTTPServer.request_queue_size=128
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D));threading.Thread(target=s.serve_forever,daemon=True).start()
def say(n,ok,x=''):
  global bad;bad+=not ok;print('ok  ' if ok else 'BAD ',n,x,flush=True)
with sync_playwright() as p:
  b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
  for w,h in((1440,900),(390,780)):
    m=w<800;g=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,device_scale_factor=2 if m else 1).new_page();E=[];g.on('pageerror',lambda x:E.append(str(x)[:200]))
    g.goto(f'http://127.0.0.1:{s.server_port}/');g.wait_for_selector('.pin.live',state='attached',timeout=30000);B=lambda:g.inner_text('#slice');shot=lambda n:g.screenshot(path=f'{D}/shots/hand-{w}-{n}.jpg',type='jpeg',quality=88)
    
    try:g.wait_for_function("document.querySelector('#slice').textContent=='Put it back'",timeout=20000) # a busy computer needs longer
    except Exception:pass
    g.wait_for_timeout(1200);say(f'{w} opens by itself',B()=='Put it back')
    g.focus('#slice');g.keyboard.press('Enter');g.wait_for_timeout(1400);say('keyboard closes it',B()=='Slice it');shot('closed')
    if m:
      c=g.context.new_cdp_session(g);T=lambda t,x=0,y=0:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
      T('touchStart',40,520)
      for i in range(26):
        T('touchMove',40+i*12,520-i*5);g.wait_for_timeout(16)
        if i==15:shot('line')
      T('touchEnd');say('page did not move while cutting',g.evaluate('scrollY')<3,g.evaluate('scrollY'))
    else:
      g.mouse.move(980,300);g.mouse.down();t0=g.evaluate('performance.now()');g.mouse.move(960,400,steps=6)
      g.mouse.move(900,640,steps=12);shot('line');g.mouse.move(860,880,steps=10);g.mouse.up()
    g.wait_for_timeout(1500);say('cut by hand opens it',B()=='Put it back');shot('cut')
    if not m:
      g.mouse.move(300,560);g.mouse.down();g.mouse.move(700,600,steps=10);g.mouse.move(1380,640,steps=14);g.mouse.up();g.wait_for_timeout(1500);say('second cut, lengthwise',B()=='Put it back');shot('cut2')
    else:
      T('touchStart',200,560)
      for i in range(20):T('touchMove',200+i%3,560-i*20);g.wait_for_timeout(12)
      T('touchEnd');g.wait_for_timeout(400);say('swipe up scrolls',g.evaluate('scrollY')>200,g.evaluate('scrollY'))
    g.wait_for_selector('.pin[data-all]',state='attached',timeout=30000)
    g.evaluate("document.querySelector('#week').scrollIntoView({behavior:'instant'})");g.wait_for_timeout(400)
    for d in('Mon','Tue','Sat','Sun'):
      x=g.query_selector_all(f'#days button:text-is("{d}")')
      if not x:say(d,d=='Mon','not offered, closed');continue
      x[0].click();g.wait_for_timeout(650);n=g.eval_on_selector_all('#bakes tbody tr','r=>r.length');times=g.eval_on_selector_all('#bakes tbody td:first-child','t=>t.map(x=>x.firstChild.data)');k=[int(a.split(':')[0])*60+int(a.split(':')[1]) for a in times]
      say(d,k==sorted(k),f"{g.inner_text('#bakes caption')} | {n} breads | {times[0]} to {times[-1]} | {g.inner_text('#off')[:70]}")
    shot('week');say('no script errors',not E,E)
print('problems',bad,flush=True);os._exit(bad)
