const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p));
const source = read('icon-test.js').toString();
const colors = { blue: [26,115,232], pink: [190,82,130], green: [50,132,97] };
// 対照実験: 初回インストール時と同じアイコンを使用し、ピンクのManifestだけテーマカラーを変更。
const expectedThemeColors = { blue: '#f5f7fa', pink: '#ff8800', green: '#f5f7fa' };
const start = 'https://okuyamanv.github.io/PWAIconTest/';

function pngPixels(buffer) {
    assert.deepEqual([...buffer.subarray(0,8)], [137,80,78,71,13,10,26,10]);
    const chunks = [];
    let width, height;
    for (let i = 8; i < buffer.length;) {
        const len = buffer.readUInt32BE(i);
        const type = buffer.toString('ascii', i+4, i+8);
        const data = buffer.subarray(i+8, i+8+len);
        if (type === 'IHDR') {
            width = data.readUInt32BE(); height = data.readUInt32BE(4);
            assert.equal(data[8], 8); assert.equal(data[9], 2);
        }
        if (type === 'IDAT') chunks.push(data);
        i += 12 + len;
    }
    const bytes = zlib.inflateSync(Buffer.concat(chunks));
    const stride = 1 + width*3;
    assert.equal(bytes.length, stride*height);
    return { width, height, pixel(x,y) { assert.equal(bytes[y*stride], 0); return [...bytes.subarray(y*stride+1+x*3, y*stride+4+x*3)]; } };
}

test('Manifest variants share identity and all metadata except theme color and original color icons', () => {
    let reference;
    for (const color of Object.keys(colors)) {
        const name = 'manifest-' + color + '.webmanifest';
        const {icons, theme_color, ...meta} = JSON.parse(read(name));
        assert.equal(theme_color, expectedThemeColors[color]);
        if (!reference) reference = meta;
        else assert.deepEqual(meta, reference);
        assert.equal(new URL(meta.id, start).href, start);
        assert.equal(new URL(meta.start_url, new URL(name,start)).href, start);
        assert.equal(new URL(meta.scope, new URL(name,start)).href, start);
        assert.equal(meta.display, 'standalone');
        assert.equal(icons.length, 2);
        for (const size of [192,512]) {
            const icon = icons.find(x => x.sizes === size + 'x' + size);
            assert.equal(icon.src, './icons/' + color + '-' + size + '.png');
            assert.equal(icon.type, 'image/png');
            assert.equal(icon.purpose, 'any');
            const png = pngPixels(read(icon.src));
            assert.equal(png.width, size); assert.equal(png.height, size);
            assert.deepEqual(png.pixel(1,1), colors[color]);
            assert.deepEqual(png.pixel(Math.floor(size/2),Math.floor(size/2)), [255,255,255]);
        }
    }
});

function harness({ query='', stored, standalone=false }={}) {
    const handlers = {}, domHandlers = {}, mediaHandlers = {}, nodes = new Map();
    function node(id) {
        const attributes={};
        return {events:{}, disabled:false, textContent:'',
            addEventListener(name,f){this.events[name]=f},
            getAttribute(name){return attributes[name]??null},
            setAttribute(name,value){
                assert.ok(
                    (id==='test-viewport'||id==='test-theme-color')&&name==='content' ||
                    /^(viewport-(normal|cover)|theme-(neutral|pink|green|charcoal))$/.test(id)&&name==='aria-pressed',
                    'Unexpected attribute write: '+id+' '+name
                );
                attributes[name]=value;
            }
        };
    }
    const get = id => { if (!nodes.has(id)) nodes.set(id,node(id)); return nodes.get(id) };
    const forbidden = () => assert.fail('Static Manifest must not be changed or selected by JavaScript');
    const document = {createElement:forbidden, head:{append:forbidden}, addEventListener:(n,f)=>domHandlers[n]=f, getElementById:get};
    const media = {matches:standalone,addEventListener:(n,f)=>mediaHandlers[n]=f};
    const context = {URL, location:{href:start+query,assign:forbidden}, document,
        localStorage:{getItem:forbidden,setItem:forbidden,stored},
        window:{addEventListener:(n,f)=>handlers[n]=f, matchMedia:()=>media}};
    vm.runInNewContext(source, context);
    domHandlers.DOMContentLoaded();
    return {handlers, get, media, mediaHandlers};
}
test('JavaScript neither creates links nor reads/writes storage nor navigates, regardless of old color selection', () => {
    for (const query of ['', '?color=blue', '?color=green', '?color=pink', '?color=invalid']) {
        for (const stored of [undefined, 'blue', 'pink', 'green']) {
            const h = harness({query, stored});
            assert.equal(h.get('display-mode').textContent, 'ブラウザ');
            assert.equal(h.get('install-button').disabled, true);
        }
    }
});
test('install button follows current page prompt and handles accepted result without claiming OS icon success', async () => {
    const h=harness();const button=h.get('install-button');assert.equal(button.disabled,true);
    let prevented=false, calls=0;
    h.handlers.beforeinstallprompt({preventDefault(){prevented=true},async prompt(){calls++;return {outcome:'accepted'}}});
    assert.equal(prevented,true);assert.equal(button.disabled,false);
    await button.events.click();assert.equal(calls,1);assert.equal(button.disabled,true);
    assert.match(h.get('install-status').textContent,/承認しました/);
    await button.events.click();assert.equal(calls,1);
    h.handlers.appinstalled();assert.match(h.get('install-status').textContent,/イベントを受信/);
});
test('cancelled prompt and standalone launch keep status accurate', async () => {
    const h=harness();const button=h.get('install-button');
    h.handlers.beforeinstallprompt({preventDefault(){},async prompt(){return {outcome:'dismissed'}}});
    await button.events.click();assert.match(h.get('install-status').textContent,/閉じました/);
    const installed=harness({standalone:true,stored:'green'});
    assert.equal(installed.get('display-mode').textContent,'スタンドアロン');
    assert.equal(installed.get('install-button').disabled,true);
    installed.media.matches=false;installed.mediaHandlers.change();
    assert.equal(installed.get('display-mode').textContent,'ブラウザ');
});
test('system bar test changes only HTML theme and viewport independently, without storage or navigation', () => {
    const h=harness({standalone:true});
    const content=id=>h.get(id).getAttribute('content');
    const pressed=id=>h.get(id).getAttribute('aria-pressed');
    const base='width=device-width, initial-scale=1';
    const themeColors={neutral:'#f5f7fa',pink:'#bf527f',green:'#31865c',charcoal:'#212428'};
    assert.equal(content('test-viewport'),base);
    assert.equal(content('test-theme-color'),themeColors.neutral);
    for (const [mode,viewport] of [['normal',base],['cover',base+', viewport-fit=cover'],['normal',base]]) {
        const priorColor=content('test-theme-color');
        h.get('viewport-'+mode).events.click();
        assert.equal(content('test-viewport'),viewport);
        assert.equal(content('test-theme-color'),priorColor);
        assert.equal(pressed('viewport-'+mode),'true');
        assert.equal(pressed('viewport-'+(mode==='normal'?'cover':'normal')),'false');
        assert.match(h.get('viewport-value').textContent,mode==='cover'?/viewport-fit=cover/:/通常/);
        for (const [id,color] of Object.entries(themeColors)) {
            h.get('theme-'+id).events.click();
            assert.equal(content('test-theme-color'),color);
            assert.equal(content('test-viewport'),viewport);
            assert.equal(h.get('theme-value').textContent,color);
            for (const other of Object.keys(themeColors)) assert.equal(pressed('theme-'+other),String(other===id));
        }
    }
    const fresh=harness({standalone:true});
    assert.equal(fresh.get('test-viewport').getAttribute('content'),base);
    assert.equal(fresh.get('test-theme-color').getAttribute('content'),themeColors.neutral);
});
test('HTML statically declares one pink Manifest and favicon before JavaScript, even without JavaScript', () => {
    const html = read('index.html').toString();
    const head = html.match(/<head>([\s\S]*?)<\/head>/)[1];
    const manifests = [...html.matchAll(/<link\b[^>]*\brel="manifest"[^>]*>/g)].map(m => m[0]);
    assert.deepEqual(manifests, ['<link rel="manifest" href="./manifest-pink.webmanifest">']);
    assert.ok(head.indexOf(manifests[0]) >= 0);
    assert.ok(head.indexOf(manifests[0]) < head.indexOf('<script src="./icon-test.js?v=0.5.0">'));
    assert.match(head, /<link rel="icon" type="image\/png" sizes="192x192" href="\.\/icons\/pink-192\.png">/);
    assert.match(html, /<html lang="ja" data-color="pink">/);
    assert.doesNotMatch(html, /<button[^>]*data-color=/);
    assert.match(head, /<meta name="theme-color" id="test-theme-color" content="#f5f7fa">/);
    assert.match(head, /<meta name="viewport" id="test-viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /0\.5\.0 \/ システムバー色/);
    for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
        assert.ok(match[1].startsWith('./'));
        assert.ok(fs.existsSync(path.resolve(root, match[1].split('?')[0])));
    }
});
