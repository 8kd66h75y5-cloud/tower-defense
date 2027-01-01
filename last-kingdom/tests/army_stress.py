"""python tests/army_stress.py . [wk] — supply a v23 game directory for baseline."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
import shutil
root=Path(sys.argv[1]).resolve()
url='https://army-lab.invalid/'
wk='wk' in sys.argv

with sync_playwright() as pw:
 b=pw.webkit.launch() if wk else pw.chromium.launch(executable_path=shutil.which('chromium'))
 page=b.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True)
 errors=[]
 def err(e):errors.append(str(e));print('ERR',e,flush=True)
 page.on('pageerror',err)
 page.on('response',lambda r:err(str(r.status)+r.url) if r.status>=400 else None)
 def route(r):
  f=r.request.url.split('?')[0].split('/')[-1] or "index.html"
  if f=='index.html':
   s=(root/f).read_text().replace('})();</script>','window.inspectGame=code=>eval(code);})();</script>')
   r.fulfill(body=s,content_type='text/html')
  else:r.fulfill(path=root/f)
 page.route(url.rsplit('/',1)[0]+'/**',route)
 page.goto(url)
 page.set_default_timeout(30000)
 def e(code):return page.evaluate('x=>inspectGame(x)',code)

 tap=page.tap
 # private sandbox
 tap('#play');tap('#beginChapter');tap('#skipIntro');page.wait_for_function("!Menu.active")
 page.evaluate("s=>window.deployArmy=s",Path(__file__).with_name("load-army.js").read_text())
 for n,m in [(100,10),(500,35),(1000,60),(2000,100),(5000,100)]:
  e(f'window.N={n};window.M={m}')
  print(e("""(()=>{newGame();day=25;rate=1;cx=KX-200;cy=KY;z=.36;Settings.values.weather=false;Settings.values.sound=false;
  wave();remaining=0;gateHP=1e6;for(const w of siege.walls)w.hp=1e6;
  for(let i=0;i<N;i++){
   const a=Math.PI+i*2.39996323,r=495+Math.sqrt(i)*12;
   let x=KX+r*Math.cos(a),y=KY+r*Math.sin(a);
   if(dist[cell(x,y)]<=0){const j=nav.pools[5][i%nav.pools[5].length];x=gx(j);y=gy(j)}
   addFoe(x,y,"orc",i*.17).hp=10000;
  }
  if(typeof army!=="undefined")eval(window.deployArmy);
  window.sample24=null;
  const times=[],start=performance.now()+1200;
  let t0;
  function sample(t){
   if(typeof army!=="undefined")for(const s of army.units)s.hp=1;
   if(t>=start){if(!times.length)t0=clock;times.push(t)}
   if(t<start+12000)requestAnimationFrame(sample);
   else window.sample24=[times.length,Math.round(10000*(times.length-1)/(t-times[0]))/10,Math.round(100*(clock-t0)*1000/(t-times[0]))/100,foes.length,typeof army!=="undefined"?army.units.length:0];
  }
  requestAnimationFrame(sample);return [N,M]})()"""),flush=True)
  page.wait_for_function('window.sample24',timeout=60000)
  print(page.evaluate("sample24"),flush=True)
  assert not errors,errors
