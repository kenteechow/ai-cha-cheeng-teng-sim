"""v0.12.2：車款、街燈燈頭喺馬路上面、路尾冇牆、夜晚光效開關。"""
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
    pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
    pg.evaluate('() => { NOPOP = true; G.noRandEv = true; G.paused = true; advance(10 * 60 - G.t); G.paused = true; }'); time.sleep(1)
    kinds = pg.evaluate('() => STREET.cars.map(function (c) { return c.m.userData.kind; })')
    for k in ['taxi', 'mini', 'bus', 'car', 'mpv', 'van']: ok(k in kinds, f'冇 {k}')
    ok(pg.evaluate('() => STREET.cars.every(function (c) { return c.m.userData.wheels.length >= 4 && c.m.userData.tail && c.m.userData.head; })'), '有車冇轆或者冇燈')
    # 街燈：燈頭（光暈）一定喺馬路嗰邊、高過 5 米
    bad = pg.evaluate('''() => { var n = 0, t = 0; W3.scene.traverse(function (o) { if (o.isSprite && o.material === NIGHTFX.halo) { t++; var v = new THREE.Vector3(); o.getWorldPosition(v); if (v.y < 5 || v.z < 4.2 || v.z > 11.8) n++; } }); return [n, t]; }''')
    ok(bad[0] == 0 and bad[1] >= 10, f'街燈燈頭位置唔啱 {bad}')
    # 路尾冇高嘢擋住馬路（車、街燈除外）
    wall = pg.evaluate('''() => { var n = 0, box = new THREE.Box3(); STREET.root.children.forEach(function (o) { if (!o.isMesh) return; box.setFromObject(o); if (box.max.y > 6 && box.min.z < 11 && box.max.z > 5) n++; }); return n; }''')
    ok(wall == 0, f'有 {wall} 樣高嘢擋住馬路')
    day = pg.evaluate('() => [NIGHTFX.pool.opacity, NIGHTFX.beam.opacity]')
    ok(max(day) == 0, f'日頭光效未熄 {day}')
    pg.evaluate('() => { advance(20.5 * 60 - G.t); G.paused = true; }'); time.sleep(1)
    night = pg.evaluate('() => [NIGHTFX.pool.opacity, NIGHTFX.beam.opacity, NIGHTFX.halo.opacity, W3.lamps.filter(function (L) { return L.light.intensity > 0; }).length]')
    ok(night[0] > 0 and night[1] > 0 and night[2] > 0 and night[3] >= 10, f'夜晚光效未開 {night}')
    shot(pg, 'v122_night')
    ok(not errs, f'頁面錯誤 {errs[:3]}')
    b.close()
print('OK v122' if not fails else 'FAIL v122', fails)
sys.exit(1 if fails else 0)
