import os, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'standalone.html')
THREE = os.environ.get('THREE_JS') or os.path.join(ROOT, 'vendor', 'three.min.js')  # three.js r128（MIT），測試唔使上網
SHOTS = os.path.join(ROOT, 'shots')
errs = []
# 呢部機冇 GPU：遊戲邏輯照行，但 WebGL 最多每 RENDER_MS 毫秒先真畫一次（0＝每幀都畫）；截圖前一定真畫一次。
# 要驗每幀畫面嘅測試（錄片）用 open_game(..., render_ms=0)。
# 畫質預設用「低」（同慢機玩家一樣）；想截靚圖就設 GFX=hi。
RENDER_MS = int(os.environ.get('RENDER_MS', '3000'))
THROTTLE = '''(ms) => { if (!window.W3 || !W3.r) return; if (window.gfxApply) { SET.gfx = "''' + os.environ.get('GFX', 'lo') + '''"; gfxApply(); } if (!ms) return; var R = W3.r.render.bind(W3.r), last = 0;
  W3.r.render = function (a, b) { var t = performance.now(); if (window.FORCE_R || t - last > ms) { R(a, b); last = performance.now(); } }; }'''
# 主循環改做每秒約 15 幀，截圖嗰刻停低（HOLD），唔使同每秒 60 幀嘅繪圖排隊（以前一張圖要等成 27 秒）。
SLOW_RAF = '''(() => { var T = 65, n = 0, on = {}; window.requestAnimationFrame = function (f) { var i = ++n; on[i] = 1; setTimeout(function g() { if (!on[i]) return; if (window.HOLD) { setTimeout(g, 50); return; } delete on[i]; f(performance.now()); }, T); return i; };
  window.cancelAnimationFrame = function (i) { delete on[i]; }; })();'''
def shot(pg, name):
    os.makedirs(SHOTS, exist_ok=True)
    pg.evaluate('() => { window.HOLD = true; window.FORCE_R = true; try { if (window.W3 && W3.ready) W3.r.render(W3.scene, W3.cam); } finally { window.FORCE_R = false; } }')
    try: pg.screenshot(path=os.path.join(SHOTS, name + '.png'))
    finally: pg.evaluate('() => { window.HOLD = false; }')
def open_game(p, w, h, scheme='dark', render_ms=None):
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=scheme)
    pg.set_default_timeout(int(os.environ.get('PW_TIMEOUT', '120000')))  # 呢部機冇 GPU，swiftshader 並行跑時一幀可以要幾秒
    pg.route('**/three.min.js', lambda r: r.fulfill(path=THREE, content_type='application/javascript'))
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.add_init_script('try{localStorage.clear()}catch(e){}'); pg.add_init_script(SLOW_RAF)
    pg.goto(URL); pg.wait_for_function('window.G && document.querySelector("#title .op")', timeout=60000)
    pg.evaluate(THROTTLE, RENDER_MS if render_ms is None else render_ms)
    return b, pg
