"""遊戲 smoke test：主選單、開局、推時間、開晒面板、參觀隔籬、存檔。three.js 由本機供應（工作區連唔到 cdnjs）。
用法：python3 tests/game_smoke.py [快：只截少量圖]"""
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from game_smoke_lib import THROTTLE, RENDER_MS, SLOW_RAF, shot as _shot
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'standalone.html')
THREE = os.environ.get('THREE_JS') or os.path.join(ROOT, 'vendor', 'three.min.js')  # three.js r128（MIT），測試唔使上網
SHOTS = os.path.join(ROOT, 'shots'); VER = os.environ.get('VER', 'v020')
errs = []
def shot(pg, name): _shot(pg, '%s_%s' % (VER, name))
def page(b, w, h, scheme='dark'):
    pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=scheme); pg.set_default_timeout(120000)
    pg.route('**/three.min.js', lambda r: r.fulfill(path=THREE, content_type='application/javascript'))
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.add_init_script('window.NOPOP_INIT = 1; try{localStorage.clear()}catch(e){}'); pg.add_init_script(SLOW_RAF)
    pg.goto(URL); pg.wait_for_function('window.G && document.querySelector("#title .op")', timeout=60000)
    pg.evaluate(THROTTLE, RENDER_MS)
    return pg
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = page(b, 1440, 900)
    time.sleep(2); shot(pg, 'title_1440')
    pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]')
    pg.wait_for_selector('#modalWrap:not([hidden])'); shot(pg, 'story')
    pg.click('[data-act=modalBtn]')
    pg.evaluate('() => { G.autoEv = 1; G.paused = false; G.speed = 1; advance(12.4*60 - G.t); }')
    time.sleep(4); shot(pg, 'lunch_1440')
    gpu = pg.evaluate('() => W3.gpu'); print('gpu', gpu)
    info = pg.evaluate('() => ({cust: LV.cust.length, staff: Object.keys(LV.staff).length, seats: LV.L.seats.length, t: hhmm(G.t), q: LV.queue.length})'); print('live', info)
    for pid, subs in [('biz', ['today', 'week', 'seg', 'take', 'flow']), ('staff', ['list', 'hire', 'rota']), ('fin', ['month', 'cash', 'loan']), ('log', ['all', 'day']), ('report', ['vs', 'aiday', 'year']), ('ai', None), ('plan', None)]:
        if not pg.evaluate('() => !!PANEL.defs["%s"]' % pid): continue
        pg.evaluate('() => openPanel("%s")' % pid)
        subs = subs or pg.evaluate('() => (PANEL.defs["%s"].subs||[]).map(s=>s[0])' % pid)
        for sb in subs:
            pg.evaluate('() => { PANEL.sub = "%s"; renderPanel(true); }' % sb); time.sleep(0.15)
            bad = pg.evaluate("""() => [...document.querySelectorAll('#panel .pbody *')].filter(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length""")
            if bad: errs.append('細捲動區 %s/%s' % (pid, sb))
            if sb in ('today', 'flow', 'list', 'month', 'vs', 'overview', 'time'): shot(pg, 'panel_%s_%s' % (pid, sb))
        pg.evaluate('() => closePanel()')
    # 推一個月：日結、週結、月結
    pg.evaluate('() => { NOPOP = true; advance(60*24*30); NOPOP = false; }')
    st = pg.evaluate('() => ({w: G.s.week, d: G.d, cash: Math.round(cashNow("me")), log: G.log.length, months: Object.keys(G.s.months).length})'); print('after month', st)
    # 參觀隔籬
    pg.evaluate('() => { G.view = "ctl"; liveSwap(); renderHUD(); advance(60); }'); time.sleep(2); shot(pg, 'visit_ctl')
    pg.click('[data-act=visitBack]')
    # 夜晚
    pg.evaluate('() => { var d = 21.2*60 - G.t; if (d < 0) d += 1440; advance(d); }'); time.sleep(2.5); shot(pg, 'night')
    # 存檔再讀
    pg.evaluate('() => saveGame()'); ok = pg.evaluate('() => !!loadSave()'); print('save ok', ok)
    pg.keyboard.press('Escape'); time.sleep(0.3); shot(pg, 'settings')
    for (w, h) in [(1100, 680), (420, 800)]:
        pg.set_viewport_size({'width': w, 'height': h}); time.sleep(1.2); shot(pg, 'hud_%dx%d' % (w, h))
    pg.close(); b.close()
print('errs', errs[:20])
sys.exit(1 if errs else 0)
