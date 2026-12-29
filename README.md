# AI 重構茶餐廳

hoslab 非牟利經營模擬遊戲：睇 AI 可以接手香港茶餐廳邊啲工作、要幾錢、邊度一定要人把關。

- 網上玩：https://kenteechow.github.io/ai-cha-cheeng-teng-sim/ （遊戲）、https://kenteechow.github.io/ai-cha-cheeng-teng-sim/sandbox.html （沙盒模擬器）。網站由 `gh-pages` 分支出（入面只有 `dist/` 嘅檔）。
- 本機玩：用瀏覽器開 `dist/standalone.html`（要上網載 three.js）；沙盒係 `dist/sandbox_standalone.html`。
- 而家版本 v0.18.0：3D 經營、17 個 AI 崗位（節省時間、增加收入、慳成本）、傳統對照店、跳轉同存檔位、hoslab 服務展示（用你間舖開局、崗位診斷、成績卡、三分鐘挑戰）、智能設備（剩菜鏡頭等軟硬件配合）、拍片工具、遣散費同保險、財務預測、落雨。每版改咗乜睇 `docs/CHANGELOG.md`。
- 所有數字係示範估算或者有來源（見 `docs/GAME_DATA.md`），唔係投資或者經營建議。

```
python3 build.py
node tests/engine_test.js && node tests/balance_test.js
python3 tests/v18_test.py     # 要 playwright；每版各有一個，見 docs/BALANCE_AND_TESTING.md
```

`tests/run_all.py` 會同時開幾個瀏覽器，冇獨立顯示卡嘅機好慢，唔好喺普通電腦跑。

接手請先睇 `START_HERE.md`。
