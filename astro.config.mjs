import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
export default defineConfig({
  output: 'server',
  vite: { build: { assetsInlineLimit: 0 } },
  adapter: cloudflare({ imageService: 'compile', platformProxy: { enabled: true } }),
});
