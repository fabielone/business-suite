import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Used only by explicit loopback demos and integration tests. Browser builds,
// the showcase account and production clients never load the backend checkout.
export function platformDirectory(script) {
  const root =
    process.env.SUITE_BACKEND_ROOT || fileURLToPath(new URL('../../backend', import.meta.url));
  const directory = resolve(root, 'platform');
  const manifest = resolve(directory, 'package.json');
  const platform = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : null;
  if (platform?.name !== '@suite/platform' || !platform.scripts?.[script]) {
    throw new Error(
      `Missing platform script "${script}" in ${manifest}. Check out a compatible backend repository next to Wezut or set SUITE_BACKEND_ROOT to the backend repository root. For a browser-only preview, see docs/demo-account.md.`,
    );
  }
  if (
    !existsSync(resolve(directory, 'node_modules/tsx/package.json')) ||
    !existsSync(resolve(directory, 'node_modules/@suite/core/dist/index.js'))
  ) {
    throw new Error(`Prepare the backend first. In ${directory}, run npm ci and npm run build.`);
  }
  return directory;
}
