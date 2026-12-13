"""v0.10：空間面板（座位同擺位、廚房、設備升級）、廚房牆、燒味架、外賣打包位。"""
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
        pg.evaluate('() => { NOPOP = true; G.noRandEv = true; advance(12 * 60 - G.t); G.paused = true; }')
        ok(pg.locator('#dock [data-act=panel][data-v=space]').count() == 1, f'{W} dock 冇「空間」')
        subs = pg.evaluate("() => PANEL.defs.plan.subs.map(function (x) { return x[0]; })")
        ok('seat' not in subs, f'{W} 經營策略仲有座位分頁')
        for sub in ['seat', 'kitchen', 'equip']:
            pg.evaluate(f"() => openPanel('space', '{sub}')"); time.sleep(0.4)
            r = pg.evaluate("() => { var p = document.getElementById('panel').getBoundingClientRect(); return [p.left >= 0, p.right <= innerWidth + 1, p.bottom <= innerHeight + 1]; }")
            ok(all(r), f'{W} 空間 › {sub} 出界 {r}')
            shot(pg, f'v10_{sub}_{W}')
        # 廚房：透明玻璃、加燒味架、加一個爐
        pg.evaluate("() => openPanel('space', 'kitchen')"); time.sleep(0.3)
        pg.evaluate("() => { ACT.kitView({ dataset: { v: 'glass' } }); ACT.kitN({ dataset: { v: 'roast:1' } }); ACT.kitN({ dataset: { v: 'stove:1' } }); }"); time.sleep(0.3)
        v = pg.evaluate("() => [kitValid(G.s.op, KITD), kitCost(G.s.shop.kit, KITD), G.s.cash]")
        ok(v[0] == '' and v[1] == 26000 + 6000 + 9000, f'{W} 廚房改裝費唔啱 {v}')
        pg.click('[data-act=kitApply]'); time.sleep(0.3)
        c1 = pg.evaluate('() => G.s.cash'); ok(abs((v[2] - c1) - v[1]) < 1, f'{W} 冇扣裝修費 {v[2]} → {c1}')
        ok(pg.evaluate('() => !!G.s.shop.kitNext && G.s.shop.kit.view === "wall"'), f'{W} 廚房應該下星期先生效')
        # 設備：買電視、音響；取消音響要退錢
        pg.evaluate("() => openPanel('space', 'equip')"); time.sleep(0.3)
        c2 = pg.evaluate('() => G.s.cash')
        pg.click('[data-act=eqToggle][data-v=tv]'); pg.click('[data-act=eqToggle][data-v=sound]'); pg.click('[data-act=eqToggle][data-v=sound]')
        c3 = pg.evaluate('() => G.s.cash'); ok(abs((c2 - c3) - 6000) < 1, f'{W} 設備扣錢唔啱（取消要退）：{c2 - c3}')
        # 打包位
        pg.evaluate("() => { openPanel('space', 'seat'); ACT.layPack(); ACT.layN({ dataset: { v: 'sq:-1' } }); }"); time.sleep(0.3)
        ok(pg.evaluate('() => layoutValid(G.s.op, LAYD) === ""'), f'{W} 加打包位唔合規')
        pg.click('[data-act=layApply]'); time.sleep(0.3)
        # 下星期：全部生效、3D 一致
        pg.evaluate('() => { advance((7 - G.d) * 1440 - G.t + 12 * 60); G.paused = true; }'); time.sleep(0.5)
        n = pg.evaluate('''() => ({ view: G.s.shop.kit.view, roast: G.s.shop.kit.roast, stove: G.s.shop.kit.stove, tv: !!G.s.shop.eq.tv, sound: !!G.s.shop.eq.sound, pack: G.s.shop.layout.pack,
           next: !!(G.s.shop.kitNext || G.s.shop.eqNext || G.s.shop.layoutNext), cook: LV.L.st.cook.length, packPt: !!LV.L.packPt, trust: G.wk.trust,
           roastSold: ((G.wk.items.roastRice || {}).q || 0) + ((G.wk.items.charsiuDin || {}).q || 0), seats: LV.L.seats.length, eseats: G.s.shop.seats })''')
        ok(n['view'] == 'glass' and n['roast'] == 1 and n['stove'] == 4 and n['tv'] and not n['sound'] and n['pack'] == 1 and not n['next'], f'{W} 下星期冇生效：{n}')
        ok(n['cook'] == 4 + 1 + 1 and n['packPt'], f'{W} 3D 廚房位或者打包位唔啱：{n}')
        ok(n['trust'] > 55, f'{W} 透明玻璃冇加信心值：{n["trust"]}')
        ok(n['roastSold'] > 20, f'{W} 有燒味架但冇賣燒味飯：{n["roastSold"]}')
        ok(n['seats'] == n['eseats'], f'{W} 3D 座位同引擎唔一致：{n}')
        # 菜牌：燒味有得賣；行路唔穿嘢
        pg.evaluate('() => { G.speed = 2; G.paused = false; }')
        bad = []; t0 = time.time()
        while time.time() - t0 < 10:
            bad += pg.evaluate(CHECK); time.sleep(0.15)
        pg.evaluate('() => { G.paused = true; }')
        ok(not bad, f'{W} 新廚房同打包位有人穿嘢：{bad[:3]}')
        pg.evaluate("() => W3.camT = { x: 0, z: -5, yaw: 0.2, pitch: 0.75, dist: 13 }"); time.sleep(2.5); shot(pg, f'v10_after_{W}')
        ok(not errs, f'{W} 頁面錯誤：{errs[:3]}')
        b.close()
    # 引擎：唔改嘢 = 開局；冇燒味架唔賣燒味
    b, pg = open_game(p, 1440, 900)
    r = pg.evaluate('''() => { var s = newShop('C', 3), r = shopStep(s); var fx = spaceFx(s);
      return { k: fx.k, d: fx.d, food: fx.food, power: fx.power, exp: fx.exp, roast: ((r.items.roastRice || {}).q || 0) }; }''')
    ok(r['k'] == 1 and r['d'] == 1 and r['food'] == 1 and r['power'] == 0 and r['exp'] == 0 and r['roast'] == 0, f'開局預設效果唔係 1：{r}')
    b.close()
print('OK v10' if not fails else 'FAIL v10', fails)
sys.exit(1 if fails else 0)
