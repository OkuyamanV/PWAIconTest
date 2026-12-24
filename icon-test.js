(() => {
    'use strict';

    let installPrompt = null;
    let installStatus = 'ブラウザのインストール確認を待っています。メニューからもインストールできます。';
    let installing = false;
    let installedEvent = false;
    const standalone = window.matchMedia('(display-mode: standalone)');

    // WebAPKのManifestやアイコンは一切変更せず、HTMLメタタグだけを切り替える。
    const viewportBase = 'width=device-width, initial-scale=1';
    const themeColors = { neutral: '#f5f7fa', pink: '#bf527f', green: '#31865c', charcoal: '#212428' };

    function initSystemBarTest() {
        const setViewport = cover => {
            const value = viewportBase + (cover ? ', viewport-fit=cover' : '');
            document.getElementById('test-viewport').setAttribute('content', value);
            document.getElementById('viewport-normal').setAttribute('aria-pressed', String(!cover));
            document.getElementById('viewport-cover').setAttribute('aria-pressed', String(cover));
            document.getElementById('viewport-value').textContent = cover ? 'viewport-fit=cover' : '通常（指定なし）';
        };
        const setTheme = id => {
            const value = themeColors[id];
            document.getElementById('test-theme-color').setAttribute('content', value);
            document.getElementById('theme-value').textContent = value;
            for (const key of Object.keys(themeColors)) {
                document.getElementById('theme-' + key).setAttribute('aria-pressed', String(id === key));
            }
        };
        document.getElementById('viewport-normal').addEventListener('click', () => setViewport(false));
        document.getElementById('viewport-cover').addEventListener('click', () => setViewport(true));
        for (const key of Object.keys(themeColors)) {
            document.getElementById('theme-' + key).addEventListener('click', () => setTheme(key));
        }
        setViewport(false);
        setTheme('neutral');
    }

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
        initSystemBarTest();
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
