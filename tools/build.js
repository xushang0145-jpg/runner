import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');

await mkdir(dist, { recursive: true });

const result = await build({
  entryPoints: [resolve(root, 'src/game.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  outfile: resolve(dist, 'game.js'),
  minify: true,
  sourcemap: false,
  logLevel: 'info',
  define: {
    __DEV__: 'false',
  },
});

// 拷贝抖音小游戏配置与静态资源
await cp(resolve(root, 'game.json'), resolve(dist, 'game.json'));
if (existsSync(resolve(root, 'assets'))) {
  await cp(resolve(root, 'assets'), resolve(dist, 'assets'), { recursive: true });
}

const { size } = await import('node:fs/promises').then((fs) => fs.stat(resolve(dist, 'game.js')));
const kb = (size / 1024).toFixed(1);
console.log(`[build] dist/game.js ${kb} KB（预算 1024 KB）`);
if (size > 1024 * 1024) {
  console.error('[build] 主包体积超过 1MB 预算');
  process.exitCode = 1;
}
if (result.warnings.length) {
  for (const w of result.warnings) console.warn('[build] warn:', w.text);
}
