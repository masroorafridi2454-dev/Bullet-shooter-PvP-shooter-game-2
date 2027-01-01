# Where does frame time go? CPU slowed 4x to approximate a phone; player walks during a 4v4.
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':723,'height':320},device_scale_factor=2.6); g=c.new_page()
    g.route('**/phaser.min.js',lambda r:r.fulfill(path='node_modules/phaser/dist/phaser.min.js',content_type='text/javascript'))
    g.route('http://app/',lambda r:r.fulfill(path='dist-preview/blockfire.html',content_type='text/html'))
    g.goto('http://app/'); g.wait_for_timeout(1500)
    g.evaluate(f"profile.mode=2; profile.map={sys.argv[1]}; game.scene.getScenes(true)[0].scene.start('game'); 0"); g.wait_for_timeout(4000)
    c.new_cdp_session(g).send('Emulation.setCPUThrottlingRate',{'rate':4})
    g.evaluate("""(()=>{const s=game.scene.getScene('game');s.countdown=0;const T=window.T={};
      const wrap=(o,k,n)=>{const f=o[k];o[k]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t,e=T[n]??={ms:0,n:0,max:0};e.ms+=d;e.n++;e.max=Math.max(e.max,d);return r}};
      wrap(s.world,'step','world');s.bots.forEach(x=>wrap(x,'think','bots'));wrap(s,'paint','mapBake');wrap(s,'stream','stream');wrap(s,'dot','minimap');wrap(s.sys,'sceneUpdate','update');
      let t=0;game.events.on('prerender',()=>t=performance.now());game.events.on('postrender',()=>{const e=T.render??={ms:0,n:0,max:0},d=performance.now()-t;e.ms+=d;e.n++;e.max=Math.max(e.max,d)})})()""")
    g.keyboard.down('w'); g.wait_for_timeout(5000); g.keyboard.up('w'); g.keyboard.down('d'); g.wait_for_timeout(5000)
    T=g.evaluate('T'); n=T['update']['n']
    print('frames',n,{k:(round(v['ms']/n,1),'per frame; worst',round(v['max'])) for k,v in T.items()})
