# 平衡同測試

## 點跑
```
python3 build.py
node tests/engine_test.js          # 引擎（對數、可重現、跳級、扣分、假期、冇重複函數、冇 AI 牌子名）
node tests/balance_test.js         # 每個開局 × 5 個策略 × 8 個種子，一年
python3 tests/sandbox_smoke.py     # 沙盒：每個開局同分頁、捉錯、截圖
python3 tests/game_smoke.py        # 遊戲：主選單、開局、推一個月、全部面板、參觀隔籬、夜晚、存檔、細畫面
python3 tests/v03_test.py          # AI 部署（撳掣）、事件彈窗、經營策略自動、顧問、請人、限期任務、月結、年結
python3 tests/v04_test.py          # 示範 13 步、三語還原、落手做冇殘留、冇 AI 牌子名
# 之後每版各有一個：v041 v05 v051 v06 v07 v071 v081 v083 v09 v092_reach v10 v11 v12 v121 v122 v13 v14 v15 v16 v17 v18 v19 v20 v22（python3 tests/<名>_test.py）
python3 tests/run_all.py            # 全套同時跑（JOBS=3），寫 tests/logs/<名>.log，失敗自動重跑一次
```

瀏覽器測試要 `pip install playwright && playwright install chromium`；three.js 用 `vendor/three.min.js`（r128），唔使上網。
遊戲測試用 `vendor/three.min.js`（three.js r128，MIT），測試會攔截 cdnjs 網址；想換就設環境變數 `THREE_JS`。

## 規則
- 所有開局「精明老闆」最少有一次達標、唔可以破產。
- 改數值之後一定跑 `balance_test`，回覆用戶時講邊個開局變難。
- 修 bug 先寫重現嘅測試；面板入面唔可以有細捲動區（`game_smoke` 會查）。

## v0.4.0 結果
同 v0.1.0（`game-design-v1.md` 第 10 節）：引擎數值冇改，只加咗事件同玩家動作。
## v0.18 智能設備結果（B 街坊茶記，3 個種子、一年平均，每週）
- 剩菜鏡頭（收碟位款）：照原因做啱約 +$1,600；全部減份量約 −$1,100；裝咗唔理約 −$80（月費）。商用機照原因做啱約 +$450。
- 核對鏡頭約 +$600、智能磅約 +$190、電力監察約 +$220、溫度探頭約 +$20（當保險）。A 一人冰室用智能磅係蝕（−$15）。
- `balance_test` 冇裝設備，結果同 v0.17 一樣，所有開局有得救。
- 瀏覽器測試逐個跑，唔好並行；`v18_test.py` 約 40 秒。
- 2026-12-29 全套逐個跑過一次：`engine_test`、`balance_test`、`game_smoke`、`sandbox_smoke` 同 v03–v18 各版測試全部過（冇用 `run_all.py`）。`v14_test` 有一項過時檢查（v0.16 起同頁多咗「AI 模型」一組掣）已經改好。
## v0.23 顧問
- `v23_test.py` 可以分開跑：`plan`、`week`、`goal`、`lang`、`size`。`plan` 會逐款方案核對「照做之後嘅狀態＝試算嗰個狀態」。
- 引擎冇改，`balance_test` 同 v0.22 一樣。
## v0.19 建議聘請
- `v19_test.py` 可以分開跑：`open`、`hire`、`lang`、`size`（例如 `python3 tests/v19_test.py lang`）；唔寫就全部跑。
- `v12_test` 嘅「B 開局加人應該唔回本」用當刻時間做種子，偶然會失敗（舊碼都係咁），重跑就得。
