import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

// Render the same W as the browser icon. Mobile launchers apply their own corner mask.
const apps = new URL('../apps/', import.meta.url);
const svg = await readFile(new URL('web/public/icon.svg', apps), 'utf8');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  await page.setContent('<style>body { margin: 0 } svg { display: block }</style>' + svg);
  for (const folder of ['desktop/build', 'mobile/assets']) {
    const dir = new URL(folder + '/', apps);
    await mkdir(dir, { recursive: true });
    const mobile = folder.startsWith('mobile/');
    if (mobile) await page.locator('rect').evaluate((rect) => rect.removeAttribute('rx'));
    await page.screenshot({
      path: fileURLToPath(new URL('icon.png', dir)),
      omitBackground: !mobile,
    });
  }
} finally {
  await browser.close();
}
