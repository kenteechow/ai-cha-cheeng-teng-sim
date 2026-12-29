# AI_HANDOFF — 規則同陷阱（接手 AI 一定要照做，唔可以刪）

## 規則
1. 跟 `ai-industry-sim-game` 規範（用戶嘅 skill；冇呢個 skill 嘅 AI 睇 `docs/SKILL_ai-industry-sim-game.md`）。回覆用香港粵語書面語、繁體、簡短、結論先行。介面唔用 emoji。
2. 每個數字要有來源或者標「示範估算」。事件、日誌、示範字幕唔寫具體 AI 牌子名（AI 面板工具欄可以）。
3. AI 部署分三組：節省時間、增加收入、慳成本；帳單、年結、顧問都要按三組列。
4. 改數值之後跑 `node tests/balance_test.js`；所有開局「精明老闆」要有得救。
5. 每版：CHANGELOG（引用用戶原話）、HANDOFF 最後更新、截圖 `shots/v0xxx_*.png`、zip、同步 Project 文件。
6. 用戶已決定：四個開局照用；落手做已刪（2026-12-03 用戶要求，唔好加返）；唔同上一集連；特殊客第一版唔做。

## 陷阱
1. 壓縮一行嘅 code 中間唔可以插 `//` 註解，用 `/* */`（`build.py` 會檢查）。
2. 頂層函數名全域共用，加之前先 grep；`engine_test` 會查重複。
3. 引擎隨機數只用 `makeRng(s.seed, s.week)` 嘅結果；UI 唔可以用隨機數。
4. 一次性收支一律經 `oneOff`，月帳先對得上（`engine_test` 第 1 組）。
5. `stepWithLedger` 用 JSON clone 跑 counterfactual，狀態一定要 JSON 安全（唔可以放 function）。
6. 唔夠一個鐘嘅時段當冇開；否則收舖前半粒鐘會變成冇廚師嘅時段（v0.1.0 試過）。
7. AI 效果好易過強：每改一個 `FX` 值，用「單獨部署一個崗位」嘅測試睇佢每年值幾多（見 CHANGELOG v0.1.0）。B 開局 AI 淨效益目標每月約 $1.5–2 萬。
8. 想由遊戲影響引擎，用 `s` 上面嘅可選欄位（例如 `s.typhoonDay`、`s.policy.noReplaceRoles`、`s.aiOutage`），冇設定＝預設。
9. 沙盒 `TUNE` 係全域；用 `withTune` 包住，跑完一定還原。
10. 3D 人物數量跟引擎：座位人數＝每分鐘入座 × 坐幾耐；行路代理上限 14 個，快進就即刻入座（`p_live.js`）。
11. HUD 每 0.25 秒重畫：一定用 `setHTML`（內容冇變唔重砌），唔係掣會不停被拆走，撳唔到（v0.2 試過）。
12. CSS 有 `display` 嘅元素要加 `[hidden] { display: none !important }`，唔係 `hidden` 冇效（v0.2 面板試過變空盒）。
13. 唔好開 `renderer.outputEncoding = sRGBEncoding`：r128 冇色彩管理，顏色會變白（v0.2 試過）。
14. 引擎每週預先計好；玩家結構性改動下星期先生效，介面要講明。
15. `advanceMin` 喺彈窗期間唔推時間；測試推時間之前要 `NOPOP = true` 或者處理彈窗。
16. 沙盒同遊戲同一頁：沙盒嘅 data-act 全部用 `sb` 開頭，避免撞名。
17. 選項字數：相差唔多過 4 個字，正確答案唔可以係最長（`v04_test` 會查）。
18. three.js 喺工作區連唔到 cdnjs：測試用 `tests/game_smoke_lib.py` 攔截網址，用本機 `three@0.128.0`。

- 唔好將 function 擺入 `G`（或者 `G.s`）：存檔係 JSON，function 會冇咗，讀檔之後會出錯。要用就存 id，用嘅時候先搵返（例如 `G.chal.ci` → `CHAL[ci]`）。介面鈎一律用 `safeCall` 包住，唔好令時間停。
19. 存檔位：位 1 key 係 `cct-save-v2`（同舊版一樣，舊存檔照讀），位 2、3 係 `cct-save-v2-s2`、`-s3`。`saveGame` 喺主選單背景局、示範（`G.demo`）、三分鐘挑戰（`G.chal3`）唔存。
20. 面板跳轉一律用 `openPanel(id, sub)`（會記返回）；返回自己用 `noHist`。新頁要加 `PANEL_REL['id:sub']` 相關掣。
21. 名連結（`linkNames`）喺 `renderPanel` 之後跑：唔想連就加 `class="nolink"`，或者放喺掣、`.rota` 入面。
22. 用你間舖開局係暫時改 `OPENING[X]` 再 `newGame`，一定要喺 `finally` 還原（`v14_test` 會查）。加新開局欄位要記得 `customMods` 都要諗。
23. AI 維護：`s.aiMaint` 冇設定＝唔會跌（沙盒、平衡測試、舊存檔）；遊戲新局設 `'none'`。效果經 `fxv` → `aiQual` 打折，唔好喺其他地方再乘一次。
24. 崗位診斷每個崗位每級跑 52 週，分批 `setTimeout`；唔好改成一次過跑（會卡住畫面幾秒）。
25. 呢部機冇 GPU：Playwright 預設等候時間係 120 秒（`PW_TIMEOUT`）；全套同時跑會慢，單獨重跑失敗嗰個。
26. 錄片靠包住 `render3D`：每幀 render 完即刻 `drawImage` WebGL canvas。唔好將畫 2D 嘅步驟移去 `requestAnimationFrame` 另一個 callback，否則會錄到黑畫面（冇 `preserveDrawingBuffer`）。
27. 拍片模式嘅鍵盤處理喺 `window` 捕獲階段（`p_film.js`），要喺其他鍵盤處理之前攔截 Esc；加新快捷鍵唔好再用 H。
28. 「本月盈虧（預計）」＝經營盈虧按週數推一個月 ＋ 一次性收支（只計一次）。唔好再將 `oneOff` 放入按比例嗰部分。
29. 辭退彈窗由 `p_real.js` 包住：佢暫時換 `showModal`，喺原本彈窗加遣散費同改「確定辭退」掣。改 `p_plan.js` 嘅 `ACT.fire` 時，掣名「確定辭退」同第一個 `</p>` 要保留。
30. 新事件可以喺後載模組 `EVENTS.push(...)`；`when`、`vars`（最少三個版本）、`ai`、`choices` 照舊格式。
31. 落雨由引擎決定（`rainOf` 純函數，唔可以改用引擎 `rng`，否則所有舊結果次序會變）。畫面只睇逐日紀錄 `rec.rain`，唔好自己再擲。
32. 雨粉只落喺街（z 0–16.6）；改街道闊度要同時改 `RAIN.box` 同 `cz`。慢機（swiftshader 約每秒一幀）測試要自己行 `rainFrame` 幾次，唔好靠等。
33. 智能設備狀態全部喺 `s.sm`（可選；冇就同以前完全一樣，`engine_test` 第 12 組會查）。設備生效週用 `at`，唔好直接改效果；3D 只畫 `at` 到咗嘅。
34. `plateTruth` 係玩家睇唔到嘅真相，介面唔可以直接顯示；只可以經 `plateRead`（有雜訊）、樓面問客同三星期後嘅結果講。
35. 改 `PLATE_ACT` 之後要確認「做啱賺、全部亂減份量蝕」（`engine_test` 第 12 組），唔係就冇咗判斷意義。
36. 加 PointLight 之前諗清楚：Lambert 每盞燈每幀都計，亮度 0 都計。畫質分級喺 `p_gfx.js`，佢包住 `render3D`、`buildWorld`、`openSettings`，要排喺 GAME 最尾。
37. 瀏覽器測試逐個跑，唔好並行（用戶要求）。`game_smoke_lib` 會放慢主循環（約 15 幀）、每 3 秒先真畫一次、用低畫質；要驗每幀畫面（錄片）就用 `open_game(..., render_ms=0)`，要靚圖就設環境變數 `GFX=hi`。
38. AI 每級一定要有 `hw` 或者 `hwNote`，硬件錢要包喺 `setup`（`engine_test` 第 13 組）。L3 一定要貴過、易錯過 L2。`ai: 1` 只係講有冇用 AI 模型，唔等於 agentic。總覽「升級一覽」1100×680 要唔使捲（`v05_test`），長嘢放「硬件配合」頁。
