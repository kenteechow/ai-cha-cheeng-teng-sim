/* p_consts.js — 常數、日曆、隨機數。全部係全域變數。 */
var VERSION = 'v0.12.3';
var START_UTC = Date.UTC(2027, 0, 4); /* 2027-01-04 星期一 */
var DAY_MS = 86400000;

/* 固定種子隨機數（mulberry32） */
function makeRng(seed) {
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* 由種子同編號整一個獨立隨機數（唔受其他地方抽咗幾多次影響） */
function RS(seed, n) { return makeRng((seed * 2654435761 + n * 40503) >>> 0)(); }

function isoOf(day) {
  var d = new Date(START_UTC + day * DAY_MS);
  return d.toISOString().slice(0, 10);
}
function dowOf(day) { return day % 7; } /* 0=星期一 … 6=星期日 */
function monthOf(day) { var d = new Date(START_UTC + day * DAY_MS); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
function monthLabel(m) { return Math.floor(m / 12) + '年' + (m % 12 + 1) + '月'; }
var WEEKDAY_ZH = ['一', '二', '三', '四', '五', '六', '日'];

/* 公眾假期：2027 年按政府憲報；2028 年起按《公眾假期條例》規則估算（標明「估算」） */
var HOLIDAYS = {
  '2027-01-01': ['一月一日', 1], '2027-02-06': ['農曆年初一', 1], '2027-02-08': ['農曆年初三', 1], '2027-02-09': ['農曆年初四（補假）', 1],
  '2027-03-26': ['耶穌受難節', 0], '2027-03-27': ['耶穌受難節翌日', 0], '2027-03-29': ['復活節星期一', 1], '2027-04-05': ['清明節', 1],
  '2027-05-01': ['勞動節', 1], '2027-05-13': ['佛誕', 1], '2027-06-09': ['端午節', 1], '2027-07-01': ['香港特別行政區成立紀念日', 1],
  '2027-09-16': ['中秋節翌日', 1], '2027-10-01': ['國慶日', 1], '2027-10-08': ['重陽節', 1], '2027-12-25': ['聖誕節', 1], '2027-12-27': ['聖誕節後第一個周日', 1],
  /* 2028 估算 */
  '2028-01-01': ['一月一日（估算）', 1], '2028-01-26': ['農曆年初一（估算）', 1], '2028-01-27': ['農曆年初二（估算）', 1], '2028-01-28': ['農曆年初三（估算）', 1],
  '2028-04-04': ['清明節（估算）', 1], '2028-04-14': ['耶穌受難節（估算）', 1], '2028-04-15': ['耶穌受難節翌日（估算）', 0], '2028-04-17': ['復活節星期一（估算）', 1],
  '2028-05-01': ['勞動節（估算）', 1], '2028-05-02': ['佛誕（估算）', 1], '2028-05-29': ['端午節翌日（估算）', 1], '2028-07-01': ['香港特別行政區成立紀念日（估算）', 1],
  '2028-10-02': ['國慶日翌日（估算）', 1], '2028-10-04': ['中秋節翌日（估算）', 1], '2028-10-26': ['重陽節（估算）', 1], '2028-12-25': ['聖誕節（估算）', 1], '2028-12-26': ['聖誕節後第一個周日（估算）', 1]
};
/* 第二格：1 = 法定假日（勞工假），0 = 只係公眾假期。2028 年起耶穌受難節都係法定假日。 */
function holidayOf(day) { return HOLIDAYS[isoOf(day)] || null; }

/* 農曆新年同節日旺淡季：按年份嘅真實日期，唔用 day%364 */
var CNY_DAY = { 2027: '2027-02-06', 2028: '2028-01-26' };
function daysBetweenIso(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS); }

/* 時段 */
var SLOTS = [
  { id: 'bf', name: '早餐', from: 7, to: 11, dwell: 20, kMin: 0.9, bMin: 1.0 },
  { id: 'lu', name: '午市', from: 11.5, to: 14.5, dwell: 25, kMin: 1.4, bMin: 1.0 },
  { id: 'tea', name: '下午茶', from: 14.5, to: 17.5, dwell: 35, kMin: 1.0, bMin: 1.1 },
  { id: 'din', name: '晚市', from: 17.5, to: 21.5, dwell: 45, kMin: 2.0, bMin: 0.8 }
];
/* kMin：每位客廚房分鐘（示範估算）；bMin：每位客水吧分鐘 */

/* 客群（示範估算） */
var SEGS = [
  { id: 'eld', name: '街坊長者', qr: 0.15, elast: 1.4, pat: 1.3, spend: 0.9, visits: 4.0, we: 1.0, mix: { bf: 0.55, lu: 0.15, tea: 0.30, din: 0.0 } },
  { id: 'off', name: '上班族', qr: 0.75, elast: 0.7, pat: 1.0, spend: 1.05, visits: 3.0, we: 0.3, mix: { bf: 0.2, lu: 0.7, tea: 0.05, din: 0.05 } },
  { id: 'stu', name: '學生', qr: 0.85, elast: 1.5, pat: 1.1, spend: 0.85, visits: 2.0, we: 0.8, mix: { bf: 0.05, lu: 0.45, tea: 0.45, din: 0.05 } },
  { id: 'wrk', name: '工人', qr: 0.4, elast: 0.9, pat: 1.05, spend: 1.15, visits: 4.0, we: 0.6, mix: { bf: 0.5, lu: 0.45, tea: 0.05, din: 0.0 } },
  { id: 'fam', name: '家庭', qr: 0.5, elast: 0.8, pat: 1.15, spend: 1.1, visits: 1.0, we: 2.0, mix: { bf: 0.05, lu: 0.1, tea: 0.1, din: 0.75 } },
  /* 遊客／打卡客：冇熟客（visits 0），靠網上推介嚟；肯排隊、叫招牌嘢；對價錢唔敏感 */
  { id: 'tour', name: '遊客', qr: 0.8, elast: 0.5, pat: 1.25, spend: 1.3, visits: 0, we: 1.6, mix: { bf: 0.1, lu: 0.4, tea: 0.4, din: 0.1 } }
];

/* 崗位（人） */
var ROLES = {
  owner: { name: '老闆' }, cook: { name: '廚師' }, bar: { name: '水吧' }, floor: { name: '樓面' },
  cashier: { name: '收銀' }, captain: { name: '部長' }, dish: { name: '洗碗' }, pt: { name: '兼職' }
};

var MIN_WAGE = 43.1;      /* 2026-05-01 起 */
var MPF_RATE = 0.05, MPF_CAP = 1500;
var PLAT_FEE = 0.28;      /* 平台送餐抽佣（報道 27–30%，取中） */
var PACK_COST = 3;        /* 每張外賣紙盒紙袋（示範估算） */
