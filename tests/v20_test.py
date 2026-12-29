"""v0.20：三級重新定義（數位化、自動化、Agentic）、總覽硬件配合、併單規則、部署前寫明硬件。"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
CLICK = '(q) => { var b = document.querySelector(q); if (!b) return false; b.click(); return true; }'
SCROLL = '() => [...document.querySelectorAll("#panel .pbody *")].filter(e => { var o = getComputedStyle(e).overflowY; return (o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight + 2; }).length'
WIDE = '() => { var p = document.querySelector("#panel").getBoundingClientRect(); return [...document.querySelectorAll("#panel .hwr *, #panel .orow *, #panel .lvleg *")].filter(e => e.getBoundingClientRect().right > p.right + 1).length; }'
with sync_playwright() as p:
    for W, H in ((1280, 800), (390, 844)):
        b, pg = open_game(p, W, H)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.evaluate('() => { startGame("B"); var k = 0; while (G.modal && k++ < 5) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; openPanel("ai", "over"); }')
        pg.evaluate('() => { window.N0 = [document.querySelectorAll(".orow").length, [...document.querySelectorAll(".orow .eff")].filter(e => e.textContent.includes("硬件")).length]; }')
        ok(pg.evaluate('() => N0') == [17, 17], f'{W} 升級一覽冇寫硬件'); shot(pg, f'v020_up_{W}')
        ok(pg.evaluate(CLICK, '[data-act=aiOver][data-v=hw]'), f'{W} 冇硬件配合掣')
        n = pg.evaluate('() => [document.querySelectorAll(".hwr").length, document.querySelectorAll(".hwc").length, window.N0[0], document.querySelectorAll(".lvleg > div").length]')
        ok(n == [17, 51, 17, 3], f'{W} 總覽硬件列表唔齊 {n}')
        ok(pg.evaluate(SCROLL) == 0, f'{W} 總覽有細捲動區'); ok(pg.evaluate(WIDE) == 0, f'{W} 總覽有嘢出界')
        shot(pg, f'v020_over_{W}')
        pg.evaluate('() => document.querySelector(".hwt").scrollIntoView()'); shot(pg, f'v020_hw_{W}')
        pg.evaluate('() => { G.s.ai.kds = { lv: 2, prev: 2, since: G.s.week - 10 }; PANEL.aiFocus = "kds"; openPanel("ai", "time"); }')
        t = pg.evaluate('() => el("panel").textContent')
        for w in ('數位化', '自動化', 'Agentic', '唔併', '新增硬件', '爐頭上方耐熱防油鏡頭'): ok(w in t, f'{W} 出單排序冇「{w}」')
        ok(pg.evaluate(SCROLL) == 0, f'{W} 崗位頁有細捲動區'); shot(pg, f'v020_kds_{W}')
        pg.evaluate('() => { NOPOP = false; aiConfirm("kds", 2, 3); }'); pg.wait_for_timeout(300)
        ok('要加嘅硬件' in pg.evaluate('() => document.body.textContent'), f'{W} 部署前冇寫硬件'); shot(pg, f'v020_confirm_{W}')
        ok(not errs, f'{W} 頁面出錯 {errs[:2]}'); b.close()
print('失敗：' + '；'.join(fails) if fails else 'OK v20_test'); sys.exit(1 if fails else 0)
