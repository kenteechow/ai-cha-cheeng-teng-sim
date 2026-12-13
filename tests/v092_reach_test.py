"""v0.9.2：每個座位、員工企位、收銀、廚房門都要由門口行得到（行路圖連通），預設擺位同幾款改過嘅擺位都要。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game
from playwright.sync_api import sync_playwright
REACH = '''() => { var L = LV.L, nx = NAV.nx, seen = new Uint8Array(nx * NAV.nz);
  var d = navFree(L.doorIn), c = navCell(d[0], d[1]), st = [c[1] * nx + c[0]]; seen[st[0]] = 1;
  while (st.length) { var k = st.pop(), i = k % nx, j = Math.floor(k / nx); [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (q) { var a = i + q[0], b = j + q[1]; if (!navBlocked(a, b) && !seen[b * nx + a]) { seen[b * nx + a] = 1; st.push(b * nx + a); } }); }
  function ok(p) { var f = navFree(p), cc = navCell(f[0], f[1]); return !!seen[cc[1] * nx + cc[0]]; }
  var bad = L.seats.filter(function (s) { return !ok([s.x, s.z]); }).map(function (s) { return s.kind + '@' + s.x.toFixed(2) + ',' + s.z.toFixed(2); });
  [['kitchenDoor', L.kitchenDoor], ['cash', L.cashPt], ['back', L.back], ['pack', L.packPt]].concat(L.st.cook.map(function (q) { return ['cook', q]; }), L.st.dish.map(function (q) { return ['dish', q]; })).forEach(function (x) { if (x[1] && !ok(x[1])) bad.push(x[0] + '@' + x[1][0].toFixed(2) + ',' + x[1][1].toFixed(2)); });
  return { n: L.seats.length, bad: bad.slice(0, 6), nb: bad.length }; }'''
LAYS = [None, {'booth': 99, 'sq': 99, 'two': 0, 'bar': 99, 'pack': 1, 'aisle': 'std', 'kit': 1}, {'booth': 0, 'sq': 99, 'two': 0, 'bar': 99, 'aisle': 'tight'}, {'booth': 99, 'sq': 0, 'two': 99, 'bar': 99, 'aisle': 'std'}, {'booth': 99, 'sq': 99, 'two': 0, 'bar': 0, 'aisle': 'wide'}]
fails = []
with sync_playwright() as p:
    b, pg = open_game(p, 1440, 900)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    for op in 'ABCD':
        if op != 'A':
            pg.evaluate('() => { location.reload(); }'); pg.wait_for_function('window.G && document.querySelector("#title .op")', timeout=60000)
        pg.click(f'[data-act=pickOp][data-v={op}]'); pg.click(f'[data-act=startOp][data-v={op}]'); pg.click('[data-act=modalBtn]')
        for lay in LAYS:
            if lay:
                pg.evaluate('''(w) => { var op = G.s.op, L = { booth: 0, sq: 0, two: 0, bar: 0, aisle: w.aisle };
                  ['booth', 'sq', 'two', 'bar'].forEach(function (t) { for (var i = 0; i < w[t]; i++) { L[t]++; if (layoutValid(op, L)) { L[t]--; break; } } });
                  if (w.pack) { L.pack = 1; while (layoutValid(op, L) && L.sq > 0) L.sq--; }
                  if (w.kit) { var k = cloneJ(G.s.shop.kit); k.view = 'open'; ['stove', 'prep', 'wash', 'fridge', 'roast'].forEach(function (t) { for (var i = 0; i < 6; i++) { k[t]++; if (kitPlace(op, k).err) { k[t]--; break; } } }); G.s.shop.kit = k; G.s.shop.eq = { kac: 1, hood: 1, tv: 1, sound: 1 }; }
                  G.s.shop.layout = L; G.s.shop.seats = layoutSeats(L); buildWorld(G.s); }''', lay)
                time.sleep(0.3)
            r = pg.evaluate(REACH)
            tag = f'{op} {(lay["aisle"] + ("+廚房滿" if lay.get("kit") else "")) if lay else "預設"}'
            print(tag, r['n'], '個位', '行唔到' if r['nb'] else 'OK', r['bad'])
            if r['nb']: fails.append(f'{tag}：{r["nb"]} 處行唔到 {r["bad"]}')
    if errs: fails.append(f'頁面錯誤 {errs[:3]}')
    b.close()
print('OK v092_reach' if not fails else 'FAIL v092_reach', fails)
sys.exit(1 if fails else 0)
