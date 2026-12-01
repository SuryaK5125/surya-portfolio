/** Make a tangent-space normal map from NASA SVS's equirectangular LOLA height map. */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { decodePng, encodePng } = require('./lib/png');

const root = path.resolve(__dirname, '../..');
const input = path.join(root, 'assets-source/moon-lamp/ldem_3_8bit.jpg');
const output = path.join(root, 'static/textures/moon-lamp/lunar-normal.jpg');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-lunar-'));
const decoded = path.join(dir, 'height.png');
const encoded = path.join(dir, 'normal.png');
const converter = path.join(__dirname, 'convert-image.ps1');
const convert = (...args) => execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', converter, ...args]);

try {
    convert(input, decoded);
    const { width, height, channels, data } = decodePng(fs.readFileSync(decoded));
    const normals = Buffer.alloc(width * height * 3);
    const elevation = (x, y) => data[(y * width + (x + width) % width) * channels] / 255;
    for (let y = 0; y < height; y++) {
        const top = Math.max(0, y - 1), bottom = Math.min(height - 1, y + 1);
        const latitude = Math.PI * (0.5 - (y + .5) / height);
        const longitudeSpacing = Math.max(.25, Math.cos(latitude));
        for (let x = 0; x < width; x++) {
            const nx = 10 * (elevation(x - 1, y) - elevation(x + 1, y)) / longitudeSpacing;
            const ny = 10 * (elevation(x, bottom) - elevation(x, top));
            const scale = 127.5 / Math.hypot(nx, ny, 1);
            const offset = (y * width + x) * 3;
            normals[offset] = Math.round(127.5 + nx * scale);
            normals[offset + 1] = Math.round(127.5 + ny * scale);
            normals[offset + 2] = Math.round(127.5 + scale);
        }
    }
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(encoded, encodePng({ width, height, channels: 3, data: normals }));
    convert(encoded, output, '94');
    console.log(`${width} × ${height} lunar normal map, ${fs.statSync(output).size} bytes`);
} finally {
    for (const file of [decoded, encoded]) if (fs.existsSync(file)) fs.unlinkSync(file);
    fs.rmdirSync(dir);
}
