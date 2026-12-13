"""v0.7：菜牌、菜品銷售表（數量同營業額同引擎一致、排序）、員工培訓（技術、跨崗、師傅帶）。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot, errs
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
with sync_playwright() as p:
    for (w, hgt) in [(1440, 900), (1100, 680)]:
        b, pg = open_game(p, w, hgt)
        pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
        pg.evaluate('() => { NOPOP=true; G.noRandEv=true; advance(7*1440*2 - G.t + 11*60); NOPOP=false; G.paused = true; var k = 0; while (G.modal && k++ < 20) nextModal(); }')
        pg.evaluate('() => openPanel("menu")'); time.sleep(0.4)
        txt = pg.inner_text('#panel'); ok('乾炒牛河' in txt and '下午茶' in txt and '成本' in txt, '菜牌唔齊')
        shot(pg, 'v070_menu_%d' % w)
        pg.evaluate('() => { PANEL.sub="sales"; renderPanel(true); }'); time.sleep(0.3)
        txt = pg.inner_text('#panel'); ok('最好賣' in txt and '毛利率' in txt and '合計' in txt, '銷售表唔齊')
        tot = pg.evaluate('() => { var q=0, r=0; for (var k in G.wk.items) { q += G.wk.items[k].q; r += G.wk.items[k].rev; } return [q, G.wk.dine + G.wk.take, r, G.wk.revDine + G.wk.revTake]; }')
        ok(abs(tot[0] - tot[1]) < 1 and abs(tot[2] - tot[3]) < 1, '逐款加埋唔等於引擎：%s' % tot)
        pg.click('[data-act=msSort][data-v=q]'); time.sleep(0.2)
        first = pg.evaluate('() => { var r = salesData(G.s, MS.per); r.sort((a,b)=>(a.q-b.q)*MS.dir); return r[0].m.id; }')
        ok(first, '排序失敗')
        shot(pg, 'v070_sales_%d' % w)
        if w == 1100: b.close(); continue
        # 優惠會令對應菜式多人叫
        q0 = pg.evaluate('() => G.wk.items.frenchToast.q')
        pg.evaluate('() => { NOPOP=true; G.s.deals.teaset = true; advance(7*1440); NOPOP=false; nextModal(); }')
        q1 = pg.evaluate('() => G.wk.items.frenchToast.q')
        ok(q1 > q0 * 1.2, '下午茶套餐優惠冇令西多士多人叫：%s → %s' % (q0, q1))
        # 培訓
        pid = pg.evaluate('() => G.s.staff.filter(p => p.name === "阿芬")[0].id')
        sk0 = pg.evaluate('(id) => G.s.staff.filter(p => p.id === id)[0].skill', pid)
        pg.evaluate('() => { openPanel("staff"); PANEL.sub="list"; renderPanel(true); }'); time.sleep(0.2)
        pg.click('[data-act=train][data-v="%d"]' % pid); time.sleep(0.3)
        ok('技術提升' in pg.inner_text('#modalWrap') and '學做' in pg.inner_text('#modalWrap'), '培訓選項唔齊')
        shot(pg, 'v070_train')
        pg.click('#modalWrap .ch[data-v="0"]'); time.sleep(0.2)
        sk1 = pg.evaluate('(id) => G.s.staff.filter(p => p.id === id)[0].skill', pid)
        ok(sk1 > sk0 + 0.03, '技術冇升：%s → %s' % (sk0, sk1))
        pid2 = pg.evaluate('() => G.s.staff.filter(p => p.name === "阿美")[0].id')
        pg.click('[data-act=train][data-v="%d"]' % pid2); time.sleep(0.3)
        pg.click('#modalWrap .ch[data-v="1"]'); time.sleep(0.2)
        can = pg.evaluate('(id) => canOf(G.s.staff.filter(p => p.id === id)[0])', pid2)
        ok(len(can) > 2, '跨崗之後做得嘅工序冇多咗：%s' % can)
        b.close()
ok(not errs, '錯誤：%s' % errs[:3])
print('FAIL' if fails else 'OK v07', fails)
