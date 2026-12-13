"""v0.12：回本比較、每週顧問、熟客名單、辭職風險、示範新流程。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
WEEK = '() => { advance((7 - G.d) * 1440 - G.t + 60); G.paused = true; var k = 0; while (G.modal && k++ < 20) nextModal(); }'
FIT = "() => { var p = document.getElementById('panel').getBoundingClientRect(), b = document.querySelector('#panel .pbody'); return [p.left >= 0, p.right <= innerWidth + 1, p.bottom <= innerHeight + 1, b.scrollWidth <= b.clientWidth + 2]; }"
with sync_playwright() as p:
    for W, H in [(1440, 900), (1100, 680)]:
        b, pg = open_game(p, W, H)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
        pg.evaluate('() => { NOPOP = true; G.noRandEv = true; G.paused = true; }')
        # 回本比較
        pg.evaluate('() => openPanel("report", "pay")'); time.sleep(0.5)
        rows = pg.locator('.pbr').count(); ok(rows >= 8, f'{W} 回本比較得 {rows} 行')
        txt = pg.locator('.pbody').inner_text()
        ok('週回本' in txt and '唔回本' in txt, f'{W} 回本比較冇回本週數或者冇「唔回本」')
        ok(all(pg.evaluate(FIT)), f'{W} 回本比較出界 {pg.evaluate(FIT)}')
        pb = pg.evaluate('() => paybackRun(G.s, 12).map(function (x) { return [x.id, x.payback]; })')
        d = dict(pb); ok(d.get('hire') is None, f'{W} B 開局加人應該唔回本 {d.get("hire")}')
        ok(d.get('aiOrd') and d['aiOrd'] < 20, f'{W} AI 落單回本太慢 {d.get("aiOrd")}')
        shot(pg, f'v12_pay_{W}')
        pg.locator('.pbr [data-act=pbGo]').first.click(); time.sleep(0.3)
        ok(pg.evaluate('() => !!PANEL.id && PANEL.id !== "report"'), f'{W} 去做冇跳去對應面板')
        # 一星期之後：顧問、熟客
        pg.evaluate('() => { closePanel(); G.s.priceIdx = 1.08; G.s.qr = "forced"; }')
        for _ in range(3): pg.evaluate(WEEK)
        time.sleep(0.4)
        adv = pg.evaluate('() => G.advice && G.advice.list.length')
        ok(adv and adv >= 1, f'{W} 冇顧問建議')
        ok(pg.locator('.goalbar .gadv').count() == 1, f'{W} 目標框冇顧問行')
        gb = pg.evaluate("() => { var r = document.querySelector('.goalbar').getBoundingClientRect(); return r.bottom <= innerHeight - 80; }")
        ok(gb, f'{W} 目標框太高')
        lbl = pg.evaluate("() => { var b = document.querySelector('.goalbar .gadv b'); return b.getBoundingClientRect().height < 22; }")
        ok(lbl, f'{W} 顧問兩個字俾拆開兩行')
        named = pg.evaluate('() => G.named && G.named.list.length'); ok(named and named >= 6, f'{W} 熟客名單得 {named} 個')
        st = pg.evaluate('() => G.named.list.map(function (c) { return c.st; })')
        ok(any(x != 'ok' for x in st), f'{W} 加價＋逼掃碼三星期，熟客冇一個有反應 {st}')
        pg.evaluate('() => openPanel("biz", "regs")'); time.sleep(0.3)
        ok(pg.locator('.regc').count() == named, f'{W} 熟客卡數目唔啱')
        ok(all(pg.evaluate(FIT)), f'{W} 熟客面板出界')
        shot(pg, f'v12_regs_{W}')
        if pg.locator('[data-act=regTreat]').count():
            c0 = pg.evaluate('() => G.s.cash'); pg.locator('[data-act=regTreat]').first.click(); time.sleep(0.2)
            ok(abs(c0 - pg.evaluate('() => G.s.cash') - 20) < 1, f'{W} 送奶茶冇扣 $20')
        if pg.locator('[data-act=regTalk]').count():
            pg.locator('[data-act=regTalk]').first.click(); time.sleep(0.2)
            ok(pg.evaluate('() => G.s.adminExtra') >= 0.5, f'{W} 同熟客傾偈冇計老闆時間')
        # 辭職風險：整一個低士氣伙記
        pg.evaluate('() => { var p = G.s.staff.filter(function (x) { return x.role === "floor"; })[0]; p.morale = 20; p._h = 66; openPanel("staff", "list"); }'); time.sleep(0.3)
        t = pg.locator('.pbody').inner_text()
        ok('辭職風險' in t and '士氣' in t, f'{W} 名單冇辭職風險')
        ok(pg.locator('.qrisk').count() >= 1, f'{W} 員工卡冇風險標示')
        shot(pg, f'v12_staff_{W}')
        ok(not errs, f'{W} 頁面錯誤 {errs[:3]}')
        b.close()
    # 示範新流程：13 步行得晒、冇錯
    b, pg = open_game(p, 1440, 900)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.click('[data-act=demo]'); time.sleep(0.5)
    steps = pg.evaluate('() => DEMO_STEPS.length'); ok(steps == 13, f'示範 {steps} 步')
    for i in range(12):
        pg.click('[data-act=demoNext]'); time.sleep(0.4)
        if i == 3: ok(pg.evaluate('() => PANEL.id === "report" && PANEL.sub === "pay"'), '示範第 5 步唔係回本比較')
        if i == 8: ok(pg.evaluate('() => PANEL.sub === "regs" && G.s.ai.crm && G.s.ai.crm.lv >= 2'), '示範第 10 步冇熟客會員')
    ok(pg.evaluate('() => G.advice && G.advice.list.length >= 1'), '示範完冇顧問')
    ok(not errs, f'示範錯誤 {errs[:3]}')
    b.close()
print('OK v12' if not fails else 'FAIL v12', fails)
sys.exit(1 if fails else 0)
