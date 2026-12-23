# PWAIconTest

Android Chromeで、初回インストール時のアイコン選択とインストール後のWebAPKアイコン更新を調べる小規模な検証サイトです。TodoScheduler本体とは別のリポジトリで、機能・保存データを持ち込みません。

## 現在の実機テスト 3：Manifest URL固定・内容だけ変更

既にピンクのアイコンでインストール済みの検証アプリを使用します。前実験では緑を選択してManifestのURLを切り替え、手動更新のStatusはSucceeded・完了日時も更新されましたが、インストール済みManifest URLはピンクのままでした。

1. マージとGitHub Pagesの反映を待つ。
2. インストール済みPWA Icon Testを起動して**ピンク**を選ぶ（既存WebAPKのManifest URLとページの参照先を一致させる）。検証情報に `0.2.0` と `./manifest-pink.webmanifest` が表示されることを確認する。画面のピンク選択とfaviconは変更しない。
3. アプリを通常操作で終了する。Chromeで `chrome://webapks` を開き、**PWA Icon Test** のManifest URL・Version code・最終更新完了日時を控える。
4. `Update PWA Icon Test` を押し、PWA Icon Testを起動してピンクのままであることを確認してから、通常操作で終了する。充電・Wi-Fi接続で数分待ち、Chromeの管理画面を再読み込みする。更新確認が提示されたら内容を確認して承認する。
5. Update Status、Last Update Completion Time、Version code、Manifest URL、ホーム画面上の実際のアイコンを記録する。

**変更点:** `manifest-pink.webmanifest` の192/512pxアイコンURLだけを緑に変更。ManifestのURL・id・scope・start_url・name・その他のメタデータは維持する。青・緑のManifestも変更しない。

成功条件はManifest URLがピンクのまま、インストール済みアイコンが緑になることです。既存のアプリをアンインストール・再インストールして緑になった場合は、更新実験の成功と区別できないため行わないでください。サイトデータ削除も不要です。

## 過去の実機テスト 1：初回インストール（v0.1.0）

※ 現バージョンではピンク用Manifestの参照先を変更済みなので、以下は過去の手順・結果の記録です。

1. AndroidのChromeで [検証サイト](https://okuyamanv.github.io/PWAIconTest/) を開く（**まだインストールしない**）。
2. 青以外（まずはピンクがおすすめ）の色を選ぶ。ページが遷移し、検証情報の選択色とManifest（例：`./manifest-pink.webmanifest`）が一致することを確認する。
3. 「インストール」が有効なら押す。無効のままならChromeメニューから「ホーム画面に追加」または「アプリをインストール」を選ぶ。Chromeの表示するアイコンも確認する。
4. 実際のAndroidのホーム画面／アプリ一覧でアイコンを確認し、起動する。起動モードが「スタンドアロン」か確認する。
5. 選んだ色・実際のアイコン・起動モード・Android/Chromeのバージョン、可能であればスクリーンショットを記録する。

インストール確認のボタンはChromeが `beforeinstallprompt` を通知した場合のみ利用できます。ボタンの無効状態はインストール不可を意味しません。Chromeのメニューを利用してください。ショートカットとして追加された場合とWebAPKとしてインストールされた場合では結果が異なる可能性があります。

**v0.1.0の段階は初回インストールだけを対象としました。** インストール後に色を選び直しても、既存のホーム画面アイコンへの反映は保証しません。インストール済みアイコンをページ内から読み取る機能もありません。

## 設計

- URLの `?color=blue|pink|green` で色選択。変更時はページ遷移し、選択色のManifestをヘッドで同期的に指定します（変更前のインストールイベントは使い回さない）。
- 3種のManifestの `id`、`scope`、`start_url`、アプリ名・表示・背景色は同一です。異なるのはアイコンのURLのみ。v0.2.0ではピンク用ManifestのアイコンURLだけを緑へ差し替えています。アプリ本体の色選択処理は変更しません。
- インストール後の起動時にもページの選択色を維持するため、LocalStorageの専用キー `PWAIconTest:selectedColor:v1` のみを利用します。ストレージが利用できなくてもURL選択は可能です。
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
