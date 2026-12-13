"""v0.11：請人按崗位、全職／兼職、刷新名單；培訓兼任；替更（臨時高薪）。"""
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
        pg.evaluate('() => { NOPOP = true; G.noRandEv = true; advance(12 * 60 - G.t); G.paused = true; openPanel("staff", "hire"); }'); time.sleep(0.4)
        # 崗位同全職／兼職
        roles = pg.locator('[data-act=hireRole]').count(); ok(roles == 6, f'{W} 崗位掣 {roles} 個')
        pg.click('[data-act=hireRole][data-v=cook]'); pg.click('[data-act=hireType][data-v=pt]'); time.sleep(0.3)
        c = pg.evaluate('() => cvs().map(function (x) { return [x.role, x.type, x.hourly, x.wage]; })')
        ok(len(c) >= 1 and all(x[0] == 'cook' and x[1] == 'pt' and x[2] and not x[3] for x in c), f'{W} 兼職廚師名單唔啱 {c}')
        pg.click('[data-act=hireRole][data-v=captain]'); time.sleep(0.2)
        ok(pg.evaluate('() => hireUI().type') == 'ft', f'{W} 部長冇兼職，應該跳返全職')
        # 刷新：扣錢、名單變
        pg.click('[data-act=hireRole][data-v=floor]'); pg.click('[data-act=hireType][data-v=ft]'); time.sleep(0.2)
        n0 = pg.evaluate('() => cvs().map(function (x) { return x.name + x.wage; }).join()'); c0 = pg.evaluate('() => G.s.cash')
        pg.click('[data-act=hireRefresh]'); time.sleep(0.2)
        n1 = pg.evaluate('() => cvs().map(function (x) { return x.name + x.wage; }).join()'); c1 = pg.evaluate('() => G.s.cash')
        ok(n0 != n1 and abs(c0 - c1 - 400) < 1, f'{W} 刷新冇變或者冇扣 $400：{c0 - c1}')
        # 請一個兼職水吧
        pg.click('[data-act=hireRole][data-v=bar]'); pg.click('[data-act=hireType][data-v=pt]'); time.sleep(0.2)
        pg.click('[data-act=hire][data-v="0"]'); time.sleep(0.2)
        # 培訓兼任：洗碗學樓面
        pid = pg.evaluate('() => G.s.staff.filter(function (p) { return p.role === "dish"; })[0].id')
        pg.click(f'[data-act=xTrain][data-v="{pid}:F"]'); time.sleep(0.2)
        ok(pg.evaluate(f'() => canOf(staffBy({pid})).indexOf("F") >= 0'), f'{W} 培訓兼任冇生效')
        # 替更：用缺人建議，或者手揀星期六午市樓面
        if pg.locator('[data-act=tempGap]').count():
            pg.locator('[data-act=tempGap]').first.click(); time.sleep(0.2)
        else:
            pg.evaluate("() => { ACT.tempSet({ dataset: { v: 'dow:5' } }); ACT.tempSet({ dataset: { v: 'area:F' } }); ACT.tempSet({ dataset: { v: 'sh:1' } }); }")
        pg.click('[data-act=tempAdd]'); time.sleep(0.2)
        t = pg.evaluate('() => G.s.tempsNext[0]'); ok(t and t['rate'] >= 90, f'{W} 替更冇入隊 {t}')
        rh = pg.evaluate('(t) => { var sl = { from: t.from, to: t.to }; return rotaHave(G.s, t.dow, sl)[t.area]; }', t)
        rh0 = pg.evaluate('(t) => { var keep = G.s.tempsNext; G.s.tempsNext = []; var v = rotaHave(G.s, t.dow, { from: t.from, to: t.to })[t.area]; G.s.tempsNext = keep; return v; }', t)
        ok(rh == rh0 + 1, f'{W} 排班冇計替更 {rh0} → {rh}')
        shot(pg, f'v11_hire_{W}')
        ov = pg.evaluate("() => { var p = document.getElementById('panel').getBoundingClientRect(); return [p.left >= 0, p.right <= innerWidth + 1, p.bottom <= innerHeight + 1]; }")
        ok(all(ov), f'{W} 面板出界 {ov}')
        wide = pg.evaluate("() => { var t = document.querySelector('.t.trn'), c = t.closest('.card'); return t.scrollWidth <= c.clientWidth + 2; }")
        ok(wide, f'{W} 培訓表太闊')
        # 下星期：兼職水吧返工、替更喺名單、人工有計；再下星期替更走咗
        pg.evaluate('() => { advance((7 - G.d) * 1440 - G.t + 60); G.paused = true; var k = 0; while (G.modal && k++ < 20) nextModal(); }'); time.sleep(0.3)
        n = pg.evaluate('''() => { var tp = G.s.staff.filter(function (p) { return p.temp; }), bar = G.s.staff.filter(function (p) { return p.role === "bar" && p.hourly && !p.temp; });
          return { temps: tp.length, tH: tp.map(function (p) { return p.sched.filter(function (x) { return x; }).length; }), barPT: bar.length, next: (G.s.tempsNext || []).length, rt: G.wk.temps }; }''')
        ok(n['temps'] == 1 and n['tH'] == [1] and n['barPT'] == 1 and n['next'] == 0 and n['rt'] == 1, f'{W} 下星期替更或者兼職唔啱 {n}')
        pg.evaluate('() => openPanel("staff", "list")'); time.sleep(0.3)
        ok('替更' in pg.locator('.pbody').inner_text(), f'{W} 名單冇顯示替更')
        pg.evaluate('() => { advance((7 - G.d) * 1440 - G.t + 60); G.paused = true; var k = 0; while (G.modal && k++ < 20) nextModal(); }'); time.sleep(0.3)
        ok(pg.evaluate('() => G.s.staff.filter(function (p) { return p.temp; }).length') == 0, f'{W} 替更做完冇走')
        ok(not errs, f'{W} 頁面錯誤 {errs[:3]}')
        b.close()
print('OK v11' if not fails else 'FAIL v11', fails)
sys.exit(1 if fails else 0)
