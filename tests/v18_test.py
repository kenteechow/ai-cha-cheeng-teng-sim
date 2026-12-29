"""v0.18：智能設備（空間 › 智能設備）、剩菜報告（菜牌 › 剩菜報告）、3D 設備、待處理、畫質自動調節、冇光嘅燈拎走。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
CLICK = '(q) => { var b = document.querySelector(q); if (!b) return false; b.click(); return true; }'
WEEK = '() => { beginWeek(); G.modal = null; G.evQ = []; el("modalWrap").hidden = true; }'
SCROLL = '() => [...document.querySelectorAll("#panel .pbody *")].filter(e => { var o = getComputedStyle(e).overflowY; return (o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight + 2; }).length'
with sync_playwright() as p:
    b, pg = open_game(p, 1280, 800)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.evaluate('() => { startGame("B"); var k = 0; while (G.modal && k++ < 5) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; }')
    # 畫質：冇亮度永遠係 0 嘅燈；低畫質熄陰影、燈少咗
    g = pg.evaluate('''() => { function n() { var c = 0; W3.scene.traverseVisible(o => { if (o.isPointLight) c++; }); return c; } var out = {}; G.t = 21 * 60; updateLight(G.t, true);
        ['hi', 'mid', 'lo'].forEach(v => { SET.gfx = v; gfxApply(); updateLight(G.t, true); gfxLamps(); out[v] = [n(), W3.sun.castShadow, W3.r.getPixelRatio()]; });
        SET.gfx = 'auto'; SET.gfxAuto = 2; gfxApply(); var t = 1000; GFX.last = t; for (var i = 0; i < 60; i++) { t += 100; gfxMeasure(t); } out.auto = GFX.lv; SET.gfx = 'lo'; gfxApply(); return out; }''')
    print('gfx', g)
    ok(g['hi'][0] <= 14 and g['hi'][0] > g['mid'][0] > g['lo'][0], f'燈數唔啱 {g}')
    ok(g['hi'][1] and g['mid'][1] and not g['lo'][1], '低畫質應該冇陰影'); ok(g['lo'][2] < 1, '低畫質像素比冇減'); ok(g['auto'] < 2, '每秒 10 幀都冇自動減')
    # 裝晒設備：錢啱數、下星期先生效
    pg.evaluate('() => openPanel("space", "smart")')
    c0 = pg.evaluate('() => G.s.cash')
    for q in ['[data-act=smPlate][data-v=diy]'] + [f'[data-act=smTog][data-v={k}]' for k in ('temp', 'pass', 'scale', 'plug')]:
        ok(pg.evaluate(CLICK, q), f'冇掣 {q}')
    c1 = pg.evaluate('() => G.s.cash'); hw = pg.evaluate('() => PLATE_TIER.diy.hw + SMART_ORDER.reduce((a, k) => a + SMART[k].hw, 0)')
    ok(abs(c0 - c1 - hw) < 1, f'買設備扣錯錢 {c0 - c1} vs {hw}')
    ok(pg.evaluate('() => !W3.smG || W3.smG.children.length === 0'), '未到下星期 3D 已經有設備')
    ok(pg.evaluate(SCROLL) == 0, '智能設備頁有細捲動區'); shot(pg, 'v018_smart')
    pg.evaluate('() => openPanel("menu", "plate")')
    ok(pg.evaluate('() => plateRows(G.s)') is None, '未裝好已經有報告')
    pg.evaluate(WEEK)
    ok(pg.evaluate('() => W3.smG.children.length') > 12, '3D 冇設備'); ok(pg.evaluate('() => plateRows(G.s)') is None, '未影夠一星期已經有報告')
    pg.evaluate(WEEK); pg.evaluate('() => { openPanel("menu", "plate"); renderPanel(true); }')
    n = pg.evaluate('() => [document.querySelectorAll(".plc").length, document.querySelectorAll(".plf").length, todoItems(true).filter(x => x.sm).length]')
    ok(n[0] >= 5 and n[1] == 3 and n[2] == 1, f'剩菜報告內容唔啱 {n}')
    ok(pg.evaluate(SCROLL) == 0, '剩菜報告有細捲動區')
    pg.evaluate(CLICK, '[data-act=plAsk][data-v="1"]'); ok('樓面問到' in pg.evaluate('() => el("panel").textContent'), '問客冇講法出嚟')
    shot(pg, 'v018_plate')
    # 每款做啱：四星期後有「有效」，體驗好過冇裝；一款做錯會見到投訴
    pg.evaluate('''() => { var F = { big: 'less', taste: 'fix', eld: 'opt', rush: 'box' }, bad = 0; plateRows(G.s).filter(x => x.R.flag).forEach(x => { var c = plateTruth(G.s, x.m.id).c, a = F[c]; if (c === 'taste' && !bad) { a = 'less'; bad = 1; }
        var e = document.querySelector('[data-act=plAct][data-v="' + x.m.id + ':' + a + '"]'); e.click(); }); }''')
    for _ in range(4): pg.evaluate(WEEK)
    pg.evaluate('() => { openPanel("menu", "plate"); renderPanel(true); }')
    v = pg.evaluate('() => [document.querySelectorAll(".plv.good").length, document.querySelectorAll(".plv.bad").length, G.wk.smNet, G.wk.smExp, todoItems(true).filter(x => x.sm).length]')
    print('verdict', v)
    ok(v[0] >= 4 and v[1] == 1, f'做啱／做錯冇分開講 {v}'); ok(v[4] == 0, '決定晒仲喺待處理')
    pg.evaluate('() => { var c = document.querySelector(".plv.bad"); c.scrollIntoView({ block: "center" }); }'); shot(pg, 'v018_verdict')
    pg.evaluate('() => { openPanel("report", "pay"); }'); ok(pg.evaluate('() => PB.rows.some(x => x.grp === "設備") === false && !document.querySelector("#panel [data-v*=undefined]")'), '回本比較有壞掣')
    # 參觀隔籬：冇設備
    pg.evaluate('() => { G.view = "ctl"; smart3D(); }'); ok(pg.evaluate('() => !W3.smG'), '隔籬都有你嘅設備'); pg.evaluate('() => { G.view = "me"; smart3D(); }')
    # 3D 近鏡（高畫質日頭）
    pg.evaluate('() => { closePanel(); SET.gfx = "hi"; gfxApply(); el("hud").hidden = true; G.t = 13 * 60; for (var i = 0; i < 40; i++) updateLight(G.t, true); var w = kitPlace(G.s.op, G.s.shop.kit).items.filter(i => i.t === "wash")[0]; W3.camT = { x: w.x, z: w.z, yaw: 0.25, pitch: 1.2, dist: 9 }; el("toasts").innerHTML = ""; for (var j = 0; j < 80; j++) updateCam(0.1); render3D(); }')
    shot(pg, 'v018_3d'); pg.evaluate('() => { el("hud").hidden = false; }')
    # 設定有畫質、窄畫面唔會爆
    pg.evaluate('() => { NOPOP = false; openSettings(); }'); ok(pg.evaluate('() => document.querySelectorAll("#gfxRow [data-act=gfx]").length') == 4, '設定冇畫質'); shot(pg, 'v018_settings')
    pg.evaluate('() => { ACT.modalClose(); NOPOP = true; SET.gfx = "lo"; gfxApply(); }')
    pg.set_viewport_size({'width': 420, 'height': 800}); pg.evaluate('() => { openPanel("menu", "plate"); renderPanel(true); }')
    ok(pg.evaluate('() => { var b = document.querySelector("#panel .pbody"); return b.scrollWidth <= b.clientWidth + 2; }'), '手機闊度會左右捲'); shot(pg, 'v018_mobile')
    ok(not errs, f'頁面錯誤 {errs[:3]}')
    pg.close(); b.close()
print('fails', fails)
sys.exit(1 if fails else 0)
