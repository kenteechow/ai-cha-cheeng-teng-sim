"""v0.12.1：菜牌單點價＋跟餐按時段加錢；銷售表總數唔變；AI 顧問賺錢綠色。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
with sync_playwright() as p:
    for W, H in [(1440, 900), (1100, 680)]:
        b, pg = open_game(p, W, H)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
        pg.evaluate('() => { NOPOP = true; G.noRandEv = true; G.paused = true; }')
        pg.evaluate('() => openPanel("menu","card")'); time.sleep(0.4)
        t = pg.locator('.pbody').inner_text()
        ok(pg.locator('.menuCat .madd').count() == 4, f'{W} 四個時段頂部要有跟餐價')
        ok('跟熱飲' in t and '跟例湯' in t and '凍飲再' in t, f'{W} 冇跟餐字眼')
        ok('（跟飲品）' not in t and '＋熱飲' not in t, f'{W} 菜名仲有跟餐字')
        pr = pg.evaluate('() => { var m = MENU_BY.porkRice; return [menuBase(G.s, m), menuPrice(G.s, m)]; }')
        ok(pr[1] - pr[0] == 8, f'{W} 焗豬扒飯跟熱飲唔係 +$8：{pr}')
        fit = pg.evaluate("() => { var p = document.getElementById('panel').getBoundingClientRect(), b = document.querySelector('#panel .pbody'); return p.bottom <= innerHeight + 1 && b.scrollWidth <= b.clientWidth + 2; }")
        ok(fit, f'{W} 菜牌出界')
        shot(pg, f'v121_menu_{W}')
        pg.evaluate('() => { advance((7 - G.d) * 1440 - G.t + 60); G.paused = true; var k = 0; while (G.modal && k++ < 20) nextModal(); }')
        chk = pg.evaluate('() => { var r = G.s.hist[G.s.hist.length - 1], t = 0; for (var k in r.items) t += r.items[k].rev; return [Math.round(t), Math.round(r.revDine + r.revTake + (r.revCater || 0))]; }')
        ok(abs(chk[0] - chk[1]) <= 2, f'{W} 銷售表加埋唔等於營業額 {chk}')
        pg.evaluate('() => openPanel("ai","adv")'); time.sleep(0.2)
        pg.evaluate("() => { var b = document.querySelector('[data-act=advRun]'); if (b) b.click(); }"); time.sleep(4)
        g = pg.evaluate("() => [document.querySelectorAll('.ac i.gain').length, getComputedStyle(document.querySelector('.ac i.gain') || document.body).color]")
        ok(g[0] > 0 and 'rgb(47, 207, 120)' in g[1] or 'rgb(19, 138, 76)' in g[1], f'{W} 顧問賺錢唔係綠色 {g}')
        grey = pg.evaluate("() => Array.prototype.filter.call(document.querySelectorAll('.ac i'), function (i) { return /週 \\$/.test(i.textContent) && !i.classList.contains('gain'); }).length")
        ok(grey == 0, f'{W} 仲有 {grey} 個賺錢數字唔係綠色')
        shot(pg, f'v121_adv_{W}')
        ok(not errs, f'{W} 頁面錯誤 {errs[:3]}')
        b.close()
print('OK v121' if not fails else 'FAIL v121', fails)
sys.exit(1 if fails else 0)
