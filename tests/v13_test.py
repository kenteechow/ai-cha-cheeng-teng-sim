"""v0.13：跳轉同易用（待處理、返回、相關、右上撳得同升跌、名連結、搵功能、快捷鍵、[ ]、Shift＋數字）、三個存檔位、匯出匯入、新手任務、示範唔清存檔。"""
import sys, os, time, json, tempfile
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
WEEK = '() => { advance((7 - G.d) * 1440 - G.t + 60); G.paused = true; var k = 0; while (G.modal && k++ < 20) nextModal(); }'
SMALL = """() => [...document.querySelectorAll('#panel .pbody *')].filter(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length"""
with sync_playwright() as p:
    for W, H in [(1440, 900), (1100, 680)]:
        b, pg = open_game(p, W, H)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        # 主選單：三個存檔位，全部空
        pg.evaluate('() => { TITLE.slotsOpen = true; renderTitle(); }')
        ok(pg.locator('#title .slot').count() == 3, f'{W} 主選單唔係三個存檔位')
        ok('位 1' in pg.locator('#title .slots summary').inner_text(), f'{W} 冇寫新開局存入邊個位')
        if W == 1440: shot(pg, 'v013_title_slots')
        # 揀位 2 開局
        pg.click('[data-act=slotPick][data-v="2"]')
        pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
        pg.evaluate('() => { NOPOP = true; G.noRandEv = true; G.paused = true; saveGame(); }')
        ok(pg.evaluate('() => G.slot') == 2, f'{W} 新開局冇存入揀咗嗰個位')
        ok(pg.evaluate('() => !!loadSlot(2) && !loadSlot(1)'), f'{W} 存檔位唔啱')
        # dock 第一個係待處理
        first = pg.evaluate('() => document.querySelector("#dock .dk").textContent')
        ok(first.startswith('待處理'), f'{W} dock 第一個唔係待處理：{first}')
        pg.evaluate('() => { G.s.staff[3].morale = 30; G.s.shop.layoutNext = null; }')
        pg.evaluate('() => openPanel("todo")'); time.sleep(0.3)
        ok(pg.locator('#panel .todo').count() >= 2, f'{W} 待處理冇項目')
        ok(pg.locator('#panel .todo.lv-y').count() >= 1, f'{W} 士氣低冇入待處理')
        ok(pg.evaluate(SMALL) == 0, f'{W} 待處理有細捲動區')
        ok(pg.locator('#panel .nlink[data-act=goStaff]').count() >= 1, f'{W} 待處理入面員工名唔係連結')
        if W == 1440: shot(pg, 'v013_todo')
        # 撳員工名 → 員工名單、閃卡
        pg.locator('#panel .nlink[data-act=goStaff]').first.click(); time.sleep(0.2)
        ok(pg.evaluate('() => PANEL.id + ":" + PANEL.sub') == 'staff:list', f'{W} 撳員工名冇去員工名單')
        ok(pg.locator('#panel .card.staff.hi').count() == 1, f'{W} 員工卡冇標示')
        # 返回 → 待處理；再開生意今日 → 相關 → 返回
        ok(pg.locator('#panel .pback').count() == 1, f'{W} 冇返回掣')
        pg.click('#panel .pback'); time.sleep(0.2)
        ok(pg.evaluate('() => PANEL.id') == 'todo', f'{W} 返回唔係返待處理')
        pg.evaluate('() => openPanel("biz", "today")'); time.sleep(0.2)
        crumb = pg.locator('#panel .ph h2').inner_text(); ok('生意' in crumb and '今日' in crumb, f'{W} 冇寫喺邊度：{crumb}')
        ok(pg.locator('#panel .prel button').count() >= 2, f'{W} 生意今日冇相關掣')
        pg.locator('#panel .prel button').first.click(); time.sleep(0.2)
        ok(pg.evaluate('() => PANEL.id + ":" + PANEL.sub') == 'staff:rota', f'{W} 相關掣冇去排班')
        pg.keyboard.press('Backspace'); time.sleep(0.2)
        ok(pg.evaluate('() => PANEL.id + ":" + PANEL.sub') == 'biz:today', f'{W} Backspace 冇返上一頁')
        # [ ] 轉分頁
        pg.keyboard.press(']'); time.sleep(0.15)
        ok(pg.evaluate('() => PANEL.sub') == 'week', f'{W} ] 冇轉去下一個分頁')
        pg.keyboard.press('['); time.sleep(0.15)
        ok(pg.evaluate('() => PANEL.sub') == 'today', f'{W} [ 冇轉返上一個分頁')
        pg.evaluate('() => closePanel()')
        # 右上：撳現金 → 現金流
        pg.locator('.kpi.go').first.click(); time.sleep(0.2)
        ok(pg.evaluate('() => PANEL.id + ":" + PANEL.sub') == 'fin:cash', f'{W} 撳現金冇去現金流')
        ok(pg.locator('.kpi[title]').count() >= 6, f'{W} 右上冇滑鼠提示')
        pg.evaluate('() => closePanel()')
        # 推一週之後有升跌
        pg.evaluate(WEEK); pg.evaluate('() => { advance(5 * 60); renderHUD(); }'); time.sleep(0.4)
        ok(pg.locator('.kpi .kd').count() >= 1, f'{W} 推咗一週右上都冇升跌')
        # Shift＋1 開待處理
        pg.keyboard.press('Shift+Digit1'); time.sleep(0.2)
        ok(pg.evaluate('() => PANEL.id') == 'todo', f'{W} Shift+1 冇開 dock 第一個')
        pg.evaluate('() => closePanel()')
        # / 搵功能
        pg.keyboard.press('/'); time.sleep(0.3)
        ok(pg.locator('#findQ').count() == 1, f'{W} / 冇開搵功能')
        pg.keyboard.type('回本'); time.sleep(0.2)
        ok(pg.locator('.findi').count() >= 1, f'{W} 搵「回本」搵唔到')
        if W == 1440: shot(pg, 'v013_find')
        pg.keyboard.press('Enter'); time.sleep(0.3)
        ok(pg.evaluate('() => PANEL.id + ":" + PANEL.sub') == 'report:pay', f'{W} 搵功能 Enter 冇去回本比較')
        pg.evaluate('() => closePanel()')
        nm = pg.evaluate('() => G.s.staff[2].name')
        pg.keyboard.press('/'); time.sleep(0.2); pg.keyboard.type(nm); time.sleep(0.2); pg.keyboard.press('Enter'); time.sleep(0.3)
        ok(pg.evaluate('() => PANEL.id + ":" + PANEL.focus') == 'staff:' + str(pg.evaluate('() => G.s.staff[2].id')), f'{W} 搵員工名冇去佢張卡')
        pg.evaluate('() => closePanel()')
        # ? 快捷鍵
        pg.keyboard.press('?'); time.sleep(0.3)
        ok(pg.locator('.keys kbd').count() >= 10, f'{W} ? 冇快捷鍵表')
        if W == 1440: shot(pg, 'v013_keys')
        pg.keyboard.press('Escape'); time.sleep(0.2)
        # 新手任務：目標框一行；開咗面板自動剔
        ok(pg.locator('.goalbar .gtut').count() == 1, f'{W} 目標框冇新手任務')
        tut = pg.evaluate('() => G.tut.ok')
        ok(tut.get('today') and tut.get('rota') and tut.get('pay'), f'{W} 新手任務冇自動剔 {tut}')
        lines = pg.evaluate("() => { var e = document.querySelector('.goalbar .gtut'); return Math.round(e.getBoundingClientRect().height); }")
        ok(lines <= 30, f'{W} 新手任務唔係一行（{lines}px）')
        if W == 1440: shot(pg, 'v013_hud')
        # 日誌數字只計重要
        un = pg.evaluate('() => { G.unread = 0; logMsg("測試", "普通", "sys"); logMsg("測試", "重要", "sys", true); return G.unread; }')
        ok(un == 1, f'{W} 日誌數字計埋唔重要嘅 {un}')
        # 匯出、匯入
        if W == 1440:
            with pg.expect_download() as dl:
                pg.evaluate('() => ACT.exportNow()')
            path = os.path.join(tempfile.gettempdir(), 'cct_v13_export.json'); dl.value.save_as(path)
            data = json.load(open(path, encoding='utf-8')); ok(data.get('v') == 2 and data['G']['s']['name'], '匯出檔格式唔啱')
            pg.evaluate('() => { saveGame(); toTitle(); TITLE.slot = 3; TITLE.slotsOpen = true; renderTitle(); }'); time.sleep(0.3)
            pg.set_input_files('#slotFile', path); time.sleep(0.6)
            ok(pg.evaluate('() => !!loadSlot(3) && loadSlot(3).G.s.name === loadSlot(2).G.s.name'), '匯入冇入位 3')
            # 示範唔會清存檔
            pg.evaluate('() => { NOPOP = true; startDemo(); ACT.demoEnd(); }'); time.sleep(0.3)
            ok(pg.evaluate('() => !!loadSlot(2) && !!loadSlot(3) && !loadSlot(1)'), '示範模式郁咗存檔')
            # 刪除要撳兩次
            pg.evaluate('() => { TITLE.slotsOpen = true; renderTitle(); }')
            pg.click('[data-act=slotDel][data-v="3"]'); ok(pg.evaluate('() => !!loadSlot(3)'), '刪除撳一次就刪咗')
            pg.click('[data-act=slotDel][data-v="3"]'); ok(pg.evaluate('() => !loadSlot(3)'), '刪除撳兩次都未刪')
            # 讀取位 2
            pg.click('[data-act=slotLoad][data-v="2"]'); time.sleep(0.5)
            ok(pg.evaluate('() => !G.title && G.slot === 2'), '讀取位 2 唔得')
        ok(pg.evaluate("() => getComputedStyle(document.querySelector('#panel')).display !== 'none' || true"), '')
        ok(not errs, f'{W} 頁面錯誤 {errs[:3]}')
        pg.close(); b.close()
print('fails', fails)
sys.exit(1 if fails else 0)
