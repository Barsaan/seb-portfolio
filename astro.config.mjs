// @ts-check
import { createHash } from 'node:crypto';
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// Secret used to refresh the cached /projects page right after an upload.
// Derived from the Clerk secret so there is nothing extra to configure
// (src/lib/admin.ts computes the same value at runtime).
const clerkSecret = process.env.CLERK_SECRET_KEY;
const bypassToken = clerkSecret
  ? createHash('sha256').update(`isr-bypass:${clerkSecret}`).digest('hex')
  : undefined;

// https://astro.build/config
export default defineConfig({
  adapter: vercel({
    // The /projects page is cached on Vercel and re-rendered at most once per
    // hour, so new Instagram reels appear automatically without redeploying.
    // Uploads from /admin refresh it immediately.
    isr: {
      expiration: 60 * 60,
      bypassToken,
      exclude: [/^\/admin/, /^\/api\//],
    },
  }),
});
