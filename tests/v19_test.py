"""v0.19：員工 › 建議聘請（逐個應徵者試行、原因、直接請人、唔洩漏隱藏資料、三語、手機）。"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
PART = sys.argv[1] if len(sys.argv) > 1 else 'all'  # 可以分開跑：open／hire／lang／size
def on(x): return PART in ('all', x)
def ok(c, m):
    if not c: fails.append(m)
START = '(op) => { var N = Date.now; Date.now = () => 7700070; try { startGame(op); } finally { Date.now = N; } var k = 0; while (G.modal && k++ < 5) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; }'  # 固定種子
OPEN = '() => { if (!(PANEL.id === "staff" && PANEL.sub === "rec")) openPanel("staff", "rec"); }'
def ready(pg): pg.evaluate(OPEN); pg.evaluate('() => renderPanel(true)'); pg.wait_for_function('() => REC.res && REC.key === recKey(G.s)')
TXT = '() => document.querySelector("#panel .pbody").textContent'
with sync_playwright() as p:
    b, pg = open_game(p, 1280, 800)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    for op in 'ABCD' if on('open') else '':
        pg.evaluate(START, op)
        s0 = pg.evaluate('() => JSON.stringify(G.s)'); ready(pg)
        ok(pg.evaluate('() => JSON.stringify(G.s)') == s0, f'{op} 試算改咗真實狀態')
        r = pg.evaluate('() => ({ n: REC.res.length, top: REC.res.slice(0, 3).map(x => [x.role, x.type, Math.round(x.gain), x.yes]), rows: document.querySelectorAll("#panel table.t tbody tr").length, g: !!G.rec })')
        print(op, r); t = pg.evaluate(TXT)
        ok(r['rows'] == 6 and r['n'] >= 20, f'{op} 試算表唔齊 {r}'); ideal = pg.evaluate('() => !!REC.ideal'); yes = r['top'][0][3]
        ok([('建議請呢位' in t), ('應該請' in t), ('暫時唔建議請人' in t)] == [yes, not yes and ideal, not yes and not ideal], f'{op} 結論同數字唔一致')
        shot(pg, f'v019_rec_{op}')
    if on('hire'):
        # 唔可以用隱藏資料：改真正技術同第二特質，結果要一樣
        pg.evaluate(START, 'A'); k = 0  # 搵一個「應該請但冇啱嘅人應徵」嘅星期
        ready(pg)
        while k < 15 and not pg.evaluate('() => REC.ideal && !REC.res[0].yes'): k += 1; pg.evaluate('() => beginWeek()'); ready(pg)
        ok(k < 15 and '應該請' in pg.evaluate(TXT), '搵唔到「應該請」情況'); print('week', k); shot(pg, 'v019_ideal')
        a = pg.evaluate('() => { window.r0 = REC.res.map(x => x.gain); for (var k in G.cvs) G.cvs[k].forEach(c => { c.skill = 0.2; c.trait[1] = "怕 AI"; }); REC.key = ""; return 1; }'); ready(pg)
        ok(pg.evaluate('() => REC.res.every((x, i) => Math.abs(x.gain - r0[i]) < 1e-9)'), '建議用咗玩家睇唔到嘅資料')
        # 直接請：入咗 hireQ、名單標已請、自動重計
        n = 0
        while n < 12 and not pg.evaluate('() => REC.res[0].yes'):  # 刷新名單，直到有啱時間嘅人應徵
            n += 1; c0 = pg.evaluate('() => G.s.cash'); ok(pg.evaluate('() => { var e = document.querySelector("[data-act=recRefresh]"); if (e) e.click(); return !!e; }'), '冇刷新掣'); ok(abs(c0 - pg.evaluate('() => G.s.cash') - 400) < 1, '刷新扣錯錢'); ready(pg)
        print('refresh', n); ok(pg.evaluate('() => REC.res[0].yes'), '刷新咗十二次都冇人啱'); shot(pg, 'v019_yes')
        nm = pg.evaluate('() => REC.res[0].c.name + REC.res[0].role + REC.res[0].type')
        while pg.evaluate('() => (G.s.hireQ || []).length'): pg.evaluate('() => beginWeek()'); ready(pg)
        pg.evaluate('() => document.querySelector("[data-act=recHire]").click()')
        ok(pg.evaluate('() => { var q = G.s.hireQ[0]; return q.cv.name + q.role + q.cv.type; }') == nm, '請錯人'); ready(pg)
        ok('等緊入職 1 人' in pg.evaluate(TXT), '冇計埋等緊入職'); ok(pg.evaluate('() => !REC.res.some(x => x.c.taken)'), '請咗嘅人仲喺建議')
        ok(pg.evaluate('() => { beginWeek(); beginWeek(); var p = G.s.staff[G.s.staff.length - 1]; return G.wk.days.some(d => d.on.indexOf(p.id) >= 0); }'), '請咗嘅人冇返工')
        # 去崗位名單
        ready(pg); pg.evaluate('() => document.querySelector("#panel table.t [data-act=recGo][data-v=\\"cook:pt\\"]").click()')
        ok(pg.evaluate('() => PANEL.sub === "hire" && hireUI().role === "cook" && hireUI().type === "pt"'), '撳崗位去唔到名單')
        # 冇錢：唔建議會令現金跌穿零嘅人；離職中有提
        pg.evaluate('() => { G.s.cash = 0; G.s.staff[1].quit = G.s.day + 14; }'); ready(pg)
        ok(pg.evaluate('() => REC.res.every(x => !(x.yes && x.broke))'), '現金跌穿零都建議'); ok('離職中 1 人' in pg.evaluate(TXT), '冇提離職')
        # 參觀隔籬、存檔安全
        ok('隔籬' in pg.evaluate('() => { G.view = "ctl"; renderPanel(true); var t = document.querySelector("#panel .pbody").textContent; G.view = "me"; return t; }'), '隔籬唔應該有建議')
    # 英文：成頁除咗人名之外冇中文
    for op in 'BC' if on('lang') else '':
        pg.evaluate(START, op); pg.evaluate('() => { SET.lang = "en"; i18nApply(); }'); ready(pg); pg.wait_for_timeout(200)
        left = pg.evaluate('() => { var nm = {}; REC.res.forEach(x => nm[x.c.name] = 1); var o = [], w = document.createTreeWalker(document.querySelector("#panel"), NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) { var t = n.nodeValue.trim(); if (/[㐀-鿿]/.test(t) && !nm[t]) o.push(t); } return o; }')
        ok(not left, f'{op} 英文版有中文 {left}'); shot(pg, f'v019_en_{op}')
    if on('lang'):
        pg.evaluate('() => { SET.lang = "zh"; i18nApply(); renderPanel(true); }'); pg.wait_for_timeout(200)
        ok(not any(c in pg.evaluate(TXT) for c in '唔嘅咗喺佢'), '書面語版有粵語字')
    pg.evaluate('() => { SET.lang = "yue"; i18nApply(); }'); pg.evaluate(START, 'B')
    for w, hh in [(420, 800), (1100, 680)] if on('size') else []:
        pg.set_viewport_size({'width': w, 'height': hh}); ready(pg); pg.evaluate('() => renderPanel(true)')
        ok(pg.evaluate('() => { var b = document.querySelector("#panel .pbody"); return b.scrollWidth <= b.clientWidth + 2; }'), f'{w} 會左右捲')
        ok(pg.evaluate('() => [...document.querySelectorAll("#panel .pbody *")].filter(e => { var o = getComputedStyle(e).overflowY; return (o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight + 2; }).length') == 0, f'{w} 有細捲動區'); shot(pg, f'v019_{w}')
    ok(not errs, f'頁面錯誤 {errs[:3]}'); b.close()
print('fails', fails)
sys.exit(1 if fails else 0)
