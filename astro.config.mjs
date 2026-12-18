// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  adapter: vercel({
    // The /projects page is cached on Vercel and re-rendered at most once per
    // hour, so new Instagram reels appear automatically without redeploying.
    isr: { expiration: 60 * 60 },
  }),
});
