import { accessSync, constants, readdirSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Bundles the authoritative server into a single CommonJS file for the Node
 * runtime embedded in the APK. Output lands in `client/dist/nodejs`, which is
 * the directory the Capacitor Node.js plugin copies into the app assets.
 *
 * `bridge` is provided by that runtime, not by npm, so it stays external.
 */

const outdir = 'client/dist/nodejs';

function isExecutable(path) {
  try {
    accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Some Android environments mount the repo without exec permission, so the
 * esbuild binary that npm unpacked here cannot run. Point esbuild at a working
 * copy instead of failing; on a normal machine the local binary is used.
 */
function ensureEsbuildBinary() {
  if (process.env.ESBUILD_BINARY_PATH) return;
  const local = join('node_modules', '@esbuild', `${process.platform}-${process.arch}`, 'bin', 'esbuild');
  if (isExecutable(local)) return;
  for (const root of ['node_modules/@esbuild', '/root/mk_deps/node_modules/@esbuild']) {
    let dirs;
    try {
      dirs = readdirSync(root);
    } catch {
      continue;
    }
    for (const dir of dirs) {
      const candidate = join(root, dir, 'bin', 'esbuild');
      if (isExecutable(candidate)) {
        process.env.ESBUILD_BINARY_PATH = candidate;
        return;
      }
    }
  }
}

ensureEsbuildBinary();
const { build } = await import('esbuild');

await mkdir(outdir, { recursive: true });

await build({
  entryPoints: ['server/src/mobile.ts'],
  outfile: `${outdir}/index.js`,
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  alias: { '@shared': './shared/src/index.ts' },
  external: ['bridge', 'bufferutil', 'utf-8-validate'],
  legalComments: 'none',
  logLevel: 'warning',
});

const root = JSON.parse(await readFile('package.json', 'utf8'));
await writeFile(
  `${outdir}/package.json`,
  `${JSON.stringify(
    { name: 'miniknights-phone-host', version: root.version, private: true, main: 'index.js' },
    null,
    2,
  )}\n`,
);

console.log(`[MK] phone host bundled into ${outdir}`);
