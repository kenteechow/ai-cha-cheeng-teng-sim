/* p_depts.js — AI 崗位（三組，17 個）。費用同效果全部係示範估算。
   levels[i] = L(i+1)：{title, tools, flow, guard, steps, setup, fee, weeks}
   fee = 每月月費（基本），部分崗位按用量加（見 aiFeeOf）。 */
var DEPTS = [
  /* ── 節省時間 ── */
  { id: 'ord', seal: '落', name: '落單', kind: 'time', who: '樓面',
    desc: '客人落單、改單、備註（少甜、走冰、茶走）。', effect: '樓面每位客落單時間；落錯單；長者體驗',
    levels: [
      { title: '平板落單＋印單', ai: 0, tools: 'POS 平板（例如 Eats365、iChef）', flow: '樓面撳平板 → 廚房同水吧自動出單 → 收銀對數', guard: '樓面口頭覆單', steps: '入餐牌 → 設廚房／水吧打印機 → 樓面練一日', setup: 8000, fee: 600, weeks: 1 },
      { title: 'QR／WhatsApp 落單，AI 解術語同備註', ai: 1, tools: 'QR 落單系統（例如 DimOrder、Eats365 QR）＋大型語言模型解備註', flow: '客掃碼或 WhatsApp → AI 將「少甜走冰」轉成標準選項 → 出單 → 長者照人手', guard: '有奇怪備註（例如「同上次一樣」）轉人覆', steps: '每枱 QR 牌 → 餐牌加圖 → 設「長者可以照舊叫人落單」', setup: 5000, fee: 1200, weeks: 2 },
      { title: '語音落單＋記熟客「老樣」', ai: 1, tools: '語音辨識＋大型語言模型（例如 Whisper、Google 語音 API）', flow: '長者講 → AI 寫單同讀返出嚟 → 樓面確認 → 出單；熟客「老樣」自動帶出', guard: 'AI 讀返張單畀客聽，樓面撳確認先出', steps: '樓面配耳機咪 → 錄熟客老樣 → 試行一星期', setup: 12000, fee: 2800, weeks: 3 }
    ] },
  { id: 'kds', seal: '廚', name: '出單排序', kind: 'time', who: '廚房',
    desc: '廚房同水吧出單次序、併單。', effect: '廚房效率；出餐等候',
    levels: [
      { title: '廚房顯示屏', ai: 0, tools: '廚房顯示屏（KDS）', flow: '單入屏 → 師傅撳完成', guard: '師傅自己排', steps: '裝屏 → 連 POS', setup: 6000, fee: 400, weeks: 1 },
      { title: 'AI 按爐頭排次序、併同款單', ai: 1, tools: 'KDS＋排程模型', flow: '單入 → AI 按爐頭同出餐時間排 → 同款併炒', guard: '師傅可以拖次序', steps: '入每款菜嘅工序時間 → 試兩星期', setup: 3000, fee: 900, weeks: 2 },
      { title: 'AI 預估出餐時間同預先備料', ai: 1, tools: 'KDS＋預測模型', flow: '按過去人流預先備料 → 落單即講幾耐有得食', guard: '備料量由師傅批', steps: '連人流數據 → 設備料提示', setup: 6000, fee: 1800, weeks: 3 }
    ] },
  { id: 'rota', seal: '排', name: '排更', kind: 'time', who: '老闆',
    desc: '排更、休息日、法定假日補假、加班。', effect: '老闆排更時間；繁忙時段人手',
    levels: [
      { title: '排更表', ai: 0, tools: '試算表範本', flow: '老闆填表 → 貼喺後巷門', guard: '老闆', steps: '入員工返工日', setup: 0, fee: 150, weeks: 1 },
      { title: 'AI 按人流同法例排更', ai: 1, tools: '排更軟件＋AI 建議', flow: 'AI 按上星期人流排 → 檢查休息日同補假 → 老闆批', guard: '老闆批先出', steps: '入勞工假 → 入每人限制', setup: 2000, fee: 500, weeks: 1 },
      { title: 'AI 自動調更＋辭職預警', ai: 1, tools: '排更軟件＋AI', flow: '有人請病假 → AI 搵人頂 → 加班過多預警', guard: '加班同調更要老闆批', steps: '連打卡 → 設預警', setup: 3000, fee: 1200, weeks: 2 }
    ] },
  { id: 'stock', seal: '貨', name: '入貨盤點', kind: 'time', who: '老闆',
    desc: '每日入貨、盤點、雪櫃同乾貨倉。', effect: '老闆入貨時間；缺貨',
    levels: [
      { title: '存貨表', ai: 0, tools: '試算表', flow: '收工點貨 → 打電話落單', guard: '老闆', steps: '列晒貨品同安全存量', setup: 0, fee: 200, weeks: 1 },
      { title: 'AI 預測用量出入貨單', ai: 1, tools: '庫存軟件＋預測模型', flow: '按天氣、日子、假期預測 → 出入貨單 → 老闆改 → 發供應商', guard: '老闆批單', steps: '入三個月用量 → 設供應商', setup: 3000, fee: 800, weeks: 2 },
      { title: 'AI 直接 WhatsApp 供應商落單', ai: 1, tools: '庫存軟件＋WhatsApp 商業 API', flow: 'AI 落單 → 供應商回覆 → AI 對收貨', guard: '大單（超過平時 1.5 倍）要老闆批', steps: '供應商同意用 WhatsApp 格式', setup: 4000, fee: 1800, weeks: 3 }
    ] },
  { id: 'acct', seal: '數', name: '帳目日結', kind: 'time', who: '老闆',
    desc: '日結、對平台結算、八達通同現金。', effect: '老闆帳目時間；漏數',
    levels: [
      { title: '收銀機日結', ai: 0, tools: 'POS 日結報表', flow: '收工印報表 → 入簿', guard: '老闆', steps: '設付款方式', setup: 0, fee: 300, weeks: 1 },
      { title: 'AI 對數', ai: 1, tools: '雲端會計（例如 Xero）＋AI 對帳', flow: 'AI 對平台結算、八達通、現金 → 標異常', guard: '異常老闆睇', steps: '連銀行同平台報表', setup: 2000, fee: 700, weeks: 2 },
      { title: 'AI 每週帳單＋強積金同稅提醒', ai: 1, tools: '雲端會計＋AI', flow: '每週出帳單 → 月尾出強積金 → 年尾交會計師', guard: '會計師年結', steps: '設員工資料', setup: 3000, fee: 1500, weeks: 2 }
    ] },
  { id: 'hyg', seal: '衛', name: '衛生紀錄', kind: 'time', who: '部長',
    desc: '雪櫃溫度、清潔紀錄、巡查文件。', effect: '紀錄時間；扣分風險；雪櫃壞咗早知',
    levels: [
      { title: '紙本紀錄表', ai: 0, tools: '紀錄表', flow: '每日寫溫度同清潔', guard: '部長', steps: '貼表', setup: 300, fee: 0, weeks: 1 },
      { title: '溫度感應器＋AI 提醒', ai: 1, tools: 'IoT 溫度感應器＋提醒', flow: '溫度超標即時通知 → 清潔未做提醒', guard: '清潔一定要人做', steps: '每個雪櫃裝感應器', setup: 4000, fee: 350, weeks: 1 },
      { title: 'AI 預備巡查文件、異常即報', ai: 1, tools: '感應器＋AI 文件', flow: 'AI 整理紀錄 → 巡查前一鍵出文件', guard: '部長每週覆核', steps: '設清潔清單', setup: 2000, fee: 900, weeks: 2 }
    ] },
  { id: 'msg', seal: '覆', name: '電話同訊息', kind: 'time', who: '收銀',
    desc: '覆電話、WhatsApp、訂位、外賣查詢、負評。', effect: '收銀被打斷時間；回覆等候',
    levels: [
      { title: '自動回覆', ai: 0, tools: 'WhatsApp Business 自動回覆', flow: '營業時間、餐牌自動覆', guard: '收銀', steps: '設快速回覆', setup: 0, fee: 100, weeks: 1 },
      { title: 'AI 覆訊息同負評草稿', ai: 1, tools: 'WhatsApp Business API＋大型語言模型', flow: 'AI 覆查詢 → 負評出草稿 → 人批', guard: '負評同投訴要人批', steps: '入常見問題', setup: 2000, fee: 600, weeks: 2 },
      { title: 'AI 語音覆電話', ai: 1, tools: '語音 AI 電話', flow: 'AI 接電話 → 記外賣單或訂位 → 讀返確認', guard: '聽唔明轉人', steps: '設轉駁', setup: 5000, fee: 2200, weeks: 3 }
    ] },
  /* ── 增加收入 ── */
  { id: 'own', seal: '外', name: '自家外賣', kind: 'earn', who: '收銀',
    desc: '自家 WhatsApp／電話外賣，避開平台抽佣。', effect: '自家外賣單；平台佣金',
    levels: [
      { title: 'WhatsApp 餐牌＋人手接單', ai: 0, tools: 'WhatsApp Business 目錄', flow: '客睇目錄 → 傳訊息 → 收銀抄單', guard: '收銀', steps: '影餐牌相 → 門口貼 QR', setup: 1000, fee: 0, weeks: 1 },
      { title: 'AI 接 WhatsApp 外賣單', ai: 1, tools: 'WhatsApp API＋大型語言模型＋網上付款', flow: 'AI 收單 → 計錢 → 出付款連結 → 入廚房', guard: '冇付款嘅單人手覆', steps: '連 POS → 設自取時間', setup: 3000, fee: 900, weeks: 2 },
      { title: 'AI 語音外賣＋熟客一鍵翻單', ai: 1, tools: '語音 AI＋會員', flow: '熟客打嚟講「老樣」→ AI 落單', guard: 'AI 讀返確認', steps: '連會員', setup: 4000, fee: 2000, weeks: 3 }
    ] },
  { id: 'crm', seal: '會', name: '熟客會員', kind: 'earn', who: '老闆',
    desc: '熟客紀錄、早察覺流失、生日優惠。', effect: '熟客留存；新客變熟客',
    levels: [
      { title: '印仔卡', ai: 0, tools: '紙印仔卡', flow: '每餐一個印', guard: '收銀', steps: '印卡', setup: 500, fee: 100, weeks: 1 },
      { title: 'AI 會員＋流失燈號', ai: 1, tools: '會員系統＋AI 分析', flow: '記到店紀錄 → 熟客少咗嚟亮黃燈 → 老闆決定點做', guard: '優惠由老闆揀', steps: '登記熟客（要同意）', setup: 2000, fee: 700, weeks: 2 },
      { title: 'AI 即時預警＋自動送優惠', ai: 1, tools: '會員系統＋AI', flow: '紅燈即時通知 → 可設自動送優惠', guard: '優惠上限', steps: '設預算', setup: 3000, fee: 1600, weeks: 3 }
    ] },
  { id: 'soc', seal: '影', name: '社交媒體', kind: 'earn', who: '老闆',
    desc: '每日餐牌圖、短片。', effect: '上班族同學生新客',
    levels: [
      { title: '範本出圖', ai: 0, tools: '設計範本（例如 Canva）', flow: '老闆影相 → 套範本 → 出帖', guard: '老闆', steps: '開專頁', setup: 0, fee: 150, weeks: 1 },
      { title: 'AI 出每日餐牌圖同文案', ai: 1, tools: '圖像生成＋大型語言模型', flow: '入今日餐 → AI 出圖同文 → 老闆批 → 出帖', guard: '價錢要人覆（出錯要照價賣）', steps: '入品牌色同字款', setup: 1000, fee: 500, weeks: 2 },
      { title: 'AI 剪短片＋按反應調內容', ai: 1, tools: '影片生成同剪輯 AI', flow: '每週短片 → 睇反應 → 調題材', guard: '老闆批', steps: '影素材', setup: 2000, fee: 1200, weeks: 3 }
    ] },
  { id: 'svc', seal: '服', name: '服務升級', kind: 'earn', who: '樓面',
    desc: '令唔同客群食得舒服啲、叫多啲：雙語餐牌同術語圖解、取號叫位、推介加配。', effect: '遊客消費；等位走客；每位消費',
    levels: [
      { title: '雙語餐牌＋茶記術語圖解', ai: 1, tools: 'AI 翻譯＋圖像生成（例如 DeepL、Canva）', flow: 'AI 將餐牌譯做普通話同英文 → 「走冰」「鴛鴦」「飛沙走奶」配圖解 → 老闆同師傅校 → 印牌同放上 QR 餐牌', guard: '價錢同致敏食材一定要人覆', steps: '影晒餐牌 → 揀十個最多人問嘅術語 → 印牌', setup: 2000, fee: 300, weeks: 1 },
      { title: '加：取號＋WhatsApp 叫位', ai: 1, tools: 'WhatsApp 取號系統＋AI 回覆（例如 WhatsApp Business API）', flow: '客喺門口掃碼取號 → 去附近行吓 → 快到位 WhatsApp 通知 → 部長帶位', guard: '長者可以照舊同部長講，部長幫佢取號', steps: '門口貼取號 QR → 設叫位訊息 → 部長試一星期', setup: 3000, fee: 800, weeks: 2 },
      { title: '加：AI 推介加配＋熟客口味提示', ai: 1, tools: 'POS＋推介模型', flow: '落單時提示「加蛋 +$6」「凍飲 +$3」；樓面平板見到熟客口味（少甜、走蔥）', guard: '每張單最多推一次；長者同唔想被推銷嘅客唔推', steps: '設加配價 → 設唔推名單 → 樓面試兩星期', setup: 4000, fee: 1500, weeks: 3 }
    ] },
  { id: 'price', seal: '價', name: '時段定價', kind: 'earn', who: '老闆',
    desc: '下午茶、晚市淡時優惠、落雨外賣優惠。', effect: '淡時客量；平均消費',
    levels: [
      { title: '固定下午茶餐', ai: 0, tools: '餐牌', flow: '固定時段優惠', guard: '老闆', steps: '印餐牌', setup: 500, fee: 0, weeks: 1 },
      { title: 'AI 建議淡時優惠', ai: 1, tools: 'POS 數據＋AI', flow: 'AI 搵淡時 → 建議優惠 → 老闆揀', guard: '老闆批', steps: '連 POS', setup: 1000, fee: 400, weeks: 2 },
      { title: 'AI 按天氣同人流即時調優惠', ai: 1, tools: 'POS＋天氣數據＋AI', flow: '落雨 → 外賣優惠；淡 → 推下午茶', guard: '設最低價', steps: '設底價', setup: 2000, fee: 1000, weeks: 2 }
    ] },
  { id: 'corp', seal: '到', name: '寫字樓到會', kind: 'earn', who: '老闆',
    desc: '附近寫字樓團體早餐、會議茶點。', effect: '新收入線（佔早餐廚房同人手）',
    levels: [
      { title: '印傳單＋電話接單', ai: 0, tools: '傳單', flow: '派傳單 → 電話接', guard: '老闆', steps: '設到會餐牌', setup: 1500, fee: 0, weeks: 1 },
      { title: 'AI 報價同確認單', ai: 1, tools: '網上表格＋AI 報價', flow: '公司填表 → AI 報價 → 確認 → 排早餐產能', guard: '大單老闆覆', steps: '設最少份數', setup: 2000, fee: 500, weeks: 2 },
      { title: 'AI 搵客＋定期訂單', ai: 1, tools: 'AI 拓客＋自動續單', flow: 'AI 搵附近公司 → 發提案 → 轉定期', guard: '老闆批提案', steps: '設送貨範圍', setup: 3000, fee: 1200, weeks: 3 }
    ] },
  /* ── 慳成本 ── */
  { id: 'waste', seal: '損', name: '損耗追蹤', kind: 'cut', who: '廚房',
    desc: '叉燒、湯底、多士預製量；倒嘢紀錄。', effect: '食材損耗',
    levels: [
      { title: '倒嘢紀錄簿', ai: 0, tools: '紀錄簿', flow: '收工記倒咗乜', guard: '師傅', steps: '放磅', setup: 300, fee: 100, weeks: 1 },
      { title: 'AI 預製量建議', ai: 1, tools: 'AI 預測', flow: '按明日預測出預製量', guard: '師傅可以改', steps: '連入貨數據', setup: 1000, fee: 500, weeks: 2 },
      { title: 'AI 磅＋即時調預製', ai: 1, tools: '智能磅＋AI', flow: '倒嘢即磅 → 調明日', guard: '師傅', steps: '裝磅', setup: 3000, fee: 1100, weeks: 2 }
    ] },
  { id: 'buy', seal: '格', name: '入貨格價', kind: 'cut', who: '老闆',
    desc: '比較批發商同街市價錢。', effect: '食材入貨價',
    levels: [
      { title: '每月問價', ai: 0, tools: '電話', flow: '老闆問兩三間', guard: '老闆', steps: '列供應商', setup: 0, fee: 0, weeks: 1 },
      { title: 'AI 每週格價', ai: 1, tools: 'AI 整理報價', flow: '收報價 → AI 比較 → 建議', guard: '轉供應商要試貨', steps: '入貨品規格', setup: 500, fee: 300, weeks: 1 },
      { title: 'AI 自動揀最平合格貨', ai: 1, tools: 'AI 採購', flow: '按規格同品質紀錄揀', guard: '新供應商要試貨', steps: '設品質紀錄', setup: 1000, fee: 800, weeks: 2 }
    ] },
  { id: 'power', seal: '電', name: '水電煤', kind: 'cut', who: '部長',
    desc: '爐頭、雪櫃、冷氣按時段開關。', effect: '水電煤',
    levels: [
      { title: '智能插座', ai: 0, tools: '智能插座', flow: '定時開關', guard: '雪櫃唔可以關', steps: '裝插座', setup: 3000, fee: 50, weeks: 1 },
      { title: 'AI 按人流開冷氣同爐頭', ai: 1, tools: '能源管理＋AI', flow: '淡時減爐頭、調冷氣', guard: '部長', steps: '裝電錶', setup: 2000, fee: 300, weeks: 2 },
      { title: 'AI 預測＋避高峰', ai: 1, tools: '能源管理＋AI', flow: '預熱避開高峰', guard: '部長', steps: '設排程', setup: 5000, fee: 700, weeks: 2 }
    ] },
  { id: 'train', seal: '訓', name: '新人培訓', kind: 'cut', who: '部長',
    desc: '水吧同樓面 SOP、術語練習。', effect: '新人上手週數；新人落錯單',
    levels: [
      { title: 'SOP 短片', ai: 0, tools: '手機短片', flow: '師傅影示範', guard: '師傅', steps: '影十條片', setup: 2000, fee: 100, weeks: 1 },
      { title: 'AI 問答助手', ai: 1, tools: '大型語言模型＋SOP', flow: '新人問 → AI 答 → 唔識轉師傅', guard: '師傅抽查', steps: '入 SOP', setup: 1000, fee: 400, weeks: 2 },
      { title: 'AI 術語練習＋考核', ai: 1, tools: 'AI 練習', flow: '新人每日練術語 → 考核', guard: '師傅', steps: '入術語表', setup: 1500, fee: 900, weeks: 2 }
    ] }
];
var DEPT = {}; DEPTS.forEach(function (d) { DEPT[d.id] = d; });
var KIND_NAME = { time: '節省時間', earn: '增加收入', cut: '慳成本' };

/* 由 L0 直接跳到目標級：建置費＝中間幾級加埋；週數＝目標級週數＋每跳一級多一週 */
function deployCost(id, from, to) {
  var d = DEPT[id], c = 0;
  for (var i = from; i < to; i++) c += d.levels[i].setup;
  return c;
}
function deployWeeks(id, from, to) {
  if (to <= from) return 0;
  return DEPT[id].levels[to - 1].weeks + Math.max(0, to - from - 1);
}
