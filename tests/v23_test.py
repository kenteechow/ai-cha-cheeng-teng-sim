"""v0.23：「顧問」面板：方案（價錢、救回幾多客、一撳照做＝試算嗰個狀態）、每週總結（最後一日收舖自動停）、目標進度（就快唔達標變黃）、同名處理、版面。"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
PART = sys.argv[1] if len(sys.argv) > 1 else 'all'  # 可以分開跑：plan／week／goal／lang／size
def on(x): return PART in ('all', x)
def ok(c, m):
    if not c: fails.append(m)
START = '(op) => { var N = Date.now; Date.now = () => 7700070; try { startGame(op); } finally { Date.now = N; } var k = 0; while (G.modal && k++ < 5) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; }'
def ready(pg, sub='plan'):
    pg.evaluate('(s) => { if (!(PANEL.id === "advise" && PANEL.sub === s)) openPanel("advise", s); renderPanel(true); }', sub)
    pg.wait_for_function('() => AP.ready && AP.key === apKey()')
    pg.evaluate('() => renderPanel(true)')
TXT = '() => document.querySelector("#panel .pbody").textContent'
SUN = '() => { NOPOP = true; advance((6 - G.d) * 1440 + 12 * 60 - G.t); NOPOP = false; G.evAt = null; while (G.modal) nextModal(); G.paused = false; G.speed = 4; }'
with sync_playwright() as p:
    b, pg = open_game(p, 1280, 800)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if on('plan'):
        for op in 'ABCD':
            pg.evaluate(START, op); pg.evaluate('() => advance(7 * 1440)')
            s0 = pg.evaluate('() => JSON.stringify(G.s)'); ready(pg)
            ok(pg.evaluate('() => JSON.stringify(G.s)') == s0, f'{op} 試算改咗真實狀態')
            r = pg.evaluate('() => AP.iss.map(I => [I.x.text, I.res.map(o => [o.name, o.r.cost, Math.round(o.r.saved), Math.round(o.r.cust), Math.round(o.r.gain), o.ok, o.small])])')
            for x in r: print(op, x)
            ok(all(2 <= len(x[1]) <= 3 for x in r), f'{op} 唔係每個問題 2–3 個方案')
            if r: ok(all(k in pg.evaluate(TXT) for k in ('價錢', '每週')), f'{op} 冇價錢或者估計')
            shot(pg, f'v023_plan_{op}')
        # 逐款方案：撳「照做」之後嘅狀態 ＝ 試算用嗰個狀態（除咗名、員工反應）
        kinds = pg.evaluate('''async () => {
          var out = [], pick = ['shop', 'deals', 'promo', 'tempsNext', 'supplier', 'qr', 'pending', 'cash'];
          for (const op of 'ABC') { startGame(op); while (G.modal) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; advance(7 * 1440);
            var base = JSON.stringify(G), xs = [{k:'lost',area:'K',slot:'lu',n:99},{k:'lost',area:'F',slot:'lu',n:99},{k:'lost',area:'B',slot:'bf',n:99},{k:'lost',area:'D',slot:'din',n:99},{k:'lost',area:'S',slot:'lu',n:99},{k:'base'},{k:'regs'},{k:'food'},{k:'hyg'}];
            for (const x of xs) { var n = apOptions(G.s, x).length;
              for (let i = 0; i < n; i++) { var g = JSON.parse(base); G = g; cvs('cook','ft'); var o = apOptions(G.s, x)[i]; if (!o) continue; var c = cloneJ(G.s); o.go(c); if (o.real) o.real(); else o.go(G.s);
                var bad = pick.filter(k => JSON.stringify(c[k]) !== JSON.stringify(G.s[k])); if ((c.hireQ || []).length !== (G.s.hireQ || []).length) bad.push('hireQ');
                shopStep(cloneJ(G.s)); out.push([op, x.k + (x.area || ''), o.name, bad]); } } }
          return out; }''')
        print('kinds', len(kinds)); ok(len(kinds) > 60, '方案太少'); ok(not [k for k in kinds if k[3]], f'照做同試算唔同 {[k for k in kinds if k[3]][:4]}')
        # 真係撳掣
        pg.evaluate(START, 'B'); pg.evaluate('() => advance(7 * 1440)'); ready(pg)
        a = pg.evaluate('() => { var b = document.querySelector("#panel [data-act=apDo]:not(:disabled)"), v = b.dataset.v.split(":"), o = AP.iss[v[0]].res[v[1]], c = G.s.cash; b.click(); return [o.name, o.r.cost, c - G.s.cash]; }')
        ok(abs(a[1] - a[2]) < 1, f'扣錯錢 {a}'); ready(pg)
        ok('已經安排' in pg.evaluate(TXT) and a[0] in pg.evaluate(TXT), '照做之後冇顯示已安排'); shot(pg, 'v023_done')
        # 同「建議聘請」數字一致
        d = pg.evaluate('''async () => { startGame('B'); while (G.modal) nextModal(); NOPOP = true; G.paused = true; advance(7 * 1440); openPanel('staff', 'rec'); while (!REC.res) await new Promise(r => setTimeout(r, 50));
          var base = recTrim(G.s), bs = REC_SEEDS.map(sd => apRun(base, null, sd)), m = 0; apHires(G.s, 'F', 'lu').slice(0, 3).forEach(o => { var e = apEval(base, bs, o), q = REC.res.filter(x => o.name.indexOf(x.c.name + '（' + (x.type === 'pt' ? '兼職' : '全職')) >= 0 && x.role === 'floor' && o.pay === recCost(x.c) && o.note.indexOf(hhmm(x.c.from * 60) + '–' + hhmm(x.c.to * 60)) === 0); m = Math.max(m, Math.min.apply(null, q.map(x => Math.abs(e.gain - x.gain)))); }); return m; }''')
        ok(d < 1, f'同建議聘請唔一致 {d}')
        # 現金唔夠：灰掣
        pg.evaluate('() => { G.s.cash = 100; }'); ready(pg); ok(pg.evaluate('() => AP.iss.every((I, n) => I.res.every((o, m) => o.r.cost <= 100 || /disabled/.test(apBtn(o, n, m))))'), '唔夠錢仲撳得')
        # 同名處理
        ok(pg.evaluate('() => { var n = 0; for (var k in PANEL.defs) { if (PANEL.defs[k].title === "顧問") n++; (PANEL.defs[k].subs || []).forEach(s => { if (s[1] === "顧問") n++; }); } return n; }') == 1, '有兩個「顧問」')
        ok(pg.evaluate('() => DOCK[1][0]') == 'advise', 'dock 冇顧問')
    if on('week'):
        pg.evaluate(START, 'B'); pg.evaluate(SUN)
        pg.wait_for_function('() => G.sumHold === 1', timeout=60000); ready(pg, 'week')
        st = pg.evaluate('() => [G.paused, PANEL.id, PANEL.sub, G.d, G.s.week]'); ok(st[:4] == [True, 'advise', 'week', 6], f'週尾冇停低打開總結 {st}')
        ok(pg.evaluate('() => Math.abs(G.sum.cur.profit - G.wk.profit) < 1e-6'), '賺蝕同引擎唔一致')
        t = pg.evaluate(TXT); ok('下星期最值得做' in t and '繼續下個星期' in t, '總結唔齊'); shot(pg, 'v023_week1')
        # 喺總結照做 → 下星期一真係生效
        nm = pg.evaluate('() => { var x = document.querySelector("#panel [data-act=apDo]"); if (!x) return ""; var q = x.dataset.v.split(":"); x.click(); return AP.iss[q[0]] ? (G.advDone || []).slice(-1)[0].name : ""; }'); print('did', nm); ok(nm, '總結冇方案掣')
        pg.evaluate('() => document.querySelector("[data-act=sumGo]").click()'); ok(pg.evaluate('() => !G.paused && !PANEL.id'), '繼續掣冇反應')
        pg.evaluate('() => { NOPOP = true; advance((6 - G.d) * 1440 + 1440 - G.t + 5); G.paused = true; }'); ok(pg.evaluate('() => G.d === 0 && !G.sumHold'), '過唔到下星期')
        pg.evaluate(SUN); pg.wait_for_function('() => G.sumHold === 1', timeout=60000); ready(pg, 'week'); ok('比上星期' in pg.evaluate(TXT) and pg.evaluate('() => !!G.sum.prev'), '冇同上週比'); shot(pg, 'v023_week2')
        # 關咗自動：唔停
        pg.evaluate('() => { SET.weekSum = false; ACT.sumGo(); NOPOP = true; advance((6 - G.d) * 1440 + 1440 - G.t + 5); }'); pg.evaluate(SUN); w = pg.evaluate('() => G.s.week')
        pg.wait_for_function('(w) => G.s.week > w', arg=w, timeout=60000); ok(pg.evaluate('() => !G.sumHold && PANEL.id !== "advise"'), '關咗仲停'); pg.evaluate('() => { SET.weekSum = true; }')
        # 星期日休息：喺最後一個開舖日出
        pg.evaluate(START, 'B'); pg.evaluate('() => { G.wk.days[6].open = false; NOPOP = true; while (G.d < 5 || G.t < 720) advance(30); NOPOP = false; G.evAt = null; for (var i = 0; i < 60 && G.d === 5 && !G.sumHold; i++) advance(20); }'); ok(pg.evaluate('() => G.sumHold === 1 && G.d === 5'), '星期日休息就冇總結')
        # 舊存檔（冇新欄位）
        pg.evaluate('() => { delete G.sum; delete G.advDone; delete G.sumHold; NOPOP = true; openPanel("advise", "goal"); openPanel("advise", "week"); }'); ok('未有總結' in pg.evaluate(TXT), '舊存檔出錯')
    if on('goal'):
        for op in 'ABCD':
            pg.evaluate(START, op); P = pg.evaluate('() => goalProg(G.s)'); print(op, P and [P['st'], [[i['name'], i['now'], i['st']] for i in P['it']]])
            ok((P is None) == (op == 'D'), f'{op} 進度唔啱'); ok(P is None or P['st'] in ('go', 'ok'), f'{op} 一開局就變黃')
            if op == 'B': pg.evaluate('() => openPanel("advise", "goal")'); shot(pg, 'v023_goal')
        pg.evaluate(START, 'B')
        ok(pg.evaluate('() => { for (var k in G.s.regs) G.s.regs[k] = G.s.regs0[k] * 0.8; renderHUD(); var P = goalProg(G.s), e = document.querySelector(".gprog.g-warn"); return P.st === "warn" && !!e && getComputedStyle(e).backgroundColor === "rgb(245, 179, 1)"; }'), 'B 熟客跌穿冇變黃')
        pg.evaluate('() => openPanel("advise", "goal")'); shot(pg, 'v023_goal_warn')
        ok(pg.evaluate('() => { startGame("A"); while (G.modal) nextModal(); G.s.week = 34; return goalProg(G.s).st; }') == 'warn', 'A 時間唔夠冇變黃')
        ok(pg.evaluate('() => { G.s.week = 48; return goalProg(G.s).st; }') == 'bad', 'A 冇可能做到仲未講')
        ok(pg.evaluate('() => { startGame("C"); while (G.modal) nextModal(); G.s.firedMaster = true; return goalProg(G.s).st; }') == 'bad', 'C 炒咗祥哥未講')
    # 英文：除咗人名同方案說明句（同全個遊戲一樣未譯，顯示書面語）之外冇中文；書面語冇粵語字
    for op in 'ABC' if on('lang') else '':
        pg.evaluate('() => { SET.lang = "yue"; i18nApply(); }'); pg.evaluate(START, op); pg.evaluate('() => advance(7 * 1440)'); pg.evaluate('() => { G.s.staff.filter(p => p.role !== "owner").slice(0, 2).forEach(p => { p.morale = 20; }); G.advice = null; sumMake(); SET.lang = "en"; i18nApply(); }')
        for sub in ('plan', 'week', 'goal'):
            ready(pg, sub) if sub != 'goal' else pg.evaluate('() => openPanel("advise", "goal")')
            for i in range(pg.evaluate('() => AP.iss.length') if sub == 'plan' else 1):
                if sub == 'plan': pg.evaluate('(i) => { AP.sel = i; renderPanel(true); }', i)
                pg.wait_for_timeout(150)
                left = pg.evaluate("""() => { var nm = {}; G.s.staff.forEach(p => nm[p.name] = 1); (AP.iss || []).forEach(I => I.opts.forEach(o => { var m = /^請(.+?)（/.exec(o.name); if (m) nm[m[1]] = 1; }));
                  var o = [], w = document.createTreeWalker(document.querySelector("#panel"), NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) { var t = n.nodeValue.trim(); if (n.parentNode.closest(".nolink .fine")) continue; Object.keys(nm).forEach(k => { t = t.split(k).join(""); }); if (/[\u3400-\u9fff]/.test(t)) o.push(t); } return o; }""")
                ok(not left, f'{op} {sub} 英文版有中文 {left}')
            shot(pg, f'v023_en_{op}_{sub}')
        pg.evaluate('() => { SET.lang = "zh"; i18nApply(); }')
        for sub in ('plan', 'week', 'goal'):
            ready(pg, sub) if sub != 'goal' else pg.evaluate('() => openPanel("advise", "goal")')
            pg.wait_for_timeout(150); t = pg.evaluate(TXT); ok(not any(c in t for c in '唔嘅咗喺佢'), f'{op} {sub} 書面語版有粵語字')
    pg.evaluate('() => { SET.lang = "yue"; i18nApply(); }')
    if on('goal'):  # 開局揀「已經數位化」：進度同結算用同一個留存目標；L1 崗位嘅方案由 L2 起
        pg.evaluate('() => { startGame("B", { dig: 1 }); while (G.modal) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; advance(7 * 1440); }')
        ok(pg.evaluate('() => { var k = typeof goalKeep === "function" ? Math.round(goalKeep(OPENING.B.goal, G.s.dig) * 100) : 85; return goalProg(G.s).it[0].need.indexOf(k + "%") > 0; }'), '數位化開局留存目標唔啱')
        ok(pg.evaluate('() => apOptions(G.s, { k: "food" }).concat(apOptions(G.s, { k: "hyg" })).filter(o => o.kind === "ai").every(o => !/L1$/.test(o.name) || !/衛生紀錄/.test(o.name))'), '已經有 L1 仲建議買 L1')
    pg.evaluate(START, 'B'); pg.evaluate('() => advance(4 * 7 * 1440)')
    for w, hh in [(1440, 900), (1280, 720), (1100, 680), (390, 800)] if on('size') else []:
        pg.set_viewport_size({'width': w, 'height': hh})
        for sub in ('plan', 'week', 'goal'):
            ready(pg, sub) if sub != 'goal' else pg.evaluate('() => openPanel("advise", "goal")')
            ok(pg.evaluate('() => { var b = document.querySelector("#panel .pbody"); return b.scrollWidth <= b.clientWidth + 2; }'), f'{w} {sub} 會左右捲')
            ok(pg.evaluate('() => [...document.querySelectorAll("#panel .pbody *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2).length') == 0, f'{w} {sub} 有細捲動區')
            if w in (1100, 390): shot(pg, f'v023_{w}_{sub}')
        for lg in ('yue', 'en') if w > 860 else ():
            pg.evaluate('(l) => { SET.lang = l; i18nApply(); }', lg)
            pg.evaluate('() => { closePanel(); document.getElementById("toasts").innerHTML = ""; }')
            hit = pg.evaluate('() => [...document.querySelectorAll("#dock button")].filter(e => { var r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), u = document.elementFromPoint(r.right - 5, r.top + r.height / 2); return !(e.contains(t) && e.contains(u)); }).map(e => e.innerText)')
            ok(not hit, f'{w} {lg} dock 掣俾人遮住 {hit}')
        pg.evaluate('() => { SET.lang = "yue"; i18nApply(); }')
    ok(not errs, f'頁面錯誤 {errs[:3]}'); b.close()
print('fails', fails)
sys.exit(1 if fails else 0)
