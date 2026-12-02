import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require(process.env.WORLD_TYPESCRIPT_PATH || 'typescript');
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const at = (...parts) => path.join(root, ...parts);
const config = ts.readConfigFile(at('tsconfig.json'), ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const program = ts.createProgram(parsed.fileNames, parsed.options);
const diagnostics = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
if (diagnostics.length) {
    console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, { getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n' }));
    process.exit(1);
}
fs.mkdirSync(at('dist'), { recursive: true });
const result = program.emit();
if (result.emitSkipped)
    throw new Error('JavaScript emission failed.');
fs.cpSync(at('public'), at('dist'), { recursive: true });
fs.copyFileSync(at('style.css'), at('dist', 'style.css'));
const html = fs.readFileSync(at('index.html'), 'utf8');
fs.writeFileSync(at('dist', 'index.html'), html.replace('./src/main.ts', './modules/main.js'));
console.log('Static build ready in dist.');
// The portable copy uses the same modules and images, so file URLs need no server or fetch.
if (process.argv.includes('--portable')) {
    const files = {};
    function scan(dir) {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) {
                scan(p);
                continue;
            }
            const key = path.relative(at('public'), p).split(path.sep).join('/');
            if (e.name.endsWith('.json'))
                files[key] = fs.readFileSync(p, 'utf8');
            if (e.name.endsWith('.png'))
                files[key] = 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
        }
    }
    scan(at('public'));
    const mods = {};
    for (const name of parsed.fileNames) {
        const key = './' + path.basename(name, '.ts') + '.js';
        mods[key] = ts.transpileModule(fs.readFileSync(name, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    }
    const registry = Object.entries(mods).map(([k, s]) => JSON.stringify(k) + ':function(require,exports){\n' + s + '\n}').join(',\n');
    const app = 'const modules={' + registry + '};const cache={};function load(k){if(!cache[k]){cache[k]={};modules[k](load,cache[k]);}return cache[k];}load("./main.js");';
    const css = fs.readFileSync(at('style.css'), 'utf8');
    let credits = fs.readFileSync(at('public/local-assets/residents/CREDITS.md'), 'utf8');
    for (const id of Object.keys(JSON.parse(files['local-assets/overrides.json']))) {
        if (!/^\d+$/.test(id))
            continue;
        const notice = at('public', 'local-assets', 'custom', id, 'CREDITS.txt');
        if (fs.existsSync(notice))
            credits += '\n## Local contribution ' + id + '\n\n' + fs.readFileSync(notice, 'utf8');
    }
    const script = '<script>window.__WORLD_FILES__=' + JSON.stringify(files).replaceAll('<', '\\u003c') + ';</script>\n<script>(()=>{' + app + '})();</script>';
    const safeCredits = credits.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const portable = html.replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + css + '</style>').replace('<script type="module" src="./src/main.ts"></script>', () => '<template id="asset-credits">' + safeCredits + '</template>' + script);
    fs.writeFileSync(at('Pokemon-Living-World.html'), portable);
    // The local website picker can use this self-contained folder without a running server.
    fs.mkdirSync(at('plash'), { recursive: true });
    const wallpaper = portable.replace('<html lang="en">', '<html lang="en" data-options="wallpaper=1&amp;preset=natural&amp;time=cycle&amp;cycleMinutes=36&amp;weather=auto&amp;fps=30">');
    fs.writeFileSync(at('plash', 'index.html'), wallpaper);
    console.log('Standalone viewer and offline wallpaper ready.');
}
