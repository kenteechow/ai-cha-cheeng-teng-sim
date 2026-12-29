/* p_events.js — 事件（每個最少三個版本、有冷卻）、經營策略自動照做、限期任務（寫字樓到會試單）、
   月結、目標、每週挑戰、里程碑、年結。事件同日誌唔寫具體 AI 牌子名。 */
function pickV(arr, seed) { return arr[Math.floor(makeRng(seed)() * arr.length)]; }
var STRAT_KEYS = {
  qrComplain: { name: '長者投訴要掃碼', opts: ['長者照人手落單', '堅持掃碼', '教佢哋用'] },
  cnyFee: { name: '農曆新年加一', opts: ['收 10%', '收 15%', '唔收'] },
  raiseAsk: { name: '員工要求加人工', opts: ['加 $1,000', '唔加', '加 $500 同調更'] },
  badReview: { name: '網上負評', opts: ['誠懇回覆', '唔理', '送優惠券'] },
  greyMeat: { name: '平價來歷不明凍肉', opts: ['拒絕', '試少少', '轉用'] }
};
var EVENTS = [
  { id: 'twoDish', cd: 999, w: 0, title: '兩餸飯開張',
    when: function (s) { return s.twoDish && !G.ev.fired.twoDish; },
    vars: ['對面街嗰間吉舖開咗兩餸飯，$35 起，午市排到出街口。', '兩餸飯「執十間開十六間」，今次開到你對面，門口派緊 $5 優惠券。', '你啲熟客師傅收工嗰陣，捧住一盒兩餸飯經過你門口。'],
    ai: '有「熟客會員」L2 會早一至三週見到邊啲熟客開始少咗嚟；L3 可以自動送優惠留人。',
    choices: [
      { label: '推 $38 午市快餐', pro: '保住上班族同工人', con: '午市平均消費跌 4%', fn: function (s) { s.shop.price.lu *= 0.96; return '午市平均消費 −4%，上班族同工人冇咁易走'; } },
      { label: '熟客優惠（每月 $3,000 預算）', pro: '長者同熟客留低', con: '每月多 $3,000', fn: function (s) { s.loyalty = true; s.shop.misc += 3000; return '熟客流失減慢，每月雜項 +$3,000'; } },
      { label: '唔理佢', pro: '唔使使錢', con: '午市過路客會少', fn: function () { return '冇改動'; } }
    ] },
  { id: 'crowd', cd: 12, w: 0, title: '遊客爆場，街坊話冇位',
    when: function (s) { return (s.tourShare || 0) > 0.1 && !s.crowdFix; },
    vars: ['小紅書有帖話你間舖「必食」，朝早已經有遊客排隊；陳伯話佢坐咗廿年嘅位俾人坐咗。', '門口排咗十幾個拖喼嘅遊客，幾個熟客師傅望一望就去咗隔籬。', '遊客多咗，營業額升咗，但華姐話：「啲街坊投訴成日要搭枱，又要等。」'],
    ai: '「服務升級」L2 取號叫位：遊客取號之後去行吓，門口唔使排長龍，街坊冇咁反感。',
    choices: [
      { label: '早餐留卡位畀熟客', pro: '長者同工人冇咁易走', con: '遊客少約一成', fn: function (s) { s.crowdFix = 'reserve'; return '朝早留位畀熟客：街坊嫌迫嘅影響減七成，遊客 −10%'; } },
      { label: '推遊客招牌套餐', pro: '遊客每位多使 6%', con: '街坊照樣嫌迫', fn: function (s) { s.crowdFix = 'set'; return '遊客套餐：遊客每位消費 +6%'; } },
      { label: '照舊咁做', pro: '唔使改嘢', con: '熟客會慢慢流失', fn: function (s) { s.crowdFix = 'none'; return '冇改動'; } }
    ] },
  { id: 'rent', cd: 999, w: 0, title: '業主話續約要加租',
    when: function (s) { return s.week >= 26 && !G.ev.fired.rent; },
    vars: ['業主寄信：舖約下個月到期，續約月租加 12%。', '經紀打嚟：「隔籬條街啲舖都加緊，業主要加 12%。」', '業主親身嚟飲奶茶，順便講續約要加 12%。'],
    ai: 'AI 幫唔到你講價；但「帳目」L2 可以即刻出埋過去一年嘅數，睇加租之後仲賺唔賺。',
    choices: [
      { label: '照簽', pro: '穩陣', con: '月租 +12%', fn: function (s) { s.shop.rent = Math.round(s.shop.rent * 1.12); return '月租變 ' + $m(s.shop.rent); } },
      { label: '講價', pro: '有機會只加 5%', con: '一半機會講唔掂要加 12%，仲傷感情', fn: function (s) { var ok = RS(s.seed, s.week * 3) < 0.5; s.shop.rent = Math.round(s.shop.rent * (ok ? 1.05 : 1.12)); return ok ? '講到加 5%：月租 ' + $m(s.shop.rent) : '講唔掂，照加 12%：月租 ' + $m(s.shop.rent); } },
      { label: '簽長約鎖價（三年加 8%）', pro: '三年唔使再驚', con: '要俾兩個月按金 ' + '（現金）', fn: function (s) { s.shop.rent = Math.round(s.shop.rent * 1.08); oneOff(s, -s.shop.rent * 2, '續約按金', 'rent'); return '月租 ' + $m(s.shop.rent) + '，交咗兩個月按金'; } }
    ] },
  { id: 'qrComplain', cd: 10, w: 2, strat: 'qrComplain', title: '長者投訴要掃碼',
    when: function (s) { return lvOf(s, 'ord') >= 2 && s.qr !== 'manual'; },
    vars: ['陳伯：「我唔識用手機㗎，你哋係咪唔想做我生意？」', '幾位街坊阿婆喺門口講：「以前叫一聲就得，而家要掃碼。」', '有長者企喺 QR 牌前面十分鐘，最後走咗。'],
    ai: 'L3 語音落單：長者講一句，AI 寫單再讀返確認，唔使掃碼。',
    choices: [
      { label: '長者照人手落單', pro: '保住長者熟客', con: '樓面慳唔到咁多時間', fn: function (s) { s.qr = 'mixed'; return '後生客掃碼、長者照人手'; } },
      { label: '堅持全部掃碼', pro: '樓面最慳時間', con: '長者熟客會走、口碑跌', fn: function (s) { s.qr = 'forced'; s.rep = Math.max(0, s.rep - 3); return '強制掃碼；口碑 −3'; } },
      { label: '教佢哋用', pro: '慢慢習慣', con: '老闆本週要多做 3 個鐘', fn: function (s) { s.qr = 'mixed'; s.rep = Math.min(100, s.rep + 1); return '老闆教咗幾位長者；口碑 +1'; } }
    ] },
  { id: 'cnyFee', cd: 40, w: 0, strat: 'cnyFee', title: '農曆新年收唔收加一？',
    when: function (s) { var iso = isoOf(s.day + 7); var y = +iso.slice(0, 4), c = CNY_DAY[y]; if (!c) return false; var d = daysBetweenIso(isoOf(s.day), c); return d >= 0 && d < 14; },
    vars: ['年初一至三，好多茶記都會收加一。你點做？', '伙記問：「今年新年收唔收加一？上年有客投訴。」', '連鎖茶記公布新年收 15% 服務費。你點做？'],
    ai: '「時段定價」可以預先睇吓上年新年客量，估加幾多會走幾多客。',
    choices: [
      { label: '收 10%', pro: '幫補新年人工', con: '少少客嫌貴', fn: function (s) { s.cnySur = 0.1; return '年初一至三收 10%'; } },
      { label: '收 15%', pro: '收入多啲', con: '負評機會高', fn: function (s) { s.cnySur = 0.15; s.rep = Math.max(0, s.rep - 1); return '年初一至三收 15%；口碑 −1'; } },
      { label: '唔收', pro: '街坊開心', con: '新年人工照俾', fn: function (s) { s.cnySur = 0; s.rep = Math.min(100, s.rep + 1); return '唔收加一；口碑 +1'; } }
    ] },
  { id: 'greyMeat', cd: 16, w: 1.2, strat: 'greyMeat', title: '有人推銷平價凍肉',
    when: function (s) { return s.supplier !== 'grey'; },
    vars: ['有個生面口嘅人話有「平過批發三成」嘅凍豬扒，冇單據。', '凍肉車司機私下問你要唔要「冇牌嘅貨」，平好多。', '網上群組有人放售凍肉，話「茶記都用緊」。'],
    ai: '「入貨格價」L2 會標出價錢唔合理嘅貨；AI 判斷唔到貨源正唔正，要人睇單據。',
    choices: [
      { label: '拒絕', pro: '安全', con: '冇平貨', fn: function () { return '拒絕咗'; } },
      { label: '試少少', pro: '睇吓質素', con: '一次性慳 $800，但有少少風險', fn: function (s) { oneOff(s, 800, '試用平價凍肉', 'food'); if (RS(s.seed, s.week * 5) < 0.12) { addDemerit(s, 5, '來歷不明凍肉'); return '慳咗 $800，但被食環署發現，記 5 分'; } return '慳咗 $800'; } },
      { label: '轉用', pro: '食材成本 −15%', con: '每週約 1% 機會被揭發：記 10 分、口碑大跌', fn: function (s) { s.supplier = 'grey'; return '轉咗用平價貨'; } }
    ] },
  { id: 'platHike', cd: 26, w: 1, title: '外賣平台加佣',
    when: function (s) { return s.platOn && (s.platFee || PLAT_FEE) < 0.32; },
    vars: ['平台寄新合約：送餐抽佣加 2 個百分點。', '平台銷售打嚟：「自取同送餐統一收三成。」', '平台話要你加入「優先推薦」，否則排名會跌。'],
    ai: '「自家外賣」L2：AI 接 WhatsApp 單，唔使抽佣，但要宣傳先有單。',
    choices: [
      { label: '接受', pro: '保住平台單', con: '每單多俾 2%', fn: function (s) { s.platFee = (s.platFee || PLAT_FEE) + 0.02; return '平台抽佣變 ' + Math.round(s.platFee * 100) + '%'; } },
      { label: '退出平台', pro: '唔使俾佣', con: '外賣單會少好多（部分轉自家）', fn: function (s) { s.platOn = false; return '退出咗平台'; } },
      { label: '外賣加價 5%', pro: '轉嫁成本', con: '外賣客會少啲', fn: function (s) { s.platFee = (s.platFee || PLAT_FEE) + 0.02; s.take.plat *= 0.93; return '平台抽佣 +2%，外賣單 −7%'; } }
    ] },
  { id: 'aiHike', cd: 26, w: 1, title: 'AI 供應商加價',
    when: function (s) { return DEPTS.some(function (d) { return lvOf(s, d.id) >= 2; }) && !(s.aiFeeMult > 1.15); },
    vars: ['你用緊嘅 AI 模型服務通知：下月起按用量收費，估計貴兩成。', 'AI 供應商話免費試用期完咗，月費加兩成。', '供應商更新咗模型，新版貴兩成，舊版下季停用。'],
    ai: '供應商改價係 AI 嘅真實風險：可以降級、轉供應商，或者接受。',
    choices: [
      { label: '接受', pro: '唔使搞', con: 'AI 月費 +20%', fn: function (s) { s.aiFeeMult = (s.aiFeeMult || 1) * 1.2; return 'AI 月費 +20%'; } },
      { label: '轉另一間', pro: '價錢唔變', con: '要重新設定 $3,000，落單 AI 停一週', fn: function (s) { oneOff(s, -3000, '轉 AI 供應商', 'ai'); s.aiOutage = s.aiOutage || {}; s.aiOutage.ord = 1; return '轉咗；落單 AI 停一週'; } },
      { label: '去 AI 面板降級', pro: '揀邊樣唔要', con: '效果幾週內退返', fn: function (s) { s.aiFeeMult = (s.aiFeeMult || 1) * 1.2; setTimeout(function () { openPanel('ai', 'over'); }, 50); return '已打開 AI 面板'; } }
    ] },
  { id: 'aiDown', cd: 12, w: 1, title: 'AI 系統停機',
    when: function (s) { return lvOf(s, 'ord') >= 2 || lvOf(s, 'own') >= 2; },
    vars: ['午市前 QR 落單系統停咗，客人掃完碼冇反應。', '你用緊嘅 AI 模型服務今日維修，WhatsApp 外賣冇人覆。', '網絡斷咗，落單平板全部離線。'],
    ai: '停機時要有後備：紙單、人手覆訊息。',
    choices: [
      { label: '即刻轉返紙單', pro: '照做到生意', con: '樓面好忙', fn: function (s) { s.aiOutage = s.aiOutage || {}; s.aiOutage.ord = 1; return '本週落單照人手'; } },
      { label: '叫伙記幫手覆訊息', pro: '外賣唔會漏', con: '收銀被打斷', fn: function (s) { s.aiOutage = s.aiOutage || {}; s.aiOutage.own = 1; return '本週自家外賣照人手覆'; } },
      { label: '暫停外賣', pro: '專心堂食', con: '少咗外賣收入', fn: function (s) { s.aiOutage = s.aiOutage || {}; s.aiOutage.own = 1; s.take.own *= 0.9; return '暫停咗；有啲外賣客唔再叫'; } }
    ] },
  { id: 'badReview', cd: 8, w: 1.4, strat: 'badReview', title: '網上負評',
    when: function (s) { return s.rep < 70; },
    vars: ['有人留言：「等咗 25 分鐘先有得食，伙記黑口黑面。」', '一星評價：「奶茶淡過水，以前唔係咁。」', '食評網：「落錯單仲要我俾錢。」'],
    ai: '「電話同訊息」L2 會出回覆草稿；人要批先出，唔好俾 AI 自動同客嗌交。',
    choices: [
      { label: '誠懇回覆', pro: '口碑 +1', con: '老闆要花時間', fn: function (s) { s.rep = Math.min(100, s.rep + (lvOf(s, 'msg') >= 2 ? 2 : 1)); return lvOf(s, 'msg') >= 2 ? 'AI 出咗草稿，老闆改咗兩句；口碑 +2' : '老闆自己寫咗回覆；口碑 +1'; } },
      { label: '唔理', pro: '唔使花時間', con: '口碑 −2', fn: function (s) { s.rep = Math.max(0, s.rep - 2); return '口碑 −2'; } },
      { label: '送優惠券', pro: '口碑 +2', con: '$500', fn: function (s) { oneOff(s, -500, '負評優惠券', 'misc'); s.rep = Math.min(100, s.rep + 2); return '口碑 +2'; } }
    ] },
  { id: 'raiseAsk', cd: 10, w: 1.4, strat: 'raiseAsk', title: '員工要求加人工',
    when: function (s) { return s.staff.some(function (p) { return p.role !== 'owner' && p.morale < 55 && !p.quit; }); },
    vars: ['{n}：「隔籬茶記請人開多兩千，你可唔可以加啲？」', '{n}：「最近成日加班，我想加人工。」', '{n} 收工之後同你講：「我屋企要用錢。」'],
    ai: '「排更」L3 會預警邊個士氣低、加班多，早啲處理。',
    who: function (s) { var a = s.staff.filter(function (p) { return p.role !== 'owner' && !p.quit; }).sort(function (x, y) { return x.morale - y.morale; }); return a[0]; },
    choices: [
      { label: '加 $1,000', pro: '士氣大升', con: '每月人工 +$1,000', fn: function (s, p) { if (p.wage) p.wage += 1000; else p.hourly += 5; p.boost = 18; p.raise = true; return p.name + ' 加咗人工，士氣回升'; } },
      { label: '唔加', pro: '唔使加錢', con: '佢可能會走', fn: function (s, p) { p.morale = Math.max(0, p.morale - 10); return p.name + ' 好失望（士氣 −10）'; } },
      { label: '加 $500 同調更', pro: '折衷', con: '每月 +$500', fn: function (s, p) { if (p.wage) p.wage += 500; else p.hourly += 3; p.boost = 10; return p.name + ' 接受咗'; } }
    ] },
  { id: 'masterSick', cd: 20, w: 1.5, title: '老師傅病咗',
    when: function (s) { return s.staff.some(function (p) { return p.master; }); },
    vars: ['祥哥腰痛，要休息一星期。', '祥哥發燒，醫生紙放一週病假。', '祥哥要陪老婆做手術，請一星期假。'],
    ai: '「新人培訓」L2：AI 問答助手教其他水吧跟祥哥嘅撞茶比例，但味道唔會一樣。',
    choices: [
      { label: '其他人頂住', pro: '唔使額外錢', con: '奶茶冇咁好飲，體驗跌', fn: function (s) { s.staff.forEach(function (p) { if (p.master) p.skill = Math.max(1.0, p.skill - 0.15); }); s.masterHeal = s.week + 2; return '本週奶茶質素跌'; } },
      { label: '請散工水吧（$3,500）', pro: '人手夠', con: '$3,500', fn: function (s) { oneOff(s, -3500, '散工水吧', 'wage'); return '請咗散工'; } },
      { label: '用 AI 培訓助手教阿 Lok', pro: '長遠有人接班', con: '要先部署「新人培訓」', fn: function (s) { if (lvOf(s, 'train') < 2) { openPanel('ai', 'cut'); return '未部署新人培訓，已打開 AI 面板'; } s.staff.forEach(function (p) { if (!p.master && p.role === 'bar') p.skill = Math.min(1.2, p.skill + 0.08); }); return '阿 Lok 跟住 SOP 練，手勢好咗'; } }
    ] },
  { id: 'rivalCut', cd: 20, w: 1, title: '連鎖冰室減價',
    when: function (s) { return s.week > 4; },
    vars: ['對面「好快趣冰室」推早餐 $28。', '連鎖冰室開咗手機 App，第一單半價。', '連鎖冰室挖角：問你個廚師有冇興趣過去。'],
    ai: '「時段定價」L2 會建議淡時優惠，唔使全日減價。',
    choices: [
      { label: '跟減早餐 $3', pro: '保住早餐客', con: '早餐平均消費跌', fn: function (s) { s.shop.price.bf -= 3; return '早餐平均消費 −$3'; } },
      { label: '唔跟', pro: '保住毛利', con: '過路客少啲', fn: function (s) { for (var k in s.walk) s.walk[k] *= 0.97; return '過路客 −3%'; } },
      { label: '主打熟客「老樣」', pro: '熟客唔走', con: '樓面要記住', fn: function (s) { s.rep = Math.min(100, s.rep + 1); return '口碑 +1'; } }
    ] },
  { id: 'corpTrial', cd: 999, w: 0, title: '寫字樓想試訂早餐',
    when: function (s) { return s.week >= 5 && !G.ev.fired.corpTrial && s.op !== 'A'; },
    vars: ['附近寫字樓 HR 打嚟：下星期三 08:00 要 40 份早餐，$2,800。', '隔籬大廈管理處問你下星期三可唔可以送 40 份早餐去開會。', '一間保險公司想試你嘅早餐：40 份，下星期三朝早 8 點。'],
    ai: '「寫字樓到會」L2：AI 報價、確認單、排早餐產能；L3 會幫你搵附近公司轉定期。',
    choices: [
      { label: '接', pro: '$2,800，做得好有機會轉定期', con: '要預先入貨，早餐廚房會好忙', fn: function (s) { startTask(s); return '接咗：見左上角限期任務'; } },
      { label: '唔接', pro: '唔使搏', con: '少咗一個機會', fn: function () { return '推咗'; } }
    ] },
  /* ── 員工關係 ── */
  { id: 'feud', cd: 6, w: 0, title: '伙記嗌交',
    when: function (s) { return G.wk && G.wk.notes.some(function (n) { return /^不和:/.test(n); }); },
    who: function (s) { var n = G.wk.notes.filter(function (x) { return /^不和:/.test(x); })[0].split(':'); var A = s.staff.filter(function (p) { return p.name === n[1]; })[0]; if (A) A._feudWith = n[2]; return A; },
    vars: ['{n} 同 {m} 喺午市頂頸，客人都聽到，有阿伯搖頭。', '{n} 同 {m} 爭住用同一個位，打爛咗兩隻碟。', '{n} 收工嗰陣同你講：「同 {m} 同更我真係做唔落去。」'],
    ai: 'AI「排更」L2 會提你邊兩個唔夾嘅人同更；L3 自動錯開，但點樣處理人與人之間嘅事，要老闆自己嚟。',
    choices: [
      { label: '分開兩個人嘅更', pro: '唔使再撞口撞面', con: '可能某啲時段少人', fn: function (s, who) { var B = s.staff.filter(function (p) { return p.name === who._feudWith; })[0]; if (!B) return '冇改'; splitShifts(s, who, B); return who.name + ' 同 ' + B.name + ' 錯開咗更（下星期生效）'; } },
      { label: '請佢哋飲茶講和', pro: '有機會唔再唔夾', con: '老闆用三個鐘、要 $300', fn: function (s, who) { oneOff(s, -300, '請伙記飲茶', 'misc'); var B = s.staff.filter(function (p) { return p.name === who._feudWith; })[0], ok = RS(s.seed, s.week * 23) < 0.5; if (ok && B) { s.rel = s.rel.filter(function (x) { return !(x.t === 'feud' && ((x.a === who.id && x.b === B.id) || (x.a === B.id && x.b === who.id))); }); return '講掂咗，兩個唔再唔夾'; } who.morale = Math.min(100, who.morale + 3); return '傾咗，暫時冇事，但未解決'; } },
      { label: '由得佢哋', pro: '唔使理', con: '士氣再跌，客會見到', fn: function (s, who) { s.rep = Math.max(0, s.rep - 1); who.morale = Math.max(0, who.morale - 5); return '口碑 −1，' + who.name + ' 士氣 −5'; } }
    ] },
  /* ── AI 嘅後果（部署咗先會出） ── */
  { id: 'aiLearn', cd: 20, w: 2, title: '新系統唔識用',
    when: function (s) { var n = s.aiNew; return n && s.week >= n.week && s.week <= n.week + 3 && s.staff.some(function (p) { return p.trait && /唔識電腦|怕 AI|想退休/.test(p.trait.join('')) && (AI_HIT[n.id] || []).indexOf(p.role) >= 0; }); },
    who: function (s) { var n = s.aiNew; return s.staff.filter(function (p) { return p.trait && /唔識電腦|怕 AI|想退休/.test(p.trait.join('')) && (AI_HIT[n.id] || []).indexOf(p.role) >= 0; })[0]; },
    vars: ['{n} 撳錯咗新系統三次，最後拎返張紙寫單。', '{n} 話：「呢部嘢啲字咁細，我睇唔到。」', '午市太忙，{n} 索性唔用新系統，單又入唔到廚房。'],
    ai: 'AI 唔係裝咗就得：要有人教、要有人肯用。磨合期內效果本身已經得一半。',
    choices: [
      { label: '安排半日培訓', pro: '佢學識，士氣 +5', con: '$1,500，半日少個人', fn: function (s, who) { oneOff(s, -1500, '新系統培訓', 'ai'); who.morale = Math.min(100, who.morale + 5); return who.name + ' 學識咗'; } },
      { label: '叫後生伙記教佢', pro: '唔使錢', con: '兩個人都慢咗一週', fn: function (s, who) { who.stressUntil = s.week + 1; return '一週內效率低啲'; } },
      { label: '由佢自己摸', pro: '唔使安排', con: '磨合期長兩週，佢士氣跌', fn: function (s, who) { var a = s.ai[s.aiNew.id]; if (a) a.since += 2; who.morale = Math.max(0, who.morale - 6); return '磨合期長咗兩週'; } }
    ] },
  { id: 'aiJob', cd: 26, w: 1.5, title: '伙記問：「AI 係咪要炒我？」',
    when: function (s) { return ['ord', 'kds', 'svc', 'msg'].some(function (id) { return lvOf(s, id) >= 2; }) && s.staff.some(function (p) { return p.trait && p.trait.indexOf('怕 AI') >= 0; }); },
    who: function (s) { return s.staff.filter(function (p) { return p.trait && p.trait.indexOf('怕 AI') >= 0; })[0]; },
    vars: ['{n} 食飯時問你：「部機做咗我啲嘢，係咪遲早唔使我？」', '{n} 聽人講隔籬舖用咗 AI 之後炒咗兩個樓面，好擔心。', '{n} 開始周圍問人請唔請人。'],
    ai: 'AI 慳出嚟嘅鐘，可以用嚟做 AI 做唔到嘅嘢：同熟客傾偈、照顧長者、出品。點講要老闆決定。',
    choices: [
      { label: '承諾唔會裁員', pro: '佢安心，士氣 +12', con: '之後辭人口碑會跌', fn: function (s, who) { who.morale = Math.min(100, who.morale + 12); s.noFirePromise = true; return '承諾咗；之後辭退會失信'; } },
      { label: '幫佢轉做新崗位', pro: '學新嘢，士氣 +6', con: '培訓費 $2,000', fn: function (s, who) { oneOff(s, -2000, who.name + ' 轉崗培訓', 'wage'); who.morale = Math.min(100, who.morale + 6); who.trait = who.trait.map(function (t) { return t === '怕 AI' ? '肯學' : t; }); return who.name + ' 開始學新嘢'; } },
      { label: '坦白講會減鐘', pro: '講清楚，唔騙人', con: '佢士氣跌，可能辭職', fn: function (s, who) { who.morale = Math.max(0, who.morale - 12); return who.name + ' 士氣 −12'; } }
    ] },
  { id: 'aiWrong', cd: 10, w: 1.5, title: '客投訴 AI 落錯單',
    when: function (s) { return lvOf(s, 'ord') >= 2 && !s.review.ord; },
    vars: ['陳伯叫「凍檸茶少甜」，AI 寫咗「凍檸樂」，佢好嬲。', '一枱四個人，AI 將「走蔥」漏咗兩碟。', '客人用 WhatsApp 寫「同上次一樣」，AI 估錯咗。'],
    ai: '開返人工覆核（樓面望一眼張單）可以減少七成出錯，但每張單慢少少。',
    choices: [
      { label: '開返人工覆核', pro: '出錯少七成', con: '每張單慢 0.15 分鐘', fn: function (s) { s.review.ord = true; return '落單 AI 開咗人工覆核'; } },
      { label: '送杯飲品道歉', pro: '客人氣消', con: '$300，問題仍在', fn: function (s) { oneOff(s, -300, '道歉送飲品', 'misc'); return '客人收貨'; } },
      { label: '當係小事', pro: '唔使改', con: '口碑 −3', fn: function (s) { s.rep = Math.max(0, s.rep - 3); return '口碑 −3'; } }
    ] },
  { id: 'aiPrivacy', cd: 26, w: 1, title: '熟客問：「點解你有我電話？」',
    when: function (s) { return lvOf(s, 'crm') >= 2; },
    vars: ['李太收到生日優惠 WhatsApp，問你點解有佢資料。', '有熟客喺 Facebook 群組問：「呢間茶記點解會知我幾耐冇嚟？」', '一個後生客要求刪除佢嘅會員紀錄。'],
    ai: '熟客會員要客人清楚同意；私隱同信任係 AI 做唔到嘅嘢。',
    choices: [
      { label: '補收同意書', pro: '合規，客人放心', con: '新客變熟客少三成', fn: function (s) { s.crmConsent = true; return '之後要客人同意先登記'; } },
      { label: '停自動優惠', pro: '冇人覺得被監視', con: '救熟客效果細咗', fn: function (s) { if (lvOf(s, 'crm') >= 3) deployAI(s, 'crm', 2); return '熟客會員降到 L2'; } },
      { label: '解釋就算', pro: '唔使改', con: '口碑 −2', fn: function (s) { s.rep = Math.max(0, s.rep - 2); return '口碑 −2'; } }
    ] },
  { id: 'aiOverstock', cd: 16, w: 1, title: 'AI 落多咗貨',
    when: function (s) { return lvOf(s, 'stock') >= 3 && !s.review.stock; },
    vars: ['AI 見天氣預報話天涼，落咗雙倍叉燒，結果冇人食。', '批發商照 AI 張單送咗三箱檸檬，雪櫃擺唔落。', 'AI 預咗長週末多客，點知落雨，倒咗好多貨。'],
    ai: '自動落單慳時間，但大單一定要有人批。',
    choices: [
      { label: '大單要人批', pro: '以後唔會再咁', con: '老闆每週多一個鐘', fn: function (s) { oneOff(s, -2500, 'AI 落多咗貨（損耗）', 'food'); s.review.stock = true; return '損耗 $2,500；開咗人工批核'; } },
      { label: '叫供應商退貨', pro: '少蝕啲', con: '傷關係，下次貴少少', fn: function (s) { oneOff(s, -1000, 'AI 落多咗貨（退貨手續）', 'food'); return '退咗一半'; } },
      { label: '接受', pro: '唔使搞', con: '損耗 $2,500', fn: function (s) { oneOff(s, -2500, 'AI 落多咗貨（損耗）', 'food'); return '損耗 $2,500'; } }
    ] },
  { id: 'aiUpsell', cd: 12, w: 1, title: '客嫌推銷煩',
    when: function (s) { return lvOf(s, 'svc') >= 3; },
    vars: ['有阿婆話：「我淨係飲杯奶茶，點解成日問我加唔加嘢？」', '網上有人寫：「呢間茶記好似快餐店咁，問三次加唔加蛋。」', '熟客師傅話：「你哋而家好似賣保險。」'],
    ai: 'AI 推介加配要有分寸：每張單最多推一次、長者同熟客唔推。',
    choices: [
      { label: '開人工把關', pro: '只推啱嘅客', con: '樓面要多睇一眼', fn: function (s) { s.review.svc = true; return '推介加配要樓面決定先推'; } },
      { label: '只推新客', pro: '熟客唔煩', con: '加配收入少啲', fn: function (s) { s.review.svc = true; return '只推新客'; } },
      { label: '照推', pro: '每位消費高啲', con: '口碑 −2', fn: function (s) { s.rep = Math.max(0, s.rep - 2); s.review.svc = false; return '口碑 −2'; } }
    ] },
  { id: 'aiPost', cd: 16, w: 1, title: 'AI 出帖寫錯價',
    when: function (s) { return lvOf(s, 'soc') >= 2 && !s.review.soc; },
    vars: ['AI 出咗張餐牌圖，下午茶寫咗 $18（應該係 $38）。', 'AI 文案寫「全日買一送一」，你從來冇講過。', 'AI 用咗隔籬舖嘅相做宣傳圖。'],
    ai: '社交媒體 AI 出圖快，但價錢同相片版權一定要老闆睇過先出。',
    choices: [
      { label: '照價賣一日', pro: '守信用，口碑 +1', con: '蝕約 $1,800', fn: function (s) { oneOff(s, -1800, 'AI 帖文錯價照賣', 'misc'); s.rep = Math.min(100, s.rep + 1); return '蝕 $1,800，口碑 +1'; } },
      { label: '道歉改價', pro: '唔使蝕錢', con: '口碑 −2', fn: function (s) { s.rep = Math.max(0, s.rep - 2); return '口碑 −2'; } },
      { label: '以後要老闆批', pro: '唔會再錯', con: '老闆每週多一個鐘', fn: function (s) { s.review.soc = true; return '社交媒體 AI 開咗人工審核'; } }
    ] }
];
function weeklyDecisions() {
  var s = G.s;
  if (s.masterHeal && s.week >= s.masterHeal) { s.staff.forEach(function (p) { if (p.master) p.skill = 1.35; }); s.masterHeal = 0; }
  if (s.promo) for (var pk in s.promo) if (s.promo[pk] === s.week && PROMO[pk]) logMsg('宣傳', PROMO[pk].name + ' 嘅效果完咗', 'sys');
}
/* 每週揀一個事件，排喺本週某日某時 */
function onWeekStart() {
  /* 改咗擺位：今週開始重新砌舖頭（午夜，冇客） */
  if (G && G.s && W3.ready && W3.laySig && W3.laySig !== JSON.stringify(G.s.shop.layout)) { buildWorld(G.s); if (!G.title) logMsg('策略', '新擺位擺好咗：座位 ' + G.s.shop.seats + ' 個', 'sys'); }
  if (G && G.s && !G.title && typeof rotaGaps === 'function') {
    var gaps = 0, first = null; for (var d = 0; d < 7; d++) { var g = rotaGaps(G.s, d).filter(function (x) { return !x.covered; }); gaps += g.length; if (g.length && !first) first = '星期' + WEEKDAY_ZH[d] + SLOT_NAME[g[0].slot] + AREA_NAME[g[0].area]; }
    if (gaps) logMsg('排班', '今週有 ' + gaps + ' 個時段人手唔夠（例如' + first + '），會走客同加班；去「員工 › 排班」調', 'staff', gaps >= 3 && gaps > (G.lastGaps || 0));
    G.lastGaps = gaps;
  }
  if (!G || G.title && !G.autoEv) { if (G && G.title) G.evAt = null; }
  var s = G.s, cand = EVENTS.filter(function (e) { return (G.ev.cd[e.id] || 0) <= s.week && e.when(s); });
  var must = cand.filter(function (e) { return e.w === 0; });
  var pick = must[0];
  if (!pick && !G.noRandEv && RS(s.seed, s.week * 11) < 0.55 && cand.length) {
    var tot = 0; cand.forEach(function (e) { tot += e.w; }); var r = RS(s.seed, s.week * 13) * tot;
    for (var i = 0; i < cand.length; i++) { r -= cand[i].w; if (r <= 0) { pick = cand[i]; break; } }
  }
  G.evAt = pick ? { id: pick.id, d: Math.floor(RS(s.seed, s.week * 17) * 5), t: (10 + RS(s.seed, s.week * 19) * 7) * 60 } : null;
  if (pick && G.wk.days[G.evAt.d] && !G.wk.days[G.evAt.d].open) G.evAt.d = G.wk.days.findIndex(function (d) { return d.open; });
  if (G.evAt && G.evAt.d < 0) G.evAt = null;
  checkTask();
}
function fireQueuedEvent() {
  var ea = G.evAt; G.evAt = null; if (!ea) return;
  var e = EVENTS.filter(function (x) { return x.id === ea.id; })[0], s = G.s; if (!e) return;
  G.ev.cd[e.id] = s.week + e.cd; G.ev.fired[e.id] = true;
  var who = e.who ? e.who(s) : null;
  var text = pickV(e.vars, s.seed * 7 + s.week).replace(/\{n\}/g, who ? who.name : '').replace(/\{m\}/g, who && who._feudWith ? who._feudWith : '');
  var auto = G.title || G.autoEv;
  var st = e.strat && s.strats && s.strats[e.strat] != null && s.strats[e.strat] !== 'ask' ? +s.strats[e.strat] : null;
  if (auto || st != null || window.NOPOP) {
    var ci = st != null ? st : 0, res = e.choices[ci].fn(s, who);
    logMsg('事件', e.title + '：' + text + ' → ' + e.choices[ci].label + (st != null ? '（經營策略自動照做）' : '') + '。' + res, 'event', st != null);
    return;
  }
  sfx('event');
  showModal({
    title: e.title, noClose: true, noFoot: true, /* 直接撳三個大框揀，唔要底部重複嘅掣 */
    html: '<p class="story">' + h(text) + '</p><div class="chs">' + e.choices.map(function (c, i) { return '<button class="ch" data-act="modalBtn" data-v="' + i + '"><b>' + h(c.label) + '</b><span class="pro">＋ ' + h(c.pro) + '</span><span class="con">− ' + h(c.con) + '</span></button>'; }).join('') + '</div>' +
      '<p class="fine"><b>如果有 AI：</b>' + h(e.ai) + '</p>' + (e.strat ? '<label class="fine"><input type="checkbox" id="evRemember"> 以後都咁做（可以喺「經營策略 › 自動做法」改）</label>' : ''),
    buttons: e.choices.map(function (c, i) { return { label: c.label, primary: i === 0, fn: function () {
      var rem = el('evRemember') && el('evRemember').checked;
      if (rem) { s.strats = s.strats || {}; s.strats[e.strat] = i; }
      var res = c.fn(s, who); logMsg('事件', e.title + ' → ' + c.label + '。' + res, 'event'); toast(c.label + '：' + res);
    } }; })
  });
}
/* ── 限期任務：寫字樓到會試單 ── */
function startTask(s) {
  var due = s.day + 2; /* 下星期三：s.day 係下一週星期一 */
  G.task = { name: '寫字樓早餐 40 份', due: due, qty: 40, pay: 2800, stage: 0, bought: false, where: '批發商（今晚落單，聽朝送到）', cost: 950 };
  G.newFeat.task = true;
}
function checkTask() {
  var T = G.task; if (!T || T.done) return;
  var w = G.wk.days.findIndex(function (d) { return d.day === T.due; });
  if (w >= 0) {
    var rec = G.wk.days[w], u = rec.slot.bf ? rec.slot.bf.u : 2;
    T.result = !T.bought ? 'nostock' : u < 1.15 ? 'ok' : 'late';
  }
}
function taskHTML() {
  var T = G.task; if (!T || T.done) return '';
  var days = T.due - (G.wk.days[G.d] ? G.wk.days[G.d].day : G.s.day);
  var p = (T.bought ? 0.5 : 0.1) + (days <= 0 ? 0.4 : 0);
  return '<b>限期任務：' + h(T.name) + '</b><div class="mbar"><b class="' + (days <= 1 ? 'y' : 'g') + '" style="width:' + Math.round(p * 100) + '%"></b></div>' +
    '<div class="tsk"><span class="' + (T.bought ? 'ok' : '') + '">1. 入貨（' + h(T.where) + '，' + $m(T.cost) + '）</span><span>2. 當日 07:00–08:00 早餐廚房做 40 份</span><span>3. 08:00 交貨，收 ' + $m(T.pay) + '</span></div>' +
    '<div class="row"><span class="fine">仲有 ' + Math.max(0, days) + ' 日（' + h(isoOf(T.due)) + ' 08:00）</span>' + (T.bought ? '<span class="fine">已落單</span>' : '<button class="mini" data-act="taskBuy">一撳落單 ' + $m(T.cost) + '</button>') + '</div>';
}
ACT.taskBuy = function () { var T = G.task; if (!T || T.bought) return; if (G.s.cash < T.cost) { toast('現金唔夠'); return; } oneOff(G.s, -T.cost, '到會食材', 'food'); T.bought = true; logMsg('任務', '到會食材已落單：' + T.where, 'event'); sfx('cash'); };
function renderTask() {
  var d = el('deadline'); if (!d) return;
  var T = G && G.task; if (!T || T.done || G.view === 'ctl') { d.hidden = true; return; }
  d.hidden = false; setHTML(d, taskHTML());
  var cur = G.wk.days[G.d]; if (cur && cur.day === T.due && G.t >= 8 * 60 && !T.done) finishTask();
  if (cur && cur.day > T.due && !T.done) finishTask();
}
function finishTask() {
  var T = G.task, s = G.s; T.done = true; checkTask();
  var r = T.result || (T.bought ? 'ok' : 'nostock');
  if (r === 'ok') { oneOff(s, T.pay, '寫字樓到會收入', 'rev'); s.rep = Math.min(100, s.rep + 1); if (RS(s.seed, s.week * 23) < 0.6) { s.corpBonus = true; s.ai.corp = s.ai.corp.lv ? s.ai.corp : { lv: 1, prev: 0, since: s.week }; } logMsg('任務', '到會準時交貨，收 ' + $m(T.pay) + (s.corpBonus ? '；對方想轉每週定期訂（已開「寫字樓到會」L1）' : ''), 'event', true); }
  else if (r === 'late') { oneOff(s, T.pay * 0.5, '到會收入（遲咗，打折）', 'rev'); s.rep = Math.max(0, s.rep - 1); logMsg('任務', '早餐太忙，到會遲咗 30 分鐘：對方只俾一半', 'event', true); }
  else { s.rep = Math.max(0, s.rep - 2); logMsg('任務', '冇入貨，做唔到到會：對方好唔滿意（口碑 −2）', 'event', true); }
}
/* ── 收工、月結、目標、挑戰、里程碑 ── */
function onDayClose(rec, p) { } /* v0.8.3：收工唔再彈日結紙（改為每個鐘彈結賬總額，見 hourTill） */
function onWeekEnd(r) {
  if (G.title) return;
  var ch = G.chal;
  if (ch && ch.week === r.week) {
    var cdef = CHAL[ch.ci != null ? ch.ci : CHAL.findIndex(function (c) { return ch.text.indexOf(c.text.split('{t}')[0]) === 0; })];
    var v = cdef ? cdef.get(r) : 0, ok = ch.dir > 0 ? v >= ch.target : v <= ch.target;
    logMsg('挑戰', ch.text + '：' + (ok ? '做到！員工士氣 +3' : '差少少'), 'week', ok);
    if (ok) { G.s.staff.forEach(function (p) { p.morale = Math.min(100, p.morale + 3); }); G.xp = (G.xp || 0) + 1; }
  }
  regsWeek(G.s, r); /* 有名有姓嘅熟客 */
  G.advice = { week: r.week, list: weeklyAdvice(G.s, r).map(function (x) { return { k: x.k, slot: x.slot, area: x.area, n: x.n, text: x.text, hint: x.hint, go: x.go, btn: x.btn }; }) }; /* 每週顧問 */
  if (G.advice.list[0]) logMsg('顧問', G.advice.list[0].text + '。' + G.advice.list[0].hint, 'week');
  var wb = weekBase(r, true); /* 每週保本結算 */
  if (wb) logMsg('保本', wb.profit >= 0 ? '本週過咗，營業額 $' + Math.round(wb.rev).toLocaleString() + '，扣舖租、水電、人工、食材之後，老闆利潤 $' + Math.round(wb.profit).toLocaleString() : '本週未過，營業額 $' + Math.round(wb.rev).toLocaleString() + '，仲差 $' + Math.round(wb.need - wb.rev).toLocaleString() + '，老闆要貼 $' + Math.round(-wb.profit).toLocaleString(), 'week', wb.profit >= 0);
  newChallenge(r);
  milestones(r);
  goalCheck();
}
var CHAL = [
  { text: '本週走客率低過 {t}%', dir: -1, get: function (r) { return r.lost / r.demand * 100; }, mk: function (v) { return Math.max(2, Math.round(v * 0.92)); } },
  { text: '本週體驗分 {t} 分或以上', dir: 1, get: function (r) { return r.exp; }, mk: function (v) { return Math.round(v + 1); } },
  { text: '本週客人 {t} 位或以上', dir: 1, get: function (r) { return r.cust; }, mk: function (v) { return Math.round(v * 1.02); } },
  { text: '本週平均等位 {t} 分鐘以內', dir: -1, get: function (r) { return r.wait; }, mk: function (v) { return +(v * 0.95).toFixed(1); } }
];
function newChallenge(r) { var ci = G.s.week % CHAL.length, c = CHAL[ci], t = c.mk(c.get(r)); G.chal = { week: G.s.week, ci: ci, text: c.text.replace('{t}', t), target: t, dir: c.dir }; } /* 唔好將 function 擺入 G：存檔會冇咗 */
function milestones(r) {
  var s = G.s, A = G.ach || (G.ach = {});
  function m(id, ok, txt) { if (!A[id] && ok) { A[id] = s.week; logMsg('里程碑', txt, 'week', true); sfx('cash'); } }
  m('ai1', DEPTS.some(function (d) { return lvOf(s, d.id) >= 1 && s.ai[d.id].since > -99; }), '第一個 AI 崗位上線');
  m('m1', monthRows(s).some(function (x) { return x.weeks >= 4 && x.profit > 0; }), '第一個賺錢嘅月');
  m('w12', s.week >= 12, '捱過頭三個月');
  m('beat', s.hist.length > 8 && cashNow('me') > cashNow('ctl') + 50000, '現金多過隔籬 $5 萬');
  if (s.week >= 8 && !A.kol) { A.kol = s.week; G.newFeat.plan = true; showModal({ title: '解鎖：KOL 宣傳', html: '<p>做滿兩個月，有飲食 KOL 想嚟拍片。去「經營策略 › 宣傳同優惠」揀要唔要。</p>', buttons: [{ label: '知道', primary: true }] }); }
}
function goalCheck() {
  var s = G.s, o = OPENING[s.op]; if (!o.goal.weeks || G.goalDone) return;
  var g = checkGoal(s);
  if (g.ok && (o.goal.type !== 'B' || s.week >= o.goal.weeks)) { G.goalDone = true; sfx('win'); showModal({ title: '目標完成', html: '<p>' + h(o.goal.text) + '</p><p><b>' + h(g.detail) + '</b></p><p class="fine">可以繼續玩落去。</p>', buttons: [{ label: '繼續', primary: true }] }); }
  else if (s.week >= o.goal.weeks) { G.goalDone = true; showModal({ title: '目標未達成', html: '<p>' + h(o.goal.text) + '</p><p>' + h(g.detail) + '</p><p class="fine">可以去「報告」睇你同隔籬嘅比較，或者繼續玩。</p>', buttons: [{ label: '繼續', primary: true }] }); }
}
function onMonthEnd(m) {
  if (G.title) return;
  var s = G.s, M = s.months[m], c = G.ctl.months[m]; if (!M) return;
  var p = M.profit + M.oneOff, pc = c ? c.profit + c.oneOff : 0;
  var led = s.hist.filter(function (x) { return x.month === m && x.led; }).reduce(function (a, x) { return a + x.led.net; }, 0);
  logMsg('月結', monthLabel(m) + '：' + (p >= 0 ? '賺 ' : '蝕 ') + $m(Math.abs(p)) + '（隔籬 ' + $m(pc, true) + '）', 'month', false);
  sfx('month');
  showModal({ title: monthLabel(m) + ' 月結', html: '<div class="stats">' + stat('營業額', $m(M.rev)) + stat('盈虧', $m(p, true), '', p < 0 ? 'bad' : '') + stat('隔籬盈虧', $m(pc, true)) + '</div>' +
    '<p>' + (p >= 0 ? '今個月賺錢。' : '今個月蝕錢，最大開支係' + biggest(M) + '。') + (led ? ' AI 淨效益約 ' + $m(led, true) + '（同一週冇 AI 比較）。' : '') + '</p>' + (M.div ? '<p class="fine">一半利潤 ' + $m(M.div) + ' 分紅入老闆小金庫。</p>' : '') +
    (s.week >= 52 && !G.yearShown ? '<p><b>做滿一年：</b>去「報告 › 年結」睇成績。</p>' : ''),
    buttons: [{ label: '睇帳目', fn: function () { openPanel('fin', 'month'); } }, { label: '繼續', primary: true }] });
  if (s.week >= 52 && !G.yearShown) { G.yearShown = true; G.newFeat.report = true; }
}
/* ── 年結：數字卡、圖表、你對隔籬；「呢幾個數點計？」 ── */
function yearHTML() {
  var s = G.s; if (s.week < 52) return '<p class="fine">做滿 52 週先有年結（而家第 ' + (s.week) + ' 週）。</p>';
  var H = s.hist.slice(0, 52), C = G.ctl.hist.slice(0, 52), sum = function (A, f) { return A.reduce(function (a, x) { return a + f(x); }, 0); };
  var p = sum(H, function (x) { return x.profit; }), pc = sum(C, function (x) { return x.profit; });
  var L = H.filter(function (x) { return x.led; }), net = sum(L, function (x) { return x.led.net; }), tH = sum(L, function (x) { return x.led.timeH; }), ea = sum(L, function (x) { return x.led.earn; }), cu = sum(L, function (x) { return x.led.cut; }), fee = sum(L, function (x) { return x.led.fee; });
  return '<div class="stats">' + stat('全年經營盈虧', $m(p, true)) + stat('隔籬', $m(pc, true)) + stat('AI 淨效益', $m(net, true)) + '</div>' +
    '<div class="stats">' + stat('AI 慳咗', Math.round(tH) + ' 個鐘') + stat('增加收入', $m(ea, true)) + stat('慳成本', $m(cu, true)) + '</div>' +
    '<div class="card"><b>累計盈虧：你對隔籬</b><div class="legend"><span><i style="border-color:var(--series-1)"></i>你</span><span><i class="dash" style="border-color:var(--series-2)"></i>隔籬</span></div><div class="chart" id="pYear"></div></div>' +
    '<div class="card"><b>AI 帳單三組（全年）</b><div class="chart" id="pYearAI"></div></div>' +
    '<details class="card"><summary><b>呢幾個數點計？</b></summary><p class="fine">經營盈虧＝每週營業額減所有開支（未計一次性建置費）。AI 淨效益＝每週「同一班客、冇任何 AI」嘅盈虧差，再減建置費攤分；唔可以全部歸因於 AI。慳咗嘅鐘係同一班客少咗嘅工時，唔係現金。隔籬跟足你嘅收費同營業時間，但唔用 AI、做唔切先請人。AI 月費全年 ' + $m(fee) + '。</p></details>';
}
var _yrAfter = PANEL.defs.report.after;
PANEL.defs.report.after = function (sub) {
  if (sub !== 'year' || !el('pYear')) return;
  var s = G.s, H = s.hist.slice(0, 52), C = G.ctl.hist.slice(0, 52), a = 0, b = 0;
  lineChart(el('pYear'), { labels: H.map(function (x) { return isoOf(x.day0).slice(5); }), fmt: kmoney, height: 200, zero: true, series: [{ name: '你', color: 'var(--series-1)', values: H.map(function (x) { return (a += x.profit); }) }, { name: '隔籬', color: 'var(--series-2)', dash: true, values: C.map(function (x) { return (b += x.profit); }) }] });
  var L = H.filter(function (x) { return x.led; }), sm = function (f) { return L.reduce(function (q, x) { return q + f(x.led); }, 0); };
  barChart(el('pYearAI'), { height: 170, items: [{ label: '節省時間（現金部分）', value: sm(function (l) { return l.timeCash; }), showVal: true }, { label: '增加收入', value: sm(function (l) { return l.earn; }), showVal: true }, { label: '慳成本', value: sm(function (l) { return l.cut; }), showVal: true }, { label: '月費＋建置', value: -sm(function (l) { return l.fee + l.setup; }), showVal: true }, { label: '淨效益', value: sm(function (l) { return l.net; }), showVal: true }], fmt: kmoney, polarity: true });
};

/* 錯開兩個唔夾嘅人：B 改做 A 嘅相反更（早 ↔ 晚），全週返工日 */
function splitShifts(s, A, B) {
  var o = s.shop.open;
  [A, B].forEach(function (p) { if (!p.sched) p.sched = [0, 1, 2, 3, 4, 5, 6].map(function (d) { return staffWorks(p, d) ? [p.from, p.to] : 0; }); });
  var len = B.to - B.from, early = A.from < 11;
  var nf = early ? Math.min(o.to + 0.5 - len, Math.max(A.to - 2.5, o.from)) : Math.max(o.from - 0.5, A.from + 2.5 - len);
  nf = Math.round(nf * 2) / 2;
  B.sched = B.sched.map(function (x) { return x ? [nf, nf + len] : 0; }); B.from = nf; B.to = nf + len;
}
