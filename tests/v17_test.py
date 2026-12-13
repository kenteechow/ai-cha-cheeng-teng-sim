"""v0.17：落雨：引擎逐日紀錄同 rainOf 一致、隔籬同一個天氣、雨粉（世界座標）、水氹（略高過地面、polygonOffset）、雨停 3 個鐘先乾、夜晚倒影、天色變暗、HUD 寫雨；沙盒同平衡測試冇設定就唔落。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
SETTLE = '() => { updateLight(G.t, true); for (var i = 0; i < 30; i++) rainFrame(0.1); updateLight(G.t, true); renderHUD(); }'
with sync_playwright() as p:
    b, pg = open_game(p, 1440, 900)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.evaluate('() => { startGame("B"); var k = 0; while (G.modal && k++ < 5) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; }')
    time.sleep(0.5)
    # 引擎：逐日紀錄 = rainOf；隔籬同一個天氣；runSim（平衡、沙盒）唔落雨
    e = pg.evaluate('''() => { var ok1 = G.wk.days.every(d => JSON.stringify(d.rain || null) === JSON.stringify(rainOf(G.s.seed, d.day)));
        var ok2 = G.cwk.days.every((d, i) => JSON.stringify(d.rain || null) === JSON.stringify(G.wk.days[i].rain || null));
        var r = runSim("B", "none", 5, 8); var ok3 = !r.s.rainOn;
        var n = 0; for (var d = 0; d < 365; d++) if (rainOf(G.s.seed, d)) n++;
        return [ok1, ok2, ok3, n]; }''')
    ok(e[0], '逐日紀錄同 rainOf 唔一致'); ok(e[1], '隔籬天氣唔同'); ok(e[2], 'runSim 開咗落雨'); ok(60 <= e[3] <= 130, f'一年雨日唔合理 {e[3]}')
    # 落雨嗰日：散客少、外賣多（同一間舖，關雨再計一次）
    fx = pg.evaluate('''() => { var a = cloneJ(G.s), c = cloneJ(G.s); a.cf = c.cf = false; c.rainOn = false; var dA = 0, dC = 0, tA = 0, tC = 0, n = 0;
        for (var w = 0; w < 8; w++) { var x = shopStep(a), y = shopStep(c); x.days.forEach((d, i) => { if (d.rain && d.open) { n++; dA += d.dine; dC += y.days[i].dine; tA += d.take; tC += y.days[i].take; } }); }
        return [n, dA / dC, tA / tC]; }''')
    ok(fx[0] > 0 and fx[1] < 1 and fx[2] > 1, f'落雨冇影響生意 {fx}')
    # 畫面：搵今週有雨嘅日；冇就自己設（只測畫面）
    d = pg.evaluate('() => { var i = G.wk.days.findIndex(d => d.rain && d.rain.from <= 16); if (i < 0) { i = 2; G.wk.days[i].rain = { from: 9, to: 15, heavy: true }; } G.d = i; var r = G.wk.days[i].rain; G.t = (r.from + 0.5) * 60; return r; }')
    pg.evaluate('() => { G.paused = false; G.speed = 0; }'); time.sleep(1); pg.evaluate(SETTLE)
    st = pg.evaluate('() => [RAIN.drops.visible, RAIN.pud.filter(m => m.visible).length, RAIN.amt, el("hRain") && el("hRain").textContent]')
    ok(st[0] and st[1] == 18 and st[2] > 0.2, f'落緊雨冇雨粉或者水氹 {st}')
    ok(st[3] and '雨' in st[3], f'HUD 冇寫落雨 {st[3]}')
    ok(pg.evaluate('() => RAIN.pud.every(m => m.material.polygonOffset && (Math.abs(m.position.y - 0.128) < 1e-6 || Math.abs(m.position.y - 0.032) < 1e-6))'), '水氹冇略高過地面或者冇 polygonOffset')
    # 雨粉喺世界座標：鏡頭郁，雨點位置唔會成堆跟住郁（鏡頭中心附近嘅雨點唔變）
    w = pg.evaluate('''() => { var p = RAIN.drops.geometry.attributes.position.array, i = 0; var a = [p[0], p[2]]; var cx = W3.camT.x; W3.camT.x += 3; rainFrame(0); var b2 = [p[0], p[2]]; W3.camT.x = cx; rainFrame(0); return [a, b2]; }''')
    ok(abs(w[0][0] - w[1][0]) < 0.01 or abs(abs(w[0][0] - w[1][0]) - 44) < 0.01, f'雨點跟住鏡頭郁 {w}')
    zr = pg.evaluate('() => { var p = RAIN.drops.geometry.attributes.position.array, mn = 99, mx = -99; for (var i = 0; i < p.length; i += 3) { if (p[i + 1] < -10) continue; mn = Math.min(mn, p[i + 2]); mx = Math.max(mx, p[i + 2]); } return [mn, mx]; }')
    ok(zr[0] >= -0.05 and zr[1] <= 16.7, f'雨落咗入舖或者對面樓 {zr}')
    fogRain = pg.evaluate('() => W3.scene.fog.far')
    ok(fogRain < 120, f'落雨霧冇近啲 {fogRain}')
    shot(pg, 'v017_rain_day')
    pg.evaluate('() => { var r = G.wk.days[G.d].rain; G.t = (r.to + 1) * 60; }'); time.sleep(1); pg.evaluate(SETTLE)
    st2 = pg.evaluate('() => [RAIN.drops.visible, RAIN.pud.some(m => m.visible), RAIN.wet]')
    ok(not st2[0] and st2[1] and 0.2 < st2[2] < 0.9, f'雨停一個鐘：應該冇雨粉、仲濕 {st2}')
    pg.evaluate('() => { var r = G.wk.days[G.d].rain; G.t = Math.min(23.9, r.to + 3.2) * 60; }'); time.sleep(1); pg.evaluate(SETTLE)
    st3 = pg.evaluate('() => [RAIN.pud.some(m => m.visible), RAIN.wet, G.t / 60 - G.wk.days[G.d].rain.to]')
    ok(st3[2] < 3 or not st3[0], f'雨停 3 個鐘仲濕 {st3}')
    # 夜晚：霓虹倒影
    pg.evaluate('() => { G.wk.days[G.d].rain = { from: 18, to: 23.5, heavy: true }; G.t = 21 * 60; }'); time.sleep(1); pg.evaluate(SETTLE)
    em = pg.evaluate('() => Math.max(...RAIN.pud.map(m => m.material.emissiveIntensity))')
    ok(em > 0.1, f'夜晚水氹冇倒影 {em}')
    shot(pg, 'v017_rain_night')
    pg.evaluate('() => { G.wk.days[G.d].rain = null; G.t = 12 * 60; }'); time.sleep(1); pg.evaluate(SETTLE)
    ok(pg.evaluate('() => !RAIN.drops.visible && W3.scene.fog.far > 125 && !el("hRain")'), '冇雨仲有雨粉、霧或者 HUD 雨字')
    ok(not errs, f'頁面錯誤 {errs[:3]}')
    pg.close(); b.close()
print('fails', fails)
sys.exit(1 if fails else 0)
