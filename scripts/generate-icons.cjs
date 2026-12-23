// 依存パッケージ不要。PNGを生成する（同一形状・異なる背景色）。
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const palette = { blue: [26,115,232], pink: [190,82,130], green: [50,132,97] };
const crc32 = data => {
    let crc = 0xffffffff;
    for (const byte of data) {
        crc ^= byte;
        for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
    const typeBytes = Buffer.from(type);
    const header = Buffer.alloc(8);
    header.writeUInt32BE(data.length); typeBytes.copy(header, 4);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])));
    return Buffer.concat([header, data, crc]);
}
function makeIcon(size, color) {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
    ihdr[8] = 8; ihdr[9] = 2;
    const stride = 1 + 3 * size;
    const raw = Buffer.alloc(size * stride);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size, v = (y + 0.5) / size;
        const white = (u >= .27 && u <= .73 && v >= .24 && v <= .36)
            || (u >= .44 && u <= .56 && v >= .34 && v <= .76);
        const start = y * stride + 1 + 3 * x;
        raw.set(white ? [255, 255, 255] : color, start);
    }
    return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', ihdr),
        chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const dir = path.resolve(__dirname, '../icons');
fs.mkdirSync(dir, {recursive:true});
for (const [id, color] of Object.entries(palette))
    for (const size of [192, 512]) fs.writeFileSync(path.join(dir, id + '-' + size + '.png'), makeIcon(size, color));
