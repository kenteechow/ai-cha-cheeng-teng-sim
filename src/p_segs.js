/* p_segs.js — 客群反應：宣傳、優惠、社交媒體 AI、服務升級 AI 對唔同客群嘅「消費意欲」。
   每個客群有：walk（過路客 ×）、freq（熟客嚟嘅次數 ×）、spend（每位消費 ×）、churn（熟客流失 +）、pat（願意等 ×）、add（遊客每日 +人）。
   全部係示範估算；方向有來源（見 docs/GAME_DATA.md「客群同社交媒體」）。純計算，node 跑得。 */

/* 社交媒體觸及：邊類客會喺網上見到你（IG／Threads 偏後生、Facebook 偏家長、長者多數靠子女轉發或者街坊口碑） */
var SOC_REACH = { eld: 0.25, off: 1.0, stu: 1.2, wrk: 0.4, fam: 0.7, tour: 0 };

/* 限時宣傳：cost 一次性；weeks 有效週數；ownerH 每週老闆要用幾多個鐘（AI 社交媒體 L2 以上幫手出帖會少好多） */
var PROMOS = [
  { id: 'flyer', name: '門口派傳單', cost: 600, weeks: 2, ownerH: 1, post: false,
    fx: { eld: { walk: 0.05 }, wrk: { walk: 0.04 }, fam: { walk: 0.03 } },
    pro: '街坊同工人行過見到', con: '後生同遊客唔會睇' },
  { id: 'fb', name: '屋邨 FB 群組同 WhatsApp 街坊群出帖', cost: 0, weeks: 4, ownerH: 2, post: true,
    fx: { fam: { walk: 0.06, freq: 0.03 }, eld: { walk: 0.03 }, wrk: { walk: 0.03 } },
    pro: '家長最常睇；子女會轉畀長者', con: '學生同遊客唔喺呢啲群' },
  { id: 'ig', name: 'IG／Threads 出帖', cost: 0, weeks: 4, ownerH: 3, post: true,
    fx: { stu: { walk: 0.07 }, off: { walk: 0.05 }, fam: { walk: 0.02 } },
    pro: '學生同上班族最多', con: '長者幾乎睇唔到' },
  { id: 'xhs', name: '小紅書帖（普通話）', cost: 0, weeks: 4, ownerH: 3, post: true,
    fx: { tour: { add: 15 } },
    pro: '內地遊客會專程嚟打卡', con: '本地熟客冇乜感覺；多遊客要排隊' },
  { id: 'kol', name: '飲食 KOL 拍片', cost: 8000, weeks: 8, ownerH: 2, post: false, unlock: 'kol',
    fx: { stu: { walk: 0.10 }, off: { walk: 0.06 }, fam: { walk: 0.03 }, tour: { add: 20 } },
    pro: '後生同遊客一齊嚟', con: '一次性 $8,000；人多咗街坊嫌迫' }
];
/* 時段優惠（開咗一直生效，可以隨時熄）：只影響指定時段；peak＜1＝將客錯開（繁忙係數低啲）；kMin＜1＝廚房做得快啲 */
var SLOT_NAME = { bf: '早餐', lu: '午市', tea: '下午茶', din: '晚市' };
var DEALS = [
  { id: 'early', slot: 'bf', name: '早鳥早餐（8 點前減 $4）', fx: { eld: { walk: 0.08, freq: 0.05, spend: -0.08 }, wrk: { walk: 0.08, freq: 0.05, spend: -0.08 }, off: { walk: 0.04, spend: -0.08 } }, pro: '早餐多咗街坊同工人', con: '每位少收；早上廚房要早啲準備' },
  { id: 'eld', slot: 'bf', name: '長者早餐（65 歲以上減 $4）', fx: { eld: { freq: 0.12, spend: -0.07 } }, pro: '長者嚟密咗', con: '只係長者，每位少收' },
  { id: 'quick', slot: 'lu', name: '午市快餐（$45 碟頭飯，10 分鐘上）', fx: { off: { walk: 0.10, spend: -0.08 }, wrk: { walk: 0.08, spend: -0.08 }, stu: { walk: 0.06, spend: -0.08 } }, kMin: 0.88, pro: '搶返兩餸飯嘅客；廚房做得快啲', con: '每位少收；午市更逼' },
  { id: 'offpeak', slot: 'lu', name: '避峰優惠（11:30 前、13:45 後 9 折）', fx: { off: { spend: -0.04 }, stu: { spend: -0.04 }, wrk: { spend: -0.04 }, eld: { spend: -0.04 } }, peak: 0.9, pro: '午市客錯開，少啲排隊同走客', con: '午市每位少收約 4%' },
  { id: 'teaset', slot: 'tea', name: '下午茶套餐（$32 飲品＋多士）', fx: { eld: { walk: 0.12, freq: 0.05, spend: -0.06 }, stu: { walk: 0.12, spend: -0.06 }, off: { walk: 0.06, spend: -0.06 } }, pro: '淡時多咗客，坐滿啲', con: '每位少收；長者坐得耐' },
  { id: 'stu', slot: 'tea', name: '學生下午茶（憑學生證 $28）', fx: { stu: { walk: 0.2, freq: 0.08, spend: -0.12 } }, pro: '放學多咗學生', con: '每位少收；佔位耐' },
  { id: 'fam', slot: 'din', name: '家庭晚市四人餐', fx: { fam: { walk: 0.08, freq: 0.1, spend: 0.05 } }, pro: '家庭嚟多啲、叫多啲', con: '晚市廚房要做得切' },
  { id: 'soup', slot: 'din', name: '晚市送例湯、加 $8 跟小菜', fx: { off: { walk: 0.08, spend: 0.03 }, wrk: { walk: 0.06, spend: 0.03 }, fam: { walk: 0.04, spend: 0.03 } }, pro: '收工一族留低食飯', con: '例湯成本；晚市要多個樓面' }
];
var SLOT_ONE = { walk: 1, freq: 1, spend: 1 };
var PROMO = {}; PROMOS.forEach(function (p) { PROMO[p.id] = p; });
var DEAL = {}; DEALS.forEach(function (p) { DEAL[p.id] = p; });

/* AI 服務升級（svc）各級對客群嘅效果（index＝級數 0–3，用 fxv 過渡） */
var SVC_FX = {
  tourSpend: [0, 0.08, 0.08, 0.12],  /* 雙語餐牌＋術語圖解：遊客叫得明、敢叫多樣 */
  tourWalk: [0, 0.15, 0.2, 0.25],    /* 好評多咗 */
  patUp: [1, 1, 1.06, 1.06],         /* 取號＋WhatsApp 叫位：唔使企喺門口等 */
  upsell: [0, 0, 0, 0.04]            /* 推介加配（加蛋、凍飲）；長者唔推 */
};

/* 舊存檔或者舊開局冇嘅欄位補返 */
function ensureShop(s) {
  SEGS.forEach(function (g) { if (s.regs[g.id] == null) s.regs[g.id] = 0; if (s.regs0[g.id] == null) s.regs0[g.id] = 0; if (s.walk[g.id] == null) s.walk[g.id] = 0; });
  DEPTS.forEach(function (d) { if (!s.ai[d.id]) s.ai[d.id] = { lv: 0, prev: 0, since: -99 }; if (s.review[d.id] == null) s.review[d.id] = true; });
  if (!s.promo) s.promo = {};
  if (!s.deals) s.deals = {};
  if (s.name === '好時光（全 AI 示範）') s.name = '好時光茶餐廳'; /* v0.9.1：舊存檔 D 舖名改返正常招牌 */
  if (typeof ensureSpace === 'function') ensureSpace(s);
  if (s.tourPull == null) { var o = OPENING[s.op], b = o.base ? OPENING[o.base] : o; s.tourPull = o.tourPull != null ? o.tourPull : (b.tourPull || 0); }
}
function promoOn(s, id) { return !!(s.promo && s.promo[id] > s.week); }

/* 計每個客群今週嘅修正，同埋原因（畀介面顯示） */
function segMods(s) {
  ensureShop(s);
  var M = {};
  SEGS.forEach(function (g) { M[g.id] = { walk: 1, freq: 1, spend: 1, churn: 0, pat: 1, add: 0, why: [] }; });
  M.slot = {}; M.peak = {}; M.kMin = {};
  SLOTS.forEach(function (sl) { M.slot[sl.id] = {}; M.peak[sl.id] = 1; M.kMin[sl.id] = 1; });
  function apply(fx, mult, label) {
    for (var k in fx) {
      var m = M[k], e = fx[k]; if (!m) continue;
      if (e.walk) m.walk *= 1 + e.walk * mult;
      if (e.freq) m.freq *= 1 + e.freq * mult;
      if (e.spend) m.spend *= 1 + e.spend * mult;
      if (e.add) m.add += e.add * mult * s.tourPull;
      if (e.add && s.tourPull <= 0) continue;
      m.why.push(label);
    }
  }
  var socL = lvOf(s, 'soc'), aiPost = socL >= 2 ? 1.25 : 1; /* AI 每日出帖：同一個宣傳效果好啲 */
  PROMOS.forEach(function (p) { if (promoOn(s, p.id)) apply(p.fx, p.post ? aiPost : 1, p.name); });
  DEALS.forEach(function (d) {
    if (!s.deals[d.id]) return;
    var T = M.slot[d.slot];
    for (var k in d.fx) {
      var e = d.fx[k], o = T[k] || (T[k] = { walk: 1, freq: 1, spend: 1 });
      if (e.walk) o.walk *= 1 + e.walk; if (e.freq) o.freq *= 1 + e.freq; if (e.spend) o.spend *= 1 + e.spend;
      if (M[k]) M[k].why.push(SLOT_NAME[d.slot] + '：' + d.name);
    }
    if (d.peak) M.peak[d.slot] *= d.peak;
    if (d.kMin) M.kMin[d.slot] *= d.kMin;
  });
  /* 社交媒體 AI：按觸及分 */
  var soc = fxv(s, 'soc', FX.socWalk);
  if (soc > 0) SEGS.forEach(function (g) { var r = SOC_REACH[g.id] || 0; if (r > 0) { M[g.id].walk *= 1 + soc * r; M[g.id].why.push('AI 社交媒體'); } });
  if (socL >= 3 && s.tourPull > 0) { M.tour.add += 6 * s.tourPull; M.tour.why.push('AI 社交媒體（小紅書版）'); }
  /* 服務升級 AI */
  var svL = lvOf(s, 'svc');
  if (svL > 0) {
    var ts = fxv(s, 'svc', SVC_FX.tourSpend), tw = fxv(s, 'svc', SVC_FX.tourWalk), pu = fxv(s, 'svc', SVC_FX.patUp), up = fxv(s, 'svc', SVC_FX.upsell);
    M.tour.spend *= 1 + ts; M.tour.walk *= 1 + tw; M.tour.why.push('AI 雙語餐牌');
    ['off', 'stu'].forEach(function (k) { M[k].spend *= 1 + ts * 0.15; });
    if (pu > 1) { ['off', 'stu', 'fam', 'tour'].forEach(function (k) { M[k].pat *= pu; M[k].why.push('AI 取號叫位'); }); M.eld.pat *= 1 + (pu - 1) * 0.3; }
    if (up > 0) {
      ['off', 'stu', 'wrk', 'tour'].forEach(function (k) { M[k].spend *= 1 + up; M[k].why.push('AI 推介加配'); });
      M.fam.spend *= 1 + up * 0.5;
      if (!s.review.svc) { M.eld.churn += 0.002; M.eld.why.push('AI 推銷太多（冇人把關）'); } /* 冇人把關就連長者都推 */
    }
  }
  /* 遊客太多：街坊嫌迫、要等位（用上週遊客比例） */
  var crowd = s.tourShare || 0;
  if (crowd > 0.08) {
    var c = (crowd - 0.08) * (s.crowdFix === 'reserve' ? 0.3 : 1);
    M.eld.churn += c * 0.03; M.wrk.churn += c * 0.02; M.eld.pat *= 1 - Math.min(0.15, c);
    M.eld.why.push('遊客多，街坊嫌迫'); M.wrk.why.push('遊客多，街坊嫌迫');
  }
  if (s.crowdFix === 'set') { M.tour.spend *= 1.06; M.tour.why.push('遊客套餐'); }
  if (s.crowdFix === 'reserve') { M.tour.walk *= 0.9; M.eld.why.push('早餐留位畀熟客'); }
  return M;
}
/* 介面用：效果寫成「學生 過路 +7%」 */
function segFxText(fx, tourPull) {
  var out = [];
  SEGS.forEach(function (g) {
    var e = fx[g.id]; if (!e) return;
    if (e.walk) out.push({ seg: g.name, txt: '過路 ' + (e.walk > 0 ? '+' : '') + Math.round(e.walk * 100) + '%', up: e.walk > 0 });
    if (e.freq) out.push({ seg: g.name, txt: '嚟多 ' + (e.freq > 0 ? '+' : '') + Math.round(e.freq * 100) + '%', up: e.freq > 0 });
    if (e.spend) out.push({ seg: g.name, txt: '每位 ' + (e.spend > 0 ? '+' : '') + Math.round(e.spend * 100) + '%', up: e.spend > 0 });
    if (e.add) out.push({ seg: g.name, txt: tourPull > 0 ? '每日約 +' + Math.max(1, Math.round(e.add * tourPull)) + ' 位' : '呢區冇乜遊客', up: tourPull > 0 });
  });
  return out;
}
