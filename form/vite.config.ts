import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {defineConfig, type Plugin} from 'vite';
import preact from '@preact/preset-vite';

const BUILD = process.env.FORM_BUILD ?? JSON.parse(readFileSync('package.json', 'utf8')).build;
/** Everything the page may load. Styles set from script are allowed by the platform; nothing inline, nothing third-party but one picture host. */
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob: https://static.exercisedb.dev; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";

/** Writes the service worker's file list, the release file and the content policy from what was actually built. */
const release = (): Plugin => ({
  name: 'form-release', apply: 'build',
  transformIndexHtml: {order: 'post', handler: html => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`)},
  generateBundle(_, bundle) {
    const own = (dir: string) => existsSync(dir) ? readdirSync(dir, {withFileTypes: true}).filter(f => f.isFile() && !f.name.startsWith('.')).map(f => f.name) : [];
    const files = ['index.html', ...Object.keys(bundle).filter(f => f.startsWith('assets/')), ...own('public'), ...own('public/muscles').map(f => 'muscles/' + f)].sort();
    const hash = createHash('sha256').update(JSON.stringify([BUILD, files, ...own('public').map(f => readFileSync('public/' + f).toString('base64')), readFileSync('index.html', 'utf8'), readFileSync('src/sw/sw.js', 'utf8'), CSP])).digest('hex').slice(0, 12);
    this.emitFile({type: 'asset', fileName: 'sw.js', source: readFileSync('src/sw/sw.js', 'utf8').replace('__HASH__', hash).replace('__FILES__', JSON.stringify([...new Set(files)]))});
    this.emitFile({type: 'asset', fileName: 'version.json', source: JSON.stringify({series: 'form-diagnostic', build: Number(BUILD)}) + '\n'});
  }
});

export default defineConfig(({mode}) => ({
  base: './',
  plugins: [preact(), ...(mode === 'preview' ? [] : [release()])],
  define: {__BUILD__: JSON.stringify(String(BUILD)), __ATLAS__: JSON.stringify(mode === 'preview')},
  publicDir: mode === 'preview' ? '.atlas' : 'public',
  build: {
    outDir: mode === 'preview' ? 'dist-preview' : 'dist', target: ['es2022', 'safari17'], cssTarget: 'safari17', assetsInlineLimit: 2048, chunkSizeWarningLimit: 900,
    rollupOptions: {output: {entryFileNames: 'assets/[name]-[hash].js', chunkFileNames: 'assets/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]'}}
  },
  test: {include: ['tests/unit/**/*.test.ts'], environment: 'node'}
}) as any);
