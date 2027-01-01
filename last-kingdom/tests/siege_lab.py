"""Private browser harness, run from last-kingdom. Requires Playwright.
python tests/siege_lab.py --wave 30  # manual sandbox
python tests/siege_lab.py --campaign [--webkit]  # 60 Hz simulation
No debug endpoint, query-string switch or player storage on the game site.
"""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

args = argparse.ArgumentParser()
args.add_argument("--wave", type=int, default=30)
args.add_argument("--garrison", action="store_true")
args.add_argument("--fortress", action="store_true")
args.add_argument("--campaign", action="store_true")
args.add_argument("--webkit", action="store_true")
args.add_argument("--strategy", choices=["army","cheap","elite","fort","hedges","mixed"], default="mixed")
options = args.parse_args()
assert 1 <= options.wave <= 10000
root = Path(__file__).resolve().parents[1]
url = "https://siege-lab.invalid/"
errors = []

def route(request):
    name = request.request.url.split("?")[0].split("/")[-1] or "index.html"
    if name == "index.html":
        text = (root / name).read_text()
        text = text.replace("})();</script>", "window.labRun=code=>eval(code);})();</script>")
        request.fulfill(body=text, content_type="text/html")
    else:
        request.fulfill(path=root / name)

with sync_playwright() as pw:
    headless = options.campaign or options.garrison or options.fortress
    browser = (pw.webkit.launch(headless=headless) if options.webkit else
               pw.chromium.launch(headless=headless, executable_path=shutil.which("chromium")))
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route(url + "**", route)
    page.set_default_timeout(60000)
    page.goto(url)
    page.tap("#play")
    page.tap("#beginChapter")
    page.tap("#skipIntro")
    page.wait_for_function("!Menu.active")
    def run(code):
        return page.evaluate("s=>labRun(s)", code)
    if options.fortress:
        print(run((root / "tests/fortress.js").read_text()))
        assert not errors, errors
    elif options.garrison:
        print(run((root / "tests/garrison.js").read_text()))
        assert not errors, errors
    elif not options.campaign:
        run(f"day={options.wave};resources.gold=12000;routes();sync();focus()")
        page.wait_for_event("close", timeout=0)
    else:
        run("paused=true;rate=1;Settings.values.sound=false")
        run("""(()=>{
         const check=(v,label)=>{if(!v)throw Error(label)};
         for(let d=1;d<=65;d++){
          const plan=Waves.plan(d),kinds=Array.from({length:plan.size},(_,i)=>plan.kind(i));
          check(kinds.every(k=>Enemies.classes[k].from<=d),"locked class");
          check(kinds.filter(k=>k==="chief").length===Number(d===30),"chief count");
          check(Boolean(plan.event)===(d%5===0),"warning cadence");
          check(plan.size<=Math.round(1.08*Math.round((42+d*8)*1.27)),"army size");
         }
         newGame();day=30;routes();
         const team=Object.keys(Enemies.classes).map((k,i)=>addFoe(5700+i*15,KY,k,i));
         const [scout,orc,armor,breaker,shaman,boss]=team;
         check(Enemies.arrow(armor,10)===7&&Enemies.arrow(orc,10)===10,"armor");
         const other=addFoe(5760,KY+20,"shaman",0),dead=addFoe(5750,KY,"orc",0);
         dead.hp=0;crowd.rebuild(foes);
         for(const p of team.slice(0,4))p.hp=1;
         Enemies.support(shaman,crowd,10);
         const healed=team.slice(0,4).filter(p=>p.hp>1),health=healed.map(p=>p.hp);
         check(healed.length===3&&dead.hp===0,"healing limit");
         Enemies.support(other,crowd,10.1);
         check(healed.every((p,i)=>p.hp===health[i]),"stacked heal");
         boss.hp=boss.maxHP*.6;Enemies.support(boss,crowd,11);
         check(armor.buff===14,"rally");
         boss.hp=boss.maxHP*.3;Enemies.support(boss,crowd,12);
         check(boss.rage===15,"rage");
         for(const k of Object.keys(Enemies.classes)){
          newGame();day=30;wave();remaining=0;rate=1;
          for(let j=-3;j<=3;j++)for(let m=-3;m<=3;m++)if(Math.abs(m)===3||Math.abs(j)===3){
           const b=hedges.build(5780+j*60,KY+m*60);b.level=1;b.hp=250;b.work=null;
          }
          updateHedgeRoutes();
          const f=addFoe(5780,KY,k,1);
          for(let i=0;i<2400&&f.x<6000;i++){
           update(1/60);
           check(!nav.owners[cell(f.x,f.y)],"crossed hedge: "+k);
          }
          check(hedges.list.length<24&&f.x>=6000,"stuck: "+k);
         }
         newGame();paused=true;rate=1;
        })()""")
        strategy = (root / "tests/strategy.js").read_text()
        for day in range(1,32):
            result = run(strategy + f"('{options.strategy}')")
            print(day, result, flush=True)
            assert result["day"] == day+1 and result["kills"] == result["count"]
            assert not result["warning"] and result["hp"] > 0
            assert result["reward"] == result["expected"]
            if day == 30:
                assert result["won"] and result["fronts"] == 8
                print(run('[Progress.summary(),$("results").textContent]'), flush=True)
                assert run("Progress.summary().wins===1")
                page.tap("#endless")
        assert not errors, errors
    browser.close()
