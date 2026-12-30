/**
 * An npm registry on this machine only, with the packed packages in it, to try them before they are published:
 *
 *   node scripts/registry.mjs <folder of pack.mjs> [port]
 *   npm_config_registry=http://127.0.0.1:4490 pnpm install      # in the project that uses them
 *
 * Whatever is not in the folder comes from npm. It writes nothing. The lockfile of the other project then holds the
 * checksums of these files: take the lockfile anew from npm when they are published there.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const [folder, port = '4490'] = process.argv.slice(2);
if (!folder) throw new Error('name the folder pack.mjs wrote to');
const here = `http://127.0.0.1:${port}`;
const packages = new Map();
for (const file of globSync('*.tgz', { cwd: folder })) {
  const at = path.resolve(folder, file);
  const tar = spawnSync('tar', ['xzOf', at, 'package/package.json'], { encoding: 'utf8' });
  const manifest = JSON.parse(tar.stdout);
  const integrity = `sha512-${createHash('sha512').update(readFileSync(at)).digest('base64')}`;
  packages.set(manifest.name, {
    name: manifest.name,
    'dist-tags': { latest: manifest.version },
    versions: { [manifest.version]: { ...manifest, dist: { tarball: `${here}/files/${file}`, integrity } } },
  });
}
createServer((request, response) => {
  const url = decodeURIComponent(request.url);
  if (request.method !== 'GET') return response.writeHead(405).end();
  const own = packages.get(url.slice(1));
  if (own) return response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(own));
  if (url.startsWith('/files/')) return response.end(readFileSync(path.join(folder, path.basename(url))));
  response.writeHead(302, { location: `https://registry.npmjs.org${request.url}` }).end();
}).listen(Number(port), '127.0.0.1', () => console.log(`${packages.size} packages at ${here}`));
