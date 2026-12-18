# Instagram Reels auto-sync

The `/projects` page is rendered on Vercel and cached with ISR (Incremental
Static Regeneration). At most once an hour Vercel re-renders it, fetching the
client's latest Reels from the Instagram API. A reel posted on Instagram shows
up on the site within about an hour, with no redeploy. If no token is set or the
API fails, the page falls back to the hardcoded list in `ProjectsGallery.astro`.

## One-time setup

1. **Client's Instagram account** must be a *Professional* account
   (Business or Creator): Instagram app → Settings → Account type and tools.
2. **Create a Meta app**: https://developers.facebook.com/apps → Create app →
   use case "Manage messaging & content on Instagram" (Instagram API with
   Instagram Login).
3. In the app → Instagram → *API setup with Instagram login*: add the client's
   Instagram account as an Instagram tester (the client accepts the invite in
   Instagram → Settings → Apps and websites), then **Generate token**. This
   gives a long-lived token (60 days). Every regeneration refreshes it, so it
   stays valid while the site gets visitors.
4. **Vercel env var**: Vercel → this project → Settings → Environment
   Variables → add `INSTAGRAM_ACCESS_TOKEN` (Production and Preview) → Save,
   then redeploy once.

## Check it

Vercel → project → Logs: look for `[instagram] Loaded N reels from Instagram.`
`using static reels list` means the token isn't set or wasn't picked up.
