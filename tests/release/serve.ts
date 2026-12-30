// Release browser fixture. Playwright separately starts the platform's API and
// isolated sign-in service. The built web app uses only its normal HTTP gateway.
import { preview } from 'vite';

const host = '127.0.0.1';
const server = await preview({
  configFile: false,
  root: 'apps/web',
  build: { outDir: 'dist-operations' },
  preview: {
    host,
    port: 5194,
    strictPort: true,
    proxy: {
      '/sharedapi': {
        target: 'http://127.0.0.1:5196',
        rewrite: (path) => path.replace(/^\/sharedapi/, ''),
      },
    },
  },
});
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => void server.close());
