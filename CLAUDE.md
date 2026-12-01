# line-art-studio

line-art-animation スキル（プラグイン `line-art-animation@line-art-animation-kit`）で
オリジナルの線画SVGアニメーションを作るプロジェクト。

- 作業はスキルのワークフローに従う（スタイル決定 → 1体/1コーナーを先に作って確認 → 動き → シーン → 検証）。
  参考資料はキット本体 `~/src/line-art-animation/references/` と `examples/`。
- `lib/` はキットからのコピー（MIT）。必要に応じてこのプロジェクト内で改変してよい。
- 実装は `src/`。開発サーバー: `npm run dev`（http://localhost:5174）。
- 検証: `npm run typecheck`、`?debug` で `window.__step(秒)`、`?t=1.25` で時間固定、`?still` で静止。
- `lib/ink.ts` の `run()` は改変済み: OS の「動きを減らす」設定では止めない（このPCの Windows はアニメーション効果オフのため）。
- フレームキャプチャ: `CHROME=~/.local/chromelibs/headless-chrome node scripts/capture.ts "http://localhost:5174/?debug" captures/x 60 30 960 480`
- Node は `~/.local/node/bin`（v24 LTS）。PATH に無い場合は先頭に追加して実行する。
