# PWAIconTest

Android Chromeで、初回インストール時のアイコン選択とインストール後のWebAPKアイコン更新を調べる小規模な検証サイトです。TodoScheduler本体とは別のリポジトリで、機能・保存データを持ち込みません。

## 現在の実機テスト 6：システムバーの色（v0.5.0）

TodoSchedulerではHTMLの `meta name="theme-color"` を動的に変更すると上部ステータスバーは反映されたが、下部ナビゲーションバーは固定の青のままだった。Chromeがインストール時のManifest色を使用している可能性があるため、検証アプリで `viewport-fit=cover` の影響を比較する。

1. mainマージとGitHub Pagesの反映後、既存のPWA Icon Testを開き、バージョン **0.5.0**、起動モードがスタンドアロンと表示されていることを確認する。
2. 「通常」のままピンク→緑に変更し、上下の色を記録する。
3. 「cover」に変更し、ピンク→緑に変更して上下の色を記録する。
4. 通常に戻し、必要であれば明灰・暗灰も選び、時計・電池・ナビゲーションボタンの視認性を確認する。

| 表示範囲 | 上部（ピンク→緑） | 下部（ピンク→緑） |
| --- | --- | --- |
| 通常 | 実機確認 | 実機確認 |
| cover | 実機確認 | 実機確認 |

HTMLのmetaタグだけ変更し、Manifestファイル・リンク・アイコン・URL・ページ背景は固定。再読み込みやWebAPK更新・再インストールは不要で、選択値は保存しない。ページの背景を変えてバーの色が変わったように見える状態を避けるため、背景は明灰に固定する。safe-areaの余白に対応するが、実際のバーの描画はOS・Chromeの実装に依存する。検証情報はHTMLで指定した値であり、OSが適用した値ではない。

## 過去の実機テスト 5：静的Manifest指定の対照実験（v0.4.0）

v0.3.0の配信済みManifestが正しくオレンジになっていることを確認したにもかかわらず、手動更新を繰り返してもVersion codeとTheme colorは変わりませんでした。今回はJavaScriptによるManifestの動的指定をやめ、HTMLのheadに `<link rel="manifest" href="./manifest-pink.webmanifest">` を直接記述します。Manifestそのもの（全3ファイル）とアイコン画像は実験4のまま一切変更しません。

1. マージとGitHub Pagesの反映を待つ。インストール済みPWA Icon Testを起動し、検証情報に `0.4.0`、`./manifest-pink.webmanifest（HTML固定）`、スタンドアロンが表示されることを確認する。色を選択する操作は不要。
2. 端末を充電し、Wi-Fiに接続する。検証アプリを最近使ったアプリ一覧から閉じ、Androidのアプリ情報から検証アプリだけを強制停止する。
3. Chromeで `chrome://webapks` を開き、**PWA Icon Test** のTheme color・Version code・Last Update Completion Timeを控え、`Update PWA Icon Test` を押す。強制停止で項目が表示されない場合は検証アプリを再起動し、通常終了後に操作する。
4. PWA Icon Testを起動して手順1の状態を確認し、再び終了・強制停止する。数分待ってChromeの管理画面を再読み込みする。項目が表示されない場合はアプリを再起動して確認してよい。
5. Theme color、Version code、Manifest URL、Update Status、Last Update Completion Timeを記録する。更新確認が提示されたら内容を確認する。

**判定:** 管理画面上のTheme colorが `rgba(255,136,0,1)` になれば既存WebAPKへの変更反映を確認できる。Version codeの増加も確認する。Succeededや完了日時だけでは判定しない。HTMLのmeta theme-colorは従来のままなので、画面上の色は判定に用いない。

静的指定以外の影響を避けるため、URL・id・scope・start_url・名前・アイコン・テーマカラー・背景色を実験4の値から変更しない。アンインストール・再インストール・サイトデータ削除は行わない。TodoScheduler本体は操作不要。

手動更新の基本手順は [ChromeのManifest更新ガイド](https://web.dev/articles/manifest-updates#updates-on-chrome-for-android) に基づく。

## 過去の実機テスト 4：WebAPK更新の対照実験（v0.3.0）

ピンク用Manifestを初回インストール時の内容に戻し、`theme_color` のみを `#f5f7fa` から `#ff8800` に変更した。HTMLのmeta theme-colorは維持した。

ページのバージョン0.3.0および[配信中のピンク用Manifest](https://okuyamanv.github.io/PWAIconTest/manifest-pink.webmanifest)のテーマカラーが正しいことを端末上で確認した。複数回の手動更新でStatusはSucceeded、Last Update Completion Timeも更新されたが、Version codeは1、Theme colorはrgba(245,247,250,1)のままだった。強制停止後に管理画面から項目が消え、アプリの再起動で再表示される挙動も観測した。

## 過去の実機テスト 2・3：インストール済みアイコン変更（v0.1.0 / v0.2.0）

- 実験2：ピンクでインストール後、ページのManifest URLを緑用に変更した。手動更新のStatusはSucceeded・完了日時も更新されたが、インストール済みManifest URLとアイコンはピンクのままだった。
- 実験3：ピンク用Manifestの192/512pxアイコン参照先だけを緑へ変更し、元のManifest URLを維持した。手動更新のStatusはSucceededになったが、ホーム画面のアイコンはピンクのまま、Version codeも1のままだった。WebAPK自体の更新が確認できなかったため実験4を行う。

## 過去の実機テスト 1：初回インストール（v0.1.0）

※ 以下は過去の手順・結果の記録です。ピンクでインストールした際、ホーム画面のアイコンとスタンドアロン起動を確認できました。

1. AndroidのChromeで [検証サイト](https://okuyamanv.github.io/PWAIconTest/) を開く（**まだインストールしない**）。
2. 青以外（まずはピンクがおすすめ）の色を選ぶ。ページが遷移し、検証情報の選択色とManifest（例：`./manifest-pink.webmanifest`）が一致することを確認する。
3. 「インストール」が有効なら押す。無効のままならChromeメニューから「ホーム画面に追加」または「アプリをインストール」を選ぶ。Chromeの表示するアイコンも確認する。
4. 実際のAndroidのホーム画面／アプリ一覧でアイコンを確認し、起動する。起動モードが「スタンドアロン」か確認する。
5. 選んだ色・実際のアイコン・起動モード・Android/Chromeのバージョン、可能であればスクリーンショットを記録する。

インストール確認のボタンはChromeが `beforeinstallprompt` を通知した場合のみ利用できます。ボタンの無効状態はインストール不可を意味しません。Chromeのメニューを利用してください。ショートカットとして追加された場合とWebAPKとしてインストールされた場合では結果が異なる可能性があります。

**v0.1.0の段階は初回インストールだけを対象としました。** インストール後に色を選び直しても、既存のホーム画面アイコンへの反映は保証しません。インストール済みアイコンをページ内から読み取る機能もありません。

## 設計

- v0.5.0もHTMLにピンク用Manifest・faviconを直接指定します。HTMLメタタグの表示範囲・テーマ色のみ操作可能にします。過去のv0.4.0では色選択UIと動的リンク生成を一時的に取り除き、URLや保存色に依存しません。旧JavaScriptのキャッシュ利用を避けるため、スクリプトURLにバージョンを付けます（Manifest URLはそのまま）。v0.3.0以前の実装はGit履歴に残しています。
- 3種のManifestの `id`、`scope`、`start_url`、アプリ名・表示・背景色は同一です。v0.3.0でアイコンURLを初回の各色に戻し、ピンク用Manifestのテーマカラーのみ変更しています。v0.4.0でManifestファイル自体は変更しません。
- v0.4.0以降はLocalStorageを読み書きせず、以前の専用キー `PWAIconTest:selectedColor:v1` も削除しません。
- TodoSchedulerのデータにはアクセスしません。GitHub Pagesはリポジトリが異なっても同じオリジンを共有するため、サイトデータの全削除は行わないでください。インストール済みの場合は、事前にTodoSchedulerのバックアップを取得したうえで検証アプリだけをアンインストールし、「サイトデータを削除」などの選択肢は使用しないでください。
- Service Worker、独自のキャッシュ、バックグラウンド同期、外部サービスは使いません。GitHub PagesのHTTPSを利用します。
- 本リポジトリの公開先は main の /(root) です。

## 自動テスト

Node.js 24以上（依存ライブラリなし）。

```sh
node --test tests/icon-test.test.cjs
```

アイコンを再生成する場合：

```sh
node scripts/generate-icons.cjs
```

WebAPKのインストール結果とOS上のアイコンは端末での検証が必要です。
