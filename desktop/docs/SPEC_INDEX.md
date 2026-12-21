# Nect 仕様索引（SPEC_INDEX）

_更新: 2026-12-21（`main` `56608b18` / PR #373 時点）。_

Nect の仕様・設計決定・実装契約の正本（Single Source of Truth: SSOT）は Git リポジトリ `46slv/Nect` である。Notion 側の過去ページ（製品仕様・開発ホーム、Completion Master Brief、DEC-47 等）は 2026-12-21 以降 **参照専用アーカイブ** であり、現行仕様の判断に使わない。

## 入口と読み方

| 順  | ドキュメント                             | 役割                                                                                            |
| --- | ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | [START_HERE.md](../../START_HERE.md)     | 権限・SSOT 宣言・運用ルール・開始手順                                                           |
| 2   | [CURRENT_GOAL.md](../../CURRENT_GOAL.md) | 現在の Mission checkpoint、2026-12-21 時点の完了済み到達点、次フェーズ候補                      |
| 3   | **本書（desktop/docs/SPEC_INDEX.md）**   | 現行の正規仕様（Active Canonical Docs）と個別機能詳細・過去記録（Reference / Historical）の索引 |

現行仕様を変える作業では、関連する Active Canonical Docs と `CURRENT_GOAL.md` を同じ PR（または直後の追随 PR）で更新する。数値・形状・tool set・禁止事項は所有 doc の表へ置き、コードのコメントだけに残さない。コード・テスト・実行時観測は証拠であり、契約そのものではない。衝突を見つけたら正本側を更新して整合させる。

`desktop/docs/` は 222 本超の文書を持つが、**通常の読者は Tier A だけ読めば現行 Nect を把握できる**。Tier B は個別機能の現行詳細契約、Tier C は設計検討・試作・受入レシート・過去スナップショットであり、現行仕様として引用する場合は Tier A/B の該当契約とコード・テストで裏取りする。

## Tier A — Active Canonical Docs（現行の正規仕様）

### 入口・全体・ルール

| ドキュメント                             | 所有範囲                                                                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| [START_HERE.md](../../START_HERE.md)     | 唯一の入口。SSOT 宣言、3 つの運用ルール、Production（`desktop/`）と legacy C++/Qt の区別、開始手順                |
| [CURRENT_GOAL.md](../../CURRENT_GOAL.md) | Mission Brief、現在の active checkpoint、2026-12-21 時点の完了状態、次フェーズ候補（L3 枠・実使用フィードバック） |
| [AGENTS.md](../../AGENTS.md)             | エージェントの権限・保護境界・Mission 継続・GitHub 同期ルール                                                     |
| [README.md](../../README.md)             | リポジトリ入口、Production vs legacy の明示、SSOT 運用ルール、デスクトップの利用ガイド                            |
| [ARCHITECTURE.md](../../ARCHITECTURE.md) | 実装境界・データフロー・所有権。Production Desktop 節と preserved legacy 節を区別                                 |
| [desktop/README.md](../README.md)        | Production Desktop（`desktop/`）の機能ガイドと実行・検証コマンド                                                  |
| [SPEC_INDEX.md](SPEC_INDEX.md)           | 本書。文献の位置づけ索引                                                                                          |

### ワークスペース・UI シェル

| ドキュメント                                                                 | 所有範囲                                                                                                                                                        |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [workspace-drawers.md](workspace-drawers.md)                                 | DEC-47 由来と現行幾何の確定記録。左 Tool Rail（現行 10 ツール）、Artboard 左右 Overlay Drawer、Peek レール輪郭数値、境界バー肩（48×32）、状態遷移、明示的非目標 |
| [workspace-surface-adapters.md](workspace-surface-adapters.md)               | `WORKSPACE_SURFACES` の固定配置検証、Assets portal、Shared Colors/Effects selector アダプタ、IME/Escape/フォーカス境界                                          |
| [workspace-boundary-test-migration.md](workspace-boundary-test-migration.md) | 新旧ワークスペース境界のテスト移行記録（現行の検証境界）                                                                                                        |
| [interaction.md](interaction.md)                                             | 実装済みのインタラクション契約（キャンバス直接操作、ジェスチャ所有権、パラメーターロック等）                                                                    |
| [view-navigation.md](view-navigation.md)                                     | アートボード/グラフのズーム・パン・Fit・キーボード操作と制限                                                                                                    |
| [editing-refinement.md](editing-refinement.md)                               | 現在も有効な編集改良仕様（テキスト斜体、ポイント選択、ズーム、数値操作）                                                                                        |

### Project Manager・ライブラリ・配布・更新

| ドキュメント                                             | 所有範囲                                                                                                                                                                                          |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [project-manager.md](project-manager.md)                 | Project Manager、ローカル/Google Drive ライブラリ、`.nect` 関連付け、single-instance、`Documents\Nect Projects` 既定ライブラリ、New project プリセット、PM 更新導線                               |
| [portable-updater.md](portable-updater.md)               | `release-portable.yml`、`latest-main` 配信、`latest.json` schemaVersion 1、release 判定（`tauri::is_dev()`）、Tauri Channel 進捗、SHA-256/サイズ検証、差し替え再起動、`closeHasPendingEdits` 例外 |
| [offline-update-identity.md](offline-update-identity.md) | 読み取り専用 `query_build_identity`、Build 表示、ビルド版整合、純粋な identity/discovery/version 検証。配布・適用は `portable-updater.md` 所有                                                    |
| [preview-update-check.md](preview-update-check.md)       | オフライン fixture 専用の preview 検証（`schema: 2`、`expiresAt`、注入 clock）。本番 provider は `null` で適用 UI なし                                                                            |

### キャンバス・ツール・作品ワークフロー

| ドキュメント                                                 | 所有範囲                                                                                                                                                                                                                   |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [canvas-tools.md](canvas-tools.md)                           | PR #364–#372 の集約: Artwork Quick Properties、Fill+Stroke 移動/複製、Eyedropper、Gradient 移動/ハンドル、Illustrator ショートカットと一括 Lock/Hide/Group、Stroke Arrowheads、Rectangle Live Corners、Measurement Overlay |
| [linear-gradient-fill.md](linear-gradient-fill.md)           | Linear Gradient Fill の限定仕様・SVG 再読込・予算                                                                                                                                                                          |
| [radial-gradient-fill.md](radial-gradient-fill.md)           | Radial Gradient Fill の限定仕様・SVG 再読込・予算                                                                                                                                                                          |
| [angular-gradient.md](angular-gradient.md)                   | Angular Gradient Fill の編集項目・描画近似・未対応範囲                                                                                                                                                                     |
| [artwork-workflow.md](artwork-workflow.md)                   | 独立 Artwork の作成・選択・安全な配置                                                                                                                                                                                      |
| [blank-artwork-start.md](blank-artwork-start.md)             | 起動時と New/+ Blank の空 Output / 最小構成契約                                                                                                                                                                            |
| [pen-artwork.md](pen-artwork.md)                             | Pen の下書き・終了/取消・1 Undo 契約                                                                                                                                                                                       |
| [artwork-duplication.md](artwork-duplication.md)             | Duplicate in place の対象ルート・ID・1 Undo                                                                                                                                                                                |
| [artwork-multi-duplication.md](artwork-multi-duplication.md) | 複数 Artwork の同一位置複製                                                                                                                                                                                                |
| [artwork-layer-deletion.md](artwork-layer-deletion.md)       | レイヤー/Artwork 全体削除と保護                                                                                                                                                                                            |
| [artwork-layer-ordering.md](artwork-layer-ordering.md)       | Forward/Backward の 1 段並べ替えと保護                                                                                                                                                                                     |
| [artwork-alignment.md](artwork-alignment.md)                 | Artwork の整列（最終描画境界、原子的拒否）                                                                                                                                                                                 |
| [artwork-distribution.md](artwork-distribution.md)           | 中心の等間隔分布                                                                                                                                                                                                           |
| [artwork-gap-distribution.md](artwork-gap-distribution.md)   | 空隙の等間隔分布                                                                                                                                                                                                           |
| [multi-artwork-movement.md](multi-artwork-movement.md)       | 複数 Artwork の一括移動                                                                                                                                                                                                    |
| [artwork-bounds-snapping.md](artwork-bounds-snapping.md)     | Snap artwork（他レイヤー境界・中心）                                                                                                                                                                                       |
| [shift-axis-movement.md](shift-axis-movement.md)             | Shift 軸ロック移動（水平/垂直/45°）                                                                                                                                                                                        |
| [transform-canvas-handles.md](transform-canvas-handles.md)   | 既存 Transform の等比拡縮・回転ハンドル                                                                                                                                                                                    |

### ドキュメント・セッション・リカバリ

| ドキュメント                                                 | 所有範囲                                                               |
| ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| [document-lifecycle.md](document-lifecycle.md)               | ファイルトークン、Save/Save As、外部変更拒否、Close 保護・未保存ガード |
| [recovery-autosave.md](recovery-autosave.md)                 | ローカル自動リカバリ（コミット後 microtask、下書き/プレビュー除外）    |
| [nect-integration.md](nect-integration.md)                   | Desktop 統合と共有編集契約（導入境界、migration debt、Session 所有）   |
| [composition-session-owner.md](composition-session-owner.md) | Composition プロジェクトの Session 所有権とスナップショット境界        |

### 色

| ドキュメント                                             | 所有範囲                                                        |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| [live-color-panel.md](live-color-panel.md)               | Shared Colors のライブ編集、ドラッグ/入力のコミット契約、1 Undo |
| [shared-colors-panel.md](shared-colors-panel.md)         | Shared Colors パネルの表示・選択・参照/値操作                   |
| [key-color-recipe-editor.md](key-color-recipe-editor.md) | Experiment の Key color recipe 編集・Preview/Apply・制限        |
| [color-operators-v1.md](color-operators-v1.md)           | Color operations v1 の契約                                      |
| [color-value-expressions.md](color-value-expressions.md) | Color 値の Expression/Reference 契約                            |

### テキスト・フォント

| ドキュメント                                                             | 所有範囲                                                        |
| ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| [typography.md](typography.md)                                           | ローカルフォント、日本語テキスト、縦横書き、制限                |
| [text-wrap.md](text-wrap.md)                                             | Wrap width・auto height の行構成と上限                          |
| [rich-text.md](rich-text.md)                                             | 文字範囲ごとのフォント/サイズ/間隔/ベースライン編集             |
| [type-on-path.md](type-on-path.md)                                       | Type on Path の限定契約                                         |
| [pair-kerning.md](pair-kerning.md)                                       | 手動ペアカーニング                                              |
| [character-position.md](character-position.md)                           | Character position の編集                                       |
| [character-transform.md](character-transform.md)                         | 文字単位の回転・等比拡縮                                        |
| [windows-text-shaping.md](windows-text-shaping.md)                       | Windows テキストシェーピング（schema 28/29 と未対応レイアウト） |
| [text-missing-glyph-placeholders.md](text-missing-glyph-placeholders.md) | 欠落グリフのプレースホルダー描画                                |
| [text-outline-baking.md](text-outline-baking.md)                         | Text のアウトライン化と保持境界                                 |

### ノード・グラフ・パラメータ

| ドキュメント                                                             | 所有範囲                                     |
| ------------------------------------------------------------------------ | -------------------------------------------- |
| [parameter-control-seam.md](parameter-control-seam.md)                   | パラメーターコントロールの共通契約と統合境界 |
| [parameter-reference-expressions.md](parameter-reference-expressions.md) | パラメーター参照・式の境界                   |
| [typed-parameter-expressions.md](typed-parameter-expressions.md)         | 型付きパラメーター式                         |
| [numeric-scrubbing.md](numeric-scrubbing.md)                             | 数値ドラッグ調整の契約                       |
| [node-library-categories.md](node-library-categories.md)                 | Add node のカテゴリ・検索・カタログ          |
| [node-viewers.md](node-viewers.md)                                       | Node viewers と viewer mode                  |
| [named-node-groups.md](named-node-groups.md)                             | ノードグループの名前付き整理                 |
| [node-copy-paste.md](node-copy-paste.md)                                 | ノードのコピー/貼り付け                      |
| [node-duplication.md](node-duplication.md)                               | ノード単体複製                               |
| [node-context-menu.md](node-context-menu.md)                             | ノードコンテキストメニュー                   |
| [source-navigation.md](source-navigation.md)                             | 参照元への移動・ソースナビゲーション         |

### 追加機能・出力（現行契約）

| ドキュメント                                   | 所有範囲                                  |
| ---------------------------------------------- | ----------------------------------------- |
| [blend-expand.md](blend-expand.md)             | 限定 Live Blend と Expand の対象範囲      |
| [closed-path-offset.md](closed-path-offset.md) | Closed Path Offset の限定契約             |
| [image-export.md](image-export.md)             | Image の読込・配置・透過 SVG/PNG 出力境界 |
| [mask-luminance.md](mask-luminance.md)         | Image mask の Luminance mode              |
| [mask-image-alpha.md](mask-image-alpha.md)     | Image mask の alpha 契約                  |
| [mask-feather.md](mask-feather.md)             | Mask feather の契約                       |

## Tier B — Reference: 個別機能詳細（現行実装の詳細契約・設計メモ）

Tier A のドメイン契約から参照される個別機能の詳細。現行実装に属するが、入口として単独で読むものではない。コード・テストと突き合わせて使う。

| 領域                   | ドキュメント                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI・グラフ・編集       | [canvas-artwork-marquee.md](canvas-artwork-marquee.md) · [contour-point-navigation.md](contour-point-navigation.md) · [direct-anchor-marquee.md](direct-anchor-marquee.md) · [effects-panel.md](effects-panel.md) · [graph-pan-joystick.md](graph-pan-joystick.md) · [graph-zoom-layout.md](graph-zoom-layout.md) · [graphic-asset-library.md](graphic-asset-library.md) · [layer-folders.md](layer-folders.md) · [layer-panel-interaction.md](layer-panel-interaction.md) · [names-visibility-bypass.md](names-visibility-bypass.md) · [named-presets.md](named-presets.md) · [object-resize.md](object-resize.md) · [scoped-point-selection.md](scoped-point-selection.md) · [selected-point-artboard-bounds.md](selected-point-artboard-bounds.md) · [selected-point-bounds.md](selected-point-bounds.md) · [selected-point-delta.md](selected-point-delta.md) · [selected-point-panel.md](selected-point-panel.md) · [selected-anchor-alignment.md](selected-anchor-alignment.md) · [selected-anchor-distribution.md](selected-anchor-distribution.md) · [selected-anchor-spacing.md](selected-anchor-spacing.md) · [selection-suite-maintenance.md](selection-suite-maintenance.md) · [snap-45.md](snap-45.md) · [grid-origin.md](grid-origin.md) · [angled-grid.md](angled-grid.md) |
| 色・画像・マスク・効果 | [harmony-wheel-core.md](harmony-wheel-core.md) · [hsl-derived-output.md](hsl-derived-output.md) · [hsl-first-picker.md](hsl-first-picker.md) · [key-color-recipe-initialization.md](key-color-recipe-initialization.md) · [key-color-recipe-retention.md](key-color-recipe-retention.md) · [keyer-input-color-pick.md](keyer-input-color-pick.md) · [keyer-mask-example.md](keyer-mask-example.md) · [image-effects.md](image-effects.md) · [dither-controls.md](dither-controls.md) · [dither-input-budget.md](dither-input-budget.md) · [luminance-points.md](luminance-points.md) · [luminance-instances.md](luminance-instances.md) · [luminance-tone-power.md](luminance-tone-power.md) · [expandable-join-inputs.md](expandable-join-inputs.md) · [modifiers.md](modifiers.md) · [repeater-ae.md](repeater-ae.md) · [repeater-alternate-fill.md](repeater-alternate-fill.md) · [repeater-alternate-scale.md](repeater-alternate-scale.md) · [repeater-alternate-stroke.md](repeater-alternate-stroke.md) · [repeater-angle-dial.md](repeater-angle-dial.md)                                                                                                                                                                                                                         |
| テキスト・フォント詳細 | [character-alignment-snapping.md](character-alignment-snapping.md) · [maintained-character-spacing.md](maintained-character-spacing.md) · [japanese-basic-wrap.md](japanese-basic-wrap.md) · [font-availability.md](font-availability.md) · [font-choice-core.md](font-choice-core.md) · [font-metadata-contract.md](font-metadata-contract.md) · [font-style-selection.md](font-style-selection.md) · [font-switch-safety.md](font-switch-safety.md) · [private-font-files.md](private-font-files.md) · [os-font-outlines.md](os-font-outlines.md) · [os-font-text.md](os-font-text.md) · [unified-font-picker.md](unified-font-picker.md) · [variable-font-document-bridge.md](variable-font-document-bridge.md) · [variable-font-cli.md](variable-font-cli.md) · [variable-font-ui.md](variable-font-ui.md) · [variable-font-integration.md](variable-font-integration.md) · [text-wrap-canvas-resize.md](text-wrap-canvas-resize.md) · [text-wrap-cross-reference-resize.md](text-wrap-cross-reference-resize.md) · [text-wrap-reference-resize.md](text-wrap-reference-resize.md) · [text-wrap-rotation-resize.md](text-wrap-rotation-resize.md)                                                                                                                                     |
| グラフ・ノード詳細     | [node-foundation-combine-vector.md](node-foundation-combine-vector.md) · [node-foundation-value-sources.md](node-foundation-value-sources.md) · [polar-transform.md](polar-transform.md) · [native-graph-performance.md](native-graph-performance.md) · [reference-transition-scan-performance.md](reference-transition-scan-performance.md) · [remap-fingerprint-compatibility.md](remap-fingerprint-compatibility.md) · [project-import-expression-refs.md](project-import-expression-refs.md) · [composition-import-picker-cancel.md](composition-import-picker-cancel.md) · [svg-composition.md](svg-composition.md) · [svg-entry-repair.md](svg-entry-repair.md) · [svg-to-png-cli.md](svg-to-png-cli.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| リカバリ・検証・境界   | [recovery-native-boundary.md](recovery-native-boundary.md) · [native-acceptance-build.md](native-acceptance-build.md) · [regression-validation.md](regression-validation.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Tier C — Historical / Design / Receipts（過去スナップショット・設計検討・受入記録）

### 過去スナップショット・旧世代アーカイブ

- [product-spec.md](product-spec.md) — 2026-10-16 時点の製品仕様スナップショット（冒頭に歴史的注記あり。現行正本ではない）
- [requirements-crosswalk.md](requirements-crosswalk.md) — snapshot `462828e` 時点の bounded crosswalk（2026-10-19 更新）。現行の対応表ではない
- [verification.md](verification.md) — 過去の検証記録
- [architecture.md](architecture.md) — 旧単一 Document 時代のアーキテクチャ概説（現行は `composition-session-owner.md` 等）
- [integration-candidate-20261020.md](integration-candidate-20261020.md) — 2026-10-20 統合候補の記録
- [dependency-security.md](dependency-security.md) — 依存脆弱性対応の記録
- [ui-copy.md](ui-copy.md) — UI 文言整理の記録
- [windows-acceptance.md](windows-acceptance.md) — 過去の Windows 受入チェックリスト（現行の証拠境界は `CURRENT_GOAL.md` を参照）
- [windows-ci-lanes.md](windows-ci-lanes.md) — CI レーン分割の設計記録（現行ワークフローは `.github/workflows/verify-windows.yml`）
- [native-ui-tooling-76940.md](native-ui-tooling-76940.md) · [windows-toolchain-76940.json](windows-toolchain-76940.json) · [native-build-76940.json](native-build-76940.json) · [native-build-76940-custom-protocol.json](native-build-76940-custom-protocol.json) · [windows-font-capability-preflight-20261022.md](windows-font-capability-preflight-20261022.md) — ビルド/ツールチェーン/フォント preflight の記録
- [note-native-build-20261019.md](note-native-build-20261019.md) · [note-recovery-20261019.md](note-recovery-20261019.md) · [point-delete-trial-20261018.md](point-delete-trial-20261018.md) · [req210-text-tool-20261019.md](req210-text-tool-20261019.md) · [req31-handle-polar-20261019.md](req31-handle-polar-20261019.md) · [toggle-list-scroll-20261019.md](toggle-list-scroll-20261019.md) · [curve-placement-acceptance.md](curve-placement-acceptance.md) · [dot-takeover-verification.md](dot-takeover-verification.md) — 日付付き作業記録
- [color-composition-capture-restart.md](color-composition-capture-restart.md) · [recovery-failed-context-brief.md](recovery-failed-context-brief.md) · [recovery-failed-context-verification.md](recovery-failed-context-verification.md) · [recovery-native-test-build-pause.md](recovery-native-test-build-pause.md) · [recovery-native-test-build.md](recovery-native-test-build.md) — 受入/リカバリの経過記録
- [grapheme-editing-handoff.md](grapheme-editing-handoff.md) · [grapheme-probe-checkpoint.md](grapheme-probe-checkpoint.md) · [legacy-numeric-wrap-maintenance.md](legacy-numeric-wrap-maintenance.md) · [legacy-numeric-wrap-maintenance-receipt.md](legacy-numeric-wrap-maintenance-receipt.md) · [guides-escape-maintenance.md](guides-escape-maintenance.md) · [guides-escape-maintenance-receipt.md](guides-escape-maintenance-receipt.md) · [text-drag-repair.md](text-drag-repair.md) — メンテナンス/引継ぎ記録

### 設計検討・試作・ブリーフ（実装権限や現行契約ではない）

- [character-position-prototype-design.md](character-position-prototype-design.md) · [composition-size-design.md](composition-size-design.md) · [cubic-font-corners-design.md](cubic-font-corners-design.md) · [modifier-next-brief.md](modifier-next-brief.md) · [image-luminance-brief.md](image-luminance-brief.md) · [image-dither-handoff.md](image-dither-handoff.md) · [image-dither-output.md](image-dither-output.md) · [image-dither-build.json](image-dither-build.json)
- [field-foundation-legacy.md](field-foundation-legacy.md) · [field-grid-fixture.md](field-grid-fixture.md) · [field-image-luminance-slice.md](field-image-luminance-slice.md) · [field-sample-evaluator.md](field-sample-evaluator.md) · [graph-autopan-work.md](graph-autopan-work.md) · [graph-cancel-render.md](graph-cancel-render.md) · [graph-drag-start.md](graph-drag-start.md) · [graph-joystick-navigation.md](graph-joystick-navigation.md) · [font-support-plan.md](font-support-plan.md) · [variable-font-backend-probe.md](variable-font-backend-probe.md)
- **試作候補・実験:** [null-position.md](null-position.md) · [vector-position.md](vector-position.md) · [vector-reference.md](vector-reference.md) · [position-reuse-candidates.md](position-reuse-candidates.md) · [auto-chroma-proposals.md](auto-chroma-proposals.md)

### 受入レシート・検証スナップショット

- **Receipt / verification ペア:** [angled-grid-receipt.md](angled-grid-receipt.md) · [grid-origin-receipt.md](grid-origin-receipt.md) · [direct-anchor-marquee-receipt.md](direct-anchor-marquee-receipt.md) · [keyer-input-color-pick-receipt.md](keyer-input-color-pick-receipt.md) · [keyer-mask-example-receipt.md](keyer-mask-example-receipt.md) · [repeater-alternate-fill-receipt.md](repeater-alternate-fill-receipt.md) · [repeater-alternate-scale-receipt.md](repeater-alternate-scale-receipt.md) · [repeater-alternate-stroke-receipt.md](repeater-alternate-stroke-receipt.md) · [selected-anchor-alignment-receipt.md](selected-anchor-alignment-receipt.md) · [selected-anchor-distribution-receipt.md](selected-anchor-distribution-receipt.md) · [selected-anchor-spacing-receipt.md](selected-anchor-spacing-receipt.md) · [text-wrap-canvas-resize-receipt.md](text-wrap-canvas-resize-receipt.md) · [text-wrap-cross-reference-resize-receipt.md](text-wrap-cross-reference-resize-receipt.md) · [text-wrap-reference-resize-receipt.md](text-wrap-reference-resize-receipt.md) · [text-wrap-rotation-resize-receipt.md](text-wrap-rotation-resize-receipt.md)
- **Verification / receipt JSON:** [mask-feather-verification.md](mask-feather-verification.md) · [mask-image-alpha-verification.md](mask-image-alpha-verification.md) · [mask-luminance-verification.md](mask-luminance-verification.md) · [mask-luminance-native-verification.md](mask-luminance-native-verification.md) · [mask-native-runtime-verification.md](mask-native-runtime-verification.md) · [layer-panel-interaction-receipt.json](layer-panel-interaction-receipt.json) · [repeater-ae-verification.json](repeater-ae-verification.json) · [snap-45-verification.json](snap-45-verification.json)

### 証跡・パッチ・ライセンス

- `desktop/docs/evidence/` — 過去の実行比較・計測 JSON/ログ（graph-snapshot-reuse-20261108、inner-history-copy-20261108、stage0-reference-dispatch-20261108、req23-named-presets-chrome.json、req31-handle-polar-chrome.json）。現行仕様の証拠ではなく歴史的証跡。
- `desktop/docs/patches/` — 過去の開発用パッチ（`canvas-grapheme-carets.patch`）。
- `desktop/docs/licenses/` — 同梱第三者フォント/ライブラリのライセンス・来歴（現行の法務・同梱契約として保持）。
- `desktop/docs/` 以外の旧世代文書: `docs/`（60 本、legacy C++/Qt の model/first-usable/quality/設計パケット）、`schemas/`（legacy native schemas）。Production Desktop の現行契約ではない。

## 更新チェックリスト

1. 振る舞い・制約・数値・tool set を変えたら、所有する Tier A / Tier B の doc を同じ PR で更新したか。
2. `CURRENT_GOAL.md` の active checkpoint（完了状態・次の作業・State）を同じ PR で更新したか。
3. 新しい doc を追加したらこの `SPEC_INDEX.md` の適切な Tier に登録し、`desktop/` の `npm run format:check` を通したか。
4. 受入レシートや設計メモを現行仕様として引用していないか（Tier C は歴史的記録）。
