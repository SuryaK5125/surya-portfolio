/**
 * npm test: runs every regression check (tools/check-*.js and
 * tools/model-pipeline/check-*.js) in turn and reports which failed. Each check exercises the real source
 * modules (transpiled on the fly), without a browser or WebGL.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const checks = [__dirname, path.join(__dirname, 'model-pipeline')].flatMap(dir =>
    fs.readdirSync(dir).filter(name => /^check-.*\.js$/.test(name)).sort().map(name => path.join(dir, name)));
const failed = [];
for (const file of checks) {
    const name = path.relative(__dirname, file);
    const started = Date.now();
    const run = spawnSync(process.execPath, [file], { stdio: 'pipe', encoding: 'utf8' });
    const ok = run.status === 0;
    console.log(`${ok ? 'pass' : 'FAIL'}  ${name}  (${Date.now() - started} ms)`);
    if (!ok) {
        failed.push(name);
        process.stdout.write((run.stdout || '') + (run.stderr || ''));
    }
}
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
process.exit(failed.length ? 1 : 0);
