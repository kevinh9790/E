# 爾達大冒險：森林神殿

以 Phaser 3.90 與 Vite 製作的瀏覽器版 2D 俯視角像素動作冒險遊戲。遊戲使用原創精靈圖、程序繪製場景與 Web Audio 合成音效，可部署成玩家只需開啟網址即可遊玩的靜態網站。

## 本機遊玩

```sh
npm install
npm run dev
```

開啟 Vite 顯示的本機網址，以 WASD／方向鍵移動與面向、J/Z 揮劍、按住 K/X 舉盾、Shift/Space 翻滾、E 互動。靠近石塊按住 R，移動即可推拉。滑鼠左鍵揮劍、按住右鍵舉盾也可使用；滑鼠不再控制角色瞄準。

## 建置網站

```sh
npm ci
npm run build
```

靜態網站檔案會輸出至 `dist/`，可部署到 GitHub Pages 或其他靜態網站服務。GitHub Actions 部署流程位於 `.github/workflows/deploy-site.yml`；首次使用時，須在 GitHub repo 的 Pages 設定選擇 GitHub Actions 作為來源。

## 產生可直接開啟與分享的單檔版

```sh
npm run build:standalone
```

完成後雙擊 `dist/forest-temple.html` 即可遊玩，也可以把這個 HTML 檔傳給其他人。標準網站部署仍可使用 `npm run build` 產生 `dist/` 資料夾，再部署到任何靜態網站主機。

## 製作基準

- Phaser 3.90；鍵盤滑鼠優先，瀏覽器執行。
- 640×384 邏輯畫面、40×24 格房間、16×16 地圖格。
- 死亡會重置整關進度與心之碎片；心之碎片可在重新遊玩時再次取得。
- 戰鬥採用原型調校值：移動速度 112 px/s、劍擊距離 43 px、攻擊冷卻 190 ms、格擋正面角度約 69°、受傷無敵時間 1.25 s。
- 玩家精靈表使用原創 SVG 像素素材；地形、敵人、機關和音效使用程序繪圖／Web Audio 合成。
- 美術與操作基準見 `.scratch/zelda-first-level/art-gameplay-web-spec.md`。

## 目前可玩範圍

入口教學、蝙蝠遭遇、過水石橋與推拉壓板謎題及支線寶箱、德庫樹藤怪、骷髏戰士與頭目鑰匙、森林守護者雙階段戰鬥，以及森林之心通關畫面。
