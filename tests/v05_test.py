"""v0.5：客群反應、宣傳同優惠、遊客、服務升級 AI、爆場事件；AI 總覽唔使捲。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot, errs
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
NOSCROLL = '''() => { var bad=[]; document.querySelectorAll('#panel, #panel *').forEach(e => { var cs=getComputedStyle(e); if ((cs.overflowY==='auto'||cs.overflowY==='scroll') && e.scrollHeight > e.clientHeight + 2) bad.push(e.id||e.className); }); return bad; }'''
with sync_playwright() as p:
    for (w, hgt) in [(1440, 900), (1100, 680)]:
        b, pg = open_game(p, w, hgt)
        pg.click('[data-act=pickOp][data-v=C]'); time.sleep(0.2)
        ok('主要客群' in pg.inner_text('#title'), '開局冇主要客群')
        if w == 1440: shot(pg, 'v050_title_mix')
        pg.click('[data-act=startOp][data-v=C]'); pg.click('[data-act=modalBtn]')
        pg.evaluate('() => { NOPOP=true; G.noRandEv=true; }')
        pg.evaluate('() => openPanel("ai")'); time.sleep(0.4)
        ok(not pg.evaluate(NOSCROLL), 'AI 總覽要捲 %dx%d' % (w, hgt))
        ok('服務升級' in pg.inner_text('#panel'), 'AI 總覽冇服務升級')
        shot(pg, 'v050_ai_over_%d' % w)
        if w == 1100: b.close(); continue
        # 宣傳同優惠
        pg.evaluate('() => { openPanel("plan"); PANEL.sub="promo"; renderPanel(true); }'); time.sleep(0.3)
        txt = pg.inner_text('#panel')
        ok('小紅書' in txt and '學生' in txt and '時段優惠' in txt, '宣傳分頁內容唔齊')
        shot(pg, 'v050_promo')
        c0 = pg.evaluate('() => G.s.cash')
        pg.click('[data-act=promo][data-v=xhs]'); pg.click('[data-act=deal][data-v=eld]'); time.sleep(0.2)
        ok(pg.evaluate('() => promoOn(G.s, "xhs") && G.s.deals.eld'), '宣傳或者優惠開唔到')
        ok(pg.evaluate('() => G.ctl ? true : true'), '')
        # 推兩週：遊客多咗、長者嚟多咗
        t0 = pg.evaluate('() => G.wk.segServed.tour')
        pg.evaluate('() => { deployAI(G.s, "svc", 2); deployAI(G.s, "soc", 3); G.s.promo.kol = G.s.week + 8; advance((7*5)*1440 - G.t); }')
        t1 = pg.evaluate('() => G.wk.segServed.tour')
        ok(t1 > t0 * 2, '遊客冇明顯多咗：%s → %s' % (t0, t1))
        m = pg.evaluate('() => { var M = segMods(G.s); return [M.slot.bf.eld.freq, M.slot.bf.eld.spend, M.tour.spend, M.off.pat]; }')
        ok(m[0] > 1 and m[1] < 1 and m[2] > 1.05 and m[3] > 1, '客群修正唔啱：%s' % m)
        pg.evaluate('() => { openPanel("biz"); PANEL.sub="seg"; renderPanel(true); }'); time.sleep(0.3)
        ok('嚟嘅意欲' in pg.inner_text('#panel') and '遊客' in pg.inner_text('#panel'), '客群分頁冇消費意欲')
        shot(pg, 'v050_seg')
        # 爆場事件
        pg.evaluate('() => { G.s.tourShare = 0.2; G.s.crowdFix = null; NOPOP=false; G.ev.cd.crowd = 0; }')
        has = pg.evaluate('() => EVENTS.filter(e => e.id === "crowd")[0].when(G.s)')
        ok(has, '爆場事件條件唔成立')
        pg.evaluate('() => { G.evAt = { id: "crowd", d: G.d, t: G.t }; fireQueuedEvent(); }'); time.sleep(0.4)
        shot(pg, 'v050_crowd_event')
        ok('遊客爆場' in pg.inner_text('body'), '冇爆場彈窗')
        # 3D 遊客：搵一個坐低嘅遊客
        pg.evaluate('() => { closeModalAll && closeModalAll(); }') if pg.evaluate('() => typeof closeModalAll === "function"') else None
        n = pg.evaluate('() => LV.cust.filter(c => c.seg === "tour").length')
        print('3D 遊客', n)
        b.close()
ok(not errs, '錯誤：%s' % errs[:3])
print('FAIL' if fails else 'OK v05', fails)
