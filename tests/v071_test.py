"""v0.7.1：存檔讀返之後過週尾唔會卡住；G 入面唔可以有 function（存檔會冇咗）；卡住咗嘅舊存檔救得返。"""
import sys, os, time, json
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import THREE, URL
from playwright.sync_api import sync_playwright
fails, errs = [], []
def ok(c, m):
    if not c: fails.append(m)
def page(b, save=None):
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.set_default_timeout(120000)
    pg.route('**/three.min.js', lambda r: r.fulfill(path=THREE, content_type='application/javascript'))
    pg.on('pageerror', lambda e: errs.append(str(e) + ' @ ' + (e.stack or '')[:400]))
    pg.add_init_script('try{localStorage.clear();%s}catch(e){}' % ('localStorage.setItem("cct-save-v2", %s)' % json.dumps(save) if save else ''))
    pg.goto(URL); pg.wait_for_function('window.G && document.querySelector("#title .op")', timeout=60000)
    return pg
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = page(b)
    pg.click('[data-act=pickOp][data-v=C]'); pg.click('[data-act=startOp][data-v=C]'); pg.click('[data-act=modalBtn]')
    pg.evaluate('() => { NOPOP=true; advance(7*1440*3 + 6*1440 - G.t + 20*60); NOPOP=false; nextModal(); saveGame(); }')
    fn = pg.evaluate('''() => { var out = []; (function walk(o, path, d) { if (!o || typeof o !== 'object' || d > 6) return; for (var k in o) { var v = o[k]; if (typeof v === 'function') out.push(path + '.' + k); else if (v && typeof v === 'object') walk(v, path + '.' + k, d + 1); } })(G, 'G', 0); return out.slice(0, 10); }''')
    ok(not fn, 'G 入面有 function：%s' % fn)
    sv = pg.evaluate('() => localStorage.getItem("cct-save-v2")'); pg.close()
    # 讀返存檔，行過週尾
    pg = page(b, sv); pg.click('[data-act=continue]'); time.sleep(0.5)
    w0 = pg.evaluate('() => G.s.week')
    pg.evaluate('() => { NOPOP=true; advance(2*1440); NOPOP=false; }')
    ok(pg.evaluate('() => G.s.week') > w0 and pg.evaluate('() => !!today()'), '讀檔之後過唔到週尾')
    pg.close()
    # 卡咗喺週尾嘅存檔（G.d = 7）都救得返
    o = json.loads(sv); o['G']['d'] = 7; o['G']['t'] = 0; o['G']['chal'] = {'week': o['G']['s']['week'] - 1, 'text': '本週客人 1 位或以上', 'target': 1, 'dir': 1}
    pg = page(b, json.dumps(o)); pg.click('[data-act=continue]'); time.sleep(0.5)
    pg.evaluate('() => { G.speed = 4; G.paused = false; }'); time.sleep(3)
    ok(pg.evaluate('() => !!today() && G.d < 7'), '卡住咗嘅存檔救唔返')
    b.close()
ok(not errs, '錯誤：%s' % errs[:3])
print('FAIL' if fails else 'OK v071', fails)
