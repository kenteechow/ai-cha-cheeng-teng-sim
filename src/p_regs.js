/* p_regs.js — 有名有姓嘅熟客（生意 › 熟客）。
   每個熟客有習慣（一星期嚟幾次、鍾意食乜）、最介意嘅嘢（等位、價錢、掃碼、遊客多、味道）。
   受咗氣會記低；忍耐（兩三次）用完就唔再嚟（參考：薔紅老闆「熟客都係畀 2、3 次機會你」；輝香園老闆：熟客由星期一至五都嚟變成一星期一次）。
   冇 AI 熟客會員：只見到「幾耐冇嚟」，唔知點解；有 L1 以上：AI 會講原因；L2 有電話可以問候。數字係示範估算。 */
var REG_POOL = {
  eld: [['陳伯', '每朝飲奶茶睇報紙', 'bf', 'wait', 5], ['何婆婆', '同街坊飲早茶', 'bf', 'qr', 4], ['梁伯', '下午茶嗌杯鴛鴦傾偈', 'tea', 'crowd', 3]],
  off: [['阿 Sam', '附近寫字樓，午飯趕時間', 'lu', 'wait', 4], ['Joyce', '同同事食午飯', 'lu', 'price', 3]],
  wrk: [['明哥', '裝修師傅，開工前食早餐', 'bf', 'wait', 5], ['肥輝', '貨車司機，午市搵兩餸', 'lu', 'price', 3]],
  stu: [['阿樂', '放學嗌下午茶', 'tea', 'price', 2]],
  fam: [['黃太一家', '星期日一家人食晚飯', 'din', 'taste', 1]]
};
var REG_CARE = { wait: '等位', qr: '要掃碼落單', crowd: '遊客多、冇位', price: '價錢', taste: '味道同服務' };
var REG_SAY = {
  wait: ['等咗廿分鐘都未有位……', '趕住返工，等唔切'],
  qr: ['我唔識用手機落單呀', '冇人幫我落單'],
  crowd: ['成間舖都係遊客，冇位坐', '好嘈，坐唔落'],
  price: ['又加價？', '隔籬兩餸飯平好多'],
  taste: ['味道唔同咗', '伙記態度差咗']
};
function regsInit(s) {
  if (G.named && G.named.op === s.op) return;
  var o = OPENING[s.op], b = o.base ? OPENING[o.base] : o, list = [], R = makeRng(s.seed * 31 + 7);
  Object.keys(REG_POOL).forEach(function (sg) {
    var n = Math.round((b.regs[sg] || 0) / 25); /* 大約每 25 個熟客揀一個做代表 */
    REG_POOL[sg].slice(0, Math.max(0, Math.min(REG_POOL[sg].length, n))).forEach(function (x) {
      list.push({ name: x[0], seg: sg, habit: x[1], slot: x[2], care: x[3], freq: x[4], chances: R() < 0.5 ? 2 : 3, bad: 0, last: 0, st: 'ok', why: '', said: '', since: s.week, calm: 0, gone: 0 });
    });
  });
  if (!list.length) list.push({ name: '陳伯', seg: 'eld', habit: '每朝飲奶茶睇報紙', slot: 'bf', care: 'wait', freq: 5, chances: 3, bad: 0, last: 0, st: 'ok', why: '', said: '', since: s.week, calm: 0, gone: 0 });
  G.named = { op: s.op, list: list };
}
/* 週尾：按今週實際情況（走客、價錢、掃碼、遊客）睇每個熟客有冇受氣 */
function regsWeek(s, r) {
  regsInit(s);
  var R = makeRng(s.seed * 131 + s.week * 17), out = [];
  G.named.list.forEach(function (c) {
    if (c.st === 'gone') return;
    var so = r.slot && r.slot[c.slot], lostR = so && so.d ? Math.max(0, so.d - so.s) / so.d : 0;
    var p = 0;
    if (c.care === 'wait') p = lostR * 3;
    if (c.care === 'qr') p = s.qr === 'forced' ? 0.8 : s.qr === 'mixed' && lvOf(s, 'svc') < 1 ? 0.12 : 0;
    if (c.care === 'crowd') p = Math.max(0, ((r.tourShare || 0) - 0.06) * 6) + lostR;
    if (c.care === 'price') p = Math.max(0, (s.priceIdx - 1) * 4) + (s.twoDish ? 0.15 : 0);
    if (c.care === 'taste') p = Math.max(0, (62 - (r.exp || 70)) / 20) + (s.masterGone ? 0.3 : 0);
    p = clamp(p, 0, 0.85);
    var visits = 0; for (var i = 0; i < c.freq; i++) if (R() < 0.9 - c.bad * 0.25) visits++;
    if (visits) c.last = (r.day0 || 0) + 6 - Math.floor(R() * 3);
    if (visits && R() < p) {
      c.bad++; c.calm = 0; c.why = REG_CARE[c.care]; c.said = REG_SAY[c.care][Math.floor(R() * 2)];
      if (c.bad >= c.chances) { c.st = 'gone'; c.gone = s.week; s.regs[c.seg] = Math.max(0, (s.regs[c.seg] || 0) - 1); out.push(c.name + '唔再嚟（' + c.why + '）'); }
      else c.st = c.bad >= c.chances - 1 ? 'risk' : 'warn';
    } else if (++c.calm >= 3 && c.bad > 0) { c.bad--; c.calm = 0; c.st = c.bad ? (c.bad >= c.chances - 1 ? 'risk' : 'warn') : 'ok'; }
  });
  out.forEach(function (t) { logMsg('熟客', t, 'week', false); });
}
function regsHTML() {
  var s = G.s; regsInit(s);
  var ai = lvOf(s, 'crm'), DN = '一二三四五六日';
  var light = { ok: ['綠', '照常嚟'], warn: ['黃', '少咗嚟'], risk: ['紅', '就快唔嚟'], gone: ['灰', '冇再嚟'] };
  var cards = G.named.list.map(function (c, i) {
    var today = (G.wk && G.wk.day0 || 0) + (G.d || 0), days = c.last ? today - c.last : null, L = light[c.st];
    var seen = c.st === 'gone' ? '已經 ' + (s.week - c.gone) + ' 個星期冇嚟' : days == null ? '今個星期未見過' : days <= 0 ? '今日嚟過' : days + ' 日前嚟過';
    var why = c.bad ? (ai >= 1 ? (ai >= 2 ? '系統記低：' : '樓面記低：') + c.why + (c.said ? '，佢講過「' + c.said + '」' : '') : '唔知點解少咗嚟（同佢傾兩句先知；有熟客會員就會記低原因）') : '';
    var acts = c.st === 'gone' ? (c.called ? '<span class="fine">打過電話，佢去開第二間</span>' : ai >= 2 ? '<button class="btn sm" data-act="regCall" data-v="' + i + '">打電話問候（AI 有電話）</button>' : '<span class="fine">走咗就好難搵返；AI 熟客會員 L2 有電話可以問候</span>') :
      c.bad ? '<button class="btn sm" data-act="regTalk" data-v="' + i + '">同佢傾兩句（老闆半個鐘）</button><button class="btn sm" data-act="regTreat" data-v="' + i + '">送杯奶茶（$20）</button>' : '';
    return '<div class="card regc st-' + c.st + '"><div class="row"><span class="dot ' + c.st + '" aria-hidden="true"></span><b>' + h(c.name) + '</b><span class="fine">' + (SEGS.filter(function (g) { return g.id === c.seg; })[0] || {}).name + '・' + h(c.habit) + '</span><span class="lt">' + L[1] + '</span></div>' +
      '<p class="fine">通常一星期嚟 ' + c.freq + ' 次；' + seen + '。最介意：' + REG_CARE[c.care] + '；忍耐 ' + (c.chances - c.bad) + '／' + c.chances + ' 次。</p>' + (why ? '<p class="fine">' + h(why) + '</p>' : '') + (acts ? '<div class="row">' + acts + '</div>' : '') + '</div>';
  }).join('');
  return '<p class="fine">呢幾個係你熟客入面嘅代表（每個代表大約 25 個同類熟客嘅情況）。熟客受咗兩三次氣就唔再嚟；冇事幾個星期會慢慢消氣。' + (ai ? '' : '而家冇熟客會員紀錄，只見到佢哋幾耐冇嚟，唔知原因。') + '</p>' + cards +
    '<p class="fine">參考：茶記老闆話「熟客都係畀 2、3 次機會你」；亦有老闆話熟客由星期一至五都嚟，變成一星期得一日。數字係示範估算。</p>';
}
ACT.regTalk = function (b) {
  var c = G.named.list[+b.dataset.v]; if (!c) return;
  G.s.adminExtra = (G.s.adminExtra || 0) + 0.5; c.why = REG_CARE[c.care]; c.said = c.said || REG_SAY[c.care][0];
  if (makeRng(G.s.week * 7 + c.name.length)() < 0.6) { c.bad = Math.max(0, c.bad - 1); c.st = c.bad ? (c.bad >= c.chances - 1 ? 'risk' : 'warn') : 'ok'; }
  logMsg('熟客', '同' + c.name + '傾咗兩句：佢介意' + c.why + '，佢話「' + c.said + '」', 'week', true); renderPanel(true);
};
ACT.regTreat = function (b) {
  var c = G.named.list[+b.dataset.v]; if (!c) return;
  oneOff(G.s, -20, '送' + c.name + '一杯奶茶', 'other'); c.bad = Math.max(0, c.bad - 1); c.st = c.bad ? (c.bad >= c.chances - 1 ? 'risk' : 'warn') : 'ok';
  logMsg('熟客', '送咗杯奶茶畀' + c.name + '，佢開心咗啲', 'week', true); renderPanel(true);
};
ACT.regCall = function (b) {
  var c = G.named.list[+b.dataset.v]; if (!c) return;
  if (makeRng(G.s.week * 13 + c.name.length)() < 0.5) { c.st = 'warn'; c.bad = c.chances - 1; c.calm = 0; G.s.regs[c.seg] = (G.s.regs[c.seg] || 0) + 1; logMsg('熟客', '打電話問候' + c.name + '，佢話下個星期會再嚟試吓', 'week', true); }
  else { c.called = true; logMsg('熟客', '打電話問候' + c.name + '，佢話而家去開第二間', 'week', false); }
  renderPanel(true);
};
