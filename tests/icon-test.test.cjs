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
const key = 'PWAIconTest:selectedColor:v1';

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

function harness({ query='', stored, blocked=false, standalone=false }={}) {
    const handlers = {}, domHandlers = {}, mediaHandlers = {}, links = [], nodes = new Map(), writes = [], reads = [], navigation = [];
    function node() {
        return {dataset:{}, attributes:{}, events:{}, disabled:false, textContent:'',
            setAttribute(name,value){this.attributes[name]=value},
            addEventListener(name,f){this.events[name]=f} };
    }
    const items = Object.keys(colors).map(color => Object.assign(node(), {dataset:{color}}));
    const get = id => { if (!nodes.has(id)) nodes.set(id,node()); return nodes.get(id) };
    const document = {createElement:node, head:{append:n=>links.push(n)}, documentElement:{dataset:{}}, addEventListener:(n,f)=>domHandlers[n]=f, getElementById:get, querySelectorAll:()=>items};
    const media = {matches:standalone,addEventListener:(n,f)=>mediaHandlers[n]=f};
    const context = {URL, location:{href:start+query,assign:url=>navigation.push(url)}, document,
        localStorage:{getItem(k){reads.push(k);assert.equal(k,key);if(blocked)throw Error('blocked');return stored??null},setItem(k,v){assert.equal(k,key);if(blocked)throw Error('blocked');writes.push([k,v])}},
        window:{addEventListener:(n,f)=>handlers[n]=f, matchMedia:()=>media}};
    vm.runInNewContext(source, context);
    domHandlers.DOMContentLoaded();
    return {handlers, links, get, writes, reads, items, navigation, document, media, mediaHandlers};
}
test('explicit pink selection keeps the original manifest and favicon URL; only dedicated storage is written', () => {
    const h=harness({query:'?color=pink',stored:'blue'});
    assert.equal(h.links.filter(l=>l.rel==='manifest').length,1);
    assert.equal(h.links[0].href,'./manifest-pink.webmanifest');
    assert.equal(h.links[1].href,'./icons/pink-192.png');
    assert.deepEqual(h.writes,[[key,'pink']]); assert.deepEqual(h.reads,[]);
    assert.equal(h.get('selected-color').textContent,'ピンク');
    assert.deepEqual(h.items.map(b=>b.attributes['aria-pressed']),['false','true','false']);
});
test('plain startup restores saved color; missing and invalid colors fall back to blue', () => {
    assert.equal(harness({stored:'green'}).links[0].href,'./manifest-green.webmanifest');
    assert.equal(harness().links[0].href,'./manifest-blue.webmanifest');
    const h=harness({query:'?color=invalid',stored:'constructor'});
    assert.equal(h.links[0].href,'./manifest-blue.webmanifest');assert.deepEqual(h.writes,[]);
});
test('blocked storage does not prevent explicit selection', () => {
    assert.equal(harness({query:'?color=green',blocked:true}).links[0].href,'./manifest-green.webmanifest');
    assert.equal(harness({blocked:true}).links[0].href,'./manifest-blue.webmanifest');
});
test('choosing a different color reloads the same test path with the selected color; no old install prompt is used', () => {
    const h=harness({query:'?color=pink'});
    h.items[1].events.click();assert.deepEqual(h.navigation,[]);
    h.items[2].events.click();assert.deepEqual(h.navigation,[start+'?color=green']);
    assert.deepEqual(h.writes,[[key,'pink']]);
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
test('HTML loads early manifest selection and only project-relative assets', () => {
    const html = read('index.html').toString();
    assert.match(html, /<head>[\s\S]*<script src="\.\/icon-test\.js"><\/script>[\s\S]*<\/head>/);
    assert.doesNotMatch(html, /rel="manifest"/);
    assert.match(html, /<meta name="theme-color" content="#f5f7fa">/);
    assert.match(html, /0\.3\.0 \/ WebAPKテーマカラー更新/);
    for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
        assert.ok(match[1].startsWith('./'));
        assert.ok(fs.existsSync(path.resolve(root, match[1])));
    }
});
