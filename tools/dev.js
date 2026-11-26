import { context } from 'esbuild';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const ctx = await context({
  entryPoints: [resolve(root, 'src/game.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  outfile: resolve(root, 'dist/game.js'),
  sourcemap: 'inline',
  logLevel: 'info',
  define: {
    __DEV__: 'true',
  },
});

await ctx.watch();

const { host, port } = await ctx.serve({
  servedir: root,
  port: 5173,
});

console.log(`[dev] 浏览器预览： http://${host === '0.0.0.0' ? 'localhost' : host}:${port}/index.html`);
