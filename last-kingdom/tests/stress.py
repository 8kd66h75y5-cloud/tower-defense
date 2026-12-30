"""Run from last-kingdom with Python 3, Playwright, psutil and Chromium on PATH.

Example: python tests/stress.py . > after.log
Append --webkit for the extra 1000-actor x3 check with Playwright WebKit.
Give the extracted v14 directory as the argument for the control run.
The browser routes only local copies. No test hooks ship in the game.
"""
import json
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright
import psutil

root = Path(sys.argv[1]).resolve()
webkit = "--webkit" in sys.argv[2:]
url = "https://benchmark.invalid/last-kingdom/"
hook = """ if(!paused&&window.groups&&clock-lastGroup>=6){
  foes=groups[++groupIndex];lastGroup=clock;
 }
 const startLogic=performance.now();tick(elapsed);const elapsedLogic=performance.now()-startLogic;
 if(window.bench){
  const b=window.bench;b.logic+=elapsedLogic;b.frames++;
  b.times.push(performance.now()-b.last);b.last=performance.now();
  if(b.frames%5===1){b.visible+=foes.filter(f=>visible(f.x,f.y,0)).length;b.samples++}
 }
 draw();sync();"""


def serve(route):
    name = route.request.url.split("?")[0].split("/")[-1] or "index.html"
    path = root / name
    if path.suffix in (".mp3", ".wav"):
        route.fulfill(path=path)
        return
    source = path.read_text(encoding="utf-8")
    if name == "index.html":
        assert " tick(elapsed);draw();sync();" in source
        source = source.replace(" tick(elapsed);draw();sync();", hook)
        source = source.replace("})();</script>", "window.inspectGame=code=>eval(code);})();</script>")
    if name == "weather.js":
        source = source.replace("return {advance};", "return {advance,change};")
    mime = {".html": "text/html", ".js": "application/javascript", ".css": "text/css"}
    route.fulfill(body=source, content_type=mime[path.suffix])


def rss():
    sizes = []
    for proc in psutil.Process().children(recursive=True):
        try:
            if "WPEWebProcess" in proc.name() or "--type=renderer" in proc.cmdline():
                sizes.append(proc.memory_info().rss)
        except psutil.Error:
            pass
    return round(max(sizes) / 1048576, 1)


with sync_playwright() as pw:
    browser = pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route(url + "**", serve)
    page.goto(url)
    page.tap("#play")
    page.wait_for_function("!Menu.active")

    def game(code):
        return page.evaluate("code=>inspectGame(code)", code)

    game("""window.loadScene=(count,level)=>{
        window.groups=null;newGame();rate=3;day=30;active=true;remaining=0;paused=true;
        Weather.change(0);Atmosphere.update(20);
        cx=4000;cy=KY;z=level||minimum();
        // Fill the clear strip nearest the road first, then expand the formation.
        for(let row=0;row<151&&foes.length<count;row++){
            const y=KY+Math.ceil(row/2)*20*(row%2?-1:1);
            for(let x=4400;x>=2400&&foes.length<count;x-=20){
                if(dist[cell(x,y)]<=0)continue;
                const i=foes.length,orc=i%3===0,a=i*2.399;
                const f={x,y,phase:a,kind:orc?'orc':'goblin',hp:12,reserved:0,pace:108*(.91+.18*random()),
                    lane:(random()-.5)*1280,gate:random()*44-22,dir:0,speed:0,step:random()*TAU,
                    cadence:.9+random()*.2,radius:orc?9.2:6.9,motion:0,facing:0,gait:a%TAU};
                waypoint(f);foes.push(f);
            }
        }
        window.lastGroup=window.groupIndex=0;
        window.groups=Array.from({length:11},()=>foes.map(f=>({...f})));
        foes=groups[0];
        draw();sync();
        if(foes.length!==count)throw Error('wrong count');return z;
    }""")
    print("browser", browser.version, flush=True)
    speeds = [3] if webkit else [1, 3]
    counts = [1000] if webkit else [100, 500, 1000, 2000, 3000, 5000]
    # Rows: speed, zoom, count, FPS, mean frame ms, mean logic ms, p95 frame ms,
    # delivered rate, mean visible, duration ms, frames, final count, RSS MiB.
    for speed in speeds:
        for z in [0, .8, 4]:
            for n in counts:
                scale = game(f"loadScene({n},{z})")
                page.wait_for_timeout(300)
                game(f'rate={speed};paused=false')
                page.wait_for_timeout(320)
                data = game("""(async()=>{await new Promise(requestAnimationFrame);const a=performance.now(),sim=clock;
                    window.bench={logic:0,frames:0,visible:0,samples:0,times:[],last:a};
                    while(performance.now()-a<15000)await new Promise(requestAnimationFrame);
                    const dt=performance.now()-a,b=bench;window.bench=null;paused=true;
                    b.times.sort((a,b)=>a-b);
                    return [b.frames*1000/dt,dt/b.frames,b.logic/b.frames,b.times[Math.floor(.95*b.frames)],(clock-sim)*1000/dt,b.visible/b.samples,dt,b.frames,foes.length]} )()""")
                print(json.dumps([speed, scale, n, *[round(x, 3) for x in data], rss()]), flush=True)
                assert data[-1] == n and not errors, errors
    print('PASS')
