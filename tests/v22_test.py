"""v0.22：開局揀有冇數位化（L1）。"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
CLICK = '(q) => { var b = document.querySelector(q); if (!b) return false; b.click(); return true; }'
with sync_playwright() as p:
    for W, H in ((1280, 720), (390, 844)):
        b, pg = open_game(p, W, H)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        # 示範開局冇得揀
        pg.evaluate(CLICK, '[data-act=pickOp][data-v=D]'); ok(pg.evaluate('() => !document.querySelector(".digsel")'), f'{W} 全 AI 示範唔應該有得揀')
        # 預設未數位化
        pg.evaluate(CLICK, '[data-act=pickOp][data-v=B]')
        ok(pg.evaluate('() => document.querySelector("[data-act=pickDig].on").dataset.v') == '0', f'{W} 預設應該係未數位化')
        ok(pg.evaluate(CLICK, '[data-act=pickDig][data-v="1"]'), f'{W} 冇已經數位化掣')
        t = pg.evaluate('() => document.querySelector(".digsel").textContent')
        ok('較易' in t and '平板落單' in t and '$1,350' in t, f'{W} 冇寫清楚已經有咩：{t}')
        ok(pg.evaluate('() => { var d = document.querySelector(".opd").getBoundingClientRect(); return [...document.querySelectorAll(".digsel *")].every(e => e.getBoundingClientRect().right <= d.right + 1); }'), f'{W} 選擇出界')
        ok('留存 90% 以上' in pg.evaluate('() => document.querySelector(".opd").textContent'), f'{W} 主選單目標冇轉 90%')
        pg.evaluate('() => document.querySelector("[data-act=startOp]").scrollIntoView({ block: "end" })'); shot(pg, f'v022_title_{W}')
        ok(pg.evaluate('() => { var r = document.querySelector("[data-act=startOp]").getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; }'), f'{W} 撳唔到開始')
        pg.evaluate(CLICK, '[data-act=startOp]'); pg.wait_for_timeout(300)
        ok(pg.evaluate('() => [G.s.dig, aiCount(G.s), aiCount(G.ctl), G.s.ai.ord.lv]') == [1, 6, 0, 1], f'{W} 開局狀態唔啱')
        ok('已經有 6 個崗位用緊 L1' in pg.evaluate('() => el("modalWrap").textContent'), f'{W} 開局背景冇寫數位化'); shot(pg, f'v022_story_{W}')
        pg.evaluate('() => { nextModal(); G.noRandEv = true; G.paused = true; milestones(G.wk); }')
        ok(pg.evaluate('() => !G.ach.ai1'), f'{W} 開局已有嘅 L1 唔應該當「第一個 AI 崗位上線」')
        ok('留存 90% 以上' in pg.evaluate('() => el("goalBar").textContent'), f'{W} 目標欄冇轉 90%')
        # 存檔、讀檔
        ok(pg.evaluate('() => { saveGame(); var x = loadSave(); return x && x.G.s.dig === 1 && x.G.s.ai.ord.lv === 1; }'), f'{W} 存檔冇記低')
        # 逐級升：由 L1 升 L2 只收 L2 建置費
        ok(pg.evaluate('() => deployCost("ord", G.s.ai.ord.lv, 2) === DEPT.ord.levels[1].setup'), f'{W} 升 L2 重複收 L1 錢')
        # 未數位化：同以前一樣
        pg.evaluate('() => { toTitle(); }'); pg.evaluate(CLICK, '[data-act=pickOp][data-v=C]'); pg.evaluate(CLICK, '[data-act=pickDig][data-v="0"]'); pg.evaluate(CLICK, '[data-act=startOp]'); pg.wait_for_timeout(300)
        ok(pg.evaluate('() => [!!G.s.dig, aiCount(G.s)]') == [False, 0], f'{W} 未數位化應該冇 L1')
        ok('全部靠紙筆' in pg.evaluate('() => el("modalWrap").textContent'), f'{W} 未數位化冇寫')
        # 英文
        pg.evaluate('() => { nextModal(); toTitle(); SET.lang = "en"; i18nApply(); }'); pg.evaluate(CLICK, '[data-act=pickOp][data-v=A]'); pg.wait_for_timeout(300)
        ok('Already digitised' in pg.evaluate('() => document.querySelector(".digsel").textContent'), f'{W} 英文冇譯')
        ok(not errs, f'{W} 頁面出錯 {errs[:2]}'); b.close()
print('失敗：' + '；'.join(fails) if fails else 'OK v22_test'); sys.exit(1 if fails else 0)
