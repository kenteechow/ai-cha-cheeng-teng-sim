# 架構

單一 HTML。`src/` 分模組，`build.py` 按次序合併成一個 `<script>`，全部係全域變數。
輸出：`dist/index.html`／`dist/standalone.html`（遊戲，three.js r128 由 cdnjs 載入）、`dist/sandbox.html`／`dist/sandbox_standalone.html`（沙盒）。

| 檔案 | 內容 |
|---|---|
| `p_consts.js` | 版本、日曆、公眾假期、隨機數、時段、客群、最低工資 |
| `p_segs.js` | 客群反應：限時宣傳 `PROMOS`、長期優惠 `DEALS`、社交媒體觸及 `SOC_REACH`、服務升級 `SVC_FX`、`segMods`（每個客群嘅過路、次數、消費、流失、肯等）、`ensureShop`（舊存檔補欄位） |
| `p_layout.js` | 座位同空間（純計算，引擎、介面、3D 共用）：廚房 `KIT`／`kitPlace`／`kitValid`／`KVIEW`／`kitTrust`、設備 `EQUIP`、打包位 `PACK`、每週效果 `spaceFx`、`layoutCells`；`SHOP_DIM`、枱款 `TABLES`、通道 `AISLES`、`layoutGeom`（卡位位、中間格、窗邊位）、`layoutValid`、`defaultLayout`、入座率 `layoutFit`／`layoutEff`、舒適度 `layoutExp`、裝修費 `layoutCost`、`ensureLayout` |
| `p_depts.js` | 17 個 AI 崗位（每級工具、流程、把關、費用、週數）、`deployCost`、`deployWeeks` |
| `p_open.js` | 四個開局 |
| `p_engine.js` | 週引擎 `shopStep`（逐日紀錄 `r.days`）、效果表 `FX`、`deployAI`、`stepWithLedger`、`oneOff`、`addDemerit` |
| `p_sim.js` | 策略、`runSim`、`checkGoal`、對照店 |
| `p_sandbox.js` | 沙盒 UI 同 SVG 圖表（`lineChart`、`barChart`、`tornado`、`histogram`） |
| `p_voxel.js` | 材質快取、方塊、招牌字貼圖 |
| `p_3d.js` | 渲染器、鏡頭、日夜燈光、點擊 |
| `p_people.js` | Q 版人物、行路代理 `Agent` |
| `p_nav.js` | 人物尋路（0.2 米格 A*，`navBuild`、`navPath`、`route`） |
| `p_street.js` | 街景、車（`carSedan`／`carMPV`／`carVan`／`carMini`／`carBus`，輪拱 `arched`）、路人、交通燈、街燈、遠處平價樓 `cheapBlock`、夜晚光效 `nightFx` |
| `p_shop.js` | 茶記內部、座位、工作位、剖面 `applyUpper` |
| `p_live.js` | 3D 人物同引擎數字掛鈎 |
| `p_game.js` | 主循環邏輯：週 → 日 → 分鐘、收工、存檔、時間鎖 |
| `p_ui.js` | HUD、dock、面板框架、彈窗、設定、主選單 |
| `p_panels.js` | 生意、員工、財務、日誌、報告 |
| `p_ai.js` | AI 部署面板、AI 試算（舊名顧問）、AI 嘅一日、AI 帳單 |
| `p_events.js` | 事件、經營策略自動、限期任務、月結、目標、挑戰、里程碑、年結 |
| `p_plan.js` | 經營策略面板、員工動作、排班、貸款、收工彈數字 |
| `p_space.js` | 「空間」面板：座位同擺位（用 `p_plan.js` 嘅 `seatHTML`）、廚房（平面圖、設備數量、廚房牆）、設備升級 |
| `p_advice.js` | 每週顧問 `weeklyAdvice`、辭職風險 `quitRisk`、目標欄顧問行 `adviceHTML` |
| `p_hirerec.js` | 員工 › 建議聘請：`recStart`（分批試算）、`recEval`、`recWhy`、`recHTML`、英文字 |
| `p_advisor.js` | 「顧問」面板：方案 `apOptions`、分批試算 `apStart`（結果喺 `AP`，唔入存檔）、每週總結 `sumTry`（包住 `onDayClose`，存 `G.sum`）、目標進度 `goalProg`、英文字 |
| `p_regs.js` | 熟客名單 `REG_POOL`、`regsWeek`、`regsHTML` |
| `p_demo.js` | 示範模式（13 步：保本 → 顧問 → 回本比較 → AI → 熟客 → 員工） |
| `p_i18n.js` | 三語 |
| `p_sound.js` | 聲音 |
| `p_main.js` | 啟動、主循環（只開一個）、建世界、開局、點人物 |
| `p_base.css`、`p_new.css` | token 同樣式（新樣式加喺 `p_new.css` 尾） |

狀態：`G`（一局，可 JSON 存檔；`G.s` 你間舖、`G.ctl` 對照店、`G.wk` 本週引擎結果）、`W3`（3D）、`LV`（3D 人物）、`PANEL`、`SET`（設定）。
擴充用包住舊函數或者 `on*` 鈎（`onWeekStart`、`onDayClose`、`onWeekEnd`、`onMonthEnd`、`weeklyDecisions`）。

回本比較 `PAYBACK`、`paybackRun` 喺 `p_sim.js`（CORE，沙盒同遊戲共用）。菜牌 `MENU`、`ADDON`（跟餐價）喺 `p_menu.js`。
