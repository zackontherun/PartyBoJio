// Bundles src/ into one index.html. node build.js [--dev]
import { build } from 'esbuild'; import fs from 'node:fs';
const dev = process.argv.includes('--dev');
const out = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: !dev, target: ['safari15', 'chrome100'], write: false, legalComments: 'none', define: { __DEV__: String(dev) }, sourcemap: dev ? 'inline' : false });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let h = fs.readFileSync('src/index.src.html', 'utf8');
h = h.replace('/*CSS*/', () => fs.readFileSync('src/style.css', 'utf8')).replace('/*JS*/', () => js);
const dir = process.env.OUT || 'dist'; fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(dir + '/index.html', h);
for (const f of ['mqtt.min.js', 'mqtt.LICENSE.md', 'peerjs.min.js', 'peerjs.LICENSE.txt', 'three.LICENSE.txt', 'icon-180.png', 'icon-512.png', 'share.jpg']) fs.copyFileSync('vendor/' + f, dir + '/' + f);
console.log('built', dir, (h.length / 1024).toFixed(0) + ' KB');
