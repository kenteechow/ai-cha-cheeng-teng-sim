"""沙盒 smoke test：開晒每個開局同分頁，捉 JS 錯誤，截圖。"""
import sys, time, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'sandbox_standalone.html')
SHOTS = os.path.join(ROOT, 'shots')
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for (w, h, theme) in [(1440, 900, 'dark'), (1100, 680, 'light'), (420, 800, 'dark')]:
        pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=theme); pg.set_default_timeout(120000)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(URL)
        for op in (['A', 'B', 'C', 'D'] if w == 1440 else ['B']):
            pg.click('[data-act=sbOp][data-v=%s]' % op)
            for tab in ['over', 'month', 'ai', 'tornado', 'mc', 'cmp', 'pay', 'src']:
                if w != 1440 and tab in ('mc', 'cmp'): continue
                if tab == 'pay' and op == 'D': continue
                t0 = time.time()
                pg.click('[data-act=sbTab][data-v=%s]' % tab)
                if tab == 'mc': pg.wait_for_selector('#chMC svg', timeout=120000)
                if tab == 'cmp': pg.wait_for_selector('#chCmp svg', timeout=120000)
                if tab == 'pay': pg.wait_for_selector('#chPay svg', timeout=120000)
                if tab == 'tornado': pg.wait_for_selector('#chTor svg', timeout=60000)
                dt = time.time() - t0
                if dt > 3: print('  慢：', op, tab, '%.1fs' % dt)
                if (op == 'B' or w != 1440) and tab in ('over', 'ai', 'tornado', 'mc', 'month', 'cmp', 'pay'):
                    pg.screenshot(path=os.path.join(SHOTS, 'v010_sandbox_%s_%s_%dx%d_%s.png' % (op, tab, w, h, theme)), full_page=True)
            pg.click('[data-act=sbTab][data-v=over]')
        # 細捲動區檢查：卡片入面唔應該有細捲動區（表格 .tw 橫向捲除外）
        bad = pg.evaluate("""() => [...document.querySelectorAll('.card *')].filter(e => e.scrollHeight > e.clientHeight + 2 && getComputedStyle(e).overflowY.match(/auto|scroll/)).length""")
        if bad: errs.append('細捲動區 %d 個 @%dx%d' % (bad, w, h))
        hscroll = pg.evaluate("() => document.documentElement.scrollWidth > innerWidth + 2")
        if hscroll: errs.append('成頁橫向捲 @%dx%d' % (w, h))
        pg.close()
    b.close()
print('errs', errs)
sys.exit(1 if errs else 0)
