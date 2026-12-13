import os, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'standalone.html')
THREE = os.environ.get('THREE_JS') or os.path.join(ROOT, 'vendor', 'three.min.js')  # three.js r128（MIT），測試唔使上網
SHOTS = os.path.join(ROOT, 'shots')
errs = []
def shot(pg, name): pg.screenshot(path=os.path.join(SHOTS, name + '.png'))
def open_game(p, w, h, scheme='dark'):
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=scheme)
    pg.set_default_timeout(int(os.environ.get('PW_TIMEOUT', '120000')))  # 呢部機冇 GPU，swiftshader 並行跑時一幀可以要幾秒
    pg.route('**/three.min.js', lambda r: r.fulfill(path=THREE, content_type='application/javascript'))
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.add_init_script('try{localStorage.clear()}catch(e){}')
    pg.goto(URL); pg.wait_for_function('window.G && document.querySelector("#title .op")', timeout=60000)
    return b, pg
