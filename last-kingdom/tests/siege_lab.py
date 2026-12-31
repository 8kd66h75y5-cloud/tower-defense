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
args.add_argument("--campaign", action="store_true")
args.add_argument("--webkit", action="store_true")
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
    headless = options.campaign
    browser = (pw.webkit.launch(headless=headless) if options.webkit else
               pw.chromium.launch(headless=headless, executable_path=shutil.which("chromium")))
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route(url + "**", route)
    page.set_default_timeout(60000)
    page.goto(url)
    page.tap("#play")
    page.wait_for_function("!Menu.active")
    def run(code):
        return page.evaluate("s=>labRun(s)", code)
    if not options.campaign:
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
        for day in range(1,32):
            result = run("""(()=>{
             paused=false;
             const wait=n=>{for(let i=0;i<n;i++)update(1/60)};
             for(let i=0;i<4;i++){
              for(const k of ['archers','towers','gate','wall','hall','size']){
               $('stronghold').click();$('buy-'+k).click();council.close();
              }
              wait(780);
             }
             if(day>=10){
              $('stronghold').click();$('masterBuy').click();council.close();
              wait(1700);
              for(let i=0;i<24;i++){
               const a=i*Math.PI/12+Math.PI;
               for(let j=0;j<20;j++){
                const x=KX+(500+5*j)*Math.cos(a+j*.009),y=KY+(500+5*j)*Math.sin(a+j*.009);
                if(!canBuild(x,y))continue;
                mode="tower";place(x,y);break;
               }
               if(resources.gold<45)break;
              }
              wait(380);
              for(let l=1;l<5;l++){
               for(const b of buildings)if(b.type==="tower"&&b.level===l){
                selected=b;$("upgrade").click();
               }
               wait(730);
              }
             }
             const count=waveSize(),start=cleared,gold=resources.gold;
             wave();
             const phases=new Set(),origins=new Set();
             let steps=0;
             for(;steps<18000&&active&&!ended;steps++){
              const n=spawned;update(1/60);
              if(n!==spawned&&foes.length)origins.add(foes.at(-1).origin);
              if(chief)phases.add(chief.stage);
             }
             sync();paused=true;
             return [day,count,cleared-start,Math.round(hallHP),built,steps,resources.gold-gold,
                     [...phases],origins.size,saves.warning,$('triumph').open];
            })()""")
            print(day, result, flush=True)
            nxt, count, kills, hp, built, ticks, reward, phases, fronts, warning, won = result
            assert nxt == day+1 and count == kills and not warning and hp > 0
            assert reward == 2*count+35+(300 if day==30 else 0)
            if day == 30:
                assert won and phases == [1,2,3] and fronts == 8
                page.tap("#endless")
        assert not errors, errors
    browser.close()
