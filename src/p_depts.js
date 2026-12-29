/* p_depts.js — AI 崗位（三組，17 個）。費用同效果全部係示範估算。
   三級定義（v0.20）：L1 數位化（紙同口頭變電子，大部分餐廳已經有）；L2 自動化（流程固定，AI 最多做其中一步）；
   L3 Agentic（AI 自己睇情況、決定下一步、跨系統做嘢，超出界線就問人）。
   levels[i] = L(i+1)：{title, ai, tools, flow, guard, steps, setup, fee, weeks, hw, hwNote}
   hw = [[名, 幾多件, 單價, 點解要]]：升到嗰級要新增嘅硬件，已經包喺 setup 入面；空＝唔使加，hwNote 講用返乜。
   ai = 1：嗰級有用 AI 模型（影響模型價錢同準確度），唔等於 agentic。
   fee = 每月月費（基本），部分崗位按用量加（見 aiFeeOf）。 */
var LV_INFO = [null,
  { name: '數位化', text: '紙同口頭變電子紀錄，大部分餐廳已經有。人睇、人決定、人做。' },
  { name: '自動化', text: '跟你定好嘅規則自動行，AI 最多做其中一步。遇到例外就停低搵人。' },
  { name: 'Agentic', text: 'AI 自己睇情況、決定下一步、跨幾個系統做埋。超出你定嘅界線就要問人；成本同出錯機會都高啲。' }];
var DEPTS = [
  /* ── 節省時間 ── */
  { id: 'ord', seal: '落', name: '落單', kind: 'time', who: '樓面',
    desc: '客人落單、改單、備註（少甜、走冰、茶走）。', effect: '樓面每位客落單時間；落錯單；長者體驗',
    levels: [
      { title: '平板落單＋自動印單', ai: 0, tools: 'POS 平板（例如 Eats365、iChef）', flow: '樓面撳平板 → 廚房同水吧自動出單 → 收銀對數', guard: '樓面口頭覆單', steps: '入餐牌 → 設廚房／水吧打印機 → 樓面練一日', setup: 8000, fee: 600, weeks: 1,
        hw: [['落單平板', 2, 2000, '樓面拎住落單'], ['廚房／水吧打印機', 2, 1500, '即刻印單，唔使行入廚房']], hwNote: '' },
      { title: '客掃碼自助落單，備註自動轉選項', ai: 1, tools: 'QR 落單系統（例如 DimOrder、Eats365 QR）＋大型語言模型解備註', flow: '客掃碼揀餐 → 少甜、走冰變標準選項 → 自動出單 → 長者照人手', guard: '睇唔明嘅備註（例如「同上次一樣」）轉人覆', steps: '每枱 QR 牌 → 餐牌加圖 → 設「長者可以照舊叫人落單」', setup: 5000, fee: 1200, weeks: 2,
        hw: [['枱面 QR 牌', 20, 30, '每枱一個，防水防油'], ['商用 Wi-Fi 路由器', 1, 1200, '午市幾十部電話一齊上網都唔斷']], hwNote: '' },
      { title: 'AI 落單助理：聽、追問、覆單', ai: 1, tools: '語音辨識＋大型語言模型（例如 Whisper、Google 語音 API）', flow: '客講 → AI 寫單 → 唔清楚就追問「凍定熱？」、售罄就提議替代 → 讀返 → 樓面確認先出單；樓面揀返熟客，AI 帶出「老樣」', guard: '樓面撳確認先出單；AI 唔可以自己改價或者送嘢', steps: '樓面配耳機咪 → 試聽午市嘈音 → 錄熟客老樣（要客同意）→ 試行一星期', setup: 12000, fee: 2800, weeks: 3,
        hw: [['降噪耳機咪', 2, 1500, '午市好嘈，普通電話咪會聽錯']], hwNote: '' }
    ] },
  { id: 'kds', seal: '廚', name: '出單排序', kind: 'time', who: '廚房',
    desc: '廚房同水吧出單次序、邊張單可以一齊炒。', effect: '廚房效率；出餐等候；重炒',
    levels: [
      { title: '廚房顯示屏', ai: 0, tools: '廚房顯示屏（KDS）', flow: '單入屏 → 師傅自己睇、自己排 → 撳完成', guard: '師傅自己排', steps: '裝屏 → 連 POS', setup: 6000, fee: 400, weeks: 1,
        hw: [['防油顯示屏連掛架', 2, 2800, '廚房、水吧各一個，代替紙單']], hwNote: '' },
      { title: '自動排次序，只併未落鑊嘅同款單', ai: 1, tools: 'KDS＋排程規則', flow: '師傅落鑊就撳「開始」→ 嗰張單鎖住 → 系統只將仲未開始嘅同款單排埋一鑊，每鑊有份數上限 → 師傅撳完成', guard: '師傅可以拆單、拖次序；唔記得撳「開始」系統就會估錯', steps: '入每款菜嘅工序時間同每鑊上限 → 師傅練撳「開始」→ 試兩星期', setup: 5000, fee: 900, weeks: 2,
        hw: [['爐頭按鈕（開始／完成）', 2, 1500, '一般顯示屏只知「完成」，要加「開始」先知邊張單已經落鑊']], hwNote: '' },
      { title: 'AI 睇住爐頭，邊做邊改計劃', ai: 1, tools: 'KDS＋影像辨識＋AI 代理', flow: '鏡頭認到邊隻鑊炒緊乜、炒到邊 → AI 重排未落鑊嘅單、預先叫備料 → 塞爐就通知樓面同客講要等幾耐', guard: '鏡頭冇把握就問師傅；熟未熟、可唔可以出餐一定由師傅決定', steps: '裝鏡頭同主機 → 影兩星期教佢認菜 → 每日收舖抹鏡 → 師傅覆核先放手', setup: 18000, fee: 2600, weeks: 4,
        hw: [['爐頭上方耐熱防油鏡頭', 2, 3000, '睇邊隻鑊用緊、炒緊乜；有油煙蒸氣，會認錯'], ['廚房運算主機', 1, 6000, '影片喺舖頭即場計，唔使上載'], ['高溫位置拉線安裝', 1, 2000, '要避開爐火同抽油煙機']], hwNote: '' }
    ] },
  { id: 'rota', seal: '排', name: '排更', kind: 'time', who: '老闆',
    desc: '排更、休息日、法定假日補假、加班。', effect: '老闆排更時間；繁忙時段人手',
    levels: [
      { title: '電子排更表', ai: 0, tools: '試算表範本', flow: '老闆填表 → 傳去員工群組', guard: '老闆', steps: '入員工返工日', setup: 0, fee: 150, weeks: 1,
        hw: [], hwNote: '用返老闆部電話或者電腦' },
      { title: '按人流同法例自動排更', ai: 1, tools: '排更軟件＋人流預測', flow: '每星期按上星期人流出更表 → 自動檢查休息日同補假 → 老闆批', guard: '老闆批先出', steps: '入勞工假 → 入每人限制', setup: 2000, fee: 500, weeks: 1,
        hw: [['打卡平板', 1, 1500, '要有真實返工時間，先計到加班同補假']], hwNote: '' },
      { title: 'AI 調更助理：有人請假自己搵人頂', ai: 1, tools: '排更軟件＋AI 代理', flow: '有人請病假 → AI 計邊個啱、逐個問 → 有人應承就改更表 → 老闆批；加班過多就提早預警', guard: '加班、調更要老闆批；唔可以迫員工返工', steps: '設搵人次序同加班上限 → 設預警', setup: 3000, fee: 1200, weeks: 2,
        hw: [], hwNote: '用返 L2 打卡平板；AI 用 WhatsApp 問人' }
    ] },
  { id: 'stock', seal: '貨', name: '入貨盤點', kind: 'time', who: '老闆',
    desc: '每日入貨、盤點、雪櫃同乾貨倉。', effect: '老闆入貨時間；缺貨',
    levels: [
      { title: '電子存貨表', ai: 0, tools: '試算表', flow: '收工用電話點貨 → 睇表打電話落單', guard: '老闆', steps: '列晒貨品同安全存量', setup: 0, fee: 200, weeks: 1,
        hw: [], hwNote: '用返電話點貨' },
      { title: '低過存量自動出入貨單', ai: 1, tools: '庫存軟件＋預測模型', flow: '賣一碟就扣一碟料 → 按天氣、日子計明日用量 → 出入貨單 → 老闆改 → 發供應商', guard: '老闆批單；每星期要人手點一次貨，唔係個數會越走越遠', steps: '入每款菜用料 → 入三個月用量 → 設供應商', setup: 3000, fee: 800, weeks: 2,
        hw: [['標籤打印機連掃描器', 1, 1500, '每箱貨貼日期標籤，一掃就入數']], hwNote: '' },
      { title: 'AI 採購助理：落單、追貨、搵替代', ai: 1, tools: '庫存軟件＋AI 代理＋WhatsApp 商業 API', flow: 'AI 睇存量同預測 → 同供應商落單 → 冇貨就問第二間或者提議改餐 → 收貨對數', guard: '大單（超過平時 1.5 倍）同新供應商要老闆批', steps: '供應商同意用 WhatsApp 落單 → 設每日上限', setup: 5500, fee: 1800, weeks: 3,
        hw: [['收貨連線磅', 1, 1800, 'AI 睇唔到實物，要磅重先對到有冇短秤']], hwNote: '' }
    ] },
  { id: 'acct', seal: '數', name: '帳目日結', kind: 'time', who: '老闆',
    desc: '日結、對平台結算、八達通同現金。', effect: '老闆帳目時間；漏數',
    levels: [
      { title: '收銀機電子日結', ai: 0, tools: 'POS 日結報表', flow: '收工出報表 → 入簿', guard: '老闆', steps: '設付款方式', setup: 0, fee: 300, weeks: 1,
        hw: [], hwNote: '用返現有收銀機' },
      { title: '自動對數', ai: 1, tools: '雲端會計（例如 Xero）＋自動對帳', flow: '平台結算、八達通、銀行自動入數 → 逐條對 → 對唔上就標紅', guard: '異常老闆睇；現金仍然要人手數', steps: '連銀行同平台報表', setup: 2000, fee: 700, weeks: 2,
        hw: [], hwNote: '用電話影單據就得' },
      { title: 'AI 帳務助理：查差額、追數、備文件', ai: 1, tools: '雲端會計＋AI 代理', flow: '對唔上就自己翻單搵原因 → 寫好信追平台 → 月尾備強積金、年尾備報稅文件', guard: '過數、報稅一定要老闆撳；會計師年結', steps: '設員工資料 → 設 AI 只可以睇、唔可以過數', setup: 3000, fee: 1500, weeks: 2,
        hw: [], hwNote: '純軟件，唔使加嘢' }
    ] },
  { id: 'hyg', seal: '衛', name: '衛生紀錄', kind: 'time', who: '部長',
    desc: '雪櫃溫度、清潔紀錄、巡查文件。', effect: '紀錄時間；扣分風險；雪櫃壞咗早知',
    levels: [
      { title: '電子檢查表', ai: 0, tools: '電話表格', flow: '人手探溫 → 用電話剔清潔表、影相', guard: '部長', steps: '將紙本表變做電話表格', setup: 300, fee: 0, weeks: 1,
        hw: [['手持探溫針', 1, 250, '每日人手量雪櫃同熱食']], hwNote: '' },
      { title: '溫度自動記錄，超標即響', ai: 1, tools: 'IoT 溫度感應器＋提醒', flow: '感應器每幾分鐘記一次 → 超標即時通知 → 清潔未做自動提醒', guard: '清潔一定要人做', steps: '每個雪櫃裝感應器', setup: 4000, fee: 350, weeks: 1,
        hw: [['雪櫃溫度感應器', 4, 600, '每個雪櫃、冰格一粒'], ['感應器接收器', 1, 800, '收齊數據上網']], hwNote: '' },
      { title: 'AI 衛生助理：搵原因、叫維修、備文件', ai: 1, tools: '感應器＋AI 代理', flow: '溫度異常 → AI 分辨係冇閂門定壓縮機壞 → 通知人搬貨、約維修 → 巡查前備齊文件', guard: '搬貨、清潔、掉唔掉食物由部長決定；維修費要老闆批', steps: '設清潔清單 → 設維修電話', setup: 3500, fee: 900, weeks: 2,
        hw: [['雪櫃門感應器', 4, 250, '分到係冇閂好門定係壞機'], ['雪櫃電流感應器', 4, 200, '壓縮機轉差可以早幾日知']], hwNote: '' }
    ] },
  { id: 'msg', seal: '覆', name: '電話同訊息', kind: 'time', who: '收銀',
    desc: '覆電話、WhatsApp、訂位、外賣查詢、負評。', effect: '收銀被打斷時間；回覆等候',
    levels: [
      { title: 'WhatsApp 商業帳號＋預設回覆', ai: 0, tools: 'WhatsApp Business 自動回覆', flow: '營業時間、餐牌自動覆', guard: '收銀', steps: '設快速回覆', setup: 0, fee: 100, weeks: 1,
        hw: [], hwNote: '用返舖頭部電話' },
      { title: '自動覆常見問題，負評出草稿', ai: 1, tools: 'WhatsApp Business API＋大型語言模型', flow: '訊息自動分類 → 常見問題即覆 → 負評出草稿 → 人批', guard: '負評同投訴要人批', steps: '入常見問題', setup: 2000, fee: 600, weeks: 2,
        hw: [], hwNote: '純軟件，唔使加嘢' },
      { title: 'AI 接線助理：接電話、訂位、跟進', ai: 1, tools: '語音 AI 電話＋AI 代理', flow: 'AI 接電話 → 查有冇位 → 訂位或者記外賣單 → 讀返確認 → 遲到會打去問', guard: '聽唔明、投訴、客人發火即刻轉人', steps: '設轉駁 → 開場講明係 AI', setup: 5000, fee: 2200, weeks: 3,
        hw: [['網絡電話轉換器', 1, 1200, '將舖頭固網電話接去 AI']], hwNote: '' }
    ] },
  /* ── 增加收入 ── */
  { id: 'own', seal: '外', name: '自家外賣', kind: 'earn', who: '收銀',
    desc: '自家 WhatsApp／電話外賣，避開平台抽佣。', effect: '自家外賣單；平台佣金',
    levels: [
      { title: 'WhatsApp 餐牌＋人手接單', ai: 0, tools: 'WhatsApp Business 目錄', flow: '客睇目錄 → 傳訊息 → 收銀抄單', guard: '收銀', steps: '影餐牌相 → 門口貼 QR', setup: 1000, fee: 0, weeks: 1,
        hw: [['門口 QR 海報', 2, 150, '等客掃到你個 WhatsApp']], hwNote: '' },
      { title: '自動收單、收錢、入廚房', ai: 1, tools: 'WhatsApp API＋大型語言模型＋網上付款', flow: '客傳單 → 轉做標準單 → 計錢 → 出付款連結 → 俾咗錢先入廚房', guard: '冇付款、睇唔明嘅單轉人手', steps: '連 POS → 設自取時間', setup: 4000, fee: 900, weeks: 2,
        hw: [['外賣單／貼紙打印機', 1, 1500, '每袋貼名同時間，唔會派錯']], hwNote: '' },
      { title: 'AI 外賣助理：傾到落單、夾時間', ai: 1, tools: '語音 AI＋會員＋AI 代理', flow: '熟客講「老樣」→ AI 查售罄同廚房塞唔塞 → 提議替代、夾自取時間 → 落單 → 遲咗主動通知', guard: 'AI 讀返確認；退款要人批', steps: '連會員 → 設每小時最多幾多單', setup: 4000, fee: 2000, weeks: 3,
        hw: [], hwNote: '用返 L2 打印機；接電話用返舖頭條線' }
    ] },
  { id: 'crm', seal: '會', name: '熟客會員', kind: 'earn', who: '老闆',
    desc: '熟客紀錄、早察覺流失、生日優惠。', effect: '熟客留存；新客變熟客',
    levels: [
      { title: '電子印仔卡', ai: 0, tools: '電話號碼印仔', flow: '每餐報電話儲一個印', guard: '收銀', steps: '設印仔規則 → 印登記牌', setup: 500, fee: 100, weeks: 1,
        hw: [['櫃面登記 QR 牌', 2, 100, '客自己掃碼登記']], hwNote: '' },
      { title: '自動流失燈號', ai: 1, tools: '會員系統＋分析規則', flow: '記到店紀錄 → 熟客少咗嚟自動亮黃燈 → 老闆決定點做', guard: '優惠由老闆揀', steps: '登記熟客（要同意）', setup: 2500, fee: 700, weeks: 2,
        hw: [['櫃面會員掃碼器', 1, 900, '埋單順手掃，唔使人手打電話號碼']], hwNote: '' },
      { title: 'AI 熟客助理：估原因、揀做法、睇結果', ai: 1, tools: '會員系統＋AI 代理', flow: '紅燈 → AI 睇佢以前食乜、幾時嚟、上次等咗幾耐 → 喺預算內揀優惠或者叫老闆打電話 → 睇佢有冇返嚟，冇效就停', guard: '每月優惠上限；客話唔要就唔可以再傳', steps: '設預算 → 設每人最多幾耐傳一次', setup: 3000, fee: 1600, weeks: 3,
        hw: [], hwNote: '純軟件，唔使加嘢' }
    ] },
  { id: 'soc', seal: '影', name: '社交媒體', kind: 'earn', who: '老闆',
    desc: '每日餐牌圖、短片。', effect: '上班族同學生新客',
    levels: [
      { title: '範本出圖', ai: 0, tools: '設計範本（例如 Canva）', flow: '老闆影相 → 套範本 → 出帖', guard: '老闆', steps: '開專頁', setup: 500, fee: 150, weeks: 1,
        hw: [['電話腳架連補光燈', 1, 350, '食物相夠光先靚']], hwNote: '' },
      { title: '自動出每日餐牌圖', ai: 1, tools: '圖像範本＋大型語言模型', flow: '由 POS 攞今日餐同價錢 → 自動套圖同寫文 → 老闆批 → 定時出帖', guard: '價錢要人覆（出錯要照價賣）；食物相用真相，唔用 AI 畫', steps: '入品牌色同字款 → 影晒招牌菜', setup: 1000, fee: 500, weeks: 2,
        hw: [], hwNote: '用返 L1 影嘅相' },
      { title: 'AI 小編：定題材、剪片、睇反應再改', ai: 1, tools: '影片剪輯 AI＋AI 代理', flow: 'AI 定每週題材 → 叫你影邊幾段 → 剪片 → 睇反應 → 下週改題材', guard: '每條片老闆批先出；員工同客人入鏡要同意', steps: '影素材 → 設唔可以講嘅嘢', setup: 2500, fee: 1200, weeks: 3,
        hw: [['無線咪連手持穩定器', 1, 1200, '舖頭嘈，片要收到人聲']], hwNote: '' }
    ] },
  { id: 'svc', seal: '服', name: '服務升級', kind: 'earn', who: '樓面',
    desc: '令唔同客群食得舒服啲、叫多啲：雙語餐牌同術語圖解、取號叫位、推介加配。', effect: '遊客消費；等位走客；每位消費',
    levels: [
      { title: '雙語電子餐牌＋茶記術語圖解', ai: 0, tools: '翻譯軟件＋設計範本（例如 DeepL、Canva）', flow: '餐牌譯做普通話同英文 → 「走冰」「鴛鴦」「飛沙走奶」配圖解 → 老闆同師傅校 → 印牌同放上 QR 餐牌', guard: '價錢同致敏食材一定要人覆', steps: '影晒餐牌 → 揀十個最多人問嘅術語 → 印牌', setup: 2000, fee: 300, weeks: 1,
        hw: [['雙語枱牌', 20, 40, '每枱一塊，遊客唔使逐個問']], hwNote: '' },
      { title: '加：自動取號叫位', ai: 1, tools: 'WhatsApp 取號系統（例如 WhatsApp Business API）', flow: '客喺門口取號 → 去附近行吓 → 快到位自動 WhatsApp 通知 → 部長帶位', guard: '長者可以照舊同部長講，部長幫佢取號', steps: '門口擺取號機 → 設叫位訊息 → 部長試一星期', setup: 4000, fee: 800, weeks: 2,
        hw: [['門口取號平板連票機', 1, 2800, '冇電話或者唔想俾號碼嘅客都攞到飛']], hwNote: '' },
      { title: '加：AI 樓面助理，睇情況先推介', ai: 1, tools: 'POS＋AI 代理', flow: 'AI 睇呢枱客口味、廚房塞唔塞、有乜貨要清 → 決定推唔推、推乜（「加蛋 +$6」）→ 樓面自己決定講唔講', guard: '每張單最多推一次；長者同唔想被推銷嘅客唔推', steps: '設加配價 → 設唔推名單 → 樓面試兩星期', setup: 5000, fee: 1500, weeks: 3,
        hw: [['樓面手提機', 1, 2000, '樓面行到枱邊就睇到提示']], hwNote: '' }
    ] },
  { id: 'price', seal: '價', name: '時段定價', kind: 'earn', who: '老闆',
    desc: '下午茶、晚市淡時優惠、落雨外賣優惠。只郁優惠，唔加原價。', effect: '淡時客量；平均消費',
    levels: [
      { title: 'POS 固定下午茶價', ai: 0, tools: 'POS 時段價', flow: '夠鐘自動轉下午茶價', guard: '老闆', steps: '設時段同價錢 → 印餐牌', setup: 500, fee: 0, weeks: 1,
        hw: [], hwNote: '用返收銀機' },
      { title: '淡時自動開優惠', ai: 1, tools: 'POS 數據＋規則', flow: '老闆定條件（例如下午茶連續半個鐘少過三成枱）→ 夠條件自動出優惠 → 返旺就停', guard: '條件同折扣由老闆定', steps: '連 POS → 設條件', setup: 1000, fee: 400, weeks: 2,
        hw: [], hwNote: '優惠出喺 QR 餐牌同 WhatsApp' },
      { title: 'AI 優惠助理：試、比較、再調', ai: 1, tools: 'POS＋天氣數據＋AI 代理', flow: 'AI 睇天氣、人流、剩貨 → 揀今日優惠 → 改門口屏 → 計有冇多賺 → 冇效就換', guard: '設最低價；已落單嘅客照原先講好嘅價', steps: '設底價 → 設每日最多改兩次', setup: 5500, fee: 1000, weeks: 2,
        hw: [['門口電子餐牌屏', 1, 3500, '優惠臨時改，門口個價一定要同步']], hwNote: '' }
    ] },
  { id: 'corp', seal: '到', name: '寫字樓到會', kind: 'earn', who: '老闆',
    desc: '附近寫字樓團體早餐、會議茶點。', effect: '新收入線（佔早餐廚房同人手）',
    levels: [
      { title: '網上到會餐牌＋表格', ai: 0, tools: '網上表格', flow: '公司填表 → 老闆打電話覆', guard: '老闆', steps: '設到會餐牌 → 印傳單', setup: 1500, fee: 0, weeks: 1,
        hw: [['保溫送餐箱', 2, 600, '十幾份早餐送到仲熱']], hwNote: '' },
      { title: '自動報價同排產能', ai: 1, tools: '網上表格＋報價規則', flow: '公司填表 → 按份數自動報價 → 撞正早市做唔切就建議第二個鐘 → 確認', guard: '大單老闆覆', steps: '設最少份數 → 設早市最多做幾多份', setup: 2000, fee: 500, weeks: 2,
        hw: [], hwNote: '純軟件，唔使加嘢' },
      { title: 'AI 到會營業員：搵客、跟進、續單', ai: 1, tools: 'AI 代理＋公開公司資料', flow: 'AI 搵附近公司 → 寫提案 → 老闆批 → 跟進 → 食完問意見 → 傾定期單', guard: '老闆批提案同折扣；對方話唔要就唔再搵', steps: '設送貨範圍 → 設每週最多聯絡幾多間', setup: 4500, fee: 1200, weeks: 3,
        hw: [['保溫送餐箱', 2, 600, '單多咗要多兩個輪住用'], ['摺疊手推車', 1, 400, '一次送到幾間']], hwNote: '' }
    ] },
  /* ── 慳成本 ── */
  { id: 'waste', seal: '損', name: '損耗追蹤', kind: 'cut', who: '廚房',
    desc: '叉燒、湯底、多士預製量；倒嘢紀錄。', effect: '食材損耗',
    levels: [
      { title: '電子倒嘢紀錄', ai: 0, tools: '電話表格', flow: '收工磅重 → 用電話記倒咗乜', guard: '師傅', steps: '放磅喺廚餘桶側邊', setup: 500, fee: 100, weeks: 1,
        hw: [['防水電子磅', 1, 350, '記重量，唔好靠估']], hwNote: '' },
      { title: '自動計明日預製量', ai: 1, tools: '銷售預測', flow: '按明日預測同倒嘢紀錄 → 出預製表', guard: '師傅可以改', steps: '連銷售同入貨數據', setup: 1000, fee: 500, weeks: 2,
        hw: [], hwNote: '用返 L1 個磅' },
      { title: 'AI 損耗助理：認到倒乜、搵原因、改計劃', ai: 1, tools: '影像辨識＋AI 代理', flow: '倒嘢即影即磅 → AI 認係乜 → 分係備多咗定炒壞咗 → 改明日備料同入貨', guard: '師傅覆核；認唔到嘅由人揀', steps: '裝磅同鏡頭 → 影兩星期教佢認', setup: 5500, fee: 1100, weeks: 3,
        hw: [['廚餘桶連線磅', 1, 1800, '一倒就記，唔使等收工'], ['桶上方鏡頭', 1, 1200, '磅只知幾重，要鏡頭先知倒咗乜']], hwNote: '' }
    ] },
  { id: 'buy', seal: '格', name: '入貨格價', kind: 'cut', who: '老闆',
    desc: '比較批發商同街市價錢。', effect: '食材入貨價',
    levels: [
      { title: '電子價目表', ai: 0, tools: '試算表', flow: '老闆問兩三間 → 入表比較', guard: '老闆', steps: '列供應商', setup: 0, fee: 0, weeks: 1,
        hw: [], hwNote: '用返電話或者電腦' },
      { title: '每週自動格價', ai: 1, tools: '報價整理軟件', flow: '供應商傳報價 → 自動拆做同一單位 → 標出貴過平時嘅貨', guard: '轉唔轉供應商由老闆決定', steps: '入貨品規格', setup: 500, fee: 300, weeks: 1,
        hw: [], hwNote: '報價單用電話影低就得' },
      { title: 'AI 格價助理：問價、還價、安排試貨', ai: 1, tools: 'AI 代理', flow: 'AI 逐間問價 → 用過往價錢還價 → 揀兩三間叫樣板 → 師傅試完先建議轉', guard: '新供應商一定要試貨、睇牌照同單據；老闆拍板', steps: '設品質要求 → 設唔可以掂嘅貨源', setup: 1000, fee: 800, weeks: 2,
        hw: [], hwNote: '純軟件，唔使加嘢' }
    ] },
  { id: 'power', seal: '電', name: '水電煤', kind: 'cut', who: '部長',
    desc: '冷氣、熱水爐、燈、抽風按時段開關。爐火唔交俾系統控制。', effect: '水電煤',
    levels: [
      { title: '智能電錶，睇到邊樣食電', ai: 0, tools: '智能插座＋電箱感應夾', flow: '電話睇每部機用幾多電 → 人手熄', guard: '雪櫃唔可以關', steps: '裝感應夾同插座', setup: 3000, fee: 50, weeks: 1,
        hw: [['智能插座', 6, 250, '細電器逐部睇'], ['電箱感應夾', 1, 1000, '睇到冷氣、雪櫃等大機']], hwNote: '' },
      { title: '按時段同人流自動開關', ai: 1, tools: '能源管理軟件', flow: '淡時調高冷氣、收舖自動熄燈同熱水爐', guard: '爐火一定要人開人熄；雪櫃唔入自動名單', steps: '設時段同溫度', setup: 3500, fee: 300, weeks: 2,
        hw: [['冷氣連線控制器', 2, 900, '遙控到冷氣溫度'], ['熱水爐／抽風時間掣', 2, 500, '要持牌電工裝']], hwNote: '' },
      { title: 'AI 能源助理：預先調、搵出食電機', ai: 1, tools: '能源管理＋AI 代理', flow: 'AI 睇天氣同訂位預先調冷氣 → 發現邊部機用電異常 → 查原因、約維修報價', guard: '維修費老闆批；食物安全行先，唔為慳電郁雪櫃', steps: '設溫度上下限 → 設維修電話', setup: 5000, fee: 700, weeks: 2,
        hw: [['室內溫濕度感應器', 4, 300, '樓面唔同角落冷熱唔同'], ['單機電流感應器', 4, 350, '逐部大機睇，先知邊部老化']], hwNote: '' }
    ] },
  { id: 'train', seal: '訓', name: '新人培訓', kind: 'cut', who: '部長',
    desc: '水吧同樓面 SOP、術語練習。', effect: '新人上手週數；新人落錯單',
    levels: [
      { title: 'SOP 短片', ai: 0, tools: '手機短片', flow: '師傅影示範 → 新人自己睇', guard: '師傅', steps: '影十條片', setup: 2000, fee: 100, weeks: 1,
        hw: [['電話腳架', 1, 200, '兩隻手做嘢都影到']], hwNote: '' },
      { title: '自動派課、測驗同問答', ai: 1, tools: '大型語言模型＋SOP', flow: '按崗位每日派片同測驗 → 新人問就答 → 唔識轉師傅', guard: '師傅抽查', steps: '入 SOP → 每片出三題', setup: 2500, fee: 400, weeks: 2,
        hw: [['後廚平板連防水套', 1, 1500, '手濕都睇到，唔使掂自己電話']], hwNote: '' },
      { title: 'AI 師傅仔：睇你錯邊度，度身教', ai: 1, tools: 'AI 代理＋落單紀錄', flow: 'AI 睇新人落錯咩單 → 出針對練習 → 扮客人練術語 → 同師傅講邊樣要親手教', guard: '手勢、火候師傅親手教；過唔過試用由老闆決定', steps: '入術語表 → 連落單紀錄', setup: 2500, fee: 900, weeks: 2,
        hw: [['練習耳機咪', 1, 600, '扮客人對答，練聽術語']], hwNote: '' }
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
/* 升到嗰級新增嘅硬件總價（已包喺建置費） */
function hwCost(L) { return (L.hw || []).reduce(function (a, x) { return a + x[1] * x[2]; }, 0); }
