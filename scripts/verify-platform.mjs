// The public app must build without a checkout of the private API or a registry token.
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => JSON.parse(readFileSync(resolve(root, file), 'utf8'));
const release = read('vendor/platform-packages.json');
const lock = read('package-lock.json');
const app = read('package.json');
assert.equal(release.apiVersion, 'v2');
assert.deepEqual(Object.keys(release.packages).sort(), ['@suite/core', '@suite/sdk']);
for (const [name, pkg] of Object.entries(release.packages)) {
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.filename, name.replace('@suite/', 'suite-') + '-' + pkg.version + '.tgz');
  const relative = 'vendor/' + pkg.filename;
  const sha =
    'sha512-' +
    createHash('sha512')
      .update(readFileSync(resolve(root, relative)))
      .digest('base64');
  assert.equal(sha, pkg.integrity);
  const pinned = lock.packages['node_modules/' + name];
  assert.equal(pinned.version, pkg.version);
  assert.equal(pinned.integrity, sha);
  assert.equal(pinned.resolved, 'file:' + relative);
  assert.equal(app.dependencies[name], pinned.resolved);
  assert.equal(read('node_modules/' + name + '/package.json').version, pkg.version);
}
for (const dir of ['apps/api/src', 'db/migrations', 'packages/core/src']) {
  assert(!existsSync(resolve(root, dir)), 'Server source belongs only in backend/platform: ' + dir);
}
for (const name of ['@suite/api', 'pg', 'fastify', '@electric-sql/pglite']) {
  assert(!lock.packages['node_modules/' + name], name + ' is not a client dependency');
}
if (process.argv.includes('--compare')) {
  const sibling = process.env.SUITE_BACKEND_ROOT || resolve(root, '../backend');
  const producer = resolve(sibling, 'platform/artifacts/clients/platform-packages.json');
  assert.deepEqual(read(producer), release, 'Local client release differs from the platform build');
}
console.log(
  'Verified pinned SDK and business rules. No server workspace or database runtime in Wezut.',
);
