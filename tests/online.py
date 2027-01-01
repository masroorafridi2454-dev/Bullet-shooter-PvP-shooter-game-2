# Two browser windows: host a room, join by code, play. Needs `npm run build`.
# Uses local signalling (#local), so it does not touch Firebase.
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(args=['--disable-features=WebRtcHideLocalIpsWithMdns','--disable-background-timer-throttling','--disable-renderer-backgrounding']); c=b.new_context(viewport={'width':723,'height':320}); errs=[]
    def serve(r):
        path=r.request.url.split('//app.test/')[1].split('#')[0] or 'index.html'
        r.fulfill(path=os.path.join('dist',path),content_type='text/javascript' if path.endswith('.js') else 'text/html')
    c.route('http://app.test/**',serve)
    def page():
        g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.goto('http://app.test/#local'); g.wait_for_timeout(2000); return g
    host,guest=page(),page()
    def tap(g,x,y):
        W=g.evaluate('game.scale.width/RES'); box=g.locator('canvas').bounding_box(); s=box['width']/W
        g.bring_to_front(); g.mouse.move(box['x']+(x+(W-960)/2)*s,box['y']+y*s); g.mouse.down(); g.wait_for_timeout(150); g.mouse.up(); g.wait_for_timeout(600)
    lobby=lambda g:g.evaluate("game.scene.getScene('lobby')")
    tap(host,790,289); tap(host,480,140); host.wait_for_timeout(1000)
    code=host.evaluate("game.scene.getScene('lobby').room.code")
    tap(guest,790,289); guest.locator('#code').fill(code); tap(guest,480,380); guest.wait_for_timeout(4000)
    assert host.evaluate("game.scene.getScene('lobby').guests.length")==1,('join',guest.evaluate("game.scene.getScene('lobby').note"),errs)
    tap(host,480,425); host.wait_for_timeout(3000)
    q=lambda g,js:g.evaluate("(()=>{const s=game.scene.getScene('game'),w=s.world;"+js+"})()")
    for g in (host,guest): assert g.evaluate("game.scene.isActive('game')"),'started'; q(g,'s.countdown=0')
    assert q(guest,'return s.my')==1
    before=q(host,'return [w.fighters[1].x,w.fighters[1].y]')
    guest.bring_to_front(); guest.keyboard.down('w'); guest.wait_for_timeout(1500); guest.keyboard.up('w')
    host.bring_to_front(); host.wait_for_timeout(1500)
    after=q(host,'return [w.fighters[1].x,w.fighters[1].y]'); assert abs(after[1]-before[1])>40,('guest moves on host',before,after)
    guest.bring_to_front(); guest.wait_for_timeout(1000)
    seen=q(guest,'return [w.fighters[1].x,w.fighters[1].y]'); assert abs(seen[1]-after[1])<80,('guest sees host state',after,seen)
    guest.close(); host.bring_to_front(); host.wait_for_timeout(8000)
    assert q(host,'return s.bots.length')==1,'bot replaces a guest who left'
    assert not errs, errs
    print('online checks passed')
