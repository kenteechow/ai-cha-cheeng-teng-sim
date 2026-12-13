"""v0.8.3：收工唔再彈日結紙、營業中唔再逐位客彈；每個鐘彈一次結賬總額，加埋 = HUD「今日」= 收工營業額。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
with sync_playwright() as p:
    b, pg = open_game(p, 1440, 900)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    for op in 'BA':
        if op == 'A':
            pg.evaluate('() => { location.reload(); }'); pg.wait_for_function('window.G && document.querySelector("#title .op")', timeout=60000)
        pg.click(f'[data-act=pickOp][data-v={op}]'); pg.click(f'[data-act=startOp][data-v={op}]'); pg.click('[data-act=modalBtn]')
        pg.evaluate('''() => { NOPOP = true; window.HR = []; var f = popHour; popHour = function (x) { HR.push([x.rev, x.cust, x.f, x.t]); return f(x); }; }''')
        # 逐分鐘推到 15:00，對 HUD
        r = pg.evaluate('''() => { var d0 = G.d; while (G.t < 15 * 60 && G.d === d0) advanceMin(1); var rec = today(), so = todaySoFar(rec, G.t);
            var sum = HR.reduce(function (a, x) { return a + x[0]; }, 0); return { sum: sum, so: so.rev, n: HR.length, t: G.t, last: HR.length ? HR[HR.length - 1] : null, open: rec.open }; }''')
        if r['open']:
            ok(abs(r['sum'] - r['so']) < 1, f'{op} 15:00：每個鐘加埋 {r["sum"]:.0f} 對唔上 HUD 今日 {r["so"]:.0f}')
            ok(r['last'] and r['last'][3] == 15 * 60 and r['last'][2] == 14 * 60, f'{op} 15:00 最後一個應該係 14:00–15:00：{r["last"]}')
            ok(pg.locator('#pops .pophr').count() >= 1, f'{op} 收銀位冇彈每個鐘結賬')
        time.sleep(0.3); shot(pg, 'v083_hour_' + op)
        # 用大步推到收工：加埋 = 收工營業額；冇日結紙、冇逐位彈
        r = pg.evaluate('''() => { var d0 = G.d, rec = today(); advance(24 * 60 - G.t - 1); var sum = HR.reduce(function (a, x) { return a + x[0]; }, 0);
            var o = G.s.shop.open; return { sum: sum, rev: rec.rev, open: rec.open, n: HR.length, hrs: o.to - o.from, popn: document.querySelectorAll('.popn,.popsale').length,
              gaps: HR.slice(1).every(function (x, i) { return x[2] === HR[i][3]; }), first: HR[0] && HR[0][2], from: Math.round(o.from * 60) }; }''')
        if r['open']:
            ok(abs(r['sum'] - r['rev']) < 1, f'{op} 一日加埋 {r["sum"]:.0f} ≠ 收工營業額 {r["rev"]:.0f}')
            ok(r['gaps'], f'{op} 每個鐘之間有窿或者重疊')
            ok(r['first'] == r['from'], f'{op} 第一個鐘應該由開舖計：{r["first"]} vs {r["from"]}')
            ok(abs(r['n'] - r['hrs']) <= 1, f'{op} 彈咗 {r["n"]} 次，營業 {r["hrs"]} 個鐘')
        ok(r['popn'] == 0, f'{op} 仲有日結紙或者逐位彈數字')
    ok(not errs, f'頁面錯誤：{errs[:3]}')
    b.close()
print('OK v083' if not fails else 'FAIL v083', fails)
sys.exit(1 if fails else 0)
