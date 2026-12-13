"""v0.3 測試：AI 部署（撳掣）、事件彈窗同揀、經營策略自動照做、顧問、請人、限期任務、月結彈窗、年結。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot, errs
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
with sync_playwright() as p:
    b, pg = open_game(p, 1440, 900)
    pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
    # AI：總覽撳「升 L1」，再去崗位頁直接跳 L2
    pg.evaluate('() => openPanel("ai")'); time.sleep(0.3); shot(pg, 'v030_ai_over')
    c0 = pg.evaluate('() => G.s.cash')
    pg.click('[data-act=aiDeploy][data-v="ord:1"]'); time.sleep(0.6); pg.click('#modalWrap .mf [data-act=modalBtn][data-v="0"]'); time.sleep(0.2)
    ok(pg.evaluate('() => G.s.pending.some(p=>p.id=="ord" && p.to==1)'), '總覽升 L1 冇生效')
    pg.click('[data-act=aiOpen][data-v=ord]'); time.sleep(0.2); shot(pg, 'v030_ai_role')
    ok(pg.evaluate('() => document.querySelectorAll(".lvc").length') == 3, '崗位頁要三欄 L1/L2/L3')
    pg.evaluate('() => { cancelDeploy(G.s,"ord"); renderPanel(true); }')
    pg.click('[data-act=aiDeploy][data-v="ord:2"]'); time.sleep(0.6); pg.click('#modalWrap .mf [data-act=modalBtn][data-v="0"]'); time.sleep(0.2)
    c1 = pg.evaluate('() => G.s.cash'); ok(abs((c0 - c1) - (8000 + 8000 + 5000)) < 1, '跳級建置費應該 L1+L2 加埋（連取消咗嗰次）：%s' % (c0 - c1))
    # 審核開關
    pg.click('[data-act=aiReview][data-v=ord]'); ok(pg.evaluate('() => G.s.review.ord') is False, '審核開關冇效')
    # 顧問
    pg.evaluate('() => { PANEL.sub="adv"; renderPanel(true); }'); pg.click('[data-act=advRun]'); time.sleep(0.3)
    ok(pg.evaluate('() => ADV.rows && ADV.rows.length > 20'), '顧問冇結果'); shot(pg, 'v030_ai_adv')
    pg.evaluate('() => closePanel()')
    # 事件彈窗：強制排一個事件
    pg.evaluate('() => { G.evAt = {id:"badReview", d:G.d, t:G.t+5}; advance(10); }'); time.sleep(0.3)
    ok(pg.evaluate('() => !document.getElementById("modalWrap").hidden'), '事件冇彈窗'); shot(pg, 'v030_event')
    t0 = pg.evaluate('() => G.t'); pg.evaluate('() => advance(30)'); ok(pg.evaluate('() => G.t') == t0, '彈窗期間時間唔應該行')
    pg.check('#evRemember'); pg.click('[data-act=modalBtn][data-v="0"]')
    ok(pg.evaluate('() => G.s.strats && G.s.strats.badReview === 0'), '「以後都咁做」冇記低')
    pg.evaluate('() => { G.ev.cd.badReview = 0; G.evAt = {id:"badReview", d:G.d, t:G.t+1}; advance(5); }')
    ok(pg.evaluate('() => document.getElementById("modalWrap").hidden'), '經營策略應該自動照做，唔彈窗')
    # 請人
    pg.evaluate('() => openPanel("staff","hire")'); time.sleep(0.2); pg.click('[data-act=hire][data-v="0"]')
    ok(pg.evaluate('() => (G.s.hireQ||[]).length') >= 1, '請人冇入隊'); shot(pg, 'v030_hire')
    pg.evaluate('() => { PANEL.sub="rota"; renderPanel(true); }'); time.sleep(0.2); shot(pg, 'v030_rota')
    pg.evaluate('() => closePanel()')
    # 限期任務
    pg.evaluate('() => { startTask(G.s); renderHUD(); }'); time.sleep(0.4)
    ok(pg.evaluate('() => !document.getElementById("deadline").hidden'), '限期任務面板冇出'); shot(pg, 'v030_task')
    pg.click('[data-act=taskBuy]'); ok(pg.evaluate('() => G.task.bought'), '一撳落單冇效')
    # 經營策略頁
    for sb in ['order', 'hours', 'price', 'supply', 'take', 'auto', 'promo']:
        pg.evaluate('() => openPanel("plan","%s")' % sb); time.sleep(0.15)
        if sb in ('order', 'auto'): shot(pg, 'v030_plan_' + sb)
    pg.evaluate('() => closePanel()')
    # 推到月尾：月結彈窗
    pg.evaluate('() => { G.autoEv = 1; var w = G.s.week; var n=0; while (!G.modal && n++ < 200) advance(60*6); }')
    ok(pg.evaluate('() => !!G.modal'), '月結冇彈窗'); shot(pg, 'v030_month')
    print('modal', pg.evaluate('() => G.modal'), 'task', pg.evaluate('() => G.task && [G.task.done, G.task.result]'))
    # 推一年：年結
    pg.evaluate('() => { NOPOP = true; while (G.s.week < 54) { if (G.modal) nextModal(); advance(60*24*7); } NOPOP = false; if (G.modal) nextModal(); }')
    pg.evaluate('() => openPanel("report","year")'); time.sleep(0.5); shot(pg, 'v030_year')
    ok(pg.evaluate('() => !!document.getElementById("pYear").querySelector("svg")'), '年結冇圖')
    pg.evaluate('() => { PANEL.sub="aiday"; renderPanel(true); }'); time.sleep(0.2); shot(pg, 'v030_aiday')
    print('ach', pg.evaluate('() => G.ach'), 'goalDone', pg.evaluate('() => G.goalDone'))
    b.close()
print('fails', fails); print('errs', errs[:10])
sys.exit(1 if fails or errs else 0)
