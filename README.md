# AI 重構茶餐廳

hoslab 非牟利經營模擬遊戲：睇 AI 可以接手香港茶餐廳邊啲工作、要幾錢、邊度一定要人把關。

- v0.12.3：3D 經營遊戲（`dist/standalone.html`，直接用瀏覽器開，要上網載 three.js）同沙盒模擬器（`dist/sandbox_standalone.html`）。
- 所有數字係示範估算或者有來源（見 `docs/GAME_DATA.md`），唔係投資或者經營建議。

```
python3 build.py
node tests/engine_test.js && node tests/balance_test.js
python3 tests/game_smoke.py   # 要 playwright；其餘測試見 docs/BALANCE_AND_TESTING.md
```

接手請先睇 `START_HERE.md`。
