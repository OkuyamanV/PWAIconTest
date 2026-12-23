(() => {
    'use strict';

    const labels = Object.freeze({ blue: '青', pink: 'ピンク', green: '緑' });
    const storageKey = 'PWAIconTest:selectedColor:v1';
    const isColor = color => Object.hasOwn(labels, color);
    const requested = new URL(location.href).searchParams.get('color');
    let stored = null;
    // 同一オリジンのTodoSchedulerのデータには触れない。
    try {
        if (isColor(requested)) localStorage.setItem(storageKey, requested);
        else stored = localStorage.getItem(storageKey);
    } catch {
        // ストレージが利用できなくてもURLでの選択は可能。
    }
    const color = isColor(requested) ? requested : isColor(stored) ? stored : 'blue';
    const manifestPath = './manifest-' + color + '.webmanifest';

    // 青のManifestを先に指定しない。初回取得時点で選択したものであることを狙う。
    const manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.href = manifestPath;
    document.head.append(manifest);

    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.type = 'image/png';
    favicon.setAttribute('sizes', '192x192');
    favicon.href = './icons/' + color + '-192.png';
    document.head.append(favicon);

    document.documentElement.dataset.color = color;

    let installPrompt = null;
    let installStatus = 'ブラウザのインストール確認を待っています。メニューからもインストールできます。';
    let installing = false;
    let installedEvent = false;
    const standalone = window.matchMedia('(display-mode: standalone)');

    function refresh() {
        const button = document.getElementById('install-button');
        if (!button) return;
        document.getElementById('display-mode').textContent = standalone.matches ? 'スタンドアロン' : 'ブラウザ';
        button.disabled = standalone.matches || !installPrompt || installing || installedEvent;
        document.getElementById('install-status').textContent = standalone.matches
            ? 'インストール済みの画面です。実際のアイコンはホーム画面で確認してください。'
            : installStatus;
    }

    // このイベントは現在のページ（現在のManifest）についてのみ利用する。
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
        installStatus = 'インストール確認を表示できます。';
        refresh();
    });
    window.addEventListener('appinstalled', () => {
        installedEvent = true;
        installPrompt = null;
        installStatus = 'インストール完了イベントを受信しました。ホーム画面のアイコンを確認してください。';
        refresh();
    });
    standalone.addEventListener?.('change', refresh);

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('selected-color').textContent = labels[color];
        document.getElementById('manifest-path').textContent = manifestPath;
        for (const button of document.querySelectorAll('.color')) {
            const next = button.dataset.color;
            button.setAttribute('aria-pressed', String(next === color));
            button.addEventListener('click', () => {
                if (!isColor(next) || next === color) return;
                // 初回インストールの検証。色変更前のinstallPromptを使い回さない。
                const url = new URL(location.href);
                url.searchParams.set('color', next);
                location.assign(url.href);
            });
        }
        document.getElementById('install-button').addEventListener('click', async () => {
            if (!installPrompt || standalone.matches || installing || installedEvent) return;
            const prompt = installPrompt;
            installPrompt = null;
            installing = true;
            installStatus = 'インストール確認を表示しています。';
            refresh();
            try {
                const result = await prompt.prompt();
                // acceptedはインストール操作への同意。ホーム画面の反映を保証しない。
                if (!installedEvent) installStatus = result?.outcome === 'accepted'
                    ? 'インストールを承認しました。ホーム画面の反映を確認してください。'
                    : 'インストール確認を閉じました。必要ならブラウザのメニューから再試行してください。';
            } catch {
                if (!installedEvent) installStatus = 'インストール確認を表示できませんでした。ブラウザのメニューからお試しください。';
            } finally {
                installing = false;
                refresh();
            }
        });
        refresh();
    });
})();
