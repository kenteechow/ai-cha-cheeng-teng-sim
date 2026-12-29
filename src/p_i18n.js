/* p_i18n.js — 三語：粵語（原文）、繁體中文（書面語）、English。
   原始碼照寫粵語；用 MutationObserver 喺 DOM 層轉文字節點同 title/placeholder/aria-label，原文記喺節點；切返粵語就還原。
   canvas 貼圖字（招牌、價目牌）唔轉（見 KNOWN_ISSUES）。 */
var I18N = { orig: new WeakMap(), oattr: new WeakMap(), busy: false, obs: null };
var ZH_PROTECT = ['關係', '電話', '係數', '聯繫', '維修'];
var ZH_RULES = [
  ['做唔切', '來不及做'], ['唔該', '謝謝'], ['唔使', '不用'], ['唔好', '不要'], ['唔可以', '不可以'], ['唔係', '不是'], ['唔會', '不會'], ['唔知', '不知道'], ['唔夠', '不夠'], ['唔肯', '不肯'], ['唔理', '不理'],
  ['佢哋', '他們'], ['我哋', '我們'], ['你哋', '你們'], ['點解', '為什麼'], ['點樣', '怎樣'], ['乜嘢', '甚麼'], ['幾多', '多少'], ['邊個', '哪個'], ['邊度', '哪裡'], ['而家', '現在'], ['仲有', '還有'], ['舖頭', '店鋪'],
  ['呢個', '這個'], ['嗰個', '那個'], ['呢啲', '這些'], ['嗰啲', '那些'], ['冇得', '沒法'], ['揀咗', '選了'], ['睇吓', '看看'], ['返工', '上班'], ['收工', '下班'], ['好似', '好像'], ['點計', '怎樣計算'],
  ['冇', '沒有'], ['係', '是'], ['嘅', '的'], ['咗', '了'], ['喺', '在'], ['佢', '他'], ['啲', '些'], ['嘢', '東西'], ['睇', '看'], ['撳', '按'], ['揀', '選'], ['嚟', '來'], ['俾', '給'], ['畀', '給'], ['咁', '這樣'], ['乜', '甚麼'],
  ['仲', '還'], ['啱', '對'], ['搵', '找'], ['嗰', '那'], ['呢', '這'], ['唔', '不'], ['攰', '累'], ['晒', '完'], ['冧', '倒'], ['嬲', '生氣'], ['噉', '這樣'], ['㗎', ''], ['喎', ''], ['囉', ''], ['啦', ''], ['嘞', '了'], ['吓', '一下']
];
var EN_DICT = {
  '生意': 'Business', 'AI 部署': 'AI', '員工': 'Staff', '財務': 'Finance', '經營策略': 'Strategy', '日誌': 'Log', '報告': 'Reports', '設定': 'Settings',
  '現金': 'Cash', '今日客人': "Today's customers", '口碑': 'Reputation', '人手': 'Staff on duty', '本月盈虧（預計）': 'This month (est.)', '而家返緊工': 'working now', '按本月已過週數推算': 'projected from weeks so far',
  '暫停': 'Pause', '目標': 'Goal', '本週工時': 'Hours this week', '樓上：': 'Upstairs: ', '自動': 'Auto', '顯示': 'Show', '半透明': 'See-through', '收起': 'Hide', '建築外觀': 'Building view', '重設視角': 'Reset camera',
  '總覽': 'Overview', '數位化': 'Digitised', '自動化': 'Automated', '節省時間': 'Save time', '增加收入': 'Earn more', '慳成本': 'Cut costs', '顧問': 'Advisor', 'AI 嘅一日': "AI's day", 'AI 帳單': 'AI bill',
  '今日': 'Today', '本週': 'This week', '熟客': 'Regulars', '外賣': 'Takeaway', '收入線': 'Revenue lines', '名單': 'Roster', '請人': 'Hire', '排班': 'Schedule', '每月經營': 'Monthly', '現金流': 'Cash flow', '貸款': 'Loans',
  '全部': 'All', '日結': 'Daily', '事件': 'Events', '你同隔籬': 'You vs next door', '年結': 'Year review', '落單': 'Ordering', '營業時間': 'Hours', '價錢': 'Prices', '入貨': 'Supplies', '自動做法': 'Auto-decisions', '宣傳': 'Promotion',
  '繼續': 'Continue', '開舖': 'Open shop', '開始': 'Start', '示範模式': 'Demo', '沙盒模擬器': 'Sandbox', '返主選單': 'Main menu', '繼續上次': 'Continue', '語言': 'Language', '背景音樂': 'Music', '音效': 'Sound effects', '開': 'On',
  'AI 重構茶餐廳': 'AI Rebuilds a Cha Chaan Teng', '一人冰室': 'One-person café', '街坊茶記': 'Neighbourhood cha chaan teng', '老字號': 'Old-name café', '全 AI 示範': 'Full-AI demo',
  '早餐': 'Breakfast', '午市': 'Lunch', '下午茶': 'Tea', '晚市': 'Dinner', '老闆': 'Owner', '廚師': 'Cook', '水吧': 'Drinks bar', '樓面': 'Floor', '收銀': 'Cashier', '部長': 'Captain', '洗碗': 'Dishwasher', '兼職': 'Part-time',
  '未用': 'Not used', '生效': 'Live', '磨合期': 'Ramp-up', '人工審核': 'Human review', '下一步': 'Next', '上一步': 'Back', '結束示範': 'End demo', '自動播': 'Autoplay', '返自己間舖': 'Back to my shop',
  '開局有冇數位化（L1）': 'Is the shop digitised at the start (L1)?', '未數位化': 'Not digitised', '已經數位化': 'Already digitised', '數位化：': 'Digitised: ',
  '月結': 'Month end', '睇帳目': 'View accounts', '知道': 'OK', '取消': 'Cancel', '算啦': 'Never mind', '確定辭退': 'Confirm dismissal', '加人工 $1,000': 'Raise $1,000', '改更': 'Change shift', '辭退': 'Dismiss',
  '星期一': 'Mon', '星期二': 'Tue', '星期三': 'Wed', '星期四': 'Thu', '星期五': 'Fri', '星期六': 'Sat', '星期日': 'Sun', '休息日': 'Day off', '八號風球': 'Typhoon signal 8',
  '想嚟': 'Wanted', '坐低': 'Seated', '走咗': 'Left', '繁忙度': 'Load', '最塞：': 'Bottleneck: ', '廚房': 'Kitchen', '座位': 'Seats', '幫我計': 'Calculate', '部署': 'Deploy', '短期最抵（12 週）': 'Best short term (12 wks)', '長遠最抵（26 週）': 'Best long term (26 wks)'
};
var EN_PAT = [
  [/^(−?\$[\d,]+)$/, '$1'], [/^([\d,]+) 位$/, '$1'], [/^(\d+) 個鐘$/, '$1 h'], [/^(\d+)／(\d+) 人$/, '$1/$2 staff'], [/^剩 (\d+) 週$/, '$1 wks left'], [/^第 (\d+) 週$/, 'Week $1'], [/^(\d+) 分$/, '$1 pts'],
  [/^今日 (.+)（收工入帳）$/, 'Today $1 (booked at close)'], [/^走客 (\d+) 位$/, '$1 walked out'], [/^體驗 (\d+) 分$/, 'Experience $1'], [/^升 L(\d)（免建置）$/, 'Up to L$1 (no setup)'], [/^升 L(\d) · (.+)$/, 'Up to L$1 · $2'],
  [/^用 L(\d) · (.+) · (\d+) 週$/, 'Use L$1 · $2 · $3 wks'], [/^示範 (\d+)／(\d+)$/, 'Demo $1/$2'], [/^(\d+) 個部署中$/, '$1 deploying']
];
function trZH(s) {
  if (!/[㐀-鿿]/.test(s)) return s;
  var keep = []; ZH_PROTECT.forEach(function (w, i) { s = s.split(w).join('\u0001' + i + '\u0002'); });
  ZH_RULES.forEach(function (r) { if (s.indexOf(r[0]) >= 0) s = s.split(r[0]).join(r[1]); });
  return s.replace(/\u0001(\d+)\u0002/g, function (_, i) { return ZH_PROTECT[+i]; });
}
function trEN(s) {
  var t = s.trim(); if (!t || !/[㐀-鿿]/.test(t)) return s;
  if (EN_DICT[t]) return s.replace(t, EN_DICT[t]);
  for (var i = 0; i < EN_PAT.length; i++) if (EN_PAT[i][0].test(t)) return s.replace(t, t.replace(EN_PAT[i][0], EN_PAT[i][1]));
  return trZH(s); /* 未譯嘅顯示書面語 */
}
function trStr(s) { return SET.lang === 'zh' ? trZH(s) : SET.lang === 'en' ? trEN(s) : s; }
function trText(n) {
  var o = I18N.orig.get(n);
  if (o == null) { o = n.nodeValue; I18N.orig.set(n, o); }
  var want = trStr(o);
  if (n.nodeValue !== want) n.nodeValue = want;
}
function trAttrs(e) {
  ['title', 'placeholder', 'aria-label'].forEach(function (a) {
    if (!e.hasAttribute || !e.hasAttribute(a)) return;
    var m = I18N.oattr.get(e) || {}; if (m[a] == null) { m[a] = e.getAttribute(a); I18N.oattr.set(e, m); }
    var w = trStr(m[a]); if (e.getAttribute(a) !== w) e.setAttribute(a, w);
  });
}
function trTree(root) {
  if (!root) return;
  if (root.nodeType === 3) { trText(root); return; }
  if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE' || root.tagName === 'CANVAS') return;
  trAttrs(root);
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
  while ((n = w.nextNode())) { if (n.nodeType === 3) { var p = n.parentNode; if (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE')) continue; trText(n); } else trAttrs(n); }
}
function i18nApply() {
  document.documentElement.lang = SET.lang === 'en' ? 'en' : 'zh-HK';
  I18N.busy = true; trTree(document.body); if (I18N.obs) I18N.obs.takeRecords(); I18N.busy = false;
  if (!I18N.obs && window.MutationObserver) {
    I18N.obs = new MutationObserver(function (ms) {
      if (I18N.busy) return; I18N.busy = true;
      try {
        ms.forEach(function (m) {
          if (m.type === 'childList') m.addedNodes.forEach(function (n) { trTree(n); });
          else if (m.type === 'characterData') { I18N.orig.delete(m.target); trText(m.target); }
          else if (m.type === 'attributes') { var mm = I18N.oattr.get(m.target); if (mm) delete mm[m.attributeName]; trAttrs(m.target); }
        });
      } finally { I18N.obs.takeRecords(); I18N.busy = false; } /* 丟咗自己改動觸發嘅紀錄 */
    });
    I18N.obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
  }
}
