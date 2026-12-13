"""v0.5.1：收入線樣式（字一樣大、背景唔搶眼）、每條線成本、財務利潤率同成本結構。"""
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
        pg.evaluate('() => { NOPOP=true; G.noRandEv=true; deployAI(G.s, "own", 2); deployAI(G.s, "kds", 2); advance(7*4*1440 - G.t + 12*60); NOPOP=false; }')
        pg.evaluate('() => { openPanel("biz"); PANEL.sub="flow"; renderPanel(true); }'); time.sleep(0.4)
        txt = pg.inner_text('#panel')
        ok('入貨成本' in txt and '入貨 ' in txt and '人工約' in txt, '收入線冇成本')
        sizes = pg.evaluate('() => [...new Set([...document.querySelectorAll(".fs span")].map(e => getComputedStyle(e).fontSize))]')
        ok(len(sizes) == 1, '收入線字大細唔一致：%s' % sizes)
        shot(pg, 'v051_flow_%d' % w)
        pg.evaluate('() => { openPanel("fin"); PANEL.sub="month"; renderPanel(true); }'); time.sleep(0.4)
        txt = pg.inner_text('#panel')
        ok('利潤率' in txt and '本月成本' in txt and '成本結構' in txt, '財務冇利潤率或者成本')
        shot(pg, 'v051_fin_%d' % w)
        b.close()
ok(not errs, '錯誤：%s' % errs[:3])
print('FAIL' if fails else 'OK v051', fails)
