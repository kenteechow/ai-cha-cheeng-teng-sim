"""v0.9：座位同空間安排、每個鐘翻枱率同人均。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
from v081_test_check import CHECK
fails = []
def ok(c, m):
    if not c: fails.append(m)
with sync_playwright() as p:
    for W, H in [(1440, 900), (1100, 680)]:
        b, pg = open_game(p, W, H)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
        pg.evaluate('() => { NOPOP = true; advance(13 * 60 + 2 - G.t); G.paused = true; }')
        r = pg.evaluate('() => ({ seats: G.s.shop.seats, lay: JSON.stringify(G.s.shop.layout), live: LV.L.seats.length, hr: (G.hrLog || []).length, last: G.hrLog[G.hrLog.length - 1] })')
        ok(r['seats'] == 60 and r['live'] == 60, f'{W} 開局座位唔啱：{r}')
        ok(r['hr'] >= 5, f'{W} 每個鐘紀錄得 {r["hr"]} 個')
        L = r['last']; ok(L and abs(L['turn'] - L['dine'] / 60) < 1e-6, f'{W} 翻枱率計錯：{L}')
        per = pg.evaluate('() => G.hrLog.map(function (x) { return Math.round(x.rev / x.cust); })')
        ok(len(set(per)) >= 2, f'{W} 人均每個鐘都一樣：{per}')
        ok(pg.locator('[data-act=layN]').count() == 0, 'x')
        hud = pg.locator('#hKpi').inner_text(); ok('座位' in hud and '60 個' in hud and ('翻枱' in hud or W < 1240), f'{W} HUD 冇座位：{hud[:120]}')
        hv = pg.evaluate("() => { var k = document.querySelectorAll('#hKpi .kpi'), t = k[k.length - 1].getBoundingClientRect(), f = k[0].getBoundingClientRect(); return [k.length, t.right <= innerWidth, Math.abs(t.top - f.top) < 2]; }")
        ok(hv[0] == 6 and hv[1] and hv[2], f'{W} HUD 六格唔喺同一排或者出界：{hv}')
        # 生意 › 今日：每個鐘表
        pg.evaluate("() => openPanel('biz', 'today')"); time.sleep(0.4)
        t = pg.locator('.pbody').inner_text(); ok('每個鐘' in t and '人均' in t and '翻枱' in t, f'{W} 生意今日冇每個鐘表')
        # 經營策略 › 座位同空間
        pg.evaluate("() => openPanel('space', 'seat')"); time.sleep(0.4); shot(pg, f'v09_seat_{W}')
        ok(pg.locator('.plan2d rect.tb').count() >= 12, f'{W} 平面圖冇枱')
        ov = pg.evaluate("() => { var p = document.getElementById('panel'), r = p.getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth + 1, r.bottom <= innerHeight + 1]; }")
        ok(all(ov), f'{W} 面板出界：{ov}')
        # 改：拎走卡位、逼啲、加二人枱同窗邊高櫈
        pg.evaluate("""() => { ['booth:-1','booth:-1','booth:-1','two:1','two:1','two:1','bar:-1','bar:-1'].forEach(function (v) { ACT.layN({ dataset: { v: v } }); }); ACT.layAisle({ dataset: { v: 'tight' } }); }""")
        time.sleep(0.3)
        v = pg.evaluate('() => [layoutValid(G.s.op, LAYD), layoutSeats(LAYD), layoutCost(G.s.shop.layout, LAYD), G.s.cash]')
        ok(v[0] == '', f'{W} 新擺位唔合規：{v}')
        cash0 = v[3]
        pg.click('[data-act=layApply]'); time.sleep(0.3)
        a = pg.evaluate('() => ({ next: G.s.shop.layoutNext && layoutSeats(G.s.shop.layoutNext), seats: G.s.shop.seats, cash: G.s.cash })')
        ok(a['next'] == v[1] and a['seats'] == 60, f'{W} 改完應該下星期先生效：{a}')
        # 推到下星期：引擎、HUD、3D 一致
        pg.evaluate('() => { advance((7 - G.d) * 1440 - G.t + 12 * 60); G.paused = true; }'); time.sleep(0.5)
        n = pg.evaluate('() => ({ seats: G.s.shop.seats, wk: G.wk.seats, live: LV.L.seats.length, next: !!G.s.shop.layoutNext, aisle: G.s.shop.layout.aisle, booth: LV.L.seats.filter(function (x) { return x.kind === "booth"; }).length })')
        ok(n['seats'] == v[1] and n['wk'] == v[1] and n['live'] == v[1] and not n['next'] and n['aisle'] == 'tight' and n['booth'] == 0, f'{W} 下星期擺位冇生效：{n} 預期 {v[1]}')
        # 新擺位行路唔穿枱
        pg.evaluate('() => { G.noRandEv = true; G.speed = 2; G.paused = false; }')
        badL = []; t0 = time.time()
        while time.time() - t0 < 15:
            badL += pg.evaluate(CHECK); time.sleep(0.15)
        pg.evaluate('() => { G.paused = true; }')
        bad = [len(badL), badL[:3]]
        ok(bad[0] == 0, f'{W} 新擺位有人穿枱：{bad}')
        shot(pg, f'v09_newlayout_{W}')
        ok(not errs, f'{W} 頁面錯誤：{errs[:3]}')
        b.close()
print('OK v09' if not fails else 'FAIL v09', fails)
sys.exit(1 if fails else 0)
