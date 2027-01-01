# Measures CPU time per frame in a 4v4. Headless software rendering, so compare runs, not absolute numbers.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':723,'height':320},device_scale_factor=2.6)
    g.route('**/phaser.min.js',lambda r:r.fulfill(path='node_modules/phaser/dist/phaser.min.js',content_type='text/javascript'))
    g.route('http://app/',lambda r:r.fulfill(path='dist-preview/blockfire.html',content_type='text/html'))
    g.goto('http://app/'); g.wait_for_timeout(1500)
    g.evaluate("profile.mode=2; profile.map=0; game.scene.getScene('menu').scene.start('game'); 0"); g.wait_for_timeout(2500)
    print(g.evaluate("""new Promise(res=>{let t=0,a=[];const s=()=>t=performance.now(),e=()=>a.push(performance.now()-t);
      game.events.on('prestep',s); game.events.on('postrender',e);
      setTimeout(()=>{a.sort((x,y)=>x-y);res({frames:a.length,median_ms:+a[a.length>>1].toFixed(1),p95_ms:+a[Math.floor(a.length*.95)].toFixed(1)})},8000)})"""))
