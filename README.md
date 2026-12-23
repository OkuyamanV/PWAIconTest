# PWAIconTest

Android Chromeで、初回インストール時のアイコン選択とインストール後のWebAPKアイコン更新を調べる小規模な検証サイトです。TodoScheduler本体とは別のリポジトリで、機能・保存データを持ち込みません。

## 現在の実機テスト 4：WebAPK更新の対照実験（v0.3.0）

既にピンクのアイコンでインストール済みの検証アプリ（Version code: 1、Theme color: rgba(245,247,250,1)）を使用します。配信するピンク用Manifestを初回インストール時の内容に戻したうえで、`theme_color` だけを `#ff8800`（オレンジ）へ変更します。Manifest URL・id・scope・start_url・name・背景色などは初回から変更しません。青・緑のManifestも変更しません。

1. マージとGitHub Pagesの反映を待つ。必要なら [ピンク用Manifestの配信内容](https://okuyamanv.github.io/PWAIconTest/manifest-pink.webmanifest) を確認し、`theme_color` が `#ff8800`、アイコンが `pink-192.png` / `pink-512.png` になっていることを確認する。
2. インストール済みPWA Icon Testを起動して**ピンク**を選び、「検証情報」に `0.3.0`、`./manifest-pink.webmanifest`、スタンドアロンが表示されることを確認する。
3. 端末を充電し、Wi-Fiに接続する。PWA Icon Testを最近使ったアプリ一覧から閉じ、Androidのアプリ情報から検証アプリだけを強制停止する。
4. Chromeで `chrome://webapks` を開く。**PWA Icon Test** のTheme color・Version code・Last Update Completion Timeを控え、`Update PWA Icon Test` を押す。PendingなどのStatusを確認する。
5. PWA Icon Testを起動し、手順2の状態を確認してから、再び最近使ったアプリ一覧から閉じ、検証アプリだけを強制停止する。数分待ってChromeの管理画面を再読み込みする。更新確認が提示されたら内容を確認して承認する。
6. Theme color、Version code、Manifest URL、Update Status、Last Update Completion Timeを記録する。

**判定:** 管理画面上のTheme colorが `rgba(255,136,0,1)` になれば、既存WebAPKへのManifestの変更反映を確認できる。Version codeの増加も確認する。Succeededや完了日時の変化だけでは更新された証拠にならない。Theme color、Version codeが共に変わらなければ、今回の条件下で新しいWebAPKが反映された証拠は得られていない。

HTMLの `meta name="theme-color"` は元のままにしているため、アプリ画面やブラウザ上部がオレンジになる必要はありません。今回の確認対象は `chrome://webapks` のTheme colorです。

アンインストール・再インストール・サイトデータ削除は行わないでください。TodoScheduler本体の操作も不要です。

手動更新の手順は [ChromeのManifest更新ガイド](https://web.dev/articles/manifest-updates#updates-on-chrome-for-android) に基づきます。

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

- URLの `?color=blue|pink|green` で色選択。変更時はページ遷移し、選択色のManifestをヘッドで同期的に指定します（変更前のインストールイベントは使い回さない）。
- 3種のManifestの `id`、`scope`、`start_url`、アプリ名・表示・背景色は同一です。v0.3.0ではアイコンURLを初回の各色に戻し、ピンク用Manifestのテーマカラーのみ変更しています。アプリ本体の色選択処理は変更しません。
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
