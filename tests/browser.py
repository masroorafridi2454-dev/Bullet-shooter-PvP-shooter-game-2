# Needs: npm run preview:html, plus Python Playwright with Chromium.
from playwright.sync_api import sync_playwright
import math
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':723,'height':320},device_scale_factor=2.6,has_touch=True,is_mobile=True)
    g=c.new_page(); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    g.route('**/phaser.min.js',lambda r:r.fulfill(path='node_modules/phaser/dist/phaser.min.js',content_type='text/javascript'))
    g.route('http://app/',lambda r:r.fulfill(path='dist-preview/blockfire.html',content_type='text/html'))
    g.goto('http://app/'); g.wait_for_timeout(2000); cdp=c.new_cdp_session(g)
    W=g.evaluate('game.scale.width/RES'); box=g.locator('canvas').bounding_box(); s=box['width']/W
    pt=lambda x,y,i=1:{'x':box['x']+x*s,'y':box['y']+y*s,'id':i}
    touch=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':pts})
    def tap(x,y): touch('touchStart',[pt(x,y)]); g.wait_for_timeout(120); touch('touchEnd',[]); g.wait_for_timeout(700)
    menu=lambda x,y:tap(x+(W-960)/2,y)
    active=lambda k:g.evaluate(f"game.scene.isActive('{k}')")
    q=lambda js:g.evaluate("(()=>{const s=game.scene.getScene('game'),w=s.world,f=w.fighters[0];"+js+"})()")
    P=lambda js:g.evaluate(js)
    g.screenshot(path='/tmp/menu.png')
    nxt=lambda:menu(905,300)
    menu(730,48); assert active('settings'); menu(730,142); menu(330,505); assert P("JSON.parse(localStorage.getItem('blockfire')).aim")>1
    menu(130,438); assert active('missions') and P('profile.daily.length')==3; g.screenshot(path='/tmp/missions.png'); menu(80,40); assert active('menu')
    menu(880,48); assert active('layout'); tap(W/2-90,140); assert active('menu')
    menu(200,48); assert active('profile') and g.locator('input').count()==1; g.locator('input').fill('Tester'); g.screenshot(path='/tmp/prof.png'); menu(80,40); assert P('profile.name')=='Tester' and g.locator('input').count()==0
    menu(130,222); nxt(); nxt(); menu(660,455); assert P('profile.guns[0]')==0,'cannot buy without coins'
    P('profile.coins=1000'); menu(660,455); assert P('profile.guns[0]')==2 and P('profile.coins')==800,'buy'
    g.screenshot(path='/tmp/guns.png'); menu(80,40)
    menu(130,366); g.screenshot(path='/tmp/map.png'); menu(80,40)
    menu(130,150)
    for i in range(6): nxt()
    menu(660,455); assert P('profile.char')==6; menu(300,476); P('profile.coins=900'); menu(660,455); g.screenshot(path='/tmp/sel.png'); assert P('profile.outfits[6]')==1 and P('profile.coins')==750,'outfit'
    g.screenshot(path='/tmp/sel.png'); menu(80,40)
    menu(790,455); g.wait_for_timeout(2500); q('s.countdown=0'); g.wait_for_timeout(100); assert active('game') and q("return f.char")==6

    q("w.fighters[1].dead=999")
    a=q("return [f.x,f.y,f.angle]")
    touch('touchStart',[pt(140,405)]); touch('touchMove',[pt(140,300)]); g.wait_for_timeout(600); m=q("return [f.x,f.y,f.angle]"); touch('touchEnd',[])
    assert m[1]<a[1]-15 and abs(m[2]-a[2])<1e-6,('stick moves, never turns',a,m)
    a=q("return [f.x,f.y,f.angle]")
    touch('touchStart',[pt(W*0.65,200)]); touch('touchMove',[pt(W*0.65+150,200)]); g.wait_for_timeout(500); m=q("return [f.x,f.y,f.angle]"); touch('touchEnd',[])
    assert m[2]-a[2]>0.5 and math.dist(a[:2],m[:2])<1,('drag turns, never moves',a,m)
    scr=q("const c=s.cameras.main,d=(x,y)=>{const r=c.rotation,dx=x-c.midPoint.x,dy=y-c.midPoint.y;return [(dx*Math.cos(r)-dy*Math.sin(r))*c.zoom+c.width/2,(dx*Math.sin(r)+dy*Math.cos(r))*c.zoom+c.height/2]};return [d(f.x,f.y),d(f.x+Math.cos(f.angle)*200,f.y+Math.sin(f.angle)*200),c.width]")
    k=g.evaluate('RES'); scr=[[v/k for v in scr[0]],[v/k for v in scr[1]],scr[2]/k]
    assert abs(scr[0][0]-scr[2]/2)<3 and 420<scr[0][1]<470 and scr[1][1]<scr[0][1]-100,('low centre, facing up',scr)
    q("w.fighters[1].dead=0;f.hp=5000;Object.assign(f,{x:100,y:330,angle:0});Object.assign(w.fighters[1],{x:320,y:330})"); g.wait_for_timeout(500)
    assert q("return f.ammo[f.weapon]<(f.weapon==2?35:30)"),"auto fire"
    g.screenshot(path='/tmp/play.png')
    q("w.fighters[1].dead=999; w.pickups[0].wait=5"); tap(W-205,365); g.screenshot(path='/tmp/nade.png'); assert q("return f.items.frag")==1,'grenade button'; g.wait_for_timeout(700); g.screenshot(path='/tmp/boom.png'); tap(W-70,290); assert q("return f.weapon")==0,("swap",q("return [f.weapon,f.slots,f.dead,s.paused,s.countdown,f.hp]"))
    tap(W-45,30); assert q("return s.paused"); tap(W/2,360); assert active('menu'),'exit to menu'
    for mode in (4,5,6,7):
        P(f"profile.mode={mode}"); menu(790,455); g.wait_for_timeout(2500); q('s.countdown=0'); g.wait_for_timeout(2500)
        assert q("return !s.paused && !s.ended"),('fresh match state',mode)
        assert q("return w.zones.length+w.flags.length+(w.bomb?1:0)+w.wave")=={4:3,5:2,6:1,7:1}[mode],('objectives',mode)
        tap(W-45,30); assert q('return s.paused'); tap(W/2,360)
    P('profile.mode=0'); menu(790,455); g.wait_for_timeout(2500); q('s.countdown=0'); g.wait_for_timeout(300)
    q("w.damage(w.fighters[1],999,0)"); g.wait_for_timeout(700)
    assert q("return s.killBanner.box.visible && s.killBanner.title.text")=='ELIMINATED','kill banner'
    g.screenshot(path='/tmp/kill.png'); tap(W-45,30); tap(W/2,360)
    P('profile.mode=0'); menu(790,455); g.wait_for_timeout(2500); q('s.countdown=0'); q("w.time=0.01"); g.wait_for_timeout(1800)
    assert P('profile.stats.played')==1 and P('profile.coins')>750,'reward'
    g.screenshot(path='/tmp/end.png')
    assert not errs, errs
    print('browser checks passed')
