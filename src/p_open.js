/* p_open.js — 四個開局。數字係示範估算（計法見 docs/GAME_DATA.md）。
   員工：wage＝月薪；hourly＝時薪；from/to＝更（小時）；days＝每週返幾日；skill＝熟練度（1＝標準）。
   trait：特質（新人入職幾週先知）。 */
var OPENINGS = [
  {
    id: 'A', name: '一人冰室', shopName: '陳記冰室', place: '大角咀唐樓地舖 400 呎', diff: '中', color: '#d9822b',
    story: '陳生做咗廿年茶記水吧，四十五歲自己出嚟開舖。街坊鍾意佢沖嘅奶茶，但成間舖得佢一個，午市先有個兼職幫手。佢每日開舖做到收舖，收工仲要做數、朝早去街市，每週做足 80 幾個鐘。',
    cash: 300000, rent: 24000, utilBase: 8000, misc: 4500, seats: 22, seatEff: 0.72,
    open: { from: 7, to: 18, days: [1, 1, 1, 1, 1, 1, 0] },
    price: { bf: 38, lu: 52, tea: 36, din: 68 },
    regs: { eld: 70, off: 30, stu: 11, wrk: 46, fam: 2, tour: 0 },
    walk: { eld: 8, off: 11, stu: 4, wrk: 6, fam: 1, tour: 0 }, tourPull: 0.35, /* 大角咀近旺角太子，有少少遊客 */
    take: { plat: 0, own: 9 }, platOn: false,
    staff: [
      { name: '陳生', role: 'owner', wage: 15000, from: 6.5, to: 18.5, days: 6, skill: 1.1, trait: ['奶茶好', '硬頸'] },
      { name: '阿欣', role: 'pt', hourly: 65, from: 11, to: 15, days: 6, skill: 0.85, trait: ['手快', '讀緊夜校'] }
    ],
    rel: [['陳生', '阿欣', 'friend', '陳生睇住阿欣長大，阿欣讀夜校佢遷就返工時間']],
    goal: { text: '12 個月內，老闆每週返工減到 66 個鐘以下（每日少做大約 3 個鐘），而且連續 3 個月唔蝕錢', weeks: 52, type: 'A' }
  },
  {
    id: 'B', name: '街坊茶記', shopName: '好時光茶餐廳', place: '屋邨商場舖 900 呎', diff: '中', color: '#2f7fb8',
    story: '劉生十年前接手屋邨商場呢間茶記，熟客多係邨內長者同附近地盤師傅。最近聽講商場另一邊會開兩餸飯，佢擔心午市同晚市會被搶客。',
    cash: 600000, rent: 72000, utilBase: 32000, misc: 22000, seats: 60, seatEff: 0.72,
    open: { from: 7, to: 21.5, days: [1, 1, 1, 1, 1, 1, 1] },
    price: { bf: 40, lu: 58, tea: 38, din: 68 },
    regs: { eld: 145, off: 150, stu: 85, wrk: 85, fam: 90, tour: 0 },
    walk: { eld: 27, off: 58, stu: 20, wrk: 20, fam: 27, tour: 0 }, tourPull: 0.1, /* 屋邨商場，遊客極少 */
    take: { plat: 34, own: 9 }, platOn: true,
    twoDishWeek: 10,
    staff: [
      { name: '劉生', role: 'owner', wage: 15000, from: 9, to: 18, days: 6, skill: 1.0, trait: ['識做數', '怕煩'] },
      { name: '強哥', role: 'cook', wage: 22000, from: 6.5, to: 15.5, days: 6, skill: 1.05, trait: ['鑊氣好', '脾氣差'] },
      { name: 'Ben', role: 'cook', wage: 22000, from: 12.5, to: 21.5, days: 6, skill: 1.0, trait: ['穩陣', '想轉行'] },
      { name: '阿芬', role: 'cook', wage: 17000, from: 9, to: 18, days: 6, skill: 0.85, trait: ['勤力', '慢手'] },
      { name: '華姐', role: 'bar', wage: 19000, from: 6.5, to: 15.5, days: 6, skill: 1.0, trait: ['熟客緣', '腰痛'] },
      { name: '阿珍', role: 'captain', wage: 19500, from: 10, to: 19, days: 6, skill: 1.0, trait: ['醒目', '識排位'] },
      { name: '阿美', role: 'floor', wage: 17000, from: 6.5, to: 15.5, days: 6, skill: 0.95, trait: ['口甜', '易遲到'] },
      { name: '阿基', role: 'floor', wage: 17000, from: 12.5, to: 21.5, days: 6, skill: 0.9, trait: ['手快', '怕 AI'] },
      { name: 'May', role: 'cashier', wage: 16500, from: 7, to: 16, days: 6, skill: 1.0, trait: ['細心', '識 WhatsApp'] },
      { name: '黃姐', role: 'dish', wage: 15000, from: 10, to: 19, days: 6, skill: 1.0, trait: ['做足本份', '想退休'] },
      { name: '阿 Ken', role: 'pt', hourly: 65, from: 16, to: 21.5, days: 6, skill: 0.85, trait: ['大學生', '識拍片'] }
    ],
    rel: [['強哥', '阿芬', 'feud', '強哥嫌阿芬慢手，成日喺廚房鬧佢'], ['華姐', '黃姐', 'friend', '做咗十年同事，放工一齊飲茶'], ['阿珍', '阿基', 'mentor', '阿珍帶阿基入行，教佢排位']],
    goal: { text: '一年內熟客留存 85% 以上，捱過兩餸飯開喺隔籬，全年唔蝕錢', weeks: 52, type: 'B', keep: 0.85, keepDig: 0.9 }
  },
  {
    id: 'C', name: '老字號', shopName: '梁記冰室', place: '深水埗唐樓地舖 1,500 呎', diff: '難', color: '#b8442f',
    story: '梁記 1978 年開舖，第二代梁生接手。祥哥沖咗四十年奶茶，好多街坊係為佢嚟。上年加租之後每月蝕四、五萬，阿仔叫佢執笠，佢唔肯，亦唔想炒舊伙記。',
    cash: 500000, rent: 95000, utilBase: 48000, misc: 32000, seats: 100, seatEff: 0.7,
    open: { from: 6.5, to: 22, days: [1, 1, 1, 1, 1, 1, 1] },
    price: { bf: 42, lu: 60, tea: 40, din: 72 },
    regs: { eld: 250, off: 165, stu: 95, wrk: 150, fam: 105, tour: 0 },
    walk: { eld: 34, off: 64, stu: 22, wrk: 27, fam: 30, tour: 3 }, tourPull: 1, /* 深水埗老字號：小紅書常見打卡點 */
    take: { plat: 32, own: 8 }, platOn: true,
    twoDishWeek: 18,
    staff: [
      { name: '梁生', role: 'owner', wage: 15000, from: 9, to: 18, days: 6, skill: 0.9, trait: ['念舊', '唔識電腦'] },
      { name: '祥哥', role: 'bar', wage: 30000, from: 6, to: 15, days: 6, skill: 1.35, trait: ['老師傅', '硬頸'], master: true },
      { name: '阿 Lok', role: 'bar', wage: 19500, from: 13, to: 22, days: 6, skill: 0.95, trait: ['想學嘢', '易嬲'] },
      { name: '勝哥', role: 'cook', wage: 22000, from: 6, to: 15, days: 6, skill: 1.1, trait: ['鑊氣好', '腰痛'] },
      { name: '阿輝', role: 'cook', wage: 22000, from: 6, to: 15, days: 6, skill: 1.0, trait: ['穩陣', '煙民'] },
      { name: '阿 Sam', role: 'cook', wage: 22000, from: 13, to: 22, days: 6, skill: 1.0, trait: ['手快', '想轉行'] },
      { name: '德叔', role: 'cook', wage: 22000, from: 13, to: 22, days: 6, skill: 0.95, trait: ['做足本份', '想退休'] },
      { name: '阿玲', role: 'cook', wage: 17000, from: 9, to: 18, days: 6, skill: 0.85, trait: ['勤力', '慢手'] },
      { name: '鳳姐', role: 'captain', wage: 19500, from: 6, to: 15, days: 6, skill: 1.05, trait: ['熟客緣', '惡'] },
      { name: '阿強', role: 'captain', wage: 19500, from: 13, to: 22, days: 6, skill: 0.95, trait: ['識排位', '易遲到'] },
      { name: '芳姐', role: 'floor', wage: 17000, from: 6, to: 15, days: 6, skill: 1.0, trait: ['口甜', '腳痛'] },
      { name: '阿詩', role: 'floor', wage: 17000, from: 6, to: 15, days: 6, skill: 0.95, trait: ['手快', '怕 AI'] },
      { name: '阿雯', role: 'floor', wage: 17000, from: 9, to: 18, days: 6, skill: 0.9, trait: ['細心', '慢手'] },
      { name: '阿 Wing', role: 'floor', wage: 17000, from: 13, to: 22, days: 6, skill: 0.9, trait: ['識 WhatsApp', '易遲到'] },
      { name: 'Joe', role: 'floor', wage: 17000, from: 13, to: 22, days: 6, skill: 0.85, trait: ['大學生', '想轉行'] },
      { name: '蓮姐', role: 'cashier', wage: 16500, from: 7, to: 16, days: 6, skill: 1.0, trait: ['細心', '唔識電腦'] },
      { name: '好姐', role: 'dish', wage: 15000, from: 6, to: 15, days: 6, skill: 1.0, trait: ['做足本份', '腰痛'] },
      { name: '阿伯', role: 'dish', wage: 15000, from: 13, to: 22, days: 6, skill: 0.9, trait: ['慢手', '想退休'] },
      { name: '阿娟', role: 'dish', wage: 15000, from: 9, to: 18, days: 6, skill: 0.95, trait: ['勤力', '腳痛'] }
    ],
    rel: [['祥哥', '阿 Lok', 'mentor', '祥哥教阿 Lok 沖奶茶'], ['勝哥', '阿 Sam', 'feud', '爭爐頭，又爭邊個鑊氣好'], ['鳳姐', '芳姐', 'friend', '一齊做咗廿年樓面'], ['阿強', 'Joe', 'feud', '阿強成日話 Joe 偷懶']],
    goal: { text: '9 個月內連續兩個月轉虧為盈，唔可以炒祥哥', weeks: 39, type: 'C' }
  }
];
/* D 全 AI 示範：用 B 嘅舖，開局已部署 L2–L3、人手 6 個（見 newShop） */
OPENINGS.push({
  id: 'D', name: '全 AI 示範', shopName: '好時光茶餐廳', place: '屋邨商場舖 900 呎', diff: '示範', color: '#5b8c3a',
  base: 'B', demo: true,
  story: '同街坊茶記一樣嘅舖，但一開局已經用晒 AI。人手由 10 個減到 8 個：冇咗幫廚同收銀。用嚟睇清楚：AI 可以接手乜、接唔到乜。',
  aiStart: { ord: 3, kds: 2, rota: 2, stock: 2, acct: 3, hyg: 2, msg: 2, own: 2, crm: 2, soc: 2, price: 2, corp: 1, waste: 2, buy: 2, power: 2, train: 2 },
  keepStaff: ['劉生', '強哥', 'Ben', '華姐', '阿珍', '阿美', '阿基', '黃姐', '阿 Ken'],
  goal: { text: '冇限期，示範用', weeks: 0, type: 'D' }
});
/* v0.22 開局可以揀「已經數位化」：一般茶餐廳多數已經有嘅 L1。邊幾樣算「已經有」係示範估算。
   冇計顯示屏、到會、損耗、能源、培訓呢啲要另外買或者另外開生意嘅 L1。 */
var START_L1 = ['ord', 'acct', 'msg', 'rota', 'stock', 'hyg'];
/* 熟客留存目標：揀咗「已經數位化」要高啲（keepDig），唔係就乜都唔做都達標 */
function goalKeep(g, dig) { return dig && g.keepDig || g.keep || 0.85; }
function goalText(g, dig) { return g.keep ? g.text.replace(Math.round(g.keep * 100) + '%', Math.round(goalKeep(g, dig) * 100) + '%') : g.text; }
var OPENING = {}; OPENINGS.forEach(function (o) { OPENING[o.id] = o; });
