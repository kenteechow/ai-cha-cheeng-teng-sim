# START HERE — AI 重構茶餐廳

hoslab 用嚟拍片嘅非牟利經營模擬遊戲：AI 可以接手香港茶餐廳邊啲工作、要幾錢、要幾耐、邊度一定要人把關、AI 接手之後啲人點。

**而家版本：v0.23.0（2026-12-29）。** 每版做咗乜睇 `docs/CHANGELOG.md`（最新喺最頂，有用戶原話）。

## 接手次序
1. `AI_HANDOFF.md`：規則同陷阱（一定要睇）。
2. `HANDOFF.md`：用戶原話、固定要求、每版一行、「想改咩去邊度」。
3. `docs/SKILL_ai-industry-sim-game.md`：用戶嘅製作規範（香港粵語、無 emoji、數字要有來源、每版要交嘅嘢、面板尺寸）。
4. `docs/KNOWN_ISSUES.md`：已知限制，改之前睇吓係咪已經記低。

其他：設計 `game-design-v1.md`（用戶已批）、數據同出處 `docs/GAME_DATA.md`、架構 `docs/ARCHITECTURE.md`、測試 `docs/BALANCE_AND_TESTING.md`、拍片稿 `docs/VIDEO_SCRIPT.md`、音效清單 `docs/SOUND_LIST.md`、訪問問題 `docs/INTERVIEW.md`。

## 開工
```
pip install playwright && playwright install chromium   # 瀏覽器測試用
python3 build.py                                         # 合併 src/ → dist/
node tests/engine_test.js && node tests/balance_test.js
python3 tests/v23_test.py                                # 每版各有一個，見 docs/BALANCE_AND_TESTING.md
```
- 瀏覽器測試一次只跑一個；唔好喺用戶部機跑 `tests/run_all.py`（會同時開幾個瀏覽器，用戶要求唔好）。
- 遊戲：`dist/standalone.html`；沙盒：`dist/sandbox_standalone.html`。直接用瀏覽器開，要上網載 three.js r128（cdnjs）。測試用本機 `vendor/three.min.js`，唔使上網。
- 線上版（GitHub Pages）：遊戲 https://kenteechow.github.io/ai-cha-cheeng-teng-sim/ 、沙盒 https://kenteechow.github.io/ai-cha-cheeng-teng-sim/sandbox.html 。原始碼 https://github.com/kenteechow/ai-cha-cheeng-teng-sim 。
- 推送：`main` 放原始碼；`gh-pages` 只放 `index.html`（＝`dist/standalone.html`）、`sandbox.html`（＝`dist/sandbox_standalone.html`）、`.nojekyll`。GitHub 登入由用戶自己做。
- 另有 claude.ai Artifact 版，連結喺 `HANDOFF.md` 第 4 節（用標「新」嗰兩條）。

## 系統 → 函數
| 系統 | 函數 |
|---|---|
| 推一週 | `shopStep(s)`（`p_engine.js`） |
| AI 帳單 | `stepWithLedger(s)` |
| AI 三級定義、硬件 | `LV_INFO`、`hwCost`（`p_depts.js`）；`hwHTML`、`mergeHTML`（`p_ai.js`） |
| 開局有冇數位化（L1） | `START_L1`（`p_open.js`）、`newShop(op, seed, dig)`、`digHTML`（`p_ui.js`） |
| AI 部署／降級 | `deployAI(s, id, level)`、`cancelDeploy` |
| 一次性收支 | `oneOff(s, 金額, 原因, 類別)` |
| 違例記分 | `addDemerit(s, 分, 原因)` |
| 策略同一年模擬 | `runSim(op, strat, seed, weeks, {ledger, control, tweak})` |
| 目標 | `checkGoal(s)` |
| 回本比較 | `PAYBACK`、`paybackRun`（`p_sim.js`）；畫面 `payHTML`（`p_panels.js`）、沙盒 `tabPay` |
| 每週顧問、辭職風險 | `weeklyAdvice`、`quitRisk`、`adviceHTML`（`p_advice.js`） |
| 「顧問」面板：方案、每週總結、目標進度 | `apOptions`、`apEval`、`apPick`；`sumMake`、`sumTry`；`goalProg`、`goalLine`（`p_advisor.js`） |
| 熟客名單 | `regsWeek`、`regsHTML`（`p_regs.js`） |
| 返回、相關、待處理、名連結、搵功能 | `openPanel`、`panelBack`、`PANEL_REL`（`p_ui.js`）；`todoItems`、`linkNames`、`openFind`、`openKeys`（`p_ux.js`） |
| 存檔位、新手任務 | `slotKey`、`loadSlot`、`saveGame`（`p_game.js`）；`slotsHTML`、`TUT`、`tutTick`（`p_save.js`） |
| hoslab 服務展示 | `HOS_SVC`、`CTA`、`customStart`、`diagStart`、`cardDraw`、`maintHTML`、`CH3`、`openBrand`（`p_hos.js`）；QR `p_qr.js` |
| AI 模型、單據流、遣散費、保險、財務預測 | `modelHTML`、`orderSteps`、`severance`、`claimPay`、`fcData`（`p_real.js`） |
| 落雨 | `rainOf`、`rainOverlap`（`p_engine.js`）；`rainBuild`、`rainFrame`（`p_rain.js`） |
| 智能設備、剩菜鏡頭 | `smFx`、`smPlate`、`plateTruth`、`plateRead`、`smBuy`（`p_smart.js`）；`smartHTML`、`plateHTML`、`smart3D`（`p_smartui.js`） |
| 畫質自動調節 | `gfxApply`、`gfxMeasure`（`p_gfx.js`） |
| 拍片工具 | `filmToggle`、`filmStart`、`filmOverlay`（`p_film.js`） |
| AI 維護同模型（引擎） | `AI_MAINT`、`AI_MODEL`、`aiDrift`、`aiQual`、`aiCount`（`p_engine.js`） |
| 每週保本 | `weekBase`、`renderGoal`（`p_ui.js`） |
| 座位、廚房、設備 | `spaceFx`、`layoutGeom`、`kitPlace`（`p_layout.js`）；面板 `p_space.js` |
| 請人、兼職、替更、排班 | `p_plan.js`（`HIRE_ROLES`、`tempHTML`、`rotaHTML`） |
| 建議聘請 | `recStart`、`recEval`、`recHTML`、`recIdeal`（`p_hirerec.js`） |
| 菜牌、銷售表 | `MENU`、`ADDON`、`menuBase`、`menuPrice`、`menuSell`（`p_menu.js`） |
| 對照店 | `newControl`、`syncControl`、`controlPolicy`（`p_sim.js`） |
| 沙盒 | `sbRender`、`lineChart`、`barChart`、`tornado`、`histogram` |
| 遊戲主循環 | `tick`、`advanceMin`、`closeDay`、`weekEnd`（`p_game.js`） |
| 3D 人物同數字掛鈎 | `liveUpdate`、`seatNew`、`spawnStaff`（`p_live.js`）；尋路 `p_nav.js` |
| 街景、車、夜晚燈光 | `p_street.js`（`makeCar`、`updateCars`、`streetLamp`、`nightFx`） |
| 面板 | `defPanel`、`openPanel`、`renderPanel`（`p_ui.js`） |
| AI 部署面板 | `p_ai.js` |
| 事件 | `EVENTS`、`onWeekStart`、`onWeekEnd`（`p_events.js`） |
| 示範 | `DEMO_STEPS`、`startDemo`（`p_demo.js`，同 `docs/VIDEO_SCRIPT.md` 一齊改） |
| 三語 | `i18nApply`、`trZH`、`trEN`（`p_i18n.js`） |

落手做（`p_hands.js`）已經喺 v0.9.2 按用戶要求刪除，唔好加返。
