"""v0.6：排班（人手需求、逐日改更、AI 建議）、員工關係、AI 部署前提醒、AI 後果事件、時段優惠。"""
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
    pg.evaluate('() => { NOPOP=true; G.noRandEv=true; advance(7*1440 - G.t + 10*60); NOPOP=false; }')
    # 員工關係
    pg.evaluate('() => { openPanel("staff"); PANEL.sub="list"; renderPanel(true); }'); time.sleep(0.3)
    txt = pg.inner_text('#panel'); ok('唔夾' in txt and '師傅' in txt, '員工卡冇關係')
    shot(pg, 'v060_staff_rel')
    # 排班
    pg.evaluate('() => { PANEL.sub="rota"; renderPanel(true); }'); time.sleep(0.3)
    txt = pg.inner_text('#panel'); ok('至少要' in txt and '同更關係' in txt, '排班冇人手需求或者關係')
    shot(pg, 'v060_rota')
    pid = pg.evaluate('() => G.s.staff.filter(p => p.name === "阿基")[0].id')
    pg.click('[data-act=rotaSel][data-v="%d:2"]' % pid); time.sleep(0.2)
    pg.click('[data-act=rotaAdj][data-v="1:0.5"]'); time.sleep(0.2)
    sh = pg.evaluate('() => shiftOf(G.s.staff.filter(p => p.name === "阿基")[0], 2)')
    ok(sh and abs(sh[1] - 22) < 0.01, '收工 +30 分冇生效：%s' % sh)
    shot(pg, 'v060_rota_edit')
    pg.click('[data-act=rotaOff]'); ok(pg.evaluate('() => !shiftOf(G.s.staff.filter(p => p.name === "阿基")[0], 2)'), '改休息冇生效')
    # 冇休息日 → 士氣跌
    m0 = pg.evaluate('() => { var p = G.s.staff.filter(p => p.name === "Ben")[0]; schedInit(p); p.sched = p.sched.map(() => [p.from, p.to]); return p.morale; }')
    pg.evaluate('() => { NOPOP=true; advance(7*1440); NOPOP=false; }')
    m1 = pg.evaluate('() => G.s.staff.filter(p => p.name === "Ben")[0].morale')
    ok(m1 < m0 - 2, '冇休息日士氣冇跌：%s → %s' % (m0, m1))
    # AI 排更建議
    pg.evaluate('() => { G.s.ai.rota = { lv: 2, prev: 2, since: -99 }; nextModal(); if (PANEL.id !== "staff") openPanel("staff"); PANEL.sub="rota"; renderPanel(true); }'); time.sleep(0.2)
    ok('AI 排更建議' in pg.inner_text('#panel'), '冇 AI 排更建議')
    # AI 部署前提醒
    pg.evaluate('() => { if (PANEL.id !== "ai") openPanel("ai"); PANEL.sub="earn"; renderPanel(true); }'); time.sleep(0.3)
    pg.evaluate('() => { var b = document.createElement("button"); b.dataset.v = "svc:3"; ACT.aiDeploy(b); }'); time.sleep(1.0)
    txt = pg.inner_text('#modalWrap'); ok('部署前睇清楚' in txt and '值唔值' in txt and '風險' in txt, '部署前冇提醒')
    shot(pg, 'v060_ai_confirm')
    pg.click('#modalWrap .mf [data-act=modalBtn][data-v="0"]'); time.sleep(0.2)
    ok(pg.evaluate('() => G.s.pending.some(x => x.id === "svc")'), '確定部署之後冇開始部署')
    # 時段優惠
    pg.evaluate('() => { if (PANEL.id !== "plan") openPanel("plan"); PANEL.sub="promo"; renderPanel(true); }'); time.sleep(0.3)
    ok('時段優惠' in pg.inner_text('#panel') and '避峰' in pg.inner_text('#panel'), '冇時段優惠')
    pg.click('[data-act=deal][data-v=offpeak]'); pg.click('[data-act=deal][data-v=teaset]')
    pk = pg.evaluate('() => { var M = segMods(G.s); return [M.peak.lu, M.slot.tea.stu.walk]; }')
    ok(abs(pk[0] - 0.9) < 1e-6 and pk[1] > 1.1, '時段優惠冇效：%s' % pk)
    pg.evaluate('() => { var c = document.querySelector("[data-act=deal][data-v=offpeak]"); c && c.scrollIntoView(); }'); time.sleep(0.2)
    shot(pg, 'v060_slot_deals')
    # 事件：嗌交、AI 後果
    for eid in ['feud', 'aiJob', 'aiWrong']:
        pg.evaluate('''(eid) => { if (eid === 'feud') G.wk.notes.push('不和:強哥:阿芬'); if (eid === 'aiWrong') { G.s.ai.ord = { lv: 2, prev: 2, since: -99 }; G.s.review.ord = false; } if (eid === 'aiJob') { G.s.ai.ord = { lv: 2, prev: 2, since: -99 }; } }''', eid)
        cond = pg.evaluate('(eid) => EVENTS.filter(e => e.id === eid)[0].when(G.s)', eid)
        ok(cond, '事件條件唔成立：' + eid)
        pg.evaluate('(eid) => { G.evAt = { id: eid, d: G.d, t: G.t }; fireQueuedEvent(); }', eid); time.sleep(0.3)
        if eid == 'feud': shot(pg, 'v060_feud')
        ok(pg.evaluate('() => !!G.modal'), '事件冇彈窗：' + eid)
        pg.click('#modalWrap .ch[data-v="0"]'); time.sleep(0.2)
    ok(pg.evaluate('() => G.s.review.ord === true'), 'AI 落錯單事件揀咗開覆核但冇開')
    b.close()
ok(not errs, '錯誤：%s' % errs[:3])
print('FAIL' if fails else 'OK v06', fails)
